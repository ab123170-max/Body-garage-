import React, { useState, useEffect, useRef } from 'react';
import {
  Activity,
  Flame,
  Gauge,
  Heart,
  Mountain,
  Play,
  RotateCcw,
  Sparkles,
  Timer,
  Zap,
  CheckCircle,
  Pause,
} from 'lucide-react';
import type { useFitPlannerStore } from '../hooks/useFitPlannerStore.ts';
import { playWorkoutCompleteSound } from '../shared/audio.ts';

type Store = ReturnType<typeof useFitPlannerStore>;

interface TreadmillSimulatorProps {
  store: Store;
}

interface TreadmillPreset {
  id: string;
  name: string;
  nameNe: string;
  description: string;
  descriptionNe: string;
  speed: number; // km/h
  incline: number; // %
  durationMinutes: number;
  category: 'Fat Loss' | 'Endurance' | 'Glute & Leg' | 'Recovery' | 'HIIT';
}

const TREADMILL_PRESETS: TreadmillPreset[] = [
  {
    id: 'preset_12_3_3',
    name: '12-3-3 Incline Workout',
    nameNe: '१२-३-३ इन्क्लाइन कसरत',
    description: 'Viral low-impact fat burn & posterior chain glute builder (12% Incline, 4.8 km/h).',
    descriptionNe: 'भाइरल कम-प्रभाव बोसो जलाउने र ग्लुट मस्कुलर कसरत (१२% इन्क्लाइन, ४.८ किमी/घण्टा)।',
    speed: 4.8,
    incline: 12,
    durationMinutes: 30,
    category: 'Glute & Leg',
  },
  {
    id: 'preset_fat_burn',
    name: 'Fat Burn Zone Walk',
    nameNe: 'फ्याट बर्न जोन वाक',
    description: 'Optimal fat oxidation zone keeping heart rate at 60-70% max (3% Incline, 5.2 km/h).',
    descriptionNe: 'हृदयगति ६०-७०% राखी बोसो अक्सिडेशन गर्ने उत्तम गति (३% इन्क्लाइन, ५.२ किमी/घण्टा)।',
    speed: 5.2,
    incline: 3,
    durationMinutes: 45,
    category: 'Fat Loss',
  },
  {
    id: 'preset_hill_climb',
    name: 'Hill Climb Endurance',
    nameNe: 'हिल क्लाइम्ब सहनशीलता',
    description: 'Progressive incline climb for quadriceps, calves, and stamina (10% Incline, 4.2 km/h).',
    descriptionNe: 'क्वाड, काल्फ र सहनशीलताको लागि क्रमिक उचाइ चढ्ने (१०% इन्क्लाइन, ४.२ किमी/घण्टा)।',
    speed: 4.2,
    incline: 10,
    durationMinutes: 35,
    category: 'Endurance',
  },
  {
    id: 'preset_recovery',
    name: 'Joint-Friendly Active Recovery',
    nameNe: 'जोइन्ट-फ्रेन्डली रिकभरी वाक',
    description: 'Gentle blood flow promotion for sore muscles after heavy lifting (1% Incline, 3.5 km/h).',
    descriptionNe: 'भारी व्यायामपछिको दुखाइ कम गर्न र रक्तसञ्चार बढाउन (१% इन्क्लाइन, ३.५ किमी/घण्टा)।',
    speed: 3.5,
    incline: 1,
    durationMinutes: 20,
    category: 'Recovery',
  },
  {
    id: 'preset_hiit',
    name: 'Treadmill Walk-Jog HIIT',
    nameNe: 'ट्रेडमिल वाक-जोत HIIT',
    description: 'Fast jog (7.0 km/h) with incline for high EPOC afterburn.',
    descriptionNe: 'उच्च क्यालोरी बर्नको लागि ७.० किमी/घण्टा गति र २% इन्क्लाइन।',
    speed: 7.0,
    incline: 2,
    durationMinutes: 25,
    category: 'HIIT',
  },
  {
    id: 'preset_post_meal',
    name: 'Post-Meal Digestion Walk',
    nameNe: 'खाना पछाडिको पाचन वाक',
    description: 'Steady blood sugar stabilizing walk after large meals (2% Incline, 4.0 km/h).',
    descriptionNe: 'भारी खाना पछि रगतमा चिनीको मात्रा नियन्त्रण गर्ने वाक (२% इन्क्लाइन, ४.० किमी/घण्टा)।',
    speed: 4.0,
    incline: 2,
    durationMinutes: 20,
    category: 'Fat Loss',
  },
];

export const TreadmillSimulator: React.FC<TreadmillSimulatorProps> = ({ store }) => {
  const { state, addWorkoutLog } = store;
  const isNe = state.profile.assessment.language === 'ne';

  // State
  const [weightKg, setWeightKg] = useState<number>(state.profile.currentWeightKg || 85);
  const [speed, setSpeed] = useState<number>(4.8); // km/h
  const [incline, setIncline] = useState<number>(12); // %
  const [durationMin, setDurationMin] = useState<number>(30); // minutes
  const [selectedPreset, setSelectedPreset] = useState<string | null>('preset_12_3_3');

  // Live Workout Session State
  const [liveRunning, setLiveRunning] = useState<boolean>(false);
  const [livePaused, setLivePaused] = useState<boolean>(false);
  const [liveElapsedSec, setLiveElapsedSec] = useState<number>(0);
  const liveTimerRef = useRef<number | null>(null);

  useEffect(() => {
    if (!liveRunning || livePaused) {
      if (liveTimerRef.current) window.clearInterval(liveTimerRef.current);
      return;
    }
    liveTimerRef.current = window.setInterval(() => {
      setLiveElapsedSec((s) => s + 1);
    }, 1000);
    return () => {
      if (liveTimerRef.current) window.clearInterval(liveTimerRef.current);
    };
  }, [liveRunning, livePaused]);

  // Calculations
  const speedMetersPerMin = (speed * 1000) / 60;
  const inclineFraction = incline / 100;
  const isRunning = speed > 8.0;
  const restingVO2 = 3.5;
  const speedFactor = isRunning ? 0.2 : 0.1;
  const inclineFactor = isRunning ? 0.9 : 1.8;

  const estimatedVO2 = Math.max(
    restingVO2,
    speedFactor * speedMetersPerMin + inclineFactor * speedMetersPerMin * inclineFraction + restingVO2
  );

  const kcalPerMin = (estimatedVO2 * weightKg) / 200;
  const totalCalories = Math.round(kcalPerMin * durationMin);
  const distanceKm = Number(((speed * durationMin) / 60).toFixed(2));
  const distanceMiles = Number((distanceKm * 0.621371).toFixed(2));
  const mets = Number((estimatedVO2 / 3.5).toFixed(1));

  const age = state.profile.age || 30;
  const maxHr = 220 - age;
  const estimatedBpm = Math.min(
    maxHr,
    Math.round(95 + (speed - 3) * 6 + (incline * 2.2) + (weightKg > 90 ? 4 : 0))
  );

  const hrZone =
    estimatedBpm < maxHr * 0.6
      ? isNe ? 'सजिलो रिकभरी जोन' : 'Light Recovery Zone (<60% max HR)'
      : estimatedBpm <= maxHr * 0.7
      ? isNe ? 'उत्तम फ्याट बर्न जोन (Fat Burn)' : 'Optimal Fat Burn Zone (60-70% max HR)'
      : estimatedBpm <= maxHr * 0.85
      ? isNe ? 'कार्डियो सहनशीलता जोन' : 'Cardio Endurance Zone (70-85% max HR)'
      : isNe ? 'पिक पर्फर्मेन्स / HIIT जोन' : 'Peak Performance / HIIT Zone (>85% max HR)';

  const glutePct = Math.min(85, Math.max(20, Math.round(30 + incline * 3.5 + (speed < 5 ? 10 : 0))));
  const hamstringPct = Math.min(75, Math.max(25, Math.round(25 + incline * 2.5)));
  const quadPct = Math.min(80, Math.max(30, Math.round(60 - incline * 1.5 + (speed > 7 ? 20 : 0))));
  const calfPct = Math.min(85, Math.max(30, Math.round(40 + incline * 2.0)));

  const handleSelectPreset = (preset: TreadmillPreset) => {
    setSelectedPreset(preset.id);
    setSpeed(preset.speed);
    setIncline(preset.incline);
    setDurationMin(preset.durationMinutes);
  };

  const startLiveSession = () => {
    setLiveRunning(true);
    setLivePaused(false);
    setLiveElapsedSec(0);
  };

  const finishLiveSession = () => {
    const elapsedMin = Math.max(1, Math.round(liveElapsedSec / 60));
    const completedKcal = Math.round(kcalPerMin * elapsedMin);
    const completedDist = Number(((speed * elapsedMin) / 60).toFixed(2));

    addWorkoutLog({
      id: `treadmill_${Date.now()}`,
      name: isNe ? `ट्रेडमिल वाक (${incline}% इन्क्लाइन, ${speed} किमी/घण्टा)` : `Treadmill Walk (${incline}% Incline, ${speed} km/h)`,
      category: 'Cardio',
      startedAt: new Date(Date.now() - liveElapsedSec * 1000).toISOString(),
      completedAt: new Date().toISOString(),
      durationSeconds: liveElapsedSec,
      estimatedCaloriesBurned: completedKcal,
      totalVolumeKg: 0,
      exercises: [],
      sourceDevice: 'web',
      updatedAt: new Date().toISOString(),
    });

    setLiveRunning(false);
    setLivePaused(false);
    setLiveElapsedSec(0);
    playWorkoutCompleteSound();
    alert(
      isNe
        ? `ट्रेडमिल कसरत सफलतापूर्वक सुरक्षित भयो! दूरी: ${completedDist} किमी, क्यालोरी: ${completedKcal} kcal`
        : `Treadmill session saved successfully! Distance: ${completedDist} km, Calories burned: ~${completedKcal} kcal`
    );
  };

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="bg-gradient-to-r from-emerald-600 via-teal-600 to-cyan-700 rounded-2xl p-6 sm:p-8 text-white shadow-xl relative overflow-hidden">
        <div className="absolute right-0 bottom-0 opacity-15 translate-x-4 translate-y-4">
          <Mountain className="w-64 h-64" />
        </div>
        <div className="relative z-10 max-w-3xl">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/25 backdrop-blur-md text-xs font-semibold mb-3">
            <Sparkles className="w-3.5 h-3.5" />
            <span>{isNe ? 'मेशिन वाक र ट्रेडमिल इन्जिन' : 'Machine Walking & Treadmill Engine'}</span>
          </div>
          <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight font-display mb-2">
            {isNe ? 'ट्रेडमिल इन्क्लाइन र गति क्याल्कुलेटर' : 'Treadmill Incline & Speed Simulator'}
          </h2>
          <p className="text-white/90 text-sm sm:text-base leading-relaxed">
            {isNe
              ? 'विभिन्न इन्क्लाइन (ढल्काइ) र गतिमा क्यालोरी खर्च, मुटुको गति, र मांसपेशी सक्रियता गणना गर्नुहोस्। लोकप्रिय ट्रेडमिल प्रेसेटहरू प्रयोग गरी आफ्नो शारीरिक लक्ष्य हासिल गर्नुहोस्।'
              : 'Simulate precise caloric burn, heart rate zones, and muscle activation across different treadmill inclines and speeds. Choose expert presets for fat loss, glute growth, and endurance.'}
          </p>
        </div>
      </div>

      {/* Live Session Active Banner (if running) */}
      {liveRunning && (
        <div className="bg-emerald-950 border-2 border-emerald-500 rounded-2xl p-6 text-white shadow-2xl animate-pulse">
          <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
            <div className="flex items-center gap-4">
              <div className="w-14 h-14 rounded-2xl bg-emerald-600 flex items-center justify-center shrink-0">
                <Activity className="w-8 h-8 text-white animate-spin" />
              </div>
              <div>
                <div className="text-xs font-semibold uppercase tracking-wider text-emerald-400">
                  {isNe ? 'लाइभ ट्रेडमिल कसरत चालु छ' : 'Live Treadmill Workout in Progress'}
                </div>
                <div className="text-3xl font-extrabold font-mono mt-0.5">
                  {Math.floor(liveElapsedSec / 60)}:{(liveElapsedSec % 60).toString().padStart(2, '0')}
                </div>
                <div className="text-xs text-emerald-300 mt-1">
                  Speed: {speed} km/h · Incline: {incline}% · Est. Kcal: {Math.round(kcalPerMin * (liveElapsedSec / 60))}
                </div>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => setLivePaused(!livePaused)}
                className="px-4 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-white font-semibold text-sm transition-colors flex items-center gap-2"
              >
                {livePaused ? <Play className="w-4 h-4" /> : <Pause className="w-4 h-4" />}
                {livePaused ? (isNe ? 'सुचारु गर्नुहोस्' : 'Resume') : (isNe ? 'रोक्नुहोस्' : 'Pause')}
              </button>
              <button
                type="button"
                onClick={finishLiveSession}
                className="px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-sm transition-colors flex items-center gap-2 shadow-lg"
              >
                <CheckCircle className="w-4 h-4" />
                {isNe ? 'कसरत समाप्त र सेभ गर्नुहोस्' : 'Finish & Save Workout'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Presets Section */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl p-5 sm:p-6 shadow-sm border border-slate-200 dark:border-slate-800">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-lg font-bold text-slate-900 dark:text-slate-100 flex items-center gap-2">
            <Flame className="w-5 h-5 text-emerald-600" />
            {isNe ? 'विभिन्न आवश्यकताका लागि ट्रेडमिल प्रेसेटहरू' : 'Expert Treadmill Presets for Different Needs'}
          </h3>
          <span className="text-xs font-semibold text-slate-500 bg-slate-100 dark:bg-slate-800 px-3 py-1 rounded-full">
            {TREADMILL_PRESETS.length} {isNe ? 'प्रेसेटहरू' : 'Presets'}
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {TREADMILL_PRESETS.map((preset) => {
            const isSelected = selectedPreset === preset.id;
            return (
              <button
                key={preset.id}
                type="button"
                onClick={() => handleSelectPreset(preset)}
                className={`text-left p-4 rounded-xl border-2 transition-all flex flex-col justify-between ${
                  isSelected
                    ? 'border-emerald-600 bg-emerald-50/50 dark:bg-emerald-950/30 shadow-md ring-2 ring-emerald-500/20'
                    : 'border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700 bg-white dark:bg-slate-900'
                }`}
              >
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-xs font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-emerald-100 dark:bg-emerald-900/50 text-emerald-700 dark:text-emerald-300">
                      {preset.category}
                    </span>
                    {isSelected && <CheckCircle className="w-4 h-4 text-emerald-600" />}
                  </div>
                  <h4 className="font-bold text-slate-900 dark:text-slate-100 text-base mb-1">
                    {isNe ? preset.nameNe : preset.name}
                  </h4>
                  <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed mb-4">
                    {isNe ? preset.descriptionNe : preset.description}
                  </p>
                </div>
                <div className="flex items-center justify-between pt-3 border-t border-slate-100 dark:border-slate-800 text-xs font-semibold text-slate-700 dark:text-slate-300">
                  <div className="flex items-center gap-1">
                    <Gauge className="w-3.5 h-3.5 text-emerald-600" />
                    <span>{preset.speed} km/h</span>
                  </div>
                  <div className="flex items-center gap-1">
                    <Mountain className="w-3.5 h-3.5 text-teal-600" />
                    <span>{preset.incline}% Incline</span>
                  </div>
                  <div className="flex items-center gap-1">
                    <Timer className="w-3.5 h-3.5 text-cyan-600" />
                    <span>{preset.durationMinutes} min</span>
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Simulator Controls & Results Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left: Interactive Controls */}
        <div className="lg:col-span-5 bg-white dark:bg-slate-900 rounded-2xl p-6 shadow-sm border border-slate-200 dark:border-slate-800 space-y-5">
          <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
            <h3 className="font-bold text-slate-900 dark:text-slate-100 flex items-center gap-2">
              <Gauge className="w-5 h-5 text-emerald-600" />
              {isNe ? 'कस्टम प्यारामिटर कन्ट्रोल' : 'Custom Machine Parameters'}
            </h3>
            <button
              type="button"
              onClick={() => {
                setSpeed(4.8);
                setIncline(12);
                setDurationMin(30);
                setSelectedPreset(null);
              }}
              className="text-xs text-emerald-600 hover:underline flex items-center gap-1 font-semibold"
            >
              <RotateCcw className="w-3 h-3" />
              {isNe ? 'रिसेट गर्नुहोस्' : 'Reset'}
            </button>
          </div>

          {/* Weight Input */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
              {isNe ? 'तपाईंको शरीरको वजन (kg)' : 'Your Body Weight (kg)'}
            </label>
            <input
              type="number"
              min={40}
              max={200}
              value={weightKg}
              onChange={(e) => {
                setWeightKg(Number(e.target.value) || 75);
                setSelectedPreset(null);
              }}
              className="w-full px-4 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-slate-100 text-sm font-semibold focus:outline-none focus:ring-2 focus:ring-emerald-500"
            />
          </div>

          {/* Speed Slider */}
          <div>
            <div className="flex justify-between items-center mb-1.5">
              <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                {isNe ? 'गति (Speed):' : 'Treadmill Speed:'}
              </label>
              <span className="text-sm font-bold text-emerald-600 font-mono">
                {speed.toFixed(1)} km/h ({Number((speed * 0.621371).toFixed(1))} mph)
              </span>
            </div>
            <input
              type="range"
              min={1.0}
              max={16.0}
              step={0.1}
              value={speed}
              onChange={(e) => {
                setSpeed(parseFloat(e.target.value));
                setSelectedPreset(null);
              }}
              className="w-full accent-emerald-600 cursor-pointer"
            />
            <div className="flex justify-between text-[11px] text-slate-600 dark:text-slate-400 mt-1 font-medium">
              <span>{isNe ? 'ढिलो वाक (2.0)' : 'Slow Walk (2.0)'}</span>
              <span>{isNe ? 'पावर वाक (5.5)' : 'Power Walk (5.5)'}</span>
              <span>{isNe ? 'दौड (12.0+)' : 'Run (12.0+)'}</span>
            </div>
          </div>

          {/* Incline Slider */}
          <div>
            <div className="flex justify-between items-center mb-1.5">
              <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                {isNe ? 'इन्क्लाइन / ढल्काइ (Incline):' : 'Treadmill Incline:'}
              </label>
              <span className="text-sm font-bold text-teal-600 font-mono">{incline}%</span>
            </div>
            <input
              type="range"
              min={0}
              max={25}
              step={1}
              value={incline}
              onChange={(e) => {
                setIncline(parseInt(e.target.value, 10));
                setSelectedPreset(null);
              }}
              className="w-full accent-teal-600 cursor-pointer"
            />
            <div className="flex justify-between text-[11px] text-slate-600 dark:text-slate-400 mt-1 font-medium">
              <span>0% (Flat)</span>
              <span>12% (12-3-3)</span>
              <span>25% (Max Hill)</span>
            </div>
          </div>

          {/* Duration Slider */}
          <div>
            <div className="flex justify-between items-center mb-1.5">
              <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                {isNe ? 'कसरत अवधि (Duration):' : 'Session Duration:'}
              </label>
              <span className="text-sm font-bold text-cyan-600 font-mono">{durationMin} min</span>
            </div>
            <input
              type="range"
              min={5}
              max={120}
              step={5}
              value={durationMin}
              onChange={(e) => {
                setDurationMin(parseInt(e.target.value, 10));
                setSelectedPreset(null);
              }}
              className="w-full accent-cyan-600 cursor-pointer"
            />
          </div>

          {/* Start Live Session Button */}
          <button
            type="button"
            onClick={startLiveSession}
            disabled={liveRunning}
            className="w-full py-3.5 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white font-bold text-sm transition-colors shadow-lg flex items-center justify-center gap-2"
          >
            <Play className="w-4 h-4 fill-current" />
            {isNe ? 'यो सेटिङबाट लाइभ कसरत सुरु गर्नुहोस्' : 'Start Live Treadmill Workout'}
          </button>
        </div>

        {/* Right: Results & Analytics Breakdown */}
        <div className="lg:col-span-7 space-y-6">
          {/* Main Stats Cards */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            <div className="bg-white dark:bg-slate-900 p-4 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm flex flex-col justify-between">
              <div className="flex items-center justify-between text-slate-500 mb-2">
                <span className="text-xs font-semibold">{isNe ? 'अनुमानित क्यालोरी' : 'Est. Calories'}</span>
                <Flame className="w-4 h-4 text-amber-500" />
              </div>
              <div>
                <div className="text-2xl font-extrabold text-slate-900 dark:text-slate-100 font-mono">
                  ~{totalCalories}
                </div>
                <div className="text-[11px] text-slate-600 dark:text-slate-400 mt-0.5">kcal burned</div>
              </div>
            </div>

            <div className="bg-white dark:bg-slate-900 p-4 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm flex flex-col justify-between">
              <div className="flex items-center justify-between text-slate-500 mb-2">
                <span className="text-xs font-semibold">{isNe ? 'दूरी (Distance)' : 'Distance'}</span>
                <Activity className="w-4 h-4 text-emerald-600" />
              </div>
              <div>
                <div className="text-2xl font-extrabold text-slate-900 dark:text-slate-100 font-mono">
                  {distanceKm}
                </div>
                <div className="text-[11px] text-slate-600 dark:text-slate-400 mt-0.5">km ({distanceMiles} mi)</div>
              </div>
            </div>

            <div className="bg-white dark:bg-slate-900 p-4 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm flex flex-col justify-between">
              <div className="flex items-center justify-between text-slate-500 mb-2">
                <span className="text-xs font-semibold">{isNe ? 'मुटुको गति' : 'Est. Heart Rate'}</span>
                <Heart className="w-4 h-4 text-rose-500" />
              </div>
              <div>
                <div className="text-2xl font-extrabold text-slate-900 dark:text-slate-100 font-mono">
                  ~{estimatedBpm}
                </div>
                <div className="text-[11px] text-slate-600 dark:text-slate-400 mt-0.5">bpm</div>
              </div>
            </div>

            <div className="bg-white dark:bg-slate-900 p-4 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm flex flex-col justify-between">
              <div className="flex items-center justify-between text-slate-500 mb-2">
                <span className="text-xs font-semibold">{isNe ? 'मेटाबोलिक लोड' : 'METs Intensity'}</span>
                <Zap className="w-4 h-4 text-teal-600" />
              </div>
              <div>
                <div className="text-2xl font-extrabold text-slate-900 dark:text-slate-100 font-mono">{mets}</div>
                <div className="text-[11px] text-slate-600 dark:text-slate-400 mt-0.5">MET units</div>
              </div>
            </div>
          </div>

          {/* Heart Rate Zone & Physiological Impact */}
          <div className="bg-white dark:bg-slate-900 rounded-2xl p-5 sm:p-6 shadow-sm border border-slate-200 dark:border-slate-800 space-y-4">
            <h4 className="font-bold text-slate-900 dark:text-slate-100 text-sm flex items-center gap-2">
              <Heart className="w-4 h-4 text-rose-500" />
              {isNe ? 'हृदयगति र बोसो अक्सिडेशन जोन विश्लेषण' : 'Heart Rate Zone & Fat Oxidation Analysis'}
            </h4>
            <div className="p-3.5 rounded-xl bg-rose-50 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-900/50">
              <div className="text-xs font-bold text-rose-800 dark:text-rose-300 uppercase tracking-wider mb-1">
                {hrZone}
              </div>
              <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                {isNe
                  ? `तपाईंको ${weightKg} kg तौल र ${speed} किमी/घण्टा गति (${incline}% ढल्काइ) को आधारमा यो कसरतले तपाईंको कार्डियोभास्कुलर सहनशीलता र फ्याट बर्न प्रक्रियालाई तीव्र पार्छ।`
                  : `Based on your ${weightKg} kg body weight at ${speed} km/h with ${incline}% incline, this pace optimizes caloric expenditure and cardiovascular endurance.`}
              </p>
            </div>

            {/* Muscle Group Activation Breakdown */}
            <div className="space-y-3 pt-2">
              <h5 className="font-bold text-slate-900 dark:text-slate-100 text-xs uppercase tracking-wider">
                {isNe ? 'मांसपेशी सक्रियता (Muscle Recruitment)' : 'Muscle Recruitment Breakdown'}
              </h5>

              <div className="space-y-2">
                <div>
                  <div className="flex justify-between text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    <span>{isNe ? 'ग्लुट्स् (Glutes - हिप र पछाडिको भाग)' : 'Glutes (Hip & Posterior Chain)'}</span>
                    <span className="font-mono text-emerald-600">{glutePct}%</span>
                  </div>
                  <div className="w-full bg-slate-100 dark:bg-slate-800 h-2.5 rounded-full overflow-hidden">
                    <div className="bg-emerald-600 h-full rounded-full transition-all duration-300" style={{ width: `${glutePct}%` }} />
                  </div>
                </div>

                <div>
                  <div className="flex justify-between text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    <span>{isNe ? 'ह्यामस्ट्रिंग्स (Hamstrings - तिघ्राको पछाडि)' : 'Hamstrings'}</span>
                    <span className="font-mono text-teal-600">{hamstringPct}%</span>
                  </div>
                  <div className="w-full bg-slate-100 dark:bg-slate-800 h-2.5 rounded-full overflow-hidden">
                    <div className="bg-teal-600 h-full rounded-full transition-all duration-300" style={{ width: `${hamstringPct}%` }} />
                  </div>
                </div>

                <div>
                  <div className="flex justify-between text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    <span>{isNe ? 'क्वाड्रिसेप्स (Quadriceps - तिघ्राको अगाडि)' : 'Quadriceps'}</span>
                    <span className="font-mono text-cyan-600">{quadPct}%</span>
                  </div>
                  <div className="w-full bg-slate-100 dark:bg-slate-800 h-2.5 rounded-full overflow-hidden">
                    <div className="bg-cyan-600 h-full rounded-full transition-all duration-300" style={{ width: `${quadPct}%` }} />
                  </div>
                </div>

                <div>
                  <div className="flex justify-between text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    <span>{isNe ? 'काल्फ्स (Calves - पिँड्ला)' : 'Calves'}</span>
                    <span className="font-mono text-indigo-600">{calfPct}%</span>
                  </div>
                  <div className="w-full bg-slate-100 dark:bg-slate-800 h-2.5 rounded-full overflow-hidden">
                    <div className="bg-indigo-600 h-full rounded-full transition-all duration-300" style={{ width: `${calfPct}%` }} />
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
