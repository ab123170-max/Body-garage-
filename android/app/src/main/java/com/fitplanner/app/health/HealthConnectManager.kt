package com.fitplanner.app.health

import android.content.Context
import androidx.health.connect.client.HealthConnectClient
import androidx.health.connect.client.permission.HealthPermission
import androidx.health.connect.client.records.ActiveCaloriesBurnedRecord
import androidx.health.connect.client.records.DistanceRecord
import androidx.health.connect.client.records.ExerciseSessionRecord
import androidx.health.connect.client.records.HeartRateRecord
import androidx.health.connect.client.records.HeightRecord
import androidx.health.connect.client.records.SleepSessionRecord
import androidx.health.connect.client.records.StepsRecord
import androidx.health.connect.client.records.WeightRecord
import androidx.health.connect.client.request.AggregateRequest
import androidx.health.connect.client.request.ReadRecordsRequest
import androidx.health.connect.client.time.TimeRangeFilter
import java.time.Instant
import java.time.LocalDate
import java.time.ZoneId

data class HealthConnectDailySnapshot(
    val available: Boolean,
    val steps: Long?,
    val distanceMeters: Double?,
    val activeCaloriesKcal: Double?,
    val latestWeightKg: Double?,
    val sleepHours: Double?
)

class HealthConnectManager(private val context: Context) {

    val requiredPermissions: Set<String> = setOf(
        HealthPermission.getReadPermission(StepsRecord::class),
        HealthPermission.getWritePermission(StepsRecord::class),
        HealthPermission.getReadPermission(ExerciseSessionRecord::class),
        HealthPermission.getWritePermission(ExerciseSessionRecord::class),
        HealthPermission.getReadPermission(DistanceRecord::class),
        HealthPermission.getReadPermission(ActiveCaloriesBurnedRecord::class),
        HealthPermission.getReadPermission(HeartRateRecord::class),
        HealthPermission.getReadPermission(SleepSessionRecord::class),
        HealthPermission.getReadPermission(WeightRecord::class),
        HealthPermission.getWritePermission(WeightRecord::class),
        HealthPermission.getReadPermission(HeightRecord::class)
    )

    fun isSdkAvailable(): Boolean {
        return HealthConnectClient.getSdkStatus(context) == HealthConnectClient.SDK_AVAILABLE
    }

    suspend fun getGrantedPermissions(): Set<String> {
        if (!isSdkAvailable()) return emptySet()
        val client = HealthConnectClient.getOrCreate(context)
        return client.permissionController.getGrantedPermissions()
    }

    suspend fun readTodaySnapshot(): HealthConnectDailySnapshot {
        if (!isSdkAvailable()) {
            return HealthConnectDailySnapshot(false, null, null, null, null, null)
        }
        val client = HealthConnectClient.getOrCreate(context)
        val granted = client.permissionController.getGrantedPermissions()

        val zone = ZoneId.systemDefault()
        val startOfDay = LocalDate.now(zone).atStartOfDay(zone).toInstant()
        val now = Instant.now()
        val range = TimeRangeFilter.between(startOfDay, now)

        val steps = if (HealthPermission.getReadPermission(StepsRecord::class) in granted) {
            client.aggregate(AggregateRequest(setOf(StepsRecord.COUNT_TOTAL), range))[StepsRecord.COUNT_TOTAL]
        } else null

        val distance = if (HealthPermission.getReadPermission(DistanceRecord::class) in granted) {
            client.aggregate(AggregateRequest(setOf(DistanceRecord.DISTANCE_TOTAL), range))[DistanceRecord.DISTANCE_TOTAL]?.inMeters
        } else null

        val activeKcal = if (HealthPermission.getReadPermission(ActiveCaloriesBurnedRecord::class) in granted) {
            client.aggregate(AggregateRequest(setOf(ActiveCaloriesBurnedRecord.ACTIVE_CALORIES_TOTAL), range))[ActiveCaloriesBurnedRecord.ACTIVE_CALORIES_TOTAL]?.inKilocalories
        } else null

        val latestWeight = if (HealthPermission.getReadPermission(WeightRecord::class) in granted) {
            val res = client.readRecords(
                ReadRecordsRequest(
                    WeightRecord::class,
                    timeRangeFilter = TimeRangeFilter.between(now.minusSeconds(86400 * 30), now)
                )
            )
            res.records.lastOrNull()?.weight?.inKilograms
        } else null

        val sleepHours = if (HealthPermission.getReadPermission(SleepSessionRecord::class) in granted) {
            val res = client.readRecords(
                ReadRecordsRequest(
                    SleepSessionRecord::class,
                    timeRangeFilter = TimeRangeFilter.between(startOfDay.minusSeconds(3600 * 14), now)
                )
            )
            val totalSeconds = res.records.sumOf {
                java.time.Duration.between(it.startTime, it.endTime).seconds
            }
            if (totalSeconds > 0) totalSeconds / 3600.0 else null
        } else null

        return HealthConnectDailySnapshot(
            available = true,
            steps = steps,
            distanceMeters = distance,
            activeCaloriesKcal = activeKcal,
            latestWeightKg = latestWeight,
            sleepHours = sleepHours
        )
    }
}
