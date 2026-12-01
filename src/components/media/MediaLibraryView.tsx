import React, { useState, useEffect } from 'react';
import { useStudio } from '../../context/StudioContext';
import { ApiService } from '../../services/api';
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
  CheckCircle2,
  Search,
  Sparkles
} from 'lucide-react';

export const MediaLibraryView: React.FC = () => {
  const { activeProject, updateActiveProject, setCurrentView, showToast } = useStudio();

  const [activeTab, setActiveTab] = useState<'audio' | 'sfx' | 'uploads' | 'stock'>('audio');
  const [audioTracks, setAudioTracks] = useState<any[]>([]);
  const [sfxList, setSfxList] = useState<any[]>([]);
  const [playingAudioId, setPlayingAudioId] = useState<string | null>(null);
  const [audioElement, setAudioElement] = useState<HTMLAudioElement | null>(null);
  const [searchQuery, setSearchQuery] = useState('');

  // Upload simulation state
  const [uploadedFiles, setUploadedFiles] = useState<any[]>([
    {
      id: 'up-1',
      name: 'Cyberpunk_Character_Concept.png',
      type: 'image',
      size: '2.4 MB',
      url: 'https://images.unsplash.com/photo-1578632767115-351597cf2477?auto=format&fit=crop&w=1200&q=80'
    },
    {
      id: 'up-2',
      name: 'Neo_Tokyo_Rain_Atmosphere.mp4',
      type: 'video',
      size: '14.8 MB',
      url: 'https://images.unsplash.com/photo-1508739773434-c26b3d09e071?auto=format&fit=crop&w=1200&q=80'
    }
  ]);

  useEffect(() => {
    const loadMedia = async () => {
      const data = await ApiService.getAudioAssets();
      setAudioTracks(data.tracks || []);
      setSfxList(data.sfx || []);
    };
    loadMedia();

    return () => {
      if (audioElement) audioElement.pause();
    };
  }, []);

  const handlePlayAudio = (id: string, url: string) => {
    if (playingAudioId === id) {
      if (audioElement) {
        audioElement.pause();
      }
      setPlayingAudioId(null);
      return;
    }

    if (audioElement) audioElement.pause();

    const audio = new Audio(url);
    audio.play().catch(() => showToast('Playing simulated audio track', 'info'));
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

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    const file = files[0];
    const newUpload = {
      id: 'up-' + Date.now(),
      name: file.name,
      type: file.type.startsWith('video')
        ? 'video'
        : file.type.startsWith('audio')
        ? 'audio'
        : 'image',
      size: `${(file.size / (1024 * 1024)).toFixed(1)} MB`,
      url: URL.createObjectURL(file)
    };

    setUploadedFiles(prev => [newUpload, ...prev]);
    showToast(`Uploaded "${file.name}"`, 'success');
  };

  return (
    <div className="flex-1 overflow-y-auto bg-studio-950 light:bg-slate-100 p-6 space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-white/10 pb-4">
        <div>
          <h1 className="text-xl font-bold text-white light:text-slate-900 flex items-center gap-2">
            <FolderOpen className="w-5 h-5 text-brand-cyan" />
            <span>Studio Media & Audio Library</span>
          </h1>
          <p className="text-xs text-slate-400 light:text-slate-600 mt-1">
            Access licensed background soundtracks, cinematic sound effects, and user uploads.
          </p>
        </div>

        {/* Upload Trigger Button */}
        <div>
          <label className="flex items-center gap-2 px-4 py-2 rounded-xl bg-brand-600 hover:bg-brand-500 text-white font-bold text-xs cursor-pointer shadow-lg shadow-brand-600/20 transition-all active:scale-95">
            <Upload className="w-4 h-4" />
            <span>Upload Media</span>
            <input
              type="file"
              accept="video/*,audio/*,image/*,.srt,.vtt"
              onChange={handleFileUpload}
              className="hidden"
            />
          </label>
        </div>
      </div>

      {/* Tabs & Search */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center bg-studio-900 light:bg-white p-1 rounded-lg border border-white/10 text-xs">
          <button
            onClick={() => setActiveTab('audio')}
            className={`px-3 py-1.5 rounded-md font-medium transition-colors ${
              activeTab === 'audio' ? 'bg-brand-600 text-white' : 'text-slate-400 hover:text-white'
            }`}
          >
            Soundtracks & Music ({audioTracks.length})
          </button>
          <button
            onClick={() => setActiveTab('sfx')}
            className={`px-3 py-1.5 rounded-md font-medium transition-colors ${
              activeTab === 'sfx' ? 'bg-brand-600 text-white' : 'text-slate-400 hover:text-white'
            }`}
          >
            Sound Effects ({sfxList.length})
          </button>
          <button
            onClick={() => setActiveTab('uploads')}
            className={`px-3 py-1.5 rounded-md font-medium transition-colors ${
              activeTab === 'uploads' ? 'bg-brand-600 text-white' : 'text-slate-400 hover:text-white'
            }`}
          >
            My Uploads ({uploadedFiles.length})
          </button>
        </div>

        {/* Search */}
        <div className="relative">
          <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Search audio, tags or genre..."
            value={searchQuery}
            onChange={e => setSearchQuery(e.target.value)}
            className="pl-8 pr-3 py-1.5 rounded-lg bg-studio-900 light:bg-white border border-white/10 text-xs text-white light:text-slate-900 placeholder:text-slate-500 w-56 focus:outline-none focus:border-brand-500"
          />
        </div>
      </div>

      {/* Tab 1: Music Catalog */}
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

                  {/* Tags & Commercial Licensing (Section 12) */}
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

      {/* Tab 2: SFX Library */}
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

      {/* Tab 3: Uploads */}
      {activeTab === 'uploads' && (
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
          {uploadedFiles.map(file => (
            <div
              key={file.id}
              className="p-3 rounded-xl bg-studio-900 light:bg-white border border-white/10 flex items-center justify-between"
            >
              <div className="flex items-center gap-2.5 truncate">
                <div className="w-8 h-8 rounded-lg bg-studio-800 flex items-center justify-center text-slate-400 shrink-0">
                  {file.type === 'video' ? (
                    <Film className="w-4 h-4 text-brand-violet" />
                  ) : file.type === 'audio' ? (
                    <Music className="w-4 h-4 text-brand-cyan" />
                  ) : (
                    <ImageIcon className="w-4 h-4 text-emerald-400" />
                  )}
                </div>
                <div className="truncate text-xs">
                  <div className="font-bold text-white light:text-slate-900 truncate">
                    {file.name}
                  </div>
                  <div className="text-[10px] text-slate-400 font-mono">{file.size}</div>
                </div>
              </div>

              <button
                onClick={() => showToast(`Loaded ${file.name}`, 'success')}
                className="p-1.5 rounded-lg bg-studio-800 hover:bg-brand-600 text-slate-300 hover:text-white transition-colors"
              >
                <Plus className="w-4 h-4" />
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
