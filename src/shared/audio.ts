/**
 * Complete Smart Sound and Audio Feedback System for Body Garage
 * Web Audio API synthesis + Web Speech API Trainer Voice + Sound Settings
 */

export interface SoundSettings {
  masterOn: boolean;
  trainerVoiceOn: boolean;
  workoutEffectsOn: boolean;
  timerSoundsOn: boolean;
  motivationalVoiceOn: boolean;
  volume: number; // 0 to 1
  silentMode: boolean;
  vibrationOn: boolean;
}

const SETTINGS_KEY = 'body_garage_sound_settings_v1';

export function getSoundSettings(): SoundSettings {
  try {
    const raw = localStorage.getItem(SETTINGS_KEY);
    if (raw) {
      return JSON.parse(raw) as SoundSettings;
    }
  } catch {
    // fallback
  }
  return {
    masterOn: true,
    trainerVoiceOn: true,
    workoutEffectsOn: true,
    timerSoundsOn: true,
    motivationalVoiceOn: true,
    volume: 0.8,
    silentMode: false,
    vibrationOn: true,
  };
}

export function saveSoundSettings(settings: SoundSettings): void {
  try {
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
  } catch {
    // ignore
  }
}

export function playBeep(freq = 880, duration = 0.18, type: OscillatorType = 'sine') {
  const settings = getSoundSettings();
  if (!settings.masterOn || settings.silentMode || !settings.workoutEffectsOn) return;

  try {
    const Ctx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!Ctx) return;
    const ctx = new Ctx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.value = freq;
    gain.gain.value = 0.1 * settings.volume;
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + duration);
  } catch {
    // Ignore browser audio policy restrictions
  }
}

export function playButtonTap() {
  playBeep(600, 0.05, 'sine');
}

export function playWorkoutStart() {
  const settings = getSoundSettings();
  if (!settings.masterOn || settings.silentMode) return;
  // Two ascending tones
  playBeep(523.25, 0.12);
  setTimeout(() => playBeep(783.99, 0.2), 150);
}

export function playExerciseStart() {
  playBeep(659.25, 0.15, 'triangle');
}

export function playSetComplete() {
  playBeep(880, 0.2, 'triangle');
}

export function playRestStart() {
  playBeep(440, 0.25, 'sine');
}

export function playRestEnd() {
  const settings = getSoundSettings();
  if (!settings.masterOn || settings.silentMode || !settings.timerSoundsOn) return;
  playBeep(1046.5, 0.3, 'triangle');
  setTimeout(() => playBeep(1046.5, 0.3, 'triangle'), 350);
}

export function playCountdownTick(isFinal: boolean) {
  const settings = getSoundSettings();
  if (!settings.masterOn || settings.silentMode || !settings.timerSoundsOn) return;
  playBeep(isFinal ? 1200 : 800, 0.1, isFinal ? 'square' : 'sine');
}

export function playWorkoutCompleteSound() {
  const settings = getSoundSettings();
  if (!settings.masterOn || settings.silentMode) return;

  try {
    const Ctx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!Ctx) return;
    const ctx = new Ctx();

    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.value = freq;
      gain.gain.value = 0.15 * settings.volume;
      osc.connect(gain);
      gain.connect(ctx.destination);

      const startTime = ctx.currentTime + idx * 0.12;
      osc.start(startTime);
      osc.stop(startTime + 0.25);
    });
  } catch {
    // Ignore
  }
}

export function playPrAchieved() {
  playWorkoutCompleteSound();
}

export function playGoalAchieved() {
  playWorkoutCompleteSound();
}

export function speakTrainerVoice(text: string, isMotivational = false) {
  const settings = getSoundSettings();
  if (!settings.masterOn || settings.silentMode) return;
  if (isMotivational && !settings.motivationalVoiceOn) return;
  if (!isMotivational && !settings.trainerVoiceOn) return;

  try {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel(); // Stop prior utterance
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.rate = 1.0;
      utterance.pitch = 1.0;
      utterance.volume = settings.volume;
      window.speechSynthesis.speak(utterance);
    }
  } catch {
    // Speech synthesis unavailable
  }
}
