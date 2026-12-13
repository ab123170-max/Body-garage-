package com.fitplanner.app.data.local

import android.content.Context
import androidx.room.Dao
import androidx.room.Database
import androidx.room.Entity
import androidx.room.Insert
import androidx.room.OnConflictStrategy
import androidx.room.PrimaryKey
import androidx.room.Query
import androidx.room.Room
import androidx.room.RoomDatabase
import kotlinx.coroutines.flow.Flow

@Entity(tableName = "workout_sessions")
data class WorkoutSessionEntity(
    @PrimaryKey val id: String,
    val name: String,
    val category: String,
    val startedAt: String,
    val completedAt: String,
    val durationSeconds: Int,
    val estimatedCaloriesBurned: Int,
    val totalVolumeKg: Double,
    val exercisesJson: String,
    val sourceDevice: String = "android",
    val updatedAt: String,
    val pendingSync: Boolean = true
)

@Entity(tableName = "nutrition_entries")
data class NutritionEntryEntity(
    @PrimaryKey val id: String,
    val date: String,
    val mealType: String,
    val foodName: String,
    val brand: String? = null,
    val barcode: String? = null,
    val servingGrams: Double,
    val caloriesKcal: Int,
    val proteinG: Double,
    val carbsG: Double,
    val fatG: Double,
    val fiberG: Double,
    val isEstimated: Boolean = true,
    val source: String,
    val updatedAt: String,
    val pendingSync: Boolean = true
)

@Entity(tableName = "weight_entries")
data class WeightEntryEntity(
    @PrimaryKey val id: String,
    val date: String,
    val weightKg: Double,
    val bodyFatPct: Double? = null,
    val source: String,
    val updatedAt: String,
    val pendingSync: Boolean = true
)

@Entity(tableName = "walking_sessions")
data class WalkingSessionEntity(
    @PrimaryKey val id: String,
    val date: String,
    val startedAt: String,
    val endedAt: String,
    val durationSeconds: Int,
    val steps: Int,
    val distanceMeters: Double,
    val estimatedKcal: Int,
    val gpsEnabled: Boolean,
    val routePointsJson: String,
    val stepSource: String,
    val updatedAt: String,
    val pendingSync: Boolean = true
)

@Entity(tableName = "recovery_logs")
data class RecoveryLogEntity(
    @PrimaryKey val date: String,
    val sleepHours: Double,
    val sleepSource: String,
    val sorenessLevel: Int,
    val readinessScore: Int,
    val restDay: Boolean,
    val stretchingCompleted: Boolean,
    val mobilityMinutes: Int,
    val updatedAt: String,
    val pendingSync: Boolean = true
)

@Entity(tableName = "body_measurements")
data class BodyMeasurementEntity(
    @PrimaryKey val id: String,
    val date: String,
    val weightKg: Double,
    val waistCm: Double,
    val hipCm: Double,
    val chestCm: Double,
    val shoulderCm: Double,
    val armCm: Double,
    val thighCm: Double,
    val estimatedBodyFatPct: Double? = null,
    val bodyFatMethod: String = "none",
    val updatedAt: String
)

@Entity(tableName = "progress_photos")
data class ProgressPhotoEntity(
    @PrimaryKey val id: String,
    val date: String,
    val angle: String,
    val stageNumber: Int,
    val localUri: String,
    val note: String? = null,
    val updatedAt: String
)

@Dao
interface FitPlannerDao {
    @Query("SELECT * FROM workout_sessions ORDER BY completedAt DESC")
    fun observeWorkouts(): Flow<List<WorkoutSessionEntity>>

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun upsertWorkout(item: WorkoutSessionEntity)

    @Query("SELECT * FROM nutrition_entries WHERE date = :date ORDER BY updatedAt DESC")
    fun observeNutritionForDate(date: String): Flow<List<NutritionEntryEntity>>

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun upsertNutrition(item: NutritionEntryEntity)

    @Query("SELECT * FROM weight_entries ORDER BY date ASC")
    fun observeWeights(): Flow<List<WeightEntryEntity>>

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun upsertWeight(item: WeightEntryEntity)

    @Query("SELECT * FROM walking_sessions ORDER BY startedAt DESC")
    fun observeWalks(): Flow<List<WalkingSessionEntity>>

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun upsertWalk(item: WalkingSessionEntity)

    @Query("SELECT * FROM recovery_logs ORDER BY date DESC")
    fun observeRecovery(): Flow<List<RecoveryLogEntity>>

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun upsertRecovery(item: RecoveryLogEntity)

    @Query("SELECT * FROM body_measurements ORDER BY date ASC")
    fun observeBodyMeasurements(): Flow<List<BodyMeasurementEntity>>

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun upsertBodyMeasurement(item: BodyMeasurementEntity)

    @Query("SELECT * FROM progress_photos ORDER BY date DESC")
    fun observeProgressPhotos(): Flow<List<ProgressPhotoEntity>>

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun upsertProgressPhoto(item: ProgressPhotoEntity)
}

@Database(
    entities = [
        WorkoutSessionEntity::class,
        NutritionEntryEntity::class,
        WeightEntryEntity::class,
        WalkingSessionEntity::class,
        RecoveryLogEntity::class,
        BodyMeasurementEntity::class,
        ProgressPhotoEntity::class
    ],
    version = 2,
    exportSchema = false
)
abstract class FitPlannerDatabase : RoomDatabase() {
    abstract fun dao(): FitPlannerDao

    companion object {
        @Volatile
        private var INSTANCE: FitPlannerDatabase? = null

        fun getInstance(context: Context): FitPlannerDatabase {
            return INSTANCE ?: synchronized(this) {
                INSTANCE ?: Room.databaseBuilder(
                    context.applicationContext,
                    FitPlannerDatabase::class.java,
                    "fit_planner_room.db"
                ).fallbackToDestructiveMigration().build().also { INSTANCE = it }
            }
        }
    }
}
