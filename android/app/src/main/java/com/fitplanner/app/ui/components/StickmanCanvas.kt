package com.fitplanner.app.ui.components

import androidx.compose.animation.core.RepeatMode
import androidx.compose.animation.core.animateFloat
import androidx.compose.animation.core.infiniteRepeatable
import androidx.compose.animation.core.rememberInfiniteTransition
import androidx.compose.animation.core.tween
import androidx.compose.foundation.Canvas
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.material3.MaterialTheme
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.StrokeCap
import androidx.compose.ui.unit.dp

/**
 * Native Compose Canvas biomechanical stickman animation supporting exercise-specific
 * joint kinematics (mirroring the web companion StickmanAnimator).
 */
@Composable
fun StickmanCanvas(
    animationKey: String,
    modifier: Modifier = Modifier
) {
    val transition = rememberInfiniteTransition(label = "exercise_kinematics")
    val t by transition.animateFloat(
        initialValue = 0f,
        targetValue = 1f,
        animationSpec = infiniteRepeatable(
            animation = tween(durationMillis = 1200),
            repeatMode = RepeatMode.Reverse
        ),
        label = "phase"
    )

    val bodyColor = MaterialTheme.colorScheme.onSurface
    val accentColor = Color(0xFF10B981)

    Canvas(
        modifier = modifier
            .fillMaxWidth()
            .height(180.dp)
    ) {
        val w = size.width
        val h = size.height
        val cx = w / 2f
        val floorY = h * 0.88f

        fun lerp(a: Float, b: Float) = a + (b - a) * t

        val hipY = when (animationKey) {
            "barbell_squat" -> lerp(h * 0.50f, h * 0.68f)
            "barbell_deadlift" -> lerp(h * 0.62f, h * 0.50f)
            "pull_up" -> lerp(h * 0.66f, h * 0.44f)
            else -> lerp(h * 0.52f, h * 0.58f)
        }
        val shoulderY = hipY - h * 0.24f
        val headY = shoulderY - h * 0.11f

        val handY = when (animationKey) {
            "overhead_press" -> lerp(shoulderY, h * 0.10f)
            "pull_up" -> h * 0.14f
            "barbell_bench_press" -> lerp(shoulderY - 40f, shoulderY - 12f)
            else -> lerp(shoulderY + 30f, shoulderY + 10f)
        }

        // Floor guide
        drawLine(
            color = bodyColor.copy(alpha = 0.15f),
            start = Offset(w * 0.12f, floorY),
            end = Offset(w * 0.88f, floorY),
            strokeWidth = 4f
        )

        // Torso
        drawLine(
            color = bodyColor,
            start = Offset(cx, shoulderY),
            end = Offset(cx, hipY),
            strokeWidth = 10f,
            cap = StrokeCap.Round
        )

        // Arms
        drawLine(bodyColor, Offset(cx, shoulderY), Offset(cx - 48f, handY), 8f, StrokeCap.Round)
        drawLine(bodyColor, Offset(cx, shoulderY), Offset(cx + 48f, handY), 8f, StrokeCap.Round)

        // Legs
        val kneeOffset = if (animationKey == "barbell_squat") lerp(16f, 44f) else 18f
        drawLine(bodyColor, Offset(cx, hipY), Offset(cx - kneeOffset, (hipY + floorY) / 2f), 9f, StrokeCap.Round)
        drawLine(bodyColor, Offset(cx - kneeOffset, (hipY + floorY) / 2f), Offset(cx - 24f, floorY), 9f, StrokeCap.Round)
        drawLine(bodyColor, Offset(cx, hipY), Offset(cx + kneeOffset, (hipY + floorY) / 2f), 9f, StrokeCap.Round)
        drawLine(bodyColor, Offset(cx + kneeOffset, (hipY + floorY) / 2f), Offset(cx + 24f, floorY), 9f, StrokeCap.Round)

        // Head & active joint markers
        drawCircle(color = bodyColor, radius = 16f, center = Offset(cx, headY))
        drawCircle(color = accentColor, radius = 6f, center = Offset(cx, shoulderY))
        drawCircle(color = accentColor, radius = 6f, center = Offset(cx, hipY))
    }
}
