import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  Award,
  Check,
  ChevronRight,
  Clock,
  Dumbbell,
  Plus,
  RefreshCw,
  Search,
  ShieldAlert,
  Sparkles,
  Trash2,
  TrendingUp,
  Trophy,
  X,
} from 'lucide-react';
import { DEFAULT_ROUTINES, EXERCISES } from '../data/exercises.ts';
import {
  AESTHETIC_WEEKLY_PROGRAM,
  TRANSFORMATION_PROGRAMS,
  TRANSFORMATION_STAGES,
  scaleExerciseForExperience,
  type AestheticDaySpec,
} from '../data/aestheticProgram.ts';
import {
  ALL_WORKOUT_CATEGORIES,
  ANATOMICAL_SUBGROUPS,
  type AiCoachPlan,
  type AnatomicalSubGroup,
  type CustomRoutine,
  type ExerciseDefinition,
  type FitnessGoal,
  type FormQuality,
  type LoggedExercise,
  type LoggedSet,
  type SetType,
  type WorkoutCategory,
} from '../shared/types.ts';
import type { useFitPlannerStore } from '../hooks/useFitPlannerStore.ts';
import { StickmanAnimator } from './StickmanAnimator.tsx';
import { TreadmillSimulator } from './TreadmillSimulator.tsx';
import { TrainerSystemHub } from './TrainerSystemHub.tsx';
import { AIExercisePlanner } from './AIExercisePlanner.tsx';
import { playWorkoutCompleteSound } from '../shared/audio.ts';

type Store = ReturnType<typeof useFitPlannerStore>;

interface WorkoutsHubProps {
  store: Store;
  initialSubTab?: string;
}

type WorkoutsSubTab = 'program' | 'library' | 'treadmill' | 'trainer' | 'ai-planner' | 'active' | 'coach' | 'history';

function playBeep() {
  try {
    const Ctx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!Ctx) return;
    const ctx = new Ctx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.frequency.value = 880;
    gain.gain.value = 0.08;
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.18);
  } catch {
    // Ignore browser audio policy restrictions
  }
}

export const WorkoutsHub: React.FC<WorkoutsHubProps> = ({ store, initialSubTab }) => {
  const {
    state,
    derived,
    addWorkoutLog,
    saveCustomRoutine,
    deleteCustomRoutine,
    saveAiCoachPlan,
    updateProfile,
    updateAssessment,
    selectTransformationProgram,
  } = store;

  const parseSubTab = (val?: string): WorkoutsSubTab => {
    if (
      val === 'program' ||
      val === 'library' ||
      val === 'treadmill' ||
      val === 'trainer' ||
      val === 'ai-planner' ||
      val === 'active' ||
      val === 'coach' ||
      val === 'history'
    ) {
      return val;
    }
    return 'program';
  };

  const [subTab, setSubTab] = useState<WorkoutsSubTab>(() => parseSubTab(initialSubTab));

  useEffect(() => {
    if (initialSubTab) {
      setSubTab(parseSubTab(initialSubTab));
    }
  }, [initialSubTab]);

  // Aesthetic Transformation Program state
  const jsDay = new Date().getDay();
  const todayDayIndex = jsDay === 0 ? 7 : jsDay;
  const [selectedDayIndex, setSelectedDayIndex] = useState<number>(todayDayIndex);
  const selectedDaySpec =
    AESTHETIC_WEEKLY_PROGRAM.find((d) => d.dayIndex === selectedDayIndex) ??
    AESTHETIC_WEEKLY_PROGRAM[0];

  const isFatiguedToday = Boolean(derived.todayRecovery?.fatigueFlag);
  const userExperience = state.profile.assessment.trainingExperience;
  const injuryNotes = state.profile.assessment.injuriesOrLimitations;

  // Library state (18 Workout Categories + 23 Anatomical/Cardio Sub-groups)
  const [selectedCategory, setSelectedCategory] = useState<'All' | WorkoutCategory>('All');
  const [selectedAnatomical, setSelectedAnatomical] = useState<'All' | AnatomicalSubGroup>('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [inspectedExercise, setInspectedExercise] = useState<ExerciseDefinition | null>(
    EXERCISES[0]
  );

  const filteredExercises = useMemo(() => {
    return EXERCISES.filter((ex) => {
      const catMatch = selectedCategory === 'All' || ex.categories.includes(selectedCategory);
      const anatMatch =
        selectedAnatomical === 'All' || ex.anatomicalGroups.includes(selectedAnatomical);
      const q = searchQuery.trim().toLowerCase();
      const qMatch =
        !q ||
        ex.name.toLowerCase().includes(q) ||
        ex.primaryMuscles.some((m) => m.toLowerCase().includes(q)) ||
        ex.anatomicalGroups.some((g) => g.toLowerCase().includes(q)) ||
        ex.equipment.toLowerCase().includes(q);
      return catMatch && anatMatch && qMatch;
    });
  }, [selectedCategory, selectedAnatomical, searchQuery]);

  // Combined routines (default + custom)
  const allRoutines = useMemo(
    () => [...state.customRoutines.filter((r) => !r.deleted), ...DEFAULT_ROUTINES],
    [state.customRoutines]
  );

  // Custom routine builder modal
  const [showRoutineBuilder, setShowRoutineBuilder] = useState(false);
  const [newRoutineName, setNewRoutineName] = useState('');
  const [newRoutineCat, setNewRoutineCat] = useState<WorkoutCategory>('Hypertrophy');
  const [newRoutineExercises, setNewRoutineExercises] = useState<string[]>([
    'ex_bench_press',
    'ex_pull_up',
  ]);

  const handleSaveNewRoutine = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newRoutineName.trim() || newRoutineExercises.length === 0) return;
    const routine: CustomRoutine = {
      id: `routine_${Date.now()}`,
      name: newRoutineName.trim(),
      category: newRoutineCat,
      difficulty: userExperience,
      estimatedMinutes: newRoutineExercises.length * 10,
      scheduledDays: [1, 3, 5],
      updatedAt: new Date().toISOString(),
      exercises: newRoutineExercises.map((id) => {
        const def = EXERCISES.find((x) => x.id === id) || EXERCISES[0];
        return {
          exerciseId: def.id,
          sets: def.defaultSets,
          targetReps: def.defaultReps,
          restSeconds: def.restSeconds,
        };
      }),
    };
    saveCustomRoutine(routine);
    setShowRoutineBuilder(false);
    setNewRoutineName('');
  };

  // Active Gym Tracker state
  const [activeSessionName, setActiveSessionName] = useState('Aesthetic Training Session');
  const [activeCategory, setActiveCategory] = useState<WorkoutCategory>('Hypertrophy');
  const [sessionRunning, setSessionRunning] = useState(false);
  const [sessionStartedAt, setSessionStartedAt] = useState<string | null>(null);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [loggedExercises, setLoggedExercises] = useState<LoggedExercise[]>([]);
  const [restRemainingSec, setRestRemainingSec] = useState(0);
  const [restTotalSec, setRestTotalSec] = useState(90);
  const [showAddExerciseDrawer, setShowAddExerciseDrawer] = useState(false);
  const [subTargetIndex, setSubTargetIndex] = useState<number | null>(null);
  const [sessionFeedback, setSessionFeedback] = useState<string | null>(null);
  const timerRef = useRef<number | null>(null);

  useEffect(() => {
    if (!sessionRunning) {
      if (timerRef.current) window.clearInterval(timerRef.current);
      return;
    }
    timerRef.current = window.setInterval(() => {
      setElapsedSeconds((s) => s + 1);
      setRestRemainingSec((r) => {
        if (r === 1) playBeep();
        return r > 0 ? r - 1 : 0;
      });
    }, 1000);
    return () => {
      if (timerRef.current) window.clearInterval(timerRef.current);
    };
  }, [sessionRunning]);

  const getPreviousSetSummary = (exerciseId: string): string => {
    const report = derived.exerciseProgressions[exerciseId];
    if (report && report.history.length > 0) {
      const last = report.history[report.history.length - 1];
      return `${last.topWeightKg} kg · ${last.setsCompleted} sets (${last.repsCompleted} reps)`;
    }
    return 'No prior log';
  };

  const getSuggestedStartWeight = (exerciseId: string): number => {
    const report = derived.exerciseProgressions[exerciseId];
    if (report && report.history.length > 0) {
      return report.currentWeightKg;
    }
    return 20;
  };

  const buildInitialLoggedExercise = (
    def: ExerciseDefinition,
    overrideSets?: number,
    overrideReps?: number,
    overrideRest?: number,
    supersetGroup?: string
  ): LoggedExercise => {
    const prog = derived.exerciseProgressions[def.id];
    const startW = prog && prog.history.length > 0 ? prog.currentWeightKg : getSuggestedStartWeight(def.id);
    const setsCount = overrideSets ?? def.defaultSets;
    const repsVal = overrideReps ?? (def.repRangeMin || 10);

    return {
      exerciseId: def.id,
      exerciseName: def.name,
      primaryMuscles: def.primaryMuscles,
      secondaryMuscles: def.secondaryMuscles,
      restSeconds: overrideRest ?? def.restSeconds,
      sets: Array.from({ length: setsCount }, (_, i) => ({
        id: `set_${Date.now()}_${def.id}_${Math.random()}_${i}`,
        setNumber: i + 1,
        type: supersetGroup ? 'superset' : 'normal',
        supersetGroup,
        weightKg: startW,
        reps: repsVal,
        rpe: 8,
        formQuality: 'clean',
        completed: false,
      })),
    };
  };

  const startAestheticDayWorkout = (day: AestheticDaySpec) => {
    const exercises: LoggedExercise[] = day.exerciseIds.map((exId) => {
      const def = EXERCISES.find((e) => e.id === exId) || EXERCISES[0];
      const scaled = scaleExerciseForExperience(
        def.defaultSets,
        def.repRangeMin,
        def.repRangeMax,
        def.restSeconds,
        userExperience,
        isFatiguedToday
      );
      const prog = derived.exerciseProgressions[def.id];
      const targetSets =
        prog && prog.recoveryReadinessPct < 55
          ? Math.max(2, scaled.sets - 1)
          : scaled.sets;
      const targetReps =
        prog && prog.history.length > 0 ? prog.suggestedTargetReps : def.repRangeMin;
      return buildInitialLoggedExercise(def, targetSets, targetReps, scaled.restSeconds);
    });

    setActiveSessionName(`${day.dayName} · ${day.splitTitle}`);
    setActiveCategory(day.category);
    setLoggedExercises(exercises);
    setElapsedSeconds(0);
    setRestRemainingSec(0);
    setSessionStartedAt(new Date().toISOString());
    setSessionRunning(true);
    setSessionFeedback(
      isFatiguedToday
        ? 'Volume automatically reduced (-1 set) due to logged fatigue readiness.'
        : null
    );
    setSubTab('active');
  };

  const startRoutineWorkout = (routine: CustomRoutine) => {
    const exercises: LoggedExercise[] = routine.exercises.map((item) => {
      const def = EXERCISES.find((e) => e.id === item.exerciseId) || EXERCISES[0];
      const parsedReps = parseInt(item.targetReps, 10) || def.repRangeMin || 10;
      return buildInitialLoggedExercise(
        def,
        item.sets,
        parsedReps,
        item.restSeconds,
        item.supersetGroup
      );
    });
    setActiveSessionName(routine.name);
    setActiveCategory(routine.category);
    setLoggedExercises(exercises);
    setElapsedSeconds(0);
    setRestRemainingSec(0);
    setSessionStartedAt(new Date().toISOString());
    setSessionRunning(true);
    setSessionFeedback(null);
    setSubTab('active');
  };

  const startSingleExerciseWorkout = (def: ExerciseDefinition) => {
    const scaled = scaleExerciseForExperience(
      def.defaultSets,
      def.repRangeMin,
      def.repRangeMax,
      def.restSeconds,
      userExperience,
      isFatiguedToday
    );
    setActiveSessionName(def.name);
    setActiveCategory(def.categories[0] || 'Hypertrophy');
    setLoggedExercises([
      buildInitialLoggedExercise(def, scaled.sets, def.repRangeMin, scaled.restSeconds),
    ]);
    setElapsedSeconds(0);
    setRestRemainingSec(0);
    setSessionStartedAt(new Date().toISOString());
    setSessionRunning(true);
    setSessionFeedback(null);
    setSubTab('active');
  };

  const addExerciseToActive = (def: ExerciseDefinition) => {
    const entry = buildInitialLoggedExercise(def);
    if (subTargetIndex !== null) {
      setLoggedExercises((prev) => prev.map((item, idx) => (idx === subTargetIndex ? entry : item)));
      setSubTargetIndex(null);
    } else {
      setLoggedExercises((prev) => [...prev, entry]);
    }
    setShowAddExerciseDrawer(false);
    if (!sessionRunning) {
      setSessionStartedAt(new Date().toISOString());
      setSessionRunning(true);
    }
  };

  const applyEngineTargetToExercise = (exIdx: number) => {
    const targetEx = loggedExercises[exIdx];
    if (!targetEx) return;
    const report = derived.exerciseProgressions[targetEx.exerciseId];
    if (!report) return;

    setLoggedExercises((prev) =>
      prev.map((ex, i) => {
        if (i !== exIdx) return ex;
        const desiredCount = Math.max(1, report.suggestedTargetSets);
        const updatedSets: LoggedSet[] = Array.from({ length: desiredCount }, (_, sIdx) => {
          const existing = ex.sets[sIdx];
          return {
            id: existing?.id || `set_${Date.now()}_${sIdx}`,
            setNumber: sIdx + 1,
            type: existing?.type || 'normal',
            supersetGroup: existing?.supersetGroup,
            weightKg: report.suggestedTargetWeightKg,
            reps: report.suggestedTargetReps,
            rpe: existing?.rpe ?? 8,
            formQuality: existing?.formQuality ?? 'clean',
            completed: existing?.completed ?? false,
          };
        });
        return { ...ex, sets: updatedSets };
      })
    );
    setSessionFeedback(
      `Applied ${report.recommendedMethod}: ${report.suggestedTargetSets} sets × ${report.suggestedTargetReps} reps @ ${report.suggestedTargetWeightKg} kg`
    );
  };

  const updateSetField = (exIdx: number, setIdx: number, patch: Partial<LoggedSet>) => {
    setLoggedExercises((prev) =>
      prev.map((ex, i) => {
        if (i !== exIdx) return ex;
        const pr = derived.personalRecords.find((p) => p.exerciseId === ex.exerciseId);
        return {
          ...ex,
          sets: ex.sets.map((s, j) => {
            if (j !== setIdx) return s;
            const merged = { ...s, ...patch };
            const est1Rm = merged.weightKg * (1 + merged.reps / 30);
            const isPr =
              merged.completed &&
              merged.reps > 0 &&
              merged.weightKg > 0 &&
              (!pr || est1Rm > pr.best1RmKg);
            return { ...merged, isPr };
          }),
        };
      })
    );

    if (patch.completed === true) {
      const rest = loggedExercises[exIdx]?.restSeconds || 90;
      setRestTotalSec(rest);
      setRestRemainingSec(rest);
    }
  };

  const addSetToExercise = (exIdx: number) => {
    setLoggedExercises((prev) =>
      prev.map((ex, i) => {
        if (i !== exIdx) return ex;
        const last = ex.sets[ex.sets.length - 1];
        return {
          ...ex,
          sets: [
            ...ex.sets,
            {
              id: `set_${Date.now()}_${ex.sets.length}`,
              setNumber: ex.sets.length + 1,
              type: last?.type || 'normal',
              supersetGroup: last?.supersetGroup,
              weightKg: last?.weightKg ?? 20,
              reps: last?.reps ?? 10,
              rpe: last?.rpe ?? 8,
              formQuality: last?.formQuality ?? 'clean',
              completed: false,
            },
          ],
        };
      })
    );
  };

  const finishActiveWorkout = () => {
    const completedSetsCount = loggedExercises.reduce(
      (sum, ex) => sum + ex.sets.filter((s) => s.completed).length,
      0
    );
    if (completedSetsCount === 0) {
      setSessionFeedback('Complete at least one set before saving your workout.');
      return;
    }
    const totalVolumeKg = Math.round(
      loggedExercises.reduce(
        (sum, ex) =>
          sum +
          ex.sets
            .filter((s) => s.completed)
            .reduce((a, b) => a + b.weightKg * b.reps, 0),
        0
      )
    );
    const estCalories = loggedExercises.reduce((sum, ex) => {
      const def = EXERCISES.find((d) => d.id === ex.exerciseId);
      const completed = ex.sets.filter((s) => s.completed).length;
      return sum + completed * (def?.estimatedKcalPerSet ?? 9);
    }, 0);

    addWorkoutLog({
      id: `wk_${Date.now()}`,
      name: activeSessionName,
      category: activeCategory,
      startedAt: sessionStartedAt || new Date().toISOString(),
      completedAt: new Date().toISOString(),
      durationSeconds: Math.max(60, elapsedSeconds),
      estimatedCaloriesBurned: estCalories,
      totalVolumeKg,
      exercises: loggedExercises,
      sourceDevice: 'web',
      updatedAt: new Date().toISOString(),
    });
    setSessionRunning(false);
    setRestRemainingSec(0);
    setLoggedExercises([]);
    setElapsedSeconds(0);
    playWorkoutCompleteSound();
    setSessionFeedback(
      `Workout saved · ${totalVolumeKg.toLocaleString()} kg volume · ~${estCalories} est. kcal · Progression engine updated`
    );
    setSubTab('history');
  };

  // AI Coach state
  const [coachLoading, setCoachLoading] = useState(false);
  const [coachError, setCoachError] = useState<string | null>(null);
  const [coachQuestion, setCoachQuestion] = useState('');
  const [coachAnswer, setCoachAnswer] = useState<string | null>(null);
  const [missedDaysCount, setMissedDaysCount] = useState(0);

  const plateauExercisesList = useMemo(
    () =>
      Object.values(derived.exerciseProgressions)
        .filter((r) => r.plateauDetected)
        .map((r) => ({
          name: r.exerciseName,
          currentWeightKg: r.currentWeightKg,
          recommendation: r.recommendationHeadline,
        })),
    [derived.exerciseProgressions]
  );

  const handleGenerateCoachPlan = async () => {
    setCoachLoading(true);
    setCoachError(null);
    try {
      const res = await fetch('/api/coach/plan', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          profile: state.profile,
          recentWorkouts: state.workouts.slice(0, 6),
          recoveryLogs: state.recoveryLogs.slice(0, 5),
          missedDaysCount,
          measurementsSummary: derived.latestMeasurement,
          plateauExercises: plateauExercisesList,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Unable to generate AI Coach plan');
      saveAiCoachPlan(data.plan as AiCoachPlan);
    } catch (err) {
      setCoachError(err instanceof Error ? err.message : 'AI Coach unavailable');
    } finally {
      setCoachLoading(false);
    }
  };

  const handleAskCoach = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!coachQuestion.trim()) return;
    setCoachLoading(true);
    setCoachError(null);
    try {
      const res = await fetch('/api/coach/ask', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          question: coachQuestion,
          context: {
            goal: state.profile.goal,
            assessment: state.profile.assessment,
            currentWeightKg: state.profile.currentWeightKg,
            targetWeightKg: state.profile.targetWeightKg,
            latestMeasurement: derived.latestMeasurement,
            personalRecords: derived.personalRecords.slice(0, 6),
            muscleReadiness: derived.muscleReadiness,
            plateauExercises: plateauExercisesList,
          },
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'AI Coach error');
      setCoachAnswer(data.answer);
      setCoachQuestion('');
    } catch (err) {
      setCoachError(err instanceof Error ? err.message : 'AI Coach unavailable');
    } finally {
      setCoachLoading(false);
    }
  };

  const fmtClock = (sec: number) => {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  };

  const inspectedReport = inspectedExercise
    ? derived.exerciseProgressions[inspectedExercise.id]
    : undefined;

  return (
    <div className="space-y-6">
      {/* Sub-navigation bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 overflow-x-auto max-w-full">
          {[
            { id: 'program', label: 'Aesthetic Program' },
            { id: 'library', label: 'Exercise Library (23)' },
            { id: 'treadmill', label: 'Treadmill & Incline' },
            { id: 'trainer', label: 'Pro Trainers' },
            { id: 'ai-planner', label: 'AI Exercise Planner' },
            {
              id: 'active',
              label: sessionRunning ? `Active (${fmtClock(elapsedSeconds)})` : 'Live Tracker',
            },
            { id: 'coach', label: 'AI Coach' },
            { id: 'history', label: 'History & PRs' },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setSubTab(tab.id as WorkoutsSubTab)}
              className={`min-h-[40px] px-3.5 py-1.5 text-xs sm:text-sm font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 ${
                subTab === tab.id
                  ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 shadow-sm'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <button
          type="button"
          onClick={() => setShowRoutineBuilder((v) => !v)}
          className="min-h-[40px] px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800 text-xs sm:text-sm font-medium text-slate-800 dark:text-slate-100 inline-flex items-center gap-1.5 whitespace-nowrap shrink-0"
        >
          <Plus className="w-4 h-4" />
          New Routine
        </button>
      </div>

      {sessionFeedback && (
        <div className="rounded-xl border border-emerald-200 dark:border-emerald-900 bg-emerald-50 dark:bg-emerald-950/40 px-4 py-3 text-sm text-emerald-900 dark:text-emerald-200 flex items-center justify-between gap-3">
          <span>{sessionFeedback}</span>
          <button type="button" onClick={() => setSessionFeedback(null)} aria-label="Dismiss message">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Custom Routine Builder */}
      {showRoutineBuilder && (
        <form
          onSubmit={handleSaveNewRoutine}
          className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-4"
        >
          <div className="flex items-center justify-between">
            <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
              Create Custom Workout Routine
            </h2>
            <button
              type="button"
              onClick={() => setShowRoutineBuilder(false)}
              className="text-slate-400 hover:text-slate-600"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <input
              type="text"
              placeholder="Routine name (e.g., V-Taper Shoulders & Upper Chest)"
              value={newRoutineName}
              onChange={(e) => setNewRoutineName(e.target.value)}
              className="h-11 px-3.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm text-slate-900 dark:text-slate-100"
              required
            />
            <select
              value={newRoutineCat}
              onChange={(e) => setNewRoutineCat(e.target.value as WorkoutCategory)}
              className="h-11 px-3.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm text-slate-900 dark:text-slate-100"
            >
              {ALL_WORKOUT_CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>
          <div>
            <p className="text-xs font-medium text-slate-500 dark:text-slate-400 mb-2">
              Select Exercises ({newRoutineExercises.length} selected)
            </p>
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-2 max-h-48 overflow-y-auto pr-1">
              {EXERCISES.map((ex) => {
                const selected = newRoutineExercises.includes(ex.id);
                return (
                  <button
                    key={ex.id}
                    type="button"
                    onClick={() =>
                      setNewRoutineExercises((prev) =>
                        selected ? prev.filter((id) => id !== ex.id) : [...prev, ex.id]
                      )
                    }
                    className={`text-left px-3 py-2 rounded-lg border text-xs transition-colors ${
                      selected
                        ? 'border-emerald-600 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-900 dark:text-emerald-200 font-medium'
                        : 'border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300'
                    }`}
                  >
                    {ex.name}
                  </button>
                );
              })}
            </div>
          </div>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowRoutineBuilder(false)}
              className="min-h-[40px] px-4 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-medium"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="min-h-[40px] px-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold"
            >
              Save Routine
            </button>
          </div>
        </form>
      )}

      {/* TREADMILL SIMULATOR TAB */}
      {subTab === 'treadmill' && <TreadmillSimulator store={store} />}

      {/* PRO TRAINER SYSTEM TAB */}
      {subTab === 'trainer' && <TrainerSystemHub store={store} />}

      {/* AI EXERCISE SELECTION & DAILY GYM COACH */}
      {subTab === 'ai-planner' && <AIExercisePlanner store={store} />}

      {/* TAB 1: 8 TRANSFORMATION PROGRAMS, 8 ADAPTIVE STAGES & 7-DAY WEEKLY PROGRAM */}
      {subTab === 'program' && (
        <div className="space-y-6">
          {/* 8 Selectable Transformation Programs & Intelligent Recommendation */}
          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-4">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                  Transformation Programs (8 Selectable Paths)
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Switch programs anytime — FitPlanner updates your targets and stage ordering while preserving all logged workouts, PRs, and food history.
                </p>
              </div>
              <span className="text-xs font-mono tabular-nums text-emerald-700 dark:text-emerald-400 font-semibold">
                Est. Timeline: {derived.assessmentReport.estimatedTimelineWeeks} wks ·{' '}
                {userExperience}
              </span>
            </div>

            <div className="rounded-xl border border-emerald-500/35 bg-emerald-50/40 dark:bg-emerald-950/20 p-3.5 text-xs space-y-1">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="font-semibold text-emerald-800 dark:text-emerald-300 inline-flex items-center gap-1.5">
                  <Sparkles className="w-4 h-4" />
                  Engine Recommendation:{' '}
                  {TRANSFORMATION_PROGRAMS.find(
                    (p) => p.id === derived.assessmentReport.recommendedProgramId
                  )?.title ?? 'Recommended Program'}
                </p>
                {state.profile.assessment.selectedProgramId !==
                  derived.assessmentReport.recommendedProgramId && (
                  <button
                    type="button"
                    onClick={() =>
                      selectTransformationProgram(derived.assessmentReport.recommendedProgramId)
                    }
                    className="min-h-[30px] px-3 rounded-lg bg-emerald-600 text-white font-semibold"
                  >
                    Apply Recommended
                  </button>
                )}
              </div>
              <p className="text-slate-700 dark:text-slate-200">
                {derived.assessmentReport.recommendationRationale}
              </p>
              <p className="text-slate-500 dark:text-slate-400">
                First Milestone: {derived.assessmentReport.firstMilestone}
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              {TRANSFORMATION_PROGRAMS.map((prog) => {
                const isActive = state.profile.assessment.selectedProgramId === prog.id;
                const isRec = derived.assessmentReport.recommendedProgramId === prog.id;
                return (
                  <div
                    key={prog.id}
                    className={`rounded-xl border p-3.5 flex flex-col justify-between gap-2.5 ${
                      isActive
                        ? 'border-emerald-600 bg-emerald-50/40 dark:bg-emerald-950/25'
                        : 'border-slate-200 dark:border-slate-800'
                    }`}
                  >
                    <div className="space-y-1">
                      <div className="flex items-center justify-between gap-2 text-[10px] font-mono text-slate-500">
                        <span>Min: {prog.minExperience}</span>
                        {isRec && (
                          <span className="font-sans font-semibold text-emerald-700 dark:text-emerald-400">
                            Engine Pick
                          </span>
                        )}
                      </div>
                      <h3 className="text-xs font-bold text-slate-900 dark:text-slate-100">
                        {prog.title}
                      </h3>
                      <p className="text-[11px] text-slate-600 dark:text-slate-300 leading-relaxed">
                        {prog.tagline}
                      </p>
                      <p className="text-[10px] text-slate-500 dark:text-slate-400">
                        {prog.priorityMuscles.slice(0, 4).join(' · ')}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => selectTransformationProgram(prog.id)}
                      className={`min-h-[36px] w-full rounded-lg text-xs font-semibold transition-colors ${
                        isActive
                          ? 'bg-emerald-600 text-white'
                          : 'border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800'
                      }`}
                    >
                      {isActive ? 'Active Program' : 'Activate Program'}
                    </button>
                  </div>
                );
              })}
            </div>
          </div>

          {/* 8 Adaptive Transformation Stages */}
          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-4">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                  8-Stage Adaptive Transformation Roadmap
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Ordered dynamically for your chosen program ({derived.assessmentReport.adaptiveStageOrder.map((n) => `S${n}`).join(' → ')}). Select any stage without unsafe deadlines.
                </p>
              </div>
              <span className="text-xs font-mono tabular-nums text-emerald-700 dark:text-emerald-400 font-semibold">
                Stage {state.profile.assessment.currentTransformationStage} / 8
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              {derived.assessmentReport.adaptiveStageOrder.map((stageNum, orderIdx) => {
                const stage = TRANSFORMATION_STAGES.find((s) => s.stageNumber === stageNum);
                if (!stage) return null;
                const isActive =
                  state.profile.assessment.currentTransformationStage === stage.stageNumber;
                return (
                  <div
                    key={stage.stageNumber}
                    className={`rounded-xl border p-3.5 flex flex-col justify-between gap-2.5 ${
                      isActive
                        ? 'border-emerald-600 bg-emerald-50/40 dark:bg-emerald-950/25'
                        : 'border-slate-200 dark:border-slate-800'
                    }`}
                  >
                    <div className="space-y-1">
                      <p className="text-[11px] font-mono tabular-nums text-slate-500 dark:text-slate-400">
                        Phase {orderIdx + 1} · {stage.monthWindow}
                      </p>
                      <h3 className="text-xs font-bold text-slate-900 dark:text-slate-100">
                        {stage.title}
                      </h3>
                      <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                        {stage.focusSummary}
                      </p>
                      <ul className="space-y-1 pt-1 text-[11px] text-slate-500 dark:text-slate-400 list-disc list-inside">
                        {stage.objectives.slice(0, 2).map((obj, idx) => (
                          <li key={idx}>{obj}</li>
                        ))}
                      </ul>
                    </div>

                    <button
                      type="button"
                      onClick={() =>
                        updateAssessment({ currentTransformationStage: stage.stageNumber }, false)
                      }
                      className={`min-h-[36px] w-full rounded-lg text-xs font-semibold transition-colors ${
                        isActive
                          ? 'bg-emerald-600 text-white'
                          : 'border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800'
                      }`}
                    >
                      {isActive ? 'Active Stage' : `Select Stage ${stage.stageNumber}`}
                    </button>
                  </div>
                );
              })}
            </div>
          </div>

          {/* 7-Day Split Selector & Scaled Exercise Sheet */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            <div className="lg:col-span-4 space-y-2">
              <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                Complete Weekly Aesthetic Split
              </h3>
              <div className="space-y-2">
                {AESTHETIC_WEEKLY_PROGRAM.map((day) => {
                  const selected = selectedDaySpec.dayIndex === day.dayIndex;
                  const isToday = todayDayIndex === day.dayIndex;
                  return (
                    <button
                      key={day.dayIndex}
                      type="button"
                      onClick={() => setSelectedDayIndex(day.dayIndex)}
                      className={`w-full text-left rounded-xl border p-3.5 transition-colors flex items-center justify-between gap-2 ${
                        selected
                          ? 'border-emerald-600 bg-emerald-50/40 dark:bg-emerald-950/25'
                          : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 hover:border-slate-300 dark:hover:border-slate-700'
                      }`}
                    >
                      <div className="min-w-0">
                        <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                          {day.dayName}
                          {isToday ? ' · Today' : ''} · {day.category}
                        </p>
                        <p className="text-sm font-bold text-slate-900 dark:text-slate-100 truncate">
                          {day.splitTitle}
                        </p>
                        <p className="text-xs text-slate-500 truncate">
                          {day.focusMuscles.join(', ')}
                        </p>
                      </div>
                      <ChevronRight className="w-4 h-4 text-slate-400 shrink-0" />
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="lg:col-span-8 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-4">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="space-y-1">
                  <p className="text-xs font-medium text-emerald-700 dark:text-emerald-400">
                    {selectedDaySpec.dayName} · Scaled for {userExperience}
                    {isFatiguedToday ? ' · Fatigue Recovery Adjustment (-1 set)' : ''}
                  </p>
                  <h3 className="text-xl font-bold text-slate-900 dark:text-slate-100">
                    {selectedDaySpec.splitTitle}
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Focus: {selectedDaySpec.focusMuscles.join(' · ')}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => startAestheticDayWorkout(selectedDaySpec)}
                  className="min-h-[44px] px-5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-semibold whitespace-nowrap shrink-0"
                >
                  Start {selectedDaySpec.dayName} Workout
                </button>
              </div>

              {injuryNotes && injuryNotes.toLowerCase() !== 'none' && injuryNotes.trim() !== '' && (
                <div className="rounded-xl border border-amber-200 dark:border-amber-900 bg-amber-50/70 dark:bg-amber-950/30 p-3 flex items-start gap-2.5 text-xs text-amber-900 dark:text-amber-200">
                  <ShieldAlert className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>
                    Injury / Limitation reminder active ({injuryNotes}): swap any irritating movement below before starting.
                  </span>
                </div>
              )}

              {selectedDaySpec.cardioNote && (
                <p className="text-xs text-slate-600 dark:text-slate-300 border-y border-slate-100 dark:border-slate-800 py-2.5">
                  Cardio & Recovery Guidance: {selectedDaySpec.cardioNote}
                </p>
              )}

              <div className="divide-y divide-slate-100 dark:divide-slate-800">
                {selectedDaySpec.exerciseIds.map((exId, idx) => {
                  const def = EXERCISES.find((e) => e.id === exId);
                  if (!def) return null;
                  const scaled = scaleExerciseForExperience(
                    def.defaultSets,
                    def.repRangeMin,
                    def.repRangeMax,
                    def.restSeconds,
                    userExperience,
                    isFatiguedToday
                  );
                  const prog = derived.exerciseProgressions[def.id];
                  return (
                    <div
                      key={`${exId}_${idx}`}
                      className="py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                    >
                      <div className="space-y-0.5 min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="text-xs font-mono tabular-nums text-slate-400">
                            {String(idx + 1).padStart(2, '0')}
                          </span>
                          <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                            {def.name}
                          </p>
                        </div>
                        <p className="text-xs text-slate-500 dark:text-slate-400 font-mono tabular-nums">
                          {scaled.sets} sets × {scaled.repsLabel} reps · Rest {scaled.restSeconds}s · {def.equipment}
                        </p>
                        {prog && prog.history.length > 0 && (
                          <p className="text-xs text-emerald-700 dark:text-emerald-400">
                            Engine ({prog.recommendedMethod}): {prog.recommendationHeadline}
                          </p>
                        )}
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          setInspectedExercise(def);
                          setSubTab('library');
                        }}
                        className="min-h-[38px] px-3 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 whitespace-nowrap shrink-0"
                      >
                        Form & History
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Saved Custom & Preset Routines Strip */}
          <div className="space-y-3">
            <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              Custom & Quick-Start Routines
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {allRoutines.map((routine) => {
                const isCustom =
                  routine.id.startsWith('routine_') &&
                  !DEFAULT_ROUTINES.some((d) => d.id === routine.id);
                return (
                  <div
                    key={routine.id}
                    className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 flex flex-col justify-between gap-3"
                  >
                    <div className="space-y-1">
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        {routine.category} · {routine.difficulty} · {routine.estimatedMinutes} min
                      </p>
                      <h4 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                        {routine.name}
                      </h4>
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        {routine.exercises.length} exercises
                      </p>
                    </div>
                    <div className="flex items-center gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
                      <button
                        type="button"
                        onClick={() => startRoutineWorkout(routine)}
                        className="flex-1 min-h-[40px] rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold transition-colors whitespace-nowrap"
                      >
                        Start Routine
                      </button>
                      {isCustom && (
                        <button
                          type="button"
                          onClick={() => deleteCustomRoutine(routine.id)}
                          aria-label={`Delete ${routine.name}`}
                          className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl border border-slate-200 dark:border-slate-700 text-slate-500 hover:text-red-600"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: 23-ANATOMICAL & 18-CATEGORY EXERCISE LIBRARY */}
      {subTab === 'library' && (
        <div className="space-y-5">
          <div className="space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                  Exercise Library & Progressive History ({EXERCISES.length} Exercises · 23 Anatomical Tags)
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Interactive demonstrations, safety notes, beginner/advanced progressions, and individual lift history.
                </p>
              </div>
              <div className="relative w-full sm:w-72">
                <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search exercise, muscle, equipment..."
                  className="w-full h-10 pl-10 pr-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm text-slate-900 dark:text-slate-100"
                />
              </div>
            </div>

            {/* Anatomical 23 Sub-group Filter */}
            <div className="space-y-1.5">
              <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                Target Muscle / Anatomical Sub-group (23):
              </p>
              <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
                {(['All', ...ANATOMICAL_SUBGROUPS] as const).map((grp) => (
                  <button
                    key={grp}
                    type="button"
                    onClick={() => setSelectedAnatomical(grp)}
                    className={`min-h-[34px] px-3 py-1 rounded-lg text-xs font-medium whitespace-nowrap shrink-0 transition-colors ${
                      selectedAnatomical === grp
                        ? 'bg-emerald-600 text-white'
                        : 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                    }`}
                  >
                    {grp}
                  </button>
                ))}
              </div>
            </div>

            {/* 18 Workout Categories */}
            <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
              {(['All', ...ALL_WORKOUT_CATEGORIES] as const).map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setSelectedCategory(cat)}
                  className={`min-h-[34px] px-3 py-1 rounded-lg text-xs font-medium whitespace-nowrap shrink-0 transition-colors ${
                    selectedCategory === cat
                      ? 'bg-slate-900 dark:bg-slate-700 text-white'
                      : 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>
          </div>

          {/* Split Layout: Exercise Grid + Detail Inspector */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            <div className="lg:col-span-6 grid grid-cols-1 sm:grid-cols-2 gap-3">
              {filteredExercises.map((ex) => {
                const active = inspectedExercise?.id === ex.id;
                const prog = derived.exerciseProgressions[ex.id];
                return (
                  <button
                    key={ex.id}
                    type="button"
                    onClick={() => setInspectedExercise(ex)}
                    className={`text-left rounded-2xl border p-4 transition-colors flex flex-col justify-between gap-2 ${
                      active
                        ? 'border-emerald-600 bg-emerald-50/40 dark:bg-emerald-950/25'
                        : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 hover:border-slate-300 dark:hover:border-slate-700'
                    }`}
                  >
                    <div className="space-y-1">
                      <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                        {ex.anatomicalGroups.slice(0, 2).join(' · ')} · {ex.difficulty}
                      </p>
                      <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                        {ex.name}
                      </h3>
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        {ex.defaultSets} sets × {ex.defaultReps} · {ex.equipment}
                      </p>
                    </div>
                    <div className="flex items-center justify-between text-xs text-emerald-700 dark:text-emerald-400 pt-1">
                      <span className="font-mono tabular-nums">
                        {prog && prog.history.length > 0
                          ? `Top ${prog.currentWeightKg}kg · ${prog.recoveryStatus}`
                          : `~${ex.estimatedKcalPerSet * ex.defaultSets} est. kcal`}
                      </span>
                      <ChevronRight className="w-4 h-4" />
                    </div>
                  </button>
                );
              })}
              {filteredExercises.length === 0 && (
                <div className="col-span-full rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-8 text-center text-sm text-slate-500">
                  No exercises matched your filter. Try selecting "All" or clearing search.
                </div>
              )}
            </div>

            {inspectedExercise && (
              <div className="lg:col-span-6 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-5 lg:sticky lg:top-20">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      {inspectedExercise.anatomicalGroups.join(' · ')} · {inspectedExercise.equipment} ·{' '}
                      {inspectedExercise.difficulty}
                    </p>
                    <h3 className="text-xl font-bold text-slate-900 dark:text-slate-100 mt-0.5">
                      {inspectedExercise.name}
                    </h3>
                  </div>
                  <button
                    type="button"
                    onClick={() => startSingleExerciseWorkout(inspectedExercise)}
                    className="min-h-[42px] px-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold whitespace-nowrap shrink-0"
                  >
                    Start Exercise
                  </button>
                </div>

                <StickmanAnimator
                  animationKey={inspectedExercise.animationKey}
                  exerciseName={inspectedExercise.name}
                />

                {/* Individual Progressive Training Engine Card */}
                {inspectedReport && (
                  <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/50 p-4 space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-xs font-semibold text-emerald-700 dark:text-emerald-400 inline-flex items-center gap-1.5">
                        <TrendingUp className="w-3.5 h-3.5" />
                        Progressive Engine · {inspectedReport.recommendedMethod}
                      </span>
                      <span className="text-xs font-mono tabular-nums text-slate-500">
                        Recovery: {inspectedReport.recoveryReadinessPct}% ({inspectedReport.recoveryStatus})
                      </span>
                    </div>

                    <p className="text-sm font-bold text-slate-900 dark:text-slate-100">
                      {inspectedReport.recommendationHeadline}
                    </p>
                    <p className="text-xs text-slate-600 dark:text-slate-300">
                      {inspectedReport.recommendationDetail}
                    </p>

                    <div className="grid grid-cols-4 gap-2 pt-2 border-t border-slate-200/70 dark:border-slate-700 text-xs font-mono tabular-nums">
                      <div>
                        <p className="text-[11px] text-slate-500">Current</p>
                        <p className="font-bold text-slate-900 dark:text-slate-100">
                          {inspectedReport.currentWeightKg} kg
                        </p>
                      </div>
                      <div>
                        <p className="text-[11px] text-slate-500">Previous</p>
                        <p className="font-semibold text-slate-700 dark:text-slate-300">
                          {inspectedReport.previousWeightKg !== null
                            ? `${inspectedReport.previousWeightKg} kg`
                            : '—'}
                        </p>
                      </div>
                      <div>
                        <p className="text-[11px] text-slate-500">Strength Δ</p>
                        <p className="font-bold text-emerald-700 dark:text-emerald-400">
                          {inspectedReport.strengthDeltaKg >= 0 ? '+' : ''}
                          {inspectedReport.strengthDeltaKg}kg ({inspectedReport.strengthDeltaPct}%)
                        </p>
                      </div>
                      <div>
                        <p className="text-[11px] text-slate-500">PR (1RM)</p>
                        <p className="font-bold text-amber-600 dark:text-amber-400">
                          {inspectedReport.personalRecord
                            ? `${inspectedReport.personalRecord.best1RmKg} kg`
                            : '—'}
                        </p>
                      </div>
                    </div>

                    {inspectedReport.plateauDetected && (
                      <div className="rounded-lg border border-amber-300 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/30 p-2.5 text-xs text-amber-900 dark:text-amber-200 flex items-start gap-2">
                        <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                        <span>{inspectedReport.plateauReason}</span>
                      </div>
                    )}
                  </div>
                )}

                {/* Technique, Starting Position, Safety & Variations */}
                <div className="space-y-3 text-sm">
                  <div>
                    <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-1">
                      Starting Position
                    </h4>
                    <p className="text-xs sm:text-sm text-slate-700 dark:text-slate-300">
                      {inspectedExercise.startingPosition}
                    </p>
                  </div>

                  <div>
                    <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-1.5">
                      Step-by-Step Instructions
                    </h4>
                    <ol className="list-decimal list-inside space-y-1 text-slate-700 dark:text-slate-300 text-xs sm:text-sm">
                      {inspectedExercise.instructions.map((step, idx) => (
                        <li key={idx}>{step}</li>
                      ))}
                    </ol>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t border-slate-100 dark:border-slate-800">
                    <div>
                      <h4 className="text-xs font-semibold text-emerald-700 dark:text-emerald-400 mb-1">
                        Correct Posture Cues
                      </h4>
                      <ul className="list-disc list-inside space-y-1 text-xs text-slate-600 dark:text-slate-300">
                        {inspectedExercise.postureCues.map((cue, idx) => (
                          <li key={idx}>{cue}</li>
                        ))}
                      </ul>
                    </div>
                    <div>
                      <h4 className="text-xs font-semibold text-amber-700 dark:text-amber-400 mb-1">
                        Common Mistakes to Avoid
                      </h4>
                      <ul className="list-disc list-inside space-y-1 text-xs text-slate-600 dark:text-slate-300">
                        {inspectedExercise.commonMistakes.map((mistake, idx) => (
                          <li key={idx}>{mistake}</li>
                        ))}
                      </ul>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 border-t border-slate-100 dark:border-slate-800 text-xs">
                    <div>
                      <p className="font-semibold text-slate-900 dark:text-slate-100">
                        Beginner Modification
                      </p>
                      <p className="text-slate-600 dark:text-slate-300 mt-0.5">
                        {inspectedExercise.beginnerModification}
                      </p>
                    </div>
                    <div>
                      <p className="font-semibold text-slate-900 dark:text-slate-100">
                        Advanced Variation
                      </p>
                      <p className="text-slate-600 dark:text-slate-300 mt-0.5">
                        {inspectedExercise.advancedVariation}
                      </p>
                    </div>
                  </div>

                  <div className="pt-2 border-t border-slate-100 dark:border-slate-800 text-xs">
                    <p className="font-semibold text-slate-900 dark:text-slate-100">
                      Safety Instructions
                    </p>
                    <p className="text-slate-600 dark:text-slate-300 mt-0.5">
                      {inspectedExercise.safetyInstructions}
                    </p>
                  </div>

                  {inspectedExercise.substitutionIds.length > 0 && (
                    <div className="pt-2 border-t border-slate-100 dark:border-slate-800">
                      <p className="text-xs text-slate-500 dark:text-slate-400 mb-1.5">
                        Substitutions & Alternative Exercises:
                      </p>
                      <div className="flex flex-wrap gap-2">
                        {inspectedExercise.substitutionIds.map((subId) => {
                          const sub = EXERCISES.find((e) => e.id === subId);
                          if (!sub) return null;
                          return (
                            <button
                              key={sub.id}
                              type="button"
                              onClick={() => setInspectedExercise(sub)}
                              className="min-h-[34px] px-3 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800"
                            >
                              {sub.name}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 3: LIVE GYM TRACKER WITH RPE, FORM QUALITY & ENGINE TARGETS */}
      {subTab === 'active' && (
        <div className="space-y-5">
          {/* Session Control Header */}
          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 flex flex-wrap items-center justify-between gap-4">
            <div className="space-y-1 min-w-0">
              <input
                type="text"
                value={activeSessionName}
                onChange={(e) => setActiveSessionName(e.target.value)}
                aria-label="Workout session name"
                className="text-lg font-bold bg-transparent border-b border-transparent focus:border-emerald-500 outline-none text-slate-900 dark:text-slate-100 w-full"
              />
              <div className="flex items-center gap-3 text-xs text-slate-500 dark:text-slate-400 font-mono tabular-nums">
                <span className="inline-flex items-center gap-1">
                  <Clock className="w-3.5 h-3.5" />
                  {fmtClock(elapsedSeconds)}
                </span>
                <span>·</span>
                <span>
                  {loggedExercises.reduce((a, ex) => a + ex.sets.filter((s) => s.completed).length, 0)} sets completed
                </span>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2 shrink-0">
              {restRemainingSec > 0 && (
                <div className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 text-amber-900 dark:text-amber-200 text-xs font-mono tabular-nums">
                  <span>Rest {fmtClock(restRemainingSec)}</span>
                  <button
                    type="button"
                    onClick={() => setRestRemainingSec((r) => r + 15)}
                    className="px-1.5 py-0.5 rounded bg-amber-200/70 dark:bg-amber-800/60 font-semibold"
                  >
                    +15s
                  </button>
                  <button
                    type="button"
                    onClick={() => setRestRemainingSec(0)}
                    className="px-1.5 py-0.5 rounded bg-amber-200/70 dark:bg-amber-800/60"
                  >
                    Skip
                  </button>
                </div>
              )}

              <button
                type="button"
                onClick={() => {
                  setSubTargetIndex(null);
                  setShowAddExerciseDrawer(true);
                }}
                className="min-h-[42px] px-3.5 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-800 dark:text-slate-100 hover:bg-slate-50 dark:hover:bg-slate-800 whitespace-nowrap"
              >
                + Exercise
              </button>
              <button
                type="button"
                onClick={finishActiveWorkout}
                className="min-h-[42px] px-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold whitespace-nowrap"
              >
                Finish & Save
              </button>
            </div>
          </div>

          {restRemainingSec > 0 && (
            <div className="w-full h-1.5 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
              <div
                className="h-full bg-amber-500 transition-all duration-300"
                style={{ width: `${Math.min(100, (restRemainingSec / restTotalSec) * 100)}%` }}
              />
            </div>
          )}

          {/* Exercise Picker Drawer */}
          {showAddExerciseDrawer && (
            <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                  {subTargetIndex !== null ? 'Choose Exercise Substitution' : 'Add Exercise to Workout'}
                </h3>
                <button type="button" onClick={() => setShowAddExerciseDrawer(false)}>
                  <X className="w-4 h-4 text-slate-500" />
                </button>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2 max-h-60 overflow-y-auto">
                {EXERCISES.map((ex) => (
                  <button
                    key={ex.id}
                    type="button"
                    onClick={() => addExerciseToActive(ex)}
                    className="text-left px-3 py-2.5 rounded-xl border border-slate-200 dark:border-slate-800 hover:border-emerald-500 text-xs"
                  >
                    <p className="font-semibold text-slate-900 dark:text-slate-100">{ex.name}</p>
                    <p className="text-slate-500">
                      {ex.anatomicalGroups.slice(0, 2).join(', ')} · {ex.equipment}
                    </p>
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Logged Exercise Blocks */}
          {loggedExercises.length === 0 ? (
            <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-8 text-center space-y-3">
              <Dumbbell className="w-8 h-8 mx-auto text-slate-400" />
              <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                No active sets yet
              </h3>
              <p className="text-sm text-slate-500 dark:text-slate-400 max-w-md mx-auto">
                Start your scheduled Aesthetic Split day or add any exercise below to log weights, reps, RPE, technique form quality, and personal records.
              </p>
              <div className="flex flex-wrap justify-center gap-2">
                <button
                  type="button"
                  onClick={() => startAestheticDayWorkout(selectedDaySpec)}
                  className="min-h-[44px] px-5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-semibold"
                >
                  Start {selectedDaySpec.dayName} Split
                </button>
                <button
                  type="button"
                  onClick={() => setShowAddExerciseDrawer(true)}
                  className="min-h-[44px] px-5 rounded-xl border border-slate-200 dark:border-slate-700 text-sm font-medium"
                >
                  Add Single Exercise
                </button>
              </div>
            </div>
          ) : (
            <div className="space-y-4">
              {loggedExercises.map((ex, exIdx) => {
                const prog = derived.exerciseProgressions[ex.exerciseId];
                return (
                  <div
                    key={`${ex.exerciseId}_${exIdx}`}
                    className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 sm:p-5 space-y-3"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div>
                        <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                          {ex.exerciseName}
                        </h3>
                        <p className="text-xs text-slate-500 dark:text-slate-400 font-mono tabular-nums">
                          Previous: {getPreviousSetSummary(ex.exerciseId)} · Rest {ex.restSeconds}s
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          setSubTargetIndex(exIdx);
                          setShowAddExerciseDrawer(true);
                        }}
                        className="min-h-[36px] px-3 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 inline-flex items-center gap-1 whitespace-nowrap"
                      >
                        <RefreshCw className="w-3.5 h-3.5" />
                        Swap
                      </button>
                    </div>

                    {/* Progressive Engine Recommendation Bar */}
                    {prog && (
                      <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/50 px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-3 text-xs">
                        <div className="space-y-0.5 min-w-0">
                          <p className="font-semibold text-emerald-700 dark:text-emerald-400">
                            {prog.recommendedMethod} · Readiness {prog.recoveryReadinessPct}% ({prog.recoveryStatus})
                          </p>
                          <p className="text-slate-700 dark:text-slate-200">
                            {prog.recommendationHeadline}
                            {prog.plateauDetected ? ' · Plateau flagged' : ''}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => applyEngineTargetToExercise(exIdx)}
                          className="min-h-[34px] px-3 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold whitespace-nowrap shrink-0"
                        >
                          Apply Target
                        </button>
                      </div>
                    )}

                    <div className="overflow-x-auto">
                      <table className="w-full text-xs sm:text-sm">
                        <thead>
                          <tr className="text-slate-500 dark:text-slate-400 border-b border-slate-100 dark:border-slate-800 text-left">
                            <th className="py-2 pr-2 font-medium">Set</th>
                            <th className="py-2 px-1.5 font-medium">Type</th>
                            <th className="py-2 px-1.5 font-medium">kg</th>
                            <th className="py-2 px-1.5 font-medium">Reps</th>
                            <th className="py-2 px-1.5 font-medium">RPE</th>
                            <th className="py-2 px-1.5 font-medium">Form</th>
                            <th className="py-2 pl-2 text-right font-medium">Done</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                          {ex.sets.map((set, setIdx) => (
                            <tr
                              key={set.id}
                              className={
                                set.completed ? 'bg-emerald-50/40 dark:bg-emerald-950/20' : ''
                              }
                            >
                              <td className="py-2 pr-2 font-mono tabular-nums font-semibold">
                                {set.setNumber}
                                {set.isPr && (
                                  <span className="ml-1.5 text-[11px] font-bold text-amber-600 dark:text-amber-400">
                                    PR
                                  </span>
                                )}
                              </td>
                              <td className="py-2 px-1.5">
                                <select
                                  value={set.type}
                                  onChange={(e) =>
                                    updateSetField(exIdx, setIdx, {
                                      type: e.target.value as SetType,
                                    })
                                  }
                                  className="h-9 px-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs"
                                >
                                  <option value="normal">Normal</option>
                                  <option value="warmup">Warmup</option>
                                  <option value="dropset">Drop</option>
                                  <option value="superset">Super</option>
                                </select>
                              </td>
                              <td className="py-2 px-1.5">
                                <input
                                  type="number"
                                  step="0.5"
                                  value={set.weightKg}
                                  onChange={(e) =>
                                    updateSetField(exIdx, setIdx, {
                                      weightKg: parseFloat(e.target.value) || 0,
                                    })
                                  }
                                  className="w-18 h-9 px-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 font-mono tabular-nums text-sm"
                                />
                              </td>
                              <td className="py-2 px-1.5">
                                <input
                                  type="number"
                                  value={set.reps}
                                  onChange={(e) =>
                                    updateSetField(exIdx, setIdx, {
                                      reps: parseInt(e.target.value, 10) || 0,
                                    })
                                  }
                                  className="w-14 h-9 px-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 font-mono tabular-nums text-sm"
                                />
                              </td>
                              <td className="py-2 px-1.5">
                                <select
                                  value={set.rpe ?? 8}
                                  onChange={(e) =>
                                    updateSetField(exIdx, setIdx, {
                                      rpe: Number(e.target.value),
                                    })
                                  }
                                  aria-label="Set RPE"
                                  className="h-9 px-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 font-mono text-xs"
                                >
                                  {[6, 7, 7.5, 8, 8.5, 9, 9.5, 10].map((v) => (
                                    <option key={v} value={v}>
                                      {v}
                                    </option>
                                  ))}
                                </select>
                              </td>
                              <td className="py-2 px-1.5">
                                <select
                                  value={set.formQuality ?? 'clean'}
                                  onChange={(e) =>
                                    updateSetField(exIdx, setIdx, {
                                      formQuality: e.target.value as FormQuality,
                                    })
                                  }
                                  aria-label="Set form quality"
                                  className="h-9 px-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs"
                                >
                                  <option value="clean">Clean</option>
                                  <option value="moderate">Tight</option>
                                  <option value="breakdown">Form slip</option>
                                </select>
                              </td>
                              <td className="py-2 pl-2 text-right">
                                <button
                                  type="button"
                                  onClick={() =>
                                    updateSetField(exIdx, setIdx, { completed: !set.completed })
                                  }
                                  aria-label={`Mark set ${set.setNumber} complete`}
                                  className={`min-h-[38px] min-w-[44px] inline-flex items-center justify-center rounded-lg border transition-colors ${
                                    set.completed
                                      ? 'bg-emerald-600 border-emerald-600 text-white'
                                      : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-400 hover:text-slate-700'
                                  }`}
                                >
                                  <Check className="w-4 h-4" />
                                </button>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>

                    <button
                      type="button"
                      onClick={() => addSetToExercise(exIdx)}
                      className="w-full min-h-[38px] rounded-xl border border-dashed border-slate-300 dark:border-slate-700 text-xs font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
                    >
                      + Add Set
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* TAB 4: AI FITNESS COACH */}
      {subTab === 'coach' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-4">
            <div className="space-y-1">
              <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100 inline-flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-emerald-600" />
                Intelligent Training Coach
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Adapts Stage {state.profile.assessment.currentTransformationStage} programming around your equipment, dietary approach, injuries, and progression plateaus.
              </p>
            </div>

            <div className="space-y-3">
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-300">
                Training Goal
                <select
                  value={state.profile.goal}
                  onChange={(e) => updateProfile({ goal: e.target.value as FitnessGoal })}
                  className="mt-1 w-full h-11 px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm text-slate-900 dark:text-slate-100"
                >
                  <option value="Aesthetic Transformation">Aesthetic Transformation</option>
                  <option value="Weight loss">Weight loss</option>
                  <option value="Muscle gain">Muscle gain</option>
                  <option value="Strength & PRs">Strength & PRs</option>
                  <option value="Body recomposition">Body recomposition</option>
                  <option value="Endurance & mobility">Endurance & mobility</option>
                </select>
              </label>

              <label className="block text-xs font-medium text-slate-600 dark:text-slate-300">
                Missed Workouts This Week (for automatic rescheduling)
                <input
                  type="number"
                  min={0}
                  max={6}
                  value={missedDaysCount}
                  onChange={(e) =>
                    setMissedDaysCount(Math.max(0, Math.min(6, Number(e.target.value) || 0)))
                  }
                  className="mt-1 w-full h-11 px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm font-mono tabular-nums"
                />
              </label>

              <button
                type="button"
                disabled={coachLoading}
                onClick={handleGenerateCoachPlan}
                className="w-full min-h-[44px] rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-60 text-white text-sm font-semibold transition-colors"
              >
                {coachLoading ? 'Generating Schedule...' : 'Generate / Adapt 7-Day Plan'}
              </button>
            </div>

            <form
              onSubmit={handleAskCoach}
              className="pt-4 border-t border-slate-100 dark:border-slate-800 space-y-2.5"
            >
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-300">
                Ask Coach (Progression, Plateaus, Substitutions)
                <textarea
                  rows={3}
                  value={coachQuestion}
                  onChange={(e) => setCoachQuestion(e.target.value)}
                  placeholder="e.g., How should I adjust shoulder volume or substitute for knee soreness?"
                  className="mt-1 w-full p-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm"
                />
              </label>
              <button
                type="submit"
                disabled={coachLoading || !coachQuestion.trim()}
                className="w-full min-h-[40px] rounded-xl border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 text-xs font-semibold"
              >
                Ask AI Coach
              </button>
            </form>

            {coachError && (
              <div className="rounded-xl border border-red-200 dark:border-red-900 bg-red-50 dark:bg-red-950/40 p-3 text-xs text-red-700 dark:text-red-300">
                {coachError}
              </div>
            )}

            {coachAnswer && (
              <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/60 p-4 text-sm text-slate-800 dark:text-slate-200 whitespace-pre-line">
                {coachAnswer}
              </div>
            )}
          </div>

          <div className="lg:col-span-7 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-4">
            <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
              Current Adaptive Training Plan
            </h3>

            {state.aiCoachPlan ? (
              <div className="space-y-4">
                <p className="text-sm text-slate-700 dark:text-slate-300">
                  {state.aiCoachPlan.goalSummary}
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs border-y border-slate-100 dark:border-slate-800 py-3">
                  <div>
                    <p className="font-semibold text-emerald-700 dark:text-emerald-400">
                      Progressive Overload
                    </p>
                    <p className="text-slate-600 dark:text-slate-300 mt-1">
                      {state.aiCoachPlan.progressiveOverloadRule}
                    </p>
                  </div>
                  <div>
                    <p className="font-semibold text-slate-900 dark:text-slate-100">
                      Missed-Workout Rule
                    </p>
                    <p className="text-slate-600 dark:text-slate-300 mt-1">
                      {state.aiCoachPlan.missedWorkoutStrategy}
                    </p>
                  </div>
                  <div>
                    <p className="font-semibold text-slate-900 dark:text-slate-100">
                      Recovery Focus
                    </p>
                    <p className="text-slate-600 dark:text-slate-300 mt-1">
                      {state.aiCoachPlan.recoveryRecommendation}
                    </p>
                  </div>
                </div>

                <div className="divide-y divide-slate-100 dark:divide-slate-800">
                  {state.aiCoachPlan.weeklySchedule?.map((day, idx) => (
                    <div key={idx} className="py-3 space-y-1.5">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                          {day.dayName} · {day.focus}
                        </span>
                        <span className="text-xs text-slate-500 font-mono tabular-nums">
                          {day.category} · {day.durationMinutes} min · {day.intensity}
                        </span>
                      </div>
                      <p className="text-xs text-slate-600 dark:text-slate-400">{day.rationale}</p>
                      {day.exercises && day.exercises.length > 0 && (
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 pt-1">
                          {day.exercises.map((ex, i) => (
                            <div key={i} className="text-xs text-slate-700 dark:text-slate-300">
                              <span className="font-medium">{ex.name}</span>{' '}
                              <span className="font-mono tabular-nums text-slate-500">
                                ({ex.sets} × {ex.reps})
                              </span>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            ) : (
              <div className="py-8 text-center text-sm text-slate-500 dark:text-slate-400 space-y-2">
                <p>No AI coaching schedule generated yet.</p>
                <p className="text-xs">
                  Generate an adaptive plan on the left using your Body Assessment, equipment, injuries, and progression plateaus.
                </p>
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 5: WORKOUT HISTORY & PERSONAL RECORDS */}
      {subTab === 'history' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100 inline-flex items-center gap-2">
                <Trophy className="w-4 h-4 text-amber-500" />
                Personal Records (Est. 1RM)
              </h2>
              <span className="text-xs text-slate-500 font-mono tabular-nums">
                {derived.personalRecords.length} lifts
              </span>
            </div>
            <div className="divide-y divide-slate-100 dark:divide-slate-800">
              {derived.personalRecords.map((pr) => {
                const prog = derived.exerciseProgressions[pr.exerciseId];
                return (
                  <div
                    key={pr.exerciseId}
                    className="py-2.5 flex items-center justify-between gap-2 text-sm"
                  >
                    <div className="min-w-0">
                      <p className="font-medium text-slate-900 dark:text-slate-100 truncate">
                        {pr.exerciseName}
                      </p>
                      <p className="text-xs text-slate-500 font-mono tabular-nums">
                        Max {pr.maxWeightKg} kg · {pr.maxReps} reps
                        {prog && prog.strengthDeltaPct !== 0
                          ? ` · ${prog.strengthDeltaPct > 0 ? '+' : ''}${prog.strengthDeltaPct}%`
                          : ''}
                      </p>
                    </div>
                    <div className="text-right shrink-0">
                      <p className="font-bold font-mono tabular-nums text-emerald-700 dark:text-emerald-400">
                        {pr.best1RmKg} kg
                      </p>
                      <p className="text-[11px] text-slate-400">est. 1RM</p>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="lg:col-span-7 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                Workout History ({state.workouts.filter((w) => !w.deleted).length})
              </h2>
              <span className="text-xs font-mono tabular-nums text-emerald-700 dark:text-emerald-400 inline-flex items-center gap-1">
                <Award className="w-3.5 h-3.5" />
                Avg Gain +{derived.overallStrengthGainPct}%
              </span>
            </div>
            <div className="divide-y divide-slate-100 dark:divide-slate-800">
              {state.workouts
                .filter((w) => !w.deleted)
                .map((wk) => (
                  <div key={wk.id} className="py-3.5 space-y-2">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <p className="text-xs text-slate-500 dark:text-slate-400 font-mono tabular-nums">
                          {wk.completedAt.slice(0, 10)} · {wk.category} · {wk.sourceDevice}
                        </p>
                        <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                          {wk.name}
                        </h3>
                      </div>
                      <div className="text-right text-xs font-mono tabular-nums text-slate-600 dark:text-slate-300">
                        <p className="font-semibold">{wk.totalVolumeKg.toLocaleString()} kg vol</p>
                        <p>
                          {Math.round(wk.durationSeconds / 60)} min · ~{wk.estimatedCaloriesBurned} kcal
                        </p>
                      </div>
                    </div>
                    <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-slate-600 dark:text-slate-400">
                      {wk.exercises.map((ex, idx) => (
                        <span key={idx}>
                          {ex.exerciseName} ({ex.sets.filter((s) => s.completed).length} sets)
                        </span>
                      ))}
                    </div>
                  </div>
                ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
