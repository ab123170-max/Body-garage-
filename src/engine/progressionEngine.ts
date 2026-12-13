import { EXERCISES } from '../data/exercises.ts';
import {
  TRACKED_MUSCLES,
  type ExerciseDefinition,
  type ExerciseProgressionReport,
  type ExerciseSessionHistoryPoint,
  type FormQuality,
  type MuscleGroup,
  type MuscleProgressionSummary,
  type PersonalRecord,
  type ProgressionMethod,
  type RecoveryLog,
  type WorkoutSessionLog,
} from '../shared/types.ts';

function getExerciseDef(exerciseId: string): ExerciseDefinition | undefined {
  return EXERCISES.find((e) => e.id === exerciseId);
}

export function computeMuscleReadinessMap(
  workouts: WorkoutSessionLog[],
  recoveryLogs: RecoveryLog[]
): Record<Exclude<MuscleGroup, 'Full Body'>, number> {
  const nowMs = Date.now();
  const latestRecovery = [...recoveryLogs].sort((a, b) => b.date.localeCompare(a.date))[0];
  const sleepPenalty =
    latestRecovery && latestRecovery.sleepHours < 6.5 ? (6.5 - latestRecovery.sleepHours) * 8 : 0;
  const sorenessPenalty =
    latestRecovery && latestRecovery.sorenessLevel >= 4
      ? (latestRecovery.sorenessLevel - 3) * 10
      : 0;

  const map = {} as Record<Exclude<MuscleGroup, 'Full Body'>, number>;
  for (const muscle of TRACKED_MUSCLES) {
    let fatigue = sleepPenalty + sorenessPenalty;
    for (const wk of workouts) {
      if (wk.deleted) continue;
      const hoursAgo = Math.max(0, (nowMs - Date.parse(wk.completedAt)) / 3600000);
      if (hoursAgo > 72) continue;
      for (const ex of wk.exercises) {
        const def = getExerciseDef(ex.exerciseId);
        const primary = ex.primaryMuscles.length > 0 ? ex.primaryMuscles : def?.primaryMuscles || [];
        const secondary = ex.secondaryMuscles || def?.secondaryMuscles || [];
        const completedSets = ex.sets.filter((s) => s.completed && s.type !== 'warmup').length;
        if (completedSets === 0) continue;

        const decay = Math.max(0, 1 - hoursAgo / 72);
        if (primary.includes(muscle) || primary.includes('Full Body')) {
          fatigue += completedSets * 6.5 * decay;
        } else if (secondary.includes(muscle)) {
          fatigue += completedSets * 3.0 * decay;
        }
      }
    }
    map[muscle] = Math.max(25, Math.min(100, Math.round(100 - fatigue)));
  }
  return map;
}

export function getRecoveryStatusLabel(
  readiness: number
): 'Ready' | 'Moderate Fatigue' | 'Needs Recovery' {
  if (readiness >= 75) return 'Ready';
  if (readiness >= 55) return 'Moderate Fatigue';
  return 'Needs Recovery';
}

export function computeExerciseProgressionReport(
  exerciseId: string,
  workouts: WorkoutSessionLog[],
  muscleReadiness: Record<Exclude<MuscleGroup, 'Full Body'>, number>,
  prMap: Map<string, PersonalRecord>
): ExerciseProgressionReport | null {
  const def = getExerciseDef(exerciseId);
  if (!def) return null;

  // Chronological order (oldest -> newest)
  const chronological = workouts
    .filter((w) => !w.deleted)
    .sort((a, b) => a.completedAt.localeCompare(b.completedAt));

  const history: ExerciseSessionHistoryPoint[] = [];
  for (const wk of chronological) {
    const found = wk.exercises.find((e) => e.exerciseId === exerciseId);
    if (!found) continue;
    const workingSets = found.sets.filter((s) => s.completed && s.type !== 'warmup');
    const setsUsed = workingSets.length > 0 ? workingSets : found.sets.filter((s) => s.completed);
    if (setsUsed.length === 0) continue;

    const topWeightKg = Math.max(...setsUsed.map((s) => s.weightKg));
    const repsCompleted = setsUsed.reduce((a, b) => a + b.reps, 0);
    const avgRepsPerSet = +(repsCompleted / setsUsed.length).toFixed(1);
    const volumeKg = Math.round(setsUsed.reduce((a, b) => a + b.weightKg * b.reps, 0));
    const est1RmKg = +Math.max(
      ...setsUsed.map((s) => s.weightKg * (1 + s.reps / 30))
    ).toFixed(1);

    const rpeValues = setsUsed.map((s) => s.rpe).filter((v): v is number => v !== undefined);
    const avgRpe =
      rpeValues.length > 0
        ? +(rpeValues.reduce((a, b) => a + b, 0) / rpeValues.length).toFixed(1)
        : null;

    const hasBreakdown = setsUsed.some((s) => s.formQuality === 'breakdown');
    const hasModerate = setsUsed.some((s) => s.formQuality === 'moderate');
    const formQuality: FormQuality = hasBreakdown
      ? 'breakdown'
      : hasModerate
      ? 'moderate'
      : 'clean';

    const prevPoint = history[history.length - 1];
    history.push({
      workoutId: wk.id,
      date: wk.completedAt.slice(0, 10),
      topWeightKg,
      previousWeightKg: prevPoint ? prevPoint.topWeightKg : null,
      setsCompleted: setsUsed.length,
      repsCompleted,
      avgRepsPerSet,
      volumeKg,
      est1RmKg,
      avgRpe,
      formQuality,
    });
  }

  const primaryMuscles = def.primaryMuscles.filter(
    (m): m is Exclude<MuscleGroup, 'Full Body'> => m !== 'Full Body'
  );
  const readinessPct =
    primaryMuscles.length > 0
      ? Math.min(...primaryMuscles.map((m) => muscleReadiness[m] ?? 85))
      : 85;
  const recoveryStatus = getRecoveryStatusLabel(readinessPct);

  const latest = history[history.length - 1];
  const previous = history.length >= 2 ? history[history.length - 2] : undefined;
  const first = history[0];

  const currentWeightKg = latest?.topWeightKg ?? 20;
  const previousWeightKg = previous?.topWeightKg ?? null;
  const setsCompleted = latest?.setsCompleted ?? 0;
  const repsCompleted = latest?.repsCompleted ?? 0;
  const currentVolumeKg = latest?.volumeKg ?? 0;
  const previousVolumeKg = previous?.volumeKg ?? null;

  const strengthDeltaKg =
    latest && first ? +(latest.est1RmKg - first.est1RmKg).toFixed(1) : 0;
  const strengthDeltaPct =
    latest && first && first.est1RmKg > 0
      ? +(((latest.est1RmKg - first.est1RmKg) / first.est1RmKg) * 100).toFixed(1)
      : 0;

  // Plateau detection: 3+ logged sessions and best 1RM hasn't improved over last 3 sessions
  let plateauDetected = false;
  let plateauReason: string | undefined;
  if (history.length >= 3) {
    const recent3 = history.slice(-3);
    const maxRecent = Math.max(...recent3.map((h) => h.est1RmKg));
    const firstOf3 = recent3[0].est1RmKg;
    const minVol = Math.min(...recent3.map((h) => h.volumeKg));
    const maxVol = Math.max(...recent3.map((h) => h.volumeKg));
    if (maxRecent <= firstOf3 + 0.3 && maxVol - minVol < currentVolumeKg * 0.03) {
      plateauDetected = true;
      plateauReason =
        'Estimated 1RM and working volume have stayed flat across the last 3 sessions.';
    }
  }

  // Intelligent Rule Engine prioritizing safe, measurable muscle growth
  let recommendedMethod: ProgressionMethod = 'Double progression';
  let recommendationHeadline = '';
  let recommendationDetail = '';
  let suggestedTargetWeightKg = currentWeightKg;
  let suggestedTargetReps = def.repRangeMin;
  let suggestedTargetSets = def.defaultSets;

  if (!latest) {
    recommendedMethod = 'Double progression';
    recommendationHeadline = `Start baseline at ${def.defaultSets} × ${def.repRangeMin}-${def.repRangeMax}`;
    recommendationDetail =
      'Establish clean technique and controlled tempo before increasing load.';
    suggestedTargetSets = def.defaultSets;
    suggestedTargetReps = def.repRangeMin;
  } else if (readinessPct < 55) {
    // Rule 1: Reduce training volume when recovery is insufficient
    recommendedMethod = 'Deload and recovery management';
    suggestedTargetSets = Math.max(2, latest.setsCompleted - 1);
    suggestedTargetWeightKg = +(currentWeightKg * 0.9).toFixed(1);
    suggestedTargetReps = Math.max(def.repRangeMin, Math.round(latest.avgRepsPerSet));
    recommendationHeadline = `Deload volume (-1 set, ${suggestedTargetWeightKg} kg) — recovery at ${readinessPct}%`;
    recommendationDetail =
      'Target muscle readiness is low. Reduce volume today to restore performance without forcing load.';
  } else if (latest.formQuality === 'breakdown' || (latest.avgRpe !== null && latest.avgRpe >= 9.5)) {
    // Rule 2: Never force weight increases when technique breaks down
    recommendedMethod = 'Repetition progression';
    suggestedTargetWeightKg = currentWeightKg;
    suggestedTargetReps = Math.max(def.repRangeMin, Math.floor(latest.avgRepsPerSet));
    suggestedTargetSets = latest.setsCompleted;
    recommendationHeadline = `Consolidate ${currentWeightKg} kg × ${suggestedTargetReps} with clean form`;
    recommendationDetail =
      'Previous session showed high exertion or form breakdown. Repeat current weight until all reps are crisp.';
  } else if (plateauDetected) {
    // Rule 3: Plateau detected -> suggest variation or volume/difficulty progression
    if (def.progressionUpgradeId && latest.avgRepsPerSet >= def.repRangeMax) {
      recommendedMethod = 'Exercise difficulty progression';
      const upgrade = getExerciseDef(def.progressionUpgradeId);
      recommendationHeadline = `Plateau detected — advance to ${upgrade?.name || 'harder variation'}`;
      recommendationDetail =
        'You have maxed out this movement across recent sessions. Progress difficulty or swap variation.';
    } else {
      recommendedMethod = 'Set progression';
      suggestedTargetSets = Math.min(def.defaultSets + 1, latest.setsCompleted + 1);
      suggestedTargetWeightKg = currentWeightKg;
      suggestedTargetReps = Math.min(def.repRangeMax, Math.ceil(latest.avgRepsPerSet));
      recommendationHeadline = `Plateau detected — add 1 working set (${suggestedTargetSets} sets) or swap variation`;
      recommendationDetail = `${plateauReason} Adding controlled volume or rotating a substitution breaks adaptation.`;
    }
  } else if (
    latest.avgRepsPerSet >= def.repRangeMax &&
    latest.formQuality === 'clean' &&
    (latest.avgRpe === null || latest.avgRpe <= 8.5)
  ) {
    // Rule 4: Upper rep target reached consistently with clean technique -> small weight increase
    if (def.weightIncrementKg > 0) {
      recommendedMethod = 'Progressive weight loading';
      suggestedTargetWeightKg = +(currentWeightKg + def.weightIncrementKg).toFixed(2);
      suggestedTargetReps = def.repRangeMin;
      suggestedTargetSets = latest.setsCompleted;
      recommendationHeadline = `Add +${def.weightIncrementKg} kg → ${suggestedTargetWeightKg} kg × ${def.repRangeMin} reps`;
      recommendationDetail = `You reached the top of the ${def.repRangeMin}-${def.repRangeMax} rep target cleanly. Reset to ${def.repRangeMin} reps at the new load.`;
    } else if (def.progressionUpgradeId) {
      recommendedMethod = 'Exercise difficulty progression';
      const upgrade = getExerciseDef(def.progressionUpgradeId);
      recommendationHeadline = `Ready for difficulty progression: ${upgrade?.name || 'next variation'}`;
      recommendationDetail =
        'Bodyweight reps exceed target range cleanly. Advance leverage difficulty or add external load.';
    } else {
      recommendedMethod = 'Set progression';
      suggestedTargetSets = latest.setsCompleted + 1;
      suggestedTargetReps = def.repRangeMax;
      recommendationHeadline = `Add 1 set (${suggestedTargetSets} × ${def.repRangeMax})`;
      recommendationDetail = 'Increase total working sets to drive progressive volume.';
    }
  } else {
    // Rule 5: Double progression — increase reps before weight
    const nextRep = Math.min(def.repRangeMax, Math.ceil(latest.avgRepsPerSet) + 1);
    recommendedMethod =
      latest.setsCompleted < def.defaultSets ? 'Training volume progression' : 'Double progression';
    suggestedTargetWeightKg = currentWeightKg;
    suggestedTargetReps = nextRep;
    suggestedTargetSets = Math.max(def.defaultSets, latest.setsCompleted);
    recommendationHeadline = `Increase reps to ${nextRep} at ${currentWeightKg} kg (${suggestedTargetSets} sets)`;
    recommendationDetail = `Double progression: build up to ${def.repRangeMax} clean reps per set before adding ${def.weightIncrementKg || 2.5} kg.`;
  }

  return {
    exerciseId: def.id,
    exerciseName: def.name,
    difficulty: def.difficulty,
    primaryMuscles: def.primaryMuscles,
    currentWeightKg,
    previousWeightKg,
    setsCompleted,
    repsCompleted,
    currentVolumeKg,
    previousVolumeKg,
    personalRecord: prMap.get(exerciseId) ?? null,
    recoveryReadinessPct: readinessPct,
    recoveryStatus,
    plateauDetected,
    plateauReason,
    strengthDeltaKg,
    strengthDeltaPct,
    recommendedMethod,
    recommendationHeadline,
    recommendationDetail,
    suggestedTargetWeightKg,
    suggestedTargetReps,
    suggestedTargetSets,
    alternativeExerciseIds: def.substitutionIds,
    difficultyUpgradeId: def.progressionUpgradeId,
    history,
  };
}

export function computeMuscleProgressionSummaries(
  workouts: WorkoutSessionLog[],
  muscleReadiness: Record<Exclude<MuscleGroup, 'Full Body'>, number>
): MuscleProgressionSummary[] {
  const nowMs = Date.now();
  const dayMs = 86400000;
  const activeWorkouts = workouts
    .filter((w) => !w.deleted)
    .sort((a, b) => a.completedAt.localeCompare(b.completedAt));

  return TRACKED_MUSCLES.map((muscle) => {
    let weeklyVolumeKg = 0;
    let prevWeeklyVolumeKg = 0;
    let monthlyVolumeKg = 0;
    let weeklySets = 0;
    let monthlySets = 0;
    const exercise1RmsBySession: { ts: number; best1Rm: number }[] = [];

    // 4 weekly buckets (W-3..Now) & 3 monthly buckets (M-2..This Mo)
    const weeklyBuckets = [0, 1, 2, 3].map((offset) => {
      const label = offset === 3 ? 'This Wk' : `${3 - offset}w ago`;
      return { label, volumeKg: 0, sets: 0, rmSum: 0, rmCount: 0 };
    });

    const monthlyBuckets = [2, 1, 0].map((mOffset) => {
      const d = new Date();
      d.setMonth(d.getMonth() - mOffset);
      return {
        key: `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`,
        label: d.toLocaleDateString('en-US', { month: 'short' }),
        volumeKg: 0,
        sets: 0,
        rmSum: 0,
        rmCount: 0,
      };
    });

    for (const wk of activeWorkouts) {
      const wkMs = Date.parse(wk.completedAt);
      const daysAgo = (nowMs - wkMs) / dayMs;
      const wkMonthKey = wk.completedAt.slice(0, 7);

      let sessionMuscleVol = 0;
      let sessionMuscleSets = 0;
      let sessionTop1Rm = 0;

      for (const ex of wk.exercises) {
        const def = getExerciseDef(ex.exerciseId);
        const primary = ex.primaryMuscles.length > 0 ? ex.primaryMuscles : def?.primaryMuscles || [];
        const secondary = ex.secondaryMuscles || def?.secondaryMuscles || [];
        const isPrimary = primary.includes(muscle) || primary.includes('Full Body');
        const isSecondary = !isPrimary && secondary.includes(muscle);
        if (!isPrimary && !isSecondary) continue;

        const factor = isPrimary ? 1 : 0.5;
        const working = ex.sets.filter((s) => s.completed && s.type !== 'warmup');
        const setsUsed = working.length > 0 ? working : ex.sets.filter((s) => s.completed);
        if (setsUsed.length === 0) continue;

        const vol = setsUsed.reduce((a, b) => a + b.weightKg * b.reps, 0) * factor;
        const setCount = setsUsed.length;
        sessionMuscleVol += vol;
        sessionMuscleSets += setCount;

        if (isPrimary) {
          const exBest1Rm = Math.max(...setsUsed.map((s) => s.weightKg * (1 + s.reps / 30)));
          sessionTop1Rm = Math.max(sessionTop1Rm, exBest1Rm);
        }
      }

      if (sessionMuscleSets === 0) continue;

      if (daysAgo <= 7) {
        weeklyVolumeKg += sessionMuscleVol;
        weeklySets += sessionMuscleSets;
      } else if (daysAgo <= 14) {
        prevWeeklyVolumeKg += sessionMuscleVol;
      }

      if (daysAgo <= 30) {
        monthlyVolumeKg += sessionMuscleVol;
        monthlySets += sessionMuscleSets;
      }

      if (sessionTop1Rm > 0) {
        exercise1RmsBySession.push({ ts: wkMs, best1Rm: sessionTop1Rm });
      }

      if (daysAgo >= 0 && daysAgo < 28) {
        const bucketIdx = Math.min(3, Math.max(0, 3 - Math.floor(daysAgo / 7)));
        weeklyBuckets[bucketIdx].volumeKg += Math.round(sessionMuscleVol);
        weeklyBuckets[bucketIdx].sets += sessionMuscleSets;
        if (sessionTop1Rm > 0) {
          weeklyBuckets[bucketIdx].rmSum += sessionTop1Rm;
          weeklyBuckets[bucketIdx].rmCount += 1;
        }
      }

      const mBucket = monthlyBuckets.find((b) => b.key === wkMonthKey);
      if (mBucket) {
        mBucket.volumeKg += Math.round(sessionMuscleVol);
        mBucket.sets += sessionMuscleSets;
        if (sessionTop1Rm > 0) {
          mBucket.rmSum += sessionTop1Rm;
          mBucket.rmCount += 1;
        }
      }
    }

    const weeklyVolumeDeltaPct =
      prevWeeklyVolumeKg > 0
        ? +(((weeklyVolumeKg - prevWeeklyVolumeKg) / prevWeeklyVolumeKg) * 100).toFixed(1)
        : weeklyVolumeKg > 0
        ? 100
        : 0;

    const firstRm = exercise1RmsBySession[0]?.best1Rm ?? 0;
    const latestRm = exercise1RmsBySession[exercise1RmsBySession.length - 1]?.best1Rm ?? 0;
    const strengthGainKg = +(latestRm - firstRm).toFixed(1);
    const strengthGainPct =
      firstRm > 0 ? +(((latestRm - firstRm) / firstRm) * 100).toFixed(1) : 0;

    const readinessPct = muscleReadiness[muscle] ?? 85;

    return {
      muscle,
      readinessPct,
      recoveryStatus: getRecoveryStatusLabel(readinessPct),
      weeklyVolumeKg: Math.round(weeklyVolumeKg),
      prevWeeklyVolumeKg: Math.round(prevWeeklyVolumeKg),
      weeklyVolumeDeltaPct,
      monthlyVolumeKg: Math.round(monthlyVolumeKg),
      weeklySets,
      monthlySets,
      strengthIndex1RmKg: +latestRm.toFixed(1),
      strengthGainKg,
      strengthGainPct,
      weeklySeries: weeklyBuckets.map((b) => ({
        label: b.label,
        volumeKg: b.volumeKg,
        sets: b.sets,
        avg1RmKg: b.rmCount > 0 ? +(b.rmSum / b.rmCount).toFixed(1) : 0,
      })),
      monthlySeries: monthlyBuckets.map((b) => ({
        label: b.label,
        volumeKg: b.volumeKg,
        sets: b.sets,
        avg1RmKg: b.rmCount > 0 ? +(b.rmSum / b.rmCount).toFixed(1) : 0,
      })),
    };
  });
}
