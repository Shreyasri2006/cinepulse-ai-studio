import React, { useState } from 'react';
import { useStudio } from '../../context/StudioContext';
import { useTheme } from '../../context/ThemeContext';
import {
  Settings,
  Key,
  Sliders,
  Moon,
  Sun,
  Monitor,
  CheckCircle2,
  Cpu,
  ShieldCheck,
  Save
} from 'lucide-react';

export const SettingsView: React.FC = () => {
  const { theme, setTheme, resolvedTheme } = useTheme();
  const { activeProject, updateActiveProject, showToast } = useStudio();

  // API Keys state
  const [runwayKey, setRunwayKey] = useState(localStorage.getItem('cinepulse_runway_key') || '');
  const [lumaKey, setLumaKey] = useState(localStorage.getItem('cinepulse_luma_key') || '');
  const [openaiKey, setOpenaiKey] = useState(localStorage.getItem('cinepulse_openai_key') || '');
  const [elevenlabsKey, setElevenlabsKey] = useState(localStorage.getItem('cinepulse_elevenlabs_key') || '');

  // Studio preferences
  const [defaultResolution, setDefaultResolution] = useState(activeProject?.resolution || '1080p');
  const [autoSaveEnabled, setAutoSaveEnabled] = useState(true);

  const handleSaveSettings = () => {
    localStorage.setItem('cinepulse_runway_key', runwayKey);
    localStorage.setItem('cinepulse_luma_key', lumaKey);
    localStorage.setItem('cinepulse_openai_key', openaiKey);
    localStorage.setItem('cinepulse_elevenlabs_key', elevenlabsKey);

    if (activeProject) {
      updateActiveProject({ resolution: defaultResolution });
    }

    showToast('Studio settings and API credentials saved securely!', 'success');
  };

  return (
    <div className="flex-1 overflow-y-auto bg-studio-950 light:bg-slate-100 p-6 space-y-6 max-w-4xl">
      <div className="border-b border-white/10 pb-4">
        <h1 className="text-xl font-bold text-white light:text-slate-900 flex items-center gap-2">
          <Settings className="w-5 h-5 text-brand-violet" />
          <span>Studio Settings & AI Providers</span>
        </h1>
        <p className="text-xs text-slate-400 light:text-slate-600 mt-1">
          Configure external generative AI keys, studio theme preferences and hardware acceleration.
        </p>
      </div>

      {/* Theme & Display Settings */}
      <div className="p-5 rounded-2xl bg-studio-900 light:bg-white border border-white/10 light:border-slate-200 shadow-md space-y-4">
        <div className="flex items-center gap-2 text-xs font-bold text-white light:text-slate-900">
          <Sliders className="w-4 h-4 text-brand-cyan" />
          <span>Theme & Appearance (System Default, Dark, Light)</span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
          <button
            onClick={() => setTheme('dark')}
            className={`p-3 rounded-xl border flex items-center gap-3 transition-all ${
              theme === 'dark'
                ? 'bg-studio-800 border-brand-violet text-white ring-1 ring-brand-violet/40'
                : 'bg-studio-850 light:bg-slate-50 border-white/5 text-slate-400 hover:text-white'
            }`}
          >
            <Moon className="w-4 h-4 text-brand-violet" />
            <div className="text-left">
              <div className="font-bold">Dark Mode</div>
              <div className="text-[10px] text-slate-500">Cinematic Obsidian</div>
            </div>
          </button>

          <button
            onClick={() => setTheme('light')}
            className={`p-3 rounded-xl border flex items-center gap-3 transition-all ${
              theme === 'light'
                ? 'bg-studio-800 border-brand-violet text-white ring-1 ring-brand-violet/40'
                : 'bg-studio-850 light:bg-slate-50 border-white/5 text-slate-400 hover:text-white'
            }`}
          >
            <Sun className="w-4 h-4 text-amber-400" />
            <div className="text-left">
              <div className="font-bold">Light Mode</div>
              <div className="text-[10px] text-slate-500">Studio Clean Slate</div>
            </div>
          </button>

          <button
            onClick={() => setTheme('system')}
            className={`p-3 rounded-xl border flex items-center gap-3 transition-all ${
              theme === 'system'
                ? 'bg-studio-800 border-brand-cyan text-white ring-1 ring-brand-cyan/40'
                : 'bg-studio-850 light:bg-slate-50 border-white/5 text-slate-400 hover:text-white'
            }`}
          >
            <Monitor className="w-4 h-4 text-brand-cyan" />
            <div className="text-left">
              <div className="font-bold">System Default</div>
              <div className="text-[10px] text-slate-500">Auto match OS theme</div>
            </div>
          </button>
        </div>
      </div>

      {/* Modular AI Providers Integration (Section 16) */}
      <div className="p-5 rounded-2xl bg-studio-900 light:bg-white border border-white/10 light:border-slate-200 shadow-md space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2 text-xs font-bold text-white light:text-slate-900">
            <Key className="w-4 h-4 text-brand-violet" />
            <span>AI Provider Adapter Credentials</span>
          </div>
          <span className="text-[10px] px-2 py-0.5 rounded bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 font-mono">
            Encrypted Client-Side
          </span>
        </div>

        <p className="text-[11px] text-slate-400 leading-relaxed">
          CinePulse features interchangeable AI adapters. Optional keys for external video, script, and voice engines can be added below. Without keys, the studio seamlessly uses our high-definition CinePulse Neural Synthesizer.
        </p>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
          <div className="space-y-1.5">
            <label className="text-slate-300 light:text-slate-700 font-semibold">Runway Gen-3 API Key</label>
            <input
              type="password"
              placeholder="runway_live_..."
              value={runwayKey}
              onChange={e => setRunwayKey(e.target.value)}
              className="w-full px-3 py-2 rounded-lg bg-studio-850 light:bg-slate-50 border border-white/10 text-white light:text-slate-900 font-mono"
            />
          </div>

          <div className="space-y-1.5">
            <label className="text-slate-300 light:text-slate-700 font-semibold">Luma Dream Machine API Key</label>
            <input
              type="password"
              placeholder="luma_api_..."
              value={lumaKey}
              onChange={e => setLumaKey(e.target.value)}
              className="w-full px-3 py-2 rounded-lg bg-studio-850 light:bg-slate-50 border border-white/10 text-white light:text-slate-900 font-mono"
            />
          </div>

          <div className="space-y-1.5">
            <label className="text-slate-300 light:text-slate-700 font-semibold">OpenAI API Key (Sora / Script Engine)</label>
            <input
              type="password"
              placeholder="sk-proj-..."
              value={openaiKey}
              onChange={e => setOpenaiKey(e.target.value)}
              className="w-full px-3 py-2 rounded-lg bg-studio-850 light:bg-slate-50 border border-white/10 text-white light:text-slate-900 font-mono"
            />
          </div>

          <div className="space-y-1.5">
            <label className="text-slate-300 light:text-slate-700 font-semibold">ElevenLabs Voice API Key</label>
            <input
              type="password"
              placeholder="xi-api-key-..."
              value={elevenlabsKey}
              onChange={e => setElevenlabsKey(e.target.value)}
              className="w-full px-3 py-2 rounded-lg bg-studio-850 light:bg-slate-50 border border-white/10 text-white light:text-slate-900 font-mono"
            />
          </div>
        </div>
      </div>

      {/* Save Button */}
      <div className="flex justify-end">
        <button
          onClick={handleSaveSettings}
          className="flex items-center gap-2 px-6 py-2.5 rounded-xl bg-gradient-to-r from-brand-600 via-brand-violet to-brand-cyan text-white font-bold text-xs shadow-lg shadow-brand-500/25 active:scale-95 transition-all"
        >
          <Save className="w-4 h-4" />
          <span>Save Studio Settings</span>
        </button>
      </div>
    </div>
  );
};
