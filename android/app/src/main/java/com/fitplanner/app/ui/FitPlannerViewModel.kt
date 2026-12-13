package com.fitplanner.app.ui

import android.app.Application
import androidx.lifecycle.AndroidViewModel
import androidx.lifecycle.viewModelScope
import com.fitplanner.app.data.local.BodyMeasurementEntity
import com.fitplanner.app.data.local.FitPlannerDatabase
import com.fitplanner.app.data.local.ProgressPhotoEntity
import com.fitplanner.app.data.local.RecoveryLogEntity
import com.fitplanner.app.data.local.WalkingSessionEntity
import com.fitplanner.app.data.local.WeightEntryEntity
import com.fitplanner.app.data.local.WorkoutSessionEntity
import com.fitplanner.app.data.preferences.UserPreferencesStore
import com.fitplanner.app.data.preferences.UserPrefsSnapshot
import com.fitplanner.app.domain.BodyAssessmentEngine
import com.fitplanner.app.domain.BodyAssessmentInput
import com.fitplanner.app.domain.BodyAssessmentReport
import com.fitplanner.app.domain.ExperienceLevel
import com.fitplanner.app.domain.MuscleProgressionSummary
import com.fitplanner.app.domain.ProgressiveTrainingEngine
import com.fitplanner.app.domain.TransformationProgramId
import com.fitplanner.app.health.HealthConnectDailySnapshot
import com.fitplanner.app.health.HealthConnectManager
import com.fitplanner.app.sync.SyncWorker
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.SharingStarted
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.combine
import kotlinx.coroutines.flow.stateIn
import kotlinx.coroutines.launch
import java.time.Instant
import java.time.LocalDate

class FitPlannerViewModel(application: Application) : AndroidViewModel(application) {
    private val db = FitPlannerDatabase.getInstance(application).dao()
    private val prefsStore = UserPreferencesStore(application)
    val healthConnect = HealthConnectManager(application)

    val prefs: StateFlow<UserPrefsSnapshot> = prefsStore.prefsFlow.stateIn(
        viewModelScope,
        SharingStarted.WhileSubscribed(5000),
        UserPrefsSnapshot()
    )

    val workouts: StateFlow<List<WorkoutSessionEntity>> = db.observeWorkouts().stateIn(
        viewModelScope,
        SharingStarted.WhileSubscribed(5000),
        emptyList()
    )

    val weights: StateFlow<List<WeightEntryEntity>> = db.observeWeights().stateIn(
        viewModelScope,
        SharingStarted.WhileSubscribed(5000),
        emptyList()
    )

    val walks: StateFlow<List<WalkingSessionEntity>> = db.observeWalks().stateIn(
        viewModelScope,
        SharingStarted.WhileSubscribed(5000),
        emptyList()
    )

    val recoveryLogs: StateFlow<List<RecoveryLogEntity>> = db.observeRecovery().stateIn(
        viewModelScope,
        SharingStarted.WhileSubscribed(5000),
        emptyList()
    )

    val bodyMeasurements: StateFlow<List<BodyMeasurementEntity>> = db.observeBodyMeasurements().stateIn(
        viewModelScope,
        SharingStarted.WhileSubscribed(5000),
        emptyList()
    )

    val progressPhotos: StateFlow<List<ProgressPhotoEntity>> = db.observeProgressPhotos().stateIn(
        viewModelScope,
        SharingStarted.WhileSubscribed(5000),
        emptyList()
    )

    val assessmentReport: StateFlow<BodyAssessmentReport> = combine(
        prefs,
        bodyMeasurements
    ) { snapshot, measList ->
        val latest = measList.lastOrNull()
        val input = BodyAssessmentInput(
            age = snapshot.age,
            sex = snapshot.sex,
            heightCm = snapshot.heightCm,
            currentWeightKg = latest?.weightKg ?: snapshot.currentWeightKg,
            targetWeightKg = snapshot.targetWeightKg,
            waistCm = latest?.waistCm ?: snapshot.waistCm,
            hipCm = latest?.hipCm ?: snapshot.hipCm,
            measuredBodyFatPct = snapshot.measuredBodyFatPct,
            experience = ExperienceLevel.fromString(snapshot.experience),
            activityLevel = snapshot.activityLevel,
            equipment = snapshot.equipmentCsv.split(",").map { it.trim() }.filter { it.isNotEmpty() },
            workoutDaysPerWeek = snapshot.workoutDaysPerWeek,
            dietaryApproach = snapshot.dietaryApproach,
            foodAllergies = snapshot.foodAllergies,
            injuries = snapshot.injuries,
            desiredPhysique = snapshot.desiredPhysique,
            selectedProgram = TransformationProgramId.fromId(snapshot.selectedProgramId)
        )
        BodyAssessmentEngine.evaluate(input, latestShoulderCm = latest?.shoulderCm)
    }.stateIn(
        viewModelScope,
        SharingStarted.WhileSubscribed(5000),
        BodyAssessmentEngine.evaluate(
            BodyAssessmentInput(
                age = 25,
                sex = "male",
                heightCm = 175.0,
                currentWeightKg = 73.2,
                targetWeightKg = 71.0,
                waistCm = 81.5,
                hipCm = 95.0,
                measuredBodyFatPct = null,
                experience = ExperienceLevel.INTERMEDIATE,
                activityLevel = "moderate",
                equipment = listOf("Barbell", "Dumbbells", "Cables & Machines", "Pull-Up Bar"),
                workoutDaysPerWeek = 6,
                dietaryApproach = "high_protein_veg",
                foodAllergies = "None",
                injuries = "None",
                desiredPhysique = "V-Taper Aesthetic",
                selectedProgram = TransformationProgramId.AESTHETIC_PHYSIQUE
            )
        )
    )

    val muscleSummaries: StateFlow<List<MuscleProgressionSummary>> = combine(
        workouts,
        recoveryLogs
    ) { wList, rList ->
        ProgressiveTrainingEngine.summarize11Muscles(wList, rList)
    }.stateIn(
        viewModelScope,
        SharingStarted.WhileSubscribed(5000),
        emptyList()
    )

    private val _healthSnapshot = MutableStateFlow(
        HealthConnectDailySnapshot(false, null, null, null, null, null)
    )
    val healthSnapshot: StateFlow<HealthConnectDailySnapshot> = _healthSnapshot

    init {
        SyncWorker.schedulePeriodicSync(application)
        refreshHealthConnect()
    }

    fun refreshHealthConnect() {
        viewModelScope.launch {
            _healthSnapshot.value = healthConnect.readTodaySnapshot()
        }
    }

    fun setLanguage(lang: String) {
        viewModelScope.launch {
            prefsStore.setLanguage(lang)
        }
    }

    fun completeOnboarding() {
        viewModelScope.launch {
            prefsStore.setOnboardingCompleted(true)
        }
    }

    fun selectProgram(programId: TransformationProgramId) {
        viewModelScope.launch {
            val snap = prefs.value
            val latest = bodyMeasurements.value.lastOrNull()
            val input = BodyAssessmentInput(
                age = snap.age,
                sex = snap.sex,
                heightCm = snap.heightCm,
                currentWeightKg = latest?.weightKg ?: snap.currentWeightKg,
                targetWeightKg = snap.targetWeightKg,
                waistCm = latest?.waistCm ?: snap.waistCm,
                hipCm = latest?.hipCm ?: snap.hipCm,
                measuredBodyFatPct = snap.measuredBodyFatPct,
                experience = ExperienceLevel.fromString(snap.experience),
                activityLevel = snap.activityLevel,
                equipment = snap.equipmentCsv.split(",").map { it.trim() }.filter { it.isNotEmpty() },
                workoutDaysPerWeek = snap.workoutDaysPerWeek,
                dietaryApproach = snap.dietaryApproach,
                foodAllergies = snap.foodAllergies,
                injuries = snap.injuries,
                desiredPhysique = snap.desiredPhysique,
                selectedProgram = programId
            )
            val rep = BodyAssessmentEngine.evaluate(input, latest?.shoulderCm)
            val nextStage = if (snap.currentStage in rep.adaptiveStageOrder) {
                snap.currentStage
            } else {
                rep.adaptiveStageOrder.firstOrNull() ?: 1
            }
            val nextGoal = when (programId) {
                TransformationProgramId.WEIGHT_LOSS, TransformationProgramId.FAT_LOSS_MUSCLE -> "Weight loss"
                TransformationProgramId.BODY_RECOMPOSITION -> "Body recomposition"
                TransformationProgramId.MUSCULAR_BODYBUILDING -> "Muscle gain"
                TransformationProgramId.FUNCTIONAL_ATHLETE -> "Endurance & mobility"
                else -> "Aesthetic Transformation"
            }
            prefsStore.selectProgramAndStage(
                programId = programId.name.lowercase(),
                goal = nextGoal,
                stage = nextStage,
                calories = rep.recommendedCaloriesKcal,
                proteinG = rep.proteinTargetG,
                waterMl = rep.waterTargetMl
            )
        }
    }

    fun selectStage(stageNumber: Int) {
        viewModelScope.launch {
            prefsStore.setCurrentStage(stageNumber)
        }
    }

    fun updateAssessment(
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
        desiredPhysique: String
    ) {
        viewModelScope.launch {
            val snap = prefs.value
            val currentProgram = TransformationProgramId.fromId(snap.selectedProgramId)
            val input = BodyAssessmentInput(
                age = age,
                sex = sex,
                heightCm = heightCm,
                currentWeightKg = currentWeightKg,
                targetWeightKg = targetWeightKg,
                waistCm = waistCm,
                hipCm = hipCm,
                measuredBodyFatPct = measuredBodyFatPct,
                experience = ExperienceLevel.fromString(experience),
                activityLevel = activityLevel,
                equipment = equipmentCsv.split(",").map { it.trim() }.filter { it.isNotEmpty() },
                workoutDaysPerWeek = workoutDaysPerWeek,
                dietaryApproach = dietaryApproach,
                foodAllergies = foodAllergies,
                injuries = injuries,
                desiredPhysique = desiredPhysique,
                selectedProgram = currentProgram
            )
            val rep = BodyAssessmentEngine.evaluate(input)
            prefsStore.updateBodyAssessment(
                age = age,
                sex = sex,
                heightCm = heightCm,
                currentWeightKg = currentWeightKg,
                targetWeightKg = targetWeightKg,
                waistCm = waistCm,
                hipCm = hipCm,
                measuredBodyFatPct = measuredBodyFatPct,
                experience = experience,
                activityLevel = activityLevel,
                equipmentCsv = equipmentCsv,
                workoutDaysPerWeek = workoutDaysPerWeek,
                dietaryApproach = dietaryApproach,
                foodAllergies = foodAllergies,
                injuries = injuries,
                desiredPhysique = desiredPhysique,
                caloriesTarget = rep.recommendedCaloriesKcal,
                proteinTargetG = rep.proteinTargetG,
                waterTargetMl = rep.waterTargetMl
            )
        }
    }

    fun logQuickMeasurement(
        weightKg: Double,
        waistCm: Double,
        hipCm: Double,
        shoulderCm: Double = 114.0
    ) {
        viewModelScope.launch {
            val today = LocalDate.now().toString()
            val now = Instant.now().toString()
            db.upsertWeight(
                WeightEntryEntity(
                    id = "wt_${System.currentTimeMillis()}",
                    date = today,
                    weightKg = weightKg,
                    source = "manual",
                    updatedAt = now
                )
            )
            db.upsertBodyMeasurement(
                BodyMeasurementEntity(
                    id = "bm_${System.currentTimeMillis()}",
                    date = today,
                    weightKg = weightKg,
                    waistCm = waistCm,
                    hipCm = hipCm,
                    chestCm = 100.0,
                    shoulderCm = shoulderCm,
                    armCm = 36.0,
                    thighCm = 55.0,
                    updatedAt = now
                )
            )
        }
    }

    fun saveProgressPhoto(uri: String, angle: String, note: String?) {
        viewModelScope.launch {
            db.upsertProgressPhoto(
                ProgressPhotoEntity(
                    id = "photo_${System.currentTimeMillis()}",
                    date = LocalDate.now().toString(),
                    angle = angle,
                    stageNumber = prefs.value.currentStage,
                    localUri = uri,
                    note = note,
                    updatedAt = Instant.now().toString()
                )
            )
        }
    }

    fun toggleDarkTheme(dark: Boolean) {
        viewModelScope.launch {
            prefsStore.setTheme(dark = dark, dynamicColor = prefs.value.dynamicColor)
        }
    }
}
