import React, { useState } from 'react';
import {
  Bell,
  Volume2,
  VolumeX,
  Mic,
  Music,
  Timer,
  Sparkles,
  Smartphone,
  Check,
  X,
  RotateCcw,
} from 'lucide-react';
import {
  getSoundSettings,
  saveSoundSettings,
  playButtonTap,
  playWorkoutStart,
  playRestEnd,
  speakTrainerVoice,
  type SoundSettings,
} from '../shared/audio.ts';

interface SoundSettingsModalProps {
  onClose: () => void;
  isNe?: boolean;
}

export const SoundSettingsModal: React.FC<SoundSettingsModalProps> = ({ onClose, isNe = false }) => {
  const [settings, setSettings] = useState<SoundSettings>(getSoundSettings);

  const update = (patch: Partial<SoundSettings>) => {
    const next = { ...settings, ...patch };
    setSettings(next);
    saveSoundSettings(next);
  };

  const handleTestSound = () => {
    playButtonTap();
    playWorkoutStart();
    speakTrainerVoice(isNe ? 'ट्रेनिङ सुरु भयो, उत्कृष्ट प्रदर्शन गर्नुहोस्।' : 'Workout started. Give it your absolute best!', true);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-fadeIn">
      <div className="bg-white dark:bg-slate-900 rounded-3xl max-w-lg w-full p-6 sm:p-8 shadow-2xl border border-slate-200 dark:border-slate-800 space-y-6">
        <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-emerald-100 dark:bg-emerald-950/50 flex items-center justify-center text-emerald-600">
              <Volume2 className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-lg font-bold text-slate-900 dark:text-slate-100">
                {isNe ? 'स्मार्ट साउन्ड र अडियो सेटिङहरू' : 'Smart Sound & Audio Settings'}
              </h3>
              <p className="text-xs text-slate-500">
                {isNe ? 'ट्रेनिङ साउन्ड, ट्रेनर भ्वाइस र टाइमर अलर्टहरू' : 'Configure workout effects, trainer voice, and volume'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-xl text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="space-y-4 max-h-[60vh] overflow-y-auto pr-1">
          {/* Master Sound ON/OFF */}
          <div className="flex items-center justify-between p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-100 dark:border-slate-800">
            <div className="flex items-center gap-3">
              <Bell className="w-4 h-4 text-emerald-600" />
              <div>
                <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                  {isNe ? 'मास्टर साउन्ड (Master Sound)' : 'Master Sound'}
                </p>
                <p className="text-xs text-slate-500">
                  {isNe ? 'सबै अडियो प्रभाव र भ्वाइस सक्षम गर्नुहोस्' : 'Global audio enable/disable'}
                </p>
              </div>
            </div>
            <label className="relative inline-flex items-center cursor-pointer">
              <input
                type="checkbox"
                checked={settings.masterOn}
                onChange={(e) => update({ masterOn: e.target.checked })}
                className="sr-only peer"
              />
              <div className="w-11 h-6 bg-slate-300 peer-focus:outline-none rounded-full peer dark:bg-slate-700 peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-emerald-600"></div>
            </label>
          </div>

          {/* Trainer Voice */}
          <div className="flex items-center justify-between p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-100 dark:border-slate-800">
            <div className="flex items-center gap-3">
              <Mic className="w-4 h-4 text-teal-600" />
              <div>
                <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                  {isNe ? 'व्यक्तिगत ट्रेनर भ्वाइस (Trainer Voice)' : 'Personal Trainer Voice'}
                </p>
                <p className="text-xs text-slate-500">
                  {isNe ? 'व्यायाम नाम र रेप्स गणना घोषणा' : 'Announce exercise names & set counts'}
                </p>
              </div>
            </div>
            <label className="relative inline-flex items-center cursor-pointer">
              <input
                type="checkbox"
                checked={settings.trainerVoiceOn}
                onChange={(e) => update({ trainerVoiceOn: e.target.checked })}
                className="sr-only peer"
              />
              <div className="w-11 h-6 bg-slate-300 peer-focus:outline-none rounded-full peer dark:bg-slate-700 peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-teal-600"></div>
            </label>
          </div>

          {/* Workout Effects */}
          <div className="flex items-center justify-between p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-100 dark:border-slate-800">
            <div className="flex items-center gap-3">
              <Music className="w-4 h-4 text-cyan-600" />
              <div>
                <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                  {isNe ? 'कसरत साउन्ड इफेक्ट्स (Workout Effects)' : 'Workout Sound Effects'}
                </p>
                <p className="text-xs text-slate-500">
                  {isNe ? 'सेट र कसरत समाप्त हुने धुन' : 'Set completion & workout chime'}
                </p>
              </div>
            </div>
            <label className="relative inline-flex items-center cursor-pointer">
              <input
                type="checkbox"
                checked={settings.workoutEffectsOn}
                onChange={(e) => update({ workoutEffectsOn: e.target.checked })}
                className="sr-only peer"
              />
              <div className="w-11 h-6 bg-slate-300 peer-focus:outline-none rounded-full peer dark:bg-slate-700 peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-cyan-600"></div>
            </label>
          </div>

          {/* Timer Sounds */}
          <div className="flex items-center justify-between p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-100 dark:border-slate-800">
            <div className="flex items-center gap-3">
              <Timer className="w-4 h-4 text-amber-600" />
              <div>
                <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                  {isNe ? 'टाइमर र काउन्टडाउन साउन्ड' : 'Timer & Rest Countdown Sounds'}
                </p>
                <p className="text-xs text-slate-500">
                  {isNe ? 'रेस्ट काउन्टडाउन र बिप साउन्ड' : 'Rest period alerts & countdown ticks'}
                </p>
              </div>
            </div>
            <label className="relative inline-flex items-center cursor-pointer">
              <input
                type="checkbox"
                checked={settings.timerSoundsOn}
                onChange={(e) => update({ timerSoundsOn: e.target.checked })}
                className="sr-only peer"
              />
              <div className="w-11 h-6 bg-slate-300 peer-focus:outline-none rounded-full peer dark:bg-slate-700 peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-amber-600"></div>
            </label>
          </div>

          {/* Motivational Voice */}
          <div className="flex items-center justify-between p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-100 dark:border-slate-800">
            <div className="flex items-center gap-3">
              <Sparkles className="w-4 h-4 text-indigo-600" />
              <div>
                <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                  {isNe ? 'प्रेरणादायी भ्वाइस (Motivational Voice)' : 'Motivational Coach Voice'}
                </p>
                <p className="text-xs text-slate-500">
                  {isNe ? 'उत्प्रेरणा र बधाई सन्देशहरू' : 'Encouragement and completion cheers'}
                </p>
              </div>
            </div>
            <label className="relative inline-flex items-center cursor-pointer">
              <input
                type="checkbox"
                checked={settings.motivationalVoiceOn}
                onChange={(e) => update({ motivationalVoiceOn: e.target.checked })}
                className="sr-only peer"
              />
              <div className="w-11 h-6 bg-slate-300 peer-focus:outline-none rounded-full peer dark:bg-slate-700 peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-indigo-600"></div>
            </label>
          </div>

          {/* Volume Control */}
          <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-100 dark:border-slate-800 space-y-2">
            <div className="flex justify-between items-center text-sm font-semibold text-slate-900 dark:text-slate-100">
              <span>{isNe ? 'भोल्युम (Volume)' : 'Audio Volume'}</span>
              <span className="font-mono text-emerald-600">{Math.round(settings.volume * 100)}%</span>
            </div>
            <input
              type="range"
              min={0}
              max={1}
              step={0.05}
              value={settings.volume}
              onChange={(e) => update({ volume: parseFloat(e.target.value) })}
              className="w-full accent-emerald-600 cursor-pointer"
            />
          </div>
        </div>

        <div className="flex items-center justify-between pt-4 border-t border-slate-100 dark:border-slate-800">
          <button
            type="button"
            onClick={handleTestSound}
            className="px-4 py-2.5 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 font-semibold text-xs text-slate-800 dark:text-slate-200 transition-colors"
          >
            {isNe ? 'साउन्ड परीक्षण गर्नुहोस्' : 'Test Sound & Voice'}
          </button>
          <button
            type="button"
            onClick={onClose}
            className="px-6 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 font-bold text-xs text-white shadow-lg transition-colors"
          >
            {isNe ? 'सेभ गर्नुहोस्' : 'Save & Close'}
          </button>
        </div>
      </div>
    </div>
  );
};
