import React, { useState } from 'react';
import { useStudio } from '../../context/StudioContext';
import { Scene, TimelineTrack } from '../../types';
import { ApiService } from '../../services/api';
import {
  FileVideo,
  Sparkles,
  Layers,
  Mic2,
  Music,
  Clock,
  Play,
  RefreshCw,
  Plus,
  Trash2,
  CheckCircle2,
  Sliders,
  ArrowRight,
  BookOpen,
  Edit3
} from 'lucide-react';

const SCRIPT_PRESETS = [
  {
    title: 'Cyberpunk Odyssey',
    style: 'cyberpunk',
    duration: 18,
    text: `In the high altitudes above the rain-slicked towers, synthetic light fractures into endless purple rain.\n\nUnit 7 activates its optical array, searching the alleys for the lost encrypted beacon.\n\nThe pulse coordinates align. A new dawn begins beneath the synthetic sky.`
  },
  {
    title: 'Whimsical Forest Tale',
    style: 'pixar-3d',
    duration: 16,
    text: `Deep within the emerald canopy, the morning sun awakens a curious little wanderer named Pipsqueak.\n\nTucked beneath a silver fern, an acorn shone with the brilliant glimmer of trapped starlight.\n\nWith a joyful leap, Pipsqueak stepped forward into the grandest adventure of his lifetime.`
  },
  {
    title: 'SaaS Tech Explainer',
    style: 'realistic-cinematic',
    duration: 18,
    text: `Modern creative teams spend hundreds of hours manually shooting and stitching video footage.\n\nCinePulse changes everything: one unified neural engine converting scripts into studio-grade cinema in seconds.\n\nScale your vision. Create without limits.`
  }
];

export const ScriptToVideoView: React.FC = () => {
  const {
    styles,
    voices,
    activeProject,
    updateActiveProject,
    setCurrentView,
    showToast
  } = useStudio();

  // Inputs
  const [scriptText, setScriptText] = useState(SCRIPT_PRESETS[0].text);
  const [selectedStyle, setSelectedStyle] = useState('cyberpunk');
  const [selectedVoice, setSelectedVoice] = useState('voice-marcus-cinema');
  const [targetDuration, setTargetDuration] = useState(18);
  const [musicCategory, setMusicCategory] = useState('Cinematic');

  // Storyboard Generation State
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [storyboardScenes, setStoryboardScenes] = useState<Scene[]>(
    activeProject?.scenes && activeProject.scenes.length > 0 ? activeProject.scenes : []
  );

  // Individual Scene Regeneration State
  const [regeneratingSceneId, setRegeneratingSceneId] = useState<string | null>(null);

  // Compute stats
  const words = scriptText.trim().split(/\s+/).filter(w => w.length > 0);
  const estimatedReadTime = Math.max(5, Math.round((words.length / 140) * 60));

  const handleGenerateStoryboard = async () => {
    if (!scriptText.trim()) {
      showToast('Please enter or paste a script first.', 'error');
      return;
    }

    try {
      setIsAnalyzing(true);
      showToast('AI is parsing script into scenes and visual prompts...', 'info');

      const generatedScenes = await ApiService.scriptToScenes({
        script: scriptText,
        style: selectedStyle,
        targetDuration,
        voiceId: selectedVoice
      });

      setStoryboardScenes(generatedScenes);
      showToast(`Generated ${generatedScenes.length} storyboard scenes!`, 'success');
    } catch (e: any) {
      showToast(e.message || 'Failed to breakdown script', 'error');
    } finally {
      setIsAnalyzing(false);
    }
  };

  const handleRegenerateIndividualScene = async (sceneId: string) => {
    const scene = storyboardScenes.find(s => s.id === sceneId);
    if (!scene) return;

    try {
      setRegeneratingSceneId(sceneId);
      showToast(`Regenerating visuals for Scene ${scene.sceneNumber}...`, 'info');

      const job = await ApiService.generateVideo({
        projectId: activeProject?.id || '',
        prompt: scene.visualPrompt,
        style: scene.style,
        aspectRatio: '16:9',
        duration: scene.duration
      });

      // Poll until completed
      const checkInterval = setInterval(async () => {
        const statusJob = await ApiService.getJob(job.id);
        if (statusJob && statusJob.status === 'completed') {
          clearInterval(checkInterval);
          setRegeneratingSceneId(null);

          setStoryboardScenes(prev =>
            prev.map(s =>
              s.id === sceneId
                ? { ...s, mediaUrl: statusJob.resultUrl || s.mediaUrl, status: 'ready' }
                : s
            )
          );
          showToast(`Scene ${scene.sceneNumber} regenerated!`, 'success');
        } else if (statusJob && statusJob.status === 'failed') {
          clearInterval(checkInterval);
          setRegeneratingSceneId(null);
          showToast(statusJob.error || 'Scene regeneration failed', 'error');
        }
      }, 1500);
    } catch (e: any) {
      setRegeneratingSceneId(null);
      showToast(e.message || 'Scene regeneration failed', 'error');
    }
  };

  const handleUpdateSceneText = (sceneId: string, field: 'scriptText' | 'visualPrompt', value: string) => {
    setStoryboardScenes(prev =>
      prev.map(s => (s.id === sceneId ? { ...s, [field]: value } : s))
    );
  };

  const handleDeleteScene = (sceneId: string) => {
    setStoryboardScenes(prev => prev.filter(s => s.id !== sceneId));
    showToast('Scene removed from storyboard', 'info');
  };

  const handleAssembleToVideoEditor = () => {
    if (storyboardScenes.length === 0 || !activeProject) {
      showToast('Please generate storyboard scenes first.', 'error');
      return;
    }

    // Assemble complete multi-track timeline
    let currentStart = 0;
    const videoClips = storyboardScenes.map((sc, idx) => {
      const clip = {
        id: 'clip-sc-v-' + idx + '-' + Date.now(),
        title: `Scene ${sc.sceneNumber}: ${sc.title}`,
        start: currentStart,
        duration: sc.duration,
        sourceStart: 0,
        mediaUrl: sc.mediaUrl || 'https://images.unsplash.com/photo-1536440136628-849c177e76a1?auto=format&fit=crop&w=1200&q=80',
        mediaType: 'video' as const,
        volume: 1,
        speed: 1,
        opacity: 1,
        rotation: 0,
        scale: 1,
        transitionIn: idx > 0 ? { type: 'cross-dissolve', duration: 0.6 } : undefined
      };
      currentStart += sc.duration;
      return clip;
    });

    const totalDuration = currentStart;

    // Subtitle track clips
    let subStart = 0.5;
    const subtitleClips = storyboardScenes.map((sc, idx) => {
      const clip = {
        id: 'clip-sc-sub-' + idx + '-' + Date.now(),
        title: `Sub ${idx + 1}`,
        start: subStart,
        duration: Math.max(2, sc.duration - 0.8),
        sourceStart: 0,
        mediaUrl: '',
        mediaType: 'subtitle' as const,
        volume: 1,
        speed: 1,
        opacity: 1,
        rotation: 0,
        scale: 1,
        textOverlay: {
          text: sc.scriptText,
          fontFamily: activeProject.settings.subtitleStyle.fontFamily || 'Plus Jakarta Sans',
          fontSize: activeProject.settings.subtitleStyle.fontSize || 22,
          color: activeProject.settings.subtitleStyle.textColor || '#ffffff',
          align: 'center' as const
        }
      };
      subStart += sc.duration;
      return clip;
    });

    const newTracks: TimelineTrack[] = [
      {
        id: 'track-v1',
        name: 'Video Master Track',
        type: 'video',
        color: '#6366f1',
        muted: false,
        locked: false,
        clips: videoClips
      },
      {
        id: 'track-voice',
        name: 'Voiceover Narration',
        type: 'voice',
        color: '#10b981',
        muted: false,
        locked: false,
        clips: []
      },
      {
        id: 'track-audio',
        name: 'Background Music',
        type: 'audio',
        color: '#06b6d4',
        muted: false,
        locked: false,
        clips: [
          {
            id: 'clip-bgm-auto',
            title: `${musicCategory} Cinematic Score`,
            start: 0,
            duration: totalDuration,
            sourceStart: 0,
            mediaUrl: 'https://cdn.pixabay.com/download/audio/2022/03/15/audio_c8c8a73467.mp3?filename=cinematic-epic-111162.mp3',
            mediaType: 'audio' as const,
            volume: 0.4,
            speed: 1,
            opacity: 1,
            rotation: 0,
            scale: 1
          }
        ]
      },
      {
        id: 'track-subs',
        name: 'Synchronized Subtitles',
        type: 'subtitle',
        color: '#f59e0b',
        muted: false,
        locked: false,
        clips: subtitleClips
      }
    ];

    updateActiveProject(
      {
        scenes: storyboardScenes,
        tracks: newTracks,
        duration: totalDuration,
        settings: {
          ...activeProject.settings,
          defaultStyle: selectedStyle,
          defaultVoice: selectedVoice
        }
      },
      `Assembled Script Storyboard into ${storyboardScenes.length} scenes`
    );

    showToast('Storyboard compiled into Timeline Editor!', 'success');
    setCurrentView('editor');
  };

  return (
    <div className="flex-1 overflow-y-auto bg-studio-950 light:bg-slate-100 flex flex-col xl:flex-row">
      {/* Left Pane: Script Writer & AI Controls */}
      <div className="xl:w-2/5 p-6 border-b xl:border-b-0 xl:border-r border-white/10 space-y-6">
        <div>
          <div className="flex items-center justify-between mb-1">
            <h1 className="text-xl font-bold text-white light:text-slate-900 flex items-center gap-2">
              <FileVideo className="w-5 h-5 text-brand-violet" />
              <span>Script-to-Video Engine</span>
            </h1>
            <span className="text-[10px] px-2 py-0.5 rounded bg-brand-500/10 text-brand-400 font-semibold border border-brand-500/30">
              Auto Storyboarder
            </span>
          </div>
          <p className="text-xs text-slate-400 light:text-slate-600">
            Write or paste a script. The AI automatically parses scenes, drafts visual prompts, syncs voiceovers and composes the video.
          </p>
        </div>

        {/* Script Presets Selector */}
        <div className="space-y-2">
          <div className="text-xs font-semibold text-slate-300 light:text-slate-700 flex items-center gap-1.5">
            <BookOpen className="w-3.5 h-3.5 text-brand-cyan" />
            <span>Load Curated Script Preset:</span>
          </div>
          <div className="grid grid-cols-3 gap-2">
            {SCRIPT_PRESETS.map((preset, idx) => (
              <button
                key={idx}
                onClick={() => {
                  setScriptText(preset.text);
                  setSelectedStyle(preset.style);
                  setTargetDuration(preset.duration);
                  showToast(`Loaded "${preset.title}" script`, 'info');
                }}
                className="p-2 rounded-lg bg-studio-900 light:bg-white border border-white/10 light:border-slate-300 hover:border-brand-500/50 text-left text-xs transition-colors"
              >
                <div className="font-semibold text-white light:text-slate-900 truncate">
                  {preset.title}
                </div>
                <div className="text-[10px] text-slate-400 font-mono mt-0.5">{preset.duration}s</div>
              </button>
            ))}
          </div>
        </div>

        {/* Script Textarea */}
        <div className="p-4 rounded-xl bg-studio-900 light:bg-white border border-white/10 light:border-slate-300 space-y-3">
          <div className="flex justify-between items-center text-xs">
            <label className="font-bold text-slate-200 light:text-slate-800 flex items-center gap-1.5">
              <Edit3 className="w-3.5 h-3.5 text-brand-violet" />
              <span>Script Editor</span>
            </label>
            <div className="text-[11px] text-slate-400 font-mono">
              {words.length} words • ~{estimatedReadTime}s narration
            </div>
          </div>

          <textarea
            rows={8}
            value={scriptText}
            onChange={e => setScriptText(e.target.value)}
            placeholder="Type your script here... Divide paragraphs to suggest scene breaks."
            className="w-full p-3 rounded-lg bg-studio-850 light:bg-slate-50 border border-white/10 light:border-slate-300 text-xs text-slate-100 light:text-slate-900 placeholder:text-slate-500 focus:outline-none focus:border-brand-500 leading-relaxed font-sans"
          />
        </div>

        {/* Configuration: Style, Voice, Duration, Music */}
        <div className="p-4 rounded-xl bg-studio-900 light:bg-white border border-white/10 light:border-slate-300 space-y-3.5 text-xs">
          <div className="font-bold text-slate-200 light:text-slate-800 flex items-center gap-1.5">
            <Sliders className="w-3.5 h-3.5 text-brand-cyan" />
            <span>Generation Parameters</span>
          </div>

          <div className="grid grid-cols-2 gap-3">
            {/* Style Selector */}
            <div className="space-y-1">
              <label className="text-slate-300 light:text-slate-700 font-medium">Video Style</label>
              <select
                value={selectedStyle}
                onChange={e => setSelectedStyle(e.target.value)}
                className="w-full px-2.5 py-1.5 rounded-lg bg-studio-850 light:bg-slate-50 border border-white/10 light:border-slate-300 text-slate-100 light:text-slate-900 focus:outline-none focus:border-brand-500"
              >
                {styles.map(s => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </select>
            </div>

            {/* Narrator Voice */}
            <div className="space-y-1">
              <label className="text-slate-300 light:text-slate-700 font-medium">Narrator Voice</label>
              <select
                value={selectedVoice}
                onChange={e => setSelectedVoice(e.target.value)}
                className="w-full px-2.5 py-1.5 rounded-lg bg-studio-850 light:bg-slate-50 border border-white/10 light:border-slate-300 text-slate-100 light:text-slate-900 focus:outline-none focus:border-brand-500"
              >
                {voices.map(v => (
                  <option key={v.id} value={v.id}>
                    {v.name} ({v.style})
                  </option>
                ))}
              </select>
            </div>

            {/* Target Duration */}
            <div className="space-y-1">
              <label className="text-slate-300 light:text-slate-700 font-medium">Target Duration</label>
              <select
                value={targetDuration}
                onChange={e => setTargetDuration(Number(e.target.value))}
                className="w-full px-2.5 py-1.5 rounded-lg bg-studio-850 light:bg-slate-50 border border-white/10 light:border-slate-300 text-slate-100 light:text-slate-900 focus:outline-none focus:border-brand-500"
              >
                <option value={12}>12 seconds (Quick Social)</option>
                <option value={18}>18 seconds (Standard Story)</option>
                <option value={24}>24 seconds (Commercial)</option>
                <option value={32}>32 seconds (Explainer)</option>
              </select>
            </div>

            {/* Music Category */}
            <div className="space-y-1">
              <label className="text-slate-300 light:text-slate-700 font-medium">Soundtrack Style</label>
              <select
                value={musicCategory}
                onChange={e => setMusicCategory(e.target.value)}
                className="w-full px-2.5 py-1.5 rounded-lg bg-studio-850 light:bg-slate-50 border border-white/10 light:border-slate-300 text-slate-100 light:text-slate-900 focus:outline-none focus:border-brand-500"
              >
                <option value="Cinematic">Cinematic Orchestral</option>
                <option value="Electronic">Cyberpunk / Synthwave</option>
                <option value="Acoustic">Warm Acoustic Story</option>
                <option value="Corporate">Modern Tech Innovation</option>
              </select>
            </div>
          </div>
        </div>

        {/* Generate Storyboard Button */}
        <button
          onClick={handleGenerateStoryboard}
          disabled={isAnalyzing}
          className="w-full py-3 px-4 rounded-xl font-bold text-sm text-white bg-gradient-to-r from-brand-600 via-brand-violet to-brand-cyan hover:opacity-95 transition-all shadow-lg shadow-brand-500/20 flex items-center justify-center gap-2 disabled:opacity-50"
        >
          {isAnalyzing ? (
            <>
              <RefreshCw className="w-4 h-4 animate-spin" />
              <span>Analyzing Script & Generating Scenes...</span>
            </>
          ) : (
            <>
              <Sparkles className="w-4 h-4" />
              <span>Generate Editable Storyboard</span>
            </>
          )}
        </button>
      </div>

      {/* Right Pane: Editable Storyboard Workspace */}
      <div className="flex-1 p-6 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-white/10 pb-4">
          <div>
            <h2 className="text-lg font-bold text-white light:text-slate-900 flex items-center gap-2">
              <Layers className="w-4 h-4 text-brand-cyan" />
              <span>Interactive Storyboard Workspace</span>
              <span className="text-xs px-2 py-0.5 rounded-full bg-studio-800 light:bg-slate-200 text-slate-300 font-mono">
                {storyboardScenes.length} Scenes
              </span>
            </h2>
            <p className="text-xs text-slate-400 light:text-slate-600 mt-0.5">
              Review and edit visual descriptions. Regenerate individual scenes before finalizing the timeline.
            </p>
          </div>

          {/* Assemble to Editor Button */}
          {storyboardScenes.length > 0 && (
            <button
              onClick={handleAssembleToVideoEditor}
              className="flex items-center gap-2 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs transition-all shadow-lg shadow-emerald-600/25 active:scale-95"
            >
              <span>Assemble into Timeline Editor</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          )}
        </div>

        {/* Scene Cards List */}
        {storyboardScenes.length === 0 ? (
          <div className="p-16 text-center rounded-2xl border border-dashed border-white/10 light:border-slate-300 bg-studio-900/40 light:bg-white/40">
            <Layers className="w-12 h-12 text-slate-600 mx-auto mb-3" />
            <h3 className="text-sm font-semibold text-slate-300 light:text-slate-700 mb-1">
              Storyboard is empty
            </h3>
            <p className="text-xs text-slate-500 max-w-sm mx-auto">
              Write or paste a script on the left panel and click &ldquo;Generate Editable Storyboard&rdquo; to populate scenes.
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            {storyboardScenes.map((scene, idx) => {
              const isThisRegenerating = regeneratingSceneId === scene.id;

              return (
                <div
                  key={scene.id}
                  className="rounded-xl overflow-hidden bg-studio-900 light:bg-white border border-white/10 light:border-slate-200 shadow-md flex flex-col md:flex-row transition-all hover:border-brand-500/40"
                >
                  {/* Thumbnail / Scene Visual */}
                  <div className="md:w-56 aspect-video md:aspect-auto bg-studio-950 relative overflow-hidden shrink-0">
                    <img
                      src={scene.mediaUrl || 'https://images.unsplash.com/photo-1536440136628-849c177e76a1?auto=format&fit=crop&w=1200&q=80'}
                      alt={scene.title}
                      className="w-full h-full object-cover"
                    />
                    <div className="absolute top-2 left-2 px-2 py-0.5 rounded text-[10px] font-mono font-bold bg-black/80 text-white">
                      Scene {scene.sceneNumber} ({scene.duration}s)
                    </div>

                    {isThisRegenerating && (
                      <div className="absolute inset-0 bg-black/70 flex flex-col items-center justify-center p-3 text-center">
                        <RefreshCw className="w-5 h-5 text-brand-violet animate-spin mb-1" />
                        <span className="text-[10px] text-slate-200 font-semibold">Regenerating scene...</span>
                      </div>
                    )}
                  </div>

                  {/* Scene Details & Editable Prompts */}
                  <div className="p-4 flex-1 flex flex-col justify-between space-y-3">
                    <div className="space-y-2">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-bold text-slate-100 light:text-slate-900">
                          Scene {scene.sceneNumber} Script & Visual Prompt
                        </span>

                        {/* Top Badges */}
                        <div className="flex items-center gap-2">
                          <span className="px-2 py-0.5 rounded text-[10px] bg-studio-800 light:bg-slate-100 text-slate-400 font-mono">
                            {scene.cameraMovement}
                          </span>
                          <button
                            onClick={() => handleDeleteScene(scene.id)}
                            title="Delete Scene"
                            className="p-1 text-slate-500 hover:text-rose-400 transition-colors"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>

                      {/* Script Narration Text */}
                      <div>
                        <label className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider block mb-1">
                          Voiceover Narration
                        </label>
                        <input
                          type="text"
                          value={scene.scriptText}
                          onChange={e => handleUpdateSceneText(scene.id, 'scriptText', e.target.value)}
                          className="w-full px-2.5 py-1.5 rounded-lg bg-studio-850 light:bg-slate-50 border border-white/10 light:border-slate-300 text-xs text-slate-200 light:text-slate-800 focus:outline-none focus:border-brand-500"
                        />
                      </div>

                      {/* Visual Description Prompt */}
                      <div>
                        <label className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider block mb-1">
                          AI Visual Generation Prompt
                        </label>
                        <textarea
                          rows={2}
                          value={scene.visualPrompt}
                          onChange={e => handleUpdateSceneText(scene.id, 'visualPrompt', e.target.value)}
                          className="w-full p-2.5 rounded-lg bg-studio-850 light:bg-slate-50 border border-white/10 light:border-slate-300 text-xs text-slate-300 light:text-slate-700 focus:outline-none focus:border-brand-500 leading-relaxed font-sans"
                        />
                      </div>
                    </div>

                    {/* Bottom Action: Regenerate individual scene */}
                    <div className="flex items-center justify-between pt-2 border-t border-white/5 light:border-slate-100 text-xs">
                      <div className="text-[11px] text-slate-500">
                        Lighting: <span className="text-slate-300 light:text-slate-700">{scene.lighting}</span>
                      </div>

                      <button
                        onClick={() => handleRegenerateIndividualScene(scene.id)}
                        disabled={isThisRegenerating}
                        className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-brand-500/10 hover:bg-brand-500/20 text-brand-400 text-xs font-semibold border border-brand-500/30 transition-all disabled:opacity-50"
                      >
                        <RefreshCw className={`w-3.5 h-3.5 ${isThisRegenerating ? 'animate-spin' : ''}`} />
                        <span>Regenerate This Scene</span>
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};
