import React, { useState, useEffect } from 'react';
import { useStudio } from '../../context/StudioContext';
import { ApiService } from '../../services/api';
import {
  Subtitles,
  Sparkles,
  Download,
  Type,
  Palette,
  Plus,
  Mic,
  AlertCircle,
  Settings,
  RefreshCw
} from 'lucide-react';

export const SubtitleGeneratorView: React.FC = () => {
  const { activeProject, mediaAssets, updateActiveProject, setCurrentView, showToast } = useStudio();

  const [inputText, setInputText] = useState(
    'In the high altitudes above the rain-slicked towers, synthetic light fractures into endless purple rain. Unit 7 activates its optical array, searching the alleys for the lost encrypted beacon. The pulse coordinates align. A new dawn begins beneath the synthetic sky.'
  );

  // Subtitle Appearance Customization (Section 9)
  const [fontFamily, setFontFamily] = useState(
    activeProject?.settings.subtitleStyle.fontFamily || 'JetBrains Mono'
  );
  const [fontSize, setFontSize] = useState<number>(
    activeProject?.settings.subtitleStyle.fontSize || 22
  );
  const [textColor, setTextColor] = useState(
    activeProject?.settings.subtitleStyle.textColor || '#ffffff'
  );
  const [bgColor, setBgColor] = useState(
    activeProject?.settings.subtitleStyle.bgColor || 'rgba(0, 0, 0, 0.75)'
  );
  const [highlightColor, setHighlightColor] = useState(
    activeProject?.settings.subtitleStyle.highlightColor || '#06b6d4'
  );
  const [position, setPosition] = useState<'bottom' | 'middle' | 'top'>('bottom');
  const [animation, setAnimation] = useState<'none' | 'karaoke' | 'pop' | 'typewriter'>('karaoke');
  const [outline, setOutline] = useState(true);

  // Subtitle Cues & Whisper STT
  const [cues, setCues] = useState<any[]>([]);
  const [isProcessing, setIsProcessing] = useState(false);
  const [isTranscribing, setIsTranscribing] = useState(false);
  const [selectedMediaId, setSelectedMediaId] = useState<string>('');
  const [hasOpenAI, setHasOpenAI] = useState(false);
  const [sttError, setSttError] = useState<string | null>(null);
  const [activePreviewIndex, setActivePreviewIndex] = useState(0);

  useEffect(() => {
    ApiService.getProvidersStatus().then(list => {
      const oai = list.find(p => p.id === 'openai');
      setHasOpenAI(!!oai?.configured);
    });
  }, []);

  const transcribableMedia = mediaAssets.filter(m => m.type === 'audio' || m.type === 'video');

  const handleTranscribeMedia = async () => {
    const targetId = selectedMediaId || transcribableMedia[0]?.id;
    if (!targetId) {
      showToast('Upload an audio or video file first in Media Library.', 'error');
      return;
    }

    try {
      setIsTranscribing(true);
      setSttError(null);
      const res = await ApiService.transcribeMedia(targetId);
      setCues(res.cues || []);
      if (res.text) setInputText(res.text);
      showToast(`Transcribed ${res.cues?.length || 0} segments via ${res.provider}!`, 'success');
    } catch (err: any) {
      setSttError(err.message || 'Transcription failed');
      showToast(err.message || 'Transcription failed', 'error');
    } finally {
      setIsTranscribing(false);
    }
  };

  const handleGenerateSubtitles = async () => {
    if (!inputText.trim()) {
      showToast('Please enter text to transcribe into subtitles', 'error');
      return;
    }

    try {
      setIsProcessing(true);
      showToast('Generating word-level synchronized subtitles...', 'info');

      const data = await ApiService.generateSubtitles(inputText, activeProject?.duration || 18, 'srt');
      setCues(data.cues || []);
      showToast(`Generated ${data.cues?.length || 0} subtitle cue segments!`, 'success');
    } catch (e: any) {
      showToast('Failed to process subtitles', 'error');
    } finally {
      setIsProcessing(false);
    }
  };

  const handleExportSRT = () => {
    if (cues.length === 0) {
      showToast('Generate subtitles first before exporting', 'error');
      return;
    }
    const srtContent = cues
      .map(
        (c, idx) =>
          `${idx + 1}\n00:00:0${Math.floor(c.start)},000 --> 00:00:0${Math.floor(c.end)},000\n${c.text}\n`
      )
      .join('\n');

    const blob = new Blob([srtContent], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${activeProject?.title || 'cinepulse'}_subtitles.srt`;
    a.click();
    URL.revokeObjectURL(url);
    showToast('Exported SRT subtitle file!', 'success');
  };

  const handleExportVTT = () => {
    if (cues.length === 0) {
      showToast('Generate subtitles first before exporting', 'error');
      return;
    }
    const vttContent =
      `WEBVTT - CinePulse AI Studio\n\n` +
      cues
        .map(
          (c, idx) =>
            `${idx + 1}\n00:0${Math.floor(c.start)}.000 --> 00:0${Math.floor(c.end)}.000\n${c.text}\n`
        )
        .join('\n');

    const blob = new Blob([vttContent], { type: 'text/vtt' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${activeProject?.title || 'cinepulse'}_subtitles.vtt`;
    a.click();
    URL.revokeObjectURL(url);
    showToast('Exported VTT subtitle file!', 'success');
  };

  const handleApplyToTimeline = () => {
    if (!activeProject || cues.length === 0) {
      showToast('Please generate subtitles first', 'error');
      return;
    }

    const subTrack = activeProject.tracks.find(t => t.type === 'subtitle') || activeProject.tracks[2];
    if (subTrack) {
      const newClips = cues.map((cue, idx) => ({
        id: 'clip-sub-gen-' + idx + '-' + Date.now(),
        title: `Sub: ${cue.text.slice(0, 16)}...`,
        start: cue.start,
        duration: cue.end - cue.start,
        sourceStart: 0,
        mediaUrl: '',
        mediaType: 'subtitle' as const,
        volume: 1,
        speed: 1,
        opacity: 1,
        rotation: 0,
        scale: 1,
        textOverlay: {
          text: cue.text,
          fontFamily,
          fontSize,
          color: textColor,
          align: 'center' as const
        }
      }));

      const newTracks = activeProject.tracks.map(t =>
        t.id === subTrack.id ? { ...t, clips: newClips } : t
      );

      updateActiveProject(
        {
          tracks: newTracks,
          settings: {
            ...activeProject.settings,
            subtitleStyle: {
              fontFamily,
              fontSize,
              textColor,
              bgColor,
              highlightColor,
              position,
              animation,
              outline
            }
          }
        },
        'Applied synchronized animated subtitles to timeline'
      );

      showToast('Synchronized subtitles applied to project timeline!', 'success');
      setCurrentView('editor');
    }
  };

  return (
    <div className="flex-1 overflow-y-auto bg-studio-950 light:bg-slate-100 flex flex-col xl:flex-row">
      {/* Left Pane: Text Transcription & Cue Generator */}
      <div className="xl:w-2/5 p-6 border-b xl:border-b-0 xl:border-r border-white/10 space-y-6">
        <div>
          <h1 className="text-xl font-bold text-white light:text-slate-900 flex items-center gap-2">
            <Subtitles className="w-5 h-5 text-amber-400" />
            <span>Automatic Subtitle Generator</span>
          </h1>
          <p className="text-xs text-slate-400 light:text-slate-600 mt-1">
            Convert dialog or audio into word-level synchronized animated captions with custom typography.
          </p>
        </div>

        {/* Whisper Speech-to-Text for Uploaded Audio/Video */}
        <div className="p-4 rounded-xl bg-studio-900 light:bg-white border border-white/10 light:border-slate-300 space-y-3 text-xs">
          <div className="flex items-center justify-between">
            <span className="font-bold text-slate-200 light:text-slate-800 flex items-center gap-1.5">
              <Mic className="w-3.5 h-3.5 text-brand-cyan" />
              <span>Speech-to-Text (OpenAI Whisper)</span>
            </span>
            {!hasOpenAI && (
              <button
                onClick={() => setCurrentView('settings')}
                className="text-[11px] text-amber-400 hover:underline flex items-center gap-1 font-semibold"
              >
                <Settings className="w-3 h-3" />
                <span>Setup OpenAI Key</span>
              </button>
            )}
          </div>

          <div className="flex gap-2">
            <select
              value={selectedMediaId || transcribableMedia[0]?.id || ''}
              onChange={e => setSelectedMediaId(e.target.value)}
              className="flex-1 px-2.5 py-1.5 rounded-lg bg-studio-850 light:bg-slate-50 border border-white/10 light:border-slate-300 text-slate-100 light:text-slate-900"
            >
              {transcribableMedia.length === 0 ? (
                <option value="">No uploaded audio/video files yet</option>
              ) : (
                transcribableMedia.map(m => (
                  <option key={m.id} value={m.id}>
                    {m.name} ({m.extension})
                  </option>
                ))
              )}
            </select>
            <button
              onClick={handleTranscribeMedia}
              disabled={isTranscribing || transcribableMedia.length === 0}
              className="px-3 py-1.5 rounded-lg bg-brand-600 hover:bg-brand-500 text-white font-bold text-xs disabled:opacity-40 flex items-center gap-1 shrink-0"
            >
              {isTranscribing ? (
                <RefreshCw className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <Sparkles className="w-3.5 h-3.5" />
              )}
              <span>{isTranscribing ? 'Transcribing...' : 'Transcribe'}</span>
            </button>
          </div>

          {sttError && (
            <div className="p-2.5 rounded-lg bg-rose-500/10 border border-rose-500/30 text-rose-400 text-[11px] flex items-center gap-1.5">
              <AlertCircle className="w-3.5 h-3.5 shrink-0" />
              <span>{sttError}</span>
            </div>
          )}
        </div>

        {/* Input Text Box */}
        <div className="p-4 rounded-xl bg-studio-900 light:bg-white border border-white/10 light:border-slate-300 space-y-2">
          <div className="flex justify-between items-center text-xs">
            <label className="font-bold text-slate-200 light:text-slate-800">
              Speech Text for Transcription
            </label>
            <span className="text-[11px] text-slate-400 font-mono">
              Auto Punctuation Enabled
            </span>
          </div>

          <textarea
            rows={6}
            value={inputText}
            onChange={e => setInputText(e.target.value)}
            placeholder="Type or paste dialog / voiceover script to generate synchronized subtitles..."
            className="w-full p-3 rounded-lg bg-studio-850 light:bg-slate-50 border border-white/10 light:border-slate-300 text-xs text-slate-100 light:text-slate-900 focus:outline-none focus:border-brand-500 leading-relaxed font-sans"
          />

          <button
            onClick={handleGenerateSubtitles}
            disabled={isProcessing}
            className="w-full py-2.5 px-4 rounded-lg bg-amber-600 hover:bg-amber-500 text-white font-bold text-xs shadow-md shadow-amber-600/20 flex items-center justify-center gap-2 disabled:opacity-50 transition-colors"
          >
            <Sparkles className="w-4 h-4" />
            <span>{isProcessing ? 'Generating Cues...' : 'Generate Word Timestamps'}</span>
          </button>
        </div>

        {/* Generated Cue Segments List */}
        {cues.length > 0 && (
          <div className="p-4 rounded-xl bg-studio-900 light:bg-white border border-white/10 light:border-slate-300 space-y-3">
            <div className="flex justify-between items-center text-xs">
              <span className="font-bold text-slate-200 light:text-slate-800">
                Generated Subtitle Segments ({cues.length})
              </span>
              <div className="flex items-center gap-2">
                <button
                  onClick={handleExportSRT}
                  className="px-2 py-1 rounded bg-studio-800 light:bg-slate-200 text-slate-300 light:text-slate-700 text-[10px] font-mono hover:text-white flex items-center gap-1"
                >
                  <Download className="w-3 h-3" />
                  <span>SRT</span>
                </button>
                <button
                  onClick={handleExportVTT}
                  className="px-2 py-1 rounded bg-studio-800 light:bg-slate-200 text-slate-300 light:text-slate-700 text-[10px] font-mono hover:text-white flex items-center gap-1"
                >
                  <Download className="w-3 h-3" />
                  <span>VTT</span>
                </button>
              </div>
            </div>

            <div className="space-y-2 max-h-60 overflow-y-auto pr-1">
              {cues.map((cue, idx) => (
                <div
                  key={idx}
                  onClick={() => setActivePreviewIndex(idx)}
                  className={`p-2.5 rounded-lg border text-xs cursor-pointer transition-colors ${
                    activePreviewIndex === idx
                      ? 'bg-amber-500/10 border-amber-500/50 text-white'
                      : 'bg-studio-850 light:bg-slate-50 border-white/5 text-slate-300 hover:border-white/20'
                  }`}
                >
                  <div className="flex justify-between items-center text-[10px] text-slate-500 font-mono mb-1">
                    <span>Segment #{idx + 1}</span>
                    <span>{cue.start.toFixed(1)}s - {cue.end.toFixed(1)}s</span>
                  </div>
                  <p className="line-clamp-2">{cue.text}</p>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Right Pane: Caption Styling & Interactive Preview */}
      <div className="flex-1 p-6 space-y-6">
        <div>
          <h2 className="text-lg font-bold text-white light:text-slate-900 flex items-center gap-2">
            <Palette className="w-4 h-4 text-brand-violet" />
            <span>Subtitle Styling & Animation Studio</span>
          </h2>
          <p className="text-xs text-slate-400 light:text-slate-600 mt-0.5">
            Craft viral social captions with dynamic keyword highlights, custom typography and karaoke timing.
          </p>
        </div>

        {/* Live Visual Caption Preview Monitor */}
        <div className="relative aspect-video rounded-xl overflow-hidden bg-studio-950 border border-white/10 flex items-center justify-center shadow-2xl p-6">
          <img
            src="https://images.unsplash.com/photo-1542751371-adc38448a05e?auto=format&fit=crop&w=1200&q=80"
            alt="Video Backdrop"
            className="absolute inset-0 w-full h-full object-cover opacity-60"
          />

          {/* Render Caption on Backdrop */}
          <div
            style={{
              position: 'absolute',
              top: position === 'top' ? '15%' : position === 'middle' ? '45%' : '80%',
              fontFamily,
              fontSize: `${fontSize}px`,
              color: textColor,
              backgroundColor: bgColor,
              padding: '8px 18px',
              borderRadius: '10px',
              textAlign: 'center',
              textShadow: outline ? '0 2px 4px rgba(0,0,0,0.9)' : 'none'
            }}
            className="max-w-[85%] font-bold leading-tight select-none shadow-xl"
          >
            {animation === 'karaoke' ? (
              <span>
                In the high altitudes <span style={{ color: highlightColor }}>above</span> the towers
              </span>
            ) : (
              cues[activePreviewIndex]?.text ||
              'In the high altitudes above the rain-slicked towers'
            )}
          </div>
        </div>

        {/* Styling Controls Grid */}
        <div className="p-4 rounded-xl bg-studio-900 light:bg-white border border-white/10 light:border-slate-300 space-y-4 text-xs">
          <div className="font-bold text-slate-200 light:text-slate-800 flex items-center gap-1.5">
            <Type className="w-3.5 h-3.5 text-brand-cyan" />
            <span>Typography & Animations</span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4">
            {/* Font Family */}
            <div className="space-y-1">
              <label className="text-slate-400 font-medium block">Font Family</label>
              <select
                value={fontFamily}
                onChange={e => setFontFamily(e.target.value)}
                className="w-full px-2.5 py-1.5 rounded-lg bg-studio-850 light:bg-slate-50 border border-white/10 text-slate-100 light:text-slate-900"
              >
                <option value="JetBrains Mono">JetBrains Mono</option>
                <option value="Plus Jakarta Sans">Plus Jakarta Sans</option>
                <option value="Inter">Inter Clean</option>
                <option value="Impact">Impact Bold</option>
              </select>
            </div>

            {/* Font Size */}
            <div className="space-y-1">
              <div className="flex justify-between text-slate-400 font-medium">
                <span>Font Size</span>
                <span className="font-mono text-amber-400">{fontSize}px</span>
              </div>
              <input
                type="range"
                min="16"
                max="36"
                value={fontSize}
                onChange={e => setFontSize(Number(e.target.value))}
                className="w-full accent-amber-500"
              />
            </div>

            {/* Caption Animation Style */}
            <div className="space-y-1">
              <label className="text-slate-400 font-medium block">Animation Effect</label>
              <select
                value={animation}
                onChange={e => setAnimation(e.target.value as any)}
                className="w-full px-2.5 py-1.5 rounded-lg bg-studio-850 light:bg-slate-50 border border-white/10 text-slate-100 light:text-slate-900"
              >
                <option value="karaoke">Karaoke Word Glow</option>
                <option value="pop">Bouncy Pop-in</option>
                <option value="typewriter">Typewriter Reveal</option>
                <option value="none">Classic Static</option>
              </select>
            </div>

            {/* Position */}
            <div className="space-y-1">
              <label className="text-slate-400 font-medium block">Screen Position</label>
              <select
                value={position}
                onChange={e => setPosition(e.target.value as any)}
                className="w-full px-2.5 py-1.5 rounded-lg bg-studio-850 light:bg-slate-50 border border-white/10 text-slate-100 light:text-slate-900"
              >
                <option value="bottom">Bottom Third (Standard)</option>
                <option value="middle">Center Screen (TikTok style)</option>
                <option value="top">Top Header</option>
              </select>
            </div>
          </div>

          {/* Color Palettes */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2 border-t border-white/5">
            <div>
              <label className="text-slate-400 font-medium block mb-1">Text Color</label>
              <div className="flex items-center gap-2">
                <input
                  type="color"
                  value={textColor}
                  onChange={e => setTextColor(e.target.value)}
                  className="w-8 h-8 rounded border-none cursor-pointer bg-transparent"
                />
                <span className="font-mono text-slate-300 text-[11px]">{textColor}</span>
              </div>
            </div>

            <div>
              <label className="text-slate-400 font-medium block mb-1">Highlight Word Color</label>
              <div className="flex items-center gap-2">
                <input
                  type="color"
                  value={highlightColor}
                  onChange={e => setHighlightColor(e.target.value)}
                  className="w-8 h-8 rounded border-none cursor-pointer bg-transparent"
                />
                <span className="font-mono text-slate-300 text-[11px]">{highlightColor}</span>
              </div>
            </div>

            <div className="flex items-center pt-4">
              <label className="flex items-center gap-2 cursor-pointer text-slate-300">
                <input
                  type="checkbox"
                  checked={outline}
                  onChange={e => setOutline(e.target.checked)}
                  className="rounded border-white/20 text-amber-500 focus:ring-amber-500"
                />
                <span>Black Text Stroke & Outline</span>
              </label>
            </div>
          </div>
        </div>

        {/* Action: Apply Subtitles to Project */}
        <button
          onClick={handleApplyToTimeline}
          disabled={cues.length === 0}
          className="w-full py-3 px-4 rounded-xl font-bold text-xs text-white bg-gradient-to-r from-amber-600 to-brand-amber hover:opacity-95 shadow-lg shadow-amber-600/20 flex items-center justify-center gap-2 disabled:opacity-50 transition-all active:scale-[0.99]"
        >
          <Plus className="w-4 h-4" />
          <span>Apply Subtitles to Timeline Editor</span>
        </button>
      </div>
    </div>
  );
};
