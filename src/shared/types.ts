export type WorkoutCategory =
  | 'Weight loss'
  | 'Fat burning'
  | 'Muscle building'
  | 'Strength training'
  | 'Hypertrophy'
  | 'Calisthenics'
  | 'Bodyweight training'
  | 'Cardio'
  | 'HIIT'
  | 'Mobility'
  | 'Flexibility'
  | 'Yoga'
  | 'Dumbbell training'
  | 'Machine training'
  | 'Home workouts'
  | 'Gym workouts'
  | 'Beginner training'
  | 'Advanced training';

export const ALL_WORKOUT_CATEGORIES: WorkoutCategory[] = [
  'Weight loss',
  'Fat burning',
  'Muscle building',
  'Strength training',
  'Hypertrophy',
  'Calisthenics',
  'Bodyweight training',
  'Cardio',
  'HIIT',
  'Mobility',
  'Flexibility',
  'Yoga',
  'Dumbbell training',
  'Machine training',
  'Home workouts',
  'Gym workouts',
  'Beginner training',
  'Advanced training',
];

export type AnatomicalSubGroup =
  | 'Chest'
  | 'Upper chest'
  | 'Middle chest'
  | 'Lower chest'
  | 'Back'
  | 'Back width'
  | 'Back thickness'
  | 'Shoulders'
  | 'Front deltoids'
  | 'Side deltoids'
  | 'Rear deltoids'
  | 'Traps'
  | 'Biceps'
  | 'Triceps'
  | 'Forearms'
  | 'Quadriceps'
  | 'Hamstrings'
  | 'Glutes'
  | 'Calves'
  | 'Abs'
  | 'Obliques'
  | 'Lower back'
  | 'Cardio';

export const ANATOMICAL_SUBGROUPS: AnatomicalSubGroup[] = [
  'Chest',
  'Upper chest',
  'Middle chest',
  'Lower chest',
  'Back',
  'Back width',
  'Back thickness',
  'Shoulders',
  'Front deltoids',
  'Side deltoids',
  'Rear deltoids',
  'Traps',
  'Biceps',
  'Triceps',
  'Forearms',
  'Quadriceps',
  'Hamstrings',
  'Glutes',
  'Calves',
  'Abs',
  'Obliques',
  'Lower back',
  'Cardio',
];

export type MuscleGroup =
  | 'Chest'
  | 'Back'
  | 'Shoulders'
  | 'Biceps'
  | 'Triceps'
  | 'Forearms'
  | 'Abs'
  | 'Quadriceps'
  | 'Hamstrings'
  | 'Glutes'
  | 'Calves'
  | 'Full Body';

export const TRACKED_MUSCLES: Exclude<MuscleGroup, 'Full Body'>[] = [
  'Chest',
  'Back',
  'Shoulders',
  'Biceps',
  'Triceps',
  'Forearms',
  'Abs',
  'Quadriceps',
  'Hamstrings',
  'Glutes',
  'Calves',
];

export type ProgressionMethod =
  | 'Double progression'
  | 'Progressive weight loading'
  | 'Repetition progression'
  | 'Set progression'
  | 'Training volume progression'
  | 'Exercise difficulty progression'
  | 'Deload and recovery management';

export type FormQuality = 'clean' | 'moderate' | 'breakdown';

export type AnimationKey =
  | 'barbell_squat'
  | 'barbell_bench_press'
  | 'barbell_deadlift'
  | 'overhead_press'
  | 'pull_up'
  | 'push_up'
  | 'dip_parallel'
  | 'dumbbell_row'
  | 'dumbbell_curl'
  | 'kettlebell_swing'
  | 'burpee'
  | 'jumping_jack'
  | 'mountain_climber'
  | 'plank_hold'
  | 'walking_lunge'
  | 'cable_lat_pulldown'
  | 'leg_press_machine'
  | 'cat_cow_mobility'
  | 'downward_dog_yoga'
  | 'thoracic_rotation'
  | 'hamstring_stretch'
  | 'high_knees_cardio'
  | 'incline_press'
  | 'chest_fly'
  | 'triceps_pushdown'
  | 'overhead_triceps_ext'
  | 'seated_cable_row'
  | 'lateral_raise'
  | 'face_pull'
  | 'dumbbell_shrug'
  | 'leg_curl'
  | 'leg_extension'
  | 'calf_raise'
  | 'reverse_crunch'
  | 'wrist_curl'
  | 'hanging_leg_raise'
  | 'bicycle_crunch';

export interface ExerciseDefinition {
  id: string;
  name: string;
  categories: WorkoutCategory[];
  anatomicalGroups: AnatomicalSubGroup[];
  primaryMuscles: MuscleGroup[];
  secondaryMuscles: MuscleGroup[];
  equipment: string;
  difficulty: 'Beginner' | 'Intermediate' | 'Advanced';
  defaultSets: number;
  defaultReps: string;
  repRangeMin: number;
  repRangeMax: number;
  weightIncrementKg: number;
  progressionUpgradeId?: string;
  restSeconds: number;
  durationSeconds: number;
  estimatedKcalPerSet: number;
  animationKey: AnimationKey;
  imageUrl?: string;
  startingPosition: string;
  instructions: string[];
  commonMistakes: string[];
  postureCues: string[];
  beginnerModification: string;
  advancedVariation: string;
  safetyInstructions: string;
  substitutionIds: string[];
}

export type SetType = 'normal' | 'warmup' | 'dropset' | 'superset';

export interface LoggedSet {
  id: string;
  setNumber: number;
  type: SetType;
  supersetGroup?: string;
  weightKg: number;
  reps: number;
  rpe?: number;
  formQuality?: FormQuality;
  completed: boolean;
  isPr?: boolean;
}

export interface LoggedExercise {
  exerciseId: string;
  exerciseName: string;
  primaryMuscles: MuscleGroup[];
  secondaryMuscles?: MuscleGroup[];
  sets: LoggedSet[];
  restSeconds: number;
  notes?: string;
}

export interface PersonalRecord {
  exerciseId: string;
  exerciseName: string;
  maxWeightKg: number;
  maxReps: number;
  best1RmKg: number;
  bestVolumeKg: number;
  achievedAt: string;
}

export interface ExerciseSessionHistoryPoint {
  workoutId: string;
  date: string;
  topWeightKg: number;
  previousWeightKg: number | null;
  setsCompleted: number;
  repsCompleted: number;
  avgRepsPerSet: number;
  volumeKg: number;
  est1RmKg: number;
  avgRpe: number | null;
  formQuality: FormQuality;
}

export interface ExerciseProgressionReport {
  exerciseId: string;
  exerciseName: string;
  difficulty: 'Beginner' | 'Intermediate' | 'Advanced';
  primaryMuscles: MuscleGroup[];
  currentWeightKg: number;
  previousWeightKg: number | null;
  setsCompleted: number;
  repsCompleted: number;
  currentVolumeKg: number;
  previousVolumeKg: number | null;
  personalRecord: PersonalRecord | null;
  recoveryReadinessPct: number;
  recoveryStatus: 'Ready' | 'Moderate Fatigue' | 'Needs Recovery';
  plateauDetected: boolean;
  plateauReason?: string;
  strengthDeltaKg: number;
  strengthDeltaPct: number;
  recommendedMethod: ProgressionMethod;
  recommendationHeadline: string;
  recommendationDetail: string;
  suggestedTargetWeightKg: number;
  suggestedTargetReps: number;
  suggestedTargetSets: number;
  alternativeExerciseIds: string[];
  difficultyUpgradeId?: string;
  history: ExerciseSessionHistoryPoint[];
}

export interface MuscleProgressionSummary {
  muscle: Exclude<MuscleGroup, 'Full Body'>;
  readinessPct: number;
  recoveryStatus: 'Ready' | 'Moderate Fatigue' | 'Needs Recovery';
  weeklyVolumeKg: number;
  prevWeeklyVolumeKg: number;
  weeklyVolumeDeltaPct: number;
  monthlyVolumeKg: number;
  weeklySets: number;
  monthlySets: number;
  strengthIndex1RmKg: number;
  strengthGainKg: number;
  strengthGainPct: number;
  weeklySeries: { label: string; volumeKg: number; sets: number; avg1RmKg: number }[];
  monthlySeries: { label: string; volumeKg: number; sets: number; avg1RmKg: number }[];
}

export interface WorkoutSessionLog {
  id: string;
  name: string;
  category: WorkoutCategory;
  startedAt: string;
  completedAt: string;
  durationSeconds: number;
  estimatedCaloriesBurned: number;
  totalVolumeKg: number;
  exercises: LoggedExercise[];
  notes?: string;
  sourceDevice: 'web' | 'android';
  updatedAt: string;
  deleted?: boolean;
}

export interface CustomRoutineExercise {
  exerciseId: string;
  sets: number;
  targetReps: string;
  restSeconds: number;
  supersetGroup?: string;
}

export interface CustomRoutine {
  id: string;
  name: string;
  category: WorkoutCategory;
  difficulty: 'Beginner' | 'Intermediate' | 'Advanced';
  estimatedMinutes: number;
  exercises: CustomRoutineExercise[];
  scheduledDays: number[];
  updatedAt: string;
  deleted?: boolean;
}

export type MealType =
  | 'breakfast'
  | 'mid_morning'
  | 'lunch'
  | 'pre_workout'
  | 'post_workout'
  | 'dinner';

export const MEAL_SLOTS: { id: MealType; label: string; windowHint: string }[] = [
  { id: 'breakfast', label: 'Breakfast', windowHint: '07:00 – 08:30' },
  { id: 'mid_morning', label: 'Mid-Morning', windowHint: '10:30 – 11:30' },
  { id: 'lunch', label: 'Lunch', windowHint: '13:00 – 14:30' },
  { id: 'pre_workout', label: 'Pre-Workout', windowHint: '16:30 – 17:30' },
  { id: 'post_workout', label: 'Post-Workout', windowHint: '19:00 – 20:00' },
  { id: 'dinner', label: 'Dinner', windowHint: '20:30 – 21:30' },
];

export type DietaryApproach = 'high_protein_veg' | 'vegan' | 'non_veg';

export interface NutritionEntry {
  id: string;
  date: string;
  mealType: MealType;
  foodName: string;
  brand?: string;
  barcode?: string;
  servingGrams: number;
  caloriesKcal: number;
  proteinG: number;
  carbsG: number;
  fatG: number;
  fiberG: number;
  isEstimated: boolean;
  source: 'database' | 'barcode' | 'custom';
  updatedAt: string;
  deleted?: boolean;
}

export interface FavoriteMeal {
  id: string;
  name: string;
  mealType: MealType;
  dietaryApproach: DietaryApproach;
  items: { foodId: string; grams: number }[];
  updatedAt: string;
}

export interface WaterLog {
  date: string;
  amountMl: number;
  updatedAt: string;
}

export interface WeightEntry {
  id: string;
  date: string;
  weightKg: number;
  bodyFatPct?: number;
  source: 'scale_sensor' | 'manual';
  note?: string;
  updatedAt: string;
  deleted?: boolean;
}

export interface BodyMeasurementEntry {
  id: string;
  date: string;
  weightKg: number;
  waistCm: number;
  hipCm?: number;
  chestCm: number;
  shoulderCm: number;
  armCm: number;
  thighCm: number;
  estimatedBodyFatPct?: number;
  bodyFatMethod: 'navy_estimate' | 'measured_caliper_dexa' | 'none';
  note?: string;
  updatedAt: string;
  deleted?: boolean;
}

export type TransformationStageNumber = 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8;

export interface ProgressPhotoEntry {
  id: string;
  date: string;
  angle: 'front' | 'side' | 'back';
  stageNumber: TransformationStageNumber;
  dataUrl: string;
  note?: string;
  updatedAt: string;
  deleted?: boolean;
}

export interface RoutePoint {
  lat: number;
  lng: number;
  timestamp: string;
  speedMps?: number;
}

export interface WalkingSession {
  id: string;
  date: string;
  startedAt: string;
  endedAt: string;
  durationSeconds: number;
  steps: number;
  distanceMeters: number;
  estimatedKcal: number;
  gpsEnabled: boolean;
  routePoints: RoutePoint[];
  stepSource: 'sensor' | 'health_connect' | 'manual';
  updatedAt: string;
  deleted?: boolean;
}

export interface RecoveryLog {
  date: string;
  sleepHours: number;
  sleepSource: 'health_connect' | 'manual';
  sorenessLevel: 1 | 2 | 3 | 4 | 5;
  readinessScore: number;
  restDay: boolean;
  stretchingCompleted: boolean;
  mobilityMinutes: number;
  fatigueFlag?: boolean;
  jointPainArea?: string;
  notes?: string;
  updatedAt: string;
}

export interface HealthConnectPermissions {
  steps: boolean;
  exerciseSessions: boolean;
  distance: boolean;
  activeCalories: boolean;
  heartRate: boolean;
  sleep: boolean;
  weight: boolean;
  height: boolean;
  activityIntensity: boolean;
  lastGrantedAt?: string;
}

export interface NotificationPrefs {
  workoutReminders: boolean;
  workoutTime: string;
  waterReminders: boolean;
  waterIntervalHours: number;
  mealReminders: boolean;
  walkingGoalAlerts: boolean;
  restDayReminders: boolean;
  weightCheckInReminders: boolean;
  streakProtection: boolean;
  quietHoursStart: string;
  quietHoursEnd: string;
  updatedAt: string;
}

export type FitnessGoal =
  | 'Weight loss'
  | 'Muscle gain'
  | 'Strength & PRs'
  | 'Body recomposition'
  | 'Endurance & mobility'
  | 'Aesthetic Transformation';

export type TrainingExperience = 'Beginner' | 'Intermediate' | 'Advanced';

export type TransformationProgramId =
  | 'weight_loss'
  | 'fat_loss_muscle'
  | 'body_recomposition'
  | 'lean_athletic'
  | 'aesthetic_physique'
  | 'muscular_bodybuilding'
  | 'functional_athlete'
  | 'calisthenics_athlete';

export type DesiredPhysique =
  | 'Slim & Toned'
  | 'Lean Athletic'
  | 'V-Taper Aesthetic'
  | 'Muscular Bodybuilding'
  | 'Functional Conditioning'
  | 'Calisthenics Strength';

export type LanguageCode = 'en' | 'ne';

export type SomatotypeTrait =
  | 'Ectomorph characteristics'
  | 'Mesomorph characteristics'
  | 'Endomorph characteristics';

export type BodyCompositionCategory =
  | 'Underweight'
  | 'Healthy weight'
  | 'Overweight'
  | 'Obesity Class I'
  | 'Obesity Class II'
  | 'Obesity Class III';

export type PhysiqueDescription =
  | 'Skinny'
  | 'Skinny fat'
  | 'Slim'
  | 'Average'
  | 'Overweight'
  | 'Lean'
  | 'Athletic'
  | 'Muscular';

export type BodyShapeCategory =
  | 'Rectangle'
  | 'Triangle'
  | 'Inverted triangle'
  | 'Oval'
  | 'Trapezoid';

export interface BodyClassificationResult {
  somatotypeTrait: SomatotypeTrait;
  somatotypeNote: string;
  bodyCompositionCategory: BodyCompositionCategory;
  physiqueDescription: PhysiqueDescription;
  bodyShape: BodyShapeCategory;
  classificationDisclaimer: string;
}

export interface BodyAssessment {
  trainingExperience: TrainingExperience;
  availableEquipment: string[];
  foodPreferences: string;
  dietaryApproach: DietaryApproach;
  dietaryRestrictions: string;
  foodAllergies: string;
  workoutDaysPerWeek: number;
  injuriesOrLimitations: string;
  waistCm: number;
  hipCm: number;
  desiredPhysique: DesiredPhysique;
  selectedProgramId: TransformationProgramId;
  language: LanguageCode;
  onboardingCompleted: boolean;
  currentTransformationStage: TransformationStageNumber;
  programStartDate: string;
  estimatedTimelineWeeks: number;
  updatedAt: string;
}

export interface BodyAssessmentReport {
  bmi: number;
  bmiClassification: BodyCompositionCategory;
  healthyWeightRangeKg: [number, number];
  waistToHeightRatio: number;
  waistToHipRatio: number;
  bodyFatPct: number | null;
  bodyFatIsMeasured: boolean;
  bmrKcal: number;
  tdeeKcal: number;
  recommendedCaloriesKcal: number;
  proteinTargetG: number;
  carbsTargetG: number;
  fatTargetG: number;
  waterTargetMl: number;
  safetyFloorApplied: boolean;
  classification: BodyClassificationResult;
  recommendedProgramId: TransformationProgramId;
  recommendationRationale: string;
  firstMilestone: string;
  longTermTarget: string;
  estimatedTimelineWeeks: number;
  adaptiveStageOrder: TransformationStageNumber[];
}

export interface UserProfile {
  id: string;
  email: string;
  name: string;
  age: number;
  sex: 'male' | 'female' | 'other';
  heightCm: number;
  startingWeightKg: number;
  currentWeightKg: number;
  targetWeightKg: number;
  bodyFatPct?: number;
  bodyFatSource: 'measured' | 'none';
  activityLevel: 'sedentary' | 'light' | 'moderate' | 'active' | 'athlete';
  goal: FitnessGoal;
  weeklyWeightDeltaKg: number;
  dailyCalorieTarget: number;
  dailyProteinTargetG: number;
  dailyCarbsTargetG: number;
  dailyFatTargetG: number;
  dailyFiberTargetG: number;
  dailyStepGoal: number;
  dailyWaterMlGoal: number;
  dailySleepHoursGoal: number;
  unitSystem: 'metric' | 'imperial';
  theme: 'light' | 'dark';
  assessment: BodyAssessment;
  updatedAt: string;
}

export interface AiCoachPlanDay {
  dayName: string;
  focus: string;
  category: WorkoutCategory;
  durationMinutes: number;
  intensity: 'Low' | 'Moderate' | 'High' | 'Rest';
  rationale: string;
  exercises: {
    name: string;
    sets: number;
    reps: string;
    progressionNote: string;
  }[];
}

export interface AiCoachPlan {
  generatedAt: string;
  goalSummary: string;
  weeklySchedule: AiCoachPlanDay[];
  progressiveOverloadRule: string;
  missedWorkoutStrategy: string;
  recoveryRecommendation: string;
}

export interface FitPlannerState {
  profile: UserProfile;
  workouts: WorkoutSessionLog[];
  customRoutines: CustomRoutine[];
  nutrition: NutritionEntry[];
  favoriteMeals: FavoriteMeal[];
  waterLogs: WaterLog[];
  weightHistory: WeightEntry[];
  bodyMeasurements: BodyMeasurementEntry[];
  progressPhotos: ProgressPhotoEntry[];
  walkingSessions: WalkingSession[];
  recoveryLogs: RecoveryLog[];
  healthConnect: HealthConnectPermissions;
  notifications: NotificationPrefs;
  aiCoachPlan?: AiCoachPlan;
  lastSyncedAt?: string;
}

export interface SyncPushRequest {
  clientTimestamp: string;
  device: 'web' | 'android';
  state: FitPlannerState;
}

export interface SyncResponse {
  serverTimestamp: string;
  mergedState: FitPlannerState;
  conflictsResolved: number;
}
