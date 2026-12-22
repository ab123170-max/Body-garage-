import React, { useMemo, useState } from 'react';
import { Activity, CheckCircle2, RefreshCw, Sparkles, Target } from 'lucide-react';
import { EXERCISES } from '../data/exercises.ts';
import type { CustomRoutine, MuscleGroup } from '../shared/types.ts';
import type { useFitPlannerStore } from '../hooks/useFitPlannerStore.ts';

type Store = ReturnType<typeof useFitPlannerStore>;
type Split = 'Full Body' | 'Push' | 'Pull' | 'Legs' | 'Upper Body' | 'Lower Body';

const SPLITS: Record<Split, MuscleGroup[]> = {
  'Full Body': ['Chest', 'Back', 'Quadriceps', 'Shoulders', 'Abs'],
  Push: ['Chest', 'Shoulders', 'Triceps'],
  Pull: ['Back', 'Biceps', 'Forearms'],
  Legs: ['Quadriceps', 'Hamstrings', 'Glutes', 'Calves'],
  'Upper Body': ['Chest', 'Back', 'Shoulders', 'Biceps', 'Triceps'],
  'Lower Body': ['Quadriceps', 'Hamstrings', 'Glutes', 'Calves'],
};

interface Props { store: Store; }

export const AIExercisePlanner: React.FC<Props> = ({ store }) => {
  const [split, setSplit] = useState<Split>('Full Body');
  const [equipment, setEquipment] = useState<'All gym equipment' | 'Dumbbells only' | 'Machines only' | 'Bodyweight only'>('All gym equipment');
  const [goal, setGoal] = useState<'Muscle building' | 'Fat loss' | 'Strength' | 'General fitness'>('Muscle building');
  const [saved, setSaved] = useState(false);

  const experience = store.state.profile.assessment.trainingExperience;
  const readiness = (store.derived as any).muscleReadiness ?? {};
  const selectedMuscles = SPLITS[split];

  const plan = useMemo(() => {
    const difficultyRank = experience === 'Advanced' ? 3 : experience === 'Intermediate' ? 2 : 1;
    const pool = EXERCISES.filter((ex) =>
      ex.categories.some((c) => ['Gym workouts', 'Muscle building', 'Strength training', 'Hypertrophy', 'Dumbbell training', 'Machine training', 'Beginner training'].includes(c)) &&
      (difficultyRank === 3 || ex.difficulty !== 'Advanced') &&
      (equipment === 'All gym equipment' ||
        (equipment === 'Dumbbells only' && /dumbbell/i.test(ex.equipment)) ||
        (equipment === 'Machines only' && /machine|cable/i.test(ex.equipment)) ||
        (equipment === 'Bodyweight only' && /bodyweight|none|pull-up bar/i.test(ex.equipment)))
    );

    const chosen: typeof EXERCISES = [];
    const used = new Set<string>();
    for (const muscle of selectedMuscles) {
      const ready = Number(readiness[muscle] ?? 85);
      if (ready < 55) continue;
      const options = pool
        .filter((ex) => ex.primaryMuscles.includes(muscle) && !used.has(ex.id))
        .sort((a, b) => {
          const aFit = a.difficulty === 'Beginner' ? 0 : a.difficulty === 'Intermediate' ? 1 : 2;
          const bFit = b.difficulty === 'Beginner' ? 0 : b.difficulty === 'Intermediate' ? 1 : 2;
          return aFit - bFit || a.name.localeCompare(b.name);
        });
      const limit = split === 'Full Body' ? 1 : (muscle === 'Chest' || muscle === 'Back' || muscle === 'Quadriceps' ? 2 : 1);
      for (const ex of options.slice(0, limit)) {
        chosen.push(ex);
        used.add(ex.id);
      }
    }
    return chosen.slice(0, split === 'Full Body' ? 5 : 6);
  }, [equipment, experience, selectedMuscles, split, readiness]);

  const savePlan = () => {
    if (!plan.length) return;
    const routine: CustomRoutine = {
      id: `ai_routine_${Date.now()}`,
      name: `AI ${split} Workout`,
      category: goal === 'Fat loss' ? 'Fat burning' : goal === 'Strength' ? 'Strength training' : 'Muscle building',
      difficulty: experience,
      estimatedMinutes: Math.max(25, plan.length * 8),
      scheduledDays: [1, 3, 5],
      updatedAt: new Date().toISOString(),
      exercises: plan.map((ex) => ({
        exerciseId: ex.id,
        sets: experience === 'Beginner' ? 2 : 3,
        targetReps: goal === 'Strength' ? '5-8' : '8-12',
        restSeconds: ex.restSeconds,
      })),
    };
    store.saveCustomRoutine(routine);
    setSaved(true);
  };

  return (
    <section className="space-y-5">
      <div className="rounded-2xl bg-gradient-to-br from-emerald-950 to-slate-900 text-white p-5 sm:p-6">
        <div className="flex items-center gap-2 text-emerald-300 text-xs font-semibold uppercase tracking-wider"><Sparkles className="w-4 h-4" /> AI Gym Coach</div>
        <h2 className="mt-2 text-2xl font-bold">Your workout, chosen for you.</h2>
        <p className="mt-2 text-sm text-slate-300 max-w-2xl">Choose today's training split and available equipment. Body Garage builds a practical exercise list using your experience level and muscle recovery data.</p>
      </div>

      <div className="grid sm:grid-cols-3 gap-3">
        <label className="text-sm font-medium space-y-1.5">Training split
          <select value={split} onChange={e => {setSplit(e.target.value as Split);setSaved(false);}} className="w-full min-h-11 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3">
            {Object.keys(SPLITS).map(x => <option key={x}>{x}</option>)}
          </select>
        </label>
        <label className="text-sm font-medium space-y-1.5">Available equipment
          <select value={equipment} onChange={e => {setEquipment(e.target.value as typeof equipment);setSaved(false);}} className="w-full min-h-11 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3">
            {['All gym equipment','Dumbbells only','Machines only','Bodyweight only'].map(x => <option key={x}>{x}</option>)}
          </select>
        </label>
        <label className="text-sm font-medium space-y-1.5">Main goal
          <select value={goal} onChange={e => {setGoal(e.target.value as typeof goal);setSaved(false);}} className="w-full min-h-11 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3">
            {['Muscle building','Fat loss','Strength','General fitness'].map(x => <option key={x}>{x}</option>)}
          </select>
        </label>
      </div>

      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 sm:p-5 space-y-4">
        <div className="flex items-center justify-between gap-3">
          <div><h3 className="font-semibold flex items-center gap-2"><Target className="w-4 h-4 text-emerald-600" /> Today's recommended exercises</h3><p className="text-xs text-slate-500 mt-1">Based on your {experience.toLowerCase()} training level and recovery signals.</p></div>
          <button onClick={() => {setSaved(false);}} className="p-2 rounded-lg border border-slate-200 dark:border-slate-700" aria-label="Refresh plan"><RefreshCw className="w-4 h-4" /></button>
        </div>
        {plan.length ? <div className="space-y-2">
          {plan.map((ex, index) => {
            const muscle = ex.primaryMuscles[0];
            const ready = Number(readiness[muscle] ?? 85);
            return <article key={ex.id} className="flex items-center gap-3 rounded-xl bg-slate-50 dark:bg-slate-800/70 p-3">
              <div className="w-8 h-8 shrink-0 rounded-lg bg-emerald-100 dark:bg-emerald-900/40 text-emerald-700 dark:text-emerald-300 flex items-center justify-center text-sm font-bold">{index + 1}</div>
              <div className="min-w-0 flex-1"><p className="font-semibold text-sm">{ex.name}</p><p className="text-xs text-slate-500">{ex.primaryMuscles.join(', ')} · {ex.equipment}</p></div>
              <div className="text-right shrink-0"><p className="text-xs font-semibold">{experience === 'Beginner' ? '2' : '3'} sets · {goal === 'Strength' ? '5–8' : '8–12'} reps</p><p className={`text-[11px] ${ready < 75 ? 'text-amber-600' : 'text-emerald-600'}`}>{ready}% readiness</p></div>
            </article>;
          })}
        </div> : <div className="rounded-xl bg-amber-50 dark:bg-amber-950/30 p-4 text-sm text-amber-800 dark:text-amber-200">No suitable exercises found for this equipment and recovery selection. Try another equipment option or choose a different split.</div>}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-100 dark:border-slate-800">
          <p className="text-xs text-slate-500 flex items-center gap-1.5"><Activity className="w-4 h-4" /> {plan.length} exercises · estimated {Math.max(25, plan.length * 8)} minutes</p>
          <button disabled={!plan.length} onClick={savePlan} className="min-h-11 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-40 text-white text-sm font-semibold inline-flex items-center gap-2">{saved ? <CheckCircle2 className="w-4 h-4" /> : <Sparkles className="w-4 h-4" />}{saved ? 'Routine saved' : 'Save as my routine'}</button>
        </div>
        <p className="text-[11px] leading-relaxed text-slate-500">Safety: readiness is an estimate, not a medical assessment. Stop if you feel pain, use controlled form, and ask a qualified trainer to check unfamiliar movements. The app does not increase loads automatically without logged performance.</p>
      </div>
    </section>
  );
};
