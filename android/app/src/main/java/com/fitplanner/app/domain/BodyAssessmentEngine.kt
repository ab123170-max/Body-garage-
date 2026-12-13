package com.fitplanner.app.domain

import kotlin.math.ceil
import kotlin.math.log10
import kotlin.math.max
import kotlin.math.min
import kotlin.math.roundToInt

enum class ExperienceLevel(val label: String) {
    BEGINNER("Beginner"),
    INTERMEDIATE("Intermediate"),
    ADVANCED("Advanced");

    companion object {
        fun fromString(raw: String): ExperienceLevel =
            entries.firstOrNull { it.label.equals(raw, ignoreCase = true) || it.name.equals(raw, ignoreCase = true) }
                ?: INTERMEDIATE
    }
}

enum class TransformationProgramId(
    val number: Int,
    val title: String,
    val tagline: String,
    val minExperience: ExperienceLevel,
    val nutritionMode: String,
    val priorityMuscles: List<String>
) {
    WEIGHT_LOSS(
        1,
        "PROGRAM 1: WEIGHT LOSS",
        "Reduce excess body fat safely while building sustainable cardio & strength habits.",
        ExperienceLevel.BEGINNER,
        "Fat-loss nutrition (-350 to -500 kcal sustainable deficit)",
        listOf("Full Body", "Legs", "Back", "Cardio")
    ),
    FAT_LOSS_MUSCLE(
        2,
        "PROGRAM 2: FAT LOSS + MUSCLE PRESERVATION",
        "Structured resistance training paired with moderate cardio and protein-focused meals.",
        ExperienceLevel.BEGINNER,
        "High-protein fat-loss nutrition (~2.0-2.1g protein/kg)",
        listOf("Chest", "Back", "Shoulders", "Legs")
    ),
    BODY_RECOMPOSITION(
        3,
        "PROGRAM 3: BODY RECOMPOSITION",
        "Simultaneously reduce midsection fat and build lean athletic muscle.",
        ExperienceLevel.BEGINNER,
        "Body-recomposition nutrition (near-maintenance / mild deficit)",
        listOf("Chest", "Back", "Shoulders", "Quadriceps", "Abs")
    ),
    LEAN_ATHLETIC(
        4,
        "PROGRAM 4: LEAN ATHLETIC BODY",
        "Balanced strength, crisp muscle definition, and cardiovascular stamina.",
        ExperienceLevel.BEGINNER,
        "Athletic nutrition (balanced carbs + lean protein)",
        listOf("Shoulders", "Back", "Legs", "Abs", "Cardio")
    ),
    AESTHETIC_PHYSIQUE(
        5,
        "PROGRAM 5: AESTHETIC PHYSIQUE",
        "Classic V-taper proportions prioritizing shoulders, upper chest, lats, arms & core.",
        ExperienceLevel.INTERMEDIATE,
        "Aesthetic lean-gain or cut (high protein whole foods)",
        listOf("Shoulders", "Upper Chest", "Back", "Biceps", "Triceps", "Abs")
    ),
    MUSCULAR_BODYBUILDING(
        6,
        "PROGRAM 6: MUSCULAR BODYBUILDING",
        "High-volume hypertrophy specialization, mechanical tension, and structured recovery.",
        ExperienceLevel.INTERMEDIATE,
        "Muscle-building surplus (+200 to +300 kcal lean surplus)",
        listOf("Chest", "Back", "Shoulders", "Quadriceps", "Hamstrings", "Arms")
    ),
    FUNCTIONAL_ATHLETE(
        7,
        "PROGRAM 7: FUNCTIONAL ATHLETE",
        "Multi-planar functional strength, mobility, balance, coordination & conditioning.",
        ExperienceLevel.BEGINNER,
        "Performance athletic nutrition",
        listOf("Full Body", "Core", "Glutes", "Shoulders", "Cardio")
    ),
    CALISTHENICS_ATHLETE(
        8,
        "PROGRAM 8: CALISTHENICS ATHLETE",
        "Relative bodyweight mastery across push-ups, pull-ups, dips, core & skill work.",
        ExperienceLevel.BEGINNER,
        "Lean bodyweight performance nutrition",
        listOf("Back", "Chest", "Shoulders", "Triceps", "Abs")
    );

    companion object {
        fun fromId(raw: String): TransformationProgramId =
            entries.firstOrNull {
                it.name.equals(raw, ignoreCase = true) ||
                    it.name.lowercase().replace("_", "") == raw.lowercase().replace("_", "")
            } ?: AESTHETIC_PHYSIQUE
    }
}

data class TransformationStageSpec(
    val stageNumber: Int,
    val title: String,
    val windowLabel: String,
    val focusSummary: String
)

val TRANSFORMATION_STAGES = listOf(
    TransformationStageSpec(1, "STAGE 1: INITIAL ASSESSMENT", "Week 1", "Baseline weight, waist/hip measurements, allergies, and readiness."),
    TransformationStageSpec(2, "STAGE 2: MOVEMENT ADAPTATION", "Weeks 2-4", "Clean movement patterns, joint stability, and controlled tempo."),
    TransformationStageSpec(3, "STAGE 3: FITNESS FOUNDATION", "Weeks 5-10", "Cardiovascular capacity, daily step habits, and consistent sets."),
    TransformationStageSpec(4, "STAGE 4: FAT REDUCTION", "Adaptive Block", "Moderate sustainable calorie deficit with high protein & resistance work."),
    TransformationStageSpec(5, "STAGE 5: STRENGTH DEVELOPMENT", "Adaptive Block", "Compound lift efficiency via Double Progression & progressive loading."),
    TransformationStageSpec(6, "STAGE 6: MUSCLE DEVELOPMENT", "Adaptive Block", "Targeted hypertrophy volume within weekly recovery capacity."),
    TransformationStageSpec(7, "STAGE 7: PHYSIQUE SPECIALIZATION", "Adaptive Block", "Prioritize lateral delts, lat width, upper chest, arms, and lean waist."),
    TransformationStageSpec(8, "STAGE 8: MAINTENANCE", "Long-Term Habit", "Maintain muscle, healthy body composition, and sustainable habits.")
)

data class BodyAssessmentInput(
    val age: Int,
    val sex: String, // "male" | "female" | "other"
    val heightCm: Double,
    val currentWeightKg: Double,
    val targetWeightKg: Double,
    val waistCm: Double,
    val hipCm: Double,
    val measuredBodyFatPct: Double?,
    val experience: ExperienceLevel,
    val activityLevel: String,
    val equipment: List<String>,
    val workoutDaysPerWeek: Int,
    val dietaryApproach: String,
    val foodAllergies: String,
    val injuries: String,
    val desiredPhysique: String,
    val selectedProgram: TransformationProgramId
)

data class BodyClassificationResult(
    val somatotypeTrait: String,
    val somatotypeNote: String,
    val bodyCompositionCategory: String,
    val physiqueDescription: String,
    val bodyShape: String,
    val disclaimer: String
)

data class BodyAssessmentReport(
    val bmi: Double,
    val bmiClassification: String,
    val healthyWeightMinKg: Double,
    val healthyWeightMaxKg: Double,
    val waistToHeightRatio: Double,
    val waistToHipRatio: Double,
    val bodyFatPct: Double?,
    val bodyFatIsMeasured: Boolean,
    val bmrKcal: Int,
    val tdeeKcal: Int,
    val recommendedCaloriesKcal: Int,
    val proteinTargetG: Int,
    val carbsTargetG: Int,
    val fatTargetG: Int,
    val waterTargetMl: Int,
    val safetyFloorApplied: Boolean,
    val classification: BodyClassificationResult,
    val recommendedProgram: TransformationProgramId,
    val recommendationRationale: String,
    val firstMilestone: String,
    val longTermTarget: String,
    val estimatedTimelineWeeks: Int,
    val adaptiveStageOrder: List<Int>
)

object BodyAssessmentEngine {

    fun classifyBmi(bmi: Double): String = when {
        bmi < 18.5 -> "Underweight"
        bmi < 25.0 -> "Healthy weight"
        bmi < 30.0 -> "Overweight"
        bmi < 35.0 -> "Obesity Class I"
        bmi < 40.0 -> "Obesity Class II"
        else -> "Obesity Class III"
    }

    fun estimateBodyFatFromAnthropometry(input: BodyAssessmentInput): Double? {
        if (input.heightCm <= 100.0 || input.waistCm <= 40.0) return null
        val isFemale = input.sex.equals("female", ignoreCase = true)
        val estNeckCm = if (isFemale) max(29.0, input.waistCm * 0.42) else max(33.0, input.waistCm * 0.44)

        if (isFemale && input.hipCm > 50.0 && input.waistCm + input.hipCm > estNeckCm) {
            val valEst = 495.0 / (1.29579 - 0.35004 * log10(input.waistCm + input.hipCm - estNeckCm) + 0.221 * log10(input.heightCm)) - 450.0
            if (valEst.isFinite() && valEst in 8.0..58.0) return (valEst * 10.0).roundToInt() / 10.0
        }

        if (input.waistCm > estNeckCm) {
            val valEst = 495.0 / (1.0324 - 0.19077 * log10(input.waistCm - estNeckCm) + 0.15456 * log10(input.heightCm)) - 450.0
            if (valEst.isFinite() && valEst in 5.0..55.0) return (valEst * 10.0).roundToInt() / 10.0
        }

        val hM = input.heightCm / 100.0
        val bmi = input.currentWeightKg / (hM * hM)
        val sexFactor = if (input.sex.equals("male", ignoreCase = true)) 1.0 else 0.0
        val fallback = (1.2 * bmi + 0.23 * input.age - 10.8 * sexFactor - 5.4).coerceIn(5.0, 58.0)
        return (fallback * 10.0).roundToInt() / 10.0
    }

    fun getAdaptiveStageOrder(
        program: TransformationProgramId,
        experience: ExperienceLevel,
        bmi: Double
    ): List<Int> {
        if (experience == ExperienceLevel.BEGINNER) {
            return if (program == TransformationProgramId.WEIGHT_LOSS || program == TransformationProgramId.FAT_LOSS_MUSCLE || bmi >= 27.0) {
                listOf(1, 2, 3, 4, 5, 6, 7, 8)
            } else {
                listOf(1, 2, 3, 5, 6, 4, 7, 8)
            }
        }
        return when (program) {
            TransformationProgramId.WEIGHT_LOSS, TransformationProgramId.FAT_LOSS_MUSCLE -> listOf(1, 3, 4, 5, 6, 7, 8)
            TransformationProgramId.BODY_RECOMPOSITION -> listOf(1, 3, 5, 4, 6, 7, 8)
            TransformationProgramId.AESTHETIC_PHYSIQUE, TransformationProgramId.MUSCULAR_BODYBUILDING -> listOf(1, 5, 6, 7, 4, 8)
            TransformationProgramId.FUNCTIONAL_ATHLETE, TransformationProgramId.CALISTHENICS_ATHLETE -> listOf(1, 2, 3, 5, 7, 8)
            TransformationProgramId.LEAN_ATHLETIC -> listOf(1, 3, 5, 6, 4, 7, 8)
        }
    }

    fun evaluate(input: BodyAssessmentInput, latestShoulderCm: Double? = null): BodyAssessmentReport {
        val heightM = max(1.2, input.heightCm / 100.0)
        val bmiRaw = input.currentWeightKg / (heightM * heightM)
        val bmi = (bmiRaw * 10.0).roundToInt() / 10.0
        val bmiCategory = classifyBmi(bmi)
        val minHealthy = ((18.5 * heightM * heightM) * 10.0).roundToInt() / 10.0
        val maxHealthy = ((24.9 * heightM * heightM) * 10.0).roundToInt() / 10.0

        val whtr = ((input.waistCm / max(120.0, input.heightCm)) * 100.0).roundToInt() / 100.0
        val whr = ((input.waistCm / max(50.0, input.hipCm)) * 100.0).roundToInt() / 100.0

        val isMeasuredBf = input.measuredBodyFatPct != null && input.measuredBodyFatPct in 3.0..60.0
        val effectiveBf = if (isMeasuredBf) input.measuredBodyFatPct else estimateBodyFatFromAnthropometry(input)

        val shoulderCm = latestShoulderCm ?: (input.waistCm * 1.34)
        val estBfNum = effectiveBf ?: 20.0
        val isFemale = input.sex.equals("female", ignoreCase = true)

        val somatotypeTrait = when {
            bmi < 20.5 && whtr < 0.45 -> "Ectomorph characteristics"
            bmi >= 26.5 || whtr >= 0.53 -> "Endomorph characteristics"
            else -> "Mesomorph characteristics"
        }
        val somatotypeNote = when (somatotypeTrait) {
            "Ectomorph characteristics" -> "Lighter frame tendency — prioritize sufficient calories, compound lifts, and sleep."
            "Endomorph characteristics" -> "Higher energy-storage tendency — combine structured resistance sets with steady daily steps."
            else -> "Balanced frame proportions — responds well to progressive resistance and protein consistency."
        }

        val highBf = if (isFemale) 30.0 else 23.0
        val leanBf = if (isFemale) 21.0 else 14.0
        val physiqueDesc = when {
            bmi < 18.5 -> "Skinny"
            bmi < 23.5 && whtr >= 0.49 && estBfNum >= highBf -> "Skinny fat"
            bmi >= 27.5 && estBfNum >= highBf + 3.0 -> "Overweight"
            estBfNum <= leanBf && (shoulderCm / max(1.0, input.waistCm)) >= 1.38 && bmi >= 23.0 -> "Muscular"
            estBfNum <= leanBf + 3.0 && (shoulderCm / max(1.0, input.waistCm)) >= 1.30 -> "Athletic"
            estBfNum <= leanBf + 4.0 -> "Lean"
            bmi < 21.5 -> "Slim"
            else -> "Average"
        }

        val swr = shoulderCm / max(50.0, input.waistCm)
        val bodyShape = when {
            whtr >= 0.56 || whr >= 0.98 -> "Oval"
            swr >= 1.40 -> "Inverted triangle"
            swr >= 1.26 && whr < 0.92 -> "Trapezoid"
            input.hipCm > shoulderCm * 0.95 && whr < 0.85 -> "Triangle"
            else -> "Rectangle"
        }

        val classification = BodyClassificationResult(
            somatotypeTrait = somatotypeTrait,
            somatotypeNote = somatotypeNote,
            bodyCompositionCategory = bmiCategory,
            physiqueDescription = physiqueDesc,
            bodyShape = bodyShape,
            disclaimer = "Somatotype traits, body shape, and anthropometric estimates are descriptive fitness guides—never medical diagnoses."
        )

        val onlyBodyweight = input.equipment.isNotEmpty() && input.equipment.all {
            it.contains("bodyweight", true) || it.contains("pull", true) || it.contains("band", true)
        }
        val hasInjury = input.injuries.isNotBlank() && !input.injuries.equals("none", ignoreCase = true)

        // Never assign high specialization to beginners
        val (recProgram, recRationale) = when {
            input.experience == ExperienceLevel.BEGINNER -> when {
                bmi >= 28.0 || whtr >= 0.56 -> TransformationProgramId.WEIGHT_LOSS to
                    "Safe beginner path prioritizing daily step habits, joint-friendly strength, and gradual fat loss."
                onlyBodyweight && input.desiredPhysique.contains("Calisthenics", true) -> TransformationProgramId.CALISTHENICS_ATHLETE to
                    "Matches bodyweight equipment using progressive push, pull, and core mechanics."
                physiqueDesc == "Skinny fat" || bmi >= 24.5 -> TransformationProgramId.BODY_RECOMPOSITION to
                    "Pairs beginner resistance training with adequate protein to trim waist fat while adding lean muscle."
                else -> TransformationProgramId.LEAN_ATHLETIC to
                    "Well-rounded beginner foundation before advanced physique specialization."
            }
            hasInjury && input.desiredPhysique.contains("Functional", true) -> TransformationProgramId.FUNCTIONAL_ATHLETE to
                "Focuses on joint-friendly mobility, stability, and functional strength."
            onlyBodyweight || input.desiredPhysique.contains("Calisthenics", true) -> TransformationProgramId.CALISTHENICS_ATHLETE to
                "Tailored to bodyweight & pull-up equipment across push, pull, dip, and core skills."
            bmi >= 27.5 || whtr >= 0.55 -> TransformationProgramId.FAT_LOSS_MUSCLE to
                "Combines progressive lifting with Zone 2 cardio and high protein to lose fat while keeping strength."
            input.desiredPhysique.contains("Bodybuilding", true) && input.experience == ExperienceLevel.ADVANCED -> TransformationProgramId.MUSCULAR_BODYBUILDING to
                "High-volume hypertrophy specialization suited to advanced recovery capacity."
            input.desiredPhysique.contains("Aesthetic", true) && input.workoutDaysPerWeek >= 4 -> TransformationProgramId.AESTHETIC_PHYSIQUE to
                "Targets shoulders, upper chest, lats, arms, legs, and lean waist across 4-6 days."
            input.desiredPhysique.contains("Functional", true) -> TransformationProgramId.FUNCTIONAL_ATHLETE to
                "Integrates multi-planar strength, mobility, balance, and aerobic conditioning."
            input.currentWeightKg > input.targetWeightKg + 3.0 -> TransformationProgramId.FAT_LOSS_MUSCLE to
                "Supports steady fat reduction toward target weight while preserving lean mass."
            else -> TransformationProgramId.BODY_RECOMPOSITION to
                "Balanced recomp plan for leaner waist ratios and steady strength progression."
        }

        val sexOffset = when {
            input.sex.equals("male", ignoreCase = true) -> 5
            input.sex.equals("female", ignoreCase = true) -> -161
            else -> -78
        }
        val bmrKcal = (10.0 * input.currentWeightKg + 6.25 * input.heightCm - 5 * input.age + sexOffset).roundToInt()
        val actMult = when (input.activityLevel.lowercase()) {
            "sedentary" -> 1.2
            "light" -> 1.375
            "active" -> 1.725
            "athlete" -> 1.9
            else -> 1.55
        }
        val tdeeKcal = (bmrKcal * actMult).roundToInt()

        val programOffset = when (input.selectedProgram) {
            TransformationProgramId.WEIGHT_LOSS -> -450
            TransformationProgramId.FAT_LOSS_MUSCLE -> -380
            TransformationProgramId.BODY_RECOMPOSITION -> -150
            TransformationProgramId.MUSCULAR_BODYBUILDING -> 240
            TransformationProgramId.AESTHETIC_PHYSIQUE -> if (input.currentWeightKg > input.targetWeightKg + 1.0) -260 else 120
            else -> if (input.currentWeightKg > input.targetWeightKg + 1.5) -300 else 0
        }
        val safeFloor = if (input.sex.equals("male", ignoreCase = true)) 1500 else 1200
        val rawCalories = tdeeKcal + programOffset
        val floorApplied = rawCalories < safeFloor
        val caloriesTarget = max(safeFloor, rawCalories)

        val refWeight = min(input.currentWeightKg, max(input.targetWeightKg, input.currentWeightKg * 0.92))
        val proteinMult = if (input.selectedProgram == TransformationProgramId.FAT_LOSS_MUSCLE || input.selectedProgram == TransformationProgramId.AESTHETIC_PHYSIQUE) 2.1 else 1.9
        val proteinG = (refWeight * proteinMult).roundToInt().coerceIn(95, 235)
        val fatG = max(45, ((caloriesTarget * 0.25) / 9.0).roundToInt())
        val carbsG = max(180, caloriesTarget - proteinG * 4 - fatG * 9) / 4
        val waterMl = (input.currentWeightKg * 36.0 + 300.0).roundToInt().coerceIn(2200, 4500)

        val deltaKg = kotlin.math.abs(input.currentWeightKg - input.targetWeightKg)
        val timelineWeeks = max(24, min(52, ceil(deltaKg / 0.4).toInt()))

        val firstMilestone = if (input.currentWeightKg > input.targetWeightKg + 2.0) {
            "Weeks 1-4: Complete ${input.workoutDaysPerWeek} sessions/wk & reduce ~1.5-2.0 kg steadily"
        } else {
            "Weeks 1-4: Master clean movement tempo, hit protein daily & add +1-2 reps per exercise"
        }

        val longTermTarget = "Target ~${input.targetWeightKg} kg (${bodyShape} -> balanced athletic physique) over ~$timelineWeeks estimated weeks"

        return BodyAssessmentReport(
            bmi = bmi,
            bmiClassification = bmiCategory,
            healthyWeightMinKg = minHealthy,
            healthyWeightMaxKg = maxHealthy,
            waistToHeightRatio = whtr,
            waistToHipRatio = whr,
            bodyFatPct = effectiveBf,
            bodyFatIsMeasured = isMeasuredBf,
            bmrKcal = bmrKcal,
            tdeeKcal = tdeeKcal,
            recommendedCaloriesKcal = caloriesTarget,
            proteinTargetG = proteinG,
            carbsTargetG = carbsG,
            fatTargetG = fatG,
            waterTargetMl = waterMl,
            safetyFloorApplied = floorApplied,
            classification = classification,
            recommendedProgram = recProgram,
            recommendationRationale = recRationale,
            firstMilestone = firstMilestone,
            longTermTarget = longTermTarget,
            estimatedTimelineWeeks = timelineWeeks,
            adaptiveStageOrder = getAdaptiveStageOrder(input.selectedProgram, input.experience, bmi)
        )
    }
}
