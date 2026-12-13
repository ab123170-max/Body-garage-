import type {
  BodyAssessmentReport,
  BodyClassificationResult,
  BodyCompositionCategory,
  BodyMeasurementEntry,
  BodyShapeCategory,
  PhysiqueDescription,
  SomatotypeTrait,
  TransformationProgramId,
  TransformationStageNumber,
  UserProfile,
} from '../shared/types.ts';

export function classifyBmi(bmi: number): BodyCompositionCategory {
  if (bmi < 18.5) return 'Underweight';
  if (bmi < 25) return 'Healthy weight';
  if (bmi < 30) return 'Overweight';
  if (bmi < 35) return 'Obesity Class I';
  if (bmi < 40) return 'Obesity Class II';
  return 'Obesity Class III';
}

export function estimateBodyFatFromAnthropometry(
  profile: UserProfile,
  waistCm: number,
  hipCm: number
): number | null {
  const heightCm = profile.heightCm;
  if (heightCm <= 100 || waistCm <= 40) return null;

  // Estimate neck conservatively if no dedicated neck field is stored
  const estNeckCm = profile.sex === 'female' ? Math.max(29, waistCm * 0.42) : Math.max(33, waistCm * 0.44);

  if (profile.sex === 'female' && hipCm > 50 && waistCm + hipCm > estNeckCm) {
    const val =
      495 /
        (1.29579 -
          0.35004 * Math.log10(waistCm + hipCm - estNeckCm) +
          0.221 * Math.log10(heightCm)) -
      450;
    if (Number.isFinite(val) && val >= 8 && val <= 58) return +val.toFixed(1);
  }

  if (waistCm > estNeckCm) {
    const val =
      495 /
        (1.0324 -
          0.19077 * Math.log10(waistCm - estNeckCm) +
          0.15456 * Math.log10(heightCm)) -
      450;
    if (Number.isFinite(val) && val >= 5 && val <= 55) return +val.toFixed(1);
  }

  // Fallback Deurenberg BMI-based estimate (always clearly labeled estimated)
  const heightM = heightCm / 100;
  const bmi = profile.currentWeightKg / (heightM * heightM);
  const sexFactor = profile.sex === 'male' ? 1 : 0;
  const est = 1.2 * bmi + 0.23 * profile.age - 10.8 * sexFactor - 5.4;
  return Number.isFinite(est) ? +Math.max(5, Math.min(58, est)).toFixed(1) : null;
}

export function classifyBodyDimensions(
  profile: UserProfile,
  latestMeasurement: BodyMeasurementEntry | null
): BodyClassificationResult {
  const heightM = Math.max(1.2, profile.heightCm / 100);
  const bmi = profile.currentWeightKg / (heightM * heightM);
  const bmiCat = classifyBmi(bmi);

  const waistCm = latestMeasurement?.waistCm || profile.assessment.waistCm || 84;
  const hipCm = latestMeasurement?.hipCm || profile.assessment.hipCm || 96;
  const shoulderCm = latestMeasurement?.shoulderCm || Math.round(waistCm * 1.32);
  const whtr = waistCm / Math.max(120, profile.heightCm);
  const estBf =
    profile.bodyFatSource === 'measured' && profile.bodyFatPct !== undefined
      ? profile.bodyFatPct
      : estimateBodyFatFromAnthropometry(profile, waistCm, hipCm) ?? 20;

  // Traditional somatotype tendency (heuristic, explicitly non-scientific)
  let somatotypeTrait: SomatotypeTrait = 'Mesomorph characteristics';
  let somatotypeNote =
    'Balanced frame proportions — typically responds well to structured resistance and protein timing.';
  if (bmi < 20.5 && whtr < 0.45) {
    somatotypeTrait = 'Ectomorph characteristics';
    somatotypeNote =
      'Lighter limb/frame tendency — prioritize calorie adequacy, progressive compound lifts, and recovery.';
  } else if (bmi >= 26.5 || whtr >= 0.53) {
    somatotypeTrait = 'Endomorph characteristics';
    somatotypeNote =
      'Higher energy-storage tendency — combine resistance volume with steady daily steps and protein satiety.';
  }

  // Physique description
  let physiqueDescription: PhysiqueDescription = 'Average';
  const highBfThreshold = profile.sex === 'female' ? 30 : 23;
  const leanThreshold = profile.sex === 'female' ? 21 : 14;
  if (bmi < 18.5) {
    physiqueDescription = 'Skinny';
  } else if (bmi < 23.5 && whtr >= 0.49 && estBf >= highBfThreshold) {
    physiqueDescription = 'Skinny fat';
  } else if (bmi >= 27.5 && estBf >= highBfThreshold + 3) {
    physiqueDescription = 'Overweight';
  } else if (estBf <= leanThreshold && shoulderCm / Math.max(1, waistCm) >= 1.38 && bmi >= 23) {
    physiqueDescription = 'Muscular';
  } else if (estBf <= leanThreshold + 3 && shoulderCm / Math.max(1, waistCm) >= 1.3) {
    physiqueDescription = 'Athletic';
  } else if (estBf <= leanThreshold + 4) {
    physiqueDescription = 'Lean';
  } else if (bmi < 21.5) {
    physiqueDescription = 'Slim';
  }

  // Body shape classification based on shoulder-to-waist & waist-to-hip proportions
  const swr = shoulderCm / Math.max(50, waistCm);
  const whr = waistCm / Math.max(60, hipCm);
  let bodyShape: BodyShapeCategory = 'Rectangle';
  if (whtr >= 0.56 || whr >= 0.98) {
    bodyShape = 'Oval';
  } else if (swr >= 1.4) {
    bodyShape = 'Inverted triangle';
  } else if (swr >= 1.26 && whr < 0.92) {
    bodyShape = 'Trapezoid';
  } else if (hipCm > shoulderCm * 0.95 && whr < 0.85) {
    bodyShape = 'Triangle';
  }

  return {
    somatotypeTrait,
    somatotypeNote,
    bodyCompositionCategory: bmiCat,
    physiqueDescription,
    bodyShape,
    classificationDisclaimer:
      'Somatotype traits, body shape, and estimated body composition are descriptive fitness guides—never medical diagnoses or definitive biological categories.',
  };
}

export function getAdaptiveStageOrder(
  programId: TransformationProgramId,
  experience: UserProfile['assessment']['trainingExperience'],
  bmi: number
): TransformationStageNumber[] {
  if (experience === 'Beginner') {
    if (programId === 'weight_loss' || programId === 'fat_loss_muscle' || bmi >= 27) {
      return [1, 2, 3, 4, 5, 6, 7, 8];
    }
    return [1, 2, 3, 5, 6, 4, 7, 8];
  }

  switch (programId) {
    case 'weight_loss':
    case 'fat_loss_muscle':
      return [1, 3, 4, 5, 6, 7, 8];
    case 'body_recomposition':
      return [1, 3, 5, 4, 6, 7, 8];
    case 'muscular_bodybuilding':
    case 'aesthetic_physique':
      return [1, 5, 6, 7, 4, 8];
    case 'functional_athlete':
    case 'calisthenics_athlete':
      return [1, 2, 3, 5, 7, 8];
    case 'lean_athletic':
    default:
      return [1, 3, 5, 6, 4, 7, 8];
  }
}

export function recommendProgramForUser(
  profile: UserProfile,
  bmi: number,
  whtr: number,
  classification: BodyClassificationResult
): { programId: TransformationProgramId; rationale: string } {
  const {
    trainingExperience,
    availableEquipment,
    workoutDaysPerWeek,
    injuriesOrLimitations,
    desiredPhysique,
  } = profile.assessment;

  const onlyBodyweight =
    availableEquipment.length > 0 &&
    availableEquipment.every(
      (e) =>
        e.toLowerCase().includes('bodyweight') ||
        e.toLowerCase().includes('pull-up') ||
        e.toLowerCase().includes('band')
    );

  const hasJointLimitation =
    Boolean(injuriesOrLimitations) &&
    injuriesOrLimitations.toLowerCase() !== 'none' &&
    injuriesOrLimitations.trim() !== '';

  // Rule 1: Never assign high-specialization advanced bodybuilding to beginners
  if (trainingExperience === 'Beginner') {
    if (bmi >= 28 || whtr >= 0.56) {
      return {
        programId: 'weight_loss',
        rationale:
          'Recommended for beginners with higher body-mass or waist ratios: prioritizes sustainable daily habits, joint-safe strength, and steady fat reduction.',
      };
    }
    if (onlyBodyweight && desiredPhysique === 'Calisthenics Strength') {
      return {
        programId: 'calisthenics_athlete',
        rationale:
          'Matches your home/bodyweight setup cleanly using scalable push-up, pull-up, and core regressions.',
      };
    }
    if (classification.physiqueDescription === 'Skinny fat' || bmi >= 24.5) {
      return {
        programId: 'body_recomposition',
        rationale:
          'Beginner recomposition pairs foundational resistance training with moderate protein-rich calories to trim waist fat while adding lean muscle.',
      };
    }
    return {
      programId: 'lean_athletic',
      rationale:
        'Safe, well-rounded beginner foundation building movement technique, conditioning, and balanced lean muscle before specialization.',
    };
  }

  // Rule 2: Injuries or limited schedule steer away from extreme specialization
  if (hasJointLimitation && desiredPhysique === 'Functional Conditioning') {
    return {
      programId: 'functional_athlete',
      rationale:
        'Focuses on controlled mobility, stability, and joint-friendly athletic strength tailored around your noted limitations.',
    };
  }

  if (onlyBodyweight || desiredPhysique === 'Calisthenics Strength') {
    return {
      programId: 'calisthenics_athlete',
      rationale:
        'Tailored to bodyweight & pull-up equipment with progressive leverage skills across push, pull, dip, and core.',
    };
  }

  if (bmi >= 27.5 || whtr >= 0.55) {
    return {
      programId: 'fat_loss_muscle',
      rationale:
        'Pairs progressive resistance sets with structured cardio and high protein to reduce body fat while retaining lean tissue.',
    };
  }

  if (desiredPhysique === 'Muscular Bodybuilding' && trainingExperience === 'Advanced') {
    return {
      programId: 'muscular_bodybuilding',
      rationale:
        'High-volume hypertrophy specialization suited to advanced recovery capacity and full gym equipment.',
    };
  }

  if (desiredPhysique === 'V-Taper Aesthetic' && workoutDaysPerWeek >= 4) {
    return {
      programId: 'aesthetic_physique',
      rationale:
        'Directly targets shoulders, upper chest, lat width/thickness, arms, legs, and waist proportions across 4–6 training days.',
    };
  }

  if (desiredPhysique === 'Functional Conditioning') {
    return {
      programId: 'functional_athlete',
      rationale:
        'Integrates multi-planar strength, mobility, coordination, and aerobic conditioning.',
    };
  }

  if (desiredPhysique === 'Slim & Toned' || profile.currentWeightKg > profile.targetWeightKg + 3) {
    return {
      programId: 'fat_loss_muscle',
      rationale:
        'Supports steady fat loss toward your target weight while preserving strength and muscle tone.',
    };
  }

  return {
    programId: 'body_recomposition',
    rationale:
      'Optimal balance for simultaneously improving muscle definition and reducing midsection body fat.',
  };
}

export function buildFullBodyAssessmentReport(
  profile: UserProfile,
  latestMeasurement: BodyMeasurementEntry | null
): BodyAssessmentReport {
  const heightM = Math.max(1.2, profile.heightCm / 100);
  const bmi = +(profile.currentWeightKg / (heightM * heightM)).toFixed(1);
  const bmiClassification = classifyBmi(bmi);
  const healthyWeightRangeKg: [number, number] = [
    +(18.5 * heightM * heightM).toFixed(1),
    +(24.9 * heightM * heightM).toFixed(1),
  ];

  const waistCm = latestMeasurement?.waistCm || profile.assessment.waistCm || 84;
  const hipCm = latestMeasurement?.hipCm || profile.assessment.hipCm || 96;
  const waistToHeightRatio = +(waistCm / Math.max(120, profile.heightCm)).toFixed(2);
  const waistToHipRatio = +(waistCm / Math.max(50, hipCm)).toFixed(2);

  const bodyFatIsMeasured =
    profile.bodyFatSource === 'measured' && profile.bodyFatPct !== undefined;
  const bodyFatPct = bodyFatIsMeasured
    ? profile.bodyFatPct!
    : estimateBodyFatFromAnthropometry(profile, waistCm, hipCm);

  // Mifflin-St Jeor BMR & TDEE
  const sexOffset = profile.sex === 'male' ? 5 : profile.sex === 'female' ? -161 : -78;
  const bmrKcal = Math.round(
    10 * profile.currentWeightKg + 6.25 * profile.heightCm - 5 * profile.age + sexOffset
  );
  const multMap: Record<UserProfile['activityLevel'], number> = {
    sedentary: 1.2,
    light: 1.375,
    moderate: 1.55,
    active: 1.725,
    athlete: 1.9,
  };
  const tdeeKcal = Math.round(bmrKcal * (multMap[profile.activityLevel] || 1.55));

  // Program calorie adjustment (respects safe floor)
  const progId = profile.assessment.selectedProgramId || 'aesthetic_physique';
  let programOffset = Math.round(profile.weeklyWeightDeltaKg * 1100);
  if (progId === 'weight_loss') programOffset = Math.min(programOffset, -450);
  else if (progId === 'fat_loss_muscle') programOffset = Math.min(programOffset, -380);
  else if (progId === 'body_recomposition') programOffset = -150;
  else if (progId === 'muscular_bodybuilding') programOffset = Math.max(programOffset, 220);

  const safeFloor = profile.sex === 'male' ? 1500 : 1200;
  const rawCalories = tdeeKcal + programOffset;
  const safetyFloorApplied = rawCalories < safeFloor;
  const recommendedCaloriesKcal = Math.max(safeFloor, rawCalories);

  const refWeight = Math.min(
    profile.currentWeightKg,
    Math.max(profile.targetWeightKg, profile.currentWeightKg * 0.92)
  );
  const proteinMultiplier =
    progId === 'fat_loss_muscle' || progId === 'aesthetic_physique' ? 2.1 : 1.9;
  const proteinTargetG = Math.round(Math.max(95, Math.min(235, refWeight * proteinMultiplier)));
  const fatTargetG = Math.round(Math.max(45, (recommendedCaloriesKcal * 0.25) / 9));
  const carbsTargetG = Math.round(
    Math.max(180, recommendedCaloriesKcal - proteinTargetG * 4 - fatTargetG * 9) / 4
  );
  const waterTargetMl = Math.round(
    Math.max(2200, Math.min(4500, profile.currentWeightKg * 36 + 300))
  );

  const classification = classifyBodyDimensions(profile, latestMeasurement);
  const rec = recommendProgramForUser(profile, bmi, waistToHeightRatio, classification);

  const deltaKg = Math.abs(profile.currentWeightKg - profile.targetWeightKg);
  const pace = Math.max(0.25, Math.min(0.65, Math.abs(profile.weeklyWeightDeltaKg) || 0.4));
  const estimatedTimelineWeeks = Math.max(24, Math.min(52, Math.ceil(deltaKg / pace)));

  const firstMilestone =
    profile.currentWeightKg > profile.targetWeightKg + 2
      ? `Weeks 1–4: Complete ${profile.assessment.workoutDaysPerWeek} sessions/wk & trim ~1.5–2.0 kg steadily`
      : 'Weeks 1–4: Master movement tempo, hit protein daily & add +1–2 reps per lift';

  const longTermTarget = `Reach ~${profile.targetWeightKg} kg (${classification.bodyShape} -> balanced athletic V-taper) across ~${estimatedTimelineWeeks} estimated weeks`;

  const adaptiveStageOrder = getAdaptiveStageOrder(
    progId,
    profile.assessment.trainingExperience,
    bmi
  );

  return {
    bmi,
    bmiClassification,
    healthyWeightRangeKg,
    waistToHeightRatio,
    waistToHipRatio,
    bodyFatPct,
    bodyFatIsMeasured,
    bmrKcal,
    tdeeKcal,
    recommendedCaloriesKcal,
    proteinTargetG,
    carbsTargetG,
    fatTargetG,
    waterTargetMl,
    safetyFloorApplied,
    classification,
    recommendedProgramId: rec.programId,
    recommendationRationale: rec.rationale,
    firstMilestone,
    longTermTarget,
    estimatedTimelineWeeks,
    adaptiveStageOrder,
  };
}
