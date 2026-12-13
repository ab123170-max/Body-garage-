import type {
  TrainingExperience,
  TransformationProgramId,
  TransformationStageNumber,
  WorkoutCategory,
} from '../shared/types.ts';

export interface TransformationStageSpec {
  stageNumber: TransformationStageNumber;
  title: string;
  monthWindow: string;
  focusSummary: string;
  objectives: string[];
  progressionPolicy: string;
}

export const TRANSFORMATION_STAGES: TransformationStageSpec[] = [
  {
    stageNumber: 1,
    title: 'STAGE 1: INITIAL ASSESSMENT',
    monthWindow: 'Week 1',
    focusSummary: 'Record baseline weight, waist/hip/chest measurements, equipment, allergies, and movement readiness.',
    objectives: [
      'Complete anthropometric baseline & safe calorie calculation',
      'Identify starting body classification & posture focus',
      'Select realistic weekly training availability',
    ],
    progressionPolicy: 'Establish clear starting numbers without pressure or unrealistic deadlines.',
  },
  {
    stageNumber: 2,
    title: 'STAGE 2: MOVEMENT ADAPTATION',
    monthWindow: 'Weeks 2–4',
    focusSummary: 'Learn clean movement patterns, joint stability, breathing, and controlled eccentric tempo.',
    objectives: [
      'Master squat, hinge, horizontal push/pull, and vertical pull mechanics',
      'Condition tendons and joints at moderate RPE (6.5–7.5)',
    ],
    progressionPolicy: 'Improve range of motion and technique before adding resistance.',
  },
  {
    stageNumber: 3,
    title: 'STAGE 3: FITNESS FOUNDATION',
    monthWindow: 'Weeks 5–10',
    focusSummary: 'Build cardiovascular capacity, daily step consistency, and reliable multi-set work capacity.',
    objectives: [
      'Sustain 4–6 weekly training sessions without excessive soreness',
      'Hit 8,000+ daily steps and 7–8h sleep recovery baseline',
    ],
    progressionPolicy: 'Progress repetitions across target ranges cleanly before small weight jumps.',
  },
  {
    stageNumber: 4,
    title: 'STAGE 4: FAT REDUCTION',
    monthWindow: 'Adaptive Block',
    focusSummary: 'Controlled moderate calorie deficit paired with high protein and resistance training to reduce body fat.',
    objectives: [
      'Preserve lean strength while trimming waist circumference',
      'Maintain high protein intake and steady walking expenditure',
    ],
    progressionPolicy: 'Never apply crash cuts; adjust volume down if sleep or readiness drops.',
  },
  {
    stageNumber: 5,
    title: 'STAGE 5: STRENGTH DEVELOPMENT',
    monthWindow: 'Adaptive Block',
    focusSummary: 'Increase compound lift efficiency and mechanical tension across bench, rows, squats, and overhead press.',
    objectives: [
      'Apply Double Progression & Progressive Weight Loading safely',
      'Track top sets, RPE, and estimated 1RM personal records',
    ],
    progressionPolicy: 'Add +1.25 to +2.5 kg only when upper rep range is reached with clean form.',
  },
  {
    stageNumber: 6,
    title: 'STAGE 6: MUSCLE DEVELOPMENT',
    monthWindow: 'Adaptive Block',
    focusSummary: 'Targeted hypertrophy volume across chest, back, shoulders, arms, legs, and abs.',
    objectives: [
      'Expand weekly working sets per muscle cleanly within recovery capacity',
      'Address lagging muscles using 11-muscle progression analytics',
    ],
    progressionPolicy: 'Use micro-loads, set progression, and exercise swaps on detected plateaus.',
  },
  {
    stageNumber: 7,
    title: 'STAGE 7: PHYSIQUE SPECIALIZATION',
    monthWindow: 'Adaptive Block',
    focusSummary: 'Sculpt athletic proportions: lateral delts, wide lats, upper chest, defined arms, and lean midsection.',
    objectives: [
      'Prioritize V-taper shoulder-to-waist ratio or calisthenics skills',
      'Balance upper-chest and rear-delt volume for posture aesthetics',
    ],
    progressionPolicy: 'Focus specialization volume on priority muscle groups while holding maintenance elsewhere.',
  },
  {
    stageNumber: 8,
    title: 'STAGE 8: MAINTENANCE',
    monthWindow: 'Long-Term Habit',
    focusSummary: 'Sustain strength, healthy body composition, enjoyable Nepali nutrition, and lifelong activity.',
    objectives: [
      'Maintain developed physique at comfortable maintenance calories',
      'Cycle deloads naturally around travel, work, and recovery',
    ],
    progressionPolicy: 'Allow flexible goal switching anytime without losing historical progress.',
  },
];

export interface TransformationProgramSpec {
  id: TransformationProgramId;
  number: number;
  title: string;
  tagline: string;
  minExperience: TrainingExperience;
  nutritionMode: string;
  highlights: string[];
  priorityMuscles: string[];
  preferredCategory: WorkoutCategory;
}

export const TRANSFORMATION_PROGRAMS: TransformationProgramSpec[] = [
  {
    id: 'weight_loss',
    number: 1,
    title: 'PROGRAM 1: WEIGHT LOSS',
    tagline: 'Reduce excess body fat safely while building sustainable cardio & strength habits.',
    minExperience: 'Beginner',
    nutritionMode: 'Fat-loss nutrition (-350 to -500 kcal sustainable deficit)',
    highlights: [
      'Reduce excessive body fat steadily',
      'Develop sustainable 4–5 day exercise habits',
      'Improve cardiovascular fitness & step expenditure',
      'Preserve lean muscle tissue',
    ],
    priorityMuscles: ['Full Body', 'Legs', 'Back', 'Cardio'],
    preferredCategory: 'Weight loss',
  },
  {
    id: 'fat_loss_muscle',
    number: 2,
    title: 'PROGRAM 2: FAT LOSS + MUSCLE PRESERVATION',
    tagline: 'Resistance training paired with moderate cardio and protein-focused meals.',
    minExperience: 'Beginner',
    nutritionMode: 'High-protein fat-loss nutrition (~2.0–2.1g protein/kg)',
    highlights: [
      'Structured resistance training 4–5x/week',
      'Moderate Zone 2 cardio & daily walking',
      'Protein-focused Nepal meal planning',
      'Progressive strength retention',
    ],
    priorityMuscles: ['Chest', 'Back', 'Shoulders', 'Legs'],
    preferredCategory: 'Fat burning',
  },
  {
    id: 'body_recomposition',
    number: 3,
    title: 'PROGRAM 3: BODY RECOMPOSITION',
    tagline: 'Simultaneously reduce midsection fat and build lean athletic muscle.',
    minExperience: 'Beginner',
    nutritionMode: 'Body-recomposition nutrition (near-maintenance / mild deficit)',
    highlights: [
      'Trim waist measurements slowly',
      'Add strength & lean tissue progressively',
      'Improve overall body composition',
      'Balance resistance volume with protein targets',
    ],
    priorityMuscles: ['Chest', 'Back', 'Shoulders', 'Quadriceps', 'Abs'],
    preferredCategory: 'Muscle building',
  },
  {
    id: 'lean_athletic',
    number: 4,
    title: 'PROGRAM 4: LEAN ATHLETIC BODY',
    tagline: 'Balanced strength, crisp muscle definition, and cardiovascular stamina.',
    minExperience: 'Beginner',
    nutritionMode: 'Athletic nutrition (balanced carbs for performance + lean protein)',
    highlights: [
      'Develop athletic conditioning',
      'Improve muscle definition & tone',
      'Build balanced push/pull/leg strength',
      'Boost cardiovascular endurance',
    ],
    priorityMuscles: ['Shoulders', 'Back', 'Legs', 'Abs', 'Cardio'],
    preferredCategory: 'Muscle building',
  },
  {
    id: 'aesthetic_physique',
    number: 5,
    title: 'PROGRAM 5: AESTHETIC PHYSIQUE',
    tagline: 'Classic V-taper proportions prioritizing shoulders, upper chest, lats, arms & core.',
    minExperience: 'Intermediate',
    nutritionMode: 'Aesthetic lean-gain or cut (high protein, clean whole foods)',
    highlights: [
      'Broad shoulders (lateral & rear delts)',
      'Upper chest & wide/thick back (V-taper)',
      'Defined biceps, triceps & forearms',
      'Muscular legs & proportional waist/core',
    ],
    priorityMuscles: ['Shoulders', 'Upper Chest', 'Back', 'Biceps', 'Triceps', 'Abs'],
    preferredCategory: 'Hypertrophy',
  },
  {
    id: 'muscular_bodybuilding',
    number: 6,
    title: 'PROGRAM 6: MUSCULAR BODYBUILDING',
    tagline: 'High-volume hypertrophy specialization, mechanical tension, and structured recovery.',
    minExperience: 'Intermediate',
    nutritionMode: 'Muscle-building surplus (+200 to +300 kcal lean surplus)',
    highlights: [
      'Targeted hypertrophy training',
      '11-muscle specialization tracking',
      'Double progression & progressive loading',
      'Deload & recovery readiness guardrails',
    ],
    priorityMuscles: ['Chest', 'Back', 'Shoulders', 'Quadriceps', 'Hamstrings', 'Arms'],
    preferredCategory: 'Hypertrophy',
  },
  {
    id: 'functional_athlete',
    number: 7,
    title: 'PROGRAM 7: FUNCTIONAL ATHLETE',
    tagline: 'Multi-planar functional strength, mobility, balance, coordination & conditioning.',
    minExperience: 'Beginner',
    nutritionMode: 'Performance athletic nutrition',
    highlights: [
      'Functional full-body strength',
      'Thoracic, hip & ankle mobility',
      'Unilateral balance & core stability',
      'Aerobic & anaerobic conditioning',
    ],
    priorityMuscles: ['Full Body', 'Core', 'Glutes', 'Shoulders', 'Cardio'],
    preferredCategory: 'HIIT',
  },
  {
    id: 'calisthenics_athlete',
    number: 8,
    title: 'PROGRAM 8: CALISTHENICS ATHLETE',
    tagline: 'Relative bodyweight mastery across push-ups, pull-ups, dips, core & skill work.',
    minExperience: 'Beginner',
    nutritionMode: 'Lean bodyweight performance nutrition',
    highlights: [
      'Relative bodyweight strength',
      'Push-up & dip progressions',
      'Pull-up & inverted row mastery',
      'Hanging leg raise & advanced core control',
    ],
    priorityMuscles: ['Back', 'Chest', 'Shoulders', 'Triceps', 'Abs'],
    preferredCategory: 'Calisthenics',
  },
];

export interface AestheticDaySpec {
  dayIndex: number; // 1 = Monday .. 7 = Sunday
  dayName: string;
  splitTitle: string;
  category: WorkoutCategory;
  isRestDay?: boolean;
  focusMuscles: string[];
  exerciseIds: string[];
  cardioNote?: string;
}

export const AESTHETIC_WEEKLY_PROGRAM: AestheticDaySpec[] = [
  {
    dayIndex: 1,
    dayName: 'Monday',
    splitTitle: 'CHEST + TRICEPS',
    category: 'Hypertrophy',
    focusMuscles: ['Middle Chest', 'Upper Chest', 'Triceps'],
    exerciseIds: [
      'ex_bench_press',
      'ex_incline_dumbbell_press',
      'ex_chest_fly',
      'ex_push_up',
      'ex_triceps_pushdown',
      'ex_overhead_triceps_ext',
    ],
  },
  {
    dayIndex: 2,
    dayName: 'Tuesday',
    splitTitle: 'BACK + BICEPS',
    category: 'Hypertrophy',
    focusMuscles: ['Back Width', 'Back Thickness', 'Biceps'],
    exerciseIds: [
      'ex_lat_pulldown',
      'ex_pull_up',
      'ex_seated_cable_row',
      'ex_dumbbell_row',
      'ex_dumbbell_curl',
      'ex_hammer_curl',
    ],
  },
  {
    dayIndex: 3,
    dayName: 'Wednesday',
    splitTitle: 'LEGS + ABS',
    category: 'Strength training',
    focusMuscles: ['Quadriceps', 'Hamstrings', 'Calves', 'Abs'],
    exerciseIds: [
      'ex_barbell_squat',
      'ex_leg_press',
      'ex_romanian_deadlift',
      'ex_leg_curl',
      'ex_leg_extension',
      'ex_calf_raises',
      'ex_plank_hold',
      'ex_reverse_crunches',
    ],
  },
  {
    dayIndex: 4,
    dayName: 'Thursday',
    splitTitle: 'SHOULDERS + TRAPS',
    category: 'Hypertrophy',
    focusMuscles: ['Front Delts', 'Lateral Delts', 'Rear Delts', 'Traps'],
    exerciseIds: [
      'ex_overhead_press',
      'ex_lateral_raises',
      'ex_rear_delt_fly',
      'ex_face_pulls',
      'ex_dumbbell_shrugs',
    ],
  },
  {
    dayIndex: 5,
    dayName: 'Friday',
    splitTitle: 'CHEST + BACK',
    category: 'Muscle building',
    focusMuscles: ['Upper Chest', 'Lat Width', 'Upper Back'],
    exerciseIds: [
      'ex_incline_bench_press',
      'ex_cable_fly',
      'ex_pull_up',
      'ex_lat_pulldown',
      'ex_chest_supported_row',
      'ex_straight_arm_pulldown',
    ],
  },
  {
    dayIndex: 6,
    dayName: 'Saturday',
    splitTitle: 'ARMS + ABS + CARDIO',
    category: 'Muscle building',
    focusMuscles: ['Biceps', 'Triceps', 'Forearms', 'Abs', 'Cardio'],
    exerciseIds: [
      'ex_barbell_curl',
      'ex_hammer_curl',
      'ex_triceps_pushdown',
      'ex_close_grip_pushup',
      'ex_wrist_curls',
      'ex_hanging_leg_raises',
      'ex_bicycle_crunches',
      'ex_high_knees',
    ],
    cardioNote: '20–30 minutes brisk walk or Zone 2 incline treadmill / cycling after arms & core.',
  },
  {
    dayIndex: 7,
    dayName: 'Sunday',
    splitTitle: 'ACTIVE RECOVERY',
    category: 'Mobility',
    isRestDay: true,
    focusMuscles: ['Spine Mobility', 'Hamstrings', 'Steps & Hydration'],
    exerciseIds: [
      'ex_cat_cow',
      'ex_thoracic_rotation',
      'ex_downward_dog',
      'ex_hamstring_stretch',
    ],
    cardioNote: 'Light outdoor walking (8,000+ steps), hydration, stretching, and 7.5–8.5h sleep.',
  },
];

export function scaleExerciseForExperience(
  baseSets: number,
  repMin: number,
  repMax: number,
  restSec: number,
  experience: TrainingExperience,
  fatigueFlag?: boolean
): { sets: number; repsLabel: string; restSeconds: number } {
  let sets = baseSets;
  let rMin = repMin;
  let rMax = repMax;
  let rest = restSec;

  if (experience === 'Beginner') {
    sets = Math.max(2, baseSets - 1);
    rMin = Math.min(15, repMin + 2);
    rMax = Math.min(20, repMax + 2);
    rest = Math.min(180, restSec + 15);
  } else if (experience === 'Advanced') {
    sets = Math.min(5, baseSets + 1);
  }

  if (fatigueFlag) {
    sets = Math.max(2, sets - 1);
    rest = Math.min(180, rest + 20);
  }

  const repsLabel = rMin === rMax ? `${rMin}` : `${rMin}-${rMax}`;
  return { sets, repsLabel, restSeconds: rest };
}
