export interface Project {
  id: string;
  title: string;
  description: string;
  aspectRatio: '16:9' | '9:16' | '1:1' | '4:5' | '21:9';
  resolution: '480p' | '720p' | '1080p' | '2K' | '4K';
  fps: number;
  duration: number; // in seconds
  thumbnail: string;
  createdAt: string;
  updatedAt: string;
  isTrash: boolean;
  version: number;
  tags: string[];
  scenes: Scene[];
  tracks: TimelineTrack[];
  settings: ProjectSettings;
  history: ProjectHistoryEntry[];
}

export interface ProjectSettings {
  defaultStyle: string;
  defaultVoice: string;
  cameraMovement: string;
  lightingPreset: string;
  negativePrompt: string;
  musicVolume: number;
  voiceVolume: number;
  subtitlesEnabled: boolean;
  subtitleStyle: SubtitleStyle;
}

export interface SubtitleStyle {
  fontFamily: string;
  fontSize: number;
  textColor: string;
  bgColor: string;
  highlightColor: string;
  position: 'bottom' | 'middle' | 'top';
  animation: 'none' | 'karaoke' | 'pop' | 'typewriter';
  outline: boolean;
}

export interface Scene {
  id: string;
  sceneNumber: number;
  title: string;
  scriptText: string;
  visualPrompt: string;
  style: string;
  duration: number; // in seconds
  cameraMovement: string;
  cameraAngle: string;
  lighting: string;
  characterNotes: string;
  mediaUrl?: string;
  mediaType: 'video' | 'image';
  voiceAudioUrl?: string;
  voiceId?: string;
  status: 'draft' | 'generating' | 'ready' | 'failed';
  error?: string;
}

export interface TimelineTrack {
  id: string;
  name: string;
  type: 'video' | 'audio' | 'image' | 'voice' | 'subtitle' | 'text' | 'effect';
  color: string;
  muted: boolean;
  locked: boolean;
  clips: TimelineClip[];
}

export interface TimelineClip {
  id: string;
  title: string;
  start: number; // Start time on the timeline (seconds)
  duration: number; // Clip duration (seconds)
  sourceStart: number; // In-point offset from media source
  mediaUrl: string;
  mediaType: 'video' | 'audio' | 'image' | 'text' | 'subtitle';
  volume: number; // 0 to 1
  speed: number; // 0.25 to 4
  opacity: number; // 0 to 1
  rotation: number; // degrees
  scale: number;
  filter?: string; // CSS filter or effect name
  transitionIn?: { type: string; duration: number };
  transitionOut?: { type: string; duration: number };
  textOverlay?: {
    text: string;
    fontFamily: string;
    fontSize: number;
    color: string;
    align: 'left' | 'center' | 'right';
  };
  subtitleData?: {
    words: { word: string; start: number; end: number }[];
  };
}

export interface ProjectHistoryEntry {
  timestamp: string;
  action: string;
  version: number;
  summary: string;
}

export interface AIJob {
  id: string;
  projectId: string;
  type: 'text-to-video' | 'image-to-video' | 'script-to-video' | 'voice' | 'subtitle' | 'export';
  status: 'queued' | 'processing' | 'completed' | 'failed';
  progress: number;
  resultUrl?: string;
  error?: string;
  metadata?: Record<string, any>;
  createdAt: string;
}

export interface VoiceProfile {
  id: string;
  name: string;
  gender: 'male' | 'female' | 'neutral';
  age: 'child' | 'young' | 'middle' | 'senior';
  style: string;
  description: string;
  language: string;
  accent: string;
  previewUrl?: string;
  isCustom?: boolean;
}

export interface VideoStyleOption {
  id: string;
  name: string;
  category: 'Cinematic' | 'Animation' | 'Artistic' | 'Documentary' | 'Futuristic';
  description: string;
  promptModifier: string;
  badge: string;
  previewBg: string;
}

export interface MediaAsset {
  id: string;
  name: string;
  originalName: string;
  filename: string;
  type: 'video' | 'audio' | 'image';
  mimeType: string;
  extension: string;
  size: number;
  duration?: number;
  width?: number;
  height?: number;
  url: string;
  createdAt: string;
}

export type ProviderId = 'openai' | 'runway' | 'luma' | 'replicate' | 'elevenlabs';

export interface ProviderStatusInfo {
  id: ProviderId;
  name: string;
  capabilities: string[];
  configured: boolean;
  source: 'env' | 'settings' | 'none';
  maskedKey?: string;
  docsUrl: string;
}

export interface AuthUser {
  id: string;
  email: string;
  name: string;
  authProvider: string;
  avatarUrl?: string | null;
  createdAt: string;
}

export type StudioView =
  | 'dashboard'
  | 'generator'
  | 'script-video'
  | 'editor'
  | 'voice-studio'
  | 'subtitles'
  | 'media-library'
  | 'templates'
  | 'history'
  | 'trash'
  | 'settings';
