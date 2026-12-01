import React, { useState, useEffect } from 'react';
import { useStudio } from '../../context/StudioContext';
import { useTheme } from '../../context/ThemeContext';
import { ApiService } from '../../services/api';
import { ProviderId, ProviderStatusInfo } from '../../types';
import {
  Settings,
  Key,
  Sliders,
  Moon,
  Sun,
  Monitor,
  CheckCircle2,
  ShieldCheck,
  Save,
  RefreshCw,
  Trash2,
  AlertCircle,
  ExternalLink,
  Plug
} from 'lucide-react';

const DEFAULT_PROVIDER_LIST: ProviderStatusInfo[] = [
  {
    id: 'openai',
    name: 'OpenAI (GPT, Whisper STT, TTS, Sora)',
    capabilities: ['script', 'assistant', 'tts', 'stt', 'video'],
    configured: false,
    source: 'none',
    docsUrl: 'https://platform.openai.com/api-keys'
  },
  {
    id: 'runway',
    name: 'Runway ML (Gen-3 / Gen-4 Video)',
    capabilities: ['video', 'image-to-video'],
    configured: false,
    source: 'none',
    docsUrl: 'https://dev.runwayml.com/'
  },
  {
    id: 'luma',
    name: 'Luma Labs (Dream Machine)',
    capabilities: ['video', 'image-to-video'],
    configured: false,
    source: 'none',
    docsUrl: 'https://lumalabs.ai/dream-machine/api'
  },
  {
    id: 'replicate',
    name: 'Replicate (Minimax / Kling / Flux Video)',
    capabilities: ['video', 'image-to-video'],
    configured: false,
    source: 'none',
    docsUrl: 'https://replicate.com/account/api-tokens'
  },
  {
    id: 'elevenlabs',
    name: 'ElevenLabs (AI Voice Synthesis)',
    capabilities: ['tts'],
    configured: false,
    source: 'none',
    docsUrl: 'https://elevenlabs.io/app/settings/api-keys'
  }
];

export const SettingsView: React.FC = () => {
  const { theme, setTheme } = useTheme();
  const { activeProject, updateActiveProject, showToast } = useStudio();

  const [providers, setProviders] = useState<ProviderStatusInfo[]>(DEFAULT_PROVIDER_LIST);
  const [keyInputs, setKeyInputs] = useState<Partial<Record<ProviderId, string>>>({});
  const [saving, setSaving] = useState(false);
  const [testingId, setTestingId] = useState<ProviderId | null>(null);
  const [testResults, setTestResults] = useState<
    Partial<Record<ProviderId, { ok: boolean; message: string }>>
  >({});

  const [defaultResolution, setDefaultResolution] = useState(activeProject?.resolution || '1080p');

  useEffect(() => {
    const loadStatus = async () => {
      const list = await ApiService.getProvidersStatus();
      if (list.length > 0) setProviders(list);
    };
    loadStatus();
  }, []);

  const handleSaveSettings = async () => {
    try {
      setSaving(true);
      const nonEmptyKeys: Partial<Record<ProviderId, string>> = {};
      (Object.keys(keyInputs) as ProviderId[]).forEach(id => {
        const val = keyInputs[id]?.trim();
        if (val) nonEmptyKeys[id] = val;
      });

      if (Object.keys(nonEmptyKeys).length > 0) {
        const updated = await ApiService.saveProviderKeys(nonEmptyKeys);
        if (updated.length > 0) setProviders(updated);
        setKeyInputs({});
      }

      if (activeProject) {
        await updateActiveProject({ resolution: defaultResolution });
      }

      showToast('Studio settings & server-side credentials saved securely!', 'success');
    } catch (err: any) {
      showToast(err.message || 'Failed to save provider credentials', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleClearKey = async (id: ProviderId) => {
    try {
      const updated = await ApiService.clearProviderKey(id);
      setProviders(updated);
      setTestResults(prev => {
        const next = { ...prev };
        delete next[id];
        return next;
      });
      showToast(`Cleared stored key for ${id}`, 'info');
    } catch (err: any) {
      showToast(err.message || 'Failed to clear key', 'error');
    }
  };

  const handleTestConnection = async (id: ProviderId) => {
    try {
      setTestingId(id);
      const result = await ApiService.testProviderConnection(id);
      setTestResults(prev => ({ ...prev, [id]: { ok: result.ok, message: result.message } }));
      showToast(result.message, result.ok ? 'success' : 'error');
    } catch (err: any) {
      showToast(err.message || 'Connection test failed', 'error');
    } finally {
      setTestingId(null);
    }
  };

  return (
    <div className="flex-1 overflow-y-auto bg-studio-950 light:bg-slate-100 p-6 space-y-6 max-w-4xl">
      <div className="border-b border-white/10 light:border-slate-200 pb-4">
        <h1 className="text-xl font-bold text-white light:text-slate-900 flex items-center gap-2">
          <Settings className="w-5 h-5 text-brand-violet" />
          <span>Studio Settings & Live AI Providers</span>
        </h1>
        <p className="text-xs text-slate-400 light:text-slate-600 mt-1">
          Configure server-side AI provider credentials, test live connectivity, and customize studio theme preferences.
        </p>
      </div>

      {/* Theme & Display Settings */}
      <div className="p-5 rounded-2xl bg-studio-900 light:bg-white border border-white/10 light:border-slate-200 shadow-md space-y-4">
        <div className="flex items-center gap-2 text-xs font-bold text-white light:text-slate-900">
          <Sliders className="w-4 h-4 text-brand-cyan" />
          <span>Theme & Appearance (Dark, Light, System Default)</span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
          <button
            onClick={() => setTheme('dark')}
            className={`p-3 rounded-xl border flex items-center gap-3 transition-all ${
              theme === 'dark'
                ? 'bg-studio-800 border-brand-violet text-white ring-1 ring-brand-violet/40'
                : 'bg-studio-850 light:bg-slate-50 border-white/5 light:border-slate-200 text-slate-400 hover:text-white light:hover:text-slate-900'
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
                ? 'bg-brand-600/15 border-brand-violet text-brand-700 ring-1 ring-brand-violet/40'
                : 'bg-studio-850 light:bg-slate-50 border-white/5 light:border-slate-200 text-slate-400 hover:text-white light:hover:text-slate-900'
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
                ? 'bg-studio-800 light:bg-brand-50 border-brand-cyan text-white light:text-brand-700 ring-1 ring-brand-cyan/40'
                : 'bg-studio-850 light:bg-slate-50 border-white/5 light:border-slate-200 text-slate-400 hover:text-white light:hover:text-slate-900'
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

      {/* Secure Server-Side AI Provider Adapter Credentials */}
      <div className="p-5 rounded-2xl bg-studio-900 light:bg-white border border-white/10 light:border-slate-200 shadow-md space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-xs font-bold text-white light:text-slate-900">
            <Key className="w-4 h-4 text-brand-violet" />
            <span>AI Provider Adapter Credentials</span>
          </div>
          <span className="text-[10px] px-2 py-0.5 rounded bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 font-mono flex items-center gap-1 w-fit">
            <ShieldCheck className="w-3 h-3" />
            <span>Server-Side Only (Never Exposed to Frontend)</span>
          </span>
        </div>

        <p className="text-[11px] text-slate-400 light:text-slate-600 leading-relaxed">
          API keys are stored securely on the backend (<code className="font-mono">.env</code> or <code className="font-mono">server/data/providers.json</code>) and are never sent back to browser code.
        </p>

        <div className="space-y-3 text-xs">
          {providers.map(provider => {
            const testResult = testResults[provider.id];
            const isTesting = testingId === provider.id;

            return (
              <div
                key={provider.id}
                className="p-4 rounded-xl bg-studio-850 light:bg-slate-50 border border-white/10 light:border-slate-200 space-y-2.5"
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-slate-100 light:text-slate-900">
                        {provider.name}
                      </span>
                      {provider.configured ? (
                        <span className="px-2 py-0.5 rounded text-[10px] font-semibold bg-emerald-500/15 text-emerald-400 border border-emerald-500/30 flex items-center gap-1">
                          <CheckCircle2 className="w-3 h-3" />
                          <span>
                            Configured ({provider.source === 'env' ? '.env' : 'Server'} • {provider.maskedKey})
                          </span>
                        </span>
                      ) : (
                        <span className="px-2 py-0.5 rounded text-[10px] font-semibold bg-amber-500/10 text-amber-400 border border-amber-500/25">
                          Not Configured
                        </span>
                      )}
                    </div>
                    <div className="flex items-center gap-1.5 mt-1 text-[10px] text-slate-500">
                      <span>Capabilities: {provider.capabilities.join(', ')}</span>
                      <span>•</span>
                      <a
                        href={provider.docsUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="text-brand-400 hover:underline inline-flex items-center gap-0.5"
                      >
                        <span>API Keys</span>
                        <ExternalLink className="w-2.5 h-2.5" />
                      </a>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      onClick={() => handleTestConnection(provider.id)}
                      disabled={isTesting || !provider.configured}
                      className="px-2.5 py-1.5 rounded-lg bg-studio-800 light:bg-white border border-white/10 light:border-slate-300 hover:border-brand-cyan text-[11px] font-semibold text-slate-200 light:text-slate-800 disabled:opacity-40 flex items-center gap-1 transition-colors"
                    >
                      {isTesting ? (
                        <RefreshCw className="w-3 h-3 animate-spin text-brand-cyan" />
                      ) : (
                        <Plug className="w-3 h-3 text-brand-cyan" />
                      )}
                      <span>Test</span>
                    </button>

                    {provider.source === 'settings' && (
                      <button
                        onClick={() => handleClearKey(provider.id)}
                        title="Remove saved key"
                        className="p-1.5 rounded-lg bg-rose-500/10 hover:bg-rose-500/20 text-rose-400 transition-colors"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>

                <input
                  type="password"
                  placeholder={
                    provider.configured
                      ? `Stored securely (${provider.maskedKey}) — paste new key to replace`
                      : `Enter ${provider.id.toUpperCase()} API key...`
                  }
                  value={keyInputs[provider.id] || ''}
                  onChange={e =>
                    setKeyInputs(prev => ({ ...prev, [provider.id]: e.target.value }))
                  }
                  className="w-full px-3 py-2 rounded-lg bg-studio-900 light:bg-white border border-white/10 light:border-slate-300 text-white light:text-slate-900 font-mono text-xs focus:outline-none focus:border-brand-500"
                />

                {testResult && (
                  <div
                    className={`p-2 rounded-lg text-[11px] flex items-center gap-1.5 ${
                      testResult.ok
                        ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20'
                        : 'bg-rose-500/10 text-rose-400 border border-rose-500/20'
                    }`}
                  >
                    {testResult.ok ? (
                      <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                    ) : (
                      <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                    )}
                    <span>{testResult.message}</span>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* Save Button */}
      <div className="flex justify-end">
        <button
          onClick={handleSaveSettings}
          disabled={saving}
          className="flex items-center gap-2 px-6 py-2.5 rounded-xl bg-gradient-to-r from-brand-600 via-brand-violet to-brand-cyan text-white font-bold text-xs shadow-lg shadow-brand-500/25 active:scale-95 transition-all disabled:opacity-50"
        >
          {saving ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
          <span>{saving ? 'Saving...' : 'Save Studio Settings'}</span>
        </button>
      </div>
    </div>
  );
};
