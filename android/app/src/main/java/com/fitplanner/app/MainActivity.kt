package com.fitplanner.app

import android.Manifest
import android.os.Build
import android.os.Bundle
import androidx.activity.ComponentActivity
import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.compose.setContent
import androidx.activity.enableEdgeToEdge
import androidx.activity.result.PickVisualMediaRequest
import androidx.activity.result.contract.ActivityResultContracts
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.FitnessCenter
import androidx.compose.material.icons.filled.Home
import androidx.compose.material.icons.filled.Person
import androidx.compose.material.icons.filled.Settings
import androidx.compose.material.icons.filled.TrendingUp
import androidx.compose.material3.Button
import androidx.compose.material3.Card
import androidx.compose.material3.CardDefaults
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.NavigationBar
import androidx.compose.material3.NavigationBarItem
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.Scaffold
import androidx.compose.material3.Switch
import androidx.compose.material3.Text
import androidx.compose.material3.TopAppBar
import androidx.compose.runtime.Composable
import androidx.compose.runtime.collectAsState
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.ui.unit.dp
import androidx.core.splashscreen.SplashScreen.Companion.installSplashScreen
import androidx.health.connect.client.PermissionController
import androidx.lifecycle.viewmodel.compose.viewModel
import androidx.navigation.compose.NavHost
import androidx.navigation.compose.composable
import androidx.navigation.compose.currentBackStackEntryAsState
import androidx.navigation.compose.rememberNavController
import com.fitplanner.app.domain.TRANSFORMATION_STAGES
import com.fitplanner.app.domain.TransformationProgramId
import com.fitplanner.app.ui.FitPlannerViewModel
import com.fitplanner.app.ui.components.StickmanCanvas
import com.fitplanner.app.ui.theme.FitPlannerTheme

class MainActivity : ComponentActivity() {
    override fun onCreate(savedInstanceState: Bundle?) {
        installSplashScreen()
        super.onCreate(savedInstanceState)
        enableEdgeToEdge()
        setContent {
            val vm: FitPlannerViewModel = viewModel()
            val prefs by vm.prefs.collectAsState()
            FitPlannerTheme(
                darkTheme = prefs.darkTheme,
                dynamicColor = prefs.dynamicColor
            ) {
                FitPlannerNativeApp(vm)
            }
        }
    }
}

@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun FitPlannerNativeApp(vm: FitPlannerViewModel) {
    val navController = rememberNavController()
    val backStack by navController.currentBackStackEntryAsState()
    val currentRoute = backStack?.destination?.route ?: "splash"

    val prefs by vm.prefs.collectAsState()
    val report by vm.assessmentReport.collectAsState()
    val workouts by vm.workouts.collectAsState()
    val weights by vm.weights.collectAsState()
    val measurements by vm.bodyMeasurements.collectAsState()
    val photos by vm.progressPhotos.collectAsState()
    val muscleSummaries by vm.muscleSummaries.collectAsState()
    val healthSnapshot by vm.healthSnapshot.collectAsState()

    val isNe = prefs.language == "ne"

    val hcPermissionLauncher = rememberLauncherForActivityResult(
        contract = PermissionController.createRequestPermissionResultContract()
    ) {
        vm.refreshHealthConnect()
    }

    val notificationPermissionLauncher = rememberLauncherForActivityResult(
        contract = ActivityResultContracts.RequestPermission()
    ) { }

    val photoPickerLauncher = rememberLauncherForActivityResult(
        contract = ActivityResultContracts.PickVisualMedia()
    ) { uri ->
        if (uri != null) {
            vm.saveProgressPhoto(uri.toString(), "front", "Check-in Stage ${prefs.currentStage}")
        }
    }

    val mainTabs = setOf("home", "workouts", "progress", "profile")
    val showBottomBar = currentRoute in mainTabs

    Scaffold(
        topBar = {
            TopAppBar(
                title = {
                    Text(
                        text = if (isNe) "Fit Planner · रूपान्तरण" else "Fit Planner",
                        fontWeight = FontWeight.Bold
                    )
                },
                actions = {
                    IconButton(onClick = { navController.navigate("settings") }) {
                        Icon(Icons.Default.Settings, contentDescription = "Settings")
                    }
                }
            )
        },
        bottomBar = {
            if (showBottomBar) {
                NavigationBar {
                    val tabs = listOf(
                        Triple("home", if (isNe) "गृह" else "Home", Icons.Default.Home),
                        Triple("workouts", if (isNe) "कसरत" else "Workouts", Icons.Default.FitnessCenter),
                        Triple("progress", if (isNe) "प्रगति" else "Progress", Icons.Default.TrendingUp),
                        Triple("profile", if (isNe) "प्रोफाइल" else "Profile", Icons.Default.Person)
                    )
                    tabs.forEach { (route, label, icon) ->
                        NavigationBarItem(
                            selected = currentRoute == route,
                            onClick = {
                                navController.navigate(route) {
                                    popUpTo("home") { saveState = true }
                                    launchSingleTop = true
                                    restoreState = true
                                }
                            },
                            icon = { Icon(icon, contentDescription = label) },
                            label = { Text(label) }
                        )
                    }
                }
            }
        }
    ) { innerPadding ->
        val startDest = if (prefs.onboardingCompleted) "home" else "splash"

        NavHost(
            navController = navController,
            startDestination = startDest,
            modifier = Modifier
                .fillMaxSize()
                .padding(innerPadding)
                .padding(horizontal = 16.dp)
        ) {
            // 1. Splash / Launch Gate
            composable("splash") {
                Column(
                    modifier = Modifier.fillMaxSize(),
                    verticalArrangement = Arrangement.Center,
                    horizontalAlignment = Alignment.CenterHorizontally
                ) {
                    Text("FitPlanner", style = MaterialTheme.typography.headlineLarge, fontWeight = FontWeight.Bold)
                    Spacer(Modifier.height(8.dp))
                    Text(
                        "Intelligent Body Assessment & Transformation System",
                        style = MaterialTheme.typography.bodyMedium
                    )
                    Spacer(Modifier.height(24.dp))
                    Button(
                        onClick = { navController.navigate("language") },
                        modifier = Modifier.fillMaxWidth()
                    ) {
                        Text("Get Started / सुरु गर्नुहोस्")
                    }
                }
            }

            // 2. Language Selection Screen
            composable("language") {
                Column(
                    modifier = Modifier.fillMaxSize(),
                    verticalArrangement = Arrangement.spacedBy(14.dp)
                ) {
                    Spacer(Modifier.height(12.dp))
                    Text("Select Language / भाषा छान्नुहोस्", style = MaterialTheme.typography.titleLarge, fontWeight = FontWeight.Bold)
                    Button(
                        onClick = {
                            vm.setLanguage("en")
                            navController.navigate("onboarding")
                        },
                        modifier = Modifier.fillMaxWidth()
                    ) {
                        Text("English")
                    }
                    OutlinedButton(
                        onClick = {
                            vm.setLanguage("ne")
                            navController.navigate("onboarding")
                        },
                        modifier = Modifier.fillMaxWidth()
                    ) {
                        Text("नेपाली (Nepali)")
                    }
                }
            }

            // 3. Onboarding Intro Screen
            composable("onboarding") {
                Column(
                    modifier = Modifier.fillMaxSize(),
                    verticalArrangement = Arrangement.spacedBy(14.dp)
                ) {
                    Spacer(Modifier.height(12.dp))
                    Text(
                        text = if (isNe) "व्यक्तिगत रूपान्तरण यात्रा" else "Personalized Transformation Architecture",
                        style = MaterialTheme.typography.titleLarge,
                        fontWeight = FontWeight.Bold
                    )
                    Card(modifier = Modifier.fillMaxWidth()) {
                        Column(modifier = Modifier.padding(16.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
                            Text("• Non-diagnostic physique & anthropometric assessment", style = MaterialTheme.typography.bodyMedium)
                            Text("• 8 specialized transformation programs & 8 adaptive stages", style = MaterialTheme.typography.bodyMedium)
                            Text("• 7-method progressive overload + 11-muscle tracking", style = MaterialTheme.typography.bodyMedium)
                            Text("• Nepal-friendly high-protein meal planner & offline Room sync", style = MaterialTheme.typography.bodyMedium)
                        }
                    }
                    Button(
                        onClick = { navController.navigate("assessment") },
                        modifier = Modifier.fillMaxWidth()
                    ) {
                        Text(if (isNe) "मूल्याङ्कन सुरु गर्नुहोस्" else "Continue to Body Assessment")
                    }
                }
            }

            // 4. Body Assessment Screen
            composable("assessment") {
                var ageStr by remember { mutableStateOf(prefs.age.toString()) }
                var weightStr by remember { mutableStateOf(prefs.currentWeightKg.toString()) }
                var targetWeightStr by remember { mutableStateOf(prefs.targetWeightKg.toString()) }
                var heightStr by remember { mutableStateOf(prefs.heightCm.toString()) }
                var waistStr by remember { mutableStateOf(prefs.waistCm.toString()) }
                var hipStr by remember { mutableStateOf(prefs.hipCm.toString()) }
                var allergiesStr by remember { mutableStateOf(prefs.foodAllergies) }
                var injuriesStr by remember { mutableStateOf(prefs.injuries) }

                LazyColumn(verticalArrangement = Arrangement.spacedBy(10.dp)) {
                    item {
                        Text("Body Assessment Input", style = MaterialTheme.typography.titleLarge, fontWeight = FontWeight.Bold)
                        Text("Measured entries are separated from estimates. Never used for medical diagnosis.", style = MaterialTheme.typography.bodySmall)
                    }
                    item {
                        Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                            OutlinedTextField(value = ageStr, onValueChange = { ageStr = it }, label = { Text("Age") }, keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Number), modifier = Modifier.weight(1f))
                            OutlinedTextField(value = heightStr, onValueChange = { heightStr = it }, label = { Text("Height cm") }, keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Decimal), modifier = Modifier.weight(1f))
                        }
                    }
                    item {
                        Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                            OutlinedTextField(value = weightStr, onValueChange = { weightStr = it }, label = { Text("Weight kg") }, keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Decimal), modifier = Modifier.weight(1f))
                            OutlinedTextField(value = targetWeightStr, onValueChange = { targetWeightStr = it }, label = { Text("Target kg") }, keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Decimal), modifier = Modifier.weight(1f))
                        }
                    }
                    item {
                        Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                            OutlinedTextField(value = waistStr, onValueChange = { waistStr = it }, label = { Text("Waist cm") }, keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Decimal), modifier = Modifier.weight(1f))
                            OutlinedTextField(value = hipStr, onValueChange = { hipStr = it }, label = { Text("Hip cm") }, keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Decimal), modifier = Modifier.weight(1f))
                        }
                    }
                    item {
                        OutlinedTextField(value = allergiesStr, onValueChange = { allergiesStr = it }, label = { Text("Food Allergies") }, modifier = Modifier.fillMaxWidth())
                    }
                    item {
                        OutlinedTextField(value = injuriesStr, onValueChange = { injuriesStr = it }, label = { Text("Injuries / Limitations") }, modifier = Modifier.fillMaxWidth())
                    }
                    item {
                        Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                            listOf("Beginner", "Intermediate", "Advanced").forEach { lvl ->
                                val selected = prefs.experience.equals(lvl, true)
                                if (selected) {
                                    Button(
                                        onClick = {
                                            vm.updateAssessment(
                                                age = ageStr.toIntOrNull() ?: prefs.age,
                                                sex = prefs.sex,
                                                heightCm = heightStr.toDoubleOrNull() ?: prefs.heightCm,
                                                currentWeightKg = weightStr.toDoubleOrNull() ?: prefs.currentWeightKg,
                                                targetWeightKg = targetWeightStr.toDoubleOrNull() ?: prefs.targetWeightKg,
                                                waistCm = waistStr.toDoubleOrNull() ?: prefs.waistCm,
                                                hipCm = hipStr.toDoubleOrNull() ?: prefs.hipCm,
                                                measuredBodyFatPct = prefs.measuredBodyFatPct,
                                                experience = lvl,
                                                activityLevel = prefs.activityLevel,
                                                equipmentCsv = prefs.equipmentCsv,
                                                workoutDaysPerWeek = prefs.workoutDaysPerWeek,
                                                dietaryApproach = prefs.dietaryApproach,
                                                foodAllergies = allergiesStr,
                                                injuries = injuriesStr,
                                                desiredPhysique = prefs.desiredPhysique
                                            )
                                        },
                                        modifier = Modifier.weight(1f)
                                    ) { Text(lvl) }
                                } else {
                                    OutlinedButton(
                                        onClick = {
                                            vm.updateAssessment(
                                                age = ageStr.toIntOrNull() ?: prefs.age,
                                                sex = prefs.sex,
                                                heightCm = heightStr.toDoubleOrNull() ?: prefs.heightCm,
                                                currentWeightKg = weightStr.toDoubleOrNull() ?: prefs.currentWeightKg,
                                                targetWeightKg = targetWeightStr.toDoubleOrNull() ?: prefs.targetWeightKg,
                                                waistCm = waistStr.toDoubleOrNull() ?: prefs.waistCm,
                                                hipCm = hipStr.toDoubleOrNull() ?: prefs.hipCm,
                                                measuredBodyFatPct = prefs.measuredBodyFatPct,
                                                experience = lvl,
                                                activityLevel = prefs.activityLevel,
                                                equipmentCsv = prefs.equipmentCsv,
                                                workoutDaysPerWeek = prefs.workoutDaysPerWeek,
                                                dietaryApproach = prefs.dietaryApproach,
                                                foodAllergies = allergiesStr,
                                                injuries = injuriesStr,
                                                desiredPhysique = prefs.desiredPhysique
                                            )
                                        },
                                        modifier = Modifier.weight(1f)
                                    ) { Text(lvl) }
                                }
                            }
                        }
                    }
                    item {
                        Button(
                            onClick = {
                                vm.updateAssessment(
                                    age = ageStr.toIntOrNull() ?: prefs.age,
                                    sex = prefs.sex,
                                    heightCm = heightStr.toDoubleOrNull() ?: prefs.heightCm,
                                    currentWeightKg = weightStr.toDoubleOrNull() ?: prefs.currentWeightKg,
                                    targetWeightKg = targetWeightStr.toDoubleOrNull() ?: prefs.targetWeightKg,
                                    waistCm = waistStr.toDoubleOrNull() ?: prefs.waistCm,
                                    hipCm = hipStr.toDoubleOrNull() ?: prefs.hipCm,
                                    measuredBodyFatPct = prefs.measuredBodyFatPct,
                                    experience = prefs.experience,
                                    activityLevel = prefs.activityLevel,
                                    equipmentCsv = prefs.equipmentCsv,
                                    workoutDaysPerWeek = prefs.workoutDaysPerWeek,
                                    dietaryApproach = prefs.dietaryApproach,
                                    foodAllergies = allergiesStr,
                                    injuries = injuriesStr,
                                    desiredPhysique = prefs.desiredPhysique
                                )
                                navController.navigate("program_selection")
                            },
                            modifier = Modifier.fillMaxWidth()
                        ) {
                            Text("Analyze Body & View 8 Programs")
                        }
                        Spacer(Modifier.height(24.dp))
                    }
                }
            }

            // 5. Transformation Selection Screen (8 Programs)
            composable("program_selection") {
                LazyColumn(verticalArrangement = Arrangement.spacedBy(10.dp)) {
                    item {
                        Text("8 Transformation Programs", style = MaterialTheme.typography.titleLarge, fontWeight = FontWeight.Bold)
                        Card(
                            colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.secondaryContainer),
                            modifier = Modifier.fillMaxWidth()
                        ) {
                            Column(modifier = Modifier.padding(14.dp), verticalArrangement = Arrangement.spacedBy(4.dp)) {
                                Text("Recommended: ${report.recommendedProgram.title}", fontWeight = FontWeight.Bold)
                                Text(report.recommendationRationale, style = MaterialTheme.typography.bodySmall)
                                Text("Physique: ${report.classification.physiqueDescription} · Shape: ${report.classification.bodyShape} · BMI: ${report.bmi} (${report.bmiClassification})", style = MaterialTheme.typography.bodySmall)
                            }
                        }
                    }
                    items(TransformationProgramId.entries) { prog ->
                        val isSelected = prefs.selectedProgramId.equals(prog.name, true)
                        Card(modifier = Modifier.fillMaxWidth()) {
                            Column(modifier = Modifier.padding(14.dp), verticalArrangement = Arrangement.spacedBy(6.dp)) {
                                Row(
                                    modifier = Modifier.fillMaxWidth(),
                                    horizontalArrangement = Arrangement.SpaceBetween
                                ) {
                                    Text(prog.title, fontWeight = FontWeight.Bold)
                                    Text("Min: ${prog.minExperience.label}", style = MaterialTheme.typography.labelSmall)
                                }
                                Text(prog.tagline, style = MaterialTheme.typography.bodySmall)
                                Text(prog.nutritionMode, style = MaterialTheme.typography.labelSmall)
                                if (isSelected) {
                                    Button(onClick = { navController.navigate("personalized_plan") }, modifier = Modifier.fillMaxWidth()) {
                                        Text("Active · View Personalized Plan")
                                    }
                                } else {
                                    OutlinedButton(onClick = {
                                        vm.selectProgram(prog)
                                        navController.navigate("personalized_plan")
                                    }, modifier = Modifier.fillMaxWidth()) {
                                        Text("Activate & Preserve History")
                                    }
                                }
                            }
                        }
                    }
                    item { Spacer(Modifier.height(20.dp)) }
                }
            }

            // 6. Personalized Plan Screen
            composable("personalized_plan") {
                LazyColumn(verticalArrangement = Arrangement.spacedBy(10.dp)) {
                    item {
                        Text("Your Personalized Plan", style = MaterialTheme.typography.titleLarge, fontWeight = FontWeight.Bold)
                        Card(modifier = Modifier.fillMaxWidth()) {
                            Column(modifier = Modifier.padding(16.dp), verticalArrangement = Arrangement.spacedBy(6.dp)) {
                                Text("BMI: ${report.bmi} (${report.bmiClassification}) · Healthy Weight: ${report.healthyWeightMinKg}-${report.healthyWeightMaxKg} kg")
                                Text("WHtR: ${report.waistToHeightRatio} · WHR: ${report.waistToHipRatio}")
                                Text("Body Fat: ${report.bodyFatPct ?: "—"}% (${if (report.bodyFatIsMeasured) "Measured" else "Anthropometric Estimate"})")
                                Text("BMR ${report.bmrKcal} / TDEE ${report.tdeeKcal} -> Target: ${report.recommendedCaloriesKcal} kcal/day", fontWeight = FontWeight.SemiBold)
                                Text("Macros: Protein ${report.proteinTargetG}g · Carbs ${report.carbsTargetG}g · Fat ${report.fatTargetG}g")
                                Text("First Milestone: ${report.firstMilestone}")
                                Text("Long-Term Target: ${report.longTermTarget}")
                                Text(report.classification.disclaimer, style = MaterialTheme.typography.bodySmall)
                            }
                        }
                    }
                    item {
                        Button(
                            onClick = {
                                vm.completeOnboarding()
                                navController.navigate("home") {
                                    popUpTo("splash") { inclusive = true }
                                }
                            },
                            modifier = Modifier.fillMaxWidth()
                        ) {
                            Text("Launch Main Dashboard")
                        }
                    }
                }
            }

            // 7. Main Dashboard
            composable("home") {
                val activeStage = TRANSFORMATION_STAGES.firstOrNull { it.stageNumber == prefs.currentStage } ?: TRANSFORMATION_STAGES.first()
                LazyColumn(verticalArrangement = Arrangement.spacedBy(12.dp)) {
                    item {
                        Card(modifier = Modifier.fillMaxWidth()) {
                            Column(modifier = Modifier.padding(16.dp), verticalArrangement = Arrangement.spacedBy(6.dp)) {
                                Text("${TransformationProgramId.fromId(prefs.selectedProgramId).title} · ${activeStage.title}", style = MaterialTheme.typography.labelMedium)
                                Text(
                                    text = "${report.recommendedCaloriesKcal} kcal · ${report.proteinTargetG}g Protein · ${prefs.dailyStepGoal} Steps",
                                    style = MaterialTheme.typography.titleLarge,
                                    fontWeight = FontWeight.Bold
                                )
                                Text("Body Class: ${report.classification.physiqueDescription} (${report.classification.bodyShape}) · WHtR ${report.waistToHeightRatio}")
                                val stepsText = healthSnapshot.steps?.toString() ?: "Not connected"
                                Text("Health Connect Steps: $stepsText", style = MaterialTheme.typography.bodyMedium)
                            }
                        }
                    }
                    item {
                        Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                            Button(onClick = { navController.navigate("assessment") }, modifier = Modifier.weight(1f)) {
                                Text("Assessment")
                            }
                            OutlinedButton(onClick = { navController.navigate("program_selection") }, modifier = Modifier.weight(1f)) {
                                Text("8 Programs")
                            }
                        }
                    }
                    item {
                        Card(modifier = Modifier.fillMaxWidth()) {
                            Column(modifier = Modifier.padding(16.dp)) {
                                Text("Latest Recorded Weight & Timeline", style = MaterialTheme.typography.labelMedium)
                                val latest = weights.lastOrNull()?.weightKg ?: prefs.currentWeightKg
                                Text("$latest kg -> Target ${prefs.targetWeightKg} kg (~${report.estimatedTimelineWeeks}w est.)", style = MaterialTheme.typography.titleMedium, fontWeight = FontWeight.Bold)
                            }
                        }
                    }
                }
            }

            // 8. Workouts & 8 Adaptive Stages Screen
            composable("workouts") {
                LazyColumn(verticalArrangement = Arrangement.spacedBy(12.dp)) {
                    item {
                        Text("8 Adaptive Transformation Stages", style = MaterialTheme.typography.titleMedium, fontWeight = FontWeight.Bold)
                    }
                    items(report.adaptiveStageOrder) { stNum ->
                        val st = TRANSFORMATION_STAGES.first { it.stageNumber == stNum }
                        val isActive = prefs.currentStage == st.stageNumber
                        Card(modifier = Modifier.fillMaxWidth()) {
                            Column(modifier = Modifier.padding(14.dp), verticalArrangement = Arrangement.spacedBy(4.dp)) {
                                Text("${st.title} (${st.windowLabel})", fontWeight = FontWeight.Bold)
                                Text(st.focusSummary, style = MaterialTheme.typography.bodySmall)
                                if (isActive) {
                                    Text("ACTIVE STAGE", color = MaterialTheme.colorScheme.primary, style = MaterialTheme.typography.labelSmall, fontWeight = FontWeight.Bold)
                                } else {
                                    OutlinedButton(onClick = { vm.selectStage(st.stageNumber) }) {
                                        Text("Set Stage ${st.stageNumber}")
                                    }
                                }
                            }
                        }
                    }
                    item {
                        Card(modifier = Modifier.fillMaxWidth()) {
                            Column(modifier = Modifier.padding(16.dp)) {
                                Text("Barbell Back Squat Demonstration", style = MaterialTheme.typography.titleMedium, fontWeight = FontWeight.SemiBold)
                                Spacer(Modifier.height(8.dp))
                                StickmanCanvas(animationKey = "barbell_squat")
                            }
                        }
                    }
                    items(workouts) { wk ->
                        Card(modifier = Modifier.fillMaxWidth()) {
                            Column(modifier = Modifier.padding(16.dp)) {
                                Text(wk.name, fontWeight = FontWeight.SemiBold)
                                Text("${wk.category} · ${wk.totalVolumeKg} kg volume · ${wk.durationSeconds / 60} min")
                            }
                        }
                    }
                }
            }

            // 9. Progress Analytics Screen
            composable("progress") {
                LazyColumn(verticalArrangement = Arrangement.spacedBy(12.dp)) {
                    item {
                        Card(modifier = Modifier.fillMaxWidth()) {
                            Column(modifier = Modifier.padding(16.dp), verticalArrangement = Arrangement.spacedBy(6.dp)) {
                                Text("Body & Strength Progress", style = MaterialTheme.typography.titleMedium, fontWeight = FontWeight.Bold)
                                Text("Weigh-ins: ${weights.size} · Tape Logs: ${measurements.size} · Photos: ${photos.size} · Workouts: ${workouts.size}")
                                Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                                    Button(
                                        onClick = {
                                            photoPickerLauncher.launch(
                                                PickVisualMediaRequest(ActivityResultContracts.PickVisualMedia.ImageOnly)
                                            )
                                        },
                                        modifier = Modifier.weight(1f)
                                    ) {
                                        Text("Add Photo (Picker)")
                                    }
                                    OutlinedButton(
                                        onClick = {
                                            vm.logQuickMeasurement(prefs.currentWeightKg, prefs.waistCm, prefs.hipCm)
                                        },
                                        modifier = Modifier.weight(1f)
                                    ) {
                                        Text("Log Tape Check-In")
                                    }
                                }
                            }
                        }
                    }
                    item {
                        Text("11 Tracked Muscle Groups", style = MaterialTheme.typography.titleMedium, fontWeight = FontWeight.Bold)
                    }
                    items(muscleSummaries) { m ->
                        Card(modifier = Modifier.fillMaxWidth()) {
                            Row(
                                modifier = Modifier
                                    .fillMaxWidth()
                                    .padding(14.dp),
                                horizontalArrangement = Arrangement.SpaceBetween
                            ) {
                                Column {
                                    Text(m.muscle, fontWeight = FontWeight.Bold)
                                    Text("${m.recoveryStatus} (${m.readinessPct}%) · ${m.weeklySets} sets", style = MaterialTheme.typography.bodySmall)
                                }
                                Text("+${m.strengthGainPct}% · ${m.best1RmKg} kg", fontWeight = FontWeight.SemiBold)
                            }
                        }
                    }
                }
            }

            // 10. User Profile Screen
            composable("profile") {
                LazyColumn(verticalArrangement = Arrangement.spacedBy(12.dp)) {
                    item {
                        Card(modifier = Modifier.fillMaxWidth()) {
                            Column(modifier = Modifier.padding(16.dp), verticalArrangement = Arrangement.spacedBy(6.dp)) {
                                Text(prefs.userName, style = MaterialTheme.typography.titleLarge, fontWeight = FontWeight.Bold)
                                Text("Goal: ${prefs.goal} · Experience: ${prefs.experience} · Equipment: ${prefs.equipmentCsv}")
                                Text("Physique: ${report.classification.physiqueDescription} · Shape: ${report.classification.bodyShape} · ${report.classification.somatotypeTrait}")
                                Text("Calories ${report.recommendedCaloriesKcal} kcal · Protein ${report.proteinTargetG}g · Hydration ${report.waterTargetMl} ml")
                                Text("Food Allergies: ${prefs.foodAllergies} · Limitations: ${prefs.injuries}", style = MaterialTheme.typography.bodySmall)
                            }
                        }
                    }
                    item {
                        Button(onClick = { navController.navigate("assessment") }, modifier = Modifier.fillMaxWidth()) {
                            Text("Update Body Assessment & Measurements")
                        }
                    }
                    item {
                        OutlinedButton(onClick = { navController.navigate("settings") }, modifier = Modifier.fillMaxWidth()) {
                            Text("Open Settings, Language & Health Connect")
                        }
                    }
                }
            }

            // 11. Settings, Language & Health Connect Privacy Dashboard
            composable("settings") {
                LazyColumn(verticalArrangement = Arrangement.spacedBy(12.dp)) {
                    item {
                        Card(modifier = Modifier.fillMaxWidth()) {
                            Column(modifier = Modifier.padding(16.dp), verticalArrangement = Arrangement.spacedBy(10.dp)) {
                                Text("Android 16 Privacy, Language & Health Connect", style = MaterialTheme.typography.titleMedium, fontWeight = FontWeight.SemiBold)
                                Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                                    OutlinedButton(onClick = { vm.setLanguage("en") }, modifier = Modifier.weight(1f)) {
                                        Text("English${if (prefs.language == "en") " ✓" else ""}")
                                    }
                                    OutlinedButton(onClick = { vm.setLanguage("ne") }, modifier = Modifier.weight(1f)) {
                                        Text("नेपाली${if (prefs.language == "ne") " ✓" else ""}")
                                    }
                                }
                                Button(
                                    onClick = {
                                        if (vm.healthConnect.isSdkAvailable()) {
                                            hcPermissionLauncher.launch(vm.healthConnect.requiredPermissions)
                                        }
                                    },
                                    modifier = Modifier.fillMaxWidth()
                                ) {
                                    Text("Manage Health Connect Permissions")
                                }
                                if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
                                    OutlinedButton(
                                        onClick = {
                                            notificationPermissionLauncher.launch(Manifest.permission.POST_NOTIFICATIONS)
                                        },
                                        modifier = Modifier.fillMaxWidth()
                                    ) {
                                        Text("Enable Workout & Hydration Notifications")
                                    }
                                }
                                Row(
                                    modifier = Modifier.fillMaxWidth(),
                                    horizontalArrangement = Arrangement.SpaceBetween,
                                    verticalAlignment = Alignment.CenterVertically
                                ) {
                                    Text("Dark Theme")
                                    Switch(
                                        checked = prefs.darkTheme,
                                        onCheckedChange = { vm.toggleDarkTheme(it) }
                                    )
                                }
                            }
                        }
                    }
                }
            }
        }
    }
}
