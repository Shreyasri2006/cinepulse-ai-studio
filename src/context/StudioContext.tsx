import React, { createContext, useContext, useState, useEffect, useRef } from 'react';
import { Project, StudioView, VideoStyleOption, VoiceProfile, TimelineClip, MediaAsset, TimelineTrack } from '../types';
import { ApiService } from '../services/api';
import { validateMediaFile, extractMediaMetadata } from '../utils/media';
import { useAuth } from './AuthContext';

interface Toast {
  id: string;
  message: string;
  type: 'success' | 'info' | 'error';
}

interface StudioContextType {
  currentView: StudioView;
  setCurrentView: (view: StudioView) => void;
  projects: Project[];
  activeProject: Project | null;
  styles: VideoStyleOption[];
  voices: VoiceProfile[];
  mediaAssets: MediaAsset[];
  mediaLoading: boolean;
  loading: boolean;
  toasts: Toast[];

  // Timeline & Playback
  currentTime: number;
  duration: number;
  isPlaying: boolean;
  zoom: number;
  selectedClipId: string | null;
  selectedTrackId: string | null;

  // Modals & Panels
  isAssistantOpen: boolean;
  setIsAssistantOpen: (open: boolean) => void;
  isExportOpen: boolean;
  setIsExportOpen: (open: boolean) => void;

  // Methods
  loadProjects: () => Promise<void>;
  selectProject: (id: string) => Promise<void>;
  createNewProject: (data?: Partial<Project>) => Promise<Project>;
  updateActiveProject: (updates: Partial<Project>, summary?: string) => Promise<void>;
  duplicateProject: (id: string) => Promise<void>;
  softDeleteProject: (id: string) => Promise<void>;
  restoreProject: (id: string) => Promise<void>;
  purgeProject: (id: string) => Promise<void>;
  emptyTrash: () => Promise<void>;

  // Timeline operations
  setCurrentTime: (time: number) => void;
  setIsPlaying: (playing: boolean) => void;
  setZoom: (zoom: number) => void;
  setSelectedClipId: (id: string | null) => void;
  setSelectedTrackId: (id: string | null) => void;
  addClipToTrack: (trackId: string, clip: Partial<TimelineClip>) => void;
  updateClip: (trackId: string, clipId: string, updates: Partial<TimelineClip>, persist?: boolean) => void;
  commitProjectTracks: (summary?: string) => Promise<void>;
  deleteClip: (trackId: string, clipId: string) => void;
  splitClip: (trackId: string, clipId: string, atTime: number) => void;

  // Media Library & Upload operations
  loadMediaAssets: () => Promise<void>;
  uploadMediaFiles: (
    files: FileList | File[],
    onProgress?: (fileName: string, percent: number) => void
  ) => Promise<MediaAsset[]>;
  deleteMediaAsset: (id: string) => Promise<void>;
  addMediaAssetToTimeline: (asset: MediaAsset, targetTrackId?: string, startTime?: number) => void;

  // Toast
  showToast: (message: string, type?: 'success' | 'info' | 'error') => void;
}

const StudioContext = createContext<StudioContextType | undefined>(undefined);

export const StudioProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [currentView, setCurrentView] = useState<StudioView>('dashboard');
  const [projects, setProjects] = useState<Project[]>([]);
  const [activeProject, setActiveProject] = useState<Project | null>(null);
  const [styles, setStyles] = useState<VideoStyleOption[]>([]);
  const [voices, setVoices] = useState<VoiceProfile[]>([]);
  const [mediaAssets, setMediaAssets] = useState<MediaAsset[]>([]);
  const [mediaLoading, setMediaLoading] = useState(false);
  const [loading, setLoading] = useState(true);
  const [toasts, setToasts] = useState<Toast[]>([]);
  const activeProjectRef = useRef<Project | null>(null);

  // Timeline Playhead
  const [currentTime, setCurrentTime] = useState<number>(0);
  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [zoom, setZoom] = useState<number>(60); // pixels per second
  const [selectedClipId, setSelectedClipId] = useState<string | null>(null);
  const [selectedTrackId, setSelectedTrackId] = useState<string | null>(null);

  // Modals
  const [isAssistantOpen, setIsAssistantOpen] = useState(false);
  const [isExportOpen, setIsExportOpen] = useState(false);

  // Calculate project total duration from clips
  const projectDuration = React.useMemo(() => {
    if (!activeProject || !activeProject.tracks) return 15;
    let maxEnd = 0;
    activeProject.tracks.forEach(track => {
      track.clips.forEach(clip => {
        const end = clip.start + clip.duration;
        if (end > maxEnd) maxEnd = end;
      });
    });
    return Math.max(maxEnd, activeProject.duration || 10);
  }, [activeProject]);

  const showToast = (message: string, type: 'success' | 'info' | 'error' = 'info') => {
    const id = Date.now().toString() + Math.random().toString(36).substring(2, 5);
    setToasts(prev => [...prev, { id, message, type }]);
    setTimeout(() => {
      setToasts(prev => prev.filter(t => t.id !== id));
    }, 3500);
  };

  const loadProjects = async () => {
    try {
      setLoading(true);
      const list = await ApiService.getProjects();
      setProjects(list);
      if (list.length > 0 && !activeProject) {
        setActiveProject(list[0]);
      }
    } catch (e) {
      console.error('Failed to load projects:', e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    activeProjectRef.current = activeProject;
  }, [activeProject]);

  const { user } = useAuth();

  const loadMediaAssets = async () => {
    try {
      setMediaLoading(true);
      const list = await ApiService.getUploadedMedia();
      setMediaAssets(list);
    } catch (e) {
      console.error('Failed to load media assets:', e);
    } finally {
      setMediaLoading(false);
    }
  };

  useEffect(() => {
    if (!user) {
      setProjects([]);
      setActiveProject(null);
      setMediaAssets([]);
      setLoading(false);
      return;
    }

    const initData = async () => {
      setLoading(true);
      try {
        const list = await ApiService.getProjects();
        setProjects(list);
        setActiveProject(list.length > 0 ? list[0] : null);
      } catch (e) {
        console.error('Failed to load projects:', e);
      } finally {
        setLoading(false);
      }
      const loadedStyles = await ApiService.getStyles();
      setStyles(loadedStyles);
      const loadedVoices = await ApiService.getVoices();
      setVoices(loadedVoices);
      await loadMediaAssets();
    };
    initData();
  }, [user?.id]);

  const selectProject = async (id: string) => {
    const proj = await ApiService.getProjectById(id);
    if (proj) {
      setActiveProject(proj);
      setCurrentTime(0);
      setIsPlaying(false);
      setSelectedClipId(null);
      showToast(`Switched to "${proj.title}"`, 'info');
    }
  };

  const createNewProject = async (data?: Partial<Project>): Promise<Project> => {
    const created = await ApiService.createProject(data || {});
    await loadProjects();
    setActiveProject(created);
    setCurrentTime(0);
    showToast(`Created new project: "${created.title}"`, 'success');
    return created;
  };

  const updateActiveProject = async (updates: Partial<Project>, summary?: string) => {
    if (!activeProject) return;
    const updated = await ApiService.updateProject(activeProject.id, updates, summary);
    if (updated) {
      setActiveProject(updated);
      setProjects(prev => prev.map(p => (p.id === updated.id ? updated : p)));
    }
  };

  const duplicateProject = async (id: string) => {
    const cloned = await ApiService.duplicateProject(id);
    if (cloned) {
      await loadProjects();
      setActiveProject(cloned);
      showToast(`Duplicated project: "${cloned.title}"`, 'success');
    }
  };

  const softDeleteProject = async (id: string) => {
    const ok = await ApiService.softDeleteProject(id);
    if (ok) {
      await loadProjects();
      if (activeProject?.id === id) {
        const remaining = projects.filter(p => p.id !== id && !p.isTrash);
        setActiveProject(remaining.length > 0 ? remaining[0] : null);
      }
      showToast('Project moved to Trash', 'info');
    }
  };

  const restoreProject = async (id: string) => {
    const ok = await ApiService.restoreProject(id);
    if (ok) {
      await loadProjects();
      showToast('Project restored from Trash', 'success');
    }
  };

  const purgeProject = async (id: string) => {
    const ok = await ApiService.purgeProject(id);
    if (ok) {
      await loadProjects();
      showToast('Project permanently deleted', 'info');
    }
  };

  const emptyTrash = async () => {
    const count = await ApiService.emptyTrash();
    await loadProjects();
    showToast(`Emptied trash (${count} projects removed)`, 'info');
  };

  // Timeline operations
  const addClipToTrack = (trackId: string, clipData: Partial<TimelineClip>) => {
    if (!activeProject) return;
    const track = activeProject.tracks.find(t => t.id === trackId);
    if (!track) return;

    const newClip: TimelineClip = {
      id: 'clip-' + Date.now() + '-' + Math.random().toString(36).substring(2, 5),
      title: clipData.title || 'New Clip',
      start: clipData.start ?? currentTime,
      duration: clipData.duration || 5,
      sourceStart: 0,
      mediaUrl: clipData.mediaUrl || 'https://images.unsplash.com/photo-1536440136628-849c177e76a1?auto=format&fit=crop&w=1200&q=80',
      mediaType: clipData.mediaType || 'video',
      volume: clipData.volume ?? 1,
      speed: clipData.speed ?? 1,
      opacity: clipData.opacity ?? 1,
      rotation: clipData.rotation ?? 0,
      scale: clipData.scale ?? 1,
      filter: clipData.filter,
      transitionIn: clipData.transitionIn,
      transitionOut: clipData.transitionOut,
      textOverlay: clipData.textOverlay,
      subtitleData: clipData.subtitleData
    };

    const newTracks = activeProject.tracks.map(t => {
      if (t.id === trackId) {
        return { ...t, clips: [...t.clips, newClip] };
      }
      return t;
    });

    updateActiveProject({ tracks: newTracks }, `Added clip "${newClip.title}" to ${track.name}`);
    setSelectedClipId(newClip.id);
    showToast(`Added clip: "${newClip.title}"`, 'success');
  };

  const updateClip = (
    trackId: string,
    clipId: string,
    updates: Partial<TimelineClip>,
    persist = true
  ) => {
    const current = activeProjectRef.current;
    if (!current) return;
    const newTracks = current.tracks.map(track => {
      if (track.id === trackId) {
        return {
          ...track,
          clips: track.clips.map(c => (c.id === clipId ? { ...c, ...updates } : c))
        };
      }
      return track;
    });
    const nextProj = { ...current, tracks: newTracks };
    activeProjectRef.current = nextProj;
    setActiveProject(nextProj);
    if (persist) {
      updateActiveProject({ tracks: newTracks });
    }
  };

  const commitProjectTracks = async (summary?: string) => {
    const current = activeProjectRef.current;
    if (!current) return;
    await updateActiveProject({ tracks: current.tracks }, summary);
  };

  const uploadMediaFiles = async (
    files: FileList | File[],
    onProgress?: (fileName: string, percent: number) => void
  ): Promise<MediaAsset[]> => {
    const fileArray = Array.from(files);
    const uploaded: MediaAsset[] = [];

    for (const file of fileArray) {
      const validation = validateMediaFile(file);
      if (!validation.valid || !validation.mediaType) {
        showToast(validation.error || `Invalid file: ${file.name}`, 'error');
        throw new Error(validation.error || `Invalid file: ${file.name}`);
      }

      const meta = await extractMediaMetadata(file, validation.mediaType);
      const asset = await ApiService.uploadMediaFile(file, meta, pct => {
        if (onProgress) onProgress(file.name, pct);
      });
      uploaded.push(asset);
      setMediaAssets(prev => [asset, ...prev.filter(m => m.id !== asset.id)]);
      showToast(`Uploaded "${asset.name}"`, 'success');
    }
    return uploaded;
  };

  const deleteMediaAsset = async (id: string) => {
    await ApiService.deleteMediaAsset(id);
    setMediaAssets(prev => prev.filter(m => m.id !== id));
    showToast('Media deleted from storage', 'info');
  };

  const addMediaAssetToTimeline = (
    asset: MediaAsset,
    targetTrackId?: string,
    startTime?: number
  ) => {
    const proj = activeProjectRef.current;
    if (!proj) {
      showToast('Please select or create a project first', 'error');
      return;
    }

    let tracks = [...proj.tracks];
    let track = targetTrackId ? tracks.find(t => t.id === targetTrackId) : undefined;

    if (!track) {
      if (asset.type === 'audio') {
        track = tracks.find(t => t.type === 'audio');
      } else if (asset.type === 'image') {
        track = tracks.find(t => t.type === 'image') || tracks.find(t => t.type === 'video');
      } else {
        track = tracks.find(t => t.type === 'video');
      }
    }

    if (!track) {
      const newTrack: TimelineTrack = {
        id: `track-${asset.type}-${Date.now()}`,
        name: `${asset.type.toUpperCase()} Track 1`,
        type: asset.type,
        color: asset.type === 'video' ? '#6366f1' : asset.type === 'audio' ? '#06b6d4' : '#a855f7',
        muted: false,
        locked: false,
        clips: []
      };
      tracks = [...tracks, newTrack];
      track = newTrack;
    }

    const clipDuration = asset.duration && asset.duration > 0 ? asset.duration : 5;
    const computedStart =
      startTime !== undefined
        ? Math.max(0, Math.round(startTime * 100) / 100)
        : track.clips.reduce((maxEnd, c) => Math.max(maxEnd, c.start + c.duration), 0);

    const newClip: TimelineClip = {
      id: 'clip-' + Date.now() + '-' + Math.random().toString(36).substring(2, 5),
      title: asset.name,
      start: computedStart,
      duration: clipDuration,
      sourceStart: 0,
      mediaUrl: asset.url,
      mediaType: asset.type,
      volume: 1,
      speed: 1,
      opacity: 1,
      rotation: 0,
      scale: 1
    };

    const updatedTracks = tracks.map(t =>
      t.id === track!.id ? { ...t, clips: [...t.clips, newClip] } : t
    );

    updateActiveProject(
      { tracks: updatedTracks },
      `Added "${asset.name}" to ${track.name}`
    );
    setSelectedClipId(newClip.id);
    showToast(`Added "${asset.name}" to ${track.name}`, 'success');
  };

  const deleteClip = (trackId: string, clipId: string) => {
    if (!activeProject) return;
    const newTracks = activeProject.tracks.map(track => {
      if (track.id === trackId) {
        return {
          ...track,
          clips: track.clips.filter(c => c.id !== clipId)
        };
      }
      return track;
    });
    if (selectedClipId === clipId) setSelectedClipId(null);
    updateActiveProject({ tracks: newTracks }, 'Deleted clip from timeline');
    showToast('Clip deleted', 'info');
  };

  const splitClip = (trackId: string, clipId: string, atTime: number) => {
    if (!activeProject) return;
    const track = activeProject.tracks.find(t => t.id === trackId);
    if (!track) return;
    const clip = track.clips.find(c => c.id === clipId);
    if (!clip) return;

    if (atTime <= clip.start || atTime >= clip.start + clip.duration) {
      showToast('Playhead must be inside the clip to split', 'error');
      return;
    }

    const firstDuration = atTime - clip.start;
    const secondDuration = clip.duration - firstDuration;

    const firstClip: TimelineClip = {
      ...clip,
      duration: firstDuration
    };

    const secondClip: TimelineClip = {
      ...clip,
      id: 'clip-' + Date.now() + '-' + Math.random().toString(36).substring(2, 5),
      title: `${clip.title} (Part 2)`,
      start: atTime,
      sourceStart: clip.sourceStart + firstDuration,
      duration: secondDuration
    };

    const newTracks = activeProject.tracks.map(t => {
      if (t.id === trackId) {
        const filtered = t.clips.filter(c => c.id !== clipId);
        return { ...t, clips: [...filtered, firstClip, secondClip] };
      }
      return t;
    });

    updateActiveProject({ tracks: newTracks }, `Split clip "${clip.title}" at ${atTime.toFixed(1)}s`);
    setSelectedClipId(secondClip.id);
    showToast(`Split clip into two segments`, 'success');
  };

  return (
    <StudioContext.Provider
      value={{
        currentView,
        setCurrentView,
        projects,
        activeProject,
        styles,
        voices,
        mediaAssets,
        mediaLoading,
        loading,
        toasts,
        currentTime,
        duration: projectDuration,
        isPlaying,
        zoom,
        selectedClipId,
        selectedTrackId,
        isAssistantOpen,
        setIsAssistantOpen,
        isExportOpen,
        setIsExportOpen,
        loadProjects,
        selectProject,
        createNewProject,
        updateActiveProject,
        duplicateProject,
        softDeleteProject,
        restoreProject,
        purgeProject,
        emptyTrash,
        setCurrentTime,
        setIsPlaying,
        setZoom,
        setSelectedClipId,
        setSelectedTrackId,
        addClipToTrack,
        updateClip,
        commitProjectTracks,
        deleteClip,
        splitClip,
        loadMediaAssets,
        uploadMediaFiles,
        deleteMediaAsset,
        addMediaAssetToTimeline,
        showToast
      }}
    >
      {children}
    </StudioContext.Provider>
  );
};

export const useStudio = () => {
  const context = useContext(StudioContext);
  if (!context) throw new Error('useStudio must be used within StudioProvider');
  return context;
};
