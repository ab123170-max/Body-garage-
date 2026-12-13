package com.fitplanner.app.sync

import android.content.Context
import androidx.work.BackoffPolicy
import androidx.work.Constraints
import androidx.work.CoroutineWorker
import androidx.work.ExistingPeriodicWorkPolicy
import androidx.work.NetworkType
import androidx.work.PeriodicWorkRequestBuilder
import androidx.work.WorkManager
import androidx.work.WorkerParameters
import com.fitplanner.app.BuildConfig
import com.fitplanner.app.data.local.FitPlannerDatabase
import com.fitplanner.app.data.preferences.UserPreferencesStore
import kotlinx.coroutines.flow.first
import okhttp3.MediaType.Companion.toMediaType
import okhttp3.OkHttpClient
import okhttp3.Request
import okhttp3.RequestBody.Companion.toRequestBody
import org.json.JSONArray
import org.json.JSONObject
import java.util.concurrent.TimeUnit

class SyncWorker(
    appContext: Context,
    params: WorkerParameters
) : CoroutineWorker(appContext, params) {

    private val httpClient = OkHttpClient.Builder()
        .connectTimeout(15, TimeUnit.SECONDS)
        .readTimeout(20, TimeUnit.SECONDS)
        .build()

    override suspend fun doWork(): Result {
        val prefsStore = UserPreferencesStore(applicationContext)
        val prefs = prefsStore.prefsFlow.first()
        val token = prefs.authToken ?: return Result.success()

        val db = FitPlannerDatabase.getInstance(applicationContext).dao()
        val workouts = db.observeWorkouts().first()
        val weights = db.observeWeights().first()
        val walks = db.observeWalks().first()
        val recovery = db.observeRecovery().first()

        val payload = JSONObject().apply {
            put("clientTimestamp", java.time.Instant.now().toString())
            put("device", "android")
            put("state", JSONObject().apply {
                put("profile", JSONObject().apply {
                    put("id", prefs.userEmail)
                    put("email", prefs.userEmail)
                    put("name", prefs.userName)
                    put("goal", prefs.goal)
                    put("dailyCalorieTarget", prefs.dailyCalorieTarget)
                    put("dailyStepGoal", prefs.dailyStepGoal)
                    put("dailyWaterMlGoal", prefs.dailyWaterMlGoal)
                    put("targetWeightKg", prefs.targetWeightKg)
                    put("updatedAt", java.time.Instant.now().toString())
                })
                put("workouts", JSONArray().apply {
                    workouts.forEach { w ->
                        put(JSONObject().apply {
                            put("id", w.id)
                            put("name", w.name)
                            put("category", w.category)
                            put("startedAt", w.startedAt)
                            put("completedAt", w.completedAt)
                            put("durationSeconds", w.durationSeconds)
                            put("estimatedCaloriesBurned", w.estimatedCaloriesBurned)
                            put("totalVolumeKg", w.totalVolumeKg)
                            put("exercises", JSONArray(w.exercisesJson))
                            put("sourceDevice", "android")
                            put("updatedAt", w.updatedAt)
                        })
                    }
                })
                put("weightHistory", JSONArray().apply {
                    weights.forEach { wt ->
                        put(JSONObject().apply {
                            put("id", wt.id)
                            put("date", wt.date)
                            put("weightKg", wt.weightKg)
                            put("source", wt.source)
                            put("updatedAt", wt.updatedAt)
                        })
                    }
                })
                put("walkingSessions", JSONArray().apply {
                    walks.forEach { wk ->
                        put(JSONObject().apply {
                            put("id", wk.id)
                            put("date", wk.date)
                            put("startedAt", wk.startedAt)
                            put("endedAt", wk.endedAt)
                            put("durationSeconds", wk.durationSeconds)
                            put("steps", wk.steps)
                            put("distanceMeters", wk.distanceMeters)
                            put("estimatedKcal", wk.estimatedKcal)
                            put("gpsEnabled", wk.gpsEnabled)
                            put("routePoints", JSONArray(wk.routePointsJson))
                            put("stepSource", wk.stepSource)
                            put("updatedAt", wk.updatedAt)
                        })
                    }
                })
                put("recoveryLogs", JSONArray().apply {
                    recovery.forEach { r ->
                        put(JSONObject().apply {
                            put("date", r.date)
                            put("sleepHours", r.sleepHours)
                            put("sleepSource", r.sleepSource)
                            put("sorenessLevel", r.sorenessLevel)
                            put("readinessScore", r.readinessScore)
                            put("restDay", r.restDay)
                            put("stretchingCompleted", r.stretchingCompleted)
                            put("mobilityMinutes", r.mobilityMinutes)
                            put("updatedAt", r.updatedAt)
                        })
                    }
                })
                put("customRoutines", JSONArray())
                put("nutrition", JSONArray())
                put("waterLogs", JSONArray())
                put("healthConnect", JSONObject())
                put("notifications", JSONObject().apply {
                    put("updatedAt", java.time.Instant.now().toString())
                })
            })
        }

        val req = Request.Builder()
            .url("${BuildConfig.SYNC_BASE_URL}/api/sync/push")
            .addHeader("Authorization", "Bearer $token")
            .post(payload.toString().toRequestBody("application/json".toMediaType()))
            .build()

        return try {
            httpClient.newCall(req).execute().use { res ->
                if (res.isSuccessful) {
                    prefsStore.updateSyncTimestamp(java.time.Instant.now().toString())
                    Result.success()
                } else if (res.code in 500..599) {
                    Result.retry()
                } else {
                    Result.failure()
                }
            }
        } catch (_: Exception) {
            Result.retry()
        }
    }

    companion object {
        private const val WORK_NAME = "fit_planner_periodic_sync"

        fun schedulePeriodicSync(context: Context) {
            val constraints = Constraints.Builder()
                .setRequiredNetworkType(NetworkType.CONNECTED)
                .setRequiresBatteryNotLow(true)
                .build()

            val request = PeriodicWorkRequestBuilder<SyncWorker>(30, TimeUnit.MINUTES)
                .setConstraints(constraints)
                .setBackoffCriteria(BackoffPolicy.EXPONENTIAL, 5, TimeUnit.MINUTES)
                .build()

            WorkManager.getInstance(context).enqueueUniquePeriodicWork(
                WORK_NAME,
                ExistingPeriodicWorkPolicy.KEEP,
                request
            )
        }
    }
}
