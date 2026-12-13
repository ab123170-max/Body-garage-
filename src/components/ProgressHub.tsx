import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Barcode,
  Bookmark,
  Camera,
  Droplets,
  Footprints,
  MapPin,
  Moon,
  Pause,
  Play,
  Plus,
  Ruler,
  Search,
  Sparkles,
  Square,
  Trash2,
  TrendingUp,
} from 'lucide-react';
import {
  AESTHETIC_SIX_MEAL_PLANS,
  FOOD_CATALOG,
  type FoodCatalogItem,
} from '../data/foods.ts';
import { calculateSafeCalorieTarget } from '../data/initialState.ts';
import {
  MEAL_SLOTS,
  type BodyMeasurementEntry,
  type DietaryApproach,
  type MealType,
  type NutritionEntry,
  type ProgressPhotoEntry,
  type RoutePoint,
} from '../shared/types.ts';
import type { useFitPlannerStore } from '../hooks/useFitPlannerStore.ts';
import { DualBarChart, ProgressRing, WeightLineChart } from './Charts.tsx';
import { MalePhysique3D } from './MalePhysique3D.tsx';

type Store = ReturnType<typeof useFitPlannerStore>;

interface ProgressHubProps {
  store: Store;
  initialSubTab?: string;
}

type ProgressSubTab = 'transformation' | 'muscles' | 'nutrition' | 'walking' | 'recovery';

const GpsRouteMap: React.FC<{ points: RoutePoint[]; active: boolean }> = ({ points, active }) => {
  if (points.length === 0) {
    return (
      <div className="h-52 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/60 flex flex-col items-center justify-center text-center p-4 gap-2">
        <MapPin className="w-6 h-6 text-slate-400" />
        <p className="text-xs text-slate-500 dark:text-slate-400 max-w-xs">
          {active
            ? 'Waiting for GPS coordinates from your browser geolocation sensor...'
            : 'Enable GPS Route Tracking and start a walk to plot your real-world coordinate path.'}
        </p>
      </div>
    );
  }

  const lats = points.map((p) => p.lat);
  const lngs = points.map((p) => p.lng);
  const minLat = Math.min(...lats);
  const maxLat = Math.max(...lats);
  const minLng = Math.min(...lngs);
  const maxLng = Math.max(...lngs);
  const latSpan = Math.max(0.0005, maxLat - minLat);
  const lngSpan = Math.max(0.0005, maxLng - minLng);

  const W = 400;
  const H = 200;
  const PAD = 24;

  const project = (p: RoutePoint): [number, number] => {
    const x = PAD + ((p.lng - minLng) / lngSpan) * (W - PAD * 2);
    const y = H - PAD - ((p.lat - minLat) / latSpan) * (H - PAD * 2);
    return [x, y];
  };

  const projected = points.map(project);
  const pathStr = projected
    .map(([x, y], i) => `${i === 0 ? 'M' : 'L'} ${x.toFixed(1)} ${y.toFixed(1)}`)
    .join(' ');
  const start = projected[0];
  const end = projected[projected.length - 1];

  return (
    <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 p-3 space-y-2">
      <div className="flex items-center justify-between text-[11px] font-mono tabular-nums text-slate-500 dark:text-slate-400">
        <span>
          Start: {points[0].lat.toFixed(4)}, {points[0].lng.toFixed(4)}
        </span>
        <span>{points.length} GPS pts</span>
      </div>
      <svg
        viewBox={`0 0 ${W} ${H}`}
        className="w-full h-44 rounded-lg bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800"
      >
        {[0.25, 0.5, 0.75].map((t) => (
          <g key={t} stroke="currentColor" strokeOpacity="0.06" className="text-slate-500">
            <line x1={0} y1={H * t} x2={W} y2={H * t} />
            <line x1={W * t} y1={0} x2={W * t} y2={H} />
          </g>
        ))}
        <path
          d={pathStr}
          fill="none"
          stroke="#10B981"
          strokeWidth="3.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <circle cx={start[0]} cy={start[1]} r="5" fill="#0F172A" stroke="#fff" strokeWidth="2" />
        <circle cx={end[0]} cy={end[1]} r="6" fill="#10B981" stroke="#fff" strokeWidth="2" />
      </svg>
    </div>
  );
};

function haversineMeters(a: RoutePoint, b: RoutePoint): number {
  const R = 6371000;
  const dLat = ((b.lat - a.lat) * Math.PI) / 180;
  const dLng = ((b.lng - a.lng) * Math.PI) / 180;
  const lat1 = (a.lat * Math.PI) / 180;
  const lat2 = (b.lat * Math.PI) / 180;
  const h =
    Math.sin(dLat / 2) ** 2 + Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.atan2(Math.sqrt(h), Math.sqrt(1 - h));
}

async function compressImageToDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Could not read selected image file.'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Invalid image format.'));
      img.onload = () => {
        const maxW = 480;
        const scale = img.width > maxW ? maxW / img.width : 1;
        const w = Math.max(1, Math.round(img.width * scale));
        const h = Math.max(1, Math.round(img.height * scale));
        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(String(reader.result));
          return;
        }
        ctx.drawImage(img, 0, 0, w, h);
        resolve(canvas.toDataURL('image/jpeg', 0.72));
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}

export const ProgressHub: React.FC<ProgressHubProps> = ({ store, initialSubTab }) => {
  const {
    state,
    derived,
    updateProfile,
    updateAssessment,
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
  } = store;

  const parseSubTab = (val?: string): ProgressSubTab => {
    if (val === 'analytics') return 'muscles';
    if (
      val === 'transformation' ||
      val === 'muscles' ||
      val === 'nutrition' ||
      val === 'walking' ||
      val === 'recovery'
    ) {
      return val;
    }
    return 'transformation';
  };

  const [subTab, setSubTab] = useState<ProgressSubTab>(() => parseSubTab(initialSubTab));

  useEffect(() => {
    if (initialSubTab) {
      setSubTab(parseSubTab(initialSubTab));
    }
  }, [initialSubTab]);

  const isImperial = state.profile.unitSystem === 'imperial';
  const fmtWeight = (kg: number) =>
    isImperial ? `${(kg * 2.20462).toFixed(1)} lb` : `${kg.toFixed(1)} kg`;

  // --- BODY TRANSFORMATION DASHBOARD (MEASUREMENTS + OPTIONAL 3D + PHOTOS) ---
  const latestBm = derived.latestMeasurement;
  const baselineBm = derived.baselineMeasurement;

  const [show3DPhysique, setShow3DPhysique] = useState(false);
  const [mWeight, setMWeight] = useState(() =>
    String(latestBm?.weightKg ?? state.profile.currentWeightKg)
  );
  const [mWaist, setMWaist] = useState(() => String(latestBm?.waistCm ?? 84));
  const [mHip, setMHip] = useState(() =>
    String(latestBm?.hipCm ?? state.profile.assessment.hipCm ?? 95)
  );
  const [mChest, setMChest] = useState(() => String(latestBm?.chestCm ?? 100));
  const [mShoulder, setMShoulder] = useState(() => String(latestBm?.shoulderCm ?? 116));
  const [mArm, setMArm] = useState(() => String(latestBm?.armCm ?? 36));
  const [mThigh, setMThigh] = useState(() => String(latestBm?.thighCm ?? 56));
  const [mNeckCm, setMNeckCm] = useState('38');
  const [mBfMeasured, setMBfMeasured] = useState('');
  const [measurementFeedback, setMeasurementFeedback] = useState<string | null>(null);

  const [photoAngle, setPhotoAngle] = useState<ProgressPhotoEntry['angle']>('front');
  const [photoNote, setPhotoNote] = useState('');
  const [photoFeedback, setPhotoFeedback] = useState<string | null>(null);

  const handleSaveMeasurement = (e: React.FormEvent) => {
    e.preventDefault();
    const w = Math.max(30, parseFloat(mWeight) || state.profile.currentWeightKg);
    const waist = Math.max(50, parseFloat(mWaist) || 84);
    const hip = Math.max(60, parseFloat(mHip) || 95);
    const chest = Math.max(60, parseFloat(mChest) || 100);
    const shoulder = Math.max(70, parseFloat(mShoulder) || 116);
    const arm = Math.max(20, parseFloat(mArm) || 35);
    const thigh = Math.max(35, parseFloat(mThigh) || 55);
    const neck = Math.max(25, parseFloat(mNeckCm) || 38);
    const manualBf = parseFloat(mBfMeasured);

    let estimatedBodyFatPct: number | undefined;
    let bodyFatMethod: BodyMeasurementEntry['bodyFatMethod'] = 'none';

    if (Number.isFinite(manualBf) && manualBf >= 4 && manualBf <= 60) {
      estimatedBodyFatPct = +manualBf.toFixed(1);
      bodyFatMethod = 'measured_caliper_dexa';
    } else if (state.profile.heightCm > 100 && waist > neck) {
      // Clear US Navy Circumference Estimate (always marked as estimate)
      const h = state.profile.heightCm;
      const bfEst =
        495 / (1.0324 - 0.19077 * Math.log10(waist - neck) + 0.15456 * Math.log10(h)) - 450;
      if (Number.isFinite(bfEst) && bfEst >= 5 && bfEst <= 55) {
        estimatedBodyFatPct = +bfEst.toFixed(1);
        bodyFatMethod = 'navy_estimate';
      }
    }

    logBodyMeasurement({
      id: `bm_${Date.now()}`,
      date: derived.today,
      weightKg: +w.toFixed(1),
      waistCm: +waist.toFixed(1),
      hipCm: +hip.toFixed(1),
      chestCm: +chest.toFixed(1),
      shoulderCm: +shoulder.toFixed(1),
      armCm: +arm.toFixed(1),
      thighCm: +thigh.toFixed(1),
      estimatedBodyFatPct,
      bodyFatMethod,
      updatedAt: new Date().toISOString(),
    });
    logWeight({
      id: `wt_bm_${Date.now()}`,
      date: derived.today,
      weightKg: +w.toFixed(1),
      bodyFatPct: bodyFatMethod === 'measured_caliper_dexa' ? estimatedBodyFatPct : undefined,
      source: 'manual',
      updatedAt: new Date().toISOString(),
    });
    setMeasurementFeedback(
      `Saved recorded measurements for ${derived.today}${
        bodyFatMethod === 'navy_estimate'
          ? ` (Navy Body Fat Est.: ~${estimatedBodyFatPct}%)`
          : bodyFatMethod === 'measured_caliper_dexa'
          ? ` (Measured Body Fat: ${estimatedBodyFatPct}%)`
          : ''
      }.`
    );
  };

  const handlePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const dataUrl = await compressImageToDataUrl(file);
      addProgressPhoto({
        id: `photo_${Date.now()}`,
        date: derived.today,
        angle: photoAngle,
        stageNumber: state.profile.assessment.currentTransformationStage,
        dataUrl,
        note: photoNote.trim() || undefined,
        updatedAt: new Date().toISOString(),
      });
      setPhotoNote('');
      setPhotoFeedback('Progress photo saved locally (synced when signed in).');
    } catch (err) {
      setPhotoFeedback(err instanceof Error ? err.message : 'Unable to process photo.');
    } finally {
      e.target.value = '';
    }
  };

  // --- 11-MUSCLE PROGRESSION ANALYTICS & WEIGHT INTELLIGENCE ---
  const [selectedMuscleIdx, setSelectedMuscleIdx] = useState(0);
  const [muscleTimeframe, setMuscleTimeframe] = useState<'weekly' | 'monthly'>('weekly');
  const activeMuscleProg =
    derived.muscleProgressions[selectedMuscleIdx] ?? derived.muscleProgressions[0];

  const [aiReportPeriod, setAiReportPeriod] = useState<'weekly' | 'monthly'>('weekly');
  const [aiReportText, setAiReportText] = useState<string | null>(null);
  const [aiReportLoading, setAiReportLoading] = useState(false);
  const [aiReportError, setAiReportError] = useState<string | null>(null);

  const [newWeightVal, setNewWeightVal] = useState(() =>
    isImperial
      ? (state.profile.currentWeightKg * 2.20462).toFixed(1)
      : state.profile.currentWeightKg.toFixed(1)
  );
  const [newBodyFatVal, setNewBodyFatVal] = useState('');

  const calorieCalc = useMemo(() => calculateSafeCalorieTarget(state.profile), [state.profile]);

  const remainingKgToGoal = +(state.profile.currentWeightKg - state.profile.targetWeightKg).toFixed(1);
  const weeksToTarget =
    Math.abs(state.profile.weeklyWeightDeltaKg) > 0.05 &&
    remainingKgToGoal * state.profile.weeklyWeightDeltaKg < 0
      ? Math.ceil(Math.abs(remainingKgToGoal / state.profile.weeklyWeightDeltaKg))
      : null;

  const projectedTargetDate = useMemo(() => {
    if (!weeksToTarget) return null;
    const d = new Date();
    d.setDate(d.getDate() + weeksToTarget * 7);
    return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
  }, [weeksToTarget]);

  const handleGenerateReport = async () => {
    setAiReportLoading(true);
    setAiReportError(null);
    try {
      const res = await fetch('/api/coach/report', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          period: aiReportPeriod,
          summary: {
            goal: state.profile.goal,
            assessment: state.profile.assessment,
            currentWeightKg: state.profile.currentWeightKg,
            targetWeightKg: state.profile.targetWeightKg,
            dailyCalorieTarget: state.profile.dailyCalorieTarget,
            overallStrengthGainPct: derived.overallStrengthGainPct,
            latestMeasurement: derived.latestMeasurement,
            weeklyDays: derived.weeklyDays,
            personalRecords: derived.personalRecords.slice(0, 6),
            recoveryLogs: state.recoveryLogs.slice(0, 5),
          },
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to generate report');
      setAiReportText(data.report);
    } catch (err) {
      setAiReportError(err instanceof Error ? err.message : 'Unable to reach AI Coach');
    } finally {
      setAiReportLoading(false);
    }
  };

  // --- 6-MEAL NEPAL NUTRITION SYSTEM ---
  const [foodSearch, setFoodSearch] = useState('');
  const [foodApproachFilter, setFoodApproachFilter] = useState<'all' | DietaryApproach>('all');
  const [nepalOnlyFilter, setNepalOnlyFilter] = useState(false);
  const [barcodeInput, setBarcodeInput] = useState('');
  const [selectedMealType, setSelectedMealType] = useState<MealType>('lunch');
  const [selectedFood, setSelectedFood] = useState<FoodCatalogItem>(FOOD_CATALOG[0]);
  const [portionGrams, setPortionGrams] = useState<number>(FOOD_CATALOG[0].defaultGrams);
  const [customFoodName, setCustomFoodName] = useState('');
  const [customFoodKcal, setCustomFoodKcal] = useState('320');
  const [customFoodProtein, setCustomFoodProtein] = useState('25');
  const [customFoodCarbs, setCustomFoodCarbs] = useState('30');
  const [customFoodFat, setCustomFoodFat] = useState('10');
  const [customFoodFiber, setCustomFoodFiber] = useState('4');
  const [barcodeFeedback, setBarcodeFeedback] = useState<string | null>(null);
  const [favoriteNameInput, setFavoriteNameInput] = useState('');

  const filteredFoods = useMemo(() => {
    const q = foodSearch.trim().toLowerCase();
    return FOOD_CATALOG.filter((f) => {
      if (nepalOnlyFilter && !f.nepalCommon) return false;
      if (foodApproachFilter !== 'all' && !f.dietaryTags.includes(foodApproachFilter)) {
        return false;
      }
      if (!q) return true;
      return (
        f.name.toLowerCase().includes(q) ||
        f.category.toLowerCase().includes(q) ||
        (f.brand && f.brand.toLowerCase().includes(q)) ||
        (f.barcode && f.barcode.includes(q))
      );
    });
  }, [foodSearch, foodApproachFilter, nepalOnlyFilter]);

  const lookupBarcode = (code: string) => {
    const clean = code.trim();
    const match = FOOD_CATALOG.find((f) => f.barcode === clean);
    if (match) {
      setSelectedFood(match);
      setPortionGrams(match.defaultGrams);
      setBarcodeFeedback(`Matched barcode ${clean}: ${match.name}`);
    } else {
      setBarcodeFeedback(`No packaged match for barcode "${clean}" — log custom food below.`);
    }
  };

  const calculatedMacros = useMemo(() => {
    const factor = Math.max(0, portionGrams) / 100;
    return {
      kcal: Math.round(selectedFood.kcalPer100g * factor),
      protein: +(selectedFood.proteinPer100g * factor).toFixed(1),
      carbs: +(selectedFood.carbsPer100g * factor).toFixed(1),
      fat: +(selectedFood.fatPer100g * factor).toFixed(1),
      fiber: +(selectedFood.fiberPer100g * factor).toFixed(1),
    };
  }, [selectedFood, portionGrams]);

  const handleAddSelectedFood = () => {
    addNutritionEntry({
      id: `nut_${Date.now()}_${Math.random()}`,
      date: derived.today,
      mealType: selectedMealType,
      foodName: selectedFood.name,
      brand: selectedFood.brand,
      barcode: selectedFood.barcode,
      servingGrams: portionGrams,
      caloriesKcal: calculatedMacros.kcal,
      proteinG: calculatedMacros.protein,
      carbsG: calculatedMacros.carbs,
      fatG: calculatedMacros.fat,
      fiberG: calculatedMacros.fiber,
      isEstimated: true,
      source: selectedFood.barcode ? 'barcode' : 'database',
      updatedAt: new Date().toISOString(),
    });
  };

  const handleAddCustomFood = (e: React.FormEvent) => {
    e.preventDefault();
    if (!customFoodName.trim()) return;
    addNutritionEntry({
      id: `nut_${Date.now()}`,
      date: derived.today,
      mealType: selectedMealType,
      foodName: customFoodName.trim(),
      servingGrams: 100,
      caloriesKcal: Math.max(0, Number(customFoodKcal) || 0),
      proteinG: Math.max(0, Number(customFoodProtein) || 0),
      carbsG: Math.max(0, Number(customFoodCarbs) || 0),
      fatG: Math.max(0, Number(customFoodFat) || 0),
      fiberG: Math.max(0, Number(customFoodFiber) || 0),
      isEstimated: true,
      source: 'custom',
      updatedAt: new Date().toISOString(),
    });
    setCustomFoodName('');
  };

  const applySixMealPlan = (approach: DietaryApproach, replaceExisting = true) => {
    const plan =
      AESTHETIC_SIX_MEAL_PLANS.find((p) => p.approach === approach) ??
      AESTHETIC_SIX_MEAL_PLANS[0];
    updateAssessment({ dietaryApproach: approach }, false);
    const nowIso = new Date().toISOString();
    const entries: NutritionEntry[] = [];
    plan.items.forEach((item, idx) => {
      const food = FOOD_CATALOG.find((f) => f.id === item.foodId);
      if (!food) return;
      const factor = item.grams / 100;
      entries.push({
        id: `nut_plan_${Date.now()}_${idx}`,
        date: derived.today,
        mealType: item.mealType,
        foodName: food.name,
        brand: food.brand,
        servingGrams: item.grams,
        caloriesKcal: Math.round(food.kcalPer100g * factor),
        proteinG: +(food.proteinPer100g * factor).toFixed(1),
        carbsG: +(food.carbsPer100g * factor).toFixed(1),
        fatG: +(food.fatPer100g * factor).toFixed(1),
        fiberG: +(food.fiberPer100g * factor).toFixed(1),
        isEstimated: true,
        source: 'database',
        updatedAt: nowIso,
      });
    });

    if (replaceExisting) {
      replaceDayNutrition(derived.today, entries);
    } else {
      entries.forEach((e) => addNutritionEntry(e));
    }
  };

  const logFavoriteMealToSlot = (favId: string) => {
    const fav = state.favoriteMeals.find((m) => m.id === favId);
    if (!fav) return;
    fav.items.forEach((item, idx) => {
      const food = FOOD_CATALOG.find((f) => f.id === item.foodId);
      if (!food) return;
      const factor = item.grams / 100;
      addNutritionEntry({
        id: `nut_fav_${Date.now()}_${idx}`,
        date: derived.today,
        mealType: fav.mealType,
        foodName: food.name,
        brand: food.brand,
        servingGrams: item.grams,
        caloriesKcal: Math.round(food.kcalPer100g * factor),
        proteinG: +(food.proteinPer100g * factor).toFixed(1),
        carbsG: +(food.carbsPer100g * factor).toFixed(1),
        fatG: +(food.fatPer100g * factor).toFixed(1),
        fiberG: +(food.fiberPer100g * factor).toFixed(1),
        isEstimated: true,
        source: 'database',
        updatedAt: new Date().toISOString(),
      });
    });
  };

  const handleSaveSelectionAsFavorite = (e: React.FormEvent) => {
    e.preventDefault();
    const label = favoriteNameInput.trim() || `${selectedFood.name} (${portionGrams}g)`;
    saveFavoriteMeal({
      id: `fav_${Date.now()}`,
      name: label,
      mealType: selectedMealType,
      dietaryApproach: state.profile.assessment.dietaryApproach,
      items: [{ foodId: selectedFood.id, grams: Math.max(10, portionGrams) }],
      updatedAt: new Date().toISOString(),
    });
    setFavoriteNameInput('');
  };

  const todayMeals = useMemo(() => {
    const todayEntries = state.nutrition.filter((n) => n.date === derived.today && !n.deleted);
    return MEAL_SLOTS.map((slot) => ({
      ...slot,
      entries: todayEntries.filter((e) => e.mealType === slot.id),
    }));
  }, [state.nutrition, derived.today]);

  // --- WALKING & GPS TRACKER ---
  const [walkState, setWalkState] = useState<'idle' | 'active' | 'paused'>('idle');
  const [walkStartedAt, setWalkStartedAt] = useState<string | null>(null);
  const [walkDurationSec, setWalkDurationSec] = useState(0);
  const [walkSteps, setWalkSteps] = useState(0);
  const [walkDistMeters, setWalkDistMeters] = useState(0);
  const [gpsEnabled, setGpsEnabled] = useState(false);
  const [gpsStatus, setGpsStatus] = useState<string | null>(null);
  const [routePoints, setRoutePoints] = useState<RoutePoint[]>([]);
  const [inspectedWalkId, setInspectedWalkId] = useState<string | null>(
    state.walkingSessions.find((w) => w.routePoints.length > 0)?.id ?? null
  );
  const [manualWalkSteps, setManualWalkSteps] = useState('2500');
  const geoWatchIdRef = useRef<number | null>(null);
  const lastStepEventRef = useRef<number>(0);

  useEffect(() => {
    if (walkState !== 'active') return;
    const interval = window.setInterval(() => {
      setWalkDurationSec((s) => s + 1);
    }, 1000);

    const onMotion = (e: DeviceMotionEvent) => {
      const acc = e.accelerationIncludingGravity;
      if (!acc) return;
      const mag = Math.sqrt((acc.x || 0) ** 2 + (acc.y || 0) ** 2 + (acc.z || 0) ** 2);
      const now = Date.now();
      if (mag > 12.6 && now - lastStepEventRef.current > 360) {
        lastStepEventRef.current = now;
        setWalkSteps((st) => st + 1);
        setWalkDistMeters((d) => +(d + 0.76).toFixed(2));
      }
    };

    window.addEventListener('devicemotion', onMotion);
    return () => {
      window.clearInterval(interval);
      window.removeEventListener('devicemotion', onMotion);
    };
  }, [walkState]);

  useEffect(() => {
    if (walkState !== 'active' || !gpsEnabled) {
      if (geoWatchIdRef.current !== null && navigator.geolocation) {
        navigator.geolocation.clearWatch(geoWatchIdRef.current);
        geoWatchIdRef.current = null;
      }
      return;
    }

    if (!('geolocation' in navigator)) {
      setGpsStatus('Geolocation API is not supported on this browser.');
      return;
    }

    setGpsStatus('Acquiring GPS lock...');
    geoWatchIdRef.current = navigator.geolocation.watchPosition(
      (pos) => {
        const pt: RoutePoint = {
          lat: pos.coords.latitude,
          lng: pos.coords.longitude,
          timestamp: new Date(pos.timestamp).toISOString(),
          speedMps: pos.coords.speed ?? undefined,
        };
        setGpsStatus(`GPS active · ±${Math.round(pos.coords.accuracy)}m accuracy`);
        setRoutePoints((prev) => {
          if (prev.length === 0) return [pt];
          const last = prev[prev.length - 1];
          const delta = haversineMeters(last, pt);
          if (delta < 3) return prev;
          setWalkDistMeters((d) => +(d + delta).toFixed(1));
          const estStepsFromGps = Math.round(delta / 0.76);
          setWalkSteps((st) => st + estStepsFromGps);
          return [...prev, pt];
        });
      },
      (err) => {
        setGpsStatus(`GPS unavailable: ${err.message}`);
      },
      { enableHighAccuracy: true, maximumAge: 3000, timeout: 10000 }
    );

    return () => {
      if (geoWatchIdRef.current !== null && navigator.geolocation) {
        navigator.geolocation.clearWatch(geoWatchIdRef.current);
        geoWatchIdRef.current = null;
      }
    };
  }, [walkState, gpsEnabled]);

  const startWalk = () => {
    setWalkStartedAt(new Date().toISOString());
    setWalkDurationSec(0);
    setWalkSteps(0);
    setWalkDistMeters(0);
    setRoutePoints([]);
    setWalkState('active');
  };

  const stopAndSaveWalk = () => {
    if (walkDurationSec < 5 && walkSteps === 0) {
      setWalkState('idle');
      return;
    }
    const finalDist = walkDistMeters > 0 ? Math.round(walkDistMeters) : Math.round(walkSteps * 0.76);
    const estKcal = Math.round(walkSteps * 0.04);
    const id = `walk_${Date.now()}`;
    addWalkingSession({
      id,
      date: derived.today,
      startedAt: walkStartedAt || new Date().toISOString(),
      endedAt: new Date().toISOString(),
      durationSeconds: Math.max(1, walkDurationSec),
      steps: walkSteps,
      distanceMeters: finalDist,
      estimatedKcal: estKcal,
      gpsEnabled,
      routePoints,
      stepSource: 'sensor',
      updatedAt: new Date().toISOString(),
    });
    setWalkState('idle');
    if (routePoints.length > 0) setInspectedWalkId(id);
  };

  // --- RECOVERY STATE (WITH FATIGUE FLAG & JOINT PAIN TRACKING) ---
  const [sleepInput, setSleepInput] = useState(
    String(derived.todayRecovery?.sleepHours ?? 7.5)
  );
  const [sorenessInput, setSorenessInput] = useState<1 | 2 | 3 | 4 | 5>(
    derived.todayRecovery?.sorenessLevel ?? 2
  );
  const [restDayInput, setRestDayInput] = useState(
    derived.todayRecovery?.restDay ?? false
  );
  const [mobilityMinInput, setMobilityMinInput] = useState(
    String(derived.todayRecovery?.mobilityMinutes ?? 15)
  );
  const [fatigueFlagInput, setFatigueFlagInput] = useState(
    derived.todayRecovery?.fatigueFlag ?? false
  );
  const [jointPainInput, setJointPainInput] = useState(
    derived.todayRecovery?.jointPainArea ?? ''
  );

  const handleSaveRecovery = (e: React.FormEvent) => {
    e.preventDefault();
    const sleep = Math.max(0, Math.min(16, parseFloat(sleepInput) || 7));
    const mob = Math.max(0, parseInt(mobilityMinInput, 10) || 0);
    const readiness = Math.max(
      25,
      Math.min(
        100,
        Math.round(
          sleep * 9 +
            (6 - sorenessInput) * 6 +
            (restDayInput ? 6 : 0) -
            (fatigueFlagInput ? 12 : 0)
        )
      )
    );
    saveRecoveryLog({
      date: derived.today,
      sleepHours: +sleep.toFixed(1),
      sleepSource: 'manual',
      sorenessLevel: sorenessInput,
      readinessScore: readiness,
      restDay: restDayInput,
      stretchingCompleted: mob >= 10,
      mobilityMinutes: mob,
      fatigueFlag: fatigueFlagInput,
      jointPainArea: jointPainInput.trim() || undefined,
      updatedAt: new Date().toISOString(),
    });
  };

  const inspectedWalk = state.walkingSessions.find((w) => w.id === inspectedWalkId) ?? null;

  const activePhotos = state.progressPhotos.filter((p) => !p.deleted);

  return (
    <div className="space-y-6">
      {/* Sub-navigation */}
      <div className="inline-flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 overflow-x-auto max-w-full">
        {[
          { id: 'transformation', label: 'Transformation' },
          { id: 'muscles', label: '11-Muscle Strength' },
          { id: 'nutrition', label: '6-Meal Nepal Diet' },
          { id: 'walking', label: 'Walking & GPS' },
          { id: 'recovery', label: 'Recovery & Sleep' },
        ].map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setSubTab(tab.id as ProgressSubTab)}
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

      {/* TAB 1: BODY TRANSFORMATION DASHBOARD + MEASUREMENTS + OPTIONAL 3D + PHOTOS */}
      {subTab === 'transformation' && (
        <div className="space-y-6">
          {/* Transformation KPI Bar */}
          <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-6 gap-3">
            {[
              {
                label: 'Current / Target',
                value: `${fmtWeight(state.profile.currentWeightKg)} / ${fmtWeight(
                  state.profile.targetWeightKg
                )}`,
              },
              {
                label: 'Waist Change',
                value:
                  latestBm && baselineBm
                    ? `${(latestBm.waistCm - baselineBm.waistCm).toFixed(1)} cm`
                    : `${latestBm?.waistCm ?? '—'} cm`,
              },
              {
                label: 'Shoulder Width',
                value: `${latestBm?.shoulderCm ?? '—'} cm`,
              },
              {
                label: 'Arm / Chest',
                value: `${latestBm?.armCm ?? '—'} / ${latestBm?.chestCm ?? '—'} cm`,
              },
              {
                label: 'Workout Consistency',
                value: `${derived.workoutCompletionPct}%`,
              },
              {
                label: 'Nutrition Adherence',
                value: `${derived.nutritionConsistencyPct}%`,
              },
            ].map((item) => (
              <div
                key={item.label}
                className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 space-y-1"
              >
                <p className="text-xs text-slate-500 dark:text-slate-400">{item.label}</p>
                <p className="text-base font-bold font-mono tabular-nums text-slate-900 dark:text-slate-100">
                  {item.value}
                </p>
              </div>
            ))}
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* Body Measurements Check-In Form */}
            <form
              onSubmit={handleSaveMeasurement}
              className="lg:col-span-5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-4"
            >
              <div>
                <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100 inline-flex items-center gap-2">
                  <Ruler className="w-4 h-4 text-emerald-600" />
                  Recorded Body Measurements
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Tape measurements track waist reduction alongside shoulder, chest, arm, and thigh growth.
                </p>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-xs">
                {[
                  { label: 'Weight (kg)', val: mWeight, set: setMWeight },
                  { label: 'Waist (cm)', val: mWaist, set: setMWaist },
                  { label: 'Hip (cm)', val: mHip, set: setMHip },
                  { label: 'Chest (cm)', val: mChest, set: setMChest },
                  { label: 'Shoulder (cm)', val: mShoulder, set: setMShoulder },
                  { label: 'Arm (cm)', val: mArm, set: setMArm },
                  { label: 'Thigh (cm)', val: mThigh, set: setMThigh },
                  { label: 'Neck (cm)', val: mNeckCm, set: setMNeckCm },
                ].map((f) => (
                  <label key={f.label} className="text-slate-600 dark:text-slate-300">
                    {f.label}
                    <input
                      type="number"
                      step="0.1"
                      value={f.val}
                      onChange={(e) => f.set(e.target.value)}
                      className="mt-1 w-full h-10 px-2.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 font-mono tabular-nums text-sm"
                    />
                  </label>
                ))}
                <label className="text-slate-600 dark:text-slate-300">
                  Measured BF%
                  <input
                    type="number"
                    step="0.1"
                    placeholder="Optional"
                    value={mBfMeasured}
                    onChange={(e) => setMBfMeasured(e.target.value)}
                    className="mt-1 w-full h-10 px-2.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 font-mono tabular-nums text-sm"
                  />
                </label>
              </div>

              {measurementFeedback && (
                <p className="text-xs text-emerald-700 dark:text-emerald-400">
                  {measurementFeedback}
                </p>
              )}

              <button
                type="submit"
                className="w-full min-h-[42px] rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold"
              >
                Save Measurements Check-In
              </button>

              {derived.activeMeasurements.length > 0 && (
                <div className="pt-3 border-t border-slate-100 dark:border-slate-800 space-y-1.5 text-xs">
                  <p className="font-semibold text-slate-700 dark:text-slate-300">
                    Measurement History ({derived.activeMeasurements.length} logs)
                  </p>
                  <div className="divide-y divide-slate-100 dark:divide-slate-800 max-h-40 overflow-y-auto">
                    {[...derived.activeMeasurements].reverse().map((m) => (
                      <div
                        key={m.id}
                        className="py-1.5 flex items-center justify-between font-mono tabular-nums text-[11px] text-slate-600 dark:text-slate-300"
                      >
                        <span>
                          {m.date} · {m.weightKg}kg · W {m.waistCm}cm · S {m.shoulderCm}cm
                        </span>
                        <span className="text-slate-500">
                          {m.bodyFatMethod === 'measured_caliper_dexa'
                            ? `BF ${m.estimatedBodyFatPct}% (meas.)`
                            : m.bodyFatMethod === 'navy_estimate'
                            ? `~${m.estimatedBodyFatPct}% (Navy est.)`
                            : `C ${m.chestCm} / A ${m.armCm}`}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </form>

            {/* Optional Interactive 3D Male Physique Visualization + Progress Photos */}
            <div className="lg:col-span-7 space-y-6">
              <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                      Optional 3D Male Physique Proportion Preview
                    </h2>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      Scaled strictly from your recorded shoulder, chest, waist, arm, and thigh measurements (illustrative visualization, not a sensor body scan).
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setShow3DPhysique((v) => !v)}
                    className={`min-h-[40px] px-4 rounded-xl text-xs font-semibold whitespace-nowrap ${
                      show3DPhysique
                        ? 'bg-slate-900 dark:bg-slate-700 text-white'
                        : 'bg-emerald-600 hover:bg-emerald-700 text-white'
                    }`}
                  >
                    {show3DPhysique ? 'Hide 3D Model' : 'Load 3D Physique Preview'}
                  </button>
                </div>

                {show3DPhysique && latestBm && (
                  <MalePhysique3D current={latestBm} baseline={baselineBm} />
                )}
              </div>

              {/* Progress Photos Upload & Before/After Comparison */}
              <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100 inline-flex items-center gap-2">
                      <Camera className="w-4 h-4 text-emerald-600" />
                      Progress Photos (Before & After Comparison)
                    </h2>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      Upload photos stored locally & synced privately to compare transformation stages.
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2 text-xs">
                  <select
                    value={photoAngle}
                    onChange={(e) =>
                      setPhotoAngle(e.target.value as ProgressPhotoEntry['angle'])
                    }
                    className="h-10 px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
                  >
                    <option value="front">Front Pose</option>
                    <option value="side">Side Pose</option>
                    <option value="back">Back / V-Taper</option>
                  </select>
                  <input
                    type="text"
                    value={photoNote}
                    onChange={(e) => setPhotoNote(e.target.value)}
                    placeholder="Optional note (e.g., Week 8 morning)"
                    className="flex-1 min-w-[160px] h-10 px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
                  />
                  <label className="min-h-[40px] px-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-semibold inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap">
                    <Plus className="w-4 h-4" />
                    Upload Photo
                    <input
                      type="file"
                      accept="image/*"
                      onChange={handlePhotoUpload}
                      className="hidden"
                    />
                  </label>
                </div>

                {photoFeedback && (
                  <p className="text-xs text-emerald-700 dark:text-emerald-400">
                    {photoFeedback}
                  </p>
                )}

                {activePhotos.length === 0 ? (
                  <p className="text-xs text-slate-500 py-4 text-center border border-dashed border-slate-200 dark:border-slate-800 rounded-xl">
                    No progress photos uploaded yet. Upload your baseline front/side/back check-in above.
                  </p>
                ) : (
                  <div className="space-y-4">
                    {activePhotos.length >= 2 && (
                      <div className="rounded-xl bg-slate-50 dark:bg-slate-800/50 p-3 space-y-2">
                        <p className="text-xs font-semibold text-slate-900 dark:text-slate-100">
                          Side-by-Side Before &amp; After Comparison
                        </p>
                        <div className="grid grid-cols-2 gap-3">
                          {[activePhotos[activePhotos.length - 1], activePhotos[0]].map(
                            (comp, idx) => (
                              <div key={comp.id} className="space-y-1">
                                <p className="text-[11px] font-mono text-slate-500">
                                  {idx === 0 ? 'Baseline' : 'Latest'} · {comp.date} (S{comp.stageNumber})
                                </p>
                                <img
                                  src={comp.dataUrl}
                                  alt={`${idx === 0 ? 'Baseline' : 'Latest'} comparison`}
                                  className="w-full h-44 object-cover rounded-lg border border-slate-200 dark:border-slate-700"
                                />
                              </div>
                            )
                          )}
                        </div>
                      </div>
                    )}

                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                      {activePhotos.map((photo) => (
                        <div
                          key={photo.id}
                          className="rounded-xl border border-slate-200 dark:border-slate-800 overflow-hidden bg-slate-50 dark:bg-slate-950"
                        >
                          <img
                            src={photo.dataUrl}
                            alt={`${photo.angle} progress on ${photo.date}`}
                            className="w-full h-40 object-cover"
                          />
                          <div className="p-2.5 flex items-center justify-between gap-2 text-xs">
                            <div className="min-w-0">
                              <p className="font-semibold capitalize text-slate-900 dark:text-slate-100 truncate">
                                {photo.angle} · Stage {photo.stageNumber}
                              </p>
                              <p className="text-[11px] font-mono tabular-nums text-slate-500">
                                {photo.date}
                              </p>
                            </div>
                            <button
                              type="button"
                              onClick={() => deleteProgressPhoto(photo.id)}
                              aria-label="Delete photo"
                              className="text-slate-400 hover:text-red-500 p-1"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              {/* Monthly Transformation Report Summary */}
              <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-3 text-xs">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                      Monthly Transformation Report
                    </h2>
                    <p className="text-slate-500 dark:text-slate-400">
                      Aggregated weight, tape proportions, strength gains &amp; adherence · Non-diagnostic summary
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => store.exportBackupJson()}
                    className="min-h-[36px] px-3 rounded-lg border border-slate-200 dark:border-slate-700 font-semibold hover:bg-slate-50 dark:hover:bg-slate-800"
                  >
                    Export Report JSON
                  </button>
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 font-mono tabular-nums pt-2 border-t border-slate-100 dark:border-slate-800">
                  <div>
                    <span className="text-slate-500 font-sans">Weight Delta</span>
                    <p className="text-sm font-bold text-slate-900 dark:text-slate-100">
                      {(state.profile.currentWeightKg - state.profile.startingWeightKg).toFixed(1)} kg
                    </p>
                  </div>
                  <div>
                    <span className="text-slate-500 font-sans">Waist / Shoulder Delta</span>
                    <p className="text-sm font-bold text-slate-900 dark:text-slate-100">
                      {latestBm && baselineBm
                        ? `${(latestBm.waistCm - baselineBm.waistCm).toFixed(1)} / +${(
                            latestBm.shoulderCm - baselineBm.shoulderCm
                          ).toFixed(1)} cm`
                        : '—'}
                    </p>
                  </div>
                  <div>
                    <span className="text-slate-500 font-sans">Overall Strength</span>
                    <p className="text-sm font-bold text-emerald-700 dark:text-emerald-400">
                      {derived.overallStrengthGainPct >= 0 ? '+' : ''}
                      {derived.overallStrengthGainPct}%
                    </p>
                  </div>
                  <div>
                    <span className="text-slate-500 font-sans">Body Shape &amp; Class</span>
                    <p className="text-sm font-bold font-sans text-slate-900 dark:text-slate-100">
                      {derived.assessmentReport.classification.physiqueDescription} ·{' '}
                      {derived.assessmentReport.classification.bodyShape}
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: 11-MUSCLE PROGRESSION CHARTS & WEIGHT INTELLIGENCE */}
      {subTab === 'muscles' && (
        <div className="space-y-6">
          {/* How Much Stronger Banner & 11-Muscle Selector */}
          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-4">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100 inline-flex items-center gap-2">
                  <TrendingUp className="w-4 h-4 text-emerald-600" />
                  How Much Stronger You&apos;ve Become (11 Tracked Muscle Groups)
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Average multi-session strength gain:{' '}
                  <span className="font-mono font-bold text-emerald-700 dark:text-emerald-400">
                    {derived.overallStrengthGainPct >= 0 ? '+' : ''}
                    {derived.overallStrengthGainPct}%
                  </span>{' '}
                  across recorded resistance exercises.
                </p>
              </div>
              <div className="inline-flex rounded-xl border border-slate-200 dark:border-slate-700 p-0.5 text-xs">
                <button
                  type="button"
                  onClick={() => setMuscleTimeframe('weekly')}
                  className={`px-3 py-1.5 rounded-lg font-medium ${
                    muscleTimeframe === 'weekly'
                      ? 'bg-emerald-600 text-white'
                      : 'text-slate-600 dark:text-slate-300'
                  }`}
                >
                  Weekly Chart
                </button>
                <button
                  type="button"
                  onClick={() => setMuscleTimeframe('monthly')}
                  className={`px-3 py-1.5 rounded-lg font-medium ${
                    muscleTimeframe === 'monthly'
                      ? 'bg-emerald-600 text-white'
                      : 'text-slate-600 dark:text-slate-300'
                  }`}
                >
                  Monthly Chart
                </button>
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-6 gap-2.5">
              {derived.muscleProgressions.map((m, idx) => {
                const selected = idx === selectedMuscleIdx;
                return (
                  <button
                    key={m.muscle}
                    type="button"
                    onClick={() => setSelectedMuscleIdx(idx)}
                    className={`text-left rounded-xl border p-3 transition-colors space-y-1 ${
                      selected
                        ? 'border-emerald-600 bg-emerald-50/40 dark:bg-emerald-950/25'
                        : 'border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700'
                    }`}
                  >
                    <p className="text-xs font-semibold text-slate-900 dark:text-slate-100">
                      {m.muscle}
                    </p>
                    <p className="text-xs font-mono tabular-nums text-emerald-700 dark:text-emerald-400 font-bold">
                      {m.strengthGainKg >= 0 ? '+' : ''}
                      {m.strengthGainKg}kg ({m.strengthGainPct >= 0 ? '+' : ''}
                      {m.strengthGainPct}%)
                    </p>
                    <p className="text-[11px] font-mono tabular-nums text-slate-500">
                      Ready {m.readinessPct}% · {m.weeklySets} sets/wk
                    </p>
                  </button>
                );
              })}
            </div>

            {activeMuscleProg && (
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 pt-3 border-t border-slate-100 dark:border-slate-800 items-center">
                <div className="lg:col-span-4 space-y-2 text-xs">
                  <p className="text-sm font-bold text-slate-900 dark:text-slate-100">
                    {activeMuscleProg.muscle} Progression
                  </p>
                  <div className="grid grid-cols-2 gap-3 bg-slate-50 dark:bg-slate-800/60 p-3.5 rounded-xl font-mono tabular-nums">
                    <div>
                      <p className="text-slate-500">Est. 1RM Index</p>
                      <p className="text-sm font-bold text-slate-900 dark:text-slate-100">
                        {activeMuscleProg.strengthIndex1RmKg} kg
                      </p>
                    </div>
                    <div>
                      <p className="text-slate-500">Strength Gain</p>
                      <p className="text-sm font-bold text-emerald-700 dark:text-emerald-400">
                        +{activeMuscleProg.strengthGainKg} kg (+{activeMuscleProg.strengthGainPct}%)
                      </p>
                    </div>
                    <div>
                      <p className="text-slate-500">7-Day Volume</p>
                      <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                        {activeMuscleProg.weeklyVolumeKg.toLocaleString()} kg
                      </p>
                    </div>
                    <div>
                      <p className="text-slate-500">Recovery Status</p>
                      <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                        {activeMuscleProg.recoveryStatus}
                      </p>
                    </div>
                  </div>
                </div>

                <div className="lg:col-span-8">
                  <DualBarChart
                    data={(muscleTimeframe === 'weekly'
                      ? activeMuscleProg.weeklySeries
                      : activeMuscleProg.monthlySeries
                    ).map((b) => ({
                      label: b.label,
                      primary: b.volumeKg,
                    }))}
                    primaryLabel={`${activeMuscleProg.muscle} ${
                      muscleTimeframe === 'weekly' ? 'Weekly' : 'Monthly'
                    } Volume (kg)`}
                  />
                </div>
              </div>
            )}
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            {/* Weight Loss Intelligence Panel */}
            <div className="lg:col-span-5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-4">
              <div>
                <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                  Weight Management Intelligence
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Realistic projection with safe calorie floor protection
                </p>
              </div>

              <div className="grid grid-cols-3 gap-3 border-y border-slate-100 dark:border-slate-800 py-3 text-xs">
                <div>
                  <p className="text-slate-500">Starting</p>
                  <p className="font-bold font-mono tabular-nums text-sm text-slate-900 dark:text-slate-100">
                    {fmtWeight(state.profile.startingWeightKg)}
                  </p>
                </div>
                <div>
                  <p className="text-slate-500">Current</p>
                  <p className="font-bold font-mono tabular-nums text-sm text-emerald-700 dark:text-emerald-400">
                    {fmtWeight(state.profile.currentWeightKg)}
                  </p>
                </div>
                <div>
                  <p className="text-slate-500">Target</p>
                  <p className="font-bold font-mono tabular-nums text-sm text-slate-900 dark:text-slate-100">
                    {fmtWeight(state.profile.targetWeightKg)}
                  </p>
                </div>
              </div>

              <div className="space-y-2 text-xs">
                <div className="flex items-center justify-between">
                  <span className="text-slate-600 dark:text-slate-300">
                    Weekly Pace ({state.profile.weeklyWeightDeltaKg > 0 ? '+' : ''}
                    {state.profile.weeklyWeightDeltaKg} kg/wk)
                  </span>
                  <span className="font-mono tabular-nums font-semibold text-slate-900 dark:text-slate-100">
                    {calorieCalc.targetKcal} est. kcal/day
                  </span>
                </div>
                <input
                  type="range"
                  min={-0.7}
                  max={0.4}
                  step={0.1}
                  value={state.profile.weeklyWeightDeltaKg}
                  onChange={(e) =>
                    updateProfile({ weeklyWeightDeltaKg: parseFloat(e.target.value) }, true)
                  }
                  className="w-full accent-emerald-600"
                />
                {calorieCalc.safetyFloorApplied && (
                  <p className="text-amber-700 dark:text-amber-400 text-[11px]">
                    Safe minimum calorie floor applied to protect muscle retention and health.
                  </p>
                )}
              </div>

              <div className="grid grid-cols-2 gap-3 text-xs bg-slate-50 dark:bg-slate-800/60 p-3.5 rounded-xl">
                <div>
                  <p className="text-slate-500">Estimated Target Date</p>
                  <p className="font-semibold text-slate-900 dark:text-slate-100 mt-0.5">
                    {projectedTargetDate || 'At / near target'}
                  </p>
                </div>
                <div>
                  <p className="text-slate-500">Est. TDEE / BMI</p>
                  <p className="font-mono tabular-nums font-semibold text-slate-900 dark:text-slate-100 mt-0.5">
                    ~{calorieCalc.tdee} kcal · BMI {derived.bmi}
                  </p>
                </div>
              </div>

              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  const num = parseFloat(newWeightVal);
                  if (!Number.isFinite(num) || num <= 0) return;
                  const kg = isImperial ? +(num / 2.20462).toFixed(2) : +num.toFixed(2);
                  const bf = parseFloat(newBodyFatVal);
                  logWeight({
                    id: `wt_${Date.now()}`,
                    date: derived.today,
                    weightKg: kg,
                    bodyFatPct:
                      Number.isFinite(bf) && bf >= 3 && bf <= 65 ? +bf.toFixed(1) : undefined,
                    source: 'manual',
                    updatedAt: new Date().toISOString(),
                  });
                  setNewBodyFatVal('');
                }}
                className="flex items-end gap-2 pt-2 border-t border-slate-100 dark:border-slate-800"
              >
                <label className="flex-1 text-xs text-slate-600 dark:text-slate-400">
                  Weight ({isImperial ? 'lb' : 'kg'})
                  <input
                    type="number"
                    step="0.1"
                    value={newWeightVal}
                    onChange={(e) => setNewWeightVal(e.target.value)}
                    className="mt-1 w-full h-10 px-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 font-mono tabular-nums text-sm"
                  />
                </label>
                <label className="w-28 text-xs text-slate-600 dark:text-slate-400">
                  Body Fat %
                  <input
                    type="number"
                    step="0.1"
                    placeholder="Optional"
                    value={newBodyFatVal}
                    onChange={(e) => setNewBodyFatVal(e.target.value)}
                    className="mt-1 w-full h-10 px-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 font-mono tabular-nums text-sm"
                  />
                </label>
                <button
                  type="submit"
                  className="min-h-[40px] px-4 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold whitespace-nowrap"
                >
                  Log
                </button>
              </form>
            </div>

            {/* Weight Progression Chart */}
            <div className="lg:col-span-7 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                  Weight History & Milestones
                </h2>
                <span className="text-xs font-mono tabular-nums text-emerald-700 dark:text-emerald-400">
                  {derived.weightLossPct}% of goal achieved
                </span>
              </div>
              <WeightLineChart
                data={state.weightHistory.map((w) => ({
                  label: w.date.slice(5),
                  weightKg: w.weightKg,
                }))}
                targetKg={state.profile.targetWeightKg}
                unit={state.profile.unitSystem}
              />
              <div className="grid grid-cols-3 gap-2 pt-2 border-t border-slate-100 dark:border-slate-800 text-xs">
                {[25, 50, 100].map((m) => (
                  <div
                    key={m}
                    className={`p-2.5 rounded-xl border ${
                      derived.weightLossPct >= m
                        ? 'border-emerald-200 dark:border-emerald-800 bg-emerald-50/50 dark:bg-emerald-950/30 text-emerald-900 dark:text-emerald-200'
                        : 'border-slate-200 dark:border-slate-800 text-slate-500'
                    }`}
                  >
                    <p className="font-mono tabular-nums font-bold">{m}% Milestone</p>
                    <p>{derived.weightLossPct >= m ? 'Completed' : 'In progress'}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* AI Weekly / Monthly Fitness Report */}
          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100 inline-flex items-center gap-2">
                  <Sparkles className="w-4 h-4 text-emerald-600" />
                  AI Training & Transformation Report
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Synthesizes volume, muscle gains, calorie/protein alignment, measurements, and sleep
                </p>
              </div>
              <div className="flex items-center gap-2">
                <select
                  value={aiReportPeriod}
                  onChange={(e) => setAiReportPeriod(e.target.value as 'weekly' | 'monthly')}
                  className="h-10 px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs"
                >
                  <option value="weekly">Weekly Analysis</option>
                  <option value="monthly">Monthly Report</option>
                </select>
                <button
                  type="button"
                  disabled={aiReportLoading}
                  onClick={handleGenerateReport}
                  className="min-h-[40px] px-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-60 text-white text-xs font-semibold whitespace-nowrap"
                >
                  {aiReportLoading ? 'Analyzing...' : 'Generate Report'}
                </button>
              </div>
            </div>
            {aiReportError && (
              <p className="text-xs text-red-600 dark:text-red-400">{aiReportError}</p>
            )}
            {aiReportText && (
              <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/50 p-4 text-sm text-slate-800 dark:text-slate-200 whitespace-pre-line">
                {aiReportText}
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 3: NEPAL-FRIENDLY DIET SYSTEM & 6-MEAL PLANNER */}
      {subTab === 'nutrition' && (
        <div className="space-y-6">
          {/* Top Macro & Water Summary */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <div className="lg:col-span-8 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                    Daily Aesthetic Nutrition & Macro Targets
                  </h2>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Values are estimates from standard nutrition tables · Approach:{' '}
                    {state.profile.assessment.dietaryApproach === 'high_protein_veg'
                      ? 'High-Protein Vegetarian'
                      : state.profile.assessment.dietaryApproach === 'vegan'
                      ? 'Vegan'
                      : 'Non-Vegetarian'}
                  </p>
                </div>
                <span className="text-sm font-bold font-mono tabular-nums text-emerald-700 dark:text-emerald-400">
                  {derived.caloriesConsumed} / {state.profile.dailyCalorieTarget} est. kcal
                </span>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                {[
                  {
                    label: 'Protein',
                    val: derived.proteinConsumed,
                    goal: state.profile.dailyProteinTargetG,
                    unit: 'g',
                    bar: 'bg-emerald-600',
                  },
                  {
                    label: 'Carbs',
                    val: derived.carbsConsumed,
                    goal: state.profile.dailyCarbsTargetG,
                    unit: 'g',
                    bar: 'bg-sky-600',
                  },
                  {
                    label: 'Fat',
                    val: derived.fatConsumed,
                    goal: state.profile.dailyFatTargetG,
                    unit: 'g',
                    bar: 'bg-amber-500',
                  },
                  {
                    label: 'Fiber',
                    val: derived.fiberConsumed,
                    goal: state.profile.dailyFiberTargetG,
                    unit: 'g',
                    bar: 'bg-teal-500',
                  },
                ].map((m) => (
                  <div key={m.label} className="space-y-1.5">
                    <div className="flex justify-between text-xs">
                      <span className="text-slate-600 dark:text-slate-400">{m.label}</span>
                      <span className="font-mono tabular-nums font-semibold text-slate-900 dark:text-slate-100">
                        {m.val}/{m.goal}
                        {m.unit}
                      </span>
                    </div>
                    <div className="h-2 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                      <div
                        className={`h-full ${m.bar} transition-all`}
                        style={{
                          width: `${Math.min(100, Math.round((m.val / Math.max(1, m.goal)) * 100))}%`,
                        }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="lg:col-span-4 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 flex flex-col justify-between gap-4">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100 inline-flex items-center gap-1.5">
                    <Droplets className="w-4 h-4 text-sky-500" />
                    Water Tracking
                  </h2>
                  <p className="text-xs text-slate-500 dark:text-slate-400 font-mono tabular-nums">
                    {derived.todayWaterMl} / {state.profile.dailyWaterMlGoal} ml
                  </p>
                </div>
                <ProgressRing
                  value={derived.todayWaterMl}
                  max={state.profile.dailyWaterMlGoal}
                  size={56}
                  strokeWidth={5}
                  colorClass="text-sky-600 dark:text-sky-400"
                  label={`${Math.round(
                    (derived.todayWaterMl / Math.max(1, state.profile.dailyWaterMlGoal)) * 100
                  )}%`}
                />
              </div>

              <div className="grid grid-cols-3 gap-2">
                {[250, 500, -250].map((ml) => (
                  <button
                    key={ml}
                    type="button"
                    onClick={() => addWaterMl(derived.today, ml)}
                    className="min-h-[40px] rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-mono tabular-nums font-semibold hover:bg-slate-50 dark:hover:bg-slate-800"
                  >
                    {ml > 0 ? `+${ml}ml` : `${ml}ml`}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* 3-Mode Nepal Aesthetic 6-Meal Plan Loader */}
          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                  One-Tap 6-Meal Nepal Diet Plans (Breakfast · Mid-Morning · Lunch · Pre-Workout · Post-Workout · Dinner)
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Built with accessible local foods: Bhatmas, Soya chunks, Dal, Chana, Rajma, Milk, Dahi, Paneer, Eggs, Chicken, Rice, Roti & Saag.
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              {AESTHETIC_SIX_MEAL_PLANS.map((plan) => {
                const isSelected = state.profile.assessment.dietaryApproach === plan.approach;
                return (
                  <div
                    key={plan.id}
                    className={`rounded-xl border p-4 flex flex-col justify-between gap-3 ${
                      isSelected
                        ? 'border-emerald-600 bg-emerald-50/40 dark:bg-emerald-950/25'
                        : 'border-slate-200 dark:border-slate-800'
                    }`}
                  >
                    <div className="space-y-1">
                      <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                        {plan.title}
                      </p>
                      <p className="text-xs text-slate-500 dark:text-slate-400">{plan.subtitle}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => applySixMealPlan(plan.approach, true)}
                      className="min-h-[38px] w-full rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold"
                    >
                      Load Full 6-Meal Plan for Today
                    </button>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Food Search, Calculator, Favorites & 6-Meal Diary */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            <div className="lg:col-span-6 space-y-5">
              <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-4">
                <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                  Nepali Food Database & Portion Calculator
                </h3>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <div className="relative">
                    <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={foodSearch}
                      onChange={(e) => setFoodSearch(e.target.value)}
                      placeholder="Search dal, paneer, soya, rice..."
                      className="w-full h-10 pl-9 pr-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs"
                    />
                  </div>
                  <div className="flex gap-1.5">
                    <div className="relative flex-1">
                      <Barcode className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                      <input
                        type="text"
                        value={barcodeInput}
                        onChange={(e) => setBarcodeInput(e.target.value)}
                        placeholder="UPC barcode"
                        className="w-full h-10 pl-9 pr-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-mono"
                      />
                    </div>
                    <button
                      type="button"
                      onClick={() => lookupBarcode(barcodeInput)}
                      className="min-h-[40px] px-3 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-medium hover:bg-slate-50 dark:hover:bg-slate-800 whitespace-nowrap"
                    >
                      Lookup
                    </button>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-1.5 text-xs">
                  {(
                    [
                      { id: 'all', label: 'All Diets' },
                      { id: 'high_protein_veg', label: 'High-Protein Veg' },
                      { id: 'vegan', label: 'Vegan' },
                      { id: 'non_veg', label: 'Non-Veg' },
                    ] as const
                  ).map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setFoodApproachFilter(opt.id)}
                      className={`min-h-[32px] px-2.5 rounded-lg border font-medium ${
                        foodApproachFilter === opt.id
                          ? 'bg-slate-900 dark:bg-emerald-600 text-white border-transparent'
                          : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                  <label className="ml-auto inline-flex items-center gap-1.5 text-slate-600 dark:text-slate-300 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={nepalOnlyFilter}
                      onChange={(e) => setNepalOnlyFilter(e.target.checked)}
                      className="w-4 h-4 accent-emerald-600"
                    />
                    Nepal staples only
                  </label>
                </div>

                {barcodeFeedback && (
                  <p className="text-xs text-emerald-700 dark:text-emerald-400">
                    {barcodeFeedback}
                  </p>
                )}

                <div className="max-h-52 overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800 border border-slate-100 dark:border-slate-800 rounded-xl">
                  {filteredFoods.map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => {
                        setSelectedFood(item);
                        setPortionGrams(item.defaultGrams);
                      }}
                      className={`w-full text-left px-3 py-2.5 text-xs flex items-center justify-between gap-2 ${
                        selectedFood.id === item.id
                          ? 'bg-emerald-50 dark:bg-emerald-950/30'
                          : 'hover:bg-slate-50 dark:hover:bg-slate-800/50'
                      }`}
                    >
                      <div>
                        <p className="font-semibold text-slate-900 dark:text-slate-100">
                          {item.name}
                        </p>
                        <p className="text-slate-500">
                          {item.category} · P {item.proteinPer100g}g/100g
                          {item.barcode ? ` · UPC ${item.barcode}` : ''}
                        </p>
                      </div>
                      <span className="font-mono tabular-nums text-slate-600 dark:text-slate-300 shrink-0">
                        {item.kcalPer100g} kcal/100g
                      </span>
                    </button>
                  ))}
                </div>

                {/* Portion Calculator */}
                <div className="rounded-xl bg-slate-50 dark:bg-slate-800/60 p-4 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                      {selectedFood.name}
                    </p>
                    <select
                      value={selectedMealType}
                      onChange={(e) => setSelectedMealType(e.target.value as MealType)}
                      className="h-9 px-2.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs"
                    >
                      {MEAL_SLOTS.map((slot) => (
                        <option key={slot.id} value={slot.id}>
                          {slot.label}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="flex items-center gap-3">
                    <label className="text-xs text-slate-600 dark:text-slate-300 flex-1">
                      Portion (grams)
                      <input
                        type="number"
                        min={1}
                        value={portionGrams}
                        onChange={(e) => setPortionGrams(Math.max(0, Number(e.target.value) || 0))}
                        className="mt-1 w-full h-10 px-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 font-mono tabular-nums text-sm"
                      />
                    </label>
                    <div className="text-xs font-mono tabular-nums text-right space-y-0.5">
                      <p className="font-bold text-sm text-emerald-700 dark:text-emerald-400">
                        ~{calculatedMacros.kcal} est. kcal
                      </p>
                      <p className="text-slate-500">
                        P {calculatedMacros.protein}g · C {calculatedMacros.carbs}g · F{' '}
                        {calculatedMacros.fat}g · Fib {calculatedMacros.fiber}g
                      </p>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={handleAddSelectedFood}
                    className="w-full min-h-[42px] rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold"
                  >
                    Add to {MEAL_SLOTS.find((s) => s.id === selectedMealType)?.label}
                  </button>

                  <form onSubmit={handleSaveSelectionAsFavorite} className="flex gap-2 pt-1">
                    <input
                      type="text"
                      value={favoriteNameInput}
                      onChange={(e) => setFavoriteNameInput(e.target.value)}
                      placeholder="Favorite meal name (optional)..."
                      className="flex-1 h-9 px-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs"
                    />
                    <button
                      type="submit"
                      className="min-h-[36px] px-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-medium inline-flex items-center gap-1 whitespace-nowrap"
                    >
                      <Bookmark className="w-3.5 h-3.5" />
                      Save Favorite
                    </button>
                  </form>
                </div>
              </div>

              {/* Saved Favorite Meals */}
              <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-3">
                <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                  Saved Favorite Meals ({state.favoriteMeals.length})
                </h3>
                {state.favoriteMeals.length === 0 ? (
                  <p className="text-xs text-slate-500">
                    Save any food + serving above to reuse in one tap.
                  </p>
                ) : (
                  <div className="divide-y divide-slate-100 dark:divide-slate-800">
                    {state.favoriteMeals.map((fav) => (
                      <div
                        key={fav.id}
                        className="py-2.5 flex items-center justify-between gap-2 text-xs"
                      >
                        <div className="min-w-0">
                          <p className="font-semibold text-slate-900 dark:text-slate-100 truncate">
                            {fav.name}
                          </p>
                          <p className="text-slate-500 capitalize">
                            {fav.mealType.replace('_', ' ')} · {fav.items.length} item(s)
                          </p>
                        </div>
                        <div className="flex items-center gap-1.5 shrink-0">
                          <button
                            type="button"
                            onClick={() => logFavoriteMealToSlot(fav.id)}
                            className="min-h-[34px] px-3 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-semibold"
                          >
                            Log
                          </button>
                          <button
                            type="button"
                            onClick={() => deleteFavoriteMeal(fav.id)}
                            aria-label={`Delete favorite ${fav.name}`}
                            className="min-h-[34px] px-2 text-slate-400 hover:text-red-500"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>

            {/* Today's 6-Meal Food Diary + Custom Entry */}
            <div className="lg:col-span-6 space-y-5">
              <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-4">
                <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                  Today&apos;s 6-Meal Diary ({derived.today})
                </h3>
                <div className="divide-y divide-slate-100 dark:divide-slate-800">
                  {todayMeals.map((slot) => {
                    const mealKcal = Math.round(
                      slot.entries.reduce((a, b) => a + b.caloriesKcal, 0)
                    );
                    const mealProt = +slot.entries
                      .reduce((a, b) => a + b.proteinG, 0)
                      .toFixed(1);
                    return (
                      <div key={slot.id} className="py-3 space-y-2">
                        <div className="flex items-center justify-between text-xs font-semibold">
                          <div>
                            <span className="text-slate-900 dark:text-slate-100">{slot.label}</span>
                            <span className="ml-2 font-normal text-slate-400 font-mono">
                              {slot.windowHint}
                            </span>
                          </div>
                          <span className="font-mono tabular-nums text-slate-500">
                            ~{mealKcal} kcal · {mealProt}g P
                          </span>
                        </div>
                        {slot.entries.length === 0 ? (
                          <p className="text-xs text-slate-400">No items logged</p>
                        ) : (
                          <div className="space-y-1.5">
                            {slot.entries.map((entry) => (
                              <div
                                key={entry.id}
                                className="flex items-center justify-between gap-2 text-xs"
                              >
                                <div className="min-w-0">
                                  <p className="font-medium text-slate-800 dark:text-slate-200 truncate">
                                    {entry.foodName} ({entry.servingGrams}g)
                                  </p>
                                  <p className="text-[11px] text-slate-500 font-mono tabular-nums">
                                    P {entry.proteinG}g · C {entry.carbsG}g · F {entry.fatG}g · Fib{' '}
                                    {entry.fiberG}g
                                  </p>
                                </div>
                                <div className="flex items-center gap-2 shrink-0">
                                  <span className="font-mono tabular-nums text-slate-700 dark:text-slate-300">
                                    ~{entry.caloriesKcal} kcal
                                  </span>
                                  <button
                                    type="button"
                                    onClick={() => removeNutritionEntry(entry.id)}
                                    aria-label={`Remove ${entry.foodName}`}
                                    className="text-slate-400 hover:text-red-500 p-1"
                                  >
                                    <Trash2 className="w-3.5 h-3.5" />
                                  </button>
                                </div>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>

              <form
                onSubmit={handleAddCustomFood}
                className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-3"
              >
                <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                  Log Custom Meal / Dish
                </h3>
                <input
                  type="text"
                  placeholder="Food or homemade dish description"
                  value={customFoodName}
                  onChange={(e) => setCustomFoodName(e.target.value)}
                  className="w-full h-10 px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs"
                  required
                />
                <div className="grid grid-cols-5 gap-2 text-xs">
                  {[
                    { label: 'kcal', val: customFoodKcal, set: setCustomFoodKcal },
                    { label: 'P (g)', val: customFoodProtein, set: setCustomFoodProtein },
                    { label: 'C (g)', val: customFoodCarbs, set: setCustomFoodCarbs },
                    { label: 'F (g)', val: customFoodFat, set: setCustomFoodFat },
                    { label: 'Fib (g)', val: customFoodFiber, set: setCustomFoodFiber },
                  ].map((f) => (
                    <label key={f.label} className="text-slate-500">
                      {f.label}
                      <input
                        type="number"
                        value={f.val}
                        onChange={(e) => f.set(e.target.value)}
                        className="mt-1 w-full h-9 px-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 font-mono tabular-nums"
                      />
                    </label>
                  ))}
                </div>
                <button
                  type="submit"
                  className="w-full min-h-[40px] rounded-xl border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 text-xs font-semibold inline-flex items-center justify-center gap-1.5"
                >
                  <Plus className="w-4 h-4" />
                  Save Custom Item to {MEAL_SLOTS.find((s) => s.id === selectedMealType)?.label}
                </button>
              </form>
            </div>
          </div>
        </div>
      )}

      {/* TAB 4: WALKING, PEDOMETER & GPS ROUTE TRACKER */}
      {subTab === 'walking' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-6 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-5">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100 inline-flex items-center gap-2">
                  <Footprints className="w-4 h-4 text-emerald-600" />
                  Live Walking & Activity Tracker
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Today: {derived.todaySteps.toLocaleString()} /{' '}
                  {state.profile.dailyStepGoal.toLocaleString()} steps
                </p>
              </div>

              <label className="inline-flex items-center gap-2 text-xs font-medium text-slate-700 dark:text-slate-200 cursor-pointer">
                <input
                  type="checkbox"
                  checked={gpsEnabled}
                  onChange={(e) => setGpsEnabled(e.target.checked)}
                  className="rounded accent-emerald-600 w-4 h-4"
                />
                GPS Route Map
              </label>
            </div>

            {gpsStatus && (
              <p className="text-xs text-emerald-700 dark:text-emerald-400 font-mono">
                {gpsStatus}
              </p>
            )}

            <div className="grid grid-cols-4 gap-2 text-center border-y border-slate-100 dark:border-slate-800 py-4">
              <div>
                <p className="text-[11px] text-slate-500">Steps</p>
                <p className="text-lg font-bold font-mono tabular-nums text-slate-900 dark:text-slate-100">
                  {walkSteps.toLocaleString()}
                </p>
              </div>
              <div>
                <p className="text-[11px] text-slate-500">Distance</p>
                <p className="text-lg font-bold font-mono tabular-nums text-slate-900 dark:text-slate-100">
                  {(walkDistMeters / 1000).toFixed(2)} km
                </p>
              </div>
              <div>
                <p className="text-[11px] text-slate-500">Duration</p>
                <p className="text-lg font-bold font-mono tabular-nums text-slate-900 dark:text-slate-100">
                  {Math.floor(walkDurationSec / 60)}:{String(walkDurationSec % 60).padStart(2, '0')}
                </p>
              </div>
              <div>
                <p className="text-[11px] text-slate-500">Est. kcal</p>
                <p className="text-lg font-bold font-mono tabular-nums text-emerald-700 dark:text-emerald-400">
                  ~{Math.round(walkSteps * 0.04)}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {walkState === 'idle' && (
                <button
                  type="button"
                  onClick={startWalk}
                  className="flex-1 min-h-[44px] rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-semibold inline-flex items-center justify-center gap-2"
                >
                  <Play className="w-4 h-4" />
                  Start Walk
                </button>
              )}
              {walkState === 'active' && (
                <>
                  <button
                    type="button"
                    onClick={() => setWalkState('paused')}
                    className="flex-1 min-h-[44px] rounded-xl bg-amber-500 hover:bg-amber-600 text-white text-sm font-semibold inline-flex items-center justify-center gap-2"
                  >
                    <Pause className="w-4 h-4" />
                    Pause
                  </button>
                  <button
                    type="button"
                    onClick={stopAndSaveWalk}
                    className="flex-1 min-h-[44px] rounded-xl bg-slate-900 dark:bg-slate-700 text-white text-sm font-semibold inline-flex items-center justify-center gap-2"
                  >
                    <Square className="w-4 h-4" />
                    Stop & Save
                  </button>
                </>
              )}
              {walkState === 'paused' && (
                <>
                  <button
                    type="button"
                    onClick={() => setWalkState('active')}
                    className="flex-1 min-h-[44px] rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-semibold inline-flex items-center justify-center gap-2"
                  >
                    <Play className="w-4 h-4" />
                    Resume
                  </button>
                  <button
                    type="button"
                    onClick={stopAndSaveWalk}
                    className="flex-1 min-h-[44px] rounded-xl bg-slate-900 dark:bg-slate-700 text-white text-sm font-semibold inline-flex items-center justify-center gap-2"
                  >
                    <Square className="w-4 h-4" />
                    Stop & Save
                  </button>
                </>
              )}
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                const steps = Math.max(100, parseInt(manualWalkSteps, 10) || 0);
                addWalkingSession({
                  id: `walk_${Date.now()}`,
                  date: derived.today,
                  startedAt: new Date().toISOString(),
                  endedAt: new Date().toISOString(),
                  durationSeconds: Math.round(steps / 1.7),
                  steps,
                  distanceMeters: Math.round(steps * 0.76),
                  estimatedKcal: Math.round(steps * 0.04),
                  gpsEnabled: false,
                  routePoints: [],
                  stepSource: 'manual',
                  updatedAt: new Date().toISOString(),
                });
              }}
              className="flex items-end gap-2 pt-3 border-t border-slate-100 dark:border-slate-800"
            >
              <label className="flex-1 text-xs text-slate-600 dark:text-slate-400">
                Log Offline / Watch Steps
                <input
                  type="number"
                  min={100}
                  value={manualWalkSteps}
                  onChange={(e) => setManualWalkSteps(e.target.value)}
                  className="mt-1 w-full h-10 px-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 font-mono tabular-nums text-sm"
                />
              </label>
              <button
                type="submit"
                className="min-h-[40px] px-4 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-semibold hover:bg-slate-50 dark:hover:bg-slate-800 whitespace-nowrap"
              >
                Add Steps
              </button>
            </form>
          </div>

          <div className="lg:col-span-6 space-y-5">
            {gpsEnabled || inspectedWalk?.routePoints.length ? (
              <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-3">
                <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                  {walkState === 'active' && gpsEnabled
                    ? 'Live GPS Route Map'
                    : `Recorded Route · ${inspectedWalk?.date || ''}`}
                </h3>
                <GpsRouteMap
                  points={
                    walkState === 'active' && gpsEnabled
                      ? routePoints
                      : inspectedWalk?.routePoints || []
                  }
                  active={walkState === 'active' && gpsEnabled}
                />
              </div>
            ) : null}

            <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-3">
              <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                Walking History
              </h3>
              <div className="divide-y divide-slate-100 dark:divide-slate-800">
                {state.walkingSessions
                  .filter((w) => !w.deleted)
                  .map((w) => (
                    <button
                      key={w.id}
                      type="button"
                      onClick={() => setInspectedWalkId(w.id)}
                      className="w-full py-3 flex items-center justify-between gap-2 text-left hover:bg-slate-50 dark:hover:bg-slate-800/40 rounded-lg px-2"
                    >
                      <div>
                        <p className="text-sm font-semibold font-mono tabular-nums text-slate-900 dark:text-slate-100">
                          {w.steps.toLocaleString()} steps · {(w.distanceMeters / 1000).toFixed(2)}{' '}
                          km
                        </p>
                        <p className="text-xs text-slate-500">
                          {w.date} · {Math.round(w.durationSeconds / 60)} min · Source:{' '}
                          {w.stepSource}
                          {w.gpsEnabled ? ' · GPS route' : ''}
                        </p>
                      </div>
                      <span className="text-xs font-mono tabular-nums text-emerald-700 dark:text-emerald-400">
                        ~{w.estimatedKcal} kcal
                      </span>
                    </button>
                  ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 5: RECOVERY, FATIGUE & SLEEP READINESS */}
      {subTab === 'recovery' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-4">
            <div>
              <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100 inline-flex items-center gap-2">
                <Moon className="w-4 h-4 text-emerald-600" />
                Sleep, Fatigue & Joint Readiness Log
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Wellness readiness index — automatically scales workout volume when fatigue is flagged (never a medical diagnosis).
              </p>
            </div>

            <form onSubmit={handleSaveRecovery} className="space-y-3 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <label className="text-slate-600 dark:text-slate-300">
                  Sleep Duration (hours)
                  <input
                    type="number"
                    step="0.1"
                    min={0}
                    max={16}
                    value={sleepInput}
                    onChange={(e) => setSleepInput(e.target.value)}
                    className="mt-1 w-full h-10 px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 font-mono tabular-nums text-sm"
                  />
                </label>
                <label className="text-slate-600 dark:text-slate-300">
                  Mobility / Stretch (min)
                  <input
                    type="number"
                    min={0}
                    max={120}
                    value={mobilityMinInput}
                    onChange={(e) => setMobilityMinInput(e.target.value)}
                    className="mt-1 w-full h-10 px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 font-mono tabular-nums text-sm"
                  />
                </label>
              </div>

              <label className="block text-slate-600 dark:text-slate-300">
                Muscle Soreness (1 = Fresh, 5 = Very Sore): {sorenessInput}
                <input
                  type="range"
                  min={1}
                  max={5}
                  value={sorenessInput}
                  onChange={(e) => setSorenessInput(Number(e.target.value) as 1 | 2 | 3 | 4 | 5)}
                  className="mt-1 w-full accent-emerald-600"
                />
              </label>

              <label className="block text-slate-600 dark:text-slate-300">
                Tightness / Joint Sensitivity Area (optional)
                <input
                  type="text"
                  value={jointPainInput}
                  onChange={(e) => setJointPainInput(e.target.value)}
                  placeholder="e.g., Left shoulder, lower back, or None"
                  className="mt-1 w-full h-10 px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
                />
              </label>

              <label className="flex items-center gap-2 text-slate-700 dark:text-slate-200 pt-1">
                <input
                  type="checkbox"
                  checked={fatigueFlagInput}
                  onChange={(e) => setFatigueFlagInput(e.target.checked)}
                  className="w-4 h-4 accent-emerald-600"
                />
                Flag high fatigue today (reduces recommended sets automatically)
              </label>

              <label className="flex items-center gap-2 text-slate-700 dark:text-slate-200">
                <input
                  type="checkbox"
                  checked={restDayInput}
                  onChange={(e) => setRestDayInput(e.target.checked)}
                  className="w-4 h-4 accent-emerald-600"
                />
                Schedule today as an active Rest Day
              </label>

              <button
                type="submit"
                className="w-full min-h-[42px] rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold"
              >
                Save Recovery Check-In
              </button>
            </form>
          </div>

          <div className="lg:col-span-7 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-4">
            <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
              11-Muscle Recovery Readiness
            </h2>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              {derived.muscleReadiness.map((item) => (
                <div
                  key={item.muscle}
                  className="rounded-xl border border-slate-200 dark:border-slate-800 p-3 space-y-2"
                >
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-medium text-slate-900 dark:text-slate-100">
                      {item.muscle}
                    </span>
                    <span className="font-mono tabular-nums font-bold text-emerald-700 dark:text-emerald-400">
                      {item.readiness}%
                    </span>
                  </div>
                  <div className="h-1.5 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                    <div
                      className={`h-full ${
                        item.readiness >= 75
                          ? 'bg-emerald-600'
                          : item.readiness >= 55
                          ? 'bg-amber-500'
                          : 'bg-red-500'
                      }`}
                      style={{ width: `${item.readiness}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>

            <div className="pt-3 border-t border-slate-100 dark:border-slate-800 space-y-2">
              <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                Recent Sleep & Recovery History
              </h3>
              <div className="divide-y divide-slate-100 dark:divide-slate-800 text-xs">
                {state.recoveryLogs.slice(0, 7).map((r) => (
                  <div key={r.date} className="py-2 flex items-center justify-between gap-2">
                    <span className="font-mono tabular-nums text-slate-600 dark:text-slate-300">
                      {r.date} · {r.sleepHours}h sleep ({r.sleepSource}) · {r.mobilityMinutes}m mobility
                      {r.fatigueFlag ? ' · Fatigue flag' : ''}
                    </span>
                    <span className="font-semibold text-emerald-700 dark:text-emerald-400 font-mono tabular-nums shrink-0">
                      Readiness {r.readinessScore}/100 {r.restDay ? '· Rest' : ''}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
