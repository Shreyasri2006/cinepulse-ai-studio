import React, { useRef, useState, useEffect } from 'react';
import { useStudio } from '../../context/StudioContext';
import { MediaAsset, TimelineTrack } from '../../types';
import {
  Play,
  Pause,
  Scissors,
  Volume2,
  VolumeX,
  Lock,
  Unlock,
  ZoomIn,
  ZoomOut,
  Trash2,
  Film,
  Music,
  Mic2,
  Subtitles,
  Sparkles,
  MoveHorizontal,
  Image as ImageIcon
} from 'lucide-react';

export const TimelineEditor: React.FC = () => {
  const {
    activeProject,
    currentTime,
    setCurrentTime,
    duration,
    isPlaying,
    setIsPlaying,
    zoom,
    setZoom,
    selectedClipId,
    setSelectedClipId,
    splitClip,
    deleteClip,
    updateClip,
    commitProjectTracks,
    updateActiveProject,
    uploadMediaFiles,
    addMediaAssetToTimeline,
    showToast
  } = useStudio();

  const rulerRef = useRef<HTMLDivElement | null>(null);
  const timelineTracksRef = useRef<HTMLDivElement | null>(null);
  const [isScrubbing, setIsScrubbing] = useState(false);
  const [activeTool, setActiveTool] = useState<'select' | 'blade'>('select');

  // Drag-and-drop target highlight
  const [dragOverInfo, setDragOverInfo] = useState<{ trackId: string; time: number } | null>(null);

  // Trimming drag state
  const [trimmingState, setTrimmingState] = useState<{
    trackId: string;
    clipId: string;
    handle: 'left' | 'right';
    startX: number;
    initialClipStart: number;
    initialClipDuration: number;
    initialSourceStart: number;
  } | null>(null);

  // Moving clip drag state
  const [movingState, setMovingState] = useState<{
    trackId: string;
    clipId: string;
    startX: number;
    initialStart: number;
  } | null>(null);

  const calcTimeFromClientX = (clientX: number, el: HTMLElement): number => {
    const rect = el.getBoundingClientRect();
    const clickX = clientX - rect.left;
    return Math.max(0, Math.min(duration + 30, clickX / zoom));
  };

  // Handle scrubber drag / click
  const handleRulerMouseDown = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!rulerRef.current) return;
    setIsScrubbing(true);
    const newTime = Math.min(duration, calcTimeFromClientX(e.clientX, rulerRef.current));
    setCurrentTime(newTime);
  };

  useEffect(() => {
    const handleMouseMove = (e: MouseEvent) => {
      if (isScrubbing && rulerRef.current) {
        const newTime = Math.min(duration, calcTimeFromClientX(e.clientX, rulerRef.current));
        setCurrentTime(newTime);
      }

      if (trimmingState) {
        const deltaX = e.clientX - trimmingState.startX;
        const deltaSec = deltaX / zoom;

        if (trimmingState.handle === 'right') {
          const newDur = Math.max(0.5, trimmingState.initialClipDuration + deltaSec);
          updateClip(trimmingState.trackId, trimmingState.clipId, { duration: newDur }, false);
        } else if (trimmingState.handle === 'left') {
          const maxStart = trimmingState.initialClipStart + trimmingState.initialClipDuration - 0.5;
          const newStart = Math.max(0, Math.min(maxStart, trimmingState.initialClipStart + deltaSec));
          const deltaTrim = newStart - trimmingState.initialClipStart;
          const newDur = Math.max(0.5, trimmingState.initialClipDuration - deltaTrim);
          const newSourceStart = Math.max(0, trimmingState.initialSourceStart + deltaTrim);
          updateClip(
            trimmingState.trackId,
            trimmingState.clipId,
            {
              start: newStart,
              duration: newDur,
              sourceStart: newSourceStart
            },
            false
          );
        }
      }

      if (movingState) {
        const deltaX = e.clientX - movingState.startX;
        const deltaSec = deltaX / zoom;
        const newStart = Math.max(0, movingState.initialStart + deltaSec);
        updateClip(movingState.trackId, movingState.clipId, { start: newStart }, false);
      }
    };

    const handleMouseUp = () => {
      if (trimmingState) {
        commitProjectTracks('Trimmed clip on timeline');
      } else if (movingState) {
        commitProjectTracks('Repositioned clip on timeline');
      }
      setIsScrubbing(false);
      setTrimmingState(null);
      setMovingState(null);
    };

    if (isScrubbing || trimmingState || movingState) {
      window.addEventListener('mousemove', handleMouseMove);
      window.addEventListener('mouseup', handleMouseUp);
    }

    return () => {
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mouseup', handleMouseUp);
    };
  }, [isScrubbing, trimmingState, movingState, zoom, duration, setCurrentTime, updateClip, commitProjectTracks]);

  // Keyboard shortcuts
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;

      if (e.code === 'Space') {
        e.preventDefault();
        setIsPlaying(!isPlaying);
      }

      if ((e.code === 'Delete' || e.code === 'Backspace') && selectedClipId && activeProject) {
        for (const track of activeProject.tracks) {
          const clip = track.clips.find(c => c.id === selectedClipId);
          if (clip) {
            deleteClip(track.id, clip.id);
            break;
          }
        }
      }

      if (e.code === 'KeyS' && selectedClipId && activeProject) {
        for (const track of activeProject.tracks) {
          const clip = track.clips.find(c => c.id === selectedClipId);
          if (clip && currentTime > clip.start && currentTime < clip.start + clip.duration) {
            splitClip(track.id, clip.id, currentTime);
            break;
          }
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isPlaying, selectedClipId, activeProject, currentTime, setIsPlaying, deleteClip, splitClip]);

  const handleTrackMuteToggle = (trackId: string) => {
    if (!activeProject) return;
    const newTracks = activeProject.tracks.map(t =>
      t.id === trackId ? { ...t, muted: !t.muted } : t
    );
    updateActiveProject({ tracks: newTracks });
  };

  const handleTrackLockToggle = (trackId: string) => {
    if (!activeProject) return;
    const newTracks = activeProject.tracks.map(t =>
      t.id === trackId ? { ...t, locked: !t.locked } : t
    );
    updateActiveProject({ tracks: newTracks });
  };

  const handleAddTrack = (type: 'video' | 'audio' | 'image' | 'subtitle' | 'text') => {
    if (!activeProject) return;
    const count = activeProject.tracks.filter(t => t.type === type).length + 1;
    const colorMap: Record<string, string> = {
      video: '#6366f1',
      image: '#a855f7',
      audio: '#06b6d4',
      subtitle: '#f59e0b',
      text: '#ec4899'
    };
    const newTrack: TimelineTrack = {
      id: `track-${type}-${Date.now()}`,
      name: `${type.charAt(0).toUpperCase() + type.slice(1)} Track ${count}`,
      type,
      color: colorMap[type] || '#6366f1',
      muted: false,
      locked: false,
      clips: []
    };
    updateActiveProject({ tracks: [...activeProject.tracks, newTrack] }, `Added new ${type} track`);
    showToast(`Added ${newTrack.name}`, 'success');
  };

  const handleDeleteSelected = () => {
    if (!selectedClipId || !activeProject) {
      showToast('Select a clip first to delete', 'info');
      return;
    }
    for (const track of activeProject.tracks) {
      const clip = track.clips.find(c => c.id === selectedClipId);
      if (clip) {
        deleteClip(track.id, clip.id);
        return;
      }
    }
  };

  const isTrackCompatible = (trackType: TimelineTrack['type'], mediaType: MediaAsset['type']): boolean => {
    if (mediaType === 'audio') return trackType === 'audio' || trackType === 'voice';
    if (mediaType === 'image') return trackType === 'image' || trackType === 'video';
    if (mediaType === 'video') return trackType === 'video';
    return false;
  };

  const handleTrackDragOver = (e: React.DragEvent<HTMLDivElement>, track: TimelineTrack) => {
    const hasInternalMedia = e.dataTransfer.types.includes('application/x-cinepulse-media');
    const hasFiles = e.dataTransfer.types.includes('Files');
    if (!hasInternalMedia && !hasFiles) return;

    e.preventDefault();
    e.dataTransfer.dropEffect = 'copy';
    const time = calcTimeFromClientX(e.clientX, e.currentTarget);
    setDragOverInfo({ trackId: track.id, time });
  };

  const handleTrackDrop = async (e: React.DragEvent<HTMLDivElement>, track: TimelineTrack) => {
    e.preventDefault();
    e.stopPropagation();
    const dropTime = calcTimeFromClientX(e.clientX, e.currentTarget);
    setDragOverInfo(null);

    if (track.locked) {
      showToast(`Track "${track.name}" is locked`, 'error');
      return;
    }

    const mediaPayload = e.dataTransfer.getData('application/x-cinepulse-media');
    if (mediaPayload) {
      try {
        const asset: MediaAsset = JSON.parse(mediaPayload);
        if (!isTrackCompatible(track.type, asset.type)) {
          showToast(
            `Cannot drop ${asset.type} onto a ${track.type} track. Adding to a compatible track instead.`,
            'info'
          );
          addMediaAssetToTimeline(asset, undefined, dropTime);
          return;
        }
        addMediaAssetToTimeline(asset, track.id, dropTime);
      } catch {
        showToast('Failed to drop media clip onto timeline', 'error');
      }
      return;
    }

    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      try {
        const uploaded = await uploadMediaFiles(e.dataTransfer.files);
        uploaded.forEach((asset, idx) => {
          const targetId = isTrackCompatible(track.type, asset.type) ? track.id : undefined;
          addMediaAssetToTimeline(asset, targetId, dropTime + idx * 0.5);
        });
      } catch {
        // Error toast already shown by uploadMediaFiles
      }
    }
  };

  const totalTimelineWidthPx = Math.max(1200, Math.round(duration * zoom) + 300);

  const rulerTicks = [];
  const totalSeconds = Math.ceil(duration) + 5;
  for (let s = 0; s <= totalSeconds; s++) {
    rulerTicks.push(s);
  }

  const getTrackIcon = (type: string) => {
    switch (type) {
      case 'video':
        return Film;
      case 'image':
        return ImageIcon;
      case 'voice':
        return Mic2;
      case 'audio':
        return Music;
      case 'subtitle':
        return Subtitles;
      default:
        return Sparkles;
    }
  };

  return (
    <div className="flex flex-col h-full bg-studio-950 light:bg-slate-100 rounded-xl border border-white/10 light:border-slate-200 overflow-hidden select-none shadow-xl">
      {/* Timeline Toolbar */}
      <div className="h-11 px-4 border-b border-white/10 light:border-slate-200 flex items-center justify-between bg-studio-900/90 light:bg-white text-xs overflow-x-auto gap-3">
        {/* Left: Play, Tools & Actions */}
        <div className="flex items-center gap-1.5 shrink-0">
          <button
            onClick={() => setIsPlaying(!isPlaying)}
            title={isPlaying ? 'Pause (Space)' : 'Play (Space)'}
            className="p-1.5 rounded-lg bg-brand-600 hover:bg-brand-500 text-white shadow-sm transition-colors"
          >
            {isPlaying ? <Pause className="w-3.5 h-3.5 fill-current" /> : <Play className="w-3.5 h-3.5 fill-current" />}
          </button>

          <div className="h-4 w-px bg-white/10 mx-1" />

          <button
            onClick={() => setActiveTool('select')}
            title="Selection Tool"
            className={`p-1.5 rounded-lg font-medium flex items-center gap-1 transition-colors ${
              activeTool === 'select'
                ? 'bg-brand-600 text-white shadow-sm'
                : 'text-slate-400 hover:text-white light:hover:text-slate-900 hover:bg-white/5'
            }`}
          >
            <MoveHorizontal className="w-3.5 h-3.5" />
            <span className="text-[11px]">Select</span>
          </button>

          <button
            onClick={() => setActiveTool('blade')}
            title="Razor Blade Split Tool"
            className={`p-1.5 rounded-lg font-medium flex items-center gap-1 transition-colors ${
              activeTool === 'blade'
                ? 'bg-brand-violet text-white shadow-sm'
                : 'text-slate-400 hover:text-white light:hover:text-slate-900 hover:bg-white/5'
            }`}
          >
            <Scissors className="w-3.5 h-3.5" />
            <span className="text-[11px]">Blade</span>
          </button>

          <div className="h-4 w-px bg-white/10 mx-1" />

          <button
            onClick={() => {
              if (selectedClipId && activeProject) {
                for (const track of activeProject.tracks) {
                  const clip = track.clips.find(c => c.id === selectedClipId);
                  if (clip) {
                    splitClip(track.id, clip.id, currentTime);
                    break;
                  }
                }
              } else {
                showToast('Click a clip to select it, then split', 'info');
              }
            }}
            title="Split Selected Clip at Playhead (S)"
            className="px-2.5 py-1 rounded bg-studio-800 light:bg-slate-200 hover:bg-brand-500/20 text-slate-300 light:text-slate-700 text-[11px] font-semibold border border-white/5"
          >
            Split
          </button>

          <button
            onClick={handleDeleteSelected}
            disabled={!selectedClipId}
            title="Delete Selected Clip (Del)"
            className="p-1.5 rounded bg-studio-800 light:bg-slate-200 hover:bg-rose-500/20 text-slate-400 hover:text-rose-400 disabled:opacity-40 transition-colors"
          >
            <Trash2 className="w-3.5 h-3.5" />
          </button>
        </div>

        {/* Center: Playhead Timecode */}
        <div className="font-mono text-xs font-bold text-brand-400 bg-studio-950 light:bg-slate-100 px-3 py-1 rounded border border-white/5 shrink-0">
          {currentTime.toFixed(2)}s / {duration.toFixed(1)}s
        </div>

        {/* Right: Zoom Controls & Add Track */}
        <div className="flex items-center gap-3 shrink-0">
          <div className="flex items-center gap-1.5 text-slate-400">
            <ZoomOut className="w-3.5 h-3.5" />
            <input
              type="range"
              min={30}
              max={150}
              value={zoom}
              onChange={e => setZoom(Number(e.target.value))}
              className="w-20 accent-brand-500 cursor-pointer"
            />
            <ZoomIn className="w-3.5 h-3.5" />
          </div>

          <div className="h-4 w-px bg-white/10" />

          <div className="flex items-center gap-1">
            <button
              onClick={() => handleAddTrack('video')}
              className="px-2 py-1 rounded bg-studio-800 light:bg-slate-200 hover:bg-brand-600 hover:text-white text-[11px] text-slate-300 light:text-slate-700 transition-colors"
            >
              + Video
            </button>
            <button
              onClick={() => handleAddTrack('image')}
              className="px-2 py-1 rounded bg-studio-800 light:bg-slate-200 hover:bg-brand-violet hover:text-white text-[11px] text-slate-300 light:text-slate-700 transition-colors"
            >
              + Image
            </button>
            <button
              onClick={() => handleAddTrack('audio')}
              className="px-2 py-1 rounded bg-studio-800 light:bg-slate-200 hover:bg-brand-cyan hover:text-black text-[11px] text-slate-300 light:text-slate-700 transition-colors"
            >
              + Audio
            </button>
          </div>
        </div>
      </div>

      {/* Timeline Workspace */}
      <div className="flex-1 flex overflow-hidden">
        {/* Left: Track Control Headers */}
        <div className="w-52 shrink-0 border-r border-white/10 light:border-slate-200 bg-studio-900/95 light:bg-slate-50 flex flex-col z-10 select-none">
          <div className="h-7 border-b border-white/10 light:border-slate-200 px-3 flex items-center text-[10px] font-bold text-slate-500 uppercase tracking-wider">
            Tracks
          </div>

          <div className="flex-1 overflow-y-auto space-y-1 p-1.5">
            {activeProject?.tracks.map(track => {
              const Icon = getTrackIcon(track.type);
              return (
                <div
                  key={track.id}
                  className="h-16 px-2.5 rounded-lg bg-studio-850 light:bg-white border border-white/5 light:border-slate-200 flex flex-col justify-between py-1.5 shadow-sm"
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-1.5 truncate">
                      <Icon className="w-3.5 h-3.5 text-brand-400 shrink-0" />
                      <span className="text-xs font-bold text-slate-200 light:text-slate-800 truncate">
                        {track.name}
                      </span>
                    </div>
                    <span className="text-[9px] px-1 rounded font-mono bg-studio-700 light:bg-slate-200 text-slate-400 uppercase">
                      {track.type}
                    </span>
                  </div>

                  <div className="flex items-center justify-between text-xs pt-1 border-t border-white/5 light:border-slate-100">
                    <div className="flex items-center gap-1">
                      <button
                        onClick={() => handleTrackMuteToggle(track.id)}
                        title={track.muted ? 'Unmute Track' : 'Mute Track'}
                        className={`p-1 rounded hover:bg-white/10 ${
                          track.muted ? 'text-rose-400' : 'text-slate-400 hover:text-white light:hover:text-slate-900'
                        }`}
                      >
                        {track.muted ? <VolumeX className="w-3.5 h-3.5" /> : <Volume2 className="w-3.5 h-3.5" />}
                      </button>
                      <button
                        onClick={() => handleTrackLockToggle(track.id)}
                        title={track.locked ? 'Unlock Track' : 'Lock Track'}
                        className={`p-1 rounded hover:bg-white/10 ${
                          track.locked ? 'text-amber-400' : 'text-slate-400 hover:text-white light:hover:text-slate-900'
                        }`}
                      >
                        {track.locked ? <Lock className="w-3.5 h-3.5" /> : <Unlock className="w-3.5 h-3.5" />}
                      </button>
                    </div>

                    <span className="text-[10px] text-slate-500 font-mono">
                      {track.clips.length} clip{track.clips.length !== 1 ? 's' : ''}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Right: Scrollable Timeline Tracks & Ruler */}
        <div
          ref={timelineTracksRef}
          className="flex-1 overflow-x-auto overflow-y-auto relative timeline-grid bg-studio-950/70 light:bg-slate-200/40"
        >
          {/* Timeline Ruler */}
          <div
            ref={rulerRef}
            onMouseDown={handleRulerMouseDown}
            style={{ width: `${totalTimelineWidthPx}px` }}
            className="h-7 border-b border-white/10 light:border-slate-200 bg-studio-900/80 light:bg-slate-100 sticky top-0 z-20 cursor-pointer flex items-end select-none"
          >
            {rulerTicks.map(sec => {
              const leftPx = sec * zoom;
              const isMajor = sec % 5 === 0;
              return (
                <div
                  key={sec}
                  style={{ left: `${leftPx}px` }}
                  className="absolute bottom-0 flex flex-col items-center"
                >
                  {isMajor && (
                    <span className="text-[9px] font-mono text-slate-400 font-semibold mb-1 -ml-3">
                      {sec}s
                    </span>
                  )}
                  <div
                    className={`w-px ${
                      isMajor ? 'h-3 bg-white/40 light:bg-slate-400' : 'h-1.5 bg-white/15 light:bg-slate-300'
                    }`}
                  />
                </div>
              );
            })}
          </div>

          {/* Vertical Playhead Scrub Line */}
          <div
            style={{ left: `${currentTime * zoom}px` }}
            className="absolute top-0 bottom-0 w-0.5 bg-brand-rose z-30 pointer-events-none shadow-lg shadow-brand-rose/50"
          >
            <div className="w-3.5 h-3.5 bg-brand-rose rounded-sm -ml-1.5 shadow-md flex items-center justify-center transform rotate-45 -mt-1" />
          </div>

          {/* Track Lanes */}
          <div
            style={{ width: `${totalTimelineWidthPx}px` }}
            className="space-y-1 p-1.5 relative min-h-[260px]"
          >
            {activeProject?.tracks.map(track => {
              const isDropTarget = dragOverInfo?.trackId === track.id;

              return (
                <div
                  key={track.id}
                  onDragOver={e => handleTrackDragOver(e, track)}
                  onDragLeave={() => setDragOverInfo(null)}
                  onDrop={e => handleTrackDrop(e, track)}
                  onClick={e => {
                    // Click empty lane area to seek playhead
                    const seekTime = Math.min(duration, calcTimeFromClientX(e.clientX, e.currentTarget));
                    setCurrentTime(seekTime);
                  }}
                  className={`h-16 rounded-lg relative border transition-colors ${
                    isDropTarget
                      ? 'bg-brand-500/15 border-brand-cyan ring-1 ring-brand-cyan/50'
                      : 'bg-studio-900/50 light:bg-white/70 border-white/5 light:border-slate-200/80'
                  }`}
                >
                  {/* Drop indicator line */}
                  {isDropTarget && dragOverInfo && (
                    <div
                      style={{ left: `${dragOverInfo.time * zoom}px` }}
                      className="absolute top-0 bottom-0 w-0.5 bg-brand-cyan z-20 pointer-events-none"
                    >
                      <span className="absolute -top-4 -left-4 px-1 py-0.5 rounded bg-brand-cyan text-black text-[9px] font-mono font-bold">
                        {dragOverInfo.time.toFixed(1)}s
                      </span>
                    </div>
                  )}

                  {/* Track Clips */}
                  {track.clips.map(clip => {
                    const clipLeftPx = clip.start * zoom;
                    const clipWidthPx = Math.max(24, clip.duration * zoom);
                    const isSelected = selectedClipId === clip.id;

                    return (
                      <div
                        key={clip.id}
                        onClick={e => {
                          e.stopPropagation();
                          if (activeTool === 'blade') {
                            splitClip(track.id, clip.id, currentTime);
                          } else {
                            setSelectedClipId(clip.id);
                          }
                        }}
                        onMouseDown={e => {
                          if (track.locked || activeTool === 'blade') return;
                          e.stopPropagation();
                          setSelectedClipId(clip.id);
                          setMovingState({
                            trackId: track.id,
                            clipId: clip.id,
                            startX: e.clientX,
                            initialStart: clip.start
                          });
                        }}
                        style={{
                          left: `${clipLeftPx}px`,
                          width: `${clipWidthPx}px`
                        }}
                        className={`absolute top-1 bottom-1 rounded-md overflow-hidden cursor-move transition-shadow flex flex-col justify-between p-1.5 text-xs ${
                          isSelected
                            ? 'ring-2 ring-brand-400 shadow-lg shadow-brand-500/20'
                            : 'hover:brightness-110'
                        }`}
                      >
                        <div
                          style={{
                            backgroundColor:
                              track.type === 'video'
                                ? '#3730a3'
                                : track.type === 'image'
                                ? '#6b21a8'
                                : track.type === 'audio'
                                ? '#0e7490'
                                : track.type === 'voice'
                                ? '#065f46'
                                : '#b45309'
                          }}
                          className="absolute inset-0 opacity-90"
                        />

                        {clip.mediaUrl && (track.type === 'video' || track.type === 'image') && (
                          <div
                            style={{ backgroundImage: `url(${clip.mediaUrl})` }}
                            className="absolute inset-0 bg-cover bg-center opacity-30 pointer-events-none"
                          />
                        )}

                        <div className="relative z-10 flex items-center justify-between text-white font-semibold truncate drop-shadow gap-1">
                          <span className="truncate text-[11px]">{clip.title}</span>
                          <span className="text-[9px] font-mono opacity-80 shrink-0">
                            {clip.duration.toFixed(1)}s
                          </span>
                        </div>

                        {clip.textOverlay && (
                          <div className="relative z-10 text-[9px] text-amber-200 truncate italic">
                            &ldquo;{clip.textOverlay.text}&rdquo;
                          </div>
                        )}

                        {/* Left Trim Handle */}
                        {!track.locked && (
                          <div
                            onMouseDown={e => {
                              e.stopPropagation();
                              setTrimmingState({
                                trackId: track.id,
                                clipId: clip.id,
                                handle: 'left',
                                startX: e.clientX,
                                initialClipStart: clip.start,
                                initialClipDuration: clip.duration,
                                initialSourceStart: clip.sourceStart || 0
                              });
                            }}
                            className="absolute left-0 top-0 bottom-0 w-2.5 bg-black/40 hover:bg-brand-violet cursor-ew-resize flex items-center justify-center opacity-0 hover:opacity-100 transition-opacity z-20"
                          >
                            <div className="w-0.5 h-3 bg-white rounded-full" />
                          </div>
                        )}

                        {/* Right Trim Handle */}
                        {!track.locked && (
                          <div
                            onMouseDown={e => {
                              e.stopPropagation();
                              setTrimmingState({
                                trackId: track.id,
                                clipId: clip.id,
                                handle: 'right',
                                startX: e.clientX,
                                initialClipStart: clip.start,
                                initialClipDuration: clip.duration,
                                initialSourceStart: clip.sourceStart || 0
                              });
                            }}
                            className="absolute right-0 top-0 bottom-0 w-2.5 bg-black/40 hover:bg-brand-violet cursor-ew-resize flex items-center justify-center opacity-0 hover:opacity-100 transition-opacity z-20"
                          >
                            <div className="w-0.5 h-3 bg-white rounded-full" />
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};
