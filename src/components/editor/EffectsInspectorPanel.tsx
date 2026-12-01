import React from 'react';
import { useStudio } from '../../context/StudioContext';
import {
  Sliders,
  Sparkles,
  Volume2,
  Gauge,
  RotateCw,
  Eye,
  Trash2,
  Wand2,
  Layers,
  ArrowRightLeft
} from 'lucide-react';

const EFFECT_PRESETS = [
  { name: 'None', filter: '' },
  { name: 'Cinematic Teal & Orange', filter: 'contrast(1.15) saturate(1.25) hue-rotate(-10deg)' },
  { name: 'Cyberpunk Neon Glow', filter: 'contrast(1.3) saturate(1.5) drop-shadow(0 0 10px #06b6d4)' },
  { name: 'Vintage 1970s Film', filter: 'sepia(0.35) contrast(1.1) brightness(1.05)' },
  { name: 'Dramatic Noir B&W', filter: 'grayscale(1) contrast(1.4)' },
  { name: 'Dreamy Soft Glow', filter: 'brightness(1.1) contrast(0.95) blur(0.5px)' },
  { name: 'Heavy Film Grain LUT', filter: 'contrast(1.2) brightness(0.95)' }
];

const TRANSITIONS = [
  { id: 'none', label: 'None' },
  { id: 'fade', label: 'Fade In / Out' },
  { id: 'cross-dissolve', label: 'Cross Dissolve' },
  { id: 'zoom', label: 'Zoom Transition' },
  { id: 'slide', label: 'Slide Right' },
  { id: 'wipe', label: 'Cinematic Wipe' },
  { id: 'glitch', label: 'Glitch Flash' }
];

export const EffectsInspectorPanel: React.FC = () => {
  const { activeProject, selectedClipId, updateClip, deleteClip, showToast } = useStudio();

  // Find selected clip and its parent track
  let selectedClip = null;
  let selectedTrack = null;

  if (activeProject && selectedClipId) {
    for (const track of activeProject.tracks) {
      const clip = track.clips.find(c => c.id === selectedClipId);
      if (clip) {
        selectedClip = clip;
        selectedTrack = track;
        break;
      }
    }
  }

  if (!selectedClip || !selectedTrack) {
    return (
      <div className="w-80 border-l border-white/10 light:border-slate-200 bg-studio-900/95 light:bg-white p-5 flex flex-col items-center justify-center text-center text-slate-500 select-none">
        <Sliders className="w-8 h-8 opacity-40 mb-2" />
        <h4 className="text-xs font-semibold text-slate-300 light:text-slate-700">No Clip Selected</h4>
        <p className="text-[11px] text-slate-500 max-w-[200px] mt-1">
          Click any clip on the timeline tracks below to adjust timing, speed, volume, and visual effects.
        </p>
      </div>
    );
  }

  const handleUpdate = (updates: any) => {
    if (selectedTrack && selectedClip) {
      updateClip(selectedTrack.id, selectedClip.id, updates);
    }
  };

  const handleDelete = () => {
    if (selectedTrack && selectedClip) {
      deleteClip(selectedTrack.id, selectedClip.id);
    }
  };

  return (
    <div className="w-80 border-l border-white/10 light:border-slate-200 bg-studio-900/95 light:bg-white flex flex-col overflow-y-auto select-none">
      {/* Header */}
      <div className="p-4 border-b border-white/10 light:border-slate-200 flex items-center justify-between">
        <div>
          <span className="text-[10px] font-bold text-brand-400 uppercase tracking-wider font-mono">
            {selectedTrack.type} Clip
          </span>
          <h3 className="text-xs font-bold text-white light:text-slate-900 truncate max-w-[180px]">
            {selectedClip.title}
          </h3>
        </div>

        <button
          onClick={handleDelete}
          title="Delete Clip"
          className="p-1.5 rounded-lg text-slate-400 hover:text-rose-400 hover:bg-rose-500/10 transition-colors"
        >
          <Trash2 className="w-4 h-4" />
        </button>
      </div>

      <div className="p-4 space-y-5 text-xs">
        {/* Transform & Timing */}
        <div className="space-y-3">
          <div className="font-bold text-slate-200 light:text-slate-800 flex items-center gap-1.5">
            <Sliders className="w-3.5 h-3.5 text-brand-violet" />
            <span>Clip Geometry & Speed</span>
          </div>

          <div className="grid grid-cols-2 gap-2 text-[11px]">
            <div>
              <label className="text-slate-400 block mb-1">Start Time</label>
              <input
                type="number"
                step="0.1"
                min="0"
                value={Number(selectedClip.start.toFixed(2))}
                onChange={e => handleUpdate({ start: Number(e.target.value) })}
                className="w-full px-2.5 py-1.5 rounded bg-studio-850 light:bg-slate-100 border border-white/10 text-white light:text-slate-900 font-mono"
              />
            </div>
            <div>
              <label className="text-slate-400 block mb-1">Duration (s)</label>
              <input
                type="number"
                step="0.1"
                min="0.5"
                value={Number(selectedClip.duration.toFixed(2))}
                onChange={e => handleUpdate({ duration: Number(e.target.value) })}
                className="w-full px-2.5 py-1.5 rounded bg-studio-850 light:bg-slate-100 border border-white/10 text-white light:text-slate-900 font-mono"
              />
            </div>
          </div>

          {/* Speed Ramping */}
          <div>
            <div className="flex justify-between text-slate-400 mb-1">
              <span className="flex items-center gap-1">
                <Gauge className="w-3 h-3 text-brand-cyan" />
                <span>Playback Speed</span>
              </span>
              <span className="font-mono text-brand-400">{selectedClip.speed || 1}x</span>
            </div>
            <div className="grid grid-cols-4 gap-1">
              {[0.5, 1, 1.5, 2].map(spd => (
                <button
                  key={spd}
                  onClick={() => handleUpdate({ speed: spd })}
                  className={`py-1 rounded text-center font-mono text-[10px] font-semibold transition-colors ${
                    (selectedClip.speed || 1) === spd
                      ? 'bg-brand-600 text-white'
                      : 'bg-studio-850 light:bg-slate-100 text-slate-400 hover:text-white'
                  }`}
                >
                  {spd}x
                </button>
              ))}
            </div>
          </div>

          {/* Volume Control */}
          <div>
            <div className="flex justify-between text-slate-400 mb-1">
              <span className="flex items-center gap-1">
                <Volume2 className="w-3 h-3 text-emerald-400" />
                <span>Track Volume</span>
              </span>
              <span className="font-mono text-emerald-400">
                {Math.round((selectedClip.volume ?? 1) * 100)}%
              </span>
            </div>
            <input
              type="range"
              min="0"
              max="1"
              step="0.05"
              value={selectedClip.volume ?? 1}
              onChange={e => handleUpdate({ volume: Number(e.target.value) })}
              className="w-full accent-emerald-500 cursor-pointer"
            />
          </div>

          {/* Opacity */}
          <div>
            <div className="flex justify-between text-slate-400 mb-1">
              <span className="flex items-center gap-1">
                <Eye className="w-3 h-3 text-brand-violet" />
                <span>Opacity</span>
              </span>
              <span className="font-mono text-brand-violet">
                {Math.round((selectedClip.opacity ?? 1) * 100)}%
              </span>
            </div>
            <input
              type="range"
              min="0"
              max="1"
              step="0.05"
              value={selectedClip.opacity ?? 1}
              onChange={e => handleUpdate({ opacity: Number(e.target.value) })}
              className="w-full accent-brand-violet cursor-pointer"
            />
          </div>
        </div>

        {/* Section 11: Cinematic Video Effects Library */}
        <div className="space-y-3 pt-3 border-t border-white/10 light:border-slate-200">
          <div className="font-bold text-slate-200 light:text-slate-800 flex items-center gap-1.5">
            <Sparkles className="w-3.5 h-3.5 text-brand-cyan" />
            <span>Cinematic Effects & Color Grading</span>
          </div>

          <div className="space-y-1.5">
            {EFFECT_PRESETS.map((eff, idx) => (
              <button
                key={idx}
                onClick={() => {
                  handleUpdate({ filter: eff.filter });
                  showToast(`Applied ${eff.name}`, 'info');
                }}
                className={`w-full text-left px-2.5 py-1.5 rounded-lg text-[11px] font-medium transition-colors flex items-center justify-between ${
                  (selectedClip.filter || '') === eff.filter
                    ? 'bg-brand-500/20 text-brand-300 border border-brand-500/40'
                    : 'bg-studio-850 light:bg-slate-100 text-slate-300 light:text-slate-700 hover:bg-white/5'
                }`}
              >
                <span>{eff.name}</span>
                {(selectedClip.filter || '') === eff.filter && (
                  <span className="w-1.5 h-1.5 rounded-full bg-brand-cyan" />
                )}
              </button>
            ))}
          </div>
        </div>

        {/* Section 11: Transitions */}
        <div className="space-y-3 pt-3 border-t border-white/10 light:border-slate-200">
          <div className="font-bold text-slate-200 light:text-slate-800 flex items-center gap-1.5">
            <ArrowRightLeft className="w-3.5 h-3.5 text-brand-amber" />
            <span>Scene Transitions</span>
          </div>

          <div className="grid grid-cols-2 gap-2 text-[11px]">
            <div>
              <label className="text-slate-400 block mb-1">Transition In</label>
              <select
                value={selectedClip.transitionIn?.type || 'none'}
                onChange={e =>
                  handleUpdate({
                    transitionIn: e.target.value === 'none' ? undefined : { type: e.target.value, duration: 0.8 }
                  })
                }
                className="w-full px-2 py-1.5 rounded bg-studio-850 light:bg-slate-100 border border-white/10 text-white light:text-slate-900"
              >
                {TRANSITIONS.map(t => (
                  <option key={t.id} value={t.id}>
                    {t.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="text-slate-400 block mb-1">Transition Out</label>
              <select
                value={selectedClip.transitionOut?.type || 'none'}
                onChange={e =>
                  handleUpdate({
                    transitionOut: e.target.value === 'none' ? undefined : { type: e.target.value, duration: 0.8 }
                  })
                }
                className="w-full px-2 py-1.5 rounded bg-studio-850 light:bg-slate-100 border border-white/10 text-white light:text-slate-900"
              >
                {TRANSITIONS.map(t => (
                  <option key={t.id} value={t.id}>
                    {t.label}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>

        {/* Subtitle / Text Overlay Editor if Text Clip */}
        {selectedClip.textOverlay && (
          <div className="space-y-3 pt-3 border-t border-white/10 light:border-slate-200">
            <div className="font-bold text-slate-200 light:text-slate-800">Subtitle Text Content</div>
            <textarea
              rows={3}
              value={selectedClip.textOverlay.text}
              onChange={e =>
                handleUpdate({
                  textOverlay: { ...selectedClip.textOverlay, text: e.target.value }
                })
              }
              className="w-full p-2 rounded bg-studio-850 light:bg-slate-100 border border-white/10 text-xs text-white light:text-slate-900 focus:outline-none focus:border-brand-500"
            />
          </div>
        )}
      </div>
    </div>
  );
};
