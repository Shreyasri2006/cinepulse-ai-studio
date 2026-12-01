import React, { useRef, useEffect, useState, useCallback } from 'react';
import { useStudio } from '../../context/StudioContext';
import { TimelineClip, TimelineTrack } from '../../types';
import { isVideoStreamUrl } from '../../utils/media';
import {
  Play,
  Pause,
  RotateCcw,
  SkipBack,
  SkipForward,
  Maximize2,
  Volume2,
  VolumeX,
  Sparkles
} from 'lucide-react';

interface ActiveClipEntry {
  track: TimelineTrack;
  clip: TimelineClip;
}

export const VideoCanvasPreview: React.FC = () => {
  const {
    activeProject,
    currentTime,
    setCurrentTime,
    duration,
    isPlaying,
    setIsPlaying
  } = useStudio();

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);

  const [masterMuted, setMasterMuted] = useState(false);

  // Refs for stable 60fps RAF playback without restarting loop every tick
  const currentTimeRef = useRef(currentTime);
  const durationRef = useRef(duration);
  const isPlayingRef = useRef(isPlaying);
  const masterMutedRef = useRef(masterMuted);
  const activeProjectRef = useRef(activeProject);

  // Media element caches
  const videoPoolRef = useRef<Map<string, HTMLVideoElement>>(new Map());
  const audioPoolRef = useRef<Map<string, HTMLAudioElement>>(new Map());
  const imagePoolRef = useRef<Map<string, HTMLImageElement>>(new Map());
  const failedVideoUrlsRef = useRef<Set<string>>(new Set());

  useEffect(() => {
    currentTimeRef.current = currentTime;
  }, [currentTime]);

  useEffect(() => {
    durationRef.current = duration;
  }, [duration]);

  useEffect(() => {
    isPlayingRef.current = isPlaying;
  }, [isPlaying]);

  useEffect(() => {
    masterMutedRef.current = masterMuted;
  }, [masterMuted]);

  useEffect(() => {
    activeProjectRef.current = activeProject;
  }, [activeProject]);

  // Cleanup media pools on unmount
  useEffect(() => {
    return () => {
      videoPoolRef.current.forEach(v => {
        v.pause();
        v.src = '';
      });
      videoPoolRef.current.clear();
      audioPoolRef.current.forEach(a => {
        a.pause();
        a.src = '';
      });
      audioPoolRef.current.clear();
    };
  }, []);

  const getVisualClipsAtTime = useCallback((time: number): ActiveClipEntry[] => {
    const proj = activeProjectRef.current;
    if (!proj) return [];
    const entries: ActiveClipEntry[] = [];
    // Render video tracks first, then image tracks layered on top
    const orderedTracks = [
      ...proj.tracks.filter(t => t.type === 'video' && !t.muted),
      ...proj.tracks.filter(t => t.type === 'image' && !t.muted)
    ];
    for (const track of orderedTracks) {
      for (const clip of track.clips) {
        if (time >= clip.start && time <= clip.start + clip.duration && clip.mediaUrl) {
          entries.push({ track, clip });
        }
      }
    }
    return entries;
  }, []);

  const getAudioClipsAtTime = useCallback((time: number): ActiveClipEntry[] => {
    const proj = activeProjectRef.current;
    if (!proj) return [];
    const entries: ActiveClipEntry[] = [];
    for (const track of proj.tracks) {
      if ((track.type === 'audio' || track.type === 'voice') && !track.muted) {
        for (const clip of track.clips) {
          if (time >= clip.start && time <= clip.start + clip.duration && clip.mediaUrl) {
            entries.push({ track, clip });
          }
        }
      }
    }
    return entries;
  }, []);

  const getSubtitleAtTime = useCallback((time: number): TimelineClip | null => {
    const proj = activeProjectRef.current;
    if (!proj || !proj.settings.subtitlesEnabled) return null;
    for (const track of proj.tracks) {
      if (track.type === 'subtitle' && !track.muted) {
        for (const clip of track.clips) {
          if (time >= clip.start && time <= clip.start + clip.duration) {
            return clip;
          }
        }
      }
    }
    return null;
  }, []);

  const drawFrame = useCallback((time: number) => {
    const canvas = canvasRef.current;
    const proj = activeProjectRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const width = canvas.width;
    const height = canvas.height;

    ctx.fillStyle = '#07090e';
    ctx.fillRect(0, 0, width, height);

    const visualClips = getVisualClipsAtTime(time);

    if (visualClips.length === 0) {
      ctx.fillStyle = '#475569';
      ctx.font = '16px "Plus Jakarta Sans", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('No active video or image clip at current playhead', width / 2, height / 2);
    } else {
      for (const { clip } of visualClips) {
        const useVideo =
          clip.mediaType === 'video' &&
          isVideoStreamUrl(clip.mediaUrl) &&
          !failedVideoUrlsRef.current.has(clip.mediaUrl);

        let drawable: CanvasImageSource | null = null;
        let srcWidth = width;
        let srcHeight = height;

        if (useVideo) {
          const key = `${clip.id}|${clip.mediaUrl}`;
          let videoEl = videoPoolRef.current.get(key);
          if (!videoEl) {
            videoEl = document.createElement('video');
            videoEl.src = clip.mediaUrl;
            videoEl.crossOrigin = 'anonymous';
            videoEl.playsInline = true;
            videoEl.preload = 'auto';
            videoEl.onloadeddata = () => drawFrame(currentTimeRef.current);
            videoEl.onseeked = () => drawFrame(currentTimeRef.current);
            videoEl.onerror = () => {
              failedVideoUrlsRef.current.add(clip.mediaUrl);
              drawFrame(currentTimeRef.current);
            };
            videoPoolRef.current.set(key, videoEl);
          }

          if (videoEl.readyState >= 2 && videoEl.videoWidth > 0) {
            drawable = videoEl;
            srcWidth = videoEl.videoWidth;
            srcHeight = videoEl.videoHeight;
          }
        } else {
          let imgEl = imagePoolRef.current.get(clip.mediaUrl);
          if (!imgEl) {
            imgEl = new Image();
            imgEl.crossOrigin = 'anonymous';
            imgEl.onload = () => drawFrame(currentTimeRef.current);
            imgEl.src = clip.mediaUrl;
            imagePoolRef.current.set(clip.mediaUrl, imgEl);
          }

          if (imgEl.complete && imgEl.naturalWidth > 0) {
            drawable = imgEl;
            srcWidth = imgEl.naturalWidth;
            srcHeight = imgEl.naturalHeight;
          }
        }

        if (drawable) {
          ctx.save();
          ctx.translate(width / 2, height / 2);
          if (clip.rotation) {
            ctx.rotate((clip.rotation * Math.PI) / 180);
          }
          if (clip.scale && clip.scale !== 1) {
            ctx.scale(clip.scale, clip.scale);
          }
          ctx.translate(-width / 2, -height / 2);

          if (clip.filter) {
            ctx.filter = clip.filter;
          }
          ctx.globalAlpha = clip.opacity ?? 1;

          // Aspect-ratio-preserving contain fit
          const scaleFactor = Math.min(width / srcWidth, height / srcHeight);
          const drawW = srcWidth * scaleFactor;
          const drawH = srcHeight * scaleFactor;
          const drawX = (width - drawW) / 2;
          const drawY = (height - drawH) / 2;

          ctx.drawImage(drawable, drawX, drawY, drawW, drawH);
          ctx.restore();
        }
      }
    }

    // Draw Subtitle Overlay
    const activeSubtitle = getSubtitleAtTime(time);
    if (activeSubtitle && activeSubtitle.textOverlay) {
      const subStyle = proj?.settings?.subtitleStyle;
      const text = activeSubtitle.textOverlay.text;

      ctx.save();
      const fontSize = Math.round(height * 0.05);
      ctx.font = `600 ${fontSize}px "${subStyle?.fontFamily || 'Plus Jakarta Sans'}", sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';

      const textX = width / 2;
      const textY =
        subStyle?.position === 'top'
          ? height * 0.14
          : subStyle?.position === 'middle'
          ? height * 0.5
          : height * 0.88;

      const textMetrics = ctx.measureText(text);
      const bgPadX = 20;
      const bgPadY = 10;
      const bgWidth = Math.min(width - 40, textMetrics.width + bgPadX * 2);
      const bgHeight = fontSize + bgPadY * 2;

      ctx.fillStyle = subStyle?.bgColor || 'rgba(0, 0, 0, 0.75)';
      ctx.beginPath();
      ctx.roundRect(textX - bgWidth / 2, textY - bgHeight / 2, bgWidth, bgHeight, 10);
      ctx.fill();

      if (subStyle?.outline) {
        ctx.strokeStyle = '#000000';
        ctx.lineWidth = 4;
        ctx.strokeText(text, textX, textY, width - 60);
      }

      ctx.fillStyle = subStyle?.textColor || '#ffffff';
      ctx.fillText(text, textX, textY, width - 60);
      ctx.restore();
    }
  }, [getVisualClipsAtTime, getSubtitleAtTime]);

  const syncMediaPlayback = useCallback(
    (time: number, playing: boolean) => {
      const visualClips = getVisualClipsAtTime(time);
      const audioClips = getAudioClipsAtTime(time);
      const activeVideoKeys = new Set<string>();
      const activeAudioKeys = new Set<string>();

      // Sync active video elements
      for (const { track, clip } of visualClips) {
        const useVideo =
          clip.mediaType === 'video' &&
          isVideoStreamUrl(clip.mediaUrl) &&
          !failedVideoUrlsRef.current.has(clip.mediaUrl);
        if (!useVideo) continue;

        const key = `${clip.id}|${clip.mediaUrl}`;
        activeVideoKeys.add(key);

        let videoEl = videoPoolRef.current.get(key);
        if (!videoEl) {
          videoEl = document.createElement('video');
          videoEl.src = clip.mediaUrl;
          videoEl.crossOrigin = 'anonymous';
          videoEl.playsInline = true;
          videoEl.preload = 'auto';
          videoEl.onloadeddata = () => drawFrame(currentTimeRef.current);
          videoEl.onseeked = () => drawFrame(currentTimeRef.current);
          videoEl.onerror = () => {
            failedVideoUrlsRef.current.add(clip.mediaUrl);
            drawFrame(currentTimeRef.current);
          };
          videoPoolRef.current.set(key, videoEl);
        }

        const speed = clip.speed || 1;
        const rawMediaTime = Math.max(0, (time - clip.start) * speed + (clip.sourceStart || 0));
        const targetMediaTime =
          videoEl.duration && Number.isFinite(videoEl.duration)
            ? Math.min(rawMediaTime, Math.max(0, videoEl.duration - 0.02))
            : rawMediaTime;

        videoEl.playbackRate = speed;
        const effectiveVol = masterMutedRef.current || track.muted ? 0 : Math.max(0, Math.min(1, clip.volume ?? 1));
        videoEl.muted = effectiveVol === 0;
        videoEl.volume = effectiveVol;

        if (playing) {
          if (videoEl.readyState >= 1 && Math.abs(videoEl.currentTime - targetMediaTime) > 0.35) {
            videoEl.currentTime = targetMediaTime;
          }
          if (videoEl.paused) {
            videoEl.play().catch(() => {});
          }
        } else {
          if (!videoEl.paused) videoEl.pause();
          if (videoEl.readyState >= 1 && Math.abs(videoEl.currentTime - targetMediaTime) > 0.04) {
            videoEl.currentTime = targetMediaTime;
          }
        }
      }

      // Pause any inactive video elements
      videoPoolRef.current.forEach((videoEl, key) => {
        if (!activeVideoKeys.has(key) && !videoEl.paused) {
          videoEl.pause();
        }
      });

      // Sync active audio / voice elements
      for (const { track, clip } of audioClips) {
        const key = `${clip.id}|${clip.mediaUrl}`;
        activeAudioKeys.add(key);

        let audioEl = audioPoolRef.current.get(key);
        if (!audioEl) {
          audioEl = new Audio(clip.mediaUrl);
          audioEl.crossOrigin = 'anonymous';
          audioEl.preload = 'auto';
          audioPoolRef.current.set(key, audioEl);
        }

        const speed = clip.speed || 1;
        const rawMediaTime = Math.max(0, (time - clip.start) * speed + (clip.sourceStart || 0));
        const targetMediaTime =
          audioEl.duration && Number.isFinite(audioEl.duration)
            ? Math.min(rawMediaTime, Math.max(0, audioEl.duration - 0.02))
            : rawMediaTime;

        audioEl.playbackRate = speed;
        const effectiveVol = masterMutedRef.current || track.muted ? 0 : Math.max(0, Math.min(1, clip.volume ?? 1));
        audioEl.muted = effectiveVol === 0;
        audioEl.volume = effectiveVol;

        if (playing) {
          if (audioEl.readyState >= 1 && Math.abs(audioEl.currentTime - targetMediaTime) > 0.35) {
            audioEl.currentTime = targetMediaTime;
          }
          if (audioEl.paused) {
            audioEl.play().catch(() => {});
          }
        } else {
          if (!audioEl.paused) audioEl.pause();
          if (audioEl.readyState >= 1 && Math.abs(audioEl.currentTime - targetMediaTime) > 0.08) {
            audioEl.currentTime = targetMediaTime;
          }
        }
      }

      // Pause any inactive audio elements
      audioPoolRef.current.forEach((audioEl, key) => {
        if (!activeAudioKeys.has(key) && !audioEl.paused) {
          audioEl.pause();
        }
      });
    },
    [getVisualClipsAtTime, getAudioClipsAtTime, drawFrame]
  );

  // Smooth 60fps Playback Loop
  useEffect(() => {
    if (!isPlaying) {
      syncMediaPlayback(currentTimeRef.current, false);
      drawFrame(currentTimeRef.current);
      return;
    }

    let animId: number;
    let lastTick = performance.now();

    const loop = (now: number) => {
      const dt = Math.min(0.1, (now - lastTick) / 1000);
      lastTick = now;

      const nextTime = currentTimeRef.current + dt;
      if (nextTime >= durationRef.current) {
        currentTimeRef.current = 0;
        setCurrentTime(0);
        setIsPlaying(false);
        syncMediaPlayback(0, false);
        drawFrame(0);
        return;
      }

      currentTimeRef.current = nextTime;
      setCurrentTime(nextTime);
      syncMediaPlayback(nextTime, true);
      drawFrame(nextTime);

      animId = requestAnimationFrame(loop);
    };

    syncMediaPlayback(currentTimeRef.current, true);
    animId = requestAnimationFrame(loop);

    return () => {
      cancelAnimationFrame(animId);
    };
  }, [isPlaying, setCurrentTime, setIsPlaying, syncMediaPlayback, drawFrame]);

  // Redraw and sync when paused and playhead/project/mute changes
  useEffect(() => {
    if (!isPlaying) {
      syncMediaPlayback(currentTime, false);
      drawFrame(currentTime);
    }
  }, [currentTime, activeProject, masterMuted, isPlaying, syncMediaPlayback, drawFrame]);

  const currentPrimaryClip = getVisualClipsAtTime(currentTime)[0]?.clip || null;

  const stepFrame = (frames: number) => {
    const fps = activeProject?.fps || 30;
    const newTime = Math.max(0, Math.min(duration, currentTime + frames / fps));
    setCurrentTime(newTime);
  };

  const formatTimecode = (seconds: number) => {
    const fps = activeProject?.fps || 30;
    const mins = Math.floor(seconds / 60).toString().padStart(2, '0');
    const secs = Math.floor(seconds % 60).toString().padStart(2, '0');
    const frame = Math.floor((seconds % 1) * fps).toString().padStart(2, '0');
    return `00:${mins}:${secs}:${frame}`;
  };

  const toggleFullscreen = () => {
    if (!containerRef.current) return;
    if (!document.fullscreenElement) {
      containerRef.current.requestFullscreen().catch(() => {});
    } else {
      document.exitFullscreen().catch(() => {});
    }
  };

  return (
    <div
      ref={containerRef}
      className="flex flex-col flex-1 bg-studio-900 light:bg-white rounded-xl border border-white/10 light:border-slate-200 overflow-hidden shadow-xl"
    >
      {/* Top Monitor Bar */}
      <div className="h-10 px-4 border-b border-white/10 light:border-slate-200 flex items-center justify-between text-xs bg-studio-950/60 light:bg-slate-50">
        <div className="flex items-center gap-2">
          <span className="font-bold text-slate-200 light:text-slate-800 flex items-center gap-1.5">
            <span className={`w-2 h-2 rounded-full ${isPlaying ? 'bg-brand-rose animate-ping' : 'bg-emerald-400'}`} />
            <span>Master Preview Monitor</span>
          </span>
          <span className="text-[10px] px-1.5 py-0.5 rounded bg-studio-800 light:bg-slate-200 font-mono text-slate-400">
            {activeProject?.aspectRatio || '16:9'}
          </span>
        </div>

        <div className="flex items-center gap-3">
          <span className="font-mono text-brand-400 font-bold tracking-wider text-xs">
            {formatTimecode(currentTime)}
          </span>
          <span className="text-slate-500 font-mono text-[11px]">/ {formatTimecode(duration)}</span>
        </div>
      </div>

      {/* Video Canvas Display Area */}
      <div className="relative flex-1 min-h-[220px] bg-studio-950 flex items-center justify-center p-3 select-none overflow-hidden">
        <canvas
          ref={canvasRef}
          width={1280}
          height={720}
          className="max-w-full max-h-full object-contain rounded-lg shadow-2xl border border-white/5"
        />

        {currentPrimaryClip?.filter && (
          <div className="absolute top-5 left-5 px-2.5 py-1 rounded-md bg-black/70 backdrop-blur-md text-[10px] font-mono text-cyan-300 border border-cyan-500/30 flex items-center gap-1">
            <Sparkles className="w-3 h-3 text-cyan-400" />
            <span>FX: {currentPrimaryClip.filter}</span>
          </div>
        )}
      </div>

      {/* Transport Controls Bar */}
      <div className="h-12 px-4 border-t border-white/10 light:border-slate-200 flex items-center justify-between bg-studio-950/80 light:bg-slate-50">
        <div className="flex items-center gap-1">
          <button
            onClick={() => setCurrentTime(0)}
            title="Jump to Start"
            className="p-1.5 rounded-lg text-slate-400 hover:text-white light:hover:text-slate-900 hover:bg-white/5 transition-colors"
          >
            <RotateCcw className="w-4 h-4" />
          </button>
          <button
            onClick={() => stepFrame(-1)}
            title="Step 1 Frame Back"
            className="p-1.5 rounded-lg text-slate-400 hover:text-white light:hover:text-slate-900 hover:bg-white/5 transition-colors"
          >
            <SkipBack className="w-4 h-4" />
          </button>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => setIsPlaying(!isPlaying)}
            title={isPlaying ? 'Pause (Space)' : 'Play (Space)'}
            className="w-9 h-9 rounded-full bg-brand-600 hover:bg-brand-500 text-white flex items-center justify-center shadow-lg shadow-brand-500/25 transition-transform active:scale-95"
          >
            {isPlaying ? (
              <Pause className="w-4 h-4 fill-current" />
            ) : (
              <Play className="w-4 h-4 ml-0.5 fill-current" />
            )}
          </button>
        </div>

        <div className="flex items-center gap-1">
          <button
            onClick={() => stepFrame(1)}
            title="Step 1 Frame Forward"
            className="p-1.5 rounded-lg text-slate-400 hover:text-white light:hover:text-slate-900 hover:bg-white/5 transition-colors"
          >
            <SkipForward className="w-4 h-4" />
          </button>
          <button
            onClick={() => setMasterMuted(!masterMuted)}
            title={masterMuted ? 'Unmute Master Audio' : 'Mute Master Audio'}
            className={`p-1.5 rounded-lg transition-colors ${
              masterMuted
                ? 'text-rose-400 bg-rose-500/10'
                : 'text-slate-400 hover:text-white light:hover:text-slate-900 hover:bg-white/5'
            }`}
          >
            {masterMuted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
          </button>
          <button
            onClick={toggleFullscreen}
            title="Fullscreen Preview"
            className="p-1.5 rounded-lg text-slate-400 hover:text-white light:hover:text-slate-900 hover:bg-white/5 transition-colors"
          >
            <Maximize2 className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
};
