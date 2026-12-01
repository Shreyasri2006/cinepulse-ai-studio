import {
  Project,
  VideoStyleOption,
  VoiceProfile,
  AIJob,
  Scene,
  MediaAsset,
  ProviderStatusInfo,
  ProviderId,
  AuthUser
} from '../types';
import {
  FALLBACK_VIDEO_STYLES,
  FALLBACK_VOICE_PROFILES,
  FALLBACK_AUDIO_ASSETS,
  FALLBACK_PROJECTS
} from '../data/fallbackCatalog';

const API_BASE = '/api';
const TOKEN_KEY = 'cinepulse_auth_token';

function getStoredToken(): string | null {
  try {
    return localStorage.getItem(TOKEN_KEY);
  } catch {
    return null;
  }
}

function setStoredToken(token: string | null) {
  try {
    if (token) localStorage.setItem(TOKEN_KEY, token);
    else localStorage.removeItem(TOKEN_KEY);
  } catch {
    // ignore
  }
}

function authFetch(url: string, init: RequestInit = {}): Promise<Response> {
  const token = getStoredToken();
  const headers = new Headers(init.headers || {});
  if (token && !headers.has('Authorization')) {
    headers.set('Authorization', `Bearer ${token}`);
  }
  return fetch(url, {
    ...init,
    credentials: 'include',
    headers
  });
}

export const ApiService = {
  // Authentication
  async getAuthConfig(): Promise<{ googleClientId: string | null }> {
    try {
      const res = await authFetch(`${API_BASE}/auth/config`);
      if (!res.ok) return { googleClientId: null };
      const ct = res.headers.get('content-type') || '';
      if (!ct.includes('application/json')) return { googleClientId: null };
      return await res.json();
    } catch {
      return { googleClientId: null };
    }
  },

  async getMe(): Promise<{ user: AuthUser | null; staticMode: boolean }> {
    try {
      const res = await authFetch(`${API_BASE}/auth/me`);
      const ct = res.headers.get('content-type') || '';
      if (res.status === 404 && !ct.includes('application/json')) {
        return { user: null, staticMode: true };
      }
      if (!res.ok) {
        return { user: null, staticMode: false };
      }
      const data = await res.json();
      return { user: data.user || null, staticMode: false };
    } catch {
      return { user: null, staticMode: true };
    }
  },

  async login(email: string, password: string): Promise<{ user: AuthUser; token: string }> {
    const res = await authFetch(`${API_BASE}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password })
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(data.error || 'Invalid email or password');
    if (data.token) setStoredToken(data.token);
    return data;
  },

  async register(name: string, email: string, password: string): Promise<{ user: AuthUser; token: string }> {
    const res = await authFetch(`${API_BASE}/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name, email, password })
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(data.error || 'Registration failed');
    if (data.token) setStoredToken(data.token);
    return data;
  },

  async logout(): Promise<void> {
    try {
      await authFetch(`${API_BASE}/auth/logout`, { method: 'POST' });
    } catch {
      // ignore
    }
    setStoredToken(null);
  },

  // Projects
  async getProjects(params?: { search?: string; style?: string; trash?: boolean; sort?: string }): Promise<Project[]> {
    try {
      const q = new URLSearchParams();
      if (params?.search) q.append('search', params.search);
      if (params?.style) q.append('style', params.style);
      if (params?.trash !== undefined) q.append('trash', String(params.trash));
      if (params?.sort) q.append('sort', params.sort);

      const res = await authFetch(`${API_BASE}/projects?${q.toString()}`);
      if (res.status === 401) return [];
      if (!res.ok) throw new Error('Failed to fetch projects');
      const data = await res.json();
      return data.projects || [];
    } catch (e) {
      console.warn('API getProjects fallback to local cache:', e);
      return this.getLocalProjects(params?.trash);
    }
  },

  async getProjectById(id: string): Promise<Project | null> {
    try {
      const res = await authFetch(`${API_BASE}/projects/${id}`);
      if (res.status === 401) return null;
      if (!res.ok) throw new Error('Failed to fetch project');
      const data = await res.json();
      return data.project || null;
    } catch (e) {
      console.warn('API getProjectById fallback:', e);
      const all = this.getLocalProjects();
      return all.find(p => p.id === id) || null;
    }
  },

  async createProject(data: Partial<Project>): Promise<Project> {
    try {
      const res = await authFetch(`${API_BASE}/projects`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data)
      });
      if (res.status === 401) {
        const err: any = new Error('Authentication required');
        err.status = 401;
        throw err;
      }
      if (!res.ok) throw new Error('Failed to create project');
      const result = await res.json();
      return result.project;
    } catch (e: any) {
      if (e?.status === 401) throw e;
      console.warn('API createProject fallback:', e);
      const newProj: Project = {
        id: 'proj-' + Date.now(),
        title: data.title || 'Untitled Project',
        description: data.description || 'Created in CinePulse Studio',
        aspectRatio: data.aspectRatio || '16:9',
        resolution: data.resolution || '1080p',
        fps: 30,
        duration: 10,
        thumbnail: data.thumbnail || 'https://images.unsplash.com/photo-1574717024653-61fd2cf4d44d?auto=format&fit=crop&w=1200&q=80',
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        isTrash: false,
        version: 1,
        tags: data.tags || ['AI Video'],
        scenes: data.scenes || [],
        tracks: data.tracks || [],
        settings: {
          defaultStyle: 'realistic-cinematic',
          defaultVoice: 'voice-marcus-cinema',
          cameraMovement: 'dolly-in',
          lightingPreset: 'cinematic',
          negativePrompt: 'blurry, low quality',
          musicVolume: 0.6,
          voiceVolume: 1.0,
          subtitlesEnabled: true,
          subtitleStyle: {
            fontFamily: 'Plus Jakarta Sans',
            fontSize: 22,
            textColor: '#ffffff',
            bgColor: 'rgba(0,0,0,0.7)',
            highlightColor: '#6366f1',
            position: 'bottom',
            animation: 'karaoke',
            outline: true,
          }
        },
        history: [{
          timestamp: new Date().toISOString(),
          action: 'Project Created',
          version: 1,
          summary: 'Initialized project locally.'
        }]
      };
      const existing = this.getLocalProjects();
      existing.unshift(newProj);
      localStorage.setItem('cinepulse_projects', JSON.stringify(existing));
      return newProj;
    }
  },

  async updateProject(id: string, updates: Partial<Project>, actionSummary?: string): Promise<Project | null> {
    try {
      const res = await authFetch(`${API_BASE}/projects/${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ updates, actionSummary })
      });
      if (res.status === 401) return null;
      if (!res.ok) throw new Error('Failed to update project');
      const data = await res.json();
      return data.project;
    } catch (e) {
      console.warn('API updateProject fallback:', e);
      const all = this.getLocalProjects();
      const idx = all.findIndex(p => p.id === id);
      if (idx !== -1) {
        all[idx] = { ...all[idx], ...updates, updatedAt: new Date().toISOString() };
        localStorage.setItem('cinepulse_projects', JSON.stringify(all));
        return all[idx];
      }
      return null;
    }
  },

  async duplicateProject(id: string): Promise<Project | null> {
    try {
      const res = await authFetch(`${API_BASE}/projects/${id}/duplicate`, { method: 'POST' });
      if (!res.ok) throw new Error('Failed to duplicate project');
      const data = await res.json();
      return data.project;
    } catch (e) {
      console.warn('API duplicateProject fallback:', e);
      return null;
    }
  },

  async softDeleteProject(id: string): Promise<boolean> {
    try {
      const res = await authFetch(`${API_BASE}/projects/${id}`, { method: 'DELETE' });
      if (res.status === 401) return false;
      return res.ok;
    } catch (e) {
      const all = this.getLocalProjects();
      const p = all.find(item => item.id === id);
      if (p) {
        p.isTrash = true;
        localStorage.setItem('cinepulse_projects', JSON.stringify(all));
        return true;
      }
      return false;
    }
  },

  async restoreProject(id: string): Promise<boolean> {
    try {
      const res = await authFetch(`${API_BASE}/projects/${id}/restore`, { method: 'POST' });
      if (res.status === 401) return false;
      return res.ok;
    } catch (e) {
      const all = this.getLocalProjects(true);
      const p = all.find(item => item.id === id);
      if (p) {
        p.isTrash = false;
        localStorage.setItem('cinepulse_projects', JSON.stringify(all));
        return true;
      }
      return false;
    }
  },

  async purgeProject(id: string): Promise<boolean> {
    try {
      const res = await authFetch(`${API_BASE}/projects/${id}/purge`, { method: 'DELETE' });
      if (res.status === 401) return false;
      return res.ok;
    } catch (e) {
      let all = this.getLocalProjects(true);
      all = all.filter(p => p.id !== id);
      localStorage.setItem('cinepulse_projects', JSON.stringify(all));
      return true;
    }
  },

  async emptyTrash(): Promise<number> {
    try {
      const res = await authFetch(`${API_BASE}/trash/empty`, { method: 'DELETE' });
      if (res.status === 401) return 0;
      const data = await res.json();
      return data.count || 0;
    } catch (e) {
      let all = this.getLocalProjects(true);
      const count = all.filter(p => p.isTrash).length;
      all = all.filter(p => !p.isTrash);
      localStorage.setItem('cinepulse_projects', JSON.stringify(all));
      return count;
    }
  },

  // Styles & Voices Catalogs
  async getStyles(): Promise<VideoStyleOption[]> {
    try {
      const res = await fetch(`${API_BASE}/styles`);
      if (!res.ok) throw new Error('Failed to load styles');
      const data = await res.json();
      return data.styles?.length ? data.styles : FALLBACK_VIDEO_STYLES;
    } catch {
      return FALLBACK_VIDEO_STYLES;
    }
  },

  async getVoices(): Promise<VoiceProfile[]> {
    try {
      const res = await fetch(`${API_BASE}/voices`);
      if (!res.ok) throw new Error('Failed to load voices');
      const data = await res.json();
      return data.voices?.length ? data.voices : FALLBACK_VOICE_PROFILES;
    } catch {
      return FALLBACK_VOICE_PROFILES;
    }
  },

  async getAudioAssets(): Promise<{ tracks: any[]; sfx: any[] }> {
    try {
      const res = await fetch(`${API_BASE}/audio`);
      if (!res.ok) throw new Error('Failed to load audio');
      return await res.json();
    } catch {
      return FALLBACK_AUDIO_ASSETS;
    }
  },

  // Secure Provider Configuration & Status
  async getProvidersStatus(): Promise<ProviderStatusInfo[]> {
    try {
      const res = await authFetch(`${API_BASE}/providers/status`);
      if (!res.ok) return [];
      const data = await res.json();
      return data.providers || [];
    } catch {
      return [];
    }
  },

  async saveProviderKeys(keys: Partial<Record<ProviderId, string>>): Promise<ProviderStatusInfo[]> {
    const res = await authFetch(`${API_BASE}/providers/config`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ keys })
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(data.error || 'Failed to save provider credentials on server');
    return data.providers || [];
  },

  async clearProviderKey(providerId: ProviderId): Promise<ProviderStatusInfo[]> {
    const res = await authFetch(`${API_BASE}/providers/config/${encodeURIComponent(providerId)}`, {
      method: 'DELETE'
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(data.error || 'Failed to clear provider key');
    return data.providers || [];
  },

  async testProviderConnection(
    providerId: ProviderId
  ): Promise<{ ok: boolean; status: number; message: string }> {
    const res = await authFetch(`${API_BASE}/providers/${encodeURIComponent(providerId)}/test`, {
      method: 'POST'
    });
    const data = await res.json().catch(() => ({ ok: false, status: res.status, message: 'Test failed' }));
    return data;
  },

  // AI Video Generation
  async generateVideo(payload: any): Promise<AIJob> {
    const res = await authFetch(`${API_BASE}/ai/generate-video`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      const err: any = new Error(
        data.error ||
          'AI video generation requires the local CinePulse backend and a configured video provider key.'
      );
      err.code = data.code || (res.status === 428 ? 'PROVIDER_NOT_CONFIGURED' : 'GENERATION_FAILED');
      throw err;
    }
    return data.job;
  },

  async cancelJob(id: string): Promise<boolean> {
    try {
      const res = await authFetch(`${API_BASE}/ai/jobs/${encodeURIComponent(id)}/cancel`, {
        method: 'POST'
      });
      const data = await res.json();
      return !!data.cancelled;
    } catch {
      return false;
    }
  },

  async synthesizeVoice(payload: {
    text: string;
    voiceId: string;
    provider?: 'auto' | 'elevenlabs' | 'openai';
    speed?: number;
    pitch?: number;
    emotion?: string;
  }): Promise<any> {
    const res = await authFetch(`${API_BASE}/ai/tts`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      const err: any = new Error(
        data.error || 'AI voice synthesis requires the backend and an ElevenLabs or OpenAI key.'
      );
      err.code = data.code || (res.status === 428 ? 'PROVIDER_NOT_CONFIGURED' : 'TTS_FAILED');
      throw err;
    }
    return data.result;
  },

  async transcribeMedia(mediaId: string, language?: string): Promise<{ cues: any[]; text: string; provider: string }> {
    const res = await authFetch(`${API_BASE}/ai/transcribe`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ mediaId, language })
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      const err: any = new Error(
        data.error || 'Whisper audio transcription requires the backend and an OpenAI API key.'
      );
      err.code = data.code || (res.status === 428 ? 'PROVIDER_NOT_CONFIGURED' : 'TRANSCRIPTION_FAILED');
      throw err;
    }
    return data;
  },

  async getJob(id: string): Promise<AIJob | null> {
    try {
      const res = await authFetch(`${API_BASE}/ai/jobs/${id}`);
      if (!res.ok) return null;
      const data = await res.json();
      return data.job;
    } catch (e) {
      return null;
    }
  },

  // AI Script to Scenes
  async scriptToScenes(payload: { script: string; style: string; targetDuration?: number; voiceId?: string }): Promise<Scene[]> {
    try {
      const res = await authFetch(`${API_BASE}/ai/script-to-scenes`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      if (!res.ok) throw new Error('Script conversion failed');
      const data = await res.json();
      return data.scenes;
    } catch {
      const lines = payload.script
        .split(/\n\n+|\.\s+(?=[A-Z])/)
        .map(s => s.trim())
        .filter(s => s.length > 4);
      const count = Math.max(lines.length, 1);
      const dur = Math.max(4, Math.round((payload.targetDuration || 18) / count));
      return lines.slice(0, 6).map((line, idx) => ({
        id: `scene-local-${Date.now()}-${idx + 1}`,
        sceneNumber: idx + 1,
        title: `Scene ${idx + 1}: ${line.slice(0, 28)}...`,
        scriptText: line,
        visualPrompt: `${payload.style} cinematic shot depicting: ${line}`,
        style: payload.style,
        duration: dur,
        cameraMovement: 'Cinematic slow dolly-in',
        cameraAngle: 'Eye-level cinematic portrait',
        lighting: 'Dramatic volumetric lighting',
        characterNotes: 'Maintain visual consistency across scenes.',
        mediaUrl: 'https://images.unsplash.com/photo-1536440136628-849c177e76a1?auto=format&fit=crop&w=1200&q=80',
        mediaType: 'video',
        voiceId: payload.voiceId || 'voice-marcus-cinema',
        status: 'ready'
      }));
    }
  },

  // AI Assistant
  async askAssistant(message: string, context?: any): Promise<string> {
    try {
      const res = await authFetch(`${API_BASE}/ai/assistant`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message, context })
      });
      if (!res.ok) throw new Error('Assistant endpoint unavailable');
      const data = await res.json();
      return data.reply;
    } catch {
      return 'The AI assistant is analyzing your prompt. Make sure to specify key camera movements, subject attire, and atmospheric lighting.';
    }
  },

  // Real Media Upload & Persistence
  async getUploadedMedia(type?: string): Promise<MediaAsset[]> {
    try {
      const q = type && type !== 'all' ? `?type=${encodeURIComponent(type)}` : '';
      const res = await authFetch(`${API_BASE}/media${q}`);
      if (res.status === 401) return [];
      if (!res.ok) throw new Error('Failed to load uploaded media');
      const data = await res.json();
      return data.media || [];
    } catch {
      return [];
    }
  },

  uploadMediaFile(
    file: File,
    metadata: { duration?: number; width?: number; height?: number },
    onProgress?: (percent: number) => void
  ): Promise<MediaAsset> {
    return new Promise((resolve, reject) => {
      const xhr = new XMLHttpRequest();
      const formData = new FormData();
      formData.append('file', file);
      if (metadata.duration !== undefined) formData.append('duration', String(metadata.duration));
      if (metadata.width !== undefined) formData.append('width', String(metadata.width));
      if (metadata.height !== undefined) formData.append('height', String(metadata.height));

      xhr.open('POST', `${API_BASE}/media/upload`);
      xhr.withCredentials = true;
      const tok = getStoredToken();
      if (tok) xhr.setRequestHeader('Authorization', `Bearer ${tok}`);

      xhr.upload.onprogress = event => {
        if (event.lengthComputable && onProgress) {
          const pct = Math.round((event.loaded / event.total) * 100);
          onProgress(pct);
        }
      };

      xhr.onload = () => {
        try {
          const parsed = JSON.parse(xhr.responseText || '{}');
          if (xhr.status >= 200 && xhr.status < 300 && parsed.media) {
            resolve(parsed.media);
            return;
          }
          if (xhr.status === 404 || xhr.status === 405) {
            // Static hosting fallback (e.g., GitHub Pages without Node backend)
            resolve(this.createBrowserMediaAsset(file, metadata, onProgress));
            return;
          }
          reject(new Error(parsed.error || `Upload failed with status ${xhr.status}`));
        } catch {
          if (xhr.status === 404 || xhr.status === 405) {
            resolve(this.createBrowserMediaAsset(file, metadata, onProgress));
            return;
          }
          reject(new Error(`Upload failed with status ${xhr.status}`));
        }
      };

      xhr.onerror = () => reject(new Error('Network error while uploading media file.'));
      xhr.send(formData);
    });
  },

  createBrowserMediaAsset(
    file: File,
    metadata: { duration?: number; width?: number; height?: number },
    onProgress?: (percent: number) => void
  ): MediaAsset {
    if (onProgress) onProgress(100);
    const ext = file.name.includes('.') ? file.name.split('.').pop()!.toUpperCase() : 'FILE';
    const type: 'video' | 'audio' | 'image' = file.type.startsWith('video')
      ? 'video'
      : file.type.startsWith('audio')
      ? 'audio'
      : 'image';
    return {
      id: 'local-media-' + Date.now() + '-' + Math.random().toString(36).substring(2, 6),
      name: file.name,
      originalName: file.name,
      filename: file.name,
      type,
      mimeType: file.type || 'application/octet-stream',
      extension: ext,
      size: file.size,
      duration: metadata.duration,
      width: metadata.width,
      height: metadata.height,
      url: URL.createObjectURL(file),
      createdAt: new Date().toISOString()
    };
  },

  async deleteMediaAsset(id: string): Promise<boolean> {
    if (id.startsWith('local-media-')) return true;
    const res = await authFetch(`${API_BASE}/media/${encodeURIComponent(id)}`, { method: 'DELETE' });
    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      throw new Error(data.error || 'Failed to delete media asset');
    }
    return true;
  },

  // Real FFmpeg Export Pipeline
  async startExport(payload: {
    projectId: string;
    projectSnapshot?: Project;
    format: string;
    resolution: string;
    aspectRatio: string;
    fps: number;
    qualityPreset: string;
    burnSubtitles: boolean;
  }): Promise<AIJob> {
    const res = await authFetch(`${API_BASE}/export`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });
    if (res.status === 404 && !res.headers.get('content-type')?.includes('application/json')) {
      throw new Error(
        'Server-side FFmpeg rendering requires the local CinePulse backend (run "npm run dev" or "npm run server").'
      );
    }
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      throw new Error(data.error || `Export failed with status ${res.status}`);
    }
    return data.job;
  },

  async cancelExport(jobId: string): Promise<boolean> {
    try {
      const res = await authFetch(`${API_BASE}/export/${encodeURIComponent(jobId)}/cancel`, {
        method: 'POST'
      });
      const data = await res.json();
      return !!data.cancelled;
    } catch {
      return false;
    }
  },

  async getExportHistory(projectId: string): Promise<AIJob[]> {
    try {
      const res = await authFetch(`${API_BASE}/export/history/${encodeURIComponent(projectId)}`);
      if (!res.ok) return [];
      const data = await res.json();
      return data.exports || [];
    } catch {
      return [];
    }
  },

  // Subtitles
  async generateSubtitles(text: string, duration: number, format: 'srt' | 'vtt'): Promise<{ cues: any[]; rawOutput: string }> {
    try {
      const res = await authFetch(`${API_BASE}/ai/subtitles`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text, duration, format })
      });
      if (!res.ok) throw new Error('Subtitles API unavailable');
      return await res.json();
    } catch {
      const sentences = text.split(/(?<=[.?!])\s+/).map(s => s.trim()).filter(Boolean);
      const per = sentences.length ? duration / sentences.length : duration;
      let t = 0.2;
      const cues = sentences.map((s, idx) => {
        const start = Math.round(t * 100) / 100;
        const end = Math.round((t + Math.max(1, per - 0.2)) * 100) / 100;
        t += per;
        return { id: `cue-${idx + 1}`, start, end, text: s };
      });
      return { cues, rawOutput: '' };
    }
  },

  // Local Projects Helper
  getLocalProjects(trashOnly?: boolean): Project[] {
    try {
      const raw = localStorage.getItem('cinepulse_projects');
      if (raw) {
        const all: Project[] = JSON.parse(raw);
        return all.filter(p => (trashOnly ? p.isTrash : !p.isTrash));
      }
      localStorage.setItem('cinepulse_projects', JSON.stringify(FALLBACK_PROJECTS));
      return FALLBACK_PROJECTS.filter(p => (trashOnly ? p.isTrash : !p.isTrash));
    } catch {
      return FALLBACK_PROJECTS.filter(p => (trashOnly ? p.isTrash : !p.isTrash));
    }
  }
};
