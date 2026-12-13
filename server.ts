import express from 'express';
import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import dotenv from 'dotenv';
import { GoogleGenAI, Type } from '@google/genai';
import { createServer as createViteServer } from 'vite';
import type {
  FitPlannerState,
  SyncPushRequest,
  UserProfile,
} from './src/shared/types.ts';

dotenv.config();

const PORT = Number(process.env.PORT || 3000);
const DATA_DIR = path.resolve(process.cwd(), '.data');
const DB_FILE = path.join(DATA_DIR, 'fitplanner-db.json');
const TOKEN_SECRET = process.env.SESSION_SECRET || 'fit-planner-local-sync-secret-key';

interface StoredAccount {
  id: string;
  email: string;
  name: string;
  passwordHash: string;
  salt: string;
  state: FitPlannerState;
  createdAt: string;
}

interface DatabaseSchema {
  accounts: Record<string, StoredAccount>;
}

function ensureDb(): DatabaseSchema {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  if (!fs.existsSync(DB_FILE)) {
    const initial: DatabaseSchema = { accounts: {} };
    fs.writeFileSync(DB_FILE, JSON.stringify(initial, null, 2), 'utf-8');
    return initial;
  }
  try {
    const raw = fs.readFileSync(DB_FILE, 'utf-8');
    return JSON.parse(raw) as DatabaseSchema;
  } catch {
    return { accounts: {} };
  }
}

function saveDb(db: DatabaseSchema): void {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  const tmpPath = `${DB_FILE}.tmp`;
  fs.writeFileSync(tmpPath, JSON.stringify(db, null, 2), 'utf-8');
  fs.renameSync(tmpPath, DB_FILE);
}

function hashPassword(password: string, salt: string): string {
  return crypto.scryptSync(password, salt, 64).toString('hex');
}

function signToken(userId: string, email: string): string {
  const payload = Buffer.from(
    JSON.stringify({ userId, email, iat: Date.now() }),
    'utf-8'
  ).toString('base64url');
  const sig = crypto
    .createHmac('sha256', TOKEN_SECRET)
    .update(payload)
    .digest('base64url');
  return `${payload}.${sig}`;
}

function verifyToken(token: string): { userId: string; email: string } | null {
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [payload, sig] = parts;
  const expected = crypto
    .createHmac('sha256', TOKEN_SECRET)
    .update(payload)
    .digest('base64url');
  if (sig !== expected) return null;
  try {
    const decoded = JSON.parse(
      Buffer.from(payload, 'base64url').toString('utf-8')
    ) as { userId?: string; email?: string };
    if (!decoded.userId || !decoded.email) return null;
    return { userId: decoded.userId, email: decoded.email };
  } catch {
    return null;
  }
}

function mergeByUpdatedAt<T extends { id?: string; date?: string; updatedAt: string }>(
  serverItems: T[],
  clientItems: T[],
  keyFn: (item: T) => string
): { merged: T[]; conflicts: number } {
  const map = new Map<string, T>();
  let conflicts = 0;

  for (const item of serverItems) {
    map.set(keyFn(item), item);
  }
  for (const clientItem of clientItems) {
    const key = keyFn(clientItem);
    const existing = map.get(key);
    if (!existing) {
      map.set(key, clientItem);
    } else {
      const existingTs = Date.parse(existing.updatedAt || '1970-01-01T00:00:00Z');
      const clientTs = Date.parse(clientItem.updatedAt || '1970-01-01T00:00:00Z');
      if (clientTs > existingTs) {
        map.set(key, clientItem);
        conflicts++;
      } else if (existingTs > clientTs) {
        conflicts++;
      }
    }
  }
  return { merged: Array.from(map.values()), conflicts };
}

function mergeStates(server: FitPlannerState, client: FitPlannerState): { merged: FitPlannerState; conflicts: number } {
  let conflicts = 0;
  const serverProfileTs = Date.parse(server.profile.updatedAt || '1970-01-01T00:00:00Z');
  const clientProfileTs = Date.parse(client.profile.updatedAt || '1970-01-01T00:00:00Z');
  const profile: UserProfile = clientProfileTs >= serverProfileTs ? client.profile : server.profile;
  if (serverProfileTs !== clientProfileTs) conflicts++;

  const workouts = mergeByUpdatedAt(server.workouts, client.workouts, (w) => w.id);
  const routines = mergeByUpdatedAt(server.customRoutines, client.customRoutines, (r) => r.id);
  const nutrition = mergeByUpdatedAt(server.nutrition, client.nutrition, (n) => n.id);
  const favoriteMeals = mergeByUpdatedAt(
    server.favoriteMeals || [],
    client.favoriteMeals || [],
    (m) => m.id
  );
  const water = mergeByUpdatedAt(server.waterLogs, client.waterLogs, (w) => w.date);
  const weights = mergeByUpdatedAt(server.weightHistory, client.weightHistory, (w) => w.id);
  const bodyMeasurements = mergeByUpdatedAt(
    server.bodyMeasurements || [],
    client.bodyMeasurements || [],
    (b) => b.id
  );
  const progressPhotos = mergeByUpdatedAt(
    server.progressPhotos || [],
    client.progressPhotos || [],
    (p) => p.id
  );
  const walks = mergeByUpdatedAt(server.walkingSessions, client.walkingSessions, (w) => w.id);
  const recovery = mergeByUpdatedAt(server.recoveryLogs, client.recoveryLogs, (r) => r.date);

  conflicts +=
    workouts.conflicts +
    routines.conflicts +
    nutrition.conflicts +
    favoriteMeals.conflicts +
    water.conflicts +
    weights.conflicts +
    bodyMeasurements.conflicts +
    progressPhotos.conflicts +
    walks.conflicts +
    recovery.conflicts;

  const serverNotifTs = Date.parse(server.notifications.updatedAt || '1970-01-01T00:00:00Z');
  const clientNotifTs = Date.parse(client.notifications.updatedAt || '1970-01-01T00:00:00Z');
  const notifications = clientNotifTs >= serverNotifTs ? client.notifications : server.notifications;

  const healthConnect =
    (client.healthConnect.lastGrantedAt || '') >= (server.healthConnect.lastGrantedAt || '')
      ? client.healthConnect
      : server.healthConnect;

  const aiCoachPlan =
    (client.aiCoachPlan?.generatedAt || '') >= (server.aiCoachPlan?.generatedAt || '')
      ? client.aiCoachPlan
      : server.aiCoachPlan;

  const now = new Date().toISOString();
  return {
    merged: {
      profile,
      workouts: workouts.merged,
      customRoutines: routines.merged,
      nutrition: nutrition.merged,
      favoriteMeals: favoriteMeals.merged,
      waterLogs: water.merged,
      weightHistory: weights.merged,
      bodyMeasurements: bodyMeasurements.merged,
      progressPhotos: progressPhotos.merged,
      walkingSessions: walks.merged,
      recoveryLogs: recovery.merged,
      healthConnect,
      notifications,
      aiCoachPlan,
      lastSyncedAt: now,
    },
    conflicts,
  };
}

function getGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    return null;
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '5mb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ status: 'ok', platform: 'fit-planner-sync-v1', timestamp: new Date().toISOString() });
  });

  app.post('/api/auth/register', (req, res) => {
    const { email, password, name, initialState } = req.body as {
      email?: string;
      password?: string;
      name?: string;
      initialState?: FitPlannerState;
    };

    if (!email || !password || password.length < 6) {
      res.status(400).json({ error: 'Valid email and password (min 6 characters) are required.' });
      return;
    }

    const normalizedEmail = email.trim().toLowerCase();
    const db = ensureDb();
    if (db.accounts[normalizedEmail]) {
      res.status(409).json({ error: 'An account with this email already exists.' });
      return;
    }

    const userId = `usr_${crypto.randomUUID()}`;
    const salt = crypto.randomBytes(16).toString('hex');
    const passwordHash = hashPassword(password, salt);

    if (!initialState) {
      res.status(400).json({ error: 'Initial fitness profile state is required.' });
      return;
    }

    const cleanState: FitPlannerState = {
      ...initialState,
      profile: {
        ...initialState.profile,
        id: userId,
        email: normalizedEmail,
        name: (name || initialState.profile.name || 'Athlete').trim(),
        updatedAt: new Date().toISOString(),
      },
      lastSyncedAt: new Date().toISOString(),
    };

    db.accounts[normalizedEmail] = {
      id: userId,
      email: normalizedEmail,
      name: cleanState.profile.name,
      passwordHash,
      salt,
      state: cleanState,
      createdAt: new Date().toISOString(),
    };
    saveDb(db);

    const token = signToken(userId, normalizedEmail);
    res.status(201).json({
      token,
      user: { id: userId, email: normalizedEmail, name: cleanState.profile.name },
      state: cleanState,
    });
  });

  app.post('/api/auth/login', (req, res) => {
    const { email, password } = req.body as { email?: string; password?: string };
    if (!email || !password) {
      res.status(400).json({ error: 'Email and password are required.' });
      return;
    }

    const normalizedEmail = email.trim().toLowerCase();
    const db = ensureDb();
    const account = db.accounts[normalizedEmail];
    if (!account) {
      res.status(401).json({ error: 'Invalid email or password.' });
      return;
    }

    const attemptHash = hashPassword(password, account.salt);
    if (attemptHash !== account.passwordHash) {
      res.status(401).json({ error: 'Invalid email or password.' });
      return;
    }

    const token = signToken(account.id, account.email);
    res.json({
      token,
      user: { id: account.id, email: account.email, name: account.name },
      state: account.state,
    });
  });

  function requireAuth(req: express.Request, res: express.Response): StoredAccount | null {
    const authHeader = req.headers.authorization;
    if (!authHeader?.startsWith('Bearer ')) {
      res.status(401).json({ error: 'Authorization token required.' });
      return null;
    }
    const token = authHeader.slice(7);
    const verified = verifyToken(token);
    if (!verified) {
      res.status(401).json({ error: 'Invalid or expired session token.' });
      return null;
    }
    const db = ensureDb();
    const account = db.accounts[verified.email];
    if (!account || account.id !== verified.userId) {
      res.status(401).json({ error: 'Account not found.' });
      return null;
    }
    return account;
  }

  app.get('/api/sync/pull', (req, res) => {
    const account = requireAuth(req, res);
    if (!account) return;
    res.json({
      serverTimestamp: new Date().toISOString(),
      mergedState: account.state,
      conflictsResolved: 0,
    });
  });

  app.post('/api/sync/push', (req, res) => {
    const account = requireAuth(req, res);
    if (!account) return;

    const payload = req.body as SyncPushRequest;
    if (!payload?.state) {
      res.status(400).json({ error: 'Sync state payload is required.' });
      return;
    }

    const db = ensureDb();
    const current = db.accounts[account.email];
    const { merged, conflicts } = mergeStates(current.state, payload.state);
    current.state = merged;
    current.name = merged.profile.name;
    saveDb(db);

    res.json({
      serverTimestamp: merged.lastSyncedAt || new Date().toISOString(),
      mergedState: merged,
      conflictsResolved: conflicts,
    });
  });

  app.get('/api/export', (req, res) => {
    const account = requireAuth(req, res);
    if (!account) return;
    res.setHeader('Content-Type', 'application/json');
    res.setHeader('Content-Disposition', `attachment; filename="fit-planner-backup-${account.id}.json"`);
    res.send(JSON.stringify({ exportedAt: new Date().toISOString(), version: 1, state: account.state }, null, 2));
  });

  app.post('/api/coach/plan', async (req, res) => {
    const ai = getGeminiClient();
    if (!ai) {
      res.status(503).json({
        error: 'AI Coach requires a configured GEMINI_API_KEY in Settings > Secrets.',
      });
      return;
    }

    const {
      profile,
      recentWorkouts,
      recoveryLogs,
      missedDaysCount,
      measurementsSummary,
      plateauExercises,
    } = req.body as {
      profile: UserProfile;
      recentWorkouts: unknown[];
      recoveryLogs: unknown[];
      missedDaysCount?: number;
      measurementsSummary?: unknown;
      plateauExercises?: unknown[];
    };

    try {
      const a = profile.assessment;
      const prompt = `Create a structured 7-day personalized training schedule for an athlete with the following real profile, assessment, and history:
Profile: Goal="${profile.goal}", Age=${profile.age}, Sex=${profile.sex}, HeightCm=${profile.heightCm}, CurrentWeightKg=${profile.currentWeightKg}, TargetWeightKg=${profile.targetWeightKg}, WeeklyDeltaKg=${profile.weeklyWeightDeltaKg}, ActivityLevel=${profile.activityLevel}, DailyCalorieTarget=${profile.dailyCalorieTarget}, ProteinTargetG=${profile.dailyProteinTargetG}.
Body Assessment: Experience=${a?.trainingExperience ?? 'Intermediate'}, Stage=${a?.currentTransformationStage ?? 2}/5, WorkoutDaysPerWeek=${a?.workoutDaysPerWeek ?? 5}, Equipment=${JSON.stringify(a?.availableEquipment ?? [])}, DietaryApproach=${a?.dietaryApproach ?? 'high_protein_veg'}, InjuriesOrLimitations="${a?.injuriesOrLimitations ?? 'None'}".
Measurements summary: ${JSON.stringify(measurementsSummary ?? null)}.
Plateau exercises flagged by progression engine: ${JSON.stringify(plateauExercises ?? [])}.
Missed workouts this week: ${missedDaysCount ?? 0}.
Recent workouts summary: ${JSON.stringify((recentWorkouts || []).slice(0, 8))}.
Recent recovery logs: ${JSON.stringify((recoveryLogs || []).slice(0, 5))}.
Requirements:
- Adapt exercises cleanly around any reported injuries/limitations and available equipment.
- Respect muscle group recovery (do not train the exact same primary muscle heavily on consecutive days).
- Provide progressive overload guidance tailored to recent logged sets/weights and flagged plateaus (reps before weight; deload if recovery is low).
- Include realistic missed-workout rescheduling advice and recovery recommendations (never diagnose medical conditions).
- Use valid workout categories from: Weight loss, Fat burning, Muscle building, Strength training, Hypertrophy, Calisthenics, Bodyweight training, Cardio, HIIT, Mobility, Flexibility, Yoga, Dumbbell training, Machine training, Home workouts, Gym workouts, Beginner training, Advanced training.`;

      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: prompt,
        config: {
          systemInstruction:
            'You are an evidence-based strength, conditioning, and weight-management coach. Never recommend unsafe calorie restrictions or medical diagnoses.',
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              goalSummary: { type: Type.STRING },
              progressiveOverloadRule: { type: Type.STRING },
              missedWorkoutStrategy: { type: Type.STRING },
              recoveryRecommendation: { type: Type.STRING },
              weeklySchedule: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    dayName: { type: Type.STRING },
                    focus: { type: Type.STRING },
                    category: { type: Type.STRING },
                    durationMinutes: { type: Type.INTEGER },
                    intensity: { type: Type.STRING },
                    rationale: { type: Type.STRING },
                    exercises: {
                      type: Type.ARRAY,
                      items: {
                        type: Type.OBJECT,
                        properties: {
                          name: { type: Type.STRING },
                          sets: { type: Type.INTEGER },
                          reps: { type: Type.STRING },
                          progressionNote: { type: Type.STRING },
                        },
                      },
                    },
                  },
                },
              },
            },
          },
        },
      });

      const parsed = JSON.parse((response.text ?? '{}').trim());
      res.json({
        plan: {
          generatedAt: new Date().toISOString(),
          ...parsed,
        },
      });
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to generate AI coaching plan.';
      res.status(502).json({ error: message });
    }
  });

  app.post('/api/coach/report', async (req, res) => {
    const ai = getGeminiClient();
    if (!ai) {
      res.status(503).json({
        error: 'AI Coach requires a configured GEMINI_API_KEY in Settings > Secrets.',
      });
      return;
    }

    const { period, summary } = req.body as { period: 'weekly' | 'monthly'; summary: unknown };
    try {
      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: `Generate a concise, practical ${period} fitness & aesthetic transformation analysis report grounded strictly in this user telemetry: ${JSON.stringify(summary)}. Cover: 1) Training volume, stage progress & strength consistency, 2) Calorie/protein alignment & body measurement trends, 3) Recovery, sleep & step activity, 4) Three concrete next-week adjustments (respecting any injuries/dietary approach). Do not invent numbers not present in the summary.`,
        config: {
          systemInstruction:
            'You are a concise, data-grounded fitness coach. Be encouraging, practical, and explicit about estimated vs recorded figures. Avoid medical diagnoses or unsafe weight-loss deadlines.',
        },
      });
      res.json({ report: response.text ?? '' });
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to generate report.';
      res.status(502).json({ error: message });
    }
  });

  app.post('/api/coach/ask', async (req, res) => {
    const ai = getGeminiClient();
    if (!ai) {
      res.status(503).json({
        error: 'AI Coach requires a configured GEMINI_API_KEY in Settings > Secrets.',
      });
      return;
    }

    const { question, context } = req.body as { question: string; context: unknown };
    if (!question?.trim()) {
      res.status(400).json({ error: 'Question is required.' });
      return;
    }

    try {
      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: `Athlete context (includes stage, experience, equipment, dietaryApproach, injuries, measurements, plateaus): ${JSON.stringify(context)}\n\nQuestion: ${question}`,
        config: {
          systemInstruction:
            'You are Fit Planner AI Coach. Give crisp, actionable fitness, progressive overload, exercise substitution around injuries/equipment, nutrition adherence, and recovery guidance. Keep answers structured and under 220 words. Never diagnose medical conditions or recommend extreme calorie deficits.',
        },
      });
      res.json({ answer: response.text ?? '' });
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to get AI coach response.';
      res.status(502).json({ error: message });
    }
  });

  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Fit Planner server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
