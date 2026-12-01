import React, { useState, useEffect } from 'react';
import { useStudio } from '../../context/StudioContext';
import { ApiService } from '../../services/api';
import { MediaAsset } from '../../types';
import { formatBytes, formatDuration } from '../../utils/media';
import {
  FolderOpen,
  Music,
  Volume2,
  Film,
  Image as ImageIcon,
  Upload,
  Play,
  Pause,
  Plus,
  ShieldCheck,
  Search,
  Trash2,
  Eye,
  AlertCircle,
  Loader2,
  Clock,
  Maximize2,
  X
} from 'lucide-react';

export const MediaLibraryView: React.FC = () => {
  const {
    activeProject,
    mediaAssets,
    mediaLoading,
    uploadMediaFiles,
    deleteMediaAsset,
    addMediaAssetToTimeline,
    updateActiveProject,
    setCurrentView,
    showToast
  } = useStudio();

  const [activeTab, setActiveTab] = useState<'uploads' | 'audio' | 'sfx'>('uploads');
  const [typeFilter, setTypeFilter] = useState<'all' | 'video' | 'audio' | 'image'>('all');
  const [audioTracks, setAudioTracks] = useState<any[]>([]);
  const [sfxList, setSfxList] = useState<any[]>([]);
  const [playingAudioId, setPlayingAudioId] = useState<string | null>(null);
  const [audioElement, setAudioElement] = useState<HTMLAudioElement | null>(null);
  const [searchQuery, setSearchQuery] = useState('');

  // Upload states
  const [isDraggingOver, setIsDraggingOver] = useState(false);
  const [uploadState, setUploadState] = useState<{
    active: boolean;
    fileName: string;
    progress: number;
  } | null>(null);
  const [uploadError, setUploadError] = useState<string | null>(null);

  // Preview Modal
  const [previewAsset, setPreviewAsset] = useState<MediaAsset | null>(null);

  useEffect(() => {
    const loadAudio = async () => {
      const data = await ApiService.getAudioAssets();
      setAudioTracks(data.tracks || []);
      setSfxList(data.sfx || []);
    };
    loadAudio();

    return () => {
      if (audioElement) audioElement.pause();
    };
  }, []);

  const handlePlayAudio = (id: string, url: string) => {
    if (playingAudioId === id) {
      if (audioElement) audioElement.pause();
      setPlayingAudioId(null);
      return;
    }

    if (audioElement) audioElement.pause();
    const audio = new Audio(url);
    audio.play().catch(() => showToast('Unable to play audio stream', 'error'));
    audio.onended = () => setPlayingAudioId(null);
    setAudioElement(audio);
    setPlayingAudioId(id);
  };

  const handleAddAudioToProject = (trackItem: any) => {
    if (!activeProject) return;

    const audioTrack = activeProject.tracks.find(t => t.type === 'audio') || activeProject.tracks[0];
    if (audioTrack) {
      const newClip = {
        id: 'clip-audio-' + Date.now(),
        title: trackItem.title,
        start: 0,
        duration: trackItem.duration || 20,
        sourceStart: 0,
        mediaUrl: trackItem.url || '',
        mediaType: 'audio' as const,
        volume: 0.5,
        speed: 1,
        opacity: 1,
        rotation: 0,
        scale: 1
      };

      const newTracks = activeProject.tracks.map(t =>
        t.id === audioTrack.id ? { ...t, clips: [...t.clips, newClip] } : t
      );

      updateActiveProject({ tracks: newTracks }, `Added audio track: ${trackItem.title}`);
      showToast(`Added "${trackItem.title}" to audio track!`, 'success');
      setCurrentView('editor');
    }
  };

  const processFilesUpload = async (files: FileList | File[]) => {
    if (!files || files.length === 0) return;
    setUploadError(null);
    setActiveTab('uploads');

    try {
      await uploadMediaFiles(files, (fileName, percent) => {
        setUploadState({ active: true, fileName, progress: percent });
      });
    } catch (err: any) {
      setUploadError(err.message || 'Upload failed.');
    } finally {
      setUploadState(null);
    }
  };

  const handleFileInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      processFilesUpload(e.target.files);
      e.target.value = '';
    }
  };

  const handleDropZone = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDraggingOver(false);
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      processFilesUpload(e.dataTransfer.files);
    }
  };

  const filteredUploaded = mediaAssets.filter(asset => {
    const matchesType = typeFilter === 'all' || asset.type === typeFilter;
    const matchesSearch =
      asset.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      asset.extension.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesType && matchesSearch;
  });

  return (
    <div className="flex-1 overflow-y-auto bg-studio-950 light:bg-slate-100 p-6 space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-white/10 light:border-slate-200 pb-4">
        <div>
          <h1 className="text-xl font-bold text-white light:text-slate-900 flex items-center gap-2">
            <FolderOpen className="w-5 h-5 text-brand-cyan" />
            <span>Studio Media & Audio Library</span>
          </h1>
          <p className="text-xs text-slate-400 light:text-slate-600 mt-1">
            Upload real MP4, MOV, WEBM, MP3, WAV, PNG & JPG assets, preview them, and arrange onto your timeline.
          </p>
        </div>

        {/* Upload Trigger Button */}
        <div>
          <label className="flex items-center gap-2 px-4 py-2 rounded-xl bg-brand-600 hover:bg-brand-500 text-white font-bold text-xs cursor-pointer shadow-lg shadow-brand-600/20 transition-all active:scale-95">
            <Upload className="w-4 h-4" />
            <span>Upload Media Files</span>
            <input
              type="file"
              multiple
              accept=".mp4,.mov,.webm,.mp3,.wav,.png,.jpg,.jpeg,video/mp4,video/quicktime,video/webm,audio/mpeg,audio/wav,image/png,image/jpeg"
              onChange={handleFileInputChange}
              className="hidden"
            />
          </label>
        </div>
      </div>

      {/* Drag & Drop Upload Zone */}
      <div
        onDragOver={e => {
          e.preventDefault();
          setIsDraggingOver(true);
        }}
        onDragLeave={() => setIsDraggingOver(false)}
        onDrop={handleDropZone}
        className={`rounded-xl border-2 border-dashed p-5 transition-all text-center ${
          isDraggingOver
            ? 'border-brand-cyan bg-brand-cyan/10'
            : 'border-white/10 light:border-slate-300 bg-studio-900/50 light:bg-white/60 hover:border-brand-500/40'
        }`}
      >
        <div className="flex flex-col sm:flex-row items-center justify-center gap-3 text-xs">
          <div className="w-9 h-9 rounded-lg bg-brand-500/15 text-brand-400 flex items-center justify-center">
            <Upload className="w-4 h-4" />
          </div>
          <div className="text-left">
            <div className="font-semibold text-slate-200 light:text-slate-800">
              Drag and drop video, audio, or image files here
            </div>
            <div className="text-[11px] text-slate-400">
              Supported: MP4, MOV, WEBM, MP3, WAV, PNG, JPG (Max 200 MB per file • Persisted on server)
            </div>
          </div>
        </div>

        {/* Real Upload Progress */}
        {uploadState && (
          <div className="mt-4 max-w-md mx-auto space-y-1.5 text-left">
            <div className="flex justify-between text-[11px] font-mono">
              <span className="text-slate-300 light:text-slate-700 truncate max-w-[260px]">
                Uploading {uploadState.fileName}...
              </span>
              <span className="text-brand-cyan font-bold">{uploadState.progress}%</span>
            </div>
            <div className="w-full h-1.5 bg-studio-800 light:bg-slate-200 rounded-full overflow-hidden">
              <div
                className="h-full bg-gradient-to-r from-brand-violet to-brand-cyan transition-all duration-150"
                style={{ width: `${uploadState.progress}%` }}
              />
            </div>
          </div>
        )}

        {/* Validation / Upload Error */}
        {uploadError && (
          <div className="mt-3 max-w-lg mx-auto p-2.5 rounded-lg bg-rose-500/10 border border-rose-500/30 text-rose-400 text-xs flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-left">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{uploadError}</span>
            </div>
            <button onClick={() => setUploadError(null)} className="text-rose-300 hover:text-white">
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}
      </div>

      {/* Tabs & Search */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center bg-studio-900 light:bg-white p-1 rounded-lg border border-white/10 light:border-slate-200 text-xs">
          <button
            onClick={() => setActiveTab('uploads')}
            className={`px-3 py-1.5 rounded-md font-medium transition-colors ${
              activeTab === 'uploads' ? 'bg-brand-600 text-white' : 'text-slate-400 hover:text-white light:hover:text-slate-900'
            }`}
          >
            Uploaded Media ({mediaAssets.length})
          </button>
          <button
            onClick={() => setActiveTab('audio')}
            className={`px-3 py-1.5 rounded-md font-medium transition-colors ${
              activeTab === 'audio' ? 'bg-brand-600 text-white' : 'text-slate-400 hover:text-white light:hover:text-slate-900'
            }`}
          >
            Soundtracks & Music ({audioTracks.length})
          </button>
          <button
            onClick={() => setActiveTab('sfx')}
            className={`px-3 py-1.5 rounded-md font-medium transition-colors ${
              activeTab === 'sfx' ? 'bg-brand-600 text-white' : 'text-slate-400 hover:text-white light:hover:text-slate-900'
            }`}
          >
            Sound Effects ({sfxList.length})
          </button>
        </div>

        <div className="flex items-center gap-2">
          {activeTab === 'uploads' && (
            <select
              value={typeFilter}
              onChange={e => setTypeFilter(e.target.value as any)}
              className="py-1.5 px-2.5 rounded-lg bg-studio-900 light:bg-white border border-white/10 light:border-slate-200 text-xs text-slate-300 light:text-slate-700"
            >
              <option value="all">All Types</option>
              <option value="video">Videos</option>
              <option value="image">Images</option>
              <option value="audio">Audio</option>
            </select>
          )}

          {/* Search */}
          <div className="relative">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Search media..."
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
              className="pl-8 pr-3 py-1.5 rounded-lg bg-studio-900 light:bg-white border border-white/10 light:border-slate-200 text-xs text-white light:text-slate-900 placeholder:text-slate-500 w-52 focus:outline-none focus:border-brand-500"
            />
          </div>
        </div>
      </div>

      {/* Tab 1: Uploaded Media Assets */}
      {activeTab === 'uploads' && (
        <>
          {mediaLoading ? (
            <div className="p-12 flex items-center justify-center gap-2 text-xs text-slate-400">
              <Loader2 className="w-4 h-4 animate-spin text-brand-violet" />
              <span>Loading uploaded media library...</span>
            </div>
          ) : filteredUploaded.length === 0 ? (
            <div className="p-14 text-center rounded-2xl border border-dashed border-white/10 light:border-slate-300 bg-studio-900/40 light:bg-white/40">
              <FolderOpen className="w-10 h-10 text-slate-600 mx-auto mb-2" />
              <h3 className="text-sm font-semibold text-slate-300 light:text-slate-700">
                No uploaded media yet
              </h3>
              <p className="text-xs text-slate-500 mt-1">
                Upload MP4, MOV, WEBM videos, MP3/WAV audio, or PNG/JPG images above to use them in the Video Editor.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
              {filteredUploaded.map(asset => (
                <div
                  key={asset.id}
                  className="rounded-xl overflow-hidden bg-studio-900 light:bg-white border border-white/10 light:border-slate-200 hover:border-brand-500/40 transition-all shadow-md flex flex-col justify-between group"
                >
                  {/* Visual Thumbnail / Preview */}
                  <div
                    onClick={() => setPreviewAsset(asset)}
                    className="relative aspect-video bg-studio-950 overflow-hidden cursor-pointer flex items-center justify-center"
                  >
                    {asset.type === 'image' && (
                      <img src={asset.url} alt={asset.name} className="w-full h-full object-cover" />
                    )}
                    {asset.type === 'video' && (
                      <video
                        src={asset.url}
                        muted
                        preload="metadata"
                        className="w-full h-full object-cover"
                      />
                    )}
                    {asset.type === 'audio' && (
                      <div className="flex flex-col items-center justify-center text-brand-cyan gap-1.5">
                        <div className="w-11 h-11 rounded-full bg-brand-cyan/15 border border-brand-cyan/30 flex items-center justify-center">
                          <Music className="w-5 h-5" />
                        </div>
                        <span className="text-[10px] font-mono text-slate-400">AUDIO TRACK</span>
                      </div>
                    )}

                    {/* Hover Preview Overlay */}
                    <div className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                      <div className="px-3 py-1.5 rounded-lg bg-studio-900/90 text-white text-[11px] font-semibold flex items-center gap-1.5 border border-white/15">
                        <Eye className="w-3.5 h-3.5 text-brand-cyan" />
                        <span>Preview</span>
                      </div>
                    </div>

                    {/* Type & Format Badge */}
                    <div className="absolute top-2 left-2 flex items-center gap-1">
                      <span className="px-1.5 py-0.5 rounded text-[10px] font-mono font-bold bg-black/80 text-brand-300 border border-white/10">
                        {asset.extension}
                      </span>
                      <span className="px-1.5 py-0.5 rounded text-[10px] font-mono capitalize bg-black/80 text-slate-200">
                        {asset.type}
                      </span>
                    </div>

                    {asset.duration && (
                      <div className="absolute bottom-2 right-2 px-1.5 py-0.5 rounded text-[10px] font-mono font-bold bg-black/85 text-white flex items-center gap-1">
                        <Clock className="w-2.5 h-2.5 text-brand-cyan" />
                        <span>{formatDuration(asset.duration)}</span>
                      </div>
                    )}
                  </div>

                  {/* Metadata & Actions */}
                  <div className="p-3.5 space-y-2.5">
                    <div>
                      <h4
                        className="text-xs font-bold text-white light:text-slate-900 truncate"
                        title={asset.name}
                      >
                        {asset.name}
                      </h4>
                      <div className="flex items-center justify-between text-[10px] text-slate-400 font-mono mt-1">
                        <span>{formatBytes(asset.size)}</span>
                        <span>
                          {asset.width && asset.height
                            ? `${asset.width}×${asset.height}`
                            : asset.duration
                            ? formatDuration(asset.duration)
                            : asset.mimeType}
                        </span>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 pt-2 border-t border-white/5 light:border-slate-100">
                      <button
                        onClick={() => {
                          addMediaAssetToTimeline(asset);
                          setCurrentView('editor');
                        }}
                        className="flex-1 py-1.5 px-2.5 rounded-lg bg-brand-600 hover:bg-brand-500 text-white text-[11px] font-semibold flex items-center justify-center gap-1 transition-colors"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        <span>Add to Timeline</span>
                      </button>

                      <button
                        onClick={() => deleteMediaAsset(asset.id)}
                        title="Delete Media File"
                        className="p-1.5 rounded-lg bg-studio-800 light:bg-slate-100 hover:bg-rose-500/20 text-slate-400 hover:text-rose-400 transition-colors"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </>
      )}

      {/* Tab 2: Music Catalog */}
      {activeTab === 'audio' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {audioTracks
            .filter(
              t =>
                t.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
                t.category.toLowerCase().includes(searchQuery.toLowerCase()) ||
                t.tags.some((tag: string) => tag.toLowerCase().includes(searchQuery.toLowerCase()))
            )
            .map(track => {
              const isPlayingThis = playingAudioId === track.id;
              return (
                <div
                  key={track.id}
                  className="p-4 rounded-xl bg-studio-900 light:bg-white border border-white/10 light:border-slate-200 flex flex-col justify-between space-y-3 hover:border-brand-500/40 transition-colors shadow-md"
                >
                  <div className="flex items-start justify-between">
                    <div className="flex items-center gap-3">
                      <button
                        onClick={() => handlePlayAudio(track.id, track.url)}
                        className={`w-10 h-10 rounded-full flex items-center justify-center text-white transition-transform active:scale-95 shadow-md ${
                          isPlayingThis ? 'bg-cyan-500 animate-pulse' : 'bg-brand-600 hover:bg-brand-500'
                        }`}
                      >
                        {isPlayingThis ? (
                          <Pause className="w-4 h-4 fill-current" />
                        ) : (
                          <Play className="w-4 h-4 ml-0.5 fill-current" />
                        )}
                      </button>

                      <div>
                        <h4 className="text-xs font-bold text-white light:text-slate-900">
                          {track.title}
                        </h4>
                        <span className="text-[11px] text-slate-400">
                          {track.artist} • {track.category}
                        </span>
                      </div>
                    </div>

                    <span className="text-[10px] font-mono font-bold text-slate-400 px-2 py-0.5 rounded bg-studio-800 light:bg-slate-100">
                      {track.bpm} BPM • {track.duration}s
                    </span>
                  </div>

                  <div className="flex items-center justify-between text-[10px] pt-2 border-t border-white/5 light:border-slate-100">
                    <div className="flex items-center gap-1.5 text-emerald-400">
                      <ShieldCheck className="w-3.5 h-3.5" />
                      <span>{track.license}</span>
                    </div>

                    <button
                      onClick={() => handleAddAudioToProject(track)}
                      className="px-2.5 py-1 rounded-lg bg-studio-800 hover:bg-brand-cyan hover:text-black text-slate-300 font-semibold text-[11px] transition-colors flex items-center gap-1"
                    >
                      <Plus className="w-3 h-3" />
                      <span>Add to Audio Track</span>
                    </button>
                  </div>
                </div>
              );
            })}
        </div>
      )}

      {/* Tab 3: SFX Library */}
      {activeTab === 'sfx' && (
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-3">
          {sfxList.map(sfx => (
            <div
              key={sfx.id}
              onClick={() => showToast(`Auditioning SFX: ${sfx.title}`, 'info')}
              className="p-3 rounded-xl bg-studio-900 light:bg-white border border-white/10 hover:border-brand-violet cursor-pointer transition-all flex flex-col justify-between text-left group"
            >
              <div>
                <div className="w-8 h-8 rounded-lg bg-brand-violet/20 text-brand-violet flex items-center justify-center mb-2 group-hover:scale-105 transition-transform">
                  <Volume2 className="w-4 h-4" />
                </div>
                <div className="text-xs font-bold text-white light:text-slate-900 truncate">
                  {sfx.title}
                </div>
                <div className="text-[10px] text-slate-400">{sfx.category}</div>
              </div>
              <div className="text-[10px] font-mono text-slate-500 mt-2">{sfx.duration}s</div>
            </div>
          ))}
        </div>
      )}

      {/* Real Media Preview Modal */}
      {previewAsset && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-4">
          <div className="w-full max-w-2xl rounded-2xl bg-studio-900 light:bg-white border border-white/10 light:border-slate-300 shadow-2xl overflow-hidden">
            <div className="px-5 py-3.5 border-b border-white/10 light:border-slate-200 flex items-center justify-between">
              <div className="truncate pr-4">
                <h3 className="text-xs font-bold text-white light:text-slate-900 truncate">
                  {previewAsset.name}
                </h3>
                <p className="text-[10px] font-mono text-slate-400 mt-0.5">
                  {previewAsset.extension} • {formatBytes(previewAsset.size)}
                  {previewAsset.duration ? ` • ${formatDuration(previewAsset.duration)}` : ''}
                  {previewAsset.width && previewAsset.height
                    ? ` • ${previewAsset.width}×${previewAsset.height}`
                    : ''}
                </p>
              </div>
              <button
                onClick={() => setPreviewAsset(null)}
                className="p-1.5 rounded-lg bg-studio-800 light:bg-slate-100 text-slate-400 hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 bg-studio-950 flex items-center justify-center min-h-[280px] max-h-[65vh]">
              {previewAsset.type === 'video' && (
                <video
                  src={previewAsset.url}
                  controls
                  autoPlay
                  className="max-w-full max-h-[55vh] rounded-lg"
                />
              )}
              {previewAsset.type === 'image' && (
                <img
                  src={previewAsset.url}
                  alt={previewAsset.name}
                  className="max-w-full max-h-[55vh] object-contain rounded-lg"
                />
              )}
              {previewAsset.type === 'audio' && (
                <div className="w-full max-w-md p-6 rounded-xl bg-studio-900 border border-white/10 text-center space-y-4">
                  <div className="w-14 h-14 mx-auto rounded-full bg-brand-cyan/15 text-brand-cyan flex items-center justify-center">
                    <Music className="w-7 h-7" />
                  </div>
                  <div className="text-xs font-semibold text-white">{previewAsset.name}</div>
                  <audio src={previewAsset.url} controls autoPlay className="w-full" />
                </div>
              )}
            </div>

            <div className="px-5 py-3 border-t border-white/10 light:border-slate-200 flex justify-end gap-2">
              <button
                onClick={() => setPreviewAsset(null)}
                className="px-4 py-1.5 rounded-lg bg-studio-800 light:bg-slate-200 text-xs font-semibold text-slate-300 light:text-slate-700"
              >
                Close
              </button>
              <button
                onClick={() => {
                  addMediaAssetToTimeline(previewAsset);
                  setPreviewAsset(null);
                  setCurrentView('editor');
                }}
                className="px-4 py-1.5 rounded-lg bg-brand-600 hover:bg-brand-500 text-white text-xs font-bold flex items-center gap-1.5"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add to Timeline</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
