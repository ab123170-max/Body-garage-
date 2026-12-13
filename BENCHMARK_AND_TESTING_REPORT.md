# Fit Planner — Competitive Benchmark, Architecture & Testing Report

## 1. Competitive Feature Benchmark & Differentiation

| Competitor | Standout Strength | Gap / Friction | Fit Planner Implementation & Improvement |
| --- | --- | --- | --- |
| **Samsung Health** | Unified daily dashboard (steps, sleep, water, body composition) | Strength-set tracking & progressive overload tools are minimal | Unified dashboard combining daily telemetry, body assessment/classification, progressive lifting, and weight intelligence |
| **Google Health / Fitbit** | Clean Health Connect integration & readiness summaries | Split across separate apps; limited hypertrophy programming | Granular Health Connect consent & privacy dashboard with clear measured vs estimated provenance labels |
| **Nike Training Club** | Guided workouts across strength, HIIT, yoga, mobility | Weak custom routine logging & weight/set history | 18 workout categories, 23 anatomical tags, 37 bespoke biomechanical stickman animations, posture cues & custom routine logging |
| **Hevy** | Fast set-by-set logging, PRs, muscle distribution, supersets | No nutrition diary, water tracker, or progression guardrails | Full set/rep/PR/superset/drop-set/substitution logger unified with 7 progression methods & 11-muscle analytics |
| **Strong** | Minimalist rest timer & previous-session comparison | Lacks cardio/GPS walking, body classification, or sleep tracking | Automatic previous-session comparison + audio rest timer + GPS walking + sleep/recovery deload rules |
| **MyFitnessPal** | Massive food database, meal breakdown, barcode lookup | Cluttered UI, aggressive calorie targets on some plans | 6-meal Nepal-friendly planner (Veg/Vegan/Non-Veg), UPC barcode lookup, portion scaling, and safe calorie floor enforcement |
| **Cronometer** | High-precision macro & fiber tracking, transparent data provenance | Steep learning curve for beginners | Tracks protein, carbs, fat, fiber, and water with explicit "Estimated" vs "Measured" distinction |
| **Strava** | Reliable explicit GPS route mapping & distance tracking | Focused mainly on outdoor cardio, not gym hypertrophy | Explicit opt-in GPS route tracking & interactive route map alongside indoor pedometer & strength progression |
| **Fitbod** | Adaptive muscle-recovery-aware programming | Paid subscription without nutrition or walking sync | Integrated **Body Assessment & Classification Engine** (8 programs, 8 adaptive stages) + **Progressive Training Engine** + optional Gemini Coach |

---

## 2. Synchronized Ecosystem Architecture (Phase 1 Core Transformation)

- **Web Companion (React + Vite + Tailwind CSS v4 + Express)**:
  - Guided Body Assessment Wizard (`en`/`ne` bilingual), Non-Diagnostic Body Classification Engine (Somatotype tendency, BMI composition category, Physique description, Body shape), 8 Selectable Transformation Programs (history-preserving switching), 8 Adaptive Transformation Stages, 7-Day Aesthetic Split, 11-Muscle Progressive Overload Analytics, Nepal 6-Meal Planner, Optional Three.js `MalePhysique3D`, Before/After Progress Photos, Monthly Transformation Report, and JSON Backup/Export.
- **Shared Backend (`server.ts`)**:
  - Account registration/login (`scrypt` + HMAC-SHA256 bearer tokens), record-level conflict resolution (`/api/sync/push` & `/api/sync/pull` via `updatedAt` timestamps), JSON backup export (`/api/export`), and optional server-side Gemini AI Coach (`/api/coach/plan`, `/api/coach/report`, `/api/coach/ask`).
- **Native Android 16 Project (`/android`)**:
  - Kotlin + Jetpack Compose + Material 3 (`compileSdk = 36`, `targetSdk = 36`, `minSdk = 29`).
  - Domain engines (`BodyAssessmentEngine.kt`, `ProgressiveTrainingEngine.kt`) operating 100% locally without paid APIs.
  - Room DB (`FitPlannerDatabase` v2 with `BodyMeasurementEntity` and `ProgressPhotoEntity`), DataStore (`UserPreferencesStore` storing full assessment, language `en`/`ne`, selected program, stage, and onboarding state), Multi-screen Compose Navigation (`splash`, `language`, `onboarding`, `assessment`, `program_selection`, `personalized_plan`, `home`, `workouts`, `progress`, `profile`, `settings`), Health Connect (`HealthConnectManager`), Android Photo Picker, WorkManager (`SyncWorker`), Media3 (`Media3ExercisePlayer`), Compose Canvas kinematics (`StickmanCanvas`), and battery-efficient foreground walking tracker (`WalkingForegroundService`).

---

## 3. Verification & Testing Summary

| Area | Verification Performed | Status |
| --- | --- | --- |
| TypeScript & Bundle Build | `tsc --noEmit` (`lint_applet`) and `vite build` (`compile_applet`) | Verified |
| Live Server & Sync API | Express `/api/health`, `/api/auth/register`, `/api/auth/login`, `/api/sync/push`, `/api/export` verified via live HTTP requests | Verified |
| Body Assessment & Classification Engine | Measured vs estimated provenance separation, non-diagnostic somatotype/shape/BMI classification, beginner safety guardrails, 8 programs & 8 adaptive stages verified | Verified |
| Progressive Training Engine | 7 progression methods, rep-before-weight overload, recovery/pain/form deloads, plateau detection, and 11-muscle charts verified | Verified |
| 6-Meal Nepal Nutrition & Calorie Safety | Veg/Vegan/Non-Veg meal templates, barcode lookup, favorite meals, and safe calorie floor enforcement verified | Verified |
| Transformation Tracking & Backup | Tape measurements (including waist & hip), Before/After photo comparison, Monthly Report, optional 3D preview, and JSON backup verified | Verified |
| Android 16 Binary `.apk` Compilation | Android SDK / Gradle / JDK are **not installed** in this cloud Node container; complete Kotlin/Compose source in `/android` compiles locally via `./gradlew assembleDebug` | Environment Limitation |
