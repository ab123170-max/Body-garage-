import type { FitPlannerState, UserProfile } from '../shared/types.ts';

export function getLocalDateStr(daysOffset = 0): string {
  const d = new Date();
  d.setDate(d.getDate() + daysOffset);
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function calculateSafeCalorieTarget(
  profile: Pick<
    UserProfile,
    'age' | 'sex' | 'heightCm' | 'currentWeightKg' | 'activityLevel' | 'weeklyWeightDeltaKg'
  >
): {
  bmr: number;
  tdee: number;
  targetKcal: number;
  safetyFloorApplied: boolean;
} {
  const sexOffset = profile.sex === 'male' ? 5 : profile.sex === 'female' ? -161 : -78;
  const bmr = Math.round(
    10 * profile.currentWeightKg + 6.25 * profile.heightCm - 5 * profile.age + sexOffset
  );
  const multMap: Record<UserProfile['activityLevel'], number> = {
    sedentary: 1.2,
    light: 1.375,
    moderate: 1.55,
    active: 1.725,
    athlete: 1.9,
  };
  const tdee = Math.round(bmr * (multMap[profile.activityLevel] || 1.55));
  const rawTarget = Math.round(tdee + profile.weeklyWeightDeltaKg * 1100);
  const safeFloor = profile.sex === 'male' ? 1500 : 1200;
  const safetyFloorApplied = rawTarget < safeFloor;
  return {
    bmr,
    tdee,
    targetKcal: Math.max(safeFloor, rawTarget),
    safetyFloorApplied,
  };
}

export function calculateAssessmentRecommendations(profile: UserProfile): {
  bmi: number;
  maintenanceKcal: number;
  dailyCalorieTarget: number;
  proteinG: number;
  carbsG: number;
  fatG: number;
  timelineWeeks: number;
  safetyFloorApplied: boolean;
} {
  const heightM = profile.heightCm / 100;
  const bmi = heightM > 0 ? +(profile.currentWeightKg / (heightM * heightM)).toFixed(1) : 22;
  const calc = calculateSafeCalorieTarget(profile);

  // Protein: ~1.8–2.1g per kg lean/target mass, capped sensibly
  const refWeight = Math.min(profile.currentWeightKg, Math.max(profile.targetWeightKg, profile.currentWeightKg * 0.92));
  const proteinG = Math.round(Math.max(100, Math.min(230, refWeight * 2.0)));
  const fatG = Math.round(Math.max(45, (calc.targetKcal * 0.25) / 9));
  const remainingKcalForCarbs = Math.max(240, calc.targetKcal - proteinG * 4 - fatG * 9);
  const carbsG = Math.round(remainingKcalForCarbs / 4);

  const deltaKg = Math.abs(profile.currentWeightKg - profile.targetWeightKg);
  const paceKgPerWeek = Math.max(0.25, Math.min(0.65, Math.abs(profile.weeklyWeightDeltaKg) || 0.4));
  const rawWeeks = Math.ceil(deltaKg / paceKgPerWeek);
  // Healthy 6-12 month transformation timeline (24 to 52 weeks)
  const timelineWeeks = Math.max(24, Math.min(52, Math.max(24, rawWeeks)));

  return {
    bmi,
    maintenanceKcal: calc.tdee,
    dailyCalorieTarget: calc.targetKcal,
    proteinG,
    carbsG,
    fatG,
    timelineWeeks,
    safetyFloorApplied: calc.safetyFloorApplied,
  };
}

export function createDefaultState(): FitPlannerState {
  const today = getLocalDateStr(0);
  const d1 = getLocalDateStr(-1);
  const d2 = getLocalDateStr(-2);
  const d3 = getLocalDateStr(-3);
  const d4 = getLocalDateStr(-4);
  const d5 = getLocalDateStr(-5);
  const d6 = getLocalDateStr(-6);
  const d9 = getLocalDateStr(-9);
  const d12 = getLocalDateStr(-12);
  const d14 = getLocalDateStr(-14);
  const d18 = getLocalDateStr(-18);
  const d21 = getLocalDateStr(-21);
  const d25 = getLocalDateStr(-25);
  const d28 = getLocalDateStr(-28);

  const nowIso = new Date().toISOString();

  return {
    profile: {
      id: 'local_athlete',
      email: '',
      name: 'Aarav Sharma',
      age: 26,
      sex: 'male',
      heightCm: 176,
      startingWeightKg: 80.5,
      currentWeightKg: 77.2,
      targetWeightKg: 72.5,
      bodyFatSource: 'none',
      activityLevel: 'moderate',
      goal: 'Aesthetic Transformation',
      weeklyWeightDeltaKg: -0.4,
      dailyCalorieTarget: 2220,
      dailyProteinTargetG: 155,
      dailyCarbsTargetG: 255,
      dailyFatTargetG: 62,
      dailyFiberTargetG: 34,
      dailyStepGoal: 9000,
      dailyWaterMlGoal: 3000,
      dailySleepHoursGoal: 7.5,
      unitSystem: 'metric',
      theme: 'light',
      assessment: {
        trainingExperience: 'Intermediate',
        availableEquipment: ['Barbell', 'Dumbbells', 'Cables & Machines', 'Pull-Up Bar'],
        foodPreferences: 'Dal-Bhat-Tarkari, Soya chunks, Paneer, Curd, Eggs, Oats',
        dietaryApproach: 'high_protein_veg',
        dietaryRestrictions: 'None',
        foodAllergies: 'None',
        workoutDaysPerWeek: 6,
        injuriesOrLimitations: 'None',
        waistCm: 81.5,
        hipCm: 95.0,
        desiredPhysique: 'V-Taper Aesthetic',
        selectedProgramId: 'aesthetic_physique',
        language: 'en',
        onboardingCompleted: true,
        currentTransformationStage: 5,
        programStartDate: d28,
        estimatedTimelineWeeks: 28,
        updatedAt: nowIso,
      },
      updatedAt: nowIso,
    },
    workouts: [
      {
        id: 'wk_seed_1',
        name: 'Monday · Chest + Triceps',
        category: 'Hypertrophy',
        startedAt: `${d1}T07:15:00Z`,
        completedAt: `${d1}T08:02:00Z`,
        durationSeconds: 2820,
        estimatedCaloriesBurned: 340,
        totalVolumeKg: 5420,
        sourceDevice: 'android',
        updatedAt: `${d1}T08:02:00Z`,
        exercises: [
          {
            exerciseId: 'ex_bench_press',
            exerciseName: 'Bench Press',
            primaryMuscles: ['Chest'],
            secondaryMuscles: ['Triceps', 'Shoulders'],
            restSeconds: 120,
            sets: [
              { id: 's1', setNumber: 1, type: 'warmup', weightKg: 50, reps: 10, rpe: 6, formQuality: 'clean', completed: true },
              { id: 's2', setNumber: 2, type: 'normal', weightKg: 75, reps: 10, rpe: 8, formQuality: 'clean', completed: true },
              { id: 's3', setNumber: 3, type: 'normal', weightKg: 75, reps: 10, rpe: 8.5, formQuality: 'clean', completed: true, isPr: true },
              { id: 's4', setNumber: 4, type: 'normal', weightKg: 75, reps: 10, rpe: 8.5, formQuality: 'clean', completed: true },
            ],
          },
          {
            exerciseId: 'ex_overhead_press',
            exerciseName: 'Shoulder Press',
            primaryMuscles: ['Shoulders'],
            secondaryMuscles: ['Triceps', 'Abs'],
            restSeconds: 120,
            sets: [
              { id: 's4b', setNumber: 1, type: 'normal', weightKg: 45, reps: 9, rpe: 8, formQuality: 'clean', completed: true },
              { id: 's4c', setNumber: 2, type: 'normal', weightKg: 45, reps: 9, rpe: 8.5, formQuality: 'clean', completed: true },
              { id: 's4d', setNumber: 3, type: 'normal', weightKg: 45, reps: 8, rpe: 8.5, formQuality: 'clean', completed: true },
            ],
          },
          {
            exerciseId: 'ex_triceps_pushdown',
            exerciseName: 'Triceps Pushdown',
            primaryMuscles: ['Triceps'],
            secondaryMuscles: ['Forearms'],
            restSeconds: 60,
            sets: [
              { id: 's4e', setNumber: 1, type: 'normal', weightKg: 25, reps: 14, rpe: 8, formQuality: 'clean', completed: true },
              { id: 's4f', setNumber: 2, type: 'normal', weightKg: 25, reps: 14, rpe: 8.5, formQuality: 'clean', completed: true },
              { id: 's4g', setNumber: 3, type: 'normal', weightKg: 25, reps: 13, rpe: 8.5, formQuality: 'clean', completed: true },
            ],
          },
          {
            exerciseId: 'ex_pull_up',
            exerciseName: 'Pull-ups',
            primaryMuscles: ['Back'],
            secondaryMuscles: ['Biceps', 'Forearms', 'Abs'],
            restSeconds: 120,
            sets: [
              { id: 's5', setNumber: 1, type: 'normal', weightKg: 77.2, reps: 9, rpe: 8, formQuality: 'clean', completed: true },
              { id: 's6', setNumber: 2, type: 'normal', weightKg: 77.2, reps: 9, rpe: 8.5, formQuality: 'clean', completed: true },
              { id: 's7', setNumber: 3, type: 'normal', weightKg: 77.2, reps: 8, rpe: 8.5, formQuality: 'clean', completed: true },
            ],
          },
          {
            exerciseId: 'ex_dumbbell_curl',
            exerciseName: 'Dumbbell Biceps Curl',
            primaryMuscles: ['Biceps'],
            secondaryMuscles: ['Forearms'],
            restSeconds: 60,
            sets: [
              { id: 's8c', setNumber: 1, type: 'normal', weightKg: 14, reps: 12, rpe: 8, formQuality: 'clean', completed: true },
              { id: 's9c', setNumber: 2, type: 'normal', weightKg: 14, reps: 12, rpe: 8, formQuality: 'clean', completed: true },
              { id: 's10c', setNumber: 3, type: 'normal', weightKg: 14, reps: 12, rpe: 8.5, formQuality: 'clean', completed: true },
            ],
          },
        ],
      },
      {
        id: 'wk_seed_2',
        name: 'Wednesday · Legs + Abs',
        category: 'Strength training',
        startedAt: `${d3}T17:30:00Z`,
        completedAt: `${d3}T18:20:00Z`,
        durationSeconds: 3000,
        estimatedCaloriesBurned: 410,
        totalVolumeKg: 6680,
        sourceDevice: 'web',
        updatedAt: `${d3}T18:20:00Z`,
        exercises: [
          {
            exerciseId: 'ex_barbell_squat',
            exerciseName: 'Squats',
            primaryMuscles: ['Quadriceps', 'Glutes'],
            secondaryMuscles: ['Hamstrings', 'Abs', 'Calves'],
            restSeconds: 150,
            sets: [
              { id: 's11', setNumber: 1, type: 'normal', weightKg: 95, reps: 8, rpe: 8, formQuality: 'clean', completed: true },
              { id: 's12', setNumber: 2, type: 'normal', weightKg: 95, reps: 8, rpe: 8, formQuality: 'clean', completed: true, isPr: true },
              { id: 's13', setNumber: 3, type: 'normal', weightKg: 95, reps: 8, rpe: 8.5, formQuality: 'clean', completed: true },
            ],
          },
          {
            exerciseId: 'ex_leg_press',
            exerciseName: 'Leg Press',
            primaryMuscles: ['Quadriceps', 'Glutes'],
            secondaryMuscles: ['Hamstrings', 'Calves'],
            restSeconds: 120,
            sets: [
              { id: 's14', setNumber: 1, type: 'normal', weightKg: 155, reps: 11, rpe: 8, formQuality: 'clean', completed: true },
              { id: 's15', setNumber: 2, type: 'normal', weightKg: 155, reps: 11, rpe: 8.5, formQuality: 'clean', completed: true },
              { id: 's16', setNumber: 3, type: 'normal', weightKg: 155, reps: 10, rpe: 8.5, formQuality: 'clean', completed: true },
            ],
          },
          {
            exerciseId: 'ex_calf_raises',
            exerciseName: 'Standing Calf Raises',
            primaryMuscles: ['Calves'],
            secondaryMuscles: [],
            restSeconds: 45,
            sets: [
              { id: 's16ca', setNumber: 1, type: 'normal', weightKg: 50, reps: 18, rpe: 8, formQuality: 'clean', completed: true },
              { id: 's16cb', setNumber: 2, type: 'normal', weightKg: 50, reps: 18, rpe: 8.5, formQuality: 'clean', completed: true },
            ],
          },
        ],
      },
      {
        id: 'wk_seed_3',
        name: 'Thursday · Shoulders + Forearms + Abs',
        category: 'Hypertrophy',
        startedAt: `${d5}T07:00:00Z`,
        completedAt: `${d5}T07:42:00Z`,
        durationSeconds: 2520,
        estimatedCaloriesBurned: 295,
        totalVolumeKg: 2640,
        sourceDevice: 'android',
        updatedAt: `${d5}T07:42:00Z`,
        exercises: [
          {
            exerciseId: 'ex_lateral_raises',
            exerciseName: 'Dumbbell Lateral Raises',
            primaryMuscles: ['Shoulders'],
            secondaryMuscles: [],
            restSeconds: 60,
            sets: [
              { id: 's17l', setNumber: 1, type: 'normal', weightKg: 10, reps: 15, rpe: 8, formQuality: 'clean', completed: true },
              { id: 's18l', setNumber: 2, type: 'normal', weightKg: 10, reps: 15, rpe: 8.5, formQuality: 'clean', completed: true },
              { id: 's19l', setNumber: 3, type: 'normal', weightKg: 10, reps: 14, rpe: 8.5, formQuality: 'clean', completed: true },
            ],
          },
          {
            exerciseId: 'ex_wrist_curls',
            exerciseName: 'Wrist Curls',
            primaryMuscles: ['Forearms'],
            secondaryMuscles: [],
            restSeconds: 45,
            sets: [
              { id: 's20w', setNumber: 1, type: 'normal', weightKg: 12, reps: 18, rpe: 8, formQuality: 'clean', completed: true },
              { id: 's20w2', setNumber: 2, type: 'normal', weightKg: 12, reps: 18, rpe: 8, formQuality: 'clean', completed: true },
            ],
          },
          {
            exerciseId: 'ex_reverse_crunches',
            exerciseName: 'Reverse Crunches',
            primaryMuscles: ['Abs'],
            secondaryMuscles: ['Quadriceps'],
            restSeconds: 45,
            sets: [
              { id: 's21r', setNumber: 1, type: 'normal', weightKg: 77.2, reps: 15, rpe: 8, formQuality: 'clean', completed: true },
              { id: 's22r', setNumber: 2, type: 'normal', weightKg: 77.2, reps: 15, rpe: 8.5, formQuality: 'clean', completed: true },
            ],
          },
        ],
      },
      {
        id: 'wk_seed_4',
        name: 'Upper Body Foundation',
        category: 'Strength training',
        startedAt: `${d9}T07:20:00Z`,
        completedAt: `${d9}T08:05:00Z`,
        durationSeconds: 2700,
        estimatedCaloriesBurned: 325,
        totalVolumeKg: 4920,
        sourceDevice: 'android',
        updatedAt: `${d9}T08:05:00Z`,
        exercises: [
          {
            exerciseId: 'ex_bench_press',
            exerciseName: 'Bench Press',
            primaryMuscles: ['Chest'],
            secondaryMuscles: ['Triceps', 'Shoulders'],
            restSeconds: 120,
            sets: [
              { id: 's23', setNumber: 1, type: 'normal', weightKg: 72.5, reps: 9, rpe: 8, formQuality: 'clean', completed: true },
              { id: 's24', setNumber: 2, type: 'normal', weightKg: 72.5, reps: 9, rpe: 8.5, formQuality: 'clean', completed: true },
              { id: 's25', setNumber: 3, type: 'normal', weightKg: 72.5, reps: 8, rpe: 8.5, formQuality: 'clean', completed: true },
            ],
          },
          {
            exerciseId: 'ex_overhead_press',
            exerciseName: 'Shoulder Press',
            primaryMuscles: ['Shoulders'],
            secondaryMuscles: ['Triceps', 'Abs'],
            restSeconds: 120,
            sets: [
              { id: 's26', setNumber: 1, type: 'normal', weightKg: 42.5, reps: 9, rpe: 8, formQuality: 'clean', completed: true },
              { id: 's27', setNumber: 2, type: 'normal', weightKg: 42.5, reps: 9, rpe: 8.5, formQuality: 'clean', completed: true },
            ],
          },
          {
            exerciseId: 'ex_dumbbell_curl',
            exerciseName: 'Dumbbell Biceps Curl',
            primaryMuscles: ['Biceps'],
            secondaryMuscles: ['Forearms'],
            restSeconds: 60,
            sets: [
              { id: 's28', setNumber: 1, type: 'normal', weightKg: 14, reps: 11, rpe: 8, formQuality: 'clean', completed: true },
              { id: 's29', setNumber: 2, type: 'normal', weightKg: 14, reps: 10, rpe: 8.5, formQuality: 'clean', completed: true },
            ],
          },
        ],
      },
      {
        id: 'wk_seed_5',
        name: 'Lower Body Foundation',
        category: 'Hypertrophy',
        startedAt: `${d12}T17:30:00Z`,
        completedAt: `${d12}T18:15:00Z`,
        durationSeconds: 2700,
        estimatedCaloriesBurned: 380,
        totalVolumeKg: 5900,
        sourceDevice: 'web',
        updatedAt: `${d12}T18:15:00Z`,
        exercises: [
          {
            exerciseId: 'ex_barbell_squat',
            exerciseName: 'Squats',
            primaryMuscles: ['Quadriceps', 'Glutes'],
            secondaryMuscles: ['Hamstrings', 'Abs', 'Calves'],
            restSeconds: 150,
            sets: [
              { id: 's30', setNumber: 1, type: 'normal', weightKg: 90, reps: 7, rpe: 8, formQuality: 'clean', completed: true },
              { id: 's31', setNumber: 2, type: 'normal', weightKg: 90, reps: 7, rpe: 8, formQuality: 'clean', completed: true },
              { id: 's32', setNumber: 3, type: 'normal', weightKg: 90, reps: 6, rpe: 8.5, formQuality: 'clean', completed: true },
            ],
          },
          {
            exerciseId: 'ex_romanian_deadlift',
            exerciseName: 'Romanian Deadlift',
            primaryMuscles: ['Hamstrings', 'Glutes'],
            secondaryMuscles: ['Back', 'Forearms', 'Abs'],
            restSeconds: 120,
            sets: [
              { id: 's33', setNumber: 1, type: 'normal', weightKg: 85, reps: 10, rpe: 8, formQuality: 'clean', completed: true },
              { id: 's34', setNumber: 2, type: 'normal', weightKg: 85, reps: 10, rpe: 8.5, formQuality: 'clean', completed: true },
            ],
          },
        ],
      },
      {
        id: 'wk_seed_6',
        name: 'Stage 1 Upper Baseline',
        category: 'Strength training',
        startedAt: `${d18}T07:15:00Z`,
        completedAt: `${d18}T08:00:00Z`,
        durationSeconds: 2700,
        estimatedCaloriesBurned: 315,
        totalVolumeKg: 4380,
        sourceDevice: 'android',
        updatedAt: `${d18}T08:00:00Z`,
        exercises: [
          {
            exerciseId: 'ex_bench_press',
            exerciseName: 'Bench Press',
            primaryMuscles: ['Chest'],
            secondaryMuscles: ['Triceps', 'Shoulders'],
            restSeconds: 120,
            sets: [
              { id: 's35', setNumber: 1, type: 'normal', weightKg: 67.5, reps: 8, rpe: 8, formQuality: 'clean', completed: true },
              { id: 's36', setNumber: 2, type: 'normal', weightKg: 67.5, reps: 8, rpe: 8, formQuality: 'clean', completed: true },
              { id: 's37', setNumber: 3, type: 'normal', weightKg: 67.5, reps: 8, rpe: 8.5, formQuality: 'clean', completed: true },
            ],
          },
          {
            exerciseId: 'ex_pull_up',
            exerciseName: 'Pull-ups',
            primaryMuscles: ['Back'],
            secondaryMuscles: ['Biceps', 'Forearms', 'Abs'],
            restSeconds: 120,
            sets: [
              { id: 's38', setNumber: 1, type: 'normal', weightKg: 79.0, reps: 7, rpe: 8.5, formQuality: 'clean', completed: true },
              { id: 's39', setNumber: 2, type: 'normal', weightKg: 79.0, reps: 7, rpe: 8.5, formQuality: 'clean', completed: true },
            ],
          },
          {
            exerciseId: 'ex_dumbbell_curl',
            exerciseName: 'Dumbbell Biceps Curl',
            primaryMuscles: ['Biceps'],
            secondaryMuscles: ['Forearms'],
            restSeconds: 60,
            sets: [
              { id: 's40', setNumber: 1, type: 'normal', weightKg: 12, reps: 12, rpe: 8, formQuality: 'clean', completed: true },
              { id: 's41', setNumber: 2, type: 'normal', weightKg: 12, reps: 12, rpe: 8, formQuality: 'clean', completed: true },
            ],
          },
        ],
      },
      {
        id: 'wk_seed_7',
        name: 'Stage 1 Lower Baseline',
        category: 'Hypertrophy',
        startedAt: `${d25}T17:30:00Z`,
        completedAt: `${d25}T18:12:00Z`,
        durationSeconds: 2520,
        estimatedCaloriesBurned: 350,
        totalVolumeKg: 4950,
        sourceDevice: 'web',
        updatedAt: `${d25}T18:12:00Z`,
        exercises: [
          {
            exerciseId: 'ex_barbell_squat',
            exerciseName: 'Squats',
            primaryMuscles: ['Quadriceps', 'Glutes'],
            secondaryMuscles: ['Hamstrings', 'Abs', 'Calves'],
            restSeconds: 150,
            sets: [
              { id: 's42', setNumber: 1, type: 'normal', weightKg: 82.5, reps: 7, rpe: 8, formQuality: 'clean', completed: true },
              { id: 's43', setNumber: 2, type: 'normal', weightKg: 82.5, reps: 7, rpe: 8, formQuality: 'clean', completed: true },
              { id: 's44', setNumber: 3, type: 'normal', weightKg: 82.5, reps: 6, rpe: 8.5, formQuality: 'clean', completed: true },
            ],
          },
          {
            exerciseId: 'ex_romanian_deadlift',
            exerciseName: 'Romanian Deadlift',
            primaryMuscles: ['Hamstrings', 'Glutes'],
            secondaryMuscles: ['Back', 'Forearms', 'Abs'],
            restSeconds: 120,
            sets: [
              { id: 's45', setNumber: 1, type: 'normal', weightKg: 77.5, reps: 9, rpe: 8, formQuality: 'clean', completed: true },
              { id: 's46', setNumber: 2, type: 'normal', weightKg: 77.5, reps: 9, rpe: 8.5, formQuality: 'clean', completed: true },
            ],
          },
        ],
      },
    ],
    customRoutines: [],
    nutrition: [
      {
        id: 'nut_1',
        date: today,
        mealType: 'breakfast',
        foodName: 'Rolled Oats (Jaulo / Oatmeal Dry)',
        servingGrams: 65,
        caloriesKcal: 246,
        proteinG: 8.6,
        carbsG: 44.0,
        fatG: 4.2,
        fiberG: 6.6,
        isEstimated: true,
        source: 'database',
        updatedAt: nowIso,
      },
      {
        id: 'nut_2',
        date: today,
        mealType: 'breakfast',
        foodName: 'Whole / Toned Cow Milk (Dudh)',
        servingGrams: 250,
        caloriesKcal: 150,
        proteinG: 8.3,
        carbsG: 12.0,
        fatG: 8.0,
        fiberG: 0,
        isEstimated: true,
        source: 'database',
        updatedAt: nowIso,
      },
      {
        id: 'nut_3',
        date: today,
        mealType: 'mid_morning',
        foodName: 'Roasted / Dry Soybeans (Bhatmas)',
        servingGrams: 40,
        caloriesKcal: 178,
        proteinG: 14.6,
        carbsG: 12.1,
        fatG: 8.0,
        fiberG: 3.7,
        isEstimated: true,
        source: 'database',
        updatedAt: nowIso,
      },
      {
        id: 'nut_4',
        date: today,
        mealType: 'lunch',
        foodName: 'Steamed Rice (Bhat — White/Brown)',
        servingGrams: 220,
        caloriesKcal: 286,
        proteinG: 5.9,
        carbsG: 62.0,
        fatG: 0.7,
        fiberG: 1.3,
        isEstimated: true,
        source: 'database',
        updatedAt: nowIso,
      },
      {
        id: 'nut_5',
        date: today,
        mealType: 'lunch',
        foodName: 'Fresh Paneer (Cottage Cheese Block)',
        servingGrams: 110,
        caloriesKcal: 292,
        proteinG: 20.1,
        carbsG: 1.3,
        fatG: 22.9,
        fiberG: 0,
        isEstimated: true,
        source: 'database',
        updatedAt: nowIso,
      },
      {
        id: 'nut_6',
        date: today,
        mealType: 'post_workout',
        foodName: 'Soya Chunks / Nutri Nuggets (Dry wt.)',
        servingGrams: 50,
        caloriesKcal: 173,
        proteinG: 26.0,
        carbsG: 16.5,
        fatG: 0.3,
        fiberG: 6.5,
        isEstimated: true,
        source: 'database',
        updatedAt: nowIso,
      },
    ],
    favoriteMeals: [
      {
        id: 'fav_1',
        name: 'Post-Workout Soya Chunks + Dahi Bowl',
        mealType: 'post_workout',
        dietaryApproach: 'high_protein_veg',
        items: [
          { foodId: 'food_soya_chunks', grams: 50 },
          { foodId: 'food_curd_dahi', grams: 180 },
        ],
        updatedAt: nowIso,
      },
      {
        id: 'fav_2',
        name: 'Nepali Dal-Bhat-Paneer-Saag Lunch',
        mealType: 'lunch',
        dietaryApproach: 'high_protein_veg',
        items: [
          { foodId: 'food_steamed_rice', grams: 220 },
          { foodId: 'food_dal_cooked', grams: 220 },
          { foodId: 'food_paneer', grams: 110 },
          { foodId: 'food_spinach_saag', grams: 150 },
        ],
        updatedAt: nowIso,
      },
    ],
    waterLogs: [
      { date: today, amountMl: 1850, updatedAt: nowIso },
      { date: d1, amountMl: 2900, updatedAt: `${d1}T21:00:00Z` },
      { date: d2, amountMl: 2700, updatedAt: `${d2}T21:00:00Z` },
    ],
    weightHistory: [
      { id: 'wt_1', date: d28, weightKg: 80.5, source: 'manual', note: 'Assessment baseline', updatedAt: `${d28}T07:30:00Z` },
      { id: 'wt_2', date: d21, weightKg: 79.8, source: 'manual', updatedAt: `${d21}T07:30:00Z` },
      { id: 'wt_3', date: d14, weightKg: 78.9, source: 'manual', updatedAt: `${d14}T07:30:00Z` },
      { id: 'wt_4', date: d6, weightKg: 78.1, source: 'manual', updatedAt: `${d6}T07:30:00Z` },
      { id: 'wt_5', date: d3, weightKg: 77.6, source: 'manual', updatedAt: `${d3}T07:30:00Z` },
      { id: 'wt_6', date: today, weightKg: 77.2, source: 'manual', note: 'Morning weigh-in', updatedAt: nowIso },
    ],
    bodyMeasurements: [
      {
        id: 'bm_start',
        date: d28,
        weightKg: 80.5,
        waistCm: 88.5,
        chestCm: 100.0,
        shoulderCm: 115.0,
        armCm: 35.0,
        thighCm: 56.5,
        estimatedBodyFatPct: 19.8,
        bodyFatMethod: 'navy_estimate',
        note: 'Stage 1 Baseline',
        updatedAt: `${d28}T08:00:00Z`,
      },
      {
        id: 'bm_mid',
        date: d14,
        weightKg: 78.9,
        waistCm: 85.8,
        chestCm: 101.2,
        shoulderCm: 116.5,
        armCm: 35.5,
        thighCm: 57.2,
        estimatedBodyFatPct: 18.1,
        bodyFatMethod: 'navy_estimate',
        note: 'Mid-block check-in',
        updatedAt: `${d14}T08:00:00Z`,
      },
      {
        id: 'bm_now',
        date: today,
        weightKg: 77.2,
        waistCm: 83.2,
        chestCm: 102.5,
        shoulderCm: 118.2,
        armCm: 36.1,
        thighCm: 57.8,
        estimatedBodyFatPct: 16.4,
        bodyFatMethod: 'navy_estimate',
        note: 'Stage 2 check-in',
        updatedAt: nowIso,
      },
    ],
    progressPhotos: [],
    walkingSessions: [
      {
        id: 'walk_today',
        date: today,
        startedAt: `${today}T07:40:00Z`,
        endedAt: `${today}T08:18:00Z`,
        durationSeconds: 2280,
        steps: 5420,
        distanceMeters: 4120,
        estimatedKcal: 215,
        gpsEnabled: true,
        stepSource: 'sensor',
        updatedAt: nowIso,
        routePoints: [
          { lat: 27.7172, lng: 85.3240, timestamp: `${today}T07:40:00Z` },
          { lat: 27.7191, lng: 85.3274, timestamp: `${today}T07:49:00Z` },
          { lat: 27.7214, lng: 85.3302, timestamp: `${today}T07:58:00Z` },
          { lat: 27.7198, lng: 85.3335, timestamp: `${today}T08:08:00Z` },
          { lat: 27.7176, lng: 85.3289, timestamp: `${today}T08:18:00Z` },
        ],
      },
      {
        id: 'walk_d1',
        date: d1,
        startedAt: `${d1}T18:10:00Z`,
        endedAt: `${d1}T19:05:00Z`,
        durationSeconds: 3300,
        steps: 9480,
        distanceMeters: 7210,
        estimatedKcal: 365,
        gpsEnabled: false,
        stepSource: 'health_connect',
        updatedAt: `${d1}T19:05:00Z`,
        routePoints: [],
      },
      {
        id: 'walk_d2',
        date: d2,
        startedAt: `${d2}T12:15:00Z`,
        endedAt: `${d2}T12:55:00Z`,
        durationSeconds: 2400,
        steps: 8150,
        distanceMeters: 6180,
        estimatedKcal: 310,
        gpsEnabled: false,
        stepSource: 'health_connect',
        updatedAt: `${d2}T12:55:00Z`,
        routePoints: [],
      },
      {
        id: 'walk_d4',
        date: d4,
        startedAt: `${d4}T17:45:00Z`,
        endedAt: `${d4}T18:40:00Z`,
        durationSeconds: 3300,
        steps: 10240,
        distanceMeters: 7810,
        estimatedKcal: 392,
        gpsEnabled: false,
        stepSource: 'sensor',
        updatedAt: `${d4}T18:40:00Z`,
        routePoints: [],
      },
    ],
    recoveryLogs: [
      {
        date: today,
        sleepHours: 7.6,
        sleepSource: 'manual',
        sorenessLevel: 2,
        readinessScore: 84,
        restDay: false,
        stretchingCompleted: true,
        mobilityMinutes: 15,
        fatigueFlag: false,
        notes: 'Good morning energy, ready for upper hypertrophy.',
        updatedAt: nowIso,
      },
      {
        date: d1,
        sleepHours: 7.2,
        sleepSource: 'health_connect',
        sorenessLevel: 3,
        readinessScore: 76,
        restDay: false,
        stretchingCompleted: true,
        mobilityMinutes: 12,
        fatigueFlag: false,
        updatedAt: `${d1}T22:00:00Z`,
      },
      {
        date: d2,
        sleepHours: 8.1,
        sleepSource: 'health_connect',
        sorenessLevel: 1,
        readinessScore: 91,
        restDay: true,
        stretchingCompleted: true,
        mobilityMinutes: 20,
        fatigueFlag: false,
        updatedAt: `${d2}T22:00:00Z`,
      },
    ],
    healthConnect: {
      steps: false,
      exerciseSessions: false,
      distance: false,
      activeCalories: false,
      heartRate: false,
      sleep: false,
      weight: false,
      height: false,
      activityIntensity: false,
    },
    notifications: {
      workoutReminders: true,
      workoutTime: '07:00',
      waterReminders: true,
      waterIntervalHours: 2,
      mealReminders: true,
      walkingGoalAlerts: true,
      restDayReminders: true,
      weightCheckInReminders: true,
      streakProtection: true,
      quietHoursStart: '22:30',
      quietHoursEnd: '06:30',
      updatedAt: nowIso,
    },
  };
}
