import { useCallback, useEffect, useMemo, useState } from 'react';
import { EXERCISES } from '../data/exercises.ts';
import { TRANSFORMATION_PROGRAMS } from '../data/aestheticProgram.ts';
import { localSqlDb } from '../db/localSqlDb.ts';
import {
  calculateAssessmentRecommendations,
  calculateSafeCalorieTarget,
  createDefaultState,
  getLocalDateStr,
} from '../data/initialState.ts';
import { buildFullBodyAssessmentReport } from '../engine/bodyAssessmentEngine.ts';
import {
  computeExerciseProgressionReport,
  computeMuscleProgressionSummaries,
  computeMuscleReadinessMap,
} from '../engine/progressionEngine.ts';
import {
  TRACKED_MUSCLES,
  type AiCoachPlan,
  type BodyAssessment,
  type BodyMeasurementEntry,
  type CustomRoutine,
  type ExerciseProgressionReport,
  type FavoriteMeal,
  type FitPlannerState,
  type HealthConnectPermissions,
  type NotificationPrefs,
  type NutritionEntry,
  type PersonalRecord,
  type ProgressPhotoEntry,
  type RecoveryLog,
  type TransformationProgramId,
  type UserProfile,
  type WalkingSession,
  type WeightEntry,
  type WorkoutSessionLog,
} from '../shared/types.ts';

const STATE_KEY = 'fit_planner_state_v1';
const AUTH_KEY = 'fit_planner_auth_v1';
const PENDING_SYNC_KEY = 'fit_planner_pending_sync_v1';

interface AuthSession {
  token: string;
  email: string;
  name: string;
}

function hydrateState(parsed: Partial<FitPlannerState> | null): FitPlannerState {
  const fallback = createDefaultState();
  if (!parsed || !parsed.profile) return fallback;

  return {
    ...fallback,
    ...parsed,
    profile: {
      ...fallback.profile,
      ...parsed.profile,
      assessment: {
        ...fallback.profile.assessment,
        ...(parsed.profile.assessment || {}),
      },
    },
    favoriteMeals: Array.isArray(parsed.favoriteMeals)
      ? parsed.favoriteMeals
      : fallback.favoriteMeals,
    bodyMeasurements: Array.isArray(parsed.bodyMeasurements)
      ? parsed.bodyMeasurements
      : fallback.bodyMeasurements,
    progressPhotos: Array.isArray(parsed.progressPhotos)
      ? parsed.progressPhotos
      : fallback.progressPhotos,
  };
}

function loadStoredState(): FitPlannerState {
  try {
    const raw = localStorage.getItem(STATE_KEY);
    if (!raw) return createDefaultState();
    const parsed = JSON.parse(raw) as Partial<FitPlannerState>;
    return hydrateState(parsed);
  } catch {
    return createDefaultState();
  }
}

function loadStoredAuth(): AuthSession | null {
  try {
    const raw = localStorage.getItem(AUTH_KEY);
    if (!raw) return null;
    return JSON.parse(raw) as AuthSession;
  } catch {
    return null;
  }
}

export function useFitPlannerStore() {
  const [state, setState] = useState<FitPlannerState>(loadStoredState);
  const [auth, setAuth] = useState<AuthSession | null>(loadStoredAuth);
  const [isOnline, setIsOnline] = useState<boolean>(
    typeof navigator !== 'undefined' ? navigator.onLine : true
  );
  const [pendingSync, setPendingSync] = useState<boolean>(
    () => localStorage.getItem(PENDING_SYNC_KEY) === 'true'
  );
  const [syncing, setSyncing] = useState(false);
  const [syncMessage, setSyncMessage] = useState<string | null>(null);

  useEffect(() => {
    try {
      localStorage.setItem(STATE_KEY, JSON.stringify(state));
      localSqlDb.transaction((db) => {
        db.insert('User_Profile', 'user_main', state.profile);
        db.insert('Fitness_Goals', 'goal_main', { goal: state.profile.goal, targetWeightKg: state.profile.targetWeightKg });
        state.workouts.forEach((w) => db.insert('Workout_History', w.id, w));
        state.customRoutines.forEach((r) => db.insert('Workout_Programs', r.id, r));
        state.nutrition.forEach((n) => db.insert('Nutrition_Logs', n.id, n));
        state.weightHistory.forEach((wt) => db.insert('Weight_History', wt.id, wt));
        state.bodyMeasurements.forEach((bm) => db.insert('Body_Measurements', bm.id, bm));
        state.waterLogs.forEach((wl) => db.insert('Water_Tracking', wl.date, wl));
        state.recoveryLogs.forEach((rl) => db.insert('Recovery_Tracking', rl.date, rl));
        db.insert('App_Settings', 'settings_main', { theme: state.profile.theme, unitSystem: state.profile.unitSystem });
      });
    } catch {
      // Ignore quota edge cases
    }
  }, [state]);

  useEffect(() => {
    const root = document.documentElement;
    if (state.profile.theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
  }, [state.profile.theme]);

  useEffect(() => {
    const onOnline = () => setIsOnline(true);
    const onOffline = () => setIsOnline(false);
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);
    return () => {
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
    };
  }, []);

  const syncNow = useCallback(
    async (explicitState?: FitPlannerState) => {
      if (!auth?.token) return;
      if (!navigator.onLine) {
        localStorage.setItem(PENDING_SYNC_KEY, 'true');
        setPendingSync(true);
        setSyncMessage('Offline — changes queued locally');
        return;
      }
      setSyncing(true);
      try {
        const res = await fetch('/api/sync/push', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${auth.token}`,
          },
          body: JSON.stringify({
            clientTimestamp: new Date().toISOString(),
            device: 'web',
            state: explicitState || state,
          }),
        });
        const data = await res.json();
        if (!res.ok) {
          throw new Error(data.error || 'Sync failed');
        }
        setState(hydrateState(data.mergedState));
        localStorage.setItem(PENDING_SYNC_KEY, 'false');
        setPendingSync(false);
        setSyncMessage(
          data.conflictsResolved > 0
            ? `Synced · ${data.conflictsResolved} conflict(s) resolved`
            : 'Synced across devices'
        );
      } catch (err) {
        localStorage.setItem(PENDING_SYNC_KEY, 'true');
        setPendingSync(true);
        setSyncMessage(err instanceof Error ? err.message : 'Sync deferred');
      } finally {
        setSyncing(false);
      }
    },
    [auth, state]
  );

  useEffect(() => {
    if (isOnline && pendingSync && auth?.token) {
      void syncNow();
    }
  }, [isOnline, pendingSync, auth, syncNow]);

  const mutateState = useCallback(
    (updater: (prev: FitPlannerState) => FitPlannerState) => {
      setState((prev) => {
        const next = updater(prev);
        if (auth?.token) {
          localStorage.setItem(PENDING_SYNC_KEY, 'true');
          setPendingSync(true);
        }
        return next;
      });
    },
    [auth]
  );

  const registerAccount = useCallback(
    async (email: string, password: string, name: string) => {
      const res = await fetch('/api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password, name, initialState: state }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Registration failed');
      const session: AuthSession = {
        token: data.token,
        email: data.user.email,
        name: data.user.name,
      };
      localStorage.setItem(AUTH_KEY, JSON.stringify(session));
      localStorage.setItem(PENDING_SYNC_KEY, 'false');
      setAuth(session);
      setPendingSync(false);
      setState(hydrateState(data.state));
      setSyncMessage('Account connected & synced');
    },
    [state]
  );

  const loginAccount = useCallback(async (email: string, password: string) => {
    const res = await fetch('/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password }),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Login failed');
    const session: AuthSession = {
      token: data.token,
      email: data.user.email,
      name: data.user.name,
    };
    localStorage.setItem(AUTH_KEY, JSON.stringify(session));
    localStorage.setItem(PENDING_SYNC_KEY, 'false');
    setAuth(session);
    setPendingSync(false);
    setState(hydrateState(data.state));
    setSyncMessage('Signed in & restored cloud data');
  }, []);

  const logoutAccount = useCallback(() => {
    localStorage.removeItem(AUTH_KEY);
    localStorage.setItem(PENDING_SYNC_KEY, 'false');
    setAuth(null);
    setPendingSync(false);
    setSyncMessage('Signed out (local data preserved)');
  }, []);

  const updateProfile = useCallback(
    (patch: Partial<UserProfile>, recalculateMacros = false) => {
      mutateState((prev) => {
        const merged: UserProfile = {
          ...prev.profile,
          ...patch,
          assessment: {
            ...prev.profile.assessment,
            ...(patch.assessment || {}),
            updatedAt: new Date().toISOString(),
          },
          updatedAt: new Date().toISOString(),
        };
        if (recalculateMacros) {
          const rec = calculateAssessmentRecommendations(merged);
          merged.dailyCalorieTarget = rec.dailyCalorieTarget;
          merged.dailyProteinTargetG = rec.proteinG;
          merged.dailyCarbsTargetG = rec.carbsG;
          merged.dailyFatTargetG = rec.fatG;
          merged.assessment.estimatedTimelineWeeks = rec.timelineWeeks;
        } else if (
          patch.age !== undefined ||
          patch.sex !== undefined ||
          patch.heightCm !== undefined ||
          patch.currentWeightKg !== undefined ||
          patch.activityLevel !== undefined ||
          patch.weeklyWeightDeltaKg !== undefined
        ) {
          const calc = calculateSafeCalorieTarget(merged);
          merged.dailyCalorieTarget = calc.targetKcal;
        }
        return { ...prev, profile: merged };
      });
    },
    [mutateState]
  );

  const updateAssessment = useCallback(
    (patch: Partial<BodyAssessment>, applyMacroRecommendations = true) => {
      mutateState((prev) => {
        const nextProfile: UserProfile = {
          ...prev.profile,
          assessment: {
            ...prev.profile.assessment,
            ...patch,
            updatedAt: new Date().toISOString(),
          },
          updatedAt: new Date().toISOString(),
        };
        if (applyMacroRecommendations) {
          const rec = calculateAssessmentRecommendations(nextProfile);
          nextProfile.dailyCalorieTarget = rec.dailyCalorieTarget;
          nextProfile.dailyProteinTargetG = rec.proteinG;
          nextProfile.dailyCarbsTargetG = rec.carbsG;
          nextProfile.dailyFatTargetG = rec.fatG;
          nextProfile.assessment.estimatedTimelineWeeks = rec.timelineWeeks;
        }
        return { ...prev, profile: nextProfile };
      });
    },
    [mutateState]
  );

  const selectTransformationProgram = useCallback(
    (programId: TransformationProgramId) => {
      mutateState((prev) => {
        const spec = TRANSFORMATION_PROGRAMS.find((p) => p.id === programId);
        const latestBm = prev.bodyMeasurements
          .filter((m) => !m.deleted)
          .sort((a, b) => a.date.localeCompare(b.date))
          .slice(-1)[0] ?? null;

        const nextGoal =
          programId === 'weight_loss' || programId === 'fat_loss_muscle'
            ? 'Weight loss'
            : programId === 'body_recomposition'
            ? 'Body recomposition'
            : programId === 'muscular_bodybuilding'
            ? 'Muscle gain'
            : programId === 'functional_athlete'
            ? 'Endurance & mobility'
            : 'Aesthetic Transformation';

        const nextProfile: UserProfile = {
          ...prev.profile,
          goal: nextGoal,
          assessment: {
            ...prev.profile.assessment,
            selectedProgramId: programId,
            updatedAt: new Date().toISOString(),
          },
          updatedAt: new Date().toISOString(),
        };

        const report = buildFullBodyAssessmentReport(nextProfile, latestBm);
        nextProfile.dailyCalorieTarget = report.recommendedCaloriesKcal;
        nextProfile.dailyProteinTargetG = report.proteinTargetG;
        nextProfile.dailyCarbsTargetG = report.carbsTargetG;
        nextProfile.dailyFatTargetG = report.fatTargetG;
        nextProfile.dailyWaterMlGoal = report.waterTargetMl;
        nextProfile.assessment.estimatedTimelineWeeks = report.estimatedTimelineWeeks;
        if (spec && report.adaptiveStageOrder.length > 0) {
          // Keep current stage if it's already in this program's adaptive sequence; otherwise pick first
          if (!report.adaptiveStageOrder.includes(nextProfile.assessment.currentTransformationStage)) {
            nextProfile.assessment.currentTransformationStage = report.adaptiveStageOrder[0];
          }
        }
        return { ...prev, profile: nextProfile };
      });
    },
    [mutateState]
  );

  const addWorkoutLog = useCallback(
    (log: WorkoutSessionLog) => {
      mutateState((prev) => ({
        ...prev,
        workouts: [log, ...prev.workouts.filter((w) => w.id !== log.id)],
      }));
    },
    [mutateState]
  );

  const saveCustomRoutine = useCallback(
    (routine: CustomRoutine) => {
      mutateState((prev) => ({
        ...prev,
        customRoutines: [
          routine,
          ...prev.customRoutines.filter((r) => r.id !== routine.id),
        ],
      }));
    },
    [mutateState]
  );

  const deleteCustomRoutine = useCallback(
    (id: string) => {
      mutateState((prev) => ({
        ...prev,
        customRoutines: prev.customRoutines.filter((r) => r.id !== id),
      }));
    },
    [mutateState]
  );

  const addNutritionEntry = useCallback(
    (entry: NutritionEntry) => {
      mutateState((prev) => ({
        ...prev,
        nutrition: [entry, ...prev.nutrition],
      }));
    },
    [mutateState]
  );

  const replaceDayNutrition = useCallback(
    (date: string, entries: NutritionEntry[]) => {
      mutateState((prev) => ({
        ...prev,
        nutrition: [...entries, ...prev.nutrition.filter((n) => n.date !== date)],
      }));
    },
    [mutateState]
  );

  const removeNutritionEntry = useCallback(
    (id: string) => {
      mutateState((prev) => ({
        ...prev,
        nutrition: prev.nutrition.filter((n) => n.id !== id),
      }));
    },
    [mutateState]
  );

  const saveFavoriteMeal = useCallback(
    (meal: FavoriteMeal) => {
      mutateState((prev) => ({
        ...prev,
        favoriteMeals: [meal, ...prev.favoriteMeals.filter((m) => m.id !== meal.id)],
      }));
    },
    [mutateState]
  );

  const deleteFavoriteMeal = useCallback(
    (id: string) => {
      mutateState((prev) => ({
        ...prev,
        favoriteMeals: prev.favoriteMeals.filter((m) => m.id !== id),
      }));
    },
    [mutateState]
  );

  const addWaterMl = useCallback(
    (date: string, deltaMl: number) => {
      mutateState((prev) => {
        const now = new Date().toISOString();
        const existing = prev.waterLogs.find((w) => w.date === date);
        const nextAmount = Math.max(0, (existing?.amountMl ?? 0) + deltaMl);
        const filtered = prev.waterLogs.filter((w) => w.date !== date);
        return {
          ...prev,
          waterLogs: [{ date, amountMl: nextAmount, updatedAt: now }, ...filtered],
        };
      });
    },
    [mutateState]
  );

  const logWeight = useCallback(
    (entry: WeightEntry) => {
      mutateState((prev) => {
        const filtered = prev.weightHistory.filter((w) => w.date !== entry.date);
        const nextHistory = [...filtered, entry].sort((a, b) => a.date.localeCompare(b.date));
        const latest = nextHistory[nextHistory.length - 1];
        const nextProfile: UserProfile = {
          ...prev.profile,
          currentWeightKg: latest.weightKg,
          bodyFatPct:
            entry.bodyFatPct !== undefined ? entry.bodyFatPct : prev.profile.bodyFatPct,
          bodyFatSource:
            entry.bodyFatPct !== undefined ? 'measured' : prev.profile.bodyFatSource,
          updatedAt: new Date().toISOString(),
        };
        return {
          ...prev,
          profile: nextProfile,
          weightHistory: nextHistory,
        };
      });
    },
    [mutateState]
  );

  const logBodyMeasurement = useCallback(
    (entry: BodyMeasurementEntry) => {
      mutateState((prev) => {
        const next = [
          ...prev.bodyMeasurements.filter((m) => m.date !== entry.date),
          entry,
        ].sort((a, b) => a.date.localeCompare(b.date));
        return {
          ...prev,
          bodyMeasurements: next,
          profile: {
            ...prev.profile,
            currentWeightKg: entry.weightKg,
            updatedAt: new Date().toISOString(),
          },
        };
      });
    },
    [mutateState]
  );

  const addProgressPhoto = useCallback(
    (photo: ProgressPhotoEntry) => {
      mutateState((prev) => ({
        ...prev,
        progressPhotos: [photo, ...prev.progressPhotos].slice(0, 24),
      }));
    },
    [mutateState]
  );

  const deleteProgressPhoto = useCallback(
    (id: string) => {
      mutateState((prev) => ({
        ...prev,
        progressPhotos: prev.progressPhotos.filter((p) => p.id !== id),
      }));
    },
    [mutateState]
  );

  const addWalkingSession = useCallback(
    (session: WalkingSession) => {
      mutateState((prev) => ({
        ...prev,
        walkingSessions: [session, ...prev.walkingSessions],
      }));
    },
    [mutateState]
  );

  const saveRecoveryLog = useCallback(
    (log: RecoveryLog) => {
      mutateState((prev) => ({
        ...prev,
        recoveryLogs: [log, ...prev.recoveryLogs.filter((r) => r.date !== log.date)],
      }));
    },
    [mutateState]
  );

  const updateHealthConnect = useCallback(
    (patch: Partial<HealthConnectPermissions>) => {
      mutateState((prev) => ({
        ...prev,
        healthConnect: {
          ...prev.healthConnect,
          ...patch,
          lastGrantedAt: new Date().toISOString(),
        },
      }));
    },
    [mutateState]
  );

  const updateNotifications = useCallback(
    (patch: Partial<NotificationPrefs>) => {
      mutateState((prev) => ({
        ...prev,
        notifications: {
          ...prev.notifications,
          ...patch,
          updatedAt: new Date().toISOString(),
        },
      }));
    },
    [mutateState]
  );

  const saveAiCoachPlan = useCallback(
    (plan: AiCoachPlan) => {
      mutateState((prev) => ({
        ...prev,
        aiCoachPlan: plan,
      }));
    },
    [mutateState]
  );

  const exportBackupJson = useCallback(() => {
    const rawSqlBackup = localSqlDb.exportBackupJson();
    const blob = new Blob([rawSqlBackup], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `body-garage-local-sql-backup-${getLocalDateStr(0)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  }, []);

  const importBackupJson = useCallback(
    (rawJson: string) => {
      try {
        localSqlDb.importBackupJson(rawJson);
        const profile = localSqlDb.selectById('User_Profile', 'user_main') as any;
        const workouts = localSqlDb.selectAll('Workout_History') as any[];
        const customRoutines = localSqlDb.selectAll('Workout_Programs') as any[];
        const nutrition = localSqlDb.selectAll('Nutrition_Logs') as any[];
        const weightHistory = localSqlDb.selectAll('Weight_History') as any[];
        const bodyMeasurements = localSqlDb.selectAll('Body_Measurements') as any[];
        const waterLogs = localSqlDb.selectAll('Water_Tracking') as any[];
        const recoveryLogs = localSqlDb.selectAll('Recovery_Tracking') as any[];

        const importedState: Partial<FitPlannerState> = {
          profile: profile ? profile : undefined,
          workouts: workouts.length > 0 ? workouts : undefined,
          customRoutines: customRoutines.length > 0 ? customRoutines : undefined,
          nutrition: nutrition.length > 0 ? nutrition : undefined,
          weightHistory: weightHistory.length > 0 ? weightHistory : undefined,
          bodyMeasurements: bodyMeasurements.length > 0 ? bodyMeasurements : undefined,
          waterLogs: waterLogs.length > 0 ? waterLogs : undefined,
          recoveryLogs: recoveryLogs.length > 0 ? recoveryLogs : undefined,
        };

        mutateState(() => hydrateState(importedState));
      } catch {
        throw new Error('Invalid local SQL database backup file.');
      }
    },
    [mutateState]
  );

  const derived = useMemo(() => {
    const today = getLocalDateStr(0);
    const assessmentTargets = calculateAssessmentRecommendations(state.profile);
    const bmi = assessmentTargets.bmi;

    const todayNutrition = state.nutrition.filter((n) => n.date === today && !n.deleted);
    const caloriesConsumed = Math.round(
      todayNutrition.reduce((acc, item) => acc + item.caloriesKcal, 0)
    );
    const proteinConsumed = Math.round(
      todayNutrition.reduce((acc, item) => acc + item.proteinG, 0)
    );
    const carbsConsumed = Math.round(
      todayNutrition.reduce((acc, item) => acc + item.carbsG, 0)
    );
    const fatConsumed = Math.round(todayNutrition.reduce((acc, item) => acc + item.fatG, 0));
    const fiberConsumed = Math.round(
      todayNutrition.reduce((acc, item) => acc + item.fiberG, 0)
    );

    const todayWaterMl = state.waterLogs.find((w) => w.date === today)?.amountMl ?? 0;

    const todayWalks = state.walkingSessions.filter((w) => w.date === today && !w.deleted);
    const todaySteps = todayWalks.reduce((acc, w) => acc + w.steps, 0);
    const todayDistanceM = todayWalks.reduce((acc, w) => acc + w.distanceMeters, 0);
    const todayWalkDurationSec = todayWalks.reduce((acc, w) => acc + w.durationSeconds, 0);
    const todayWalkKcal = todayWalks.reduce((acc, w) => acc + w.estimatedKcal, 0);

    const todayWorkouts = state.workouts.filter(
      (w) => w.completedAt.slice(0, 10) === today && !w.deleted
    );
    const todayWorkoutDurationSec = todayWorkouts.reduce((acc, w) => acc + w.durationSeconds, 0);
    const todayWorkoutKcal = todayWorkouts.reduce((acc, w) => acc + w.estimatedCaloriesBurned, 0);

    const activeMinutes = Math.round((todayWalkDurationSec + todayWorkoutDurationSec) / 60);
    const estimatedCaloriesBurned = todayWalkKcal + todayWorkoutKcal;

    const todayRecovery = state.recoveryLogs.find((r) => r.date === today);
    const sleepHours = todayRecovery?.sleepHours ?? 0;

    // Personal Records across all exercises
    const prMap = new Map<string, PersonalRecord>();
    for (const wk of state.workouts) {
      if (wk.deleted) continue;
      for (const ex of wk.exercises) {
        for (const s of ex.sets) {
          if (!s.completed || s.reps <= 0) continue;
          const est1Rm = +(s.weightKg * (1 + s.reps / 30)).toFixed(1);
          const vol = s.weightKg * s.reps;
          const prev = prMap.get(ex.exerciseId);
          if (!prev) {
            prMap.set(ex.exerciseId, {
              exerciseId: ex.exerciseId,
              exerciseName: ex.exerciseName,
              maxWeightKg: s.weightKg,
              maxReps: s.reps,
              best1RmKg: est1Rm,
              bestVolumeKg: vol,
              achievedAt: wk.completedAt,
            });
          } else {
            prMap.set(ex.exerciseId, {
              ...prev,
              maxWeightKg: Math.max(prev.maxWeightKg, s.weightKg),
              maxReps: Math.max(prev.maxReps, s.reps),
              best1RmKg: Math.max(prev.best1RmKg, est1Rm),
              bestVolumeKg: Math.max(prev.bestVolumeKg, vol),
              achievedAt: est1Rm > prev.best1RmKg ? wk.completedAt : prev.achievedAt,
            });
          }
        }
      }
    }

    const last7Dates = Array.from({ length: 7 }, (_, i) => getLocalDateStr(-(6 - i)));
    const weeklyDays = last7Dates.map((dateStr) => {
      const dayWorkouts = state.workouts.filter(
        (w) => w.completedAt.slice(0, 10) === dateStr && !w.deleted
      );
      const dayWalks = state.walkingSessions.filter((w) => w.date === dateStr && !w.deleted);
      const dayNut = state.nutrition.filter((n) => n.date === dateStr && !n.deleted);
      return {
        date: dateStr,
        label: new Date(`${dateStr}T12:00:00`).toLocaleDateString('en-US', { weekday: 'short' }),
        workoutsCount: dayWorkouts.length,
        volumeKg: dayWorkouts.reduce((a, b) => a + b.totalVolumeKg, 0),
        workoutMinutes: Math.round(
          dayWorkouts.reduce((a, b) => a + b.durationSeconds, 0) / 60
        ),
        steps: dayWalks.reduce((a, b) => a + b.steps, 0),
        caloriesConsumed: Math.round(dayNut.reduce((a, b) => a + b.caloriesKcal, 0)),
        caloriesBurned:
          dayWorkouts.reduce((a, b) => a + b.estimatedCaloriesBurned, 0) +
          dayWalks.reduce((a, b) => a + b.estimatedKcal, 0),
      };
    });

    let streakDays = 0;
    for (let i = 0; i < 30; i++) {
      const d = getLocalDateStr(-i);
      const hasWk = state.workouts.some((w) => w.completedAt.slice(0, 10) === d && !w.deleted);
      const hasWalk =
        state.walkingSessions
          .filter((w) => w.date === d && !w.deleted)
          .reduce((a, b) => a + b.steps, 0) >= 6000;
      const isRest = state.recoveryLogs.some((r) => r.date === d && r.restDay);
      if (hasWk || hasWalk || (i > 0 && isRest)) {
        streakDays++;
      } else if (i > 0) {
        break;
      }
    }

    const totalToLose = state.profile.startingWeightKg - state.profile.targetWeightKg;
    const lostSoFar = state.profile.startingWeightKg - state.profile.currentWeightKg;
    const weightLossPct =
      Math.abs(totalToLose) > 0.1
        ? Math.max(0, Math.min(100, Math.round((lostSoFar / totalToLose) * 100)))
        : 100;

    // 11-muscle recovery readiness & progression engine
    const muscleReadinessMap = computeMuscleReadinessMap(state.workouts, state.recoveryLogs);
    const muscleReadiness = TRACKED_MUSCLES.map((muscle) => ({
      muscle,
      readiness: muscleReadinessMap[muscle],
    }));

    const exerciseProgressions: Record<string, ExerciseProgressionReport> = {};
    for (const ex of EXERCISES) {
      const report = computeExerciseProgressionReport(
        ex.id,
        state.workouts,
        muscleReadinessMap,
        prMap
      );
      if (report) exerciseProgressions[ex.id] = report;
    }

    const muscleProgressions = computeMuscleProgressionSummaries(
      state.workouts,
      muscleReadinessMap
    );

    const trackedReports = Object.values(exerciseProgressions).filter(
      (r) => r.history.length >= 2
    );
    const overallStrengthGainPct =
      trackedReports.length > 0
        ? +(
            trackedReports.reduce((acc, r) => acc + r.strengthDeltaPct, 0) /
            trackedReports.length
          ).toFixed(1)
        : 0;

    const weeklyWorkoutsDone = weeklyDays.reduce((a, d) => a + d.workoutsCount, 0);
    const weeklyTargetWorkouts = Math.max(3, state.profile.assessment.workoutDaysPerWeek || 5);
    const workoutCompletionPct = Math.min(
      100,
      Math.round((weeklyWorkoutsDone / weeklyTargetWorkouts) * 100)
    );

    // Body Transformation Measurements & Consistency
    const activeMeasurements = state.bodyMeasurements
      .filter((m) => !m.deleted)
      .sort((a, b) => a.date.localeCompare(b.date));
    const latestMeasurement = activeMeasurements[activeMeasurements.length - 1] ?? null;
    const baselineMeasurement = activeMeasurements[0] ?? null;
    const assessmentReport = buildFullBodyAssessmentReport(state.profile, latestMeasurement);

    const loggedNutritionDaysThisWeek = weeklyDays.filter((d) => d.caloriesConsumed >= 500).length;
    const nutritionConsistencyPct = Math.round((loggedNutritionDaysThisWeek / 7) * 100);

    return {
      today,
      bmi,
      assessmentTargets,
      assessmentReport,
      caloriesConsumed,
      proteinConsumed,
      carbsConsumed,
      fatConsumed,
      fiberConsumed,
      todayWaterMl,
      todaySteps,
      todayDistanceM,
      todayWalkDurationSec,
      todayWorkoutDurationSec,
      activeMinutes,
      estimatedCaloriesBurned,
      sleepHours,
      todayRecovery,
      personalRecords: Array.from(prMap.values()),
      weeklyDays,
      streakDays,
      weightLossPct,
      muscleReadiness,
      muscleProgressions,
      exerciseProgressions,
      overallStrengthGainPct,
      weeklyWorkoutsDone,
      weeklyTargetWorkouts,
      workoutCompletionPct,
      activeMeasurements,
      latestMeasurement,
      baselineMeasurement,
      nutritionConsistencyPct,
    };
  }, [state]);

  return {
    state,
    auth,
    isOnline,
    pendingSync,
    syncing,
    syncMessage,
    derived,
    syncNow,
    registerAccount,
    loginAccount,
    logoutAccount,
    updateProfile,
    updateAssessment,
    selectTransformationProgram,
    addWorkoutLog,
    saveCustomRoutine,
    deleteCustomRoutine,
    addNutritionEntry,
    replaceDayNutrition,
    removeNutritionEntry,
    saveFavoriteMeal,
    deleteFavoriteMeal,
    addWaterMl,
    logWeight,
    logBodyMeasurement,
    addProgressPhoto,
    deleteProgressPhoto,
    addWalkingSession,
    saveRecoveryLog,
    updateHealthConnect,
    updateNotifications,
    saveAiCoachPlan,
    exportBackupJson,
    importBackupJson,
  };
}
