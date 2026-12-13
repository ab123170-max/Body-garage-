import React, { useState } from 'react';
import { Check, ChevronLeft, ChevronRight, Globe, ShieldAlert, Sparkles, X } from 'lucide-react';
import { TRANSFORMATION_PROGRAMS, TRANSFORMATION_STAGES } from '../data/aestheticProgram.ts';
import type { useFitPlannerStore } from '../hooks/useFitPlannerStore.ts';
import type {
  DesiredPhysique,
  DietaryApproach,
  LanguageCode,
  TrainingExperience,
  TransformationProgramId,
} from '../shared/types.ts';

type Store = ReturnType<typeof useFitPlannerStore>;

interface AssessmentWizardModalProps {
  store: Store;
  onClose: () => void;
}

const DESIRED_PHYSIQUES: DesiredPhysique[] = [
  'Slim & Toned',
  'Lean Athletic',
  'V-Taper Aesthetic',
  'Muscular Bodybuilding',
  'Functional Conditioning',
  'Calisthenics Strength',
];

const EQUIPMENT_CHOICES = [
  'Barbell',
  'Dumbbells',
  'Cables & Machines',
  'Pull-Up Bar',
  'Resistance Bands',
  'Bodyweight Only',
];

export const AssessmentWizardModal: React.FC<AssessmentWizardModalProps> = ({
  store,
  onClose,
}) => {
  const { state, derived, updateProfile, updateAssessment, selectTransformationProgram } = store;
  const { profile } = state;
  const { assessment } = profile;
  const report = derived.assessmentReport;

  const [step, setStep] = useState<1 | 2 | 3 | 4>(1);
  const isNe = assessment.language === 'ne';

  const setLanguage = (lang: LanguageCode) => {
    updateAssessment({ language: lang }, false);
  };

  const toggleEquipment = (item: string) => {
    const current = assessment.availableEquipment;
    const next = current.includes(item)
      ? current.filter((x) => x !== item)
      : [...current, item];
    updateAssessment({ availableEquipment: next.length > 0 ? next : ['Bodyweight Only'] }, false);
  };

  const recommendedProg =
    TRANSFORMATION_PROGRAMS.find((p) => p.id === report.recommendedProgramId) ??
    TRANSFORMATION_PROGRAMS[0];

  const handleFinish = (chosenId?: TransformationProgramId) => {
    if (chosenId) {
      selectTransformationProgram(chosenId);
    }
    updateAssessment({ onboardingCompleted: true }, true);
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-label="FitPlanner Guided Body Assessment"
    >
      <div className="w-full max-w-3xl rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-2xl overflow-hidden my-auto">
        {/* Header */}
        <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-3">
          <div>
            <p className="text-[11px] font-mono uppercase tracking-wider text-emerald-700 dark:text-emerald-400">
              {isNe ? 'चरण' : 'Step'} {step} / 4 · FitPlanner Assessment Engine
            </p>
            <h2 className="text-base sm:text-lg font-bold text-slate-900 dark:text-slate-100">
              {step === 1 &&
                (isNe
                  ? 'भाषा र रूपान्तरण सुरुवात (Language & Welcome)'
                  : 'Welcome & Language Selection')}
              {step === 2 &&
                (isNe
                  ? 'शारीरिक मापन र जीवनशैली (Body Assessment)'
                  : 'Body Measurements & Training Profile')}
              {step === 3 &&
                (isNe
                  ? 'शारीरिक वर्गीकरण र सिफारिस (Body Classification)'
                  : 'Body Classification & Personalized Plan')}
              {step === 4 &&
                (isNe
                  ? '८ रूपान्तरण कार्यक्रम छान्नुहोस् (Select Program)'
                  : 'Choose Your Transformation Program (8 Programs)')}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close assessment wizard"
            className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl border border-slate-200 dark:border-slate-700 text-slate-500 hover:text-slate-900 dark:hover:text-slate-100"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <div className="p-5 sm:p-6 max-h-[72vh] overflow-y-auto space-y-5">
          {step === 1 && (
            <div className="space-y-5">
              <div className="rounded-xl bg-slate-50 dark:bg-slate-800/60 p-4 space-y-2">
                <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                  {isNe
                    ? 'FitPlanner मा स्वागत छ — स्मार्ट शारीरिक रूपान्तरण प्रणाली'
                    : 'Intelligent Body Assessment & Transformation System'}
                </p>
                <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                  {isNe
                    ? 'तपाईंको उमेर, उचाइ, तौल, कम्मर/कमर नाप, अनुभव र खाना अनुसार सुरक्षित क्यालोरी, प्रोटिन, ८ चरणको योजना र नेपालमैत्री ६-भोजन तालिका तयार हुन्छ।'
                    : 'Answer a brief profile & body measurement check-in so FitPlanner can calculate safe calories, protein targets, non-diagnostic body classifications, and your adaptive 8-stage roadmap.'}
                </p>
              </div>

              <div className="space-y-2">
                <p className="text-xs font-semibold text-slate-700 dark:text-slate-200 inline-flex items-center gap-1.5">
                  <Globe className="w-4 h-4 text-emerald-600" />
                  Select Preferred Language / भाषा छान्नुहोस्
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() => setLanguage('en')}
                    className={`min-h-[60px] p-4 rounded-xl border text-left transition-colors ${
                      assessment.language === 'en'
                        ? 'border-emerald-600 bg-emerald-50/50 dark:bg-emerald-950/30'
                        : 'border-slate-200 dark:border-slate-700'
                    }`}
                  >
                    <p className="text-sm font-bold text-slate-900 dark:text-slate-100">English</p>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      Full clinical & exercise guidance in English
                    </p>
                  </button>
                  <button
                    type="button"
                    onClick={() => setLanguage('ne')}
                    className={`min-h-[60px] p-4 rounded-xl border text-left transition-colors ${
                      assessment.language === 'ne'
                        ? 'border-emerald-600 bg-emerald-50/50 dark:bg-emerald-950/30'
                        : 'border-slate-200 dark:border-slate-700'
                    }`}
                  >
                    <p className="text-sm font-bold text-slate-900 dark:text-slate-100">
                      नेपाली (Nepali)
                    </p>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      नेपाली शीर्षक, भोजन र मार्गदर्शन सहित
                    </p>
                  </button>
                </div>
              </div>
            </div>
          )}

          {step === 2 && (
            <div className="space-y-4 text-xs">
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <label className="text-slate-600 dark:text-slate-300">
                  {isNe ? 'उमेर (Age)' : 'Age'}
                  <input
                    type="number"
                    min={14}
                    max={90}
                    value={profile.age}
                    onChange={(e) => updateProfile({ age: Number(e.target.value) || 26 }, true)}
                    className="mt-1 w-full h-10 px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 font-mono text-sm"
                  />
                </label>
                <label className="text-slate-600 dark:text-slate-300">
                  {isNe ? 'लिङ्ग (Sex)' : 'Biological Sex'}
                  <select
                    value={profile.sex}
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
                  {isNe ? 'उचाइ (cm)' : 'Height (cm)'}
                  <input
                    type="number"
                    value={profile.heightCm}
                    onChange={(e) =>
                      updateProfile({ heightCm: Number(e.target.value) || 175 }, true)
                    }
                    className="mt-1 w-full h-10 px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 font-mono text-sm"
                  />
                </label>
                <label className="text-slate-600 dark:text-slate-300">
                  {isNe ? 'हालको तौल (kg)' : 'Current Weight (kg)'}
                  <input
                    type="number"
                    step="0.1"
                    value={profile.currentWeightKg}
                    onChange={(e) =>
                      updateProfile({ currentWeightKg: Number(e.target.value) || 74 }, true)
                    }
                    className="mt-1 w-full h-10 px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 font-mono text-sm"
                  />
                </label>
                <label className="text-slate-600 dark:text-slate-300">
                  {isNe ? 'लक्ष्य तौल (kg)' : 'Target Weight (kg)'}
                  <input
                    type="number"
                    step="0.5"
                    value={profile.targetWeightKg}
                    onChange={(e) =>
                      updateProfile({ targetWeightKg: Number(e.target.value) || 72 }, true)
                    }
                    className="mt-1 w-full h-10 px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 font-mono text-sm"
                  />
                </label>
                <label className="text-slate-600 dark:text-slate-300">
                  {isNe ? 'कम्मर (Waist cm)' : 'Waist (cm)'}
                  <input
                    type="number"
                    step="0.5"
                    value={assessment.waistCm}
                    onChange={(e) =>
                      updateAssessment({ waistCm: Number(e.target.value) || 82 }, false)
                    }
                    className="mt-1 w-full h-10 px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 font-mono text-sm"
                  />
                </label>
                <label className="text-slate-600 dark:text-slate-300">
                  {isNe ? 'हिप (Hip cm)' : 'Hip (cm)'}
                  <input
                    type="number"
                    step="0.5"
                    value={assessment.hipCm}
                    onChange={(e) =>
                      updateAssessment({ hipCm: Number(e.target.value) || 95 }, false)
                    }
                    className="mt-1 w-full h-10 px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 font-mono text-sm"
                  />
                </label>
                <label className="text-slate-600 dark:text-slate-300">
                  Measured BF% (Optional)
                  <input
                    type="number"
                    step="0.1"
                    placeholder="Optional"
                    value={profile.bodyFatPct ?? ''}
                    onChange={(e) => {
                      const v = parseFloat(e.target.value);
                      if (Number.isFinite(v) && v >= 4 && v <= 60) {
                        updateProfile({ bodyFatPct: v, bodyFatSource: 'measured' });
                      } else {
                        updateProfile({ bodyFatPct: undefined, bodyFatSource: 'none' });
                      }
                    }}
                    className="mt-1 w-full h-10 px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 font-mono text-sm"
                  />
                </label>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <label className="text-slate-600 dark:text-slate-300">
                  Fitness Experience
                  <select
                    value={assessment.trainingExperience}
                    onChange={(e) =>
                      updateAssessment({
                        trainingExperience: e.target.value as TrainingExperience,
                      })
                    }
                    className="mt-1 w-full h-10 px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm"
                  >
                    <option value="Beginner">Beginner</option>
                    <option value="Intermediate">Intermediate</option>
                    <option value="Advanced">Advanced</option>
                  </select>
                </label>
                <label className="text-slate-600 dark:text-slate-300">
                  Activity Level
                  <select
                    value={profile.activityLevel}
                    onChange={(e) =>
                      updateProfile(
                        {
                          activityLevel: e.target.value as typeof profile.activityLevel,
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
                  Desired Physique
                  <select
                    value={assessment.desiredPhysique}
                    onChange={(e) =>
                      updateAssessment({
                        desiredPhysique: e.target.value as DesiredPhysique,
                      })
                    }
                    className="mt-1 w-full h-10 px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm"
                  >
                    {DESIRED_PHYSIQUES.map((d) => (
                      <option key={d} value={d}>
                        {d}
                      </option>
                    ))}
                  </select>
                </label>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <label className="text-slate-600 dark:text-slate-300">
                  Dietary Preference
                  <select
                    value={assessment.dietaryApproach}
                    onChange={(e) =>
                      updateAssessment({
                        dietaryApproach: e.target.value as DietaryApproach,
                      })
                    }
                    className="mt-1 w-full h-10 px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm"
                  >
                    <option value="high_protein_veg">High-Protein Vegetarian</option>
                    <option value="vegan">Vegan</option>
                    <option value="non_veg">Non-Vegetarian</option>
                  </select>
                </label>
                <label className="text-slate-600 dark:text-slate-300">
                  Food Allergies
                  <input
                    type="text"
                    value={assessment.foodAllergies}
                    onChange={(e) => updateAssessment({ foodAllergies: e.target.value }, false)}
                    placeholder="e.g., Peanuts, Dairy, or None"
                    className="mt-1 w-full h-10 px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm"
                  />
                </label>
                <label className="text-slate-600 dark:text-slate-300">
                  Injuries / Limitations
                  <input
                    type="text"
                    value={assessment.injuriesOrLimitations}
                    onChange={(e) =>
                      updateAssessment({ injuriesOrLimitations: e.target.value }, false)
                    }
                    placeholder="e.g., Knee stiffness, or None"
                    className="mt-1 w-full h-10 px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm"
                  />
                </label>
              </div>

              <div className="space-y-1.5">
                <p className="font-medium text-slate-600 dark:text-slate-300">
                  Available Workout Equipment & Days/Week ({assessment.workoutDaysPerWeek} days)
                </p>
                <div className="flex flex-wrap gap-2">
                  {EQUIPMENT_CHOICES.map((eq) => {
                    const selected = assessment.availableEquipment.includes(eq);
                    return (
                      <button
                        key={eq}
                        type="button"
                        onClick={() => toggleEquipment(eq)}
                        className={`min-h-[34px] px-3 rounded-lg border font-medium transition-colors ${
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
            </div>
          )}

          {step === 3 && (
            <div className="space-y-4">
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs font-mono tabular-nums">
                <div className="rounded-xl bg-slate-50 dark:bg-slate-800/60 p-3">
                  <p className="text-slate-500 font-sans">BMI ({report.bmiClassification})</p>
                  <p className="text-base font-bold text-slate-900 dark:text-slate-100 mt-0.5">
                    {report.bmi}
                  </p>
                  <p className="text-[11px] text-slate-500 font-sans">
                    Healthy: {report.healthyWeightRangeKg[0]}–{report.healthyWeightRangeKg[1]} kg
                  </p>
                </div>
                <div className="rounded-xl bg-slate-50 dark:bg-slate-800/60 p-3">
                  <p className="text-slate-500 font-sans">Waist Ratios</p>
                  <p className="text-base font-bold text-slate-900 dark:text-slate-100 mt-0.5">
                    WHtR {report.waistToHeightRatio}
                  </p>
                  <p className="text-[11px] text-slate-500">WHR {report.waistToHipRatio}</p>
                </div>
                <div className="rounded-xl bg-slate-50 dark:bg-slate-800/60 p-3">
                  <p className="text-slate-500 font-sans">
                    Body Fat ({report.bodyFatIsMeasured ? 'Measured' : 'Est.'})
                  </p>
                  <p className="text-base font-bold text-slate-900 dark:text-slate-100 mt-0.5">
                    {report.bodyFatPct !== null ? `${report.bodyFatPct}%` : 'N/A'}
                  </p>
                  <p className="text-[11px] text-slate-500 font-sans">
                    BMR {report.bmrKcal} / TDEE {report.tdeeKcal}
                  </p>
                </div>
                <div className="rounded-xl bg-emerald-50/70 dark:bg-emerald-950/30 p-3">
                  <p className="text-emerald-800 dark:text-emerald-300 font-sans">
                    Daily Calorie & Protein
                  </p>
                  <p className="text-base font-bold text-emerald-700 dark:text-emerald-400 mt-0.5">
                    {report.recommendedCaloriesKcal} kcal
                  </p>
                  <p className="text-[11px] text-emerald-800 dark:text-emerald-300">
                    P {report.proteinTargetG}g · C {report.carbsTargetG}g · F {report.fatTargetG}g
                  </p>
                </div>
              </div>

              <div className="rounded-xl border border-slate-200 dark:border-slate-800 p-4 space-y-2 text-xs">
                <p className="font-semibold text-slate-900 dark:text-slate-100">
                  Independent Physique Classification
                </p>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  <div>
                    <span className="text-slate-500">Physique</span>
                    <p className="font-semibold text-slate-900 dark:text-slate-100">
                      {report.classification.physiqueDescription}
                    </p>
                  </div>
                  <div>
                    <span className="text-slate-500">Body Shape</span>
                    <p className="font-semibold text-slate-900 dark:text-slate-100">
                      {report.classification.bodyShape}
                    </p>
                  </div>
                  <div>
                    <span className="text-slate-500">Composition</span>
                    <p className="font-semibold text-slate-900 dark:text-slate-100">
                      {report.classification.bodyCompositionCategory}
                    </p>
                  </div>
                  <div>
                    <span className="text-slate-500">Somatotype Guide</span>
                    <p className="font-semibold text-slate-900 dark:text-slate-100">
                      {report.classification.somatotypeTrait}
                    </p>
                  </div>
                </div>
                <p className="text-[11px] text-slate-500 dark:text-slate-400 pt-1">
                  {report.classification.somatotypeNote}{' '}
                  {report.classification.classificationDisclaimer}
                </p>
              </div>

              <div className="rounded-xl border border-emerald-500/40 bg-emerald-50/40 dark:bg-emerald-950/20 p-4 space-y-2 text-xs">
                <p className="font-semibold text-emerald-800 dark:text-emerald-300 inline-flex items-center gap-1.5">
                  <Sparkles className="w-4 h-4" />
                  Recommended Starting Program: {recommendedProg.title}
                </p>
                <p className="text-slate-700 dark:text-slate-200">{report.recommendationRationale}</p>
                <p className="text-slate-600 dark:text-slate-300">
                  <span className="font-semibold">First Milestone:</span> {report.firstMilestone}
                </p>
                <p className="text-slate-600 dark:text-slate-300">
                  <span className="font-semibold">Long-Term Target (Est.):</span>{' '}
                  {report.longTermTarget}
                </p>
                <p className="text-[11px] text-slate-500">
                  Adaptive 8-Stage Sequence:{' '}
                  {report.adaptiveStageOrder
                    .map((n) => `S${n}`)
                    .join(' → ')}
                </p>
              </div>
            </div>
          )}

          {step === 4 && (
            <div className="space-y-3">
              <div className="rounded-xl bg-slate-50 dark:bg-slate-800/60 p-3 text-xs text-slate-600 dark:text-slate-300 flex items-start gap-2">
                <ShieldAlert className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                <span>
                  Switching programs updates your workouts, nutrition targets, and stage order while preserving 100% of your logged workouts, PRs, measurements, and meal history.
                </span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {TRANSFORMATION_PROGRAMS.map((prog) => {
                  const isRec = prog.id === report.recommendedProgramId;
                  const isActive = assessment.selectedProgramId === prog.id;
                  return (
                    <button
                      key={prog.id}
                      type="button"
                      onClick={() => selectTransformationProgram(prog.id)}
                      className={`text-left rounded-xl border p-3.5 transition-colors space-y-1.5 ${
                        isActive
                          ? 'border-emerald-600 bg-emerald-50/40 dark:bg-emerald-950/25'
                          : 'border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-bold text-slate-900 dark:text-slate-100">
                          {prog.title}
                        </span>
                        {isRec && (
                          <span className="text-[10px] font-semibold text-emerald-700 dark:text-emerald-400">
                            Recommended
                          </span>
                        )}
                      </div>
                      <p className="text-[11px] text-slate-600 dark:text-slate-300">{prog.tagline}</p>
                      <p className="text-[10px] text-slate-500">
                        Min Level: {prog.minExperience} · {prog.priorityMuscles.slice(0, 4).join(', ')}
                      </p>
                    </button>
                  );
                })}
              </div>
              <div className="text-[11px] text-slate-500">
                Stages active in this program:{' '}
                {report.adaptiveStageOrder
                  .map(
                    (num) =>
                      TRANSFORMATION_STAGES.find((s) => s.stageNumber === num)?.title ??
                      `Stage ${num}`
                  )
                  .join(' · ')}
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-5 py-4 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between gap-3">
          <button
            type="button"
            disabled={step === 1}
            onClick={() => setStep((s) => (s > 1 ? ((s - 1) as 1 | 2 | 3 | 4) : s))}
            className="min-h-[42px] px-4 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200 disabled:opacity-40 inline-flex items-center gap-1"
          >
            <ChevronLeft className="w-4 h-4" />
            Back
          </button>

          {step < 4 ? (
            <button
              type="button"
              onClick={() => setStep((s) => ((s + 1) as 1 | 2 | 3 | 4))}
              className="min-h-[42px] px-5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold inline-flex items-center gap-1"
            >
              Next
              <ChevronRight className="w-4 h-4" />
            </button>
          ) : (
            <button
              type="button"
              onClick={() => handleFinish(assessment.selectedProgramId)}
              className="min-h-[42px] px-5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold inline-flex items-center gap-1.5"
            >
              <Check className="w-4 h-4" />
              Save Assessment & Launch Plan
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
