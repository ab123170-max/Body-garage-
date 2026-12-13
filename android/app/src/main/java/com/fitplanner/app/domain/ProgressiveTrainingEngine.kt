package com.fitplanner.app.domain

import com.fitplanner.app.data.local.RecoveryLogEntity
import com.fitplanner.app.data.local.WorkoutSessionEntity
import org.json.JSONArray
import kotlin.math.max
import kotlin.math.roundToInt

enum class ProgressionMethod(val label: String) {
    DOUBLE_PROGRESSION("Double progression"),
    PROGRESSIVE_WEIGHT("Progressive weight loading"),
    REPETITION_PROGRESSION("Repetition progression"),
    SET_PROGRESSION("Set progression"),
    VOLUME_PROGRESSION("Training volume progression"),
    DIFFICULTY_PROGRESSION("Exercise difficulty progression"),
    DELOAD_RECOVERY("Deload and recovery management")
}

data class MuscleProgressionSummary(
    val muscle: String,
    val readinessPct: Int,
    val recoveryStatus: String,
    val weeklyVolumeKg: Int,
    val weeklySets: Int,
    val best1RmKg: Double,
    val strengthGainPct: Double
)

data class ProgressionRecommendation(
    val exerciseName: String,
    val currentWeightKg: Double,
    val suggestedWeightKg: Double,
    val suggestedReps: Int,
    val suggestedSets: Int,
    val method: ProgressionMethod,
    val headline: String,
    val plateauDetected: Boolean
)

object ProgressiveTrainingEngine {

    val TRACKED_MUSCLES = listOf(
        "Chest", "Back", "Shoulders", "Biceps", "Triceps",
        "Forearms", "Abs", "Quadriceps", "Hamstrings", "Glutes", "Calves"
    )

    fun evaluateNextSession(
        exerciseName: String,
        lastTopWeightKg: Double,
        lastAvgReps: Int,
        lastSets: Int,
        repRangeMin: Int,
        repRangeMax: Int,
        weightIncrementKg: Double,
        readinessPct: Int,
        hadFormBreakdown: Boolean,
        hasJointPain: Boolean
    ): ProgressionRecommendation {
        // Guardrail 1: Never force weight increases under poor recovery, pain, or form breakdown
        if (readinessPct < 55 || hadFormBreakdown || hasJointPain) {
            val deloadWeight = max(0.0, ((lastTopWeightKg * 0.90) * 2.0).roundToInt() / 2.0)
            val reducedSets = max(2, lastSets - 1)
            val reason = when {
                hasJointPain -> "Joint pain flagged — deload load & consider exercise swap"
                hadFormBreakdown -> "Technique breakdown detected — hold/trim weight for clean reps"
                else -> "Low recovery readiness ($readinessPct%) — trim 1 set & prioritize recovery"
            }
            return ProgressionRecommendation(
                exerciseName = exerciseName,
                currentWeightKg = lastTopWeightKg,
                suggestedWeightKg = deloadWeight,
                suggestedReps = repRangeMin,
                suggestedSets = reducedSets,
                method = ProgressionMethod.DELOAD_RECOVERY,
                headline = reason,
                plateauDetected = false
            )
        }

        // Rule: Increase repetitions before increasing weight
        if (lastAvgReps < repRangeMax) {
            val nextReps = minOf(repRangeMax, lastAvgReps + 1)
            return ProgressionRecommendation(
                exerciseName = exerciseName,
                currentWeightKg = lastTopWeightKg,
                suggestedWeightKg = lastTopWeightKg,
                suggestedReps = nextReps,
                suggestedSets = lastSets,
                method = ProgressionMethod.REPETITION_PROGRESSION,
                headline = "Add +1 rep cleanly ($lastTopWeightKg kg x $nextReps reps) before raising weight",
                plateauDetected = false
            )
        }

        // Upper repetition target reached cleanly -> small weight increment
        val nextWeight = ((lastTopWeightKg + weightIncrementKg) * 2.0).roundToInt() / 2.0
        return ProgressionRecommendation(
            exerciseName = exerciseName,
            currentWeightKg = lastTopWeightKg,
            suggestedWeightKg = nextWeight,
            suggestedReps = repRangeMin,
            suggestedSets = lastSets,
            method = ProgressionMethod.DOUBLE_PROGRESSION,
            headline = "Upper rep target hit ($repRangeMax reps) -> +$weightIncrementKg kg to $nextWeight kg x $repRangeMin reps",
            plateauDetected = false
        )
    }

    fun summarize11Muscles(
        workouts: List<WorkoutSessionEntity>,
        recoveryLogs: List<RecoveryLogEntity>
    ): List<MuscleProgressionSummary> {
        val latestReadiness = recoveryLogs.firstOrNull()?.readinessScore ?: 84
        val setsByMuscle = mutableMapOf<String, Int>()
        val volByMuscle = mutableMapOf<String, Double>()
        val first1RmByMuscle = mutableMapOf<String, Double>()
        val last1RmByMuscle = mutableMapOf<String, Double>()

        // Process chronologically (oldest first)
        workouts.sortedBy { it.completedAt }.forEach { wk ->
            val arr = runCatching { JSONArray(wk.exercisesJson) }.getOrNull() ?: return@forEach
            for (i in 0 until arr.length()) {
                val exObj = arr.optJSONObject(i) ?: continue
                val musclesArr = exObj.optJSONArray("primaryMuscles") ?: continue
                val setsArr = exObj.optJSONArray("sets") ?: continue
                var completedSets = 0
                var exVol = 0.0
                var exBest1Rm = 0.0
                for (j in 0 until setsArr.length()) {
                    val s = setsArr.optJSONObject(j) ?: continue
                    if (!s.optBoolean("completed", false)) continue
                    val w = s.optDouble("weightKg", 0.0)
                    val r = s.optInt("reps", 0)
                    if (r <= 0) continue
                    completedSets++
                    exVol += w * r
                    val e1rm = w * (1.0 + r / 30.0)
                    if (e1rm > exBest1Rm) exBest1Rm = e1rm
                }
                for (mIdx in 0 until musclesArr.length()) {
                    val m = musclesArr.optString(mIdx)
                    if (m !in TRACKED_MUSCLES) continue
                    setsByMuscle[m] = (setsByMuscle[m] ?: 0) + completedSets
                    volByMuscle[m] = (volByMuscle[m] ?: 0.0) + exVol
                    if (exBest1Rm > 0.0) {
                        if (!first1RmByMuscle.containsKey(m)) first1RmByMuscle[m] = exBest1Rm
                        last1RmByMuscle[m] = max(last1RmByMuscle[m] ?: 0.0, exBest1Rm)
                    }
                }
            }
        }

        return TRACKED_MUSCLES.map { muscle ->
            val sets = setsByMuscle[muscle] ?: 0
            val readiness = (latestReadiness - minOf(20, sets * 2)).coerceIn(35, 98)
            val status = when {
                readiness >= 75 -> "Ready"
                readiness >= 55 -> "Moderate Fatigue"
                else -> "Needs Recovery"
            }
            val first = first1RmByMuscle[muscle] ?: 0.0
            val last = last1RmByMuscle[muscle] ?: 0.0
            val gainPct = if (first > 0.0 && last > first) (((last - first) / first) * 1000.0).roundToInt() / 10.0 else 0.0
            MuscleProgressionSummary(
                muscle = muscle,
                readinessPct = readiness,
                recoveryStatus = status,
                weeklyVolumeKg = (volByMuscle[muscle] ?: 0.0).roundToInt(),
                weeklySets = sets,
                best1RmKg = (last * 10.0).roundToInt() / 10.0,
                strengthGainPct = gainPct
            )
        }
    }
}
