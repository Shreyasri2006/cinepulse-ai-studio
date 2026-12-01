import React, { useState, useEffect, useRef } from 'react';
import { useStudio } from '../../context/StudioContext';
import { ProviderStatusInfo } from '../../types';
import { ApiService } from '../../services/api';
import {
  Wand2,
  Sparkles,
  Camera,
  Layers,
  Image as ImageIcon,
  User,
  Eye,
  Film,
  CheckCircle2,
  AlertCircle,
  RefreshCw,
  Plus,
  HelpCircle,
  Settings,
  XCircle
} from 'lucide-react';

export const VideoGeneratorView: React.FC = () => {
  const { styles, activeProject, updateActiveProject, setCurrentView, loadMediaAssets, showToast } = useStudio();

  // Mode Selection
  const [genMode, setGenMode] = useState<
    'text-to-video' | 'image-to-video' | 'multi-image' | 'text-to-animation' | 'story-to-video' | 'enhancement'
  >('text-to-video');

  // Generation Parameters
  const [prompt, setPrompt] = useState(
    'A majestic cybernetic falcon soaring through misty holographic neon canyons, anamorphic 35mm flare, 8k cinematic lighting.'
  );
  const [negativePrompt, setNegativePrompt] = useState(
    'blurry, low quality, warped anatomy, plastic skin, jittery frame, text watermark'
  );
  const [selectedStyle, setSelectedStyle] = useState<string>('realistic-cinematic');
  const [aspectRatio, setAspectRatio] = useState<'16:9' | '9:16' | '1:1' | '4:5' | '21:9'>('16:9');
  const [duration, setDuration] = useState<number>(6);
  const [resolution, setResolution] = useState<'720p' | '1080p' | '2K' | '4K'>('1080p');
  const [fps, setFps] = useState<number>(30);
  const [motionIntensity, setMotionIntensity] = useState<number>(7);

  // Camera & Lighting
  const [cameraMovement, setCameraMovement] = useState('Cinematic slow dolly-in');
  const [cameraAngle, setCameraAngle] = useState('Eye-level cinematic portrait');
  const [lighting, setLighting] = useState('Volumetric neon glow with soft shadows');

  // Character Consistency Controls (Section 6)
  const [characterName, setCharacterName] = useState('Hero Protagonist');
  const [characterReferenceUrl, setCharacterReferenceUrl] = useState('');
  const [facialExpression, setFacialExpression] = useState('Determined & Focused');
  const [movementAction, setMovementAction] = useState('Walking forward intentionally');
  const [lipSyncEnabled, setLipSyncEnabled] = useState(true);
  const [sceneContinuityLock, setSceneContinuityLock] = useState(true);

  // Source Image for Image-to-Video
  const [sourceImageUrl, setSourceImageUrl] = useState('');

  // Provider & Generation State
  const [selectedProvider, setSelectedProvider] = useState<'auto' | 'runway' | 'luma' | 'replicate' | 'openai'>('auto');
  const [providerList, setProviderList] = useState<ProviderStatusInfo[]>([]);
  const [isGenerating, setIsGenerating] = useState(false);
  const [activeJobId, setActiveJobId] = useState<string | null>(null);
  const [generationProgress, setGenerationProgress] = useState(0);
  const [generationStage, setGenerationStage] = useState('');
  const [generationError, setGenerationError] = useState<{ message: string; needsSetup?: boolean } | null>(null);
  const [generatedVideoUrl, setGeneratedVideoUrl] = useState<string | null>(null);
  const pollTimerRef = useRef<number | null>(null);

  useEffect(() => {
    ApiService.getProvidersStatus().then(list => setProviderList(list));
    return () => {
      if (pollTimerRef.current) clearInterval(pollTimerRef.current);
    };
  }, []);

  const videoProviders = providerList.filter(p => p.capabilities.includes('video'));
  const hasAnyVideoProvider = videoProviders.some(p => p.configured);

  const currentStyleObj = styles.find(s => s.id === selectedStyle) || styles[0];

  const handleStartGeneration = async () => {
    if (!prompt.trim()) {
      showToast('Please describe the video you wish to generate.', 'error');
      return;
    }

    if (pollTimerRef.current) clearInterval(pollTimerRef.current);
    setGenerationError(null);
    setGeneratedVideoUrl(null);

    try {
      setIsGenerating(true);
      setGenerationProgress(5);
      setGenerationStage('Submitting generation task...');

      const job = await ApiService.generateVideo({
        projectId: activeProject?.id || '',
        prompt: prompt.trim(),
        negativePrompt: negativePrompt.trim(),
        style: selectedStyle,
        aspectRatio,
        duration,
        resolution,
        cameraMovement,
        cameraAngle,
        lighting,
        characterReferenceUrl,
        motionIntensity,
        sourceImageUrl: genMode === 'image-to-video' ? sourceImageUrl : undefined,
        provider: selectedProvider
      });

      setActiveJobId(job.id);
      showToast(`Started generation via ${job.metadata?.provider || 'AI provider'}`, 'info');

      pollTimerRef.current = window.setInterval(async () => {
        const statusJob = await ApiService.getJob(job.id);
        if (statusJob) {
          setGenerationProgress(statusJob.progress);
          setGenerationStage(statusJob.metadata?.stage || 'Rendering video...');
          if (statusJob.status === 'completed') {
            if (pollTimerRef.current) clearInterval(pollTimerRef.current);
            setIsGenerating(false);
            setActiveJobId(null);
            setGeneratedVideoUrl(statusJob.resultUrl || null);
            await loadMediaAssets();
            showToast('AI Video generated successfully!', 'success');
          } else if (statusJob.status === 'failed') {
            if (pollTimerRef.current) clearInterval(pollTimerRef.current);
            setIsGenerating(false);
            setActiveJobId(null);
            setGenerationError({ message: statusJob.error || 'Video generation failed' });
            showToast(`Generation failed: ${statusJob.error}`, 'error');
          }
        }
      }, 1500);
    } catch (e: any) {
      setIsGenerating(false);
      setActiveJobId(null);
      setGenerationError({
        message: e.message || 'Generation error',
        needsSetup: e.code === 'PROVIDER_NOT_CONFIGURED'
      });
      showToast(e.message || 'Generation error', 'error');
    }
  };

  const handleCancelGeneration = async () => {
    if (!activeJobId) return;
    await ApiService.cancelJob(activeJobId);
    if (pollTimerRef.current) clearInterval(pollTimerRef.current);
    setIsGenerating(false);
    setActiveJobId(null);
    setGenerationError({ message: 'Generation cancelled.' });
    showToast('Generation cancelled', 'info');
  };

  const handleAddToTimeline = () => {
    if (!generatedVideoUrl || !activeProject) return;

    // Add clip to video master track
    const targetTrack = activeProject.tracks.find(t => t.type === 'video') || activeProject.tracks[0];
    if (targetTrack) {
      const newClip = {
        title: prompt.slice(0, 24) + '...',
        start: 0,
        duration,
        mediaUrl: generatedVideoUrl,
        mediaType: 'video' as const,
        volume: 1,
        speed: 1,
        opacity: 1,
        rotation: 0,
        scale: 1
      };

      const updatedTracks = activeProject.tracks.map(t => {
        if (t.id === targetTrack.id) {
          return { ...t, clips: [...t.clips, { ...newClip, id: 'clip-' + Date.now(), sourceStart: 0 }] };
        }
        return t;
      });

      updateActiveProject({ tracks: updatedTracks }, `Added generated clip to ${targetTrack.name}`);
      showToast('Clip added to project timeline!', 'success');
      setCurrentView('editor');
    }
  };

  return (
    <div className="flex-1 overflow-y-auto bg-studio-950 light:bg-slate-100 flex flex-col xl:flex-row">
      {/* Left / Main Workspace: Prompt & Settings */}
      <div className="flex-1 p-6 space-y-6 max-w-4xl">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-white/10 pb-4">
          <div>
            <h1 className="text-xl font-bold text-white light:text-slate-900 flex items-center gap-2">
              <Wand2 className="w-5 h-5 text-brand-violet" />
              <span>AI Video Generation Studio</span>
            </h1>
            <p className="text-xs text-slate-400 light:text-slate-600 mt-1">
              Produce high-fidelity cinematic scenes, character animations and visual effects from natural language.
            </p>
          </div>

          {/* Mode Switcher Tabs */}
          <div className="flex items-center bg-studio-900 light:bg-white p-1 rounded-lg border border-white/10 light:border-slate-300 overflow-x-auto text-xs">
            <button
              onClick={() => setGenMode('text-to-video')}
              className={`px-3 py-1.5 rounded-md font-medium whitespace-nowrap transition-colors ${
                genMode === 'text-to-video' ? 'bg-brand-600 text-white shadow-sm' : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              Text to Video
            </button>
            <button
              onClick={() => setGenMode('image-to-video')}
              className={`px-3 py-1.5 rounded-md font-medium whitespace-nowrap transition-colors ${
                genMode === 'image-to-video' ? 'bg-brand-600 text-white shadow-sm' : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              Image to Video
            </button>
            <button
              onClick={() => setGenMode('text-to-animation')}
              className={`px-3 py-1.5 rounded-md font-medium whitespace-nowrap transition-colors ${
                genMode === 'text-to-animation' ? 'bg-brand-600 text-white shadow-sm' : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              Cartoon Animation
            </button>
            <button
              onClick={() => setGenMode('story-to-video')}
              className={`px-3 py-1.5 rounded-md font-medium whitespace-nowrap transition-colors ${
                genMode === 'story-to-video' ? 'bg-brand-600 text-white shadow-sm' : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              Story Arc
            </button>
          </div>
        </div>

        {/* Source Image Input if Image-to-Video */}
        {genMode === 'image-to-video' && (
          <div className="p-4 rounded-xl bg-studio-900 light:bg-white border border-white/10 light:border-slate-300 space-y-3">
            <div className="flex items-center justify-between text-xs font-semibold text-slate-200 light:text-slate-800">
              <span className="flex items-center gap-1.5">
                <ImageIcon className="w-4 h-4 text-brand-cyan" />
                <span>Reference Source Image (Image-to-Video Engine)</span>
              </span>
            </div>
            <div className="flex gap-3 items-center">
              <input
                type="text"
                placeholder="Paste image URL (e.g. https://... or upload below)"
                value={sourceImageUrl}
                onChange={e => setSourceImageUrl(e.target.value)}
                className="flex-1 px-3 py-2 rounded-lg bg-studio-850 light:bg-slate-50 border border-white/10 light:border-slate-300 text-xs text-white light:text-slate-900 focus:outline-none focus:border-brand-500"
              />
              <button
                onClick={() =>
                  setSourceImageUrl(
                    'https://images.unsplash.com/photo-1578632767115-351597cf2477?auto=format&fit=crop&w=1200&q=80'
                  )
                }
                className="px-3 py-2 rounded-lg bg-studio-800 light:bg-slate-200 text-xs font-semibold text-slate-300 light:text-slate-700 hover:text-white"
              >
                Use Sample
              </button>
            </div>
          </div>
        )}

        {/* Prompt Input Box with AI Polish Button */}
        <div className="p-4 rounded-xl bg-studio-900 light:bg-white border border-white/10 light:border-slate-300 space-y-3">
          <div className="flex items-center justify-between">
            <label className="text-xs font-bold text-slate-200 light:text-slate-800 flex items-center gap-1.5">
              <span>Video Scene Prompt</span>
              <span className="text-[10px] text-brand-400 font-mono">(Natural Language)</span>
            </label>
            <button
              onClick={() => {
                setPrompt(prev =>
                  `${prev}, captured with Arri Alexa 35mm anamorphic prime lens, volumetric golden light, DaVinci Resolve color grade, 8k ultra-detailed photorealism.`
                );
                showToast('Enhanced prompt with cinematic camera parameters', 'success');
              }}
              className="flex items-center gap-1 px-2.5 py-1 rounded bg-brand-500/10 text-brand-400 hover:bg-brand-500/20 text-xs font-semibold border border-brand-500/30 transition-all"
            >
              <Sparkles className="w-3 h-3 text-brand-violet" />
              <span>AI Prompt Polish</span>
            </button>
          </div>

          <textarea
            rows={4}
            value={prompt}
            onChange={e => setPrompt(e.target.value)}
            placeholder="Describe your scene in vivid detail (e.g. camera framing, character action, environment, lighting)..."
            className="w-full p-3 rounded-lg bg-studio-850 light:bg-slate-50 border border-white/10 light:border-slate-300 text-xs text-slate-100 light:text-slate-900 placeholder:text-slate-500 focus:outline-none focus:border-brand-500 leading-relaxed font-sans"
          />

          {/* Negative Prompt Collapsible */}
          <div className="pt-2">
            <div className="text-[11px] font-semibold text-slate-400 light:text-slate-600 mb-1 flex items-center gap-1">
              <span>Negative Prompt (Exclude Elements):</span>
            </div>
            <input
              type="text"
              value={negativePrompt}
              onChange={e => setNegativePrompt(e.target.value)}
              placeholder="e.g. blurry, distorted fingers, watermark, cartoon..."
              className="w-full px-3 py-1.5 rounded-lg bg-studio-850 light:bg-slate-50 border border-white/10 light:border-slate-300 text-[11px] text-slate-300 light:text-slate-700 focus:outline-none focus:border-brand-500 font-mono"
            />
          </div>
        </div>

        {/* Section 5: Video Style Library Selection (All 20 Styles) */}
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-bold text-white light:text-slate-900 flex items-center gap-1.5">
              <Layers className="w-4 h-4 text-brand-cyan" />
              <span>Video Style Library</span>
              <span className="text-[10px] text-slate-400">({styles.length} Styles Available)</span>
            </h3>
            {currentStyleObj && (
              <span className="text-xs text-brand-400 font-semibold font-mono">
                Active: {currentStyleObj.name}
              </span>
            )}
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-5 gap-2.5 max-h-56 overflow-y-auto p-1">
            {styles.map(styleItem => {
              const isSelected = selectedStyle === styleItem.id;
              return (
                <div
                  key={styleItem.id}
                  onClick={() => setSelectedStyle(styleItem.id)}
                  style={{ background: styleItem.previewBg }}
                  className={`relative p-2.5 rounded-xl cursor-pointer border transition-all text-left flex flex-col justify-between h-24 overflow-hidden group ${
                    isSelected
                      ? 'border-brand-400 ring-2 ring-brand-500/50 shadow-lg scale-[1.02]'
                      : 'border-white/10 hover:border-white/30 opacity-90 hover:opacity-100'
                  }`}
                >
                  <div className="flex justify-between items-start z-10">
                    <span className="px-1.5 py-0.5 rounded text-[9px] font-bold bg-black/60 text-white backdrop-blur-sm">
                      {styleItem.badge}
                    </span>
                    {isSelected && (
                      <CheckCircle2 className="w-3.5 h-3.5 text-white bg-brand-500 rounded-full" />
                    )}
                  </div>
                  <div className="z-10">
                    <div className="text-[11px] font-bold text-white drop-shadow-md truncate">
                      {styleItem.name}
                    </div>
                    <div className="text-[9px] text-slate-200/80 drop-shadow-sm truncate">
                      {styleItem.category}
                    </div>
                  </div>
                  <div className="absolute inset-0 bg-black/20 group-hover:bg-transparent transition-colors" />
                </div>
              );
            })}
          </div>
        </div>

        {/* Section 6: Advanced Character & Motion Consistency Control */}
        <div className="p-4 rounded-xl bg-studio-900 light:bg-white border border-white/10 light:border-slate-300 space-y-4">
          <div className="flex items-center justify-between border-b border-white/5 pb-2">
            <h3 className="text-xs font-bold text-white light:text-slate-900 flex items-center gap-1.5">
              <User className="w-4 h-4 text-emerald-400" />
              <span>Advanced Character & Motion Generation</span>
            </h3>
            <span className="text-[10px] px-2 py-0.5 rounded bg-emerald-500/15 text-emerald-400 font-semibold border border-emerald-500/30">
              Consistency Rig Active
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
            {/* Character Identity */}
            <div className="space-y-1.5">
              <label className="text-slate-300 light:text-slate-700 font-medium">Character Reference ID / Name</label>
              <input
                type="text"
                value={characterName}
                onChange={e => setCharacterName(e.target.value)}
                placeholder="e.g. Hero Protagonist (Unit 7)"
                className="w-full px-3 py-1.5 rounded-lg bg-studio-850 light:bg-slate-50 border border-white/10 light:border-slate-300 text-slate-100 light:text-slate-900 focus:outline-none focus:border-brand-500"
              />
            </div>

            {/* Facial Expression */}
            <div className="space-y-1.5">
              <label className="text-slate-300 light:text-slate-700 font-medium">Facial Expression Control</label>
              <select
                value={facialExpression}
                onChange={e => setFacialExpression(e.target.value)}
                className="w-full px-3 py-1.5 rounded-lg bg-studio-850 light:bg-slate-50 border border-white/10 light:border-slate-300 text-slate-100 light:text-slate-900 focus:outline-none focus:border-brand-500"
              >
                <option value="Determined & Focused">Determined & Focused</option>
                <option value="Joyous & Expressive">Joyous & Expressive</option>
                <option value="Suspenseful & Cautious">Suspenseful & Cautious</option>
                <option value="Calm & Contemplative">Calm & Contemplative</option>
                <option value="Heroic Fierce">Heroic Fierce</option>
              </select>
            </div>

            {/* Body Movement */}
            <div className="space-y-1.5">
              <label className="text-slate-300 light:text-slate-700 font-medium">Body Movement & Action</label>
              <select
                value={movementAction}
                onChange={e => setMovementAction(e.target.value)}
                className="w-full px-3 py-1.5 rounded-lg bg-studio-850 light:bg-slate-50 border border-white/10 light:border-slate-300 text-slate-100 light:text-slate-900 focus:outline-none focus:border-brand-500"
              >
                <option value="Walking forward intentionally">Walking forward intentionally</option>
                <option value="Running / Sprinting dynamically">Running / Sprinting dynamically</option>
                <option value="Talking with hand gestures">Talking with hand gestures</option>
                <option value="Graceful dancing motion">Graceful dancing motion</option>
                <option value="Slow dramatic turn around">Slow dramatic turn around</option>
              </select>
            </div>

            {/* Reference Image URL */}
            <div className="space-y-1.5">
              <label className="text-slate-300 light:text-slate-700 font-medium">Character Reference Image URL</label>
              <input
                type="text"
                value={characterReferenceUrl}
                onChange={e => setCharacterReferenceUrl(e.target.value)}
                placeholder="https://... (Optional for seed locking)"
                className="w-full px-3 py-1.5 rounded-lg bg-studio-850 light:bg-slate-50 border border-white/10 light:border-slate-300 text-slate-100 light:text-slate-900 focus:outline-none focus:border-brand-500"
              />
            </div>
          </div>

          <div className="flex items-center gap-6 pt-1 text-xs">
            <label className="flex items-center gap-2 cursor-pointer text-slate-300 light:text-slate-700">
              <input
                type="checkbox"
                checked={lipSyncEnabled}
                onChange={e => setLipSyncEnabled(e.target.checked)}
                className="rounded border-white/20 text-brand-600 focus:ring-brand-500"
              />
              <span>AI Lip Synchronization Sync</span>
            </label>

            <label className="flex items-center gap-2 cursor-pointer text-slate-300 light:text-slate-700">
              <input
                type="checkbox"
                checked={sceneContinuityLock}
                onChange={e => setSceneContinuityLock(e.target.checked)}
                className="rounded border-white/20 text-brand-600 focus:ring-brand-500"
              />
              <span>Scene Continuity & Proportion Preservation</span>
            </label>
          </div>
        </div>

        {/* Cinematography Controls: Camera, Lighting, Resolution, Aspect Ratio */}
        <div className="p-4 rounded-xl bg-studio-900 light:bg-white border border-white/10 light:border-slate-300 space-y-4">
          <h3 className="text-xs font-bold text-white light:text-slate-900 flex items-center gap-1.5">
            <Camera className="w-4 h-4 text-brand-violet" />
            <span>Cinematic Camera & Environmental Lighting</span>
          </h3>

          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3 text-xs">
            {/* Camera Movement */}
            <div className="space-y-1">
              <label className="text-slate-300 light:text-slate-700 font-medium">Camera Movement</label>
              <select
                value={cameraMovement}
                onChange={e => setCameraMovement(e.target.value)}
                className="w-full px-3 py-1.5 rounded-lg bg-studio-850 light:bg-slate-50 border border-white/10 light:border-slate-300 text-slate-100 light:text-slate-900"
              >
                <option value="Cinematic slow dolly-in">Cinematic slow dolly-in</option>
                <option value="Fast dynamic tracking shot">Fast dynamic tracking shot</option>
                <option value="360 orbital camera rotation">360 orbital camera rotation</option>
                <option value="High drone flyover glide">High drone flyover glide</option>
                <option value="Static cinematic locked tripod">Static cinematic locked tripod</option>
                <option value="Pedestal crane shot up">Pedestal crane shot up</option>
              </select>
            </div>

            {/* Camera Angle */}
            <div className="space-y-1">
              <label className="text-slate-300 light:text-slate-700 font-medium">Camera Angle</label>
              <select
                value={cameraAngle}
                onChange={e => setCameraAngle(e.target.value)}
                className="w-full px-3 py-1.5 rounded-lg bg-studio-850 light:bg-slate-50 border border-white/10 light:border-slate-300 text-slate-100 light:text-slate-900"
              >
                <option value="Eye-level cinematic portrait">Eye-level cinematic portrait</option>
                <option value="Low angle heroic perspective">Low angle heroic perspective</option>
                <option value="Wide atmospheric establishing shot">Wide atmospheric establishing shot</option>
                <option value="Extreme close-up macro details">Extreme close-up macro details</option>
                <option value="Dutch tilt dynamic angle">Dutch tilt dynamic angle</option>
              </select>
            </div>

            {/* Lighting Preset */}
            <div className="space-y-1">
              <label className="text-slate-300 light:text-slate-700 font-medium">Lighting Atmosphere</label>
              <select
                value={lighting}
                onChange={e => setLighting(e.target.value)}
                className="w-full px-3 py-1.5 rounded-lg bg-studio-850 light:bg-slate-50 border border-white/10 light:border-slate-300 text-slate-100 light:text-slate-900"
              >
                <option value="Volumetric neon glow with soft shadows">Volumetric neon glow</option>
                <option value="Golden hour dramatic rim sunlight">Golden hour dramatic sunlight</option>
                <option value="Soft diffused studio beauty lighting">Soft diffused studio lighting</option>
                <option value="High contrast noir chiaroscuro">Noir chiaroscuro shadows</option>
                <option value="Moody cinematic twilight mist">Moody twilight mist</option>
              </select>
            </div>

            {/* Aspect Ratio */}
            <div className="space-y-1">
              <label className="text-slate-300 light:text-slate-700 font-medium">Aspect Ratio</label>
              <div className="grid grid-cols-4 gap-1">
                {(['16:9', '9:16', '1:1', '21:9'] as const).map(ratio => (
                  <button
                    key={ratio}
                    onClick={() => setAspectRatio(ratio)}
                    className={`py-1 rounded text-center font-mono text-[11px] font-semibold transition-colors ${
                      aspectRatio === ratio
                        ? 'bg-brand-600 text-white'
                        : 'bg-studio-850 light:bg-slate-100 text-slate-400 hover:text-white'
                    }`}
                  >
                    {ratio}
                  </button>
                ))}
              </div>
            </div>

            {/* Duration */}
            <div className="space-y-1">
              <label className="text-slate-300 light:text-slate-700 font-medium">Duration</label>
              <div className="grid grid-cols-4 gap-1">
                {[4, 6, 10, 16].map(dur => (
                  <button
                    key={dur}
                    onClick={() => setDuration(dur)}
                    className={`py-1 rounded text-center font-mono text-[11px] font-semibold transition-colors ${
                      duration === dur
                        ? 'bg-brand-600 text-white'
                        : 'bg-studio-850 light:bg-slate-100 text-slate-400 hover:text-white'
                    }`}
                  >
                    {dur}s
                  </button>
                ))}
              </div>
            </div>

            {/* Motion Intensity Slider */}
            <div className="space-y-1">
              <div className="flex justify-between text-slate-300 light:text-slate-700 font-medium">
                <span>Motion Intensity</span>
                <span className="font-mono text-brand-400">{motionIntensity} / 10</span>
              </div>
              <input
                type="range"
                min={1}
                max={10}
                value={motionIntensity}
                onChange={e => setMotionIntensity(Number(e.target.value))}
                className="w-full accent-brand-500"
              />
            </div>
          </div>
        </div>

        {/* Action Button & Provider Selector */}
        <div className="p-4 rounded-xl bg-studio-900 light:bg-white border border-white/10 light:border-slate-300 space-y-3">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
            <div className="flex items-center gap-2">
              <span className="font-bold text-slate-200 light:text-slate-800">AI Video Provider:</span>
              <select
                value={selectedProvider}
                onChange={e => setSelectedProvider(e.target.value as any)}
                className="px-2.5 py-1 rounded-lg bg-studio-850 light:bg-slate-50 border border-white/10 light:border-slate-300 text-slate-100 light:text-slate-900"
              >
                <option value="auto">Auto (First Configured Provider)</option>
                <option value="runway">Runway Gen-3 / Gen-4</option>
                <option value="luma">Luma Dream Machine</option>
                <option value="replicate">Replicate (Minimax / Kling)</option>
                <option value="openai">OpenAI Sora</option>
              </select>
            </div>

            {hasAnyVideoProvider ? (
              <span className="text-[11px] text-emerald-400 font-semibold flex items-center gap-1">
                <CheckCircle2 className="w-3.5 h-3.5" />
                <span>
                  Ready ({videoProviders.filter(p => p.configured).map(p => p.id).join(', ')})
                </span>
              </span>
            ) : (
              <button
                onClick={() => setCurrentView('settings')}
                className="text-[11px] text-amber-400 hover:text-amber-300 font-semibold flex items-center gap-1"
              >
                <Settings className="w-3.5 h-3.5" />
                <span>Configure Provider API Key in Settings</span>
              </button>
            )}
          </div>

          {!hasAnyVideoProvider && (
            <div className="p-3 rounded-lg bg-amber-500/10 border border-amber-500/25 text-amber-300 light:text-amber-800 text-xs flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div className="flex items-start gap-2">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-amber-400" />
                <span>
                  <strong>Provider Setup Required:</strong> No video generation API key (Runway, Luma, Replicate, or OpenAI) is configured yet.
                </span>
              </div>
              <button
                onClick={() => setCurrentView('settings')}
                className="px-3 py-1.5 rounded-lg bg-amber-500 text-black font-bold text-[11px] shrink-0 hover:bg-amber-400 transition-colors"
              >
                Open Settings
              </button>
            </div>
          )}

          {generationError && (
            <div className="p-3 rounded-lg bg-rose-500/10 border border-rose-500/30 text-rose-400 text-xs flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div className="flex items-start gap-2">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{generationError.message}</span>
              </div>
              {generationError.needsSetup && (
                <button
                  onClick={() => setCurrentView('settings')}
                  className="px-3 py-1 rounded-lg bg-rose-500 text-white font-bold text-[11px] shrink-0"
                >
                  Configure Key
                </button>
              )}
            </div>
          )}

          <div className="flex gap-2">
            <button
              onClick={handleStartGeneration}
              disabled={isGenerating}
              className="flex-1 py-3.5 px-6 rounded-xl font-bold text-sm text-white bg-gradient-to-r from-brand-600 via-brand-violet to-brand-cyan hover:opacity-95 transition-all shadow-xl shadow-brand-500/25 flex items-center justify-center gap-2 disabled:opacity-50 active:scale-[0.99]"
            >
              {isGenerating ? (
                <>
                  <RefreshCw className="w-4 h-4 animate-spin" />
                  <span>{generationStage || `Generating (${generationProgress}%)...`}</span>
                </>
              ) : (
                <>
                  <Sparkles className="w-4 h-4" />
                  <span>Generate AI Video ({resolution} • {duration}s)</span>
                </>
              )}
            </button>

            {isGenerating && (
              <button
                onClick={handleCancelGeneration}
                className="px-4 py-3 rounded-xl bg-rose-500/15 hover:bg-rose-500/25 text-rose-400 font-bold text-xs border border-rose-500/30 flex items-center gap-1.5"
              >
                <XCircle className="w-4 h-4" />
                <span>Cancel</span>
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Right / Preview Monitor & Result Panel */}
      <div className="xl:w-96 border-t xl:border-t-0 xl:border-l border-white/10 p-6 bg-studio-900/60 light:bg-white flex flex-col justify-between space-y-6">
        <div>
          <h2 className="text-sm font-bold text-white light:text-slate-900 flex items-center gap-2 mb-4">
            <Eye className="w-4 h-4 text-brand-cyan" />
            <span>Generation Preview Monitor</span>
          </h2>

          {/* Video / Canvas Preview Display */}
          <div className="relative aspect-video rounded-xl overflow-hidden bg-studio-950 border border-white/10 flex items-center justify-center shadow-2xl">
            {isGenerating ? (
              <div className="text-center p-6 space-y-3">
                <div className="relative w-16 h-16 mx-auto">
                  <div className="absolute inset-0 rounded-full border-2 border-brand-500/20 border-t-brand-500 animate-spin" />
                  <Sparkles className="w-6 h-6 text-brand-violet absolute inset-0 m-auto animate-pulse" />
                </div>
                <div>
                  <div className="text-xs font-bold text-white mb-1">Synthesizing Scene...</div>
                  <div className="text-[11px] text-slate-400 font-mono">{generationProgress}% Completed</div>
                </div>
                <div className="w-44 h-1.5 bg-studio-800 rounded-full overflow-hidden mx-auto">
                  <div
                    className="h-full bg-gradient-to-r from-brand-violet to-brand-cyan transition-all duration-300"
                    style={{ width: `${generationProgress}%` }}
                  />
                </div>
              </div>
            ) : generatedVideoUrl ? (
              <div className="relative w-full h-full">
                <video
                  src={generatedVideoUrl}
                  controls
                  autoPlay
                  loop
                  className="w-full h-full object-contain bg-black"
                />
                <div className="absolute top-2 left-2 px-2 py-0.5 rounded bg-black/80 text-[10px] font-mono text-emerald-400">
                  Ready ({duration}s)
                </div>
              </div>
            ) : (
              <div className="text-center p-6 text-slate-500">
                <Film className="w-10 h-10 mx-auto mb-2 opacity-40" />
                <p className="text-xs">Generated video preview will appear here.</p>
              </div>
            )}
          </div>

          {/* Video Metadata Panel if generated */}
          {generatedVideoUrl && (
            <div className="mt-4 p-3.5 rounded-xl bg-studio-850 light:bg-slate-50 border border-white/5 light:border-slate-200 text-xs space-y-2">
              <div className="flex justify-between text-slate-400">
                <span>Style</span>
                <span className="font-semibold text-slate-200 light:text-slate-800">{currentStyleObj?.name || selectedStyle}</span>
              </div>
              <div className="flex justify-between text-slate-400">
                <span>Resolution</span>
                <span className="font-mono text-slate-200 light:text-slate-800">{resolution}</span>
              </div>
              <div className="flex justify-between text-slate-400">
                <span>Duration</span>
                <span className="font-mono text-slate-200 light:text-slate-800">{duration} seconds</span>
              </div>
              <div className="flex justify-between text-slate-400">
                <span>Camera</span>
                <span className="text-slate-200 light:text-slate-800 truncate max-w-[180px]">{cameraMovement}</span>
              </div>

              {/* Action: Add to timeline */}
              <button
                onClick={handleAddToTimeline}
                className="w-full mt-3 py-2 px-3 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-semibold text-xs transition-colors flex items-center justify-center gap-1.5 shadow-md shadow-emerald-600/20"
              >
                <Plus className="w-4 h-4" />
                <span>Add to Timeline Editor</span>
              </button>
            </div>
          )}
        </div>

        {/* AI Provider Architecture Info */}
        <div className="p-3 rounded-xl bg-studio-850/60 light:bg-slate-100 border border-white/5 light:border-slate-200 text-[11px] text-slate-400 space-y-1.5">
          <div className="font-semibold text-slate-300 light:text-slate-700 flex items-center gap-1">
            <HelpCircle className="w-3.5 h-3.5 text-brand-violet" />
            <span>AI Architecture & Engine</span>
          </div>
          <p className="text-[10px] leading-relaxed">
            Connected to CinePulse Neural Studio Engine. Supports hot-swappable Runway Gen-3, Luma Dream Machine, and Kling AI providers via Settings.
          </p>
        </div>
      </div>
    </div>
  );
};
