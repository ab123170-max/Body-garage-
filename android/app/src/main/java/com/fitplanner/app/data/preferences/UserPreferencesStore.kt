package com.fitplanner.app.data.preferences

import android.content.Context
import androidx.datastore.core.DataStore
import androidx.datastore.preferences.core.Preferences
import androidx.datastore.preferences.core.booleanPreferencesKey
import androidx.datastore.preferences.core.doublePreferencesKey
import androidx.datastore.preferences.core.edit
import androidx.datastore.preferences.core.intPreferencesKey
import androidx.datastore.preferences.core.stringPreferencesKey
import androidx.datastore.preferences.preferencesDataStore
import kotlinx.coroutines.flow.Flow
import kotlinx.coroutines.flow.map

private val Context.dataStore: DataStore<Preferences> by preferencesDataStore(name = "fit_planner_prefs")

data class UserPrefsSnapshot(
    val authToken: String? = null,
    val userEmail: String = "",
    val userName: String = "Aarav Sharma",
    val goal: String = "Aesthetic Transformation",
    val language: String = "en",
    val onboardingCompleted: Boolean = false,
    val selectedProgramId: String = "aesthetic_physique",
    val currentStage: Int = 5,
    val age: Int = 25,
    val sex: String = "male",
    val heightCm: Double = 175.0,
    val currentWeightKg: Double = 73.2,
    val targetWeightKg: Double = 71.0,
    val waistCm: Double = 81.5,
    val hipCm: Double = 95.0,
    val measuredBodyFatPct: Double? = null,
    val experience: String = "Intermediate",
    val activityLevel: String = "moderate",
    val equipmentCsv: String = "Barbell,Dumbbells,Cables & Machines,Pull-Up Bar",
    val workoutDaysPerWeek: Int = 6,
    val dietaryApproach: String = "high_protein_veg",
    val foodAllergies: String = "None",
    val injuries: String = "None",
    val desiredPhysique: String = "V-Taper Aesthetic",
    val dailyCalorieTarget: Int = 2480,
    val dailyProteinTargetG: Int = 152,
    val dailyStepGoal: Int = 9500,
    val dailyWaterMlGoal: Int = 3200,
    val darkTheme: Boolean = false,
    val dynamicColor: Boolean = true,
    val lastSyncedAt: String? = null
)

class UserPreferencesStore(private val context: Context) {
    private object Keys {
        val AUTH_TOKEN = stringPreferencesKey("auth_token")
        val USER_EMAIL = stringPreferencesKey("user_email")
        val USER_NAME = stringPreferencesKey("user_name")
        val GOAL = stringPreferencesKey("goal")
        val LANGUAGE = stringPreferencesKey("language")
        val ONBOARDING_COMPLETED = booleanPreferencesKey("onboarding_completed")
        val SELECTED_PROGRAM_ID = stringPreferencesKey("selected_program_id")
        val CURRENT_STAGE = intPreferencesKey("current_stage")
        val AGE = intPreferencesKey("age")
        val SEX = stringPreferencesKey("sex")
        val HEIGHT_CM = doublePreferencesKey("height_cm")
        val CURRENT_WEIGHT = doublePreferencesKey("current_weight_kg")
        val TARGET_WEIGHT = doublePreferencesKey("target_weight_kg")
        val WAIST_CM = doublePreferencesKey("waist_cm")
        val HIP_CM = doublePreferencesKey("hip_cm")
        val MEASURED_BF = doublePreferencesKey("measured_bf_pct")
        val EXPERIENCE = stringPreferencesKey("experience")
        val ACTIVITY_LEVEL = stringPreferencesKey("activity_level")
        val EQUIPMENT_CSV = stringPreferencesKey("equipment_csv")
        val WORKOUT_DAYS = intPreferencesKey("workout_days_per_week")
        val DIETARY_APPROACH = stringPreferencesKey("dietary_approach")
        val FOOD_ALLERGIES = stringPreferencesKey("food_allergies")
        val INJURIES = stringPreferencesKey("injuries")
        val DESIRED_PHYSIQUE = stringPreferencesKey("desired_physique")
        val CALORIE_TARGET = intPreferencesKey("daily_calorie_target")
        val PROTEIN_TARGET = intPreferencesKey("daily_protein_target_g")
        val STEP_GOAL = intPreferencesKey("daily_step_goal")
        val WATER_GOAL = intPreferencesKey("daily_water_ml_goal")
        val DARK_THEME = booleanPreferencesKey("dark_theme")
        val DYNAMIC_COLOR = booleanPreferencesKey("dynamic_color")
        val LAST_SYNCED = stringPreferencesKey("last_synced_at")
    }

    val prefsFlow: Flow<UserPrefsSnapshot> = context.dataStore.data.map { prefs ->
        val rawBf = prefs[Keys.MEASURED_BF]
        UserPrefsSnapshot(
            authToken = prefs[Keys.AUTH_TOKEN],
            userEmail = prefs[Keys.USER_EMAIL] ?: "",
            userName = prefs[Keys.USER_NAME] ?: "Aarav Sharma",
            goal = prefs[Keys.GOAL] ?: "Aesthetic Transformation",
            language = prefs[Keys.LANGUAGE] ?: "en",
            onboardingCompleted = prefs[Keys.ONBOARDING_COMPLETED] ?: false,
            selectedProgramId = prefs[Keys.SELECTED_PROGRAM_ID] ?: "aesthetic_physique",
            currentStage = prefs[Keys.CURRENT_STAGE] ?: 5,
            age = prefs[Keys.AGE] ?: 25,
            sex = prefs[Keys.SEX] ?: "male",
            heightCm = prefs[Keys.HEIGHT_CM] ?: 175.0,
            currentWeightKg = prefs[Keys.CURRENT_WEIGHT] ?: 73.2,
            targetWeightKg = prefs[Keys.TARGET_WEIGHT] ?: 71.0,
            waistCm = prefs[Keys.WAIST_CM] ?: 81.5,
            hipCm = prefs[Keys.HIP_CM] ?: 95.0,
            measuredBodyFatPct = if (rawBf != null && rawBf > 0.0) rawBf else null,
            experience = prefs[Keys.EXPERIENCE] ?: "Intermediate",
            activityLevel = prefs[Keys.ACTIVITY_LEVEL] ?: "moderate",
            equipmentCsv = prefs[Keys.EQUIPMENT_CSV] ?: "Barbell,Dumbbells,Cables & Machines,Pull-Up Bar",
            workoutDaysPerWeek = prefs[Keys.WORKOUT_DAYS] ?: 6,
            dietaryApproach = prefs[Keys.DIETARY_APPROACH] ?: "high_protein_veg",
            foodAllergies = prefs[Keys.FOOD_ALLERGIES] ?: "None",
            injuries = prefs[Keys.INJURIES] ?: "None",
            desiredPhysique = prefs[Keys.DESIRED_PHYSIQUE] ?: "V-Taper Aesthetic",
            dailyCalorieTarget = prefs[Keys.CALORIE_TARGET] ?: 2480,
            dailyProteinTargetG = prefs[Keys.PROTEIN_TARGET] ?: 152,
            dailyStepGoal = prefs[Keys.STEP_GOAL] ?: 9500,
            dailyWaterMlGoal = prefs[Keys.WATER_GOAL] ?: 3200,
            darkTheme = prefs[Keys.DARK_THEME] ?: false,
            dynamicColor = prefs[Keys.DYNAMIC_COLOR] ?: true,
            lastSyncedAt = prefs[Keys.LAST_SYNCED]
        )
    }

    suspend fun saveAuthSession(token: String, email: String, name: String) {
        context.dataStore.edit { prefs ->
            prefs[Keys.AUTH_TOKEN] = token
            prefs[Keys.USER_EMAIL] = email
            prefs[Keys.USER_NAME] = name
        }
    }

    suspend fun updateSyncTimestamp(timestamp: String) {
        context.dataStore.edit { it[Keys.LAST_SYNCED] = timestamp }
    }

    suspend fun setTheme(dark: Boolean, dynamicColor: Boolean) {
        context.dataStore.edit { prefs ->
            prefs[Keys.DARK_THEME] = dark
            prefs[Keys.DYNAMIC_COLOR] = dynamicColor
        }
    }

    suspend fun setLanguage(language: String) {
        context.dataStore.edit { it[Keys.LANGUAGE] = language }
    }

    suspend fun setOnboardingCompleted(completed: Boolean) {
        context.dataStore.edit { it[Keys.ONBOARDING_COMPLETED] = completed }
    }

    suspend fun selectProgramAndStage(
        programId: String,
        goal: String,
        stage: Int,
        calories: Int,
        proteinG: Int,
        waterMl: Int
    ) {
        context.dataStore.edit { prefs ->
            prefs[Keys.SELECTED_PROGRAM_ID] = programId
            prefs[Keys.GOAL] = goal
            prefs[Keys.CURRENT_STAGE] = stage
            prefs[Keys.CALORIE_TARGET] = calories
            prefs[Keys.PROTEIN_TARGET] = proteinG
            prefs[Keys.WATER_GOAL] = waterMl
        }
    }

    suspend fun setCurrentStage(stage: Int) {
        context.dataStore.edit { it[Keys.CURRENT_STAGE] = stage.coerceIn(1, 8) }
    }

    suspend fun updateBodyAssessment(
        age: Int,
        sex: String,
        heightCm: Double,
        currentWeightKg: Double,
        targetWeightKg: Double,
        waistCm: Double,
        hipCm: Double,
        measuredBodyFatPct: Double?,
        experience: String,
        activityLevel: String,
        equipmentCsv: String,
        workoutDaysPerWeek: Int,
        dietaryApproach: String,
        foodAllergies: String,
        injuries: String,
        desiredPhysique: String,
        caloriesTarget: Int,
        proteinTargetG: Int,
        waterTargetMl: Int
    ) {
        context.dataStore.edit { prefs ->
            prefs[Keys.AGE] = age
            prefs[Keys.SEX] = sex
            prefs[Keys.HEIGHT_CM] = heightCm
            prefs[Keys.CURRENT_WEIGHT] = currentWeightKg
            prefs[Keys.TARGET_WEIGHT] = targetWeightKg
            prefs[Keys.WAIST_CM] = waistCm
            prefs[Keys.HIP_CM] = hipCm
            if (measuredBodyFatPct != null) {
                prefs[Keys.MEASURED_BF] = measuredBodyFatPct
            } else {
                prefs.remove(Keys.MEASURED_BF)
            }
            prefs[Keys.EXPERIENCE] = experience
            prefs[Keys.ACTIVITY_LEVEL] = activityLevel
            prefs[Keys.EQUIPMENT_CSV] = equipmentCsv
            prefs[Keys.WORKOUT_DAYS] = workoutDaysPerWeek
            prefs[Keys.DIETARY_APPROACH] = dietaryApproach
            prefs[Keys.FOOD_ALLERGIES] = foodAllergies
            prefs[Keys.INJURIES] = injuries
            prefs[Keys.DESIRED_PHYSIQUE] = desiredPhysique
            prefs[Keys.CALORIE_TARGET] = caloriesTarget
            prefs[Keys.PROTEIN_TARGET] = proteinTargetG
            prefs[Keys.WATER_GOAL] = waterTargetMl
        }
    }
}
