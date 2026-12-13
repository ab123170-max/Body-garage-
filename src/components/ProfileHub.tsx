import React, { useState } from 'react';
import {
  Bell,
  ClipboardCheck,
  Cloud,
  Download,
  HeartPulse,
  Moon,
  RefreshCw,
  ShieldCheck,
  Smartphone,
  Sun,
  Upload,
  Volume2,
} from 'lucide-react';
import { TRANSFORMATION_PROGRAMS } from '../data/aestheticProgram.ts';
import { SoundSettingsModal } from './SoundSettingsModal.tsx';
import {
  type DesiredPhysique,
  type DietaryApproach,
  type HealthConnectPermissions,
  type LanguageCode,
  type TrainingExperience,
} from '../shared/types.ts';
import type { useFitPlannerStore } from '../hooks/useFitPlannerStore.ts';

type Store = ReturnType<typeof useFitPlannerStore>;

interface ProfileHubProps {
  store: Store;
  onOpenWizard?: () => void;
}

const EQUIPMENT_OPTIONS = [
  'Barbell',
  'Dumbbells',
  'Cables & Machines',
  'Pull-Up Bar',
  'Resistance Bands',
  'Bodyweight Only',
];

const HEALTH_CONNECT_DESCRIPTIONS: {
  key: keyof Omit<HealthConnectPermissions, 'lastGrantedAt'>;
  title: string;
  explanation: string;
}[] = [
  {
    key: 'steps',
    title: 'Steps',
    explanation:
      'Reads daily step counts from Android Health Connect and hardware step counters without duplicating active walk sessions.',
  },
  {
    key: 'exerciseSessions',
    title: 'Exercise Sessions',
    explanation:
      'Synchronizes completed strength, cardio, and mobility sessions bi-directionally across Health Connect and Fit Planner.',
  },
  {
    key: 'distance',
    title: 'Distance',
    explanation:
      'Reads walking and running distance so outdoor activity reflects real device telemetry.',
  },
  {
    key: 'activeCalories',
    title: 'Active Calories',
    explanation: 'Imports active energy expenditure estimates from connected wearables.',
  },
  {
    key: 'heartRate',
    title: 'Heart Rate',
    explanation:
      'Displays resting and workout heart-rate zones when supported by a paired sensor or watch.',
  },
  {
    key: 'sleep',
    title: 'Sleep Duration',
    explanation: 'Reads sleep duration to calibrate your daily recovery readiness summary.',
  },
  {
    key: 'weight',
    title: 'Weight',
    explanation: 'Synchronizes smart-scale weigh-ins with your Fit Planner weight progression chart.',
  },
  {
    key: 'height',
    title: 'Height',
    explanation: 'Used strictly for BMI and basal metabolic rate calculation.',
  },
  {
    key: 'activityIntensity',
    title: 'Activity Intensity',
    explanation: 'Adjusts daily calorie targets and recovery load based on moderate/vigorous minutes.',
  },
];

export const ProfileHub: React.FC<ProfileHubProps> = ({ store, onOpenWizard }) => {
  const {
    state,
    derived,
    auth,
    isOnline,
    pendingSync,
    syncing,
    syncMessage,
    syncNow,
    registerAccount,
    loginAccount,
    logoutAccount,
    updateProfile,
    updateAssessment,
    selectTransformationProgram,
    updateHealthConnect,
    updateNotifications,
    exportBackupJson,
    importBackupJson,
  } = store;

  const isNe = state.profile.assessment.language === 'ne';

  const [authMode, setAuthMode] = useState<'login' | 'register'>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [nameInput, setNameInput] = useState(state.profile.name);
  const [authError, setAuthError] = useState<string | null>(null);
  const [authLoading, setAuthLoading] = useState(false);
  const [importFeedback, setImportFeedback] = useState<string | null>(null);
  const [notifFeedback, setNotifFeedback] = useState<string | null>(null);
  const [assessmentSavedMsg, setAssessmentSavedMsg] = useState<string | null>(null);
  const [showSoundModal, setShowSoundModal] = useState<boolean>(false);

  const handleAuthSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    setAuthLoading(true);
    try {
      if (authMode === 'register') {
        await registerAccount(email, password, nameInput);
      } else {
        await loginAccount(email, password);
      }
      setPassword('');
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Authentication failed');
    } finally {
      setAuthLoading(false);
    }
  };

  const handleImportFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      importBackupJson(text);
      setImportFeedback('Backup restored successfully.');
    } catch (err) {
      setImportFeedback(err instanceof Error ? err.message : 'Invalid backup file.');
    }
  };

  const testBrowserNotification = async () => {
    if (!('Notification' in window)) {
      setNotifFeedback('Browser notifications are not supported on this device.');
      return;
    }
    const permission = await Notification.requestPermission();
    if (permission === 'granted') {
      new Notification('Fit Planner Reminder', {
        body: `Scheduled workout at ${state.notifications.workoutTime} · Stay hydrated (${state.profile.dailyWaterMlGoal} ml goal).`,
      });
      setNotifFeedback('Test notification sent.');
    } else {
      setNotifFeedback('Notification permission denied by browser.');
    }
  };

  const toggleEquipment = (item: string) => {
    const current = state.profile.assessment.availableEquipment;
    const next = current.includes(item)
      ? current.filter((x) => x !== item)
      : [...current, item];
    updateAssessment({ availableEquipment: next }, false);
  };

  const { assessment } = state.profile;
  const rec = derived.assessmentTargets;
  const report = derived.assessmentReport;
  const recommendedProgram = TRANSFORMATION_PROGRAMS.find(
    (p) => p.id === report.recommendedProgramId
  );

  return (
    <div className="space-y-6">
      {/* Personalized Body Assessment, Body Classification & Auto-Calculated Macros */}
      <section className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 sm:p-6 space-y-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h1 className="text-lg font-bold text-slate-900 dark:text-slate-100 inline-flex items-center gap-2">
              <ClipboardCheck className="w-5 h-5 text-emerald-600" />
              Intelligent Body Assessment & Classification Engine
            </h1>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Measured values are kept separate from anthropometric estimates. No medical conditions are diagnosed from BMI or somatotype classifications.
            </p>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            {onOpenWizard && (
              <button
                type="button"
                onClick={onOpenWizard}
                className="min-h-[40px] px-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold whitespace-nowrap"
              >
                Guided Wizard
              </button>
            )}
            <button
              type="button"
              onClick={() =>
                updateProfile({ theme: state.profile.theme === 'dark' ? 'light' : 'dark' })
              }
              className="min-h-[40px] px-3 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-medium inline-flex items-center gap-1.5 shrink-0"
            >
              {state.profile.theme === 'dark' ? (
                <Sun className="w-4 h-4" />
              ) : (
                <Moon className="w-4 h-4" />
              )}
              {state.profile.theme === 'dark' ? 'Light Theme' : 'Dark Theme'}
            </button>
          </div>
        </div>

        {/* Auto-calculated summary banner */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 p-4 text-xs font-mono tabular-nums">
          <div>
            <p className="text-slate-500 font-sans">BMI ({report.bmiClassification})</p>
            <p className="text-base font-bold text-slate-900 dark:text-slate-100 mt-0.5">
              {report.bmi}
            </p>
            <p className="text-[10px] text-slate-500 font-sans">
              Range: {report.healthyWeightRangeKg[0]}–{report.healthyWeightRangeKg[1]} kg
            </p>
          </div>
          <div>
            <p className="text-slate-500 font-sans">Waist Ratios</p>
            <p className="text-sm font-bold text-slate-900 dark:text-slate-100 mt-0.5">
              WHtR {report.waistToHeightRatio} · WHR {report.waistToHipRatio}
            </p>
            <p className="text-[10px] text-slate-500 font-sans">
              BF: {report.bodyFatPct !== null ? `${report.bodyFatPct}%` : '—'} (
              {report.bodyFatIsMeasured ? 'Measured' : 'Est.'})
            </p>
          </div>
          <div>
            <p className="text-slate-500 font-sans">BMR / TDEE (Est.)</p>
            <p className="text-sm font-bold text-slate-900 dark:text-slate-100 mt-0.5">
              {report.bmrKcal} / {report.tdeeKcal}
            </p>
            <p className="text-[10px] text-slate-500 font-sans">kcal/day</p>
          </div>
          <div>
            <p className="text-slate-500 font-sans">Calorie Target</p>
            <p className="text-base font-bold text-emerald-700 dark:text-emerald-400 mt-0.5">
              {report.recommendedCaloriesKcal} kcal
            </p>
            {report.safetyFloorApplied && (
              <p className="text-[10px] text-amber-600 font-sans">Safe floor active</p>
            )}
          </div>
          <div>
            <p className="text-slate-500 font-sans">Protein / Carbs / Fat</p>
            <p className="text-sm font-bold text-slate-900 dark:text-slate-100 mt-1">
              {report.proteinTargetG}g · {report.carbsTargetG}g · {report.fatTargetG}g
            </p>
          </div>
          <div>
            <p className="text-slate-500 font-sans">Stage & Est. Timeline</p>
            <p className="text-base font-bold text-emerald-700 dark:text-emerald-400 mt-0.5">
              S{assessment.currentTransformationStage}/8 · {report.estimatedTimelineWeeks}w
            </p>
          </div>
        </div>

        {/* Multi-Class Body Classification & Intelligent Recommendation */}
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 p-4 space-y-3 text-xs">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div>
              <p className="text-slate-500">Physique Classification</p>
              <p className="text-sm font-bold text-slate-900 dark:text-slate-100">
                {report.classification.physiqueDescription}
              </p>
            </div>
            <div>
              <p className="text-slate-500">Body Shape</p>
              <p className="text-sm font-bold text-slate-900 dark:text-slate-100">
                {report.classification.bodyShape}
              </p>
            </div>
            <div>
              <p className="text-slate-500">Composition Category</p>
              <p className="text-sm font-bold text-slate-900 dark:text-slate-100">
                {report.classification.bodyCompositionCategory}
              </p>
            </div>
            <div>
              <p className="text-slate-500">Somatotype Guide (Non-Definitive)</p>
              <p className="text-sm font-bold text-slate-900 dark:text-slate-100">
                {report.classification.somatotypeTrait}
              </p>
            </div>
          </div>
          <p className="text-[11px] text-slate-500 dark:text-slate-400">
            {report.classification.somatotypeNote} {report.classification.classificationDisclaimer}
          </p>
          <div className="pt-2 border-t border-slate-100 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2">
            <div>
              <p className="font-semibold text-slate-900 dark:text-slate-100">
                Recommended Program: {recommendedProgram?.title ?? report.recommendedProgramId}
              </p>
              <p className="text-slate-600 dark:text-slate-300">{report.recommendationRationale}</p>
            </div>
            <button
              type="button"
              onClick={() => selectTransformationProgram(report.recommendedProgramId)}
              className="min-h-[36px] px-3.5 rounded-lg border border-emerald-600 text-emerald-700 dark:text-emerald-400 font-semibold hover:bg-emerald-50 dark:hover:bg-emerald-950/30 whitespace-nowrap"
            >
              Apply Recommended Program
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
          <label className="text-slate-600 dark:text-slate-300">
            Name
            <input
              type="text"
              value={state.profile.name}
              onChange={(e) => updateProfile({ name: e.target.value })}
              className="mt-1 w-full h-10 px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm"
            />
          </label>
          <label className="text-slate-600 dark:text-slate-300">
            Age
            <input
              type="number"
              min={14}
              max={95}
              value={state.profile.age}
              onChange={(e) => updateProfile({ age: Number(e.target.value) || 26 }, true)}
              className="mt-1 w-full h-10 px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 font-mono tabular-nums text-sm"
            />
          </label>
          <label className="text-slate-600 dark:text-slate-300">
            Sex
            <select
              value={state.profile.sex}
              onChange={(e) =>
                updateProfile({ sex: e.target.value as 'male' | 'female' | 'other' }, true)
              }
              className="mt-1 w-full h-10 px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm"
            >
              <option value="male">Male</option>
              <option value="female">Female</option>
              <option value="other">Other</option>
            </select>
          </label>
          <label className="text-slate-600 dark:text-slate-300">
            Height (cm)
            <input
              type="number"
              value={state.profile.heightCm}
              onChange={(e) => updateProfile({ heightCm: Number(e.target.value) || 175 }, true)}
              className="mt-1 w-full h-10 px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 font-mono tabular-nums text-sm"
            />
          </label>
          <label className="text-slate-600 dark:text-slate-300">
            Current Weight (kg)
            <input
              type="number"
              step="0.1"
              value={state.profile.currentWeightKg}
              onChange={(e) =>
                updateProfile({ currentWeightKg: Number(e.target.value) || 75 }, true)
              }
              className="mt-1 w-full h-10 px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 font-mono tabular-nums text-sm"
            />
          </label>
          <label className="text-slate-600 dark:text-slate-300">
            Target Weight (kg)
            <input
              type="number"
              step="0.5"
              value={state.profile.targetWeightKg}
              onChange={(e) =>
                updateProfile({ targetWeightKg: Number(e.target.value) || 72 }, true)
              }
              className="mt-1 w-full h-10 px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 font-mono tabular-nums text-sm"
            />
          </label>
          <label className="text-slate-600 dark:text-slate-300">
            Body Fat % (if measured)
            <input
              type="number"
              step="0.1"
              placeholder="Optional"
              value={state.profile.bodyFatPct ?? ''}
              onChange={(e) => {
                const v = parseFloat(e.target.value);
                if (Number.isFinite(v) && v >= 3 && v <= 60) {
                  updateProfile({ bodyFatPct: v, bodyFatSource: 'measured' });
                } else {
                  updateProfile({ bodyFatPct: undefined, bodyFatSource: 'none' });
                }
              }}
              className="mt-1 w-full h-10 px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 font-mono tabular-nums text-sm"
            />
          </label>
          <label className="text-slate-600 dark:text-slate-300">
            Training Experience
            <select
              value={assessment.trainingExperience}
              onChange={(e) =>
                updateAssessment({ trainingExperience: e.target.value as TrainingExperience })
              }
              className="mt-1 w-full h-10 px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm"
            >
              <option value="Beginner">Beginner</option>
              <option value="Intermediate">Intermediate</option>
              <option value="Advanced">Advanced</option>
            </select>
          </label>
          <label className="text-slate-600 dark:text-slate-300">
            Daily Activity Level
            <select
              value={state.profile.activityLevel}
              onChange={(e) =>
                updateProfile(
                  {
                    activityLevel: e.target.value as typeof state.profile.activityLevel,
                  },
                  true
                )
              }
              className="mt-1 w-full h-10 px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm"
            >
              <option value="sedentary">Sedentary</option>
              <option value="light">Lightly Active</option>
              <option value="moderate">Moderately Active</option>
              <option value="active">Very Active</option>
              <option value="athlete">Athlete</option>
            </select>
          </label>
          <label className="text-slate-600 dark:text-slate-300">
            Dietary Approach
            <select
              value={assessment.dietaryApproach}
              onChange={(e) =>
                updateAssessment({ dietaryApproach: e.target.value as DietaryApproach })
              }
              className="mt-1 w-full h-10 px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm"
            >
              <option value="high_protein_veg">High-Protein Vegetarian</option>
              <option value="vegan">Vegan</option>
              <option value="non_veg">Non-Vegetarian</option>
            </select>
          </label>
          <label className="text-slate-600 dark:text-slate-300">
            Workout Days / Week
            <select
              value={assessment.workoutDaysPerWeek}
              onChange={(e) =>
                updateAssessment({ workoutDaysPerWeek: Number(e.target.value) || 5 })
              }
              className="mt-1 w-full h-10 px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 font-mono text-sm"
            >
              {[3, 4, 5, 6].map((d) => (
                <option key={d} value={d}>
                  {d} days / week
                </option>
              ))}
            </select>
          </label>
          <label className="text-slate-600 dark:text-slate-300">
            Unit System & Step Goal
            <div className="mt-1 grid grid-cols-2 gap-1.5">
              <select
                value={state.profile.unitSystem}
                onChange={(e) =>
                  updateProfile({ unitSystem: e.target.value as 'metric' | 'imperial' })
                }
                className="h-10 px-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs"
              >
                <option value="metric">Metric</option>
                <option value="imperial">Imperial</option>
              </select>
              <input
                type="number"
                step="500"
                value={state.profile.dailyStepGoal}
                onChange={(e) =>
                  updateProfile({ dailyStepGoal: Number(e.target.value) || 8000 })
                }
                aria-label="Daily step goal"
                className="h-10 px-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 font-mono text-xs"
              />
            </div>
          </label>
        </div>

        {/* Available Equipment Multi-Select */}
        <div className="space-y-2 text-xs">
          <p className="font-medium text-slate-600 dark:text-slate-300">Available Equipment</p>
          <div className="flex flex-wrap gap-2">
            {EQUIPMENT_OPTIONS.map((eq) => {
              const selected = assessment.availableEquipment.includes(eq);
              return (
                <button
                  key={eq}
                  type="button"
                  onClick={() => toggleEquipment(eq)}
                  className={`min-h-[36px] px-3 rounded-lg border font-medium transition-colors ${
                    selected
                      ? 'border-emerald-600 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-900 dark:text-emerald-200'
                      : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
                  }`}
                >
                  {eq}
                </button>
              );
            })}
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
          <label className="text-slate-600 dark:text-slate-300">
            Waist (cm) & Hip (cm)
            <div className="mt-1 grid grid-cols-2 gap-1.5">
              <input
                type="number"
                step="0.5"
                value={assessment.waistCm}
                onChange={(e) =>
                  updateAssessment({ waistCm: Number(e.target.value) || 82 }, false)
                }
                aria-label="Waist cm"
                className="h-10 px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 font-mono"
              />
              <input
                type="number"
                step="0.5"
                value={assessment.hipCm}
                onChange={(e) =>
                  updateAssessment({ hipCm: Number(e.target.value) || 95 }, false)
                }
                aria-label="Hip cm"
                className="h-10 px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 font-mono"
              />
            </div>
          </label>
          <label className="text-slate-600 dark:text-slate-300">
            Desired Physique
            <select
              value={assessment.desiredPhysique}
              onChange={(e) =>
                updateAssessment({ desiredPhysique: e.target.value as DesiredPhysique })
              }
              className="mt-1 w-full h-10 px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm"
            >
              <option value="Slim & Toned">Slim & Toned</option>
              <option value="Lean Athletic">Lean Athletic</option>
              <option value="V-Taper Aesthetic">V-Taper Aesthetic</option>
              <option value="Muscular Bodybuilding">Muscular Bodybuilding</option>
              <option value="Functional Conditioning">Functional Conditioning</option>
              <option value="Calisthenics Strength">Calisthenics Strength</option>
            </select>
          </label>
          <label className="text-slate-600 dark:text-slate-300">
            Language / भाषा
            <select
              value={assessment.language}
              onChange={(e) =>
                updateAssessment({ language: e.target.value as LanguageCode }, false)
              }
              className="mt-1 w-full h-10 px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm"
            >
              <option value="en">English (en)</option>
              <option value="ne">नेपाली (Nepali)</option>
            </select>
          </label>
          <label className="text-slate-600 dark:text-slate-300">
            Food Preferences & Allergies
            <input
              type="text"
              value={`${assessment.foodPreferences}${assessment.foodAllergies && assessment.foodAllergies !== 'None' ? ` · Allergies: ${assessment.foodAllergies}` : ''}`}
              onChange={(e) => updateAssessment({ foodPreferences: e.target.value }, false)}
              className="mt-1 w-full h-10 px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
            />
          </label>
          <label className="text-slate-600 dark:text-slate-300">
            Food Allergies & Dietary Restrictions
            <input
              type="text"
              value={assessment.foodAllergies}
              onChange={(e) => updateAssessment({ foodAllergies: e.target.value }, false)}
              placeholder="e.g., Peanuts, Dairy, or None"
              className="mt-1 w-full h-10 px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
            />
          </label>
          <label className="text-slate-600 dark:text-slate-300">
            Injuries or Physical Limitations
            <input
              type="text"
              value={assessment.injuriesOrLimitations}
              onChange={(e) => updateAssessment({ injuriesOrLimitations: e.target.value }, false)}
              placeholder="e.g., Mild lower back stiffness, or None"
              className="mt-1 w-full h-10 px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
            />
          </label>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-100 dark:border-slate-800">
          {assessmentSavedMsg ? (
            <p className="text-xs text-emerald-700 dark:text-emerald-400">{assessmentSavedMsg}</p>
          ) : (
            <p className="text-xs text-slate-500">
              Macros apply safe calorie floors without extreme crash cuts.
            </p>
          )}
          <button
            type="button"
            onClick={() => {
              updateProfile({}, true);
              setAssessmentSavedMsg(
                `Recalculated & applied: ${rec.dailyCalorieTarget} kcal · P ${rec.proteinG}g · C ${rec.carbsG}g · F ${rec.fatG}g (${rec.timelineWeeks} wk est.).`
              );
            }}
            className="min-h-[42px] px-5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold whitespace-nowrap"
          >
            Recalculate & Apply Transformation Macros
          </button>
        </div>
      </section>

      {/* Account, Sync & Data Export */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-6 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100 inline-flex items-center gap-2">
                <Cloud className="w-4 h-4 text-emerald-600" />
                Account Sync & Backup
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {isOnline ? 'Connected' : 'Offline mode'} ·{' '}
                {pendingSync ? 'Local changes queued' : 'Local-first storage active'}
              </p>
            </div>
            {auth && (
              <button
                type="button"
                disabled={syncing}
                onClick={() => syncNow()}
                className="min-h-[40px] px-3.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${syncing ? 'animate-spin' : ''}`} />
                Sync Now
              </button>
            )}
          </div>

          {syncMessage && (
            <p className="text-xs text-emerald-700 dark:text-emerald-400">{syncMessage}</p>
          )}

          {auth ? (
            <div className="rounded-xl bg-slate-50 dark:bg-slate-800/60 p-4 flex items-center justify-between gap-3">
              <div className="text-xs">
                <p className="font-semibold text-slate-900 dark:text-slate-100">{auth.name}</p>
                <p className="text-slate-500">{auth.email}</p>
                {state.lastSyncedAt && (
                  <p className="text-[11px] text-slate-400 font-mono mt-0.5">
                    Last sync: {new Date(state.lastSyncedAt).toLocaleString()}
                  </p>
                )}
              </div>
              <button
                type="button"
                onClick={logoutAccount}
                className="min-h-[38px] px-3 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-medium"
              >
                Sign Out
              </button>
            </div>
          ) : (
            <form onSubmit={handleAuthSubmit} className="space-y-3 text-xs">
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setAuthMode('login')}
                  className={`flex-1 h-9 rounded-lg font-medium ${
                    authMode === 'login'
                      ? 'bg-slate-900 dark:bg-emerald-600 text-white'
                      : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
                  }`}
                >
                  Sign In
                </button>
                <button
                  type="button"
                  onClick={() => setAuthMode('register')}
                  className={`flex-1 h-9 rounded-lg font-medium ${
                    authMode === 'register'
                      ? 'bg-slate-900 dark:bg-emerald-600 text-white'
                      : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
                  }`}
                >
                  Create Sync Account
                </button>
              </div>
              {authMode === 'register' && (
                <input
                  type="text"
                  placeholder="Full name"
                  value={nameInput}
                  onChange={(e) => setNameInput(e.target.value)}
                  className="w-full h-10 px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
                  required
                />
              )}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <input
                  type="email"
                  placeholder="Email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="h-10 px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
                  required
                />
                <input
                  type="password"
                  placeholder="Password (min 6 chars)"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="h-10 px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
                  required
                />
              </div>
              {authError && <p className="text-red-600 dark:text-red-400">{authError}</p>}
              <button
                type="submit"
                disabled={authLoading}
                className="w-full min-h-[40px] rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-semibold"
              >
                {authLoading
                  ? 'Connecting...'
                  : authMode === 'login'
                  ? 'Sign In & Sync'
                  : 'Create Account & Sync'}
              </button>
            </form>
          )}

          <div className="flex flex-wrap gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
            <button
              type="button"
              onClick={exportBackupJson}
              className="flex-1 min-h-[40px] px-3 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-medium inline-flex items-center justify-center gap-1.5 hover:bg-slate-50 dark:hover:bg-slate-800"
            >
              <Download className="w-4 h-4" />
              Export JSON Backup
            </button>
            <label className="flex-1 min-h-[40px] px-3 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-medium inline-flex items-center justify-center gap-1.5 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer">
              <Upload className="w-4 h-4" />
              Restore Backup
              <input
                type="file"
                accept="application/json"
                onChange={handleImportFile}
                className="hidden"
              />
            </label>
          </div>
          {importFeedback && (
            <p className="text-xs text-emerald-700 dark:text-emerald-400">{importFeedback}</p>
          )}
        </div>

        {/* Smart Sound & Audio Settings Card */}
        <div className="lg:col-span-6 space-y-6">
          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100 inline-flex items-center gap-2">
                <Volume2 className="w-4 h-4 text-emerald-600" />
                {isNe ? 'स्मार्ट साउन्ड र अडियो' : 'Smart Sound & Audio Feedback'}
              </h2>
              <button
                type="button"
                onClick={() => setShowSoundModal(true)}
                className="min-h-[36px] px-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold transition-colors shadow-sm"
              >
                {isNe ? 'साउन्ड कन्फिगर गर्नुहोस्' : 'Configure Audio'}
              </button>
            </div>
            <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
              {isNe
                ? 'व्यक्तिगत ट्रेनर भ्वाइस, कसरत साउन्ड इफेक्ट्स, रेस्ट टाइमर काउन्टडाउन र भोल्युम नियन्त्रण गर्नुहोस्।'
                : 'Customize personal trainer voice announcements, workout chimes, rest period countdowns, and volume.'}
            </p>
          </div>

          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100 inline-flex items-center gap-2">
                <Bell className="w-4 h-4 text-emerald-600" />
                Intelligent Notifications
              </h2>
              <button
                type="button"
                onClick={testBrowserNotification}
                className="min-h-[34px] px-3 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-medium"
              >
                Test Alert
              </button>
            </div>
            {notifFeedback && (
              <p className="text-xs text-emerald-700 dark:text-emerald-400">{notifFeedback}</p>
            )}

            <div className="space-y-2.5 text-xs">
              {[
                { key: 'workoutReminders', label: 'Scheduled workout reminders' },
                { key: 'waterReminders', label: 'Hydration reminders' },
                { key: 'mealReminders', label: '6-Meal & macro logging reminders' },
                { key: 'walkingGoalAlerts', label: 'Daily walking goal alerts' },
                { key: 'restDayReminders', label: 'Recovery & rest-day reminders' },
                { key: 'weightCheckInReminders', label: 'Weight & tape measurement check-ins' },
                { key: 'streakProtection', label: 'Training streak protection' },
              ].map((item) => {
                const k = item.key as keyof typeof state.notifications;
                const val = Boolean(state.notifications[k]);
                return (
                  <label
                    key={item.key}
                    className="flex items-center justify-between gap-3 py-1 cursor-pointer"
                  >
                    <span className="text-slate-700 dark:text-slate-200">{item.label}</span>
                    <input
                      type="checkbox"
                      checked={val}
                      onChange={(e) => updateNotifications({ [k]: e.target.checked })}
                      className="w-4 h-4 accent-emerald-600"
                    />
                  </label>
                );
              })}

              <div className="grid grid-cols-2 gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
                <label className="text-slate-500">
                  Workout Time
                  <input
                    type="time"
                    value={state.notifications.workoutTime}
                    onChange={(e) => updateNotifications({ workoutTime: e.target.value })}
                    className="mt-1 w-full h-9 px-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 font-mono"
                  />
                </label>
                <label className="text-slate-500">
                  Water Interval (hrs)
                  <input
                    type="number"
                    min={1}
                    max={6}
                    value={state.notifications.waterIntervalHours}
                    onChange={(e) =>
                      updateNotifications({ waterIntervalHours: Number(e.target.value) || 2 })
                    }
                    className="mt-1 w-full h-9 px-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 font-mono"
                  />
                </label>
              </div>
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-2.5 text-xs">
            <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100 inline-flex items-center gap-2">
              <Smartphone className="w-4 h-4 text-emerald-600" />
              Android 16 Native Companion Architecture
            </h3>
            <p className="text-slate-600 dark:text-slate-300">
              Native Kotlin + Jetpack Compose Material 3 project (Target SDK 36, Min SDK 29) lives in{' '}
              <code className="font-mono text-emerald-700 dark:text-emerald-400">/android</code> with Room offline storage, DataStore assessment & stage preferences, ProgressiveTrainingEngine, Health Connect client, and WorkManager sync worker.
            </p>
          </div>
        </div>
      </div>

      {/* Health Connect Permissions & Privacy Dashboard */}
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-4">
        <div className="flex items-start justify-between gap-2">
          <div>
            <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100 inline-flex items-center gap-2">
              <HeartPulse className="w-4 h-4 text-emerald-600" />
              Android 16 Health Connect & Privacy Controls
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Granular user-consented permissions. Sensitive health data is never accessed without explicit approval.
            </p>
          </div>
          <ShieldCheck className="w-5 h-5 text-emerald-600 shrink-0" />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
          {HEALTH_CONNECT_DESCRIPTIONS.map((item) => {
            const enabled = state.healthConnect[item.key];
            return (
              <div
                key={item.key}
                className="rounded-xl border border-slate-200 dark:border-slate-800 p-3.5 flex items-start justify-between gap-3"
              >
                <div className="space-y-0.5">
                  <p className="text-sm font-medium text-slate-900 dark:text-slate-100">
                    {item.title}
                  </p>
                  <p className="text-xs text-slate-500 dark:text-slate-400">{item.explanation}</p>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={enabled}
                  onClick={() => updateHealthConnect({ [item.key]: !enabled })}
                  className={`min-h-[32px] min-w-[60px] px-2.5 rounded-lg text-xs font-semibold transition-colors shrink-0 ${
                    enabled
                      ? 'bg-emerald-600 text-white'
                      : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
                  }`}
                >
                  {enabled ? 'Granted' : 'Denied'}
                </button>
              </div>
            );
          })}
        </div>
      </div>

      {showSoundModal && (
        <SoundSettingsModal onClose={() => setShowSoundModal(false)} isNe={isNe} />
      )}
    </div>
  );
};
