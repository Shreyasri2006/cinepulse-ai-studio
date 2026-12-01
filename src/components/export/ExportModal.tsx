import React, { useState, useEffect, useRef } from 'react';
import { useStudio } from '../../context/StudioContext';
import { ApiService } from '../../services/api';
import { formatBytes } from '../../utils/media';
import {
  Download,
  Sparkles,
  CheckCircle2,
  RefreshCw,
  AlertCircle,
  XCircle,
  Subtitles as SubtitlesIcon,
  Eye
} from 'lucide-react';

type ExportFormat = 'mp4' | 'webm' | 'mp3' | 'wav' | 'srt' | 'vtt';

export const ExportModal: React.FC = () => {
  const { activeProject, isExportOpen, setIsExportOpen, duration, showToast } = useStudio();

  const [format, setFormat] = useState<ExportFormat>('mp4');
  const [resolution, setResolution] = useState<'480p' | '720p' | '1080p' | '2K' | '4K'>('1080p');
  const [aspectRatio, setAspectRatio] = useState<'16:9' | '9:16' | '1:1' | '4:5' | '21:9'>('16:9');
  const [fps, setFps] = useState<number>(30);
  const [qualityPreset, setQualityPreset] = useState<'high' | 'maximum' | 'draft'>('high');
  const [burnSubtitles, setBurnSubtitles] = useState<boolean>(true);

  // Real Render Job State
  const [isExporting, setIsExporting] = useState(false);
  const [activeJobId, setActiveJobId] = useState<string | null>(null);
  const [exportProgress, setExportProgress] = useState(0);
  const [exportStage, setExportStage] = useState('');
  const [exportError, setExportError] = useState<string | null>(null);
  const [exportedResult, setExportedResult] = useState<{
    url: string;
    filename: string;
    sizeBytes?: number;
  } | null>(null);
  const [showPreview, setShowPreview] = useState(false);

  const pollTimerRef = useRef<number | null>(null);

  useEffect(() => {
    if (activeProject) {
      setResolution(activeProject.resolution || '1080p');
      setAspectRatio(activeProject.aspectRatio || '16:9');
      setFps(activeProject.fps || 30);
    }
  }, [activeProject?.id]);

  useEffect(() => {
    return () => {
      if (pollTimerRef.current) {
        clearInterval(pollTimerRef.current);
      }
    };
  }, []);

  if (!isExportOpen || !activeProject) return null;

  const stopPolling = () => {
    if (pollTimerRef.current) {
      clearInterval(pollTimerRef.current);
      pollTimerRef.current = null;
    }
  };

  const handleClientSubtitleFallback = (fmt: 'srt' | 'vtt') => {
    const cues: { start: number; end: number; text: string }[] = [];
    for (const track of activeProject.tracks) {
      if ((track.type === 'subtitle' || track.type === 'text') && !track.muted) {
        for (const clip of track.clips) {
          const text = clip.textOverlay?.text?.trim();
          if (text) cues.push({ start: clip.start, end: clip.start + clip.duration, text });
        }
      }
    }
    if (cues.length === 0) {
      setExportError('No active subtitle clips found on the project timeline.');
      return;
    }
    cues.sort((a, b) => a.start - b.start);

    const fmtTime = (sec: number, comma: boolean) => {
      const h = Math.floor(sec / 3600).toString().padStart(2, '0');
      const m = Math.floor((sec % 3600) / 60).toString().padStart(2, '0');
      const s = Math.floor(sec % 60).toString().padStart(2, '0');
      const ms = Math.floor((sec % 1) * 1000).toString().padStart(3, '0');
      return comma ? `${h}:${m}:${s},${ms}` : `${m}:${s}.${ms}`;
    };

    const body = cues
      .map((c, i) => `${i + 1}\n${fmtTime(c.start, fmt === 'srt')} --> ${fmtTime(c.end, fmt === 'srt')}\n${c.text}\n`)
      .join('\n');
    const full = fmt === 'vtt' ? `WEBVTT - CinePulse AI Studio\n\n${body}` : body;
    const blob = new Blob([full], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const filename = `${activeProject.title.replace(/\s+/g, '_')}.${fmt}`;
    setExportedResult({ url, filename, sizeBytes: blob.size });
    showToast(`Exported ${filename}`, 'success');
  };

  const handleStartRender = async () => {
    stopPolling();
    setExportError(null);
    setExportedResult(null);
    setShowPreview(false);
    setIsExporting(true);
    setExportProgress(2);
    setExportStage('Submitting render job...');

    try {
      const job = await ApiService.startExport({
        projectId: activeProject.id,
        projectSnapshot: activeProject,
        format,
        resolution,
        aspectRatio,
        fps,
        qualityPreset,
        burnSubtitles
      });

      setActiveJobId(job.id);

      if (job.status === 'completed' && job.resultUrl) {
        setIsExporting(false);
        setExportProgress(100);
        setExportedResult({
          url: job.resultUrl,
          filename: job.metadata?.filename || `${activeProject.title}.${format}`,
          sizeBytes: job.metadata?.sizeBytes
        });
        showToast('Export completed! Ready to download.', 'success');
        return;
      }

      // Poll real FFmpeg progress
      pollTimerRef.current = window.setInterval(async () => {
        const updated = await ApiService.getJob(job.id);
        if (!updated) return;

        setExportProgress(updated.progress);
        setExportStage(updated.metadata?.stage || 'Rendering with FFmpeg...');

        if (updated.status === 'completed' && updated.resultUrl) {
          stopPolling();
          setIsExporting(false);
          setActiveJobId(null);
          setExportedResult({
            url: updated.resultUrl,
            filename: updated.metadata?.filename || `${activeProject.title}.${format}`,
            sizeBytes: updated.metadata?.sizeBytes
          });
          showToast('FFmpeg render completed! Ready to download.', 'success');
        } else if (updated.status === 'failed') {
          stopPolling();
          setIsExporting(false);
          setActiveJobId(null);
          setExportError(updated.error || 'FFmpeg rendering failed.');
          showToast('Export render failed', 'error');
        }
      }, 600);
    } catch (err: any) {
      setIsExporting(false);
      setActiveJobId(null);
      if ((format === 'srt' || format === 'vtt') && err.message?.includes('local CinePulse backend')) {
        handleClientSubtitleFallback(format);
        return;
      }
      setExportError(err.message || 'Failed to start export render.');
      showToast(err.message || 'Export error', 'error');
    }
  };

  const handleCancelRender = async () => {
    if (!activeJobId) return;
    await ApiService.cancelExport(activeJobId);
    stopPolling();
    setIsExporting(false);
    setActiveJobId(null);
    setExportError('Render cancelled.');
    showToast('Export cancelled', 'info');
  };

  const handleDownloadCompletedFile = () => {
    if (!exportedResult) return;
    const downloadUrl = exportedResult.url.startsWith('blob:')
      ? exportedResult.url
      : `${exportedResult.url}?download=1`;

    const link = document.createElement('a');
    link.href = downloadUrl;
    link.download = exportedResult.filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    showToast(`Downloading ${exportedResult.filename}...`, 'success');
  };

  const isVideoFormat = format === 'mp4' || format === 'webm';
  const isAudioFormat = format === 'mp3' || format === 'wav';

  return (
    <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-4 select-none">
      <div className="w-full max-w-xl rounded-2xl bg-studio-900 light:bg-white border border-white/10 light:border-slate-300 shadow-2xl overflow-hidden flex flex-col max-h-[92vh]">
        {/* Modal Header */}
        <div className="p-5 border-b border-white/10 light:border-slate-200 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-gradient-to-tr from-brand-600 to-brand-violet flex items-center justify-center text-white">
              <Download className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-white light:text-slate-900">
                FFmpeg Studio Render & Export
              </h3>
              <p className="text-[11px] text-slate-400">
                Render &ldquo;{activeProject.title}&rdquo; ({duration.toFixed(1)}s timeline)
              </p>
            </div>
          </div>

          <button
            onClick={() => setIsExportOpen(false)}
            className="w-7 h-7 rounded-lg bg-studio-800 light:bg-slate-100 text-slate-400 hover:text-white light:hover:text-slate-900 flex items-center justify-center"
          >
            ✕
          </button>
        </div>

        {/* Modal Body */}
        <div className="p-6 space-y-5 text-xs overflow-y-auto">
          {/* Format Selection */}
          <div className="space-y-1.5">
            <label className="font-bold text-slate-200 light:text-slate-800">Export Format</label>
            <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
              {[
                { id: 'mp4', label: 'MP4', desc: 'H.264 + AAC' },
                { id: 'webm', label: 'WebM', desc: 'VP9 + Opus' },
                { id: 'mp3', label: 'MP3', desc: 'Audio Mix' },
                { id: 'wav', label: 'WAV', desc: 'Lossless' },
                { id: 'srt', label: 'SRT', desc: 'Subtitles' },
                { id: 'vtt', label: 'VTT', desc: 'WebVTT' }
              ].map(fmt => (
                <button
                  key={fmt.id}
                  disabled={isExporting}
                  onClick={() => setFormat(fmt.id as ExportFormat)}
                  className={`p-2 rounded-xl border text-left transition-all ${
                    format === fmt.id
                      ? 'bg-brand-600/20 border-brand-500 text-white light:text-brand-700 ring-1 ring-brand-500/40'
                      : 'bg-studio-850 light:bg-slate-50 border-white/5 light:border-slate-200 text-slate-400 hover:border-white/20'
                  }`}
                >
                  <div className="font-bold text-xs">{fmt.label}</div>
                  <div className="text-[9px] text-slate-500 mt-0.5">{fmt.desc}</div>
                </button>
              ))}
            </div>
          </div>

          {/* Resolutions & Aspect Ratios */}
          {isVideoFormat && (
            <>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="font-bold text-slate-200 light:text-slate-800">Resolution</label>
                  <div className="grid grid-cols-5 gap-1">
                    {(['480p', '720p', '1080p', '2K', '4K'] as const).map(res => (
                      <button
                        key={res}
                        disabled={isExporting}
                        onClick={() => setResolution(res)}
                        className={`py-1.5 rounded-lg font-mono text-center text-[11px] font-semibold transition-colors ${
                          resolution === res
                            ? 'bg-brand-600 text-white'
                            : 'bg-studio-850 light:bg-slate-100 text-slate-400 hover:text-white light:hover:text-slate-900'
                        }`}
                      >
                        {res}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label className="font-bold text-slate-200 light:text-slate-800">Aspect Ratio</label>
                  <div className="grid grid-cols-5 gap-1">
                    {(['16:9', '9:16', '1:1', '4:5', '21:9'] as const).map(ratio => (
                      <button
                        key={ratio}
                        disabled={isExporting}
                        onClick={() => setAspectRatio(ratio)}
                        className={`py-1.5 rounded-lg font-mono text-center text-[11px] font-semibold transition-colors ${
                          aspectRatio === ratio
                            ? 'bg-brand-600 text-white'
                            : 'bg-studio-850 light:bg-slate-100 text-slate-400 hover:text-white light:hover:text-slate-900'
                        }`}
                      >
                        {ratio}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="font-bold text-slate-200 light:text-slate-800">Frame Rate</label>
                  <select
                    disabled={isExporting}
                    value={fps}
                    onChange={e => setFps(Number(e.target.value))}
                    className="w-full px-3 py-2 rounded-lg bg-studio-850 light:bg-slate-50 border border-white/10 light:border-slate-300 text-white light:text-slate-900"
                  >
                    <option value={24}>24 fps (Cinematic Film)</option>
                    <option value={30}>30 fps (Standard Web)</option>
                    <option value={60}>60 fps (Ultra Smooth)</option>
                  </select>
                </div>

                <div className="space-y-1.5">
                  <label className="font-bold text-slate-200 light:text-slate-800">Encoder Preset</label>
                  <select
                    disabled={isExporting}
                    value={qualityPreset}
                    onChange={e => setQualityPreset(e.target.value as any)}
                    className="w-full px-3 py-2 rounded-lg bg-studio-850 light:bg-slate-50 border border-white/10 light:border-slate-300 text-white light:text-slate-900"
                  >
                    <option value="maximum">Maximum Quality (CRF 16)</option>
                    <option value="high">High Definition (CRF 21)</option>
                    <option value="draft">Fast Draft (CRF 28)</option>
                  </select>
                </div>
              </div>

              <label className="flex items-center gap-2 text-slate-300 light:text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={burnSubtitles}
                  disabled={isExporting}
                  onChange={e => setBurnSubtitles(e.target.checked)}
                  className="rounded border-white/20 text-brand-600 focus:ring-brand-500"
                />
                <SubtitlesIcon className="w-3.5 h-3.5 text-amber-400" />
                <span>Burn timeline subtitles directly into exported video</span>
              </label>
            </>
          )}

          {/* Real FFmpeg Progress Bar */}
          {isExporting && (
            <div className="p-4 rounded-xl bg-studio-850 light:bg-slate-100 border border-brand-500/30 space-y-2.5">
              <div className="flex justify-between items-center text-xs">
                <span className="font-semibold text-white light:text-slate-900 flex items-center gap-1.5">
                  <RefreshCw className="w-3.5 h-3.5 text-brand-cyan animate-spin" />
                  <span>{exportStage || 'Encoding with FFmpeg...'}</span>
                </span>
                <span className="font-mono text-brand-400 font-bold">{exportProgress}%</span>
              </div>
              <div className="w-full h-2 bg-studio-700 light:bg-slate-300 rounded-full overflow-hidden">
                <div
                  className="h-full bg-gradient-to-r from-brand-violet via-brand-500 to-brand-cyan transition-all duration-300"
                  style={{ width: `${exportProgress}%` }}
                />
              </div>
              <div className="flex justify-end">
                <button
                  onClick={handleCancelRender}
                  className="text-[11px] text-rose-400 hover:text-rose-300 flex items-center gap-1 font-semibold"
                >
                  <XCircle className="w-3.5 h-3.5" />
                  <span>Cancel Render</span>
                </button>
              </div>
            </div>
          )}

          {/* Error Banner */}
          {exportError && (
            <div className="p-3.5 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-400 text-xs flex items-start gap-2">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{exportError}</span>
            </div>
          )}

          {/* Render Completed Card */}
          {exportedResult && (
            <div className="space-y-3">
              <div className="p-4 rounded-xl bg-emerald-500/10 border border-emerald-500/30 flex items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <CheckCircle2 className="w-6 h-6 text-emerald-400 shrink-0" />
                  <div className="min-w-0">
                    <div className="font-bold text-white light:text-slate-900 text-xs truncate">
                      {exportedResult.filename}
                    </div>
                    <div className="text-[11px] text-slate-400 font-mono">
                      {format.toUpperCase()}
                      {isVideoFormat ? ` • ${resolution} (${aspectRatio})` : ''}
                      {exportedResult.sizeBytes ? ` • ${formatBytes(exportedResult.sizeBytes)}` : ''}
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  {(isVideoFormat || isAudioFormat) && (
                    <button
                      onClick={() => setShowPreview(!showPreview)}
                      className="px-3 py-2 rounded-lg bg-studio-800 light:bg-slate-200 hover:bg-studio-700 text-slate-200 light:text-slate-800 font-semibold text-xs flex items-center gap-1"
                    >
                      <Eye className="w-3.5 h-3.5" />
                      <span>Preview</span>
                    </button>
                  )}
                  <button
                    onClick={handleDownloadCompletedFile}
                    className="px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs flex items-center gap-1.5 shadow-md shadow-emerald-600/30"
                  >
                    <Download className="w-4 h-4" />
                    <span>Download</span>
                  </button>
                </div>
              </div>

              {showPreview && isVideoFormat && (
                <video
                  src={exportedResult.url}
                  controls
                  autoPlay
                  className="w-full max-h-56 rounded-xl bg-black border border-white/10"
                />
              )}
              {showPreview && isAudioFormat && (
                <audio src={exportedResult.url} controls autoPlay className="w-full" />
              )}
            </div>
          )}
        </div>

        {/* Modal Footer */}
        <div className="p-4 border-t border-white/10 light:border-slate-200 flex justify-between items-center bg-studio-950/60 light:bg-slate-50">
          <span className="text-[11px] text-slate-500 font-mono">
            FFmpeg Engine • {duration.toFixed(1)}s
          </span>

          <div className="flex items-center gap-2">
            <button
              onClick={() => setIsExportOpen(false)}
              className="px-4 py-2 rounded-xl bg-studio-800 light:bg-slate-200 text-slate-300 light:text-slate-700 hover:bg-studio-700 text-xs font-semibold"
            >
              Close
            </button>
            <button
              onClick={handleStartRender}
              disabled={isExporting}
              className="px-5 py-2 rounded-xl bg-gradient-to-r from-brand-600 via-brand-violet to-brand-cyan hover:opacity-95 text-white text-xs font-bold shadow-lg shadow-brand-500/20 disabled:opacity-50 flex items-center gap-1.5"
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>{isExporting ? 'Rendering...' : 'Render & Export'}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
