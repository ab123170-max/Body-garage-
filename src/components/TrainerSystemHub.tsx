import React, { useState, useEffect } from 'react';
import {
  Activity,
  Award,
  Calendar,
  CheckCircle,
  ChevronRight,
  Clock,
  Dumbbell,
  Flame,
  Heart,
  Pause,
  Play,
  RefreshCw,
  ShieldAlert,
  Sparkles,
  Target,
  Trophy,
  User,
  X,
} from 'lucide-react';
import type { useFitPlannerStore } from '../hooks/useFitPlannerStore.ts';
import type { AnimationKey } from '../shared/types.ts';
import { localSqlDb } from '../db/localSqlDb.ts';
import { StickmanAnimator } from './StickmanAnimator.tsx';
import { playWorkoutCompleteSound } from '../shared/audio.ts';

type Store = ReturnType<typeof useFitPlannerStore>;

interface TrainerSystemHubProps {
  store: Store;
}

interface ExerciseTrainerDef {
  id: string;
  name: string;
  nameNe: string;
  category: 'Strength' | 'Calisthenics' | 'Cardio';
  subCategory: string;
  targetMuscles: string[];
  animationKey: AnimationKey;
  levels: {
    level: 'Beginner' | 'Intermediate' | 'Advanced';
    sets: number;
    reps: string;
    durationSeconds: number;
    restSeconds: number;
  }[];
  instructions: string[];
  instructionsNe: string[];
  safetyTips: string[];
  alternatives: string[];
  estimatedKcalPerMin: number;
}

const TRAINER_CATALOG: ExerciseTrainerDef[] = [
  // Strength Training
  {
    id: 'tr_chest',
    name: 'Chest Trainer (Incline & Flat Press)',
    nameNe: 'चेस्ट ट्रेनर (छाती विकास)',
    category: 'Strength',
    subCategory: 'Chest',
    targetMuscles: ['Pectorals', 'Anterior Deltoids', 'Triceps'],
    animationKey: 'barbell_bench_press',
    levels: [
      { level: 'Beginner', sets: 3, reps: '10-12', durationSeconds: 300, restSeconds: 90 },
      { level: 'Intermediate', sets: 4, reps: '8-10', durationSeconds: 400, restSeconds: 90 },
      { level: 'Advanced', sets: 5, reps: '6-8', durationSeconds: 500, restSeconds: 120 },
    ],
    instructions: [
      'Lie flat or on an incline bench with feet firmly planted.',
      'Grip barbell or dumbbells slightly wider than shoulder-width.',
      'Lower control to mid-chest level with elbows at 45 degrees.',
      'Press explosively upward while contracting chest muscles.',
    ],
    instructionsNe: [
      'बेन्चमा सुत्नुहोस् र खुट्टा जमिनमा टेकाउनुहोस्।',
      'ब्याबेल वा डम्बेल काँधभन्दा केही चौडा समात्नुहोस्।',
      'छातीसम्म तौल बिस्तारै तल ल्याउनुहोस्।',
      'छातीको बलमा माथि धकेल्नुहोस्।',
    ],
    safetyTips: ['Never bounce weight off your chest.', 'Maintain scapular retraction throughout.'],
    alternatives: ['Push-Ups', 'Resistance Band Press', 'Floor Press'],
    estimatedKcalPerMin: 8.5,
  },
  {
    id: 'tr_back',
    name: 'Back Trainer (Lat Pulldown & Rows)',
    nameNe: 'ब्याक ट्रेनर (पिठ्युँ विकास)',
    category: 'Strength',
    subCategory: 'Back',
    targetMuscles: ['Latissimus Dorsi', 'Rhomboids', 'Biceps'],
    animationKey: 'barbell_deadlift',
    levels: [
      { level: 'Beginner', sets: 3, reps: '10-12', durationSeconds: 300, restSeconds: 90 },
      { level: 'Intermediate', sets: 4, reps: '8-10', durationSeconds: 400, restSeconds: 90 },
      { level: 'Advanced', sets: 5, reps: '6-8', durationSeconds: 500, restSeconds: 120 },
    ],
    instructions: [
      'Sit at pulldown station or grip barbell for bent-over rows.',
      'Engage lats and pull elbows down and back toward your hips.',
      'Squeeze shoulder blades together at peak contraction.',
      'Return with controlled eccentric resistance.',
    ],
    instructionsNe: [
      'पुलडाउन वा रोइङ मेसनमा बस्नुहोस्।',
      'कुहिरालाई पछाडि र कम्मरतर्फ तान्नुहोस्।',
      'पिठ्युँका मांसपेशीहरूलाई संकुचित गर्नुहोस्।',
      'बिस्तारै सुरुको स्थितिमा फर्कनुहोस्।',
    ],
    safetyTips: ['Keep spine neutral; avoid rounding lower back.'],
    alternatives: ['Band Rows', 'Inverted Rows', 'Superman holds'],
    estimatedKcalPerMin: 9.0,
  },
  {
    id: 'tr_shoulder',
    name: 'Shoulder Trainer (Overhead & Lateral)',
    nameNe: 'शोल्डर ट्रेनर (काँध विकास)',
    category: 'Strength',
    subCategory: 'Shoulders',
    targetMuscles: ['Anterior Deltoids', 'Lateral Deltoids', 'Trapezius'],
    animationKey: 'overhead_press',
    levels: [
      { level: 'Beginner', sets: 3, reps: '12', durationSeconds: 280, restSeconds: 75 },
      { level: 'Intermediate', sets: 4, reps: '10', durationSeconds: 360, restSeconds: 90 },
      { level: 'Advanced', sets: 4, reps: '8', durationSeconds: 420, restSeconds: 90 },
    ],
    instructions: [
      'Stand or sit upright with dumbbells at shoulder height.',
      'Press overhead until arms are fully extended without locking elbows.',
      'Perform lateral raises with slight elbow bend for side deltoid width.',
    ],
    instructionsNe: [
      'डम्बेलहरू काँधको उचाइमा समात्नुहोस्।',
      'माथि तर्फ सीधा धकेल्नुहोस्।',
      'साइड डेलटको लागि छेउमा उठाउनुहोस्।',
    ],
    safetyTips: ['Do not arch lower back during overhead press.'],
    alternatives: ['Pike Push-Ups', 'Resistance Band Press'],
    estimatedKcalPerMin: 7.5,
  },
  {
    id: 'tr_biceps',
    name: 'Biceps Trainer (Curls & Hammer Curls)',
    nameNe: 'बाइसेप्स ट्रेनर',
    category: 'Strength',
    subCategory: 'Biceps',
    targetMuscles: ['Biceps Brachii', 'Brachialis'],
    animationKey: 'dumbbell_curl',
    levels: [
      { level: 'Beginner', sets: 3, reps: '12', durationSeconds: 250, restSeconds: 60 },
      { level: 'Intermediate', sets: 4, reps: '10', durationSeconds: 320, restSeconds: 75 },
      { level: 'Advanced', sets: 4, reps: '8', durationSeconds: 380, restSeconds: 90 },
    ],
    instructions: [
      'Hold dumbbells with palms facing forward.',
      'Keep elbows pinned to your sides while curling weight upward.',
      'Squeeze biceps at the top and lower slowly.',
    ],
    instructionsNe: [
      'हत्केला अगाडि फर्काएर डम्बेल समात्नुहोस्।',
      'कुहिरा स्थिर राखी माथि उठाउनुहोस्।',
      'बाइसेप्स कसेर बिस्तारै तल ल्याउनुहोस्।',
    ],
    safetyTips: ['Avoid swinging your body momentum.'],
    alternatives: ['Resistance Band Curls', 'Chin-Ups'],
    estimatedKcalPerMin: 6.0,
  },
  {
    id: 'tr_triceps',
    name: 'Triceps Trainer (Pushdowns & Dips)',
    nameNe: 'ट्राइसेप्स ट्रेनर',
    category: 'Strength',
    subCategory: 'Triceps',
    targetMuscles: ['Triceps Brachii'],
    animationKey: 'triceps_pushdown',
    levels: [
      { level: 'Beginner', sets: 3, reps: '12', durationSeconds: 250, restSeconds: 60 },
      { level: 'Intermediate', sets: 4, reps: '10', durationSeconds: 320, restSeconds: 75 },
      { level: 'Advanced', sets: 4, reps: '8', durationSeconds: 380, restSeconds: 90 },
    ],
    instructions: [
      'Attach rope or bar to cable station or use parallel bars.',
      'Extend arms downward by contracting triceps fully.',
      'Return slowly to 90-degree elbow bend.',
    ],
    instructionsNe: [
      'केबल मेसिन वा प्याराभेल बार प्रयोग गर्नुहोस्।',
      'हाथहरू तल तर्फ सीधा गर्नुहोस्।',
      'बिस्तारै सुरुको स्थितिमा फर्कनुहोस्।',
    ],
    safetyTips: ['Keep elbows locked in place.'],
    alternatives: ['Bench Dips', 'Diamond Push-Ups'],
    estimatedKcalPerMin: 6.5,
  },
  {
    id: 'tr_forearm',
    name: 'Forearm Trainer (Wrist Curls)',
    nameNe: 'फोरआर्म ट्रेनर',
    category: 'Strength',
    subCategory: 'Forearms',
    targetMuscles: ['Wrist Flexors', 'Brachioradialis'],
    animationKey: 'wrist_curl',
    levels: [
      { level: 'Beginner', sets: 3, reps: '15', durationSeconds: 200, restSeconds: 60 },
      { level: 'Intermediate', sets: 3, reps: '12', durationSeconds: 240, restSeconds: 60 },
      { level: 'Advanced', sets: 4, reps: '12', durationSeconds: 300, restSeconds: 60 },
    ],
    instructions: [
      'Rest forearms on your thighs or bench with wrists hanging off.',
      'Curl weight upward using wrists only, then lower smoothly.',
    ],
    instructionsNe: [
      'हातलाई तिघ्रा वा बेन्चमा अड्याउनुहोस्।',
      'नाडीको बलमा तौल माथि र तल गर्नुहोस्।',
    ],
    safetyTips: ['Use manageable weights to prevent wrist strain.'],
    alternatives: ['Farmer Walks', 'Plate Pinches'],
    estimatedKcalPerMin: 5.0,
  },
  {
    id: 'tr_abs',
    name: 'Abs & Core Trainer (Crunches & Leg Raises)',
    nameNe: 'एब्स र कोर ट्रेनर',
    category: 'Strength',
    subCategory: 'Abs',
    targetMuscles: ['Rectus Abdominis', 'Obliques', 'Transverse Abdominis'],
    animationKey: 'hanging_leg_raise',
    levels: [
      { level: 'Beginner', sets: 3, reps: '15', durationSeconds: 240, restSeconds: 60 },
      { level: 'Intermediate', sets: 4, reps: '20', durationSeconds: 320, restSeconds: 60 },
      { level: 'Advanced', sets: 4, reps: '25', durationSeconds: 400, restSeconds: 60 },
    ],
    instructions: [
      'Lie on back with knees bent or hang from pull-up bar.',
      'Contract abdominal muscles to curl shoulders or lift legs.',
      'Exhale on contraction and inhale on descent.',
    ],
    instructionsNe: [
      'पिठ्युँको बलमा सुत्नुहोस् वा पुल-अप बारमा झुन्डिर्नुहोस्।',
      'एब्स संकुचित गरी काँध वा खुट्टा माथि उठाउनुहोस्।',
    ],
    safetyTips: ['Do not pull on your neck during crunches.'],
    alternatives: ['Plank', 'Dead Bug', 'Russian Twists'],
    estimatedKcalPerMin: 7.0,
  },
  {
    id: 'tr_leg',
    name: 'Leg Trainer (Squats & Lunges)',
    nameNe: 'खुट्टा ट्रेनर (क्वाड र ग्लुट)',
    category: 'Strength',
    subCategory: 'Legs',
    targetMuscles: ['Quadriceps', 'Hamstrings', 'Glutes', 'Calves'],
    animationKey: 'barbell_squat',
    levels: [
      { level: 'Beginner', sets: 3, reps: '12', durationSeconds: 350, restSeconds: 90 },
      { level: 'Intermediate', sets: 4, reps: '10', durationSeconds: 450, restSeconds: 120 },
      { level: 'Advanced', sets: 5, reps: '8', durationSeconds: 600, restSeconds: 120 },
    ],
    instructions: [
      'Stand with feet shoulder-width apart.',
      'Lower hips back and down until thighs are parallel to ground.',
      'Drive through heels to return to standing position.',
    ],
    instructionsNe: [
      'खुट्टा काँध बराबर चौडा पार्नुहोस्।',
      'कम्मर पछाडि सारेर तल बस्नुहोस्।',
      'कुर्कुच्चाको बलमा उठ्नुहोस्।',
    ],
    safetyTips: ['Keep knees tracking over your toes.'],
    alternatives: ['Leg Press', 'Goblet Squats', 'Bulgarian Split Squats'],
    estimatedKcalPerMin: 10.0,
  },
  // Bodyweight & Calisthenics
  {
    id: 'tr_pushup',
    name: 'Push-Up Trainer',
    nameNe: 'पुश-अप ट्रेनर',
    category: 'Calisthenics',
    subCategory: 'Chest & Core',
    targetMuscles: ['Pectorals', 'Triceps', 'Core'],
    animationKey: 'push_up',
    levels: [
      { level: 'Beginner', sets: 3, reps: '8-10', durationSeconds: 200, restSeconds: 60 },
      { level: 'Intermediate', sets: 4, reps: '15', durationSeconds: 300, restSeconds: 60 },
      { level: 'Advanced', sets: 4, reps: '25+', durationSeconds: 400, restSeconds: 60 },
    ],
    instructions: [
      'Set hands shoulder-width apart in plank position.',
      'Lower chest to floor while keeping body in a straight line.',
      'Press back up forcefully.',
    ],
    instructionsNe: [
      'प्लान्क स्थितिमा हात राख्नुहोस्।',
      'शरीर सीधा राखी छाती भुइँतर्फ लैजानुहोस्।',
      'शक्तिशाली ढङ्गले माथि धकेल्नुहोस्।',
    ],
    safetyTips: ['Keep core braced; do not let hips sag.'],
    alternatives: ['Knee Push-Ups', 'Wall Push-Ups'],
    estimatedKcalPerMin: 8.0,
  },
  {
    id: 'tr_pullup',
    name: 'Pull-Up Trainer',
    nameNe: 'पुल-अप ट्रेनर',
    category: 'Calisthenics',
    subCategory: 'Back & Biceps',
    targetMuscles: ['Latissimus Dorsi', 'Biceps'],
    animationKey: 'pull_up',
    levels: [
      { level: 'Beginner', sets: 3, reps: '3-5', durationSeconds: 200, restSeconds: 90 },
      { level: 'Intermediate', sets: 4, reps: '8', durationSeconds: 300, restSeconds: 90 },
      { level: 'Advanced', sets: 4, reps: '12+', durationSeconds: 400, restSeconds: 120 },
    ],
    instructions: [
      'Grip pull-up bar with overhand grip wider than shoulders.',
      'Pull chest up to bar by driving elbows down.',
    ],
    instructionsNe: [
      'पुल-अप बार समात्नुहोस्।',
      'कुहिरा तल तान्दै छाती बारसम्म पुर्याउनुहोस्।',
    ],
    safetyTips: ['Use resistance bands if beginner.'],
    alternatives: ['Band-Assisted Pull-Ups', 'Inverted Rows'],
    estimatedKcalPerMin: 9.5,
  },
  {
    id: 'tr_plank',
    name: 'Core Plank Trainer',
    nameNe: 'कोर प्लान्क ट्रेनर',
    category: 'Calisthenics',
    subCategory: 'Core',
    targetMuscles: ['Transverse Abdominis', 'Core', 'Shoulders'],
    animationKey: 'plank_hold',
    levels: [
      { level: 'Beginner', sets: 3, reps: '30 sec', durationSeconds: 180, restSeconds: 45 },
      { level: 'Intermediate', sets: 3, reps: '60 sec', durationSeconds: 240, restSeconds: 60 },
      { level: 'Advanced', sets: 4, reps: '90 sec', durationSeconds: 360, restSeconds: 60 },
    ],
    instructions: [
      'Support body on forearms and toes.',
      'Keep body in a rigid straight line from head to heels.',
    ],
    instructionsNe: [
      'कुहिरा र खुट्टाका औंलाहरूमा शरीर अड्याउनुहोस्।',
      'शरीरलाई सीधा र कडा राख्नुहोस्।',
    ],
    safetyTips: ['Breathe steadily; do not hold breath.'],
    alternatives: ['Knee Plank', 'Bird-Dog'],
    estimatedKcalPerMin: 6.0,
  },
  // Cardio & Fitness
  {
    id: 'tr_walking',
    name: 'Treadmill Walking & Incline Trainer',
    nameNe: 'ट्रेडमिल वाक ट्रेनर',
    category: 'Cardio',
    subCategory: 'Walking',
    targetMuscles: ['Glutes', 'Calves', 'Cardiovascular System'],
    animationKey: 'high_knees_cardio',
    levels: [
      { level: 'Beginner', sets: 1, reps: '20 min', durationSeconds: 1200, restSeconds: 0 },
      { level: 'Intermediate', sets: 1, reps: '35 min', durationSeconds: 2100, restSeconds: 0 },
      { level: 'Advanced', sets: 1, reps: '50 min', durationSeconds: 3000, restSeconds: 0 },
    ],
    instructions: [
      'Set treadmill speed to 4.5 - 5.5 km/h with 5% - 12% incline.',
      'Maintain upright posture and steady breathing.',
    ],
    instructionsNe: [
      'तपाईंको गति र ढल्काइ मिलाएर वाक सुरु गर्नुहोस्।',
      'सिधा मुद्रा र नियमित श्वासप्रश्वास कायम राख्नुहोस्।',
    ],
    safetyTips: ['Hold handrails only when necessary.'],
    alternatives: ['Outdoor Hill Walking'],
    estimatedKcalPerMin: 7.5,
  },
  {
    id: 'tr_running',
    name: 'Endurance Running Trainer',
    nameNe: 'दौड (Running) ट्रेनर',
    category: 'Cardio',
    subCategory: 'Running',
    targetMuscles: ['Legs', 'Heart & Lungs'],
    animationKey: 'high_knees_cardio',
    levels: [
      { level: 'Beginner', sets: 1, reps: '15 min', durationSeconds: 900, restSeconds: 0 },
      { level: 'Intermediate', sets: 1, reps: '30 min', durationSeconds: 1800, restSeconds: 0 },
      { level: 'Advanced', sets: 1, reps: '45 min', durationSeconds: 2700, restSeconds: 0 },
    ],
    instructions: [
      'Jog at a steady conversational pace.',
      'Land on midfoot and pump arms naturally.',
    ],
    instructionsNe: [
      'स्थिर गतिमा जोइन्ट-फ्रेन्डली जोट गर्नुहोस्।',
      'खुट्टाको बीचको भागमा ल्याण्ड गर्नुहोस्।',
    ],
    safetyTips: ['Wear proper cushioning running shoes.'],
    alternatives: ['Elliptical', 'Rowing Machine'],
    estimatedKcalPerMin: 11.0,
  },
];

export const TrainerSystemHub: React.FC<TrainerSystemHubProps> = ({ store }) => {
  const { state, addWorkoutLog } = store;
  const isNe = state.profile.assessment.language === 'ne';

  const [activeTrainer, setActiveTrainer] = useState<ExerciseTrainerDef | null>(null);
  const [selectedLevelIdx, setSelectedLevelIdx] = useState<number>(0);
  const [sessionRunning, setSessionRunning] = useState<boolean>(false);
  const [sessionPaused, setSessionPaused] = useState<boolean>(false);
  const [elapsedSec, setElapsedSec] = useState<number>(0);

  // Timer effect
  useEffect(() => {
    if (!sessionRunning || sessionPaused) return;
    const timer = window.setInterval(() => {
      setElapsedSec((s) => s + 1);
    }, 1000);
    return () => window.clearInterval(timer);
  }, [sessionRunning, sessionPaused]);

  const startTrainerSession = (trainer: ExerciseTrainerDef, levelIdx: number) => {
    setActiveTrainer(trainer);
    setSelectedLevelIdx(levelIdx);
    setSessionRunning(true);
    setSessionPaused(false);
    setElapsedSec(0);

    try {
      localSqlDb.insert('Trainer_Sessions', `ts_${Date.now()}`, {
        trainerId: trainer.id,
        trainerName: trainer.name,
        level: trainer.levels[levelIdx].level,
        startedAt: new Date().toISOString(),
      });
    } catch {
      // ignore
    }
  };

  const finishTrainerSession = () => {
    if (!activeTrainer) return;
    const lvl = activeTrainer.levels[selectedLevelIdx];
    const durationMin = Math.max(1, Math.round(elapsedSec / 60));
    const totalKcal = Math.round(activeTrainer.estimatedKcalPerMin * durationMin);

    addWorkoutLog({
      id: `trainer_wk_${Date.now()}`,
      name: `${activeTrainer.name} (${lvl.level})`,
      category: activeTrainer.category === 'Strength' ? 'Hypertrophy' : 'Cardio',
      startedAt: new Date(Date.now() - elapsedSec * 1000).toISOString(),
      completedAt: new Date().toISOString(),
      durationSeconds: elapsedSec,
      estimatedCaloriesBurned: totalKcal,
      totalVolumeKg: lvl.sets * 50,
      exercises: [],
      sourceDevice: 'web',
      updatedAt: new Date().toISOString(),
    });

    try {
      localSqlDb.insert('Trainer_Completion', `tc_${Date.now()}`, {
        trainerId: activeTrainer.id,
        level: lvl.level,
        completedAt: new Date().toISOString(),
        caloriesBurned: totalKcal,
      });
    } catch {
      // ignore
    }

    setSessionRunning(false);
    setSessionPaused(false);
    setActiveTrainer(null);
    playWorkoutCompleteSound();
    alert(
      isNe
        ? `ट्रेनिङ सफलतापूर्वक सम्पन्न भयो! क्यालोरी खर्च: ~${totalKcal} kcal`
        : `Trainer session completed and saved to history! ~${totalKcal} kcal burned.`
    );
  };

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="bg-gradient-to-r from-teal-700 via-emerald-600 to-cyan-700 rounded-2xl p-6 sm:p-8 text-white shadow-xl relative overflow-hidden">
        <div className="absolute right-0 bottom-0 opacity-15 translate-x-4 translate-y-4">
          <Dumbbell className="w-64 h-64" />
        </div>
        <div className="relative z-10 max-w-3xl">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/20 backdrop-blur-md text-xs font-semibold mb-3">
            <Sparkles className="w-3.5 h-3.5" />
            <span>{isNe ? 'व्यावसायिक ट्रेनर प्रणाली' : 'Professional Trainer System'}</span>
          </div>
          <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight font-display mb-2">
            {isNe ? 'व्यक्तिगत फिटनेस ट्रेनर हब' : 'Personal Training & Exercise Trainers'}
          </h2>
          <p className="text-white/90 text-sm sm:text-base leading-relaxed">
            {isNe
              ? 'स्ट्रेंथ, क्यालिस्थेनिक्स र कार्डियोका लागि व्यक्तिगत अन्तरक्रियात्मक ट्रेनरहरू। स्तर, सेट, रेप्स र स्थानीय SQL डाटाबेसमा सिधै रेकर्ड गर्नुहोस्।'
              : 'Interactive exercise trainers across Strength, Calisthenics, and Cardio. Featuring beginner to advanced levels, step-by-step instructions, Stickman animations, and local SQL database persistence.'}
          </p>
        </div>
      </div>

      {/* Active Trainer Modal / Session View */}
      {sessionRunning && activeTrainer && (
        <div className="bg-slate-900 border-2 border-emerald-500 rounded-2xl p-6 text-white shadow-2xl space-y-6">
          <div className="flex items-center justify-between border-b border-slate-800 pb-4">
            <div>
              <span className="text-xs font-semibold uppercase px-2.5 py-1 rounded-full bg-emerald-600 text-white">
                {activeTrainer.levels[selectedLevelIdx].level} Trainer Session
              </span>
              <h3 className="text-xl font-bold font-display mt-2">
                {isNe ? activeTrainer.nameNe : activeTrainer.name}
              </h3>
            </div>
            <button
              type="button"
              onClick={() => {
                setSessionRunning(false);
                setActiveTrainer(null);
              }}
              className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-center">
            {/* Stickman Animation */}
            <div className="bg-slate-950 p-4 rounded-2xl border border-slate-800 flex flex-col items-center justify-center">
              <div className="h-48 w-full flex items-center justify-center">
                <StickmanAnimator animationKey={activeTrainer.animationKey} exerciseName={activeTrainer.name} />
              </div>
              <div className="text-xs text-slate-400 mt-2 text-center font-mono">
                Target: {activeTrainer.targetMuscles.join(', ')}
              </div>
            </div>

            {/* Live Stats & Controls */}
            <div className="space-y-4">
              <div className="bg-slate-950 p-5 rounded-2xl border border-slate-800 text-center">
                <div className="text-xs text-emerald-400 uppercase font-semibold">
                  {isNe ? 'सञ्चालन समय' : 'Elapsed Session Time'}
                </div>
                <div className="text-4xl font-extrabold font-mono my-2 text-white">
                  {Math.floor(elapsedSec / 60)}:{(elapsedSec % 60).toString().padStart(2, '0')}
                </div>
                <div className="text-xs text-slate-400">
                  Target Sets: {activeTrainer.levels[selectedLevelIdx].sets} · Reps: {activeTrainer.levels[selectedLevelIdx].reps}
                </div>
              </div>

              <div className="flex gap-3">
                <button
                  type="button"
                  onClick={() => setSessionPaused(!sessionPaused)}
                  className="flex-1 py-3 px-4 rounded-xl bg-slate-800 hover:bg-slate-700 font-bold text-sm flex items-center justify-center gap-2 transition-colors"
                >
                  {sessionPaused ? <Play className="w-4 h-4" /> : <Pause className="w-4 h-4" />}
                  {sessionPaused ? (isNe ? 'सुचारु (Resume)' : 'Resume') : (isNe ? 'रोक्नुहोस् (Pause)' : 'Pause')}
                </button>
                <button
                  type="button"
                  onClick={finishTrainerSession}
                  className="flex-1 py-3 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-sm flex items-center justify-center gap-2 shadow-lg transition-colors"
                >
                  <CheckCircle className="w-4 h-4" />
                  {isNe ? 'समाप्त र सेभ गर्नुहोस्' : 'Finish & Save Session'}
                </button>
              </div>
            </div>
          </div>

          {/* Instructions */}
          <div className="bg-slate-950 p-4 rounded-xl border border-slate-800 space-y-2">
            <h4 className="font-bold text-xs uppercase tracking-wider text-emerald-400">
              {isNe ? 'चरण-दर-चरण निर्देशन' : 'Step-by-Step Instructions'}
            </h4>
            <ol className="list-decimal list-inside text-xs text-slate-300 space-y-1">
              {(isNe ? activeTrainer.instructionsNe : activeTrainer.instructions).map((step, idx) => (
                <li key={idx}>{step}</li>
              ))}
            </ol>
          </div>
        </div>
      )}

      {/* Trainer Catalog Grid */}
      <div className="space-y-4">
        <h3 className="text-lg font-bold text-slate-900 dark:text-slate-100 flex items-center gap-2">
          <Dumbbell className="w-5 h-5 text-emerald-600" />
          {isNe ? 'उपलब्ध व्यायाम ट्रेनरहरू (Strength, Calisthenics & Cardio)' : 'Available Exercise Trainers'}
        </h3>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {TRAINER_CATALOG.map((trainer) => (
            <div
              key={trainer.id}
              className="bg-white dark:bg-slate-900 rounded-2xl p-5 border border-slate-200 dark:border-slate-800 shadow-sm flex flex-col justify-between"
            >
              <div>
                <div className="flex items-center justify-between mb-3">
                  <span className="text-xs font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-emerald-100 dark:bg-emerald-900/50 text-emerald-700 dark:text-emerald-300">
                    {trainer.category} · {trainer.subCategory}
                  </span>
                  <span className="text-xs font-mono text-slate-500">
                    ~{trainer.estimatedKcalPerMin} kcal/min
                  </span>
                </div>

                <h4 className="font-bold text-slate-900 dark:text-slate-100 text-base mb-1">
                  {isNe ? trainer.nameNe : trainer.name}
                </h4>
                <p className="text-xs text-slate-600 dark:text-slate-400 mb-4">
                  Muscles: {trainer.targetMuscles.join(', ')}
                </p>

                {/* Level Selectors */}
                <div className="space-y-2 mb-4">
                  {trainer.levels.map((lvl, lIdx) => (
                    <div
                      key={lIdx}
                      className="flex items-center justify-between p-2 rounded-xl bg-slate-50 dark:bg-slate-800/60 text-xs"
                    >
                      <div>
                        <span className="font-bold text-slate-800 dark:text-slate-200">{lvl.level}</span>
                        <span className="text-slate-500 ml-2">
                          {lvl.sets} sets × {lvl.reps}
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() => startTrainerSession(trainer, lIdx)}
                        className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-semibold flex items-center gap-1 transition-colors"
                      >
                        <Play className="w-3 h-3 fill-current" />
                        {isNe ? 'सुरु गर्नुहोस्' : 'Start'}
                      </button>
                    </div>
                  ))}
                </div>
              </div>

              <div className="pt-3 border-t border-slate-100 dark:border-slate-800 text-[11px] text-slate-500">
                Safety: {trainer.safetyTips[0]}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
