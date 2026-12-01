import React, { useRef, useEffect, useState } from 'react';
import { useStudio } from '../../context/StudioContext';
import {
  Play,
  Pause,
  RotateCcw,
  SkipBack,
  SkipForward,
  Maximize2,
  Volume2,
  VolumeX,
  Sliders,
  Sparkles
} from 'lucide-react';

export const VideoCanvasPreview: React.FC = () => {
  const {
    activeProject,
    currentTime,
    setCurrentTime,
    duration,
    isPlaying,
    setIsPlaying,
    selectedClipId
  } = useStudio();

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const containerRef = useRef<HTMLDivElement | null>(null);

  // Active video clip at current playhead time
  const currentVideoClip = React.useMemo(() => {
    if (!activeProject) return null;
    for (const track of activeProject.tracks) {
      if (track.type === 'video' && !track.muted) {
        for (const clip of track.clips) {
          if (currentTime >= clip.start && currentTime <= clip.start + clip.duration) {
            return clip;
          }
        }
      }
    }
    return null;
  }, [activeProject, currentTime]);

  // Active subtitle at current playhead time
  const currentSubtitleClip = React.useMemo(() => {
    if (!activeProject || !activeProject.settings.subtitlesEnabled) return null;
    for (const track of activeProject.tracks) {
      if (track.type === 'subtitle' && !track.muted) {
        for (const clip of track.clips) {
          if (currentTime >= clip.start && currentTime <= clip.start + clip.duration) {
            return clip;
          }
        }
      }
    }
    return null;
  }, [activeProject, currentTime]);

  // Playback timer loop
  useEffect(() => {
    let animId: number;
    let lastTime = performance.now();

    const loop = (now: number) => {
      const dt = (now - lastTime) / 1000;
      lastTime = now;

      if (isPlaying) {
        setCurrentTime(currentTime + dt);
        if (currentTime >= duration) {
          setCurrentTime(0);
          setIsPlaying(false);
        }
      }
      animId = requestAnimationFrame(loop);
    };

    if (isPlaying) {
      lastTime = performance.now();
      animId = requestAnimationFrame(loop);
    }

    return () => cancelAnimationFrame(animId);
  }, [isPlaying, currentTime, duration, setCurrentTime, setIsPlaying]);

  // Render on HTML5 Canvas
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const width = canvas.width;
    const height = canvas.height;

    // Clear background
    ctx.fillStyle = '#07090e';
    ctx.fillRect(0, 0, width, height);

    if (currentVideoClip && currentVideoClip.mediaUrl) {
      const img = new Image();
      img.crossOrigin = 'anonymous';
      img.src = currentVideoClip.mediaUrl;

      // Draw image/video frame once loaded
      const drawFrame = () => {
        ctx.save();

        // Apply clip scale and rotation if any
        ctx.translate(width / 2, height / 2);
        if (currentVideoClip.rotation) {
          ctx.rotate((currentVideoClip.rotation * Math.PI) / 180);
        }
        if (currentVideoClip.scale && currentVideoClip.scale !== 1) {
          ctx.scale(currentVideoClip.scale, currentVideoClip.scale);
        }
        ctx.translate(-width / 2, -height / 2);

        // Apply filters (e.g. contrast, saturation, blur, brightness)
        if (currentVideoClip.filter) {
          ctx.filter = currentVideoClip.filter;
        }

        ctx.globalAlpha = currentVideoClip.opacity ?? 1;

        // Draw image keeping aspect ratio
        ctx.drawImage(img, 0, 0, width, height);
        ctx.restore();

        // Draw Subtitle Overlay
        if (currentSubtitleClip && currentSubtitleClip.textOverlay) {
          const subStyle = activeProject?.settings?.subtitleStyle;
          const text = currentSubtitleClip.textOverlay.text;

          ctx.save();
          const fontSize = Math.round(height * 0.055);
          ctx.font = `600 ${fontSize}px "${subStyle?.fontFamily || 'Plus Jakarta Sans'}", sans-serif`;
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';

          const textX = width / 2;
          const textY = height * 0.88;

          // Measure text for background pill
          const textMetrics = ctx.measureText(text);
          const bgPadX = 20;
          const bgPadY = 10;
          const bgWidth = textMetrics.width + bgPadX * 2;
          const bgHeight = fontSize + bgPadY * 2;

          ctx.fillStyle = subStyle?.bgColor || 'rgba(0, 0, 0, 0.75)';
          ctx.beginPath();
          ctx.roundRect(textX - bgWidth / 2, textY - bgHeight / 2, bgWidth, bgHeight, 10);
          ctx.fill();

          // Subtitle text glow/outline
          if (subStyle?.outline) {
            ctx.strokeStyle = '#000000';
            ctx.lineWidth = 4;
            ctx.strokeText(text, textX, textY);
          }

          ctx.fillStyle = subStyle?.textColor || '#ffffff';
          ctx.fillText(text, textX, textY);
          ctx.restore();
        }
      };

      if (img.complete) {
        drawFrame();
      } else {
        img.onload = drawFrame;
      }
    } else {
      // Empty canvas guide
      ctx.fillStyle = '#1a2232';
      ctx.font = '14px "Plus Jakarta Sans", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('No media active at current playhead', width / 2, height / 2);
    }
  }, [currentVideoClip, currentSubtitleClip, activeProject]);

  // Frame navigation
  const stepFrame = (frames: number) => {
    const fps = activeProject?.fps || 30;
    const newTime = Math.max(0, Math.min(duration, currentTime + frames / fps));
    setCurrentTime(newTime);
  };

  // Timecode formatting: 00:00:00:00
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
      containerRef.current.requestFullscreen().then(() => setIsFullscreen(true));
    } else {
      document.exitFullscreen().then(() => setIsFullscreen(false));
    }
  };

  return (
    <div
      ref={containerRef}
      className="flex flex-col bg-studio-900 light:bg-white rounded-xl border border-white/10 light:border-slate-200 overflow-hidden shadow-xl"
    >
      {/* Top Monitor Bar: Title, Aspect Ratio, Resolution */}
      <div className="h-10 px-4 border-b border-white/10 light:border-slate-200 flex items-center justify-between text-xs bg-studio-950/60 light:bg-slate-50">
        <div className="flex items-center gap-2">
          <span className="font-bold text-slate-200 light:text-slate-800 flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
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
      <div className="relative flex-1 min-h-[300px] max-h-[460px] bg-studio-950 flex items-center justify-center p-3 select-none">
        <canvas
          ref={canvasRef}
          width={1280}
          height={720}
          className="max-w-full max-h-full object-contain rounded-lg shadow-2xl border border-white/5"
        />

        {/* Live Filter Indicator if applied */}
        {currentVideoClip?.filter && (
          <div className="absolute top-5 left-5 px-2.5 py-1 rounded-md bg-black/70 backdrop-blur-md text-[10px] font-mono text-cyan-300 border border-cyan-500/30 flex items-center gap-1">
            <Sparkles className="w-3 h-3 text-cyan-400" />
            <span>FX: {currentVideoClip.filter}</span>
          </div>
        )}
      </div>

      {/* Transport Controls Bar */}
      <div className="h-12 px-4 border-t border-white/10 light:border-slate-200 flex items-center justify-between bg-studio-950/80 light:bg-slate-50">
        {/* Left: Frame Step Buttons */}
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

        {/* Center: Main Play/Pause Button */}
        <div className="flex items-center gap-2">
          <button
            onClick={() => setIsPlaying(!isPlaying)}
            className="w-9 h-9 rounded-full bg-brand-600 hover:bg-brand-500 text-white flex items-center justify-center shadow-lg shadow-brand-500/25 transition-transform active:scale-95"
          >
            {isPlaying ? (
              <Pause className="w-4 h-4 fill-current" />
            ) : (
              <Play className="w-4 h-4 ml-0.5 fill-current" />
            )}
          </button>
        </div>

        {/* Right: Step Forward, Fullscreen */}
        <div className="flex items-center gap-1">
          <button
            onClick={() => stepFrame(1)}
            title="Step 1 Frame Forward"
            className="p-1.5 rounded-lg text-slate-400 hover:text-white light:hover:text-slate-900 hover:bg-white/5 transition-colors"
          >
            <SkipForward className="w-4 h-4" />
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
