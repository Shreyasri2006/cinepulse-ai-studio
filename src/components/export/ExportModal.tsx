import React, { useState } from 'react';
import { useStudio } from '../../context/StudioContext';
import {
  Download,
  Film,
  Sparkles,
  CheckCircle2,
  RefreshCw,
  HardDrive,
  FileText,
  Music,
  Share2
} from 'lucide-react';

export const ExportModal: React.FC = () => {
  const { activeProject, isExportOpen, setIsExportOpen, showToast } = useStudio();

  const [format, setFormat] = useState<'mp4' | 'webm' | 'mp3' | 'srt'>('mp4');
  const [resolution, setResolution] = useState<'480p' | '720p' | '1080p' | '2K' | '4K'>('1080p');
  const [aspectRatio, setAspectRatio] = useState<'16:9' | '9:16' | '1:1' | '4:5' | '21:9'>('16:9');
  const [fps, setFps] = useState<number>(30);
  const [qualityPreset, setQualityPreset] = useState<'high' | 'maximum' | 'draft'>('high');

  // Export State
  const [isExporting, setIsExporting] = useState(false);
  const [exportProgress, setExportProgress] = useState(0);
  const [exportedFileUrl, setExportedFileUrl] = useState<string | null>(null);

  if (!isExportOpen || !activeProject) return null;

  const handleStartRender = () => {
    setIsExporting(true);
    setExportProgress(5);
    setExportedFileUrl(null);

    const interval = setInterval(() => {
      setExportProgress(prev => {
        const next = prev + Math.floor(Math.random() * 20) + 12;
        if (next >= 100) {
          clearInterval(interval);
          setIsExporting(false);
          setExportedFileUrl(activeProject.thumbnail);
          showToast('Video export completed! Ready for download.', 'success');
          return 100;
        }
        return next;
      });
    }, 450);
  };

  const handleDownloadCompletedFile = () => {
    if (!exportedFileUrl) return;

    // Trigger download
    const link = document.createElement('a');
    link.href = exportedFileUrl;
    link.download = `${activeProject.title.replace(/\s+/g, '_')}_${resolution}.${format}`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    showToast(`Downloading ${link.download}...`, 'success');
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-4 select-none">
      <div className="w-full max-w-xl rounded-2xl bg-studio-900 light:bg-white border border-white/10 light:border-slate-300 shadow-2xl overflow-hidden flex flex-col">
        {/* Modal Header */}
        <div className="p-5 border-b border-white/10 light:border-slate-200 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-gradient-to-tr from-brand-600 to-brand-violet flex items-center justify-center text-white">
              <Download className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-white light:text-slate-900">
                Export Studio Production
              </h3>
              <p className="text-[11px] text-slate-400">
                Render and export &ldquo;{activeProject.title}&rdquo; ({activeProject.duration}s)
              </p>
            </div>
          </div>

          <button
            onClick={() => setIsExportOpen(false)}
            className="w-7 h-7 rounded-lg bg-studio-800 light:bg-slate-100 text-slate-400 hover:text-white flex items-center justify-center"
          >
            ✕
          </button>
        </div>

        {/* Modal Body */}
        <div className="p-6 space-y-5 text-xs">
          {/* Format Selection */}
          <div className="space-y-1.5">
            <label className="font-bold text-slate-200 light:text-slate-800">Export Media Format</label>
            <div className="grid grid-cols-4 gap-2">
              {[
                { id: 'mp4', label: 'MP4 (H.264)', desc: 'Universal video' },
                { id: 'webm', label: 'WebM (VP9)', desc: 'High web clarity' },
                { id: 'mp3', label: 'Audio Only', desc: 'Podcast / Music' },
                { id: 'srt', label: 'Subtitles', desc: 'SRT timecodes' }
              ].map(fmt => (
                <button
                  key={fmt.id}
                  onClick={() => setFormat(fmt.id as any)}
                  className={`p-2.5 rounded-xl border text-left transition-all ${
                    format === fmt.id
                      ? 'bg-brand-600/20 border-brand-500 text-white ring-1 ring-brand-500/40'
                      : 'bg-studio-850 light:bg-slate-50 border-white/5 text-slate-400 hover:border-white/20'
                  }`}
                >
                  <div className="font-bold text-xs">{fmt.label}</div>
                  <div className="text-[10px] text-slate-500 mt-0.5">{fmt.desc}</div>
                </button>
              ))}
            </div>
          </div>

          {/* Resolutions & Aspect Ratios (Section 13) */}
          {format !== 'mp3' && format !== 'srt' && (
            <div className="grid grid-cols-2 gap-4">
              {/* Resolution */}
              <div className="space-y-1.5">
                <label className="font-bold text-slate-200 light:text-slate-800">Resolution</label>
                <div className="grid grid-cols-3 gap-1.5">
                  {(['720p', '1080p', '2K', '4K'] as const).map(res => (
                    <button
                      key={res}
                      onClick={() => setResolution(res)}
                      className={`py-1.5 rounded-lg font-mono text-center text-xs font-semibold transition-colors ${
                        resolution === res
                          ? 'bg-brand-600 text-white'
                          : 'bg-studio-850 light:bg-slate-50 text-slate-400 hover:text-white'
                      }`}
                    >
                      {res}
                    </button>
                  ))}
                </div>
              </div>

              {/* Aspect Ratio */}
              <div className="space-y-1.5">
                <label className="font-bold text-slate-200 light:text-slate-800">Aspect Ratio</label>
                <div className="grid grid-cols-3 gap-1.5">
                  {(['16:9', '9:16', '1:1'] as const).map(ratio => (
                    <button
                      key={ratio}
                      onClick={() => setAspectRatio(ratio)}
                      className={`py-1.5 rounded-lg font-mono text-center text-xs font-semibold transition-colors ${
                        aspectRatio === ratio
                          ? 'bg-brand-600 text-white'
                          : 'bg-studio-850 light:bg-slate-50 text-slate-400 hover:text-white'
                      }`}
                    >
                      {ratio}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* Frame Rate & Bitrate */}
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label className="font-bold text-slate-200 light:text-slate-800">Frame Rate</label>
              <select
                value={fps}
                onChange={e => setFps(Number(e.target.value))}
                className="w-full px-3 py-2 rounded-lg bg-studio-850 light:bg-slate-50 border border-white/10 text-white light:text-slate-900"
              >
                <option value={24}>24 fps (Cinematic Film standard)</option>
                <option value={30}>30 fps (Standard Web Video)</option>
                <option value={60}>60 fps (Ultra Smooth High Action)</option>
              </select>
            </div>

            <div className="space-y-1.5">
              <label className="font-bold text-slate-200 light:text-slate-800">Quality Preset</label>
              <select
                value={qualityPreset}
                onChange={e => setQualityPreset(e.target.value as any)}
                className="w-full px-3 py-2 rounded-lg bg-studio-850 light:bg-slate-50 border border-white/10 text-white light:text-slate-900"
              >
                <option value="maximum">Maximum Precision (Highest Bitrate)</option>
                <option value="high">High Definition (Standard Balanced)</option>
                <option value="draft">Draft Preview (Fast rendering)</option>
              </select>
            </div>
          </div>

          {/* Export Render Progress Bar */}
          {isExporting && (
            <div className="p-4 rounded-xl bg-studio-850 light:bg-slate-100 border border-brand-500/30 space-y-2">
              <div className="flex justify-between items-center text-xs">
                <span className="font-semibold text-white light:text-slate-900 flex items-center gap-1.5">
                  <RefreshCw className="w-3.5 h-3.5 text-brand-cyan animate-spin" />
                  <span>Compositing Multi-Track Timeline Audio & Video...</span>
                </span>
                <span className="font-mono text-brand-400 font-bold">{exportProgress}%</span>
              </div>
              <div className="w-full h-2 bg-studio-700 light:bg-slate-300 rounded-full overflow-hidden">
                <div
                  className="h-full bg-gradient-to-r from-brand-violet via-brand-500 to-brand-cyan transition-all duration-300"
                  style={{ width: `${exportProgress}%` }}
                />
              </div>
            </div>
          )}

          {/* Render Completed Card */}
          {exportedFileUrl && (
            <div className="p-4 rounded-xl bg-emerald-500/10 border border-emerald-500/30 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <CheckCircle2 className="w-6 h-6 text-emerald-400" />
                <div>
                  <div className="font-bold text-white light:text-slate-900 text-xs">
                    Render Finished!
                  </div>
                  <div className="text-[11px] text-slate-400 font-mono">
                    {resolution} • {format.toUpperCase()} • {activeProject.duration}s
                  </div>
                </div>
              </div>

              <button
                onClick={handleDownloadCompletedFile}
                className="px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs flex items-center gap-1.5 shadow-md shadow-emerald-600/30"
              >
                <Download className="w-4 h-4" />
                <span>Download Video</span>
              </button>
            </div>
          )}
        </div>

        {/* Modal Footer */}
        <div className="p-4 border-t border-white/10 light:border-slate-200 flex justify-between items-center bg-studio-950/60 light:bg-slate-50">
          <span className="text-[11px] text-slate-500 font-mono">
            Est. Size: ~{Math.round(activeProject.duration * 2.8)} MB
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
              <span>{isExporting ? 'Rendering...' : 'Start Render & Export'}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
