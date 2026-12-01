import React, { useState } from 'react';
import { useStudio } from '../../context/StudioContext';
import { MediaAsset } from '../../types';
import { formatBytes, formatDuration } from '../../utils/media';
import {
  FolderOpen,
  Upload,
  Film,
  Music,
  Image as ImageIcon,
  Plus,
  Trash2,
  GripVertical,
  AlertCircle,
  Loader2,
  X
} from 'lucide-react';

export const EditorMediaBin: React.FC = () => {
  const {
    mediaAssets,
    mediaLoading,
    uploadMediaFiles,
    deleteMediaAsset,
    addMediaAssetToTimeline,
    currentTime
  } = useStudio();

  const [filter, setFilter] = useState<'all' | 'video' | 'audio' | 'image'>('all');
  const [uploadProgress, setUploadProgress] = useState<{ fileName: string; percent: number } | null>(null);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [isDraggingUpload, setIsDraggingUpload] = useState(false);

  const handleFiles = async (files: FileList | File[]) => {
    if (!files || files.length === 0) return;
    setUploadError(null);
    try {
      await uploadMediaFiles(files, (fileName, percent) => {
        setUploadProgress({ fileName, percent });
      });
    } catch (err: any) {
      setUploadError(err.message || 'Upload failed');
    } finally {
      setUploadProgress(null);
    }
  };

  const handleDragStart = (e: React.DragEvent<HTMLDivElement>, asset: MediaAsset) => {
    e.dataTransfer.setData('application/x-cinepulse-media', JSON.stringify(asset));
    e.dataTransfer.effectAllowed = 'copy';
  };

  const visibleAssets = mediaAssets.filter(a => filter === 'all' || a.type === filter);

  return (
    <div
      onDragOver={e => {
        if (e.dataTransfer.types.includes('Files')) {
          e.preventDefault();
          setIsDraggingUpload(true);
        }
      }}
      onDragLeave={() => setIsDraggingUpload(false)}
      onDrop={e => {
        if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
          e.preventDefault();
          e.stopPropagation();
          setIsDraggingUpload(false);
          handleFiles(e.dataTransfer.files);
        }
      }}
      className={`w-72 border-r border-white/10 light:border-slate-200 bg-studio-900/95 light:bg-white flex flex-col overflow-hidden select-none rounded-xl transition-colors ${
        isDraggingUpload ? 'ring-2 ring-brand-cyan bg-brand-cyan/5' : ''
      }`}
    >
      {/* Header */}
      <div className="h-10 px-3 border-b border-white/10 light:border-slate-200 flex items-center justify-between bg-studio-950/60 light:bg-slate-50">
        <div className="flex items-center gap-1.5 text-xs font-bold text-slate-200 light:text-slate-800">
          <FolderOpen className="w-3.5 h-3.5 text-brand-cyan" />
          <span>Media Bin</span>
          <span className="text-[10px] font-mono text-slate-500">({mediaAssets.length})</span>
        </div>

        <label className="px-2 py-1 rounded-md bg-brand-600 hover:bg-brand-500 text-white text-[10px] font-bold cursor-pointer flex items-center gap-1 transition-colors">
          <Upload className="w-3 h-3" />
          <span>Upload</span>
          <input
            type="file"
            multiple
            accept=".mp4,.mov,.webm,.mp3,.wav,.png,.jpg,.jpeg,video/mp4,video/quicktime,video/webm,audio/mpeg,audio/wav,image/png,image/jpeg"
            onChange={e => {
              if (e.target.files) handleFiles(e.target.files);
              e.target.value = '';
            }}
            className="hidden"
          />
        </label>
      </div>

      {/* Type Filter Pills */}
      <div className="px-2.5 py-2 border-b border-white/5 light:border-slate-100 flex items-center gap-1 text-[10px]">
        {(['all', 'video', 'image', 'audio'] as const).map(t => (
          <button
            key={t}
            onClick={() => setFilter(t)}
            className={`px-2 py-1 rounded font-semibold capitalize transition-colors ${
              filter === t
                ? 'bg-brand-500/20 text-brand-300 light:text-brand-600 border border-brand-500/30'
                : 'text-slate-400 hover:text-white light:hover:text-slate-800'
            }`}
          >
            {t}
          </button>
        ))}
      </div>

      {/* Upload Progress / Error */}
      {uploadProgress && (
        <div className="px-3 py-2 bg-studio-850 light:bg-slate-100 border-b border-white/10 space-y-1">
          <div className="flex justify-between text-[10px] font-mono">
            <span className="text-slate-300 light:text-slate-700 truncate max-w-[160px]">
              {uploadProgress.fileName}
            </span>
            <span className="text-brand-cyan font-bold">{uploadProgress.percent}%</span>
          </div>
          <div className="w-full h-1 bg-studio-700 rounded-full overflow-hidden">
            <div
              className="h-full bg-brand-cyan transition-all"
              style={{ width: `${uploadProgress.percent}%` }}
            />
          </div>
        </div>
      )}

      {uploadError && (
        <div className="mx-2 mt-2 p-2 rounded-lg bg-rose-500/10 border border-rose-500/30 text-rose-400 text-[10px] flex items-start justify-between gap-1.5">
          <div className="flex items-start gap-1.5">
            <AlertCircle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
            <span>{uploadError}</span>
          </div>
          <button onClick={() => setUploadError(null)}>
            <X className="w-3 h-3" />
          </button>
        </div>
      )}

      {/* Draggable Asset List */}
      <div className="flex-1 overflow-y-auto p-2 space-y-2">
        {mediaLoading ? (
          <div className="py-8 flex items-center justify-center gap-1.5 text-[11px] text-slate-400">
            <Loader2 className="w-3.5 h-3.5 animate-spin text-brand-violet" />
            <span>Loading...</span>
          </div>
        ) : visibleAssets.length === 0 ? (
          <div className="py-8 px-3 text-center text-[11px] text-slate-500 space-y-2 border border-dashed border-white/10 light:border-slate-300 rounded-lg">
            <Upload className="w-6 h-6 mx-auto opacity-40" />
            <p>Drop MP4, MOV, WEBM, MP3, WAV, PNG, or JPG files here or click Upload.</p>
          </div>
        ) : (
          visibleAssets.map(asset => (
            <div
              key={asset.id}
              draggable
              onDragStart={e => handleDragStart(e, asset)}
              title="Drag onto any timeline track or click + to add at playhead"
              className="p-2 rounded-lg bg-studio-850 light:bg-slate-50 border border-white/5 light:border-slate-200 hover:border-brand-500/50 cursor-grab active:cursor-grabbing flex items-center gap-2 group transition-all"
            >
              <GripVertical className="w-3.5 h-3.5 text-slate-600 shrink-0" />

              {/* Mini Preview */}
              <div className="w-12 h-9 rounded bg-studio-950 overflow-hidden shrink-0 flex items-center justify-center border border-white/10">
                {asset.type === 'image' && (
                  <img src={asset.url} alt={asset.name} className="w-full h-full object-cover" />
                )}
                {asset.type === 'video' && (
                  <video src={asset.url} muted preload="metadata" className="w-full h-full object-cover" />
                )}
                {asset.type === 'audio' && <Music className="w-4 h-4 text-brand-cyan" />}
              </div>

              {/* Info */}
              <div className="flex-1 min-w-0">
                <div className="text-[11px] font-semibold text-slate-100 light:text-slate-900 truncate">
                  {asset.name}
                </div>
                <div className="text-[9px] font-mono text-slate-400 flex items-center gap-1.5 mt-0.5">
                  <span className="text-brand-400">{asset.extension}</span>
                  <span>•</span>
                  <span>{asset.duration ? formatDuration(asset.duration) : formatBytes(asset.size)}</span>
                </div>
              </div>

              {/* Quick Actions */}
              <div className="flex items-center gap-0.5 opacity-80 group-hover:opacity-100">
                <button
                  onClick={() => addMediaAssetToTimeline(asset, undefined, currentTime)}
                  title="Insert at Playhead"
                  className="p-1 rounded bg-brand-600/20 hover:bg-brand-600 text-brand-300 hover:text-white transition-colors"
                >
                  <Plus className="w-3.5 h-3.5" />
                </button>
                <button
                  onClick={() => deleteMediaAsset(asset.id)}
                  title="Delete Asset"
                  className="p-1 rounded hover:bg-rose-500/20 text-slate-500 hover:text-rose-400 transition-colors"
                >
                  <Trash2 className="w-3 h-3" />
                </button>
              </div>
            </div>
          ))
        )}
      </div>

      {/* Hint Footer */}
      <div className="px-3 py-1.5 border-t border-white/5 light:border-slate-200 text-[10px] text-slate-500 text-center">
        Drag items onto timeline tracks below
      </div>
    </div>
  );
};
