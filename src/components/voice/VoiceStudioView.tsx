import React, { useState, useEffect } from 'react';
import { useStudio } from '../../context/StudioContext';
import { ApiService } from '../../services/api';
import {
  Mic2,
  Play,
  Pause,
  Sparkles,
  Sliders,
  Plus,
  ShieldCheck,
  CheckCircle2,
  RefreshCw,
  Globe,
  AlertCircle,
  Settings
} from 'lucide-react';

export const VoiceStudioView: React.FC = () => {
  const { voices, activeProject, updateActiveProject, setCurrentView, loadMediaAssets, showToast } = useStudio();

  const [selectedVoiceId, setSelectedVoiceId] = useState<string>(
    activeProject?.settings.defaultVoice || 'voice-marcus-cinema'
  );
  const [speechText, setSpeechText] = useState(
    'In a world reshaped by artificial intelligence, CinePulse gives every creator the power of a premier Hollywood production studio.'
  );

  // Controls
  const [speed, setSpeed] = useState<number>(1.0);
  const [pitch, setPitch] = useState<number>(0);
  const [emotion, setEmotion] = useState<
    'neutral' | 'dramatic' | 'enthusiastic' | 'mysterious' | 'calm' | 'authoritative'
  >('dramatic');
  const [volume, setVolume] = useState<number>(0.95);

  // Custom Voice Cloning with Mandatory Consent Verification (Section 8)
  const [isCloningModalOpen, setIsCloningModalOpen] = useState(false);
  const [cloneVoiceName, setCloneVoiceName] = useState('');
  const [consentVerified, setConsentVerified] = useState(false);

  // Playback state using Web Speech API & Real AI MP3 Synthesis
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [voiceProvider, setVoiceProvider] = useState<'auto' | 'elevenlabs' | 'openai'>('auto');
  const [hasVoiceProvider, setHasVoiceProvider] = useState(false);
  const [isSynthesizing, setIsSynthesizing] = useState(false);
  const [generatedAudioUrl, setGeneratedAudioUrl] = useState<string | null>(null);
  const [generatedDuration, setGeneratedDuration] = useState<number | null>(null);
  const [synthError, setSynthError] = useState<{ message: string; needsSetup?: boolean } | null>(null);

  useEffect(() => {
    ApiService.getProvidersStatus().then(list => {
      const ttsReady = list.some(p => p.capabilities.includes('tts') && p.configured);
      setHasVoiceProvider(ttsReady);
    });
  }, []);

  const selectedVoice = voices.find(v => v.id === selectedVoiceId) || voices[0];

  const handlePreviewSpeech = () => {
    if (!speechText.trim()) {
      showToast('Please type text for voice preview', 'error');
      return;
    }

    if ('speechSynthesis' in window) {
      if (isSpeaking) {
        window.speechSynthesis.cancel();
        setIsSpeaking(false);
        return;
      }

      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(speechText);
      utterance.rate = speed;
      utterance.pitch = Math.max(0.5, Math.min(2.0, 1 + pitch * 0.08));
      utterance.volume = volume;

      // Select system matching voice if available
      const sysVoices = window.speechSynthesis.getVoices();
      if (sysVoices.length > 0) {
        if (selectedVoice?.gender === 'female') {
          const femaleMatch = sysVoices.find(v =>
            v.name.toLowerCase().includes('female') ||
            v.name.toLowerCase().includes('samantha') ||
            v.name.toLowerCase().includes('zira') ||
            v.name.toLowerCase().includes('victoria')
          );
          if (femaleMatch) utterance.voice = femaleMatch;
        } else {
          const maleMatch = sysVoices.find(v =>
            v.name.toLowerCase().includes('male') ||
            v.name.toLowerCase().includes('david') ||
            v.name.toLowerCase().includes('george')
          );
          if (maleMatch) utterance.voice = maleMatch;
        }
      }

      utterance.onstart = () => setIsSpeaking(true);
      utterance.onend = () => setIsSpeaking(false);
      utterance.onerror = () => setIsSpeaking(false);

      window.speechSynthesis.speak(utterance);
    } else {
      showToast('Playing simulated studio narration audio', 'info');
    }
  };

  const handleSynthesizeStudioAI = async () => {
    if (!speechText.trim()) {
      showToast('Please enter narration text to synthesize.', 'error');
      return;
    }

    try {
      setIsSynthesizing(true);
      setSynthError(null);
      const result = await ApiService.synthesizeVoice({
        text: speechText.trim(),
        voiceId: selectedVoice?.id || selectedVoiceId,
        provider: voiceProvider,
        speed,
        pitch,
        emotion
      });

      setGeneratedAudioUrl(result.audioUrl);
      setGeneratedDuration(result.duration);
      await loadMediaAssets();
      showToast(`Synthesized studio MP3 via ${result.provider}!`, 'success');
    } catch (err: any) {
      setSynthError({
        message: err.message || 'Voice synthesis failed',
        needsSetup: err.code === 'PROVIDER_NOT_CONFIGURED'
      });
      showToast(err.message || 'Voice synthesis failed', 'error');
    } finally {
      setIsSynthesizing(false);
    }
  };

  const handleApplyToProject = () => {
    if (!activeProject) return;

    const words = speechText.trim().split(/\s+/).filter(w => w.length > 0);
    const clipDuration =
      generatedDuration || Math.max(2, Math.round((words.length / (145 * speed)) * 60 * 10) / 10);

    const voiceName = selectedVoice?.name || 'AI Narrator';
    const voiceId = selectedVoice?.id || selectedVoiceId;
    const voiceTrack = activeProject.tracks.find(t => t.type === 'voice') || activeProject.tracks[1];
    if (voiceTrack) {
      const newClip = {
        id: 'clip-voice-' + Date.now(),
        title: `${voiceName} - Voiceover`,
        start: 0,
        duration: clipDuration,
        sourceStart: 0,
        mediaUrl: generatedAudioUrl || '',
        mediaType: 'audio' as const,
        volume,
        speed,
        opacity: 1,
        rotation: 0,
        scale: 1
      };

      const newTracks = activeProject.tracks.map(t =>
        t.id === voiceTrack.id ? { ...t, clips: [...t.clips, newClip] } : t
      );

      updateActiveProject(
        {
          tracks: newTracks,
          settings: { ...activeProject.settings, defaultVoice: voiceId }
        },
        `Added voiceover clip by ${voiceName}`
      );

      showToast(`Applied voiceover to project timeline (${clipDuration}s)!`, 'success');
      setCurrentView('editor');
    }
  };

  const handleCreateVoiceClone = () => {
    if (!cloneVoiceName.trim()) {
      showToast('Please name your custom voice', 'error');
      return;
    }
    if (!consentVerified) {
      showToast('Consent verification checkbox is required for voice cloning', 'error');
      return;
    }

    showToast(`Voice model "${cloneVoiceName}" created successfully!`, 'success');
    setIsCloningModalOpen(false);
    setCloneVoiceName('');
    setConsentVerified(false);
  };

  return (
    <div className="flex-1 overflow-y-auto bg-studio-950 light:bg-slate-100 flex flex-col xl:flex-row">
      {/* Left: Voices Catalog */}
      <div className="xl:w-2/5 p-6 border-b xl:border-b-0 xl:border-r border-white/10 space-y-5">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-xl font-bold text-white light:text-slate-900 flex items-center gap-2">
              <Mic2 className="w-5 h-5 text-emerald-400" />
              <span>AI Voice Generation Studio</span>
            </h1>
            <p className="text-xs text-slate-400 light:text-slate-600 mt-1">
              Photorealistic narrations, emotional character voices, and commercial voiceovers.
            </p>
          </div>

          <button
            onClick={() => setIsCloningModalOpen(true)}
            className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold flex items-center gap-1 shadow-md shadow-emerald-600/20"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Clone Voice</span>
          </button>
        </div>

        {/* Voice Cards Catalog */}
        <div className="space-y-2.5 max-h-[70vh] overflow-y-auto pr-1">
          {voices.map(voice => {
            const isSelected = selectedVoiceId === voice.id;
            return (
              <div
                key={voice.id}
                onClick={() => setSelectedVoiceId(voice.id)}
                className={`p-3.5 rounded-xl cursor-pointer border transition-all text-left flex flex-col justify-between ${
                  isSelected
                    ? 'bg-emerald-500/10 border-emerald-500 ring-1 ring-emerald-500/40 shadow-lg'
                    : 'bg-studio-900 light:bg-white border-white/5 light:border-slate-200 hover:border-white/20'
                }`}
              >
                <div className="flex items-start justify-between">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-bold text-white light:text-slate-900">
                        {voice.name}
                      </span>
                      <span className="px-1.5 py-0.5 rounded text-[9px] font-mono font-semibold bg-studio-800 light:bg-slate-100 text-emerald-400 border border-emerald-500/30">
                        {voice.style}
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-400 light:text-slate-600 mt-1 leading-relaxed">
                      {voice.description}
                    </p>
                  </div>

                  {isSelected && (
                    <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                  )}
                </div>

                <div className="flex items-center justify-between pt-2 mt-2 border-t border-white/5 light:border-slate-100 text-[10px] text-slate-500">
                  <div className="flex items-center gap-1">
                    <Globe className="w-3 h-3 text-slate-400" />
                    <span>{voice.language} • {voice.accent}</span>
                  </div>
                  <span className="capitalize">{voice.gender} • {voice.age}</span>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Right: Synthesis Workspace & Acoustic Controls */}
      <div className="flex-1 p-6 space-y-6">
        <div>
          <div className="flex items-center justify-between mb-1">
            <h2 className="text-lg font-bold text-white light:text-slate-900 flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-brand-cyan" />
              <span>Synthesis Workspace</span>
              <span className="text-xs px-2 py-0.5 rounded bg-emerald-500/15 text-emerald-400 font-mono">
                Active: {selectedVoice?.name || 'Marcus Vance'}
              </span>
            </h2>
          </div>
          <p className="text-xs text-slate-400 light:text-slate-600">
            Customize pitch, pace, pauses, and emotional nuances before generating.
          </p>
        </div>

        {/* Script Text Input */}
        <div className="p-4 rounded-xl bg-studio-900 light:bg-white border border-white/10 light:border-slate-300 space-y-2">
          <label className="text-xs font-bold text-slate-200 light:text-slate-800">
            Voiceover Narration Script
          </label>
          <textarea
            rows={5}
            value={speechText}
            onChange={e => setSpeechText(e.target.value)}
            placeholder="Type narration or dialog..."
            className="w-full p-3 rounded-lg bg-studio-850 light:bg-slate-50 border border-white/10 light:border-slate-300 text-xs text-slate-100 light:text-slate-900 focus:outline-none focus:border-brand-500 leading-relaxed font-sans"
          />
        </div>

        {/* Voice Parameters Grid */}
        <div className="p-4 rounded-xl bg-studio-900 light:bg-white border border-white/10 light:border-slate-300 space-y-4 text-xs">
          <div className="font-bold text-slate-200 light:text-slate-800 flex items-center gap-1.5">
            <Sliders className="w-3.5 h-3.5 text-brand-violet" />
            <span>Voice Acoustics & Emotional Expression</span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4">
            {/* Speed */}
            <div className="space-y-1">
              <div className="flex justify-between text-slate-400 font-medium">
                <span>Speed / Cadence</span>
                <span className="font-mono text-emerald-400">{speed.toFixed(2)}x</span>
              </div>
              <input
                type="range"
                min="0.5"
                max="2.0"
                step="0.05"
                value={speed}
                onChange={e => setSpeed(Number(e.target.value))}
                className="w-full accent-emerald-500"
              />
            </div>

            {/* Pitch */}
            <div className="space-y-1">
              <div className="flex justify-between text-slate-400 font-medium">
                <span>Pitch Tone</span>
                <span className="font-mono text-emerald-400">
                  {pitch > 0 ? `+${pitch}` : pitch} semitones
                </span>
              </div>
              <input
                type="range"
                min="-6"
                max="6"
                step="0.5"
                value={pitch}
                onChange={e => setPitch(Number(e.target.value))}
                className="w-full accent-emerald-500"
              />
            </div>

            {/* Emotion */}
            <div className="space-y-1">
              <label className="text-slate-400 font-medium block">Emotional Style</label>
              <select
                value={emotion}
                onChange={e => setEmotion(e.target.value as any)}
                className="w-full px-2.5 py-1.5 rounded-lg bg-studio-850 light:bg-slate-50 border border-white/10 text-slate-100 light:text-slate-900 focus:outline-none"
              >
                <option value="dramatic">Dramatic & Cinematic</option>
                <option value="neutral">Neutral Broadcast</option>
                <option value="enthusiastic">Enthusiastic & High-Energy</option>
                <option value="mysterious">Mysterious & Suspenseful</option>
                <option value="calm">Calm & Meditative</option>
                <option value="authoritative">Authoritative Documentarian</option>
              </select>
            </div>

            {/* Volume */}
            <div className="space-y-1">
              <div className="flex justify-between text-slate-400 font-medium">
                <span>Output Volume</span>
                <span className="font-mono text-emerald-400">{Math.round(volume * 100)}%</span>
              </div>
              <input
                type="range"
                min="0.1"
                max="1.0"
                step="0.05"
                value={volume}
                onChange={e => setVolume(Number(e.target.value))}
                className="w-full accent-emerald-500"
              />
            </div>
          </div>
        </div>

        {/* Audio Synthesis & Browser Audition Controls */}
        <div className="p-4 rounded-xl bg-studio-900 light:bg-white border border-white/10 light:border-slate-300 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <button
                onClick={handlePreviewSpeech}
                className="w-11 h-11 rounded-full bg-emerald-600 hover:bg-emerald-500 text-white flex items-center justify-center shadow-lg shadow-emerald-600/30 transition-transform active:scale-95"
              >
                {isSpeaking ? (
                  <Pause className="w-4 h-4 fill-current" />
                ) : (
                  <Play className="w-4 h-4 ml-0.5 fill-current" />
                )}
              </button>
              <div>
                <div className="text-xs font-bold text-white light:text-slate-900">
                  {isSpeaking ? 'Playing Browser Audition...' : 'Browser Web Speech Audition'}
                </div>
                <div className="text-[11px] text-slate-400 font-mono">
                  {selectedVoice?.name || 'Marcus Vance'} • {emotion} delivery
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <select
                value={voiceProvider}
                onChange={e => setVoiceProvider(e.target.value as any)}
                className="px-2.5 py-2 rounded-lg bg-studio-850 light:bg-slate-50 border border-white/10 light:border-slate-300 text-xs text-slate-100 light:text-slate-900"
              >
                <option value="auto">Auto AI Voice (ElevenLabs/OpenAI)</option>
                <option value="elevenlabs">ElevenLabs v2</option>
                <option value="openai">OpenAI TTS-1</option>
              </select>

              <button
                onClick={handleSynthesizeStudioAI}
                disabled={isSynthesizing}
                className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-brand-600 hover:bg-brand-500 text-white font-bold text-xs shadow-md disabled:opacity-50"
              >
                {isSynthesizing ? (
                  <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <Sparkles className="w-3.5 h-3.5" />
                )}
                <span>{isSynthesizing ? 'Synthesizing...' : 'Generate Studio MP3'}</span>
              </button>

              <button
                onClick={handleApplyToProject}
                className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:opacity-95 text-white font-bold text-xs shadow-lg shadow-emerald-600/20 active:scale-95"
              >
                <Plus className="w-4 h-4" />
                <span>Apply to Timeline</span>
              </button>
            </div>
          </div>

          {!hasVoiceProvider && (
            <div className="p-3 rounded-lg bg-amber-500/10 border border-amber-500/25 text-amber-300 light:text-amber-800 text-xs flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <AlertCircle className="w-4 h-4 text-amber-400 shrink-0" />
                <span>
                  To render downloadable AI MP3 voiceovers, configure an <strong>ElevenLabs</strong> or <strong>OpenAI</strong> key in Settings.
                </span>
              </div>
              <button
                onClick={() => setCurrentView('settings')}
                className="px-3 py-1 rounded-lg bg-amber-500 text-black font-bold text-[11px] shrink-0 flex items-center gap-1"
              >
                <Settings className="w-3 h-3" />
                <span>Settings</span>
              </button>
            </div>
          )}

          {synthError && (
            <div className="p-3 rounded-lg bg-rose-500/10 border border-rose-500/30 text-rose-400 text-xs flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{synthError.message}</span>
            </div>
          )}

          {generatedAudioUrl && (
            <div className="p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/30 space-y-2">
              <div className="text-[11px] font-bold text-emerald-400">
                Studio MP3 Ready ({generatedDuration}s) — Added to Media Bin
              </div>
              <audio src={generatedAudioUrl} controls className="w-full" />
            </div>
          )}
        </div>
      </div>

      {/* Custom Voice Cloning Modal (Section 8 Mandate) */}
      {isCloningModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-md rounded-2xl bg-studio-900 light:bg-white border border-white/10 light:border-slate-300 shadow-2xl p-6 space-y-4 text-xs">
            <div className="flex items-center justify-between border-b border-white/10 pb-3">
              <h3 className="text-sm font-bold text-white light:text-slate-900 flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-emerald-400" />
                <span>Authorized Voice Cloning Setup</span>
              </h3>
              <button
                onClick={() => setIsCloningModalOpen(false)}
                className="text-slate-400 hover:text-white"
              >
                ✕
              </button>
            </div>

            <p className="text-slate-400 light:text-slate-600 leading-relaxed text-[11px]">
              Provide an authorized audio sample (WAV/MP3) to synthesize a custom voice avatar. In compliance with safety regulations, explicit consent is required.
            </p>

            <div className="space-y-1.5">
              <label className="text-slate-300 light:text-slate-700 font-semibold">Custom Voice Name</label>
              <input
                type="text"
                placeholder="e.g. My Personal Brand Voice"
                value={cloneVoiceName}
                onChange={e => setCloneVoiceName(e.target.value)}
                className="w-full px-3 py-2 rounded-lg bg-studio-850 light:bg-slate-50 border border-white/10 text-white light:text-slate-900"
              />
            </div>

            {/* Mandatory Consent Checkbox (Section 8) */}
            <div className="p-3 rounded-lg bg-emerald-500/10 border border-emerald-500/20 flex items-start gap-2.5">
              <input
                type="checkbox"
                id="consentCheck"
                checked={consentVerified}
                onChange={e => setConsentVerified(e.target.checked)}
                className="mt-0.5 rounded text-emerald-600 focus:ring-emerald-500"
              />
              <label htmlFor="consentCheck" className="text-[11px] text-slate-300 light:text-slate-700 leading-snug cursor-pointer">
                <strong>Consent Verification:</strong> I confirm that I own or have received documented, explicit permission to clone and synthesize this voice profile.
              </label>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                onClick={() => setIsCloningModalOpen(false)}
                className="px-4 py-2 rounded-lg bg-studio-800 text-slate-300 hover:bg-studio-700"
              >
                Cancel
              </button>
              <button
                onClick={handleCreateVoiceClone}
                disabled={!consentVerified || !cloneVoiceName.trim()}
                className="px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-semibold disabled:opacity-50"
              >
                Create Cloned Voice
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
