import React, { useState } from 'react';
import {
  Activity,
  Award,
  Flame,
  Footprints,
  Moon,
  Timer,
  TrendingDown,
  TrendingUp,
} from 'lucide-react';
import type { useFitPlannerStore } from '../hooks/useFitPlannerStore.ts';
import { DualBarChart, ProgressRing, WeightLineChart } from './Charts.tsx';
import { CATEGORY_IMAGES } from '../data/exercises.ts';
import {
  AESTHETIC_WEEKLY_PROGRAM,
  TRANSFORMATION_PROGRAMS,
  TRANSFORMATION_STAGES,
} from '../data/aestheticProgram.ts';

type Store = ReturnType<typeof useFitPlannerStore>;

interface HomeDashboardProps {
  store: Store;
  onNavigate: (tab: 'home' | 'workouts' | 'progress' | 'profile', subTab?: string) => void;
  onOpenWizard?: () => void;
}

export const HomeDashboard: React.FC<HomeDashboardProps> = ({
  store,
  onNavigate,
  onOpenWizard,
}) => {
  const { state, derived, addWaterMl, logWeight } = store;
  const { profile } = state;
  const isImperial = profile.unitSystem === 'imperial';
  const isNe = profile.assessment.language === 'ne';

  const fmtWeight = (kg: number) =>
    isImperial ? `${(kg * 2.20462).toFixed(1)} lb` : `${kg.toFixed(1)} kg`;
  const fmtDist = (meters: number) =>
    isImperial
      ? `${(meters / 1609.34).toFixed(2)} mi`
      : `${(meters / 1000).toFixed(2)} km`;

  const [showQuickWeighIn, setShowQuickWeighIn] = useState(false);
  const [weightInput, setWeightInput] = useState(() =>
    isImperial
      ? (profile.currentWeightKg * 2.20462).toFixed(1)
      : profile.currentWeightKg.toFixed(1)
  );
  const [bodyFatInput, setBodyFatInput] = useState(
    profile.bodyFatPct !== undefined ? String(profile.bodyFatPct) : ''
  );

  const handleSaveWeighIn = (e: React.FormEvent) => {
    e.preventDefault();
    const numeric = parseFloat(weightInput);
    if (!Number.isFinite(numeric) || numeric <= 0) return;
    const weightKg = isImperial ? +(numeric / 2.20462).toFixed(2) : +numeric.toFixed(2);
    const bf = parseFloat(bodyFatInput);
    logWeight({
      id: `wt_${Date.now()}`,
      date: derived.today,
      weightKg,
      bodyFatPct: Number.isFinite(bf) && bf >= 3 && bf <= 65 ? +bf.toFixed(1) : undefined,
      source: 'manual',
      updatedAt: new Date().toISOString(),
    });
    setShowQuickWeighIn(false);
  };

  const remainingKcal = profile.dailyCalorieTarget - derived.caloriesConsumed;
  const weightChartData = state.weightHistory.slice(-7).map((w) => ({
    label: w.date.slice(5),
    weightKg: w.weightKg,
  }));

  const weeklyCalorieData = derived.weeklyDays.map((d) => ({
    label: d.label,
    primary: d.caloriesConsumed,
    secondary: d.caloriesBurned,
  }));

  const weeklyStepsData = derived.weeklyDays.map((d) => ({
    label: d.label,
    primary: d.steps,
  }));

  const totalWorkoutMinutesToday = Math.round(derived.todayWorkoutDurationSec / 60);

  const currentStage =
    TRANSFORMATION_STAGES.find(
      (s) => s.stageNumber === profile.assessment.currentTransformationStage
    ) ?? TRANSFORMATION_STAGES[0];

  const selectedProgram =
    TRANSFORMATION_PROGRAMS.find((p) => p.id === profile.assessment.selectedProgramId) ??
    TRANSFORMATION_PROGRAMS[4];

  const report = derived.assessmentReport;

  // JS getDay(): 0 = Sun, 1 = Mon .. 6 = Sat -> aesthetic dayIndex 1..7
  const jsDay = new Date().getDay();
  const todayDayIndex = jsDay === 0 ? 7 : jsDay;
  const todaysSplit =
    AESTHETIC_WEEKLY_PROGRAM.find((d) => d.dayIndex === todayDayIndex) ??
    AESTHETIC_WEEKLY_PROGRAM[0];

  const waistDeltaCm =
    derived.latestMeasurement && derived.baselineMeasurement
      ? +(derived.latestMeasurement.waistCm - derived.baselineMeasurement.waistCm).toFixed(1)
      : null;
  const shoulderDeltaCm =
    derived.latestMeasurement && derived.baselineMeasurement
      ? +(
          derived.latestMeasurement.shoulderCm - derived.baselineMeasurement.shoulderCm
        ).toFixed(1)
      : null;

  return (
    <div className="space-y-6">
      {/* Top Hero Summary Strip */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        <div className="lg:col-span-8 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 sm:p-6 flex flex-col justify-between gap-5">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="space-y-1">
              <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                {new Date().toLocaleDateString('en-US', {
                  weekday: 'long',
                  month: 'short',
                  day: 'numeric',
                })}{' '}
                · {selectedProgram.title} · {currentStage.title}
              </p>
              <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
                {isNe
                  ? `आजको लागि तयार हुनुहुन्छ, ${profile.name.split(' ')[0]}`
                  : `Ready for today, ${profile.name.split(' ')[0]}`}
              </h1>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Today&apos;s Split:{' '}
                <span className="font-semibold text-slate-800 dark:text-slate-200">
                  {todaysSplit.dayName} — {todaysSplit.splitTitle}
                </span>{' '}
                · Protein{' '}
                <span className="font-mono font-semibold text-emerald-700 dark:text-emerald-400">
                  {derived.proteinConsumed}g / {profile.dailyProteinTargetG}g
                </span>
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => onNavigate('workouts', 'program')}
                className="min-h-[44px] px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-semibold transition-colors whitespace-nowrap shrink-0"
              >
                {isNe ? 'आजको कार्यक्रम' : "Today's Program"}
              </button>
              <button
                type="button"
                onClick={() => (onOpenWizard ? onOpenWizard() : onNavigate('profile'))}
                className="min-h-[44px] px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-100 text-sm font-medium transition-colors whitespace-nowrap shrink-0"
              >
                {isNe ? 'शारीरिक मूल्याङ्कन' : 'Body Assessment'}
              </button>
            </div>
          </div>

          {/* 4-column primary KPI rings */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 pt-2 border-t border-slate-100 dark:border-slate-800">
            <div className="flex items-center gap-3">
              <ProgressRing
                value={derived.caloriesConsumed}
                max={profile.dailyCalorieTarget}
                size={68}
                strokeWidth={6}
                label={`${derived.caloriesConsumed}`}
                sublabel="est. kcal"
              />
              <div className="min-w-0">
                <p className="text-xs text-slate-500 dark:text-slate-400">Calorie Target</p>
                <p className="text-sm font-semibold font-mono tabular-nums text-slate-900 dark:text-slate-100">
                  {profile.dailyCalorieTarget} kcal
                </p>
                <p className="text-xs font-mono tabular-nums text-emerald-700 dark:text-emerald-400">
                  {remainingKcal >= 0 ? `${remainingKcal} left` : `${Math.abs(remainingKcal)} over`}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-3">
              <ProgressRing
                value={derived.todaySteps}
                max={profile.dailyStepGoal}
                size={68}
                strokeWidth={6}
                label={`${(derived.todaySteps / 1000).toFixed(1)}k`}
                sublabel="steps"
              />
              <div className="min-w-0">
                <p className="text-xs text-slate-500 dark:text-slate-400">Steps & Walk</p>
                <p className="text-sm font-semibold font-mono tabular-nums text-slate-900 dark:text-slate-100">
                  {derived.todaySteps.toLocaleString()}
                </p>
                <p className="text-xs text-slate-500 dark:text-slate-400 font-mono tabular-nums">
                  {fmtDist(derived.todayDistanceM)}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-3">
              <ProgressRing
                value={derived.todayWaterMl}
                max={profile.dailyWaterMlGoal}
                size={68}
                strokeWidth={6}
                colorClass="text-sky-600 dark:text-sky-400"
                label={`${(derived.todayWaterMl / 1000).toFixed(1)}L`}
                sublabel="water"
              />
              <div className="min-w-0">
                <p className="text-xs text-slate-500 dark:text-slate-400">Hydration</p>
                <p className="text-sm font-semibold font-mono tabular-nums text-slate-900 dark:text-slate-100">
                  {derived.todayWaterMl} ml
                </p>
                <div className="flex items-center gap-1.5 mt-1">
                  <button
                    type="button"
                    onClick={() => addWaterMl(derived.today, 250)}
                    className="min-h-[30px] px-2 rounded-md bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-[11px] font-medium text-slate-800 dark:text-slate-200 whitespace-nowrap"
                  >
                    +250 ml
                  </button>
                </div>
              </div>
            </div>

            <div className="flex items-center gap-3">
              <ProgressRing
                value={derived.workoutCompletionPct}
                max={100}
                size={68}
                strokeWidth={6}
                label={`${derived.workoutCompletionPct}%`}
                sublabel="weekly"
              />
              <div className="min-w-0">
                <p className="text-xs text-slate-500 dark:text-slate-400">Training Streak</p>
                <p className="text-sm font-semibold font-mono tabular-nums text-slate-900 dark:text-slate-100">
                  {derived.streakDays} {derived.streakDays === 1 ? 'day' : 'days'}
                </p>
                <p className="text-xs text-slate-500 dark:text-slate-400 font-mono tabular-nums">
                  {derived.weeklyWorkoutsDone}/{derived.weeklyTargetWorkouts} sessions
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Right Highlight Card: Body Composition & Weight Goal */}
        <div className="lg:col-span-4 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 sm:p-6 flex flex-col justify-between gap-4">
          <div className="flex items-start justify-between gap-2">
            <div>
              <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                Body Metrics · Recorded
              </p>
              <div className="flex items-baseline gap-2 mt-1">
                <span className="text-3xl font-bold font-mono tabular-nums text-slate-900 dark:text-slate-100">
                  {fmtWeight(profile.currentWeightKg)}
                </span>
                <span className="text-xs text-slate-500 dark:text-slate-400 font-mono tabular-nums">
                  / {fmtWeight(profile.targetWeightKg)} target
                </span>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setShowQuickWeighIn((v) => !v)}
              className="min-h-[40px] px-3 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0"
            >
              {showQuickWeighIn ? 'Close' : 'Weigh In'}
            </button>
          </div>

          {showQuickWeighIn ? (
            <form onSubmit={handleSaveWeighIn} className="space-y-3 pt-2 border-t border-slate-100 dark:border-slate-800">
              <div className="grid grid-cols-2 gap-2">
                <label className="block text-xs text-slate-600 dark:text-slate-400">
                  Weight ({isImperial ? 'lb' : 'kg'})
                  <input
                    type="number"
                    step="0.1"
                    value={weightInput}
                    onChange={(e) => setWeightInput(e.target.value)}
                    className="mt-1 w-full h-10 px-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm font-mono tabular-nums text-slate-900 dark:text-slate-100"
                    required
                  />
                </label>
                <label className="block text-xs text-slate-600 dark:text-slate-400">
                  Body Fat % (if measured)
                  <input
                    type="number"
                    step="0.1"
                    placeholder="Optional"
                    value={bodyFatInput}
                    onChange={(e) => setBodyFatInput(e.target.value)}
                    className="mt-1 w-full h-10 px-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm font-mono tabular-nums text-slate-900 dark:text-slate-100"
                  />
                </label>
              </div>
              <button
                type="submit"
                className="w-full min-h-[40px] rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold transition-colors"
              >
                Save Recorded Measurement
              </button>
            </form>
          ) : (
            <div className="grid grid-cols-3 gap-3 pt-3 border-t border-slate-100 dark:border-slate-800 text-xs">
              <div>
                <p className="text-slate-500 dark:text-slate-400">BMI / WHtR</p>
                <p className="text-base font-semibold font-mono tabular-nums text-slate-900 dark:text-slate-100 mt-0.5">
                  {report.bmi} · {report.waistToHeightRatio}
                </p>
              </div>
              <div>
                <p className="text-slate-500 dark:text-slate-400">
                  Body Fat ({report.bodyFatIsMeasured ? 'Meas.' : 'Est.'})
                </p>
                <p className="text-base font-semibold font-mono tabular-nums text-slate-900 dark:text-slate-100 mt-0.5">
                  {report.bodyFatPct !== null ? `${report.bodyFatPct}%` : '—'}
                </p>
              </div>
              <div>
                <p className="text-slate-500 dark:text-slate-400">Goal Progress</p>
                <p className="text-base font-semibold font-mono tabular-nums text-emerald-700 dark:text-emerald-400 mt-0.5">
                  {derived.weightLossPct}%
                </p>
              </div>
            </div>
          )}

          <div className="w-full h-2 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
            <div
              className="h-full bg-emerald-600 dark:bg-emerald-500 transition-all duration-300"
              style={{ width: `${derived.weightLossPct}%` }}
            />
          </div>
        </div>
      </section>

      {/* Body Transformation Stage & Classification Strip */}
      <section className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-5">
        <div className="space-y-1 max-w-2xl">
          <p className="text-xs font-medium text-emerald-700 dark:text-emerald-400">
            {selectedProgram.title} · {report.classification.physiqueDescription} ·{' '}
            {report.classification.bodyShape} · {profile.assessment.trainingExperience}
          </p>
          <h2 className="text-base sm:text-lg font-bold text-slate-900 dark:text-slate-100">
            {currentStage.title} ({currentStage.monthWindow})
          </h2>
          <p className="text-xs text-slate-600 dark:text-slate-400">
            {currentStage.focusSummary}
          </p>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 shrink-0 text-xs">
          <div>
            <p className="text-slate-500 dark:text-slate-400">Strength Gain</p>
            <p className="text-base font-bold font-mono tabular-nums text-emerald-700 dark:text-emerald-400 mt-0.5 inline-flex items-center gap-1">
              <TrendingUp className="w-3.5 h-3.5" />
              {derived.overallStrengthGainPct >= 0 ? '+' : ''}
              {derived.overallStrengthGainPct}%
            </p>
          </div>
          <div>
            <p className="text-slate-500 dark:text-slate-400">Waist / Shoulder</p>
            <p className="text-base font-bold font-mono tabular-nums text-slate-900 dark:text-slate-100 mt-0.5">
              {waistDeltaCm !== null ? `${waistDeltaCm > 0 ? '+' : ''}${waistDeltaCm}cm` : '—'} ·{' '}
              {shoulderDeltaCm !== null
                ? `${shoulderDeltaCm > 0 ? '+' : ''}${shoulderDeltaCm}cm`
                : '—'}
            </p>
          </div>
          <div>
            <p className="text-slate-500 dark:text-slate-400">Diet Consistency</p>
            <p className="text-base font-bold font-mono tabular-nums text-slate-900 dark:text-slate-100 mt-0.5">
              {derived.nutritionConsistencyPct}%
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => onNavigate('workouts', 'program')}
              className="min-h-[40px] px-3.5 rounded-xl border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 text-xs font-semibold text-slate-800 dark:text-slate-100 whitespace-nowrap"
            >
              Switch Program
            </button>
          </div>
        </div>
      </section>

      {/* Dense Daily Telemetry Grid */}
      <section className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
        {[
          {
            label: 'Calories Burned (Est.)',
            value: `${derived.estimatedCaloriesBurned} kcal`,
            icon: Flame,
            action: () => onNavigate('progress', 'nutrition'),
          },
          {
            label: 'Active Minutes',
            value: `${derived.activeMinutes} min`,
            icon: Activity,
            action: () => onNavigate('progress', 'walking'),
          },
          {
            label: 'Workout Duration',
            value: `${totalWorkoutMinutesToday} min`,
            icon: Timer,
            action: () => onNavigate('workouts', 'program'),
          },
          {
            label: 'Walking Distance',
            value: fmtDist(derived.todayDistanceM),
            icon: Footprints,
            action: () => onNavigate('progress', 'walking'),
          },
          {
            label: 'Sleep Duration',
            value: derived.sleepHours > 0 ? `${derived.sleepHours.toFixed(1)} h` : 'Not logged',
            icon: Moon,
            action: () => onNavigate('progress', 'recovery'),
          },
          {
            label: 'Muscle Gains (11)',
            value: `${derived.overallStrengthGainPct >= 0 ? '+' : ''}${derived.overallStrengthGainPct}%`,
            icon: Award,
            action: () => onNavigate('progress', 'muscles'),
          },
        ].map((metric) => {
          const Icon = metric.icon;
          return (
            <button
              key={metric.label}
              type="button"
              onClick={metric.action}
              className="text-left rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 hover:border-emerald-500/50 transition-colors flex flex-col justify-between gap-2 min-h-[96px]"
            >
              <div className="flex items-center justify-between text-slate-500 dark:text-slate-400">
                <span className="text-xs truncate">{metric.label}</span>
                <Icon className="w-4 h-4 shrink-0" />
              </div>
              <span className="text-lg font-bold font-mono tabular-nums text-slate-900 dark:text-slate-100 truncate">
                {metric.value}
              </span>
            </button>
          );
        })}
      </section>

      {/* Historical Charts & Editorial Spotlight */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-6 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 sm:p-6 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                Weight Progression
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Recorded weigh-ins vs target weight · Est. timeline{' '}
                {profile.assessment.estimatedTimelineWeeks} wks
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('profile')}
              className="text-xs font-medium text-emerald-700 dark:text-emerald-400 hover:underline whitespace-nowrap"
            >
              Body Assessment
            </button>
          </div>
          <WeightLineChart
            data={weightChartData}
            targetKg={profile.targetWeightKg}
            unit={profile.unitSystem}
          />
        </div>

        <div className="lg:col-span-6 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 sm:p-6 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                7-Day Calories Consumed vs Burned
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                All food & exercise calorie values are estimates
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('progress', 'nutrition')}
              className="text-xs font-medium text-emerald-700 dark:text-emerald-400 hover:underline whitespace-nowrap"
            >
              Open Diary
            </button>
          </div>
          <DualBarChart
            data={weeklyCalorieData}
            primaryLabel="Consumed (est. kcal)"
            secondaryLabel="Activity Burn (est. kcal)"
            goalLine={profile.dailyCalorieTarget}
          />
        </div>
      </section>

      {/* Weekly Activity + Quick Launch Cards */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 sm:p-6 space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                Weekly Steps Activity
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Goal {profile.dailyStepGoal.toLocaleString()} steps/day
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('progress', 'walking')}
              className="text-xs font-medium text-emerald-700 dark:text-emerald-400 hover:underline whitespace-nowrap"
            >
              Open Pedometer
            </button>
          </div>
          <DualBarChart
            data={weeklyStepsData}
            primaryLabel="Daily Steps"
            goalLine={profile.dailyStepGoal}
          />
        </div>

        <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-4">
          <button
            type="button"
            onClick={() => onNavigate('workouts', 'program')}
            className="group relative overflow-hidden rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-900 text-left min-h-[210px] flex flex-col justify-end p-5"
          >
            <img
              src={CATEGORY_IMAGES.strength}
              alt="Strength training athlete in gym"
              referrerPolicy="no-referrer"
              className="absolute inset-0 w-full h-full object-cover opacity-55 group-hover:scale-[1.02] transition-transform duration-300"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/45 to-transparent" />
            <div className="relative z-10 space-y-1">
              <p className="text-xs font-medium text-emerald-300">
                7-Day Aesthetic Split · Progressive Engine
              </p>
              <h3 className="text-lg font-bold text-white">
                5-Stage Transformation & Overload Rules
              </h3>
              <p className="text-xs text-slate-200 line-clamp-2">
                V-taper programming scaled to your experience, fatigue readiness, and clean-form rep progression.
              </p>
            </div>
          </button>

          <button
            type="button"
            onClick={() => onNavigate('progress', 'nutrition')}
            className="group relative overflow-hidden rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-900 text-left min-h-[210px] flex flex-col justify-end p-5"
          >
            <img
              src={CATEGORY_IMAGES.nutrition}
              alt="Balanced salmon quinoa recovery bowl"
              referrerPolicy="no-referrer"
              className="absolute inset-0 w-full h-full object-cover opacity-55 group-hover:scale-[1.02] transition-transform duration-300"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/45 to-transparent" />
            <div className="relative z-10 space-y-1">
              <p className="text-xs font-medium text-emerald-300">
                Nepal Diet System · {derived.proteinConsumed}g / {profile.dailyProteinTargetG}g Protein
              </p>
              <h3 className="text-lg font-bold text-white">
                6-Meal Aesthetic Plan & Food Calculator
              </h3>
              <p className="text-xs text-slate-200 line-clamp-2">
                High-protein veg, vegan, and non-veg templates using dal, soya chunks, bhatmas, paneer, curd, and rice.
              </p>
            </div>
          </button>
        </div>
      </section>
    </div>
  );
};
