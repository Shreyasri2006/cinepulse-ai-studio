import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { Project, AIJob, MediaAsset } from './types.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const DATA_DIR = path.join(__dirname, 'data');
export const UPLOADS_DIR = path.join(__dirname, 'uploads');
export const EXPORTS_DIR = path.join(__dirname, 'exports');
export const CACHE_DIR = path.join(__dirname, 'cache');
const PROJECTS_FILE = path.join(DATA_DIR, 'projects.json');
const JOBS_FILE = path.join(DATA_DIR, 'jobs.json');
const MEDIA_FILE = path.join(DATA_DIR, 'media.json');

// Ensure data, upload, export, and cache directories exist
for (const dir of [DATA_DIR, UPLOADS_DIR, EXPORTS_DIR, CACHE_DIR]) {
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
}

const DEFAULT_PROJECTS: Project[] = [
  {
    id: 'proj-cyber-chronicles',
    title: 'Neon Odyssey: Chronicles of 2099',
    description: 'An immersive cinematic cyberpunk narrative exploring autonomous sentient drones in Neo-Shinjuku.',
    aspectRatio: '16:9',
    resolution: '1080p',
    fps: 30,
    duration: 18,
    thumbnail: 'https://images.unsplash.com/photo-1542751371-adc38448a05e?auto=format&fit=crop&w=1200&q=80',
    createdAt: new Date(Date.now() - 3600000 * 24 * 3).toISOString(),
    updatedAt: new Date(Date.now() - 3600000 * 4).toISOString(),
    isTrash: false,
    version: 4,
    tags: ['Cyberpunk', 'Sci-Fi', 'Cinematic', 'AI Narrative'],
    settings: {
      defaultStyle: 'cyberpunk',
      defaultVoice: 'voice-marcus-cinema',
      cameraMovement: 'slow-dolly-in',
      lightingPreset: 'neon-rim',
      negativePrompt: 'blurry, low resolution, cartoon, deformed fingers, watermark, oversaturated artifacts',
      musicVolume: 0.65,
      voiceVolume: 0.95,
      subtitlesEnabled: true,
      subtitleStyle: {
        fontFamily: 'JetBrains Mono',
        fontSize: 22,
        textColor: '#ffffff',
        bgColor: 'rgba(0,0,0,0.7)',
        highlightColor: '#06b6d4',
        position: 'bottom',
        animation: 'karaoke',
        outline: true,
      }
    },
    scenes: [
      {
        id: 'scene-1',
        sceneNumber: 1,
        title: 'Aerial View of Neo-Shinjuku',
        scriptText: 'In the high altitudes above the rain-slicked towers, synthetic light fractures into endless purple rain.',
        visualPrompt: 'Wide aerial establishing shot of cyberpunk megacity at night, holographic advertisements glowing through heavy volumetric fog, flying vehicles gliding between towering skyscrapers.',
        style: 'cyberpunk',
        duration: 6,
        cameraMovement: 'Cinematic drone glide forward',
        cameraAngle: 'High angle wide establishing shot',
        lighting: 'Neon cyan and hot magenta volumetric lighting',
        characterNotes: 'No characters, city scale focus',
        mediaUrl: 'https://images.unsplash.com/photo-1508739773434-c26b3d09e071?auto=format&fit=crop&w=1200&q=80',
        mediaType: 'video',
        voiceAudioUrl: '',
        status: 'ready'
      },
      {
        id: 'scene-2',
        sceneNumber: 2,
        title: 'The Cybernetic Navigator',
        scriptText: 'Unit 7 activates its optical array, searching the alleys for the lost encrypted beacon.',
        visualPrompt: 'Close up shot of a cybernetic humanoid character with glowing cyan biometric eye lenses, reflective wet leather jacket, rain droplets dripping from cheekbone, subtle breathing motion.',
        style: 'cyberpunk',
        duration: 6,
        cameraMovement: 'Slow tracking dolly-in on eyes',
        cameraAngle: 'Eye-level close up',
        lighting: 'Streetlight amber and eye-lens cyan glow',
        characterNotes: 'Unit 7: sleek chrome cybernetics on left temple, silver hair, focused expression',
        mediaUrl: 'https://images.unsplash.com/photo-1578632767115-351597cf2477?auto=format&fit=crop&w=1200&q=80',
        mediaType: 'video',
        voiceAudioUrl: '',
        status: 'ready'
      },
      {
        id: 'scene-3',
        sceneNumber: 3,
        title: 'The Quantum Revelation',
        scriptText: 'The pulse coordinates align. A new dawn begins beneath the synthetic sky.',
        visualPrompt: 'Low angle medium shot as the character holds out a palm emitting a floating geometric holographic sphere, casting radiant blue light onto the surrounding architecture.',
        style: 'cyberpunk',
        duration: 6,
        cameraMovement: 'Slow 360 orbital camera rotation',
        cameraAngle: 'Low angle heroic perspective',
        lighting: 'Luminescent core blue with deep shadows',
        characterNotes: 'Unit 7: expression shifts from tense scrutiny to quiet awe',
        mediaUrl: 'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?auto=format&fit=crop&w=1200&q=80',
        mediaType: 'video',
        voiceAudioUrl: '',
        status: 'ready'
      }
    ],
    tracks: [
      {
        id: 'track-v1',
        name: 'Video Master Track',
        type: 'video',
        color: '#6366f1',
        muted: false,
        locked: false,
        clips: [
          {
            id: 'clip-v1-1',
            title: 'Neo-Shinjuku Aerial',
            start: 0,
            duration: 6,
            sourceStart: 0,
            mediaUrl: 'https://images.unsplash.com/photo-1508739773434-c26b3d09e071?auto=format&fit=crop&w=1200&q=80',
            mediaType: 'video',
            volume: 1,
            speed: 1,
            opacity: 1,
            rotation: 0,
            scale: 1,
            filter: 'contrast(1.15) saturate(1.2)',
            transitionIn: { type: 'fade', duration: 0.8 },
            transitionOut: { type: 'cross-dissolve', duration: 0.8 }
          },
          {
            id: 'clip-v1-2',
            title: 'Unit 7 Close-Up',
            start: 6,
            duration: 6,
            sourceStart: 0,
            mediaUrl: 'https://images.unsplash.com/photo-1578632767115-351597cf2477?auto=format&fit=crop&w=1200&q=80',
            mediaType: 'video',
            volume: 1,
            speed: 1,
            opacity: 1,
            rotation: 0,
            scale: 1,
            filter: 'contrast(1.1) brightness(1.05)'
          },
          {
            id: 'clip-v1-3',
            title: 'Quantum Sphere',
            start: 12,
            duration: 6,
            sourceStart: 0,
            mediaUrl: 'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?auto=format&fit=crop&w=1200&q=80',
            mediaType: 'video',
            volume: 1,
            speed: 1,
            opacity: 1,
            rotation: 0,
            scale: 1,
            filter: 'contrast(1.2) hue-rotate(10deg)',
            transitionOut: { type: 'fade', duration: 1.0 }
          }
        ]
      },
      {
        id: 'track-voice',
        name: 'AI Voiceover',
        type: 'voice',
        color: '#10b981',
        muted: false,
        locked: false,
        clips: [
          {
            id: 'clip-voice-1',
            title: 'Marcus Vance - Narration Part 1',
            start: 0.5,
            duration: 5,
            sourceStart: 0,
            mediaUrl: '',
            mediaType: 'audio',
            volume: 0.95,
            speed: 1,
            opacity: 1,
            rotation: 0,
            scale: 1
          },
          {
            id: 'clip-voice-2',
            title: 'Marcus Vance - Narration Part 2',
            start: 6.5,
            duration: 5,
            sourceStart: 0,
            mediaUrl: '',
            mediaType: 'audio',
            volume: 0.95,
            speed: 1,
            opacity: 1,
            rotation: 0,
            scale: 1
          },
          {
            id: 'clip-voice-3',
            title: 'Marcus Vance - Narration Part 3',
            start: 12.5,
            duration: 5,
            sourceStart: 0,
            mediaUrl: '',
            mediaType: 'audio',
            volume: 0.95,
            speed: 1,
            opacity: 1,
            rotation: 0,
            scale: 1
          }
        ]
      },
      {
        id: 'track-audio',
        name: 'Soundtrack & SFX',
        type: 'audio',
        color: '#06b6d4',
        muted: false,
        locked: false,
        clips: [
          {
            id: 'clip-bgm-1',
            title: 'Neon Horizon 2099 (Cyberpunk OST)',
            start: 0,
            duration: 18,
            sourceStart: 0,
            mediaUrl: 'https://cdn.pixabay.com/download/audio/2022/05/27/audio_1808fbf07a.mp3?filename=neon-gaming-112662.mp3',
            mediaType: 'audio',
            volume: 0.45,
            speed: 1,
            opacity: 1,
            rotation: 0,
            scale: 1
          }
        ]
      },
      {
        id: 'track-subs',
        name: 'Auto Subtitles',
        type: 'subtitle',
        color: '#f59e0b',
        muted: false,
        locked: false,
        clips: [
          {
            id: 'clip-sub-1',
            title: 'Sub: Synthetic light fractures...',
            start: 0.8,
            duration: 4.8,
            sourceStart: 0,
            mediaUrl: '',
            mediaType: 'subtitle',
            volume: 1,
            speed: 1,
            opacity: 1,
            rotation: 0,
            scale: 1,
            textOverlay: {
              text: 'In the high altitudes above the rain-slicked towers, synthetic light fractures into endless purple rain.',
              fontFamily: 'JetBrains Mono',
              fontSize: 22,
              color: '#ffffff',
              align: 'center'
            }
          },
          {
            id: 'clip-sub-2',
            title: 'Sub: Unit 7 activates...',
            start: 6.8,
            duration: 4.8,
            sourceStart: 0,
            mediaUrl: '',
            mediaType: 'subtitle',
            volume: 1,
            speed: 1,
            opacity: 1,
            rotation: 0,
            scale: 1,
            textOverlay: {
              text: 'Unit 7 activates its optical array, searching the alleys for the lost encrypted beacon.',
              fontFamily: 'JetBrains Mono',
              fontSize: 22,
              color: '#ffffff',
              align: 'center'
            }
          },
          {
            id: 'clip-sub-3',
            title: 'Sub: The pulse coordinates...',
            start: 12.8,
            duration: 4.8,
            sourceStart: 0,
            mediaUrl: '',
            mediaType: 'subtitle',
            volume: 1,
            speed: 1,
            opacity: 1,
            rotation: 0,
            scale: 1,
            textOverlay: {
              text: 'The pulse coordinates align. A new dawn begins beneath the synthetic sky.',
              fontFamily: 'JetBrains Mono',
              fontSize: 22,
              color: '#ffffff',
              align: 'center'
            }
          }
        ]
      }
    ],
    history: [
      {
        timestamp: new Date(Date.now() - 3600000 * 24 * 3).toISOString(),
        action: 'Project Created',
        version: 1,
        summary: 'Initialized project with Cyberpunk style and script template.'
      },
      {
        timestamp: new Date(Date.now() - 3600000 * 12).toISOString(),
        action: 'Scene Generation',
        version: 2,
        summary: 'Generated 3 high-fidelity scenes with camera motion directions.'
      },
      {
        timestamp: new Date(Date.now() - 3600000 * 6).toISOString(),
        action: 'Voiceover & Timing Sync',
        version: 3,
        summary: 'Synchronized Marcus Vance voice clips with automatic subtitles.'
      },
      {
        timestamp: new Date(Date.now() - 3600000 * 4).toISOString(),
        action: 'Cinematic Effects Applied',
        version: 4,
        summary: 'Added cross-dissolve transitions and chromatic contrast grading.'
      }
    ]
  },
  {
    id: 'proj-whimsical-forest',
    title: 'The Whispering Grove: Pixar 3D Story',
    description: 'A charming 3D animated fairy tale about a tiny glowing red panda who discovers a magical constellation acorn.',
    aspectRatio: '16:9',
    resolution: '1080p',
    fps: 30,
    duration: 12,
    thumbnail: 'https://images.unsplash.com/photo-1518709268805-4e9042af9f23?auto=format&fit=crop&w=1200&q=80',
    createdAt: new Date(Date.now() - 3600000 * 24 * 2).toISOString(),
    updatedAt: new Date(Date.now() - 3600000 * 8).toISOString(),
    isTrash: false,
    version: 2,
    tags: ['Pixar 3D', 'Animation', 'Family', 'Character Rig'],
    settings: {
      defaultStyle: 'pixar-3d',
      defaultVoice: 'voice-luna-cartoon',
      cameraMovement: 'gentle-orbit',
      lightingPreset: 'warm-fairytale',
      negativePrompt: 'dark, scary, realistic human, distortion, low polygon, low quality',
      musicVolume: 0.5,
      voiceVolume: 1.0,
      subtitlesEnabled: true,
      subtitleStyle: {
        fontFamily: 'Plus Jakarta Sans',
        fontSize: 24,
        textColor: '#ffffff',
        bgColor: 'rgba(16, 185, 129, 0.85)',
        highlightColor: '#fef08a',
        position: 'bottom',
        animation: 'pop',
        outline: true,
      }
    },
    scenes: [
      {
        id: 'scene-w1',
        sceneNumber: 1,
        title: 'Dawn in the Ancient Grove',
        scriptText: 'Deep within the emerald canopy, the morning sun awakens a curious little wanderer named Pipsqueak.',
        visualPrompt: '3D Pixar style animated forest glade at sunrise, sunbeams piercing giant mossy oak trees, tiny glowing fireflies drifting in the breeze.',
        style: 'pixar-3d',
        duration: 6,
        cameraMovement: 'Downward tilt panning into mossy tree hollow',
        cameraAngle: 'Medium establishing shot',
        lighting: 'Warm golden sunrise through soft leaves',
        characterNotes: 'Pipsqueak: fluffy stylized red panda with huge expressive amber eyes and a tiny satchel',
        mediaUrl: 'https://images.unsplash.com/photo-1511497584788-87676104235f?auto=format&fit=crop&w=1200&q=80',
        mediaType: 'video',
        status: 'ready'
      },
      {
        id: 'scene-w2',
        sceneNumber: 2,
        title: 'The Discovery of Starlight',
        scriptText: 'Tucked beneath a silver fern, an acorn shone with the brilliant glimmer of trapped starlight.',
        visualPrompt: 'Close up of the adorable 3D character lifting a shimmering glowing golden acorn, face filled with pure delight and wonder, big ears perking up.',
        style: 'pixar-3d',
        duration: 6,
        cameraMovement: 'Push-in focus on character face and glowing acorn',
        cameraAngle: 'Low eye-level cute perspective',
        lighting: 'Soft golden acorn illumination reflecting in character eyes',
        characterNotes: 'Pipsqueak: joyous happy smile, fluffy fur with realistic subsurface scattering',
        mediaUrl: 'https://images.unsplash.com/photo-1534447677768-be436bb09401?auto=format&fit=crop&w=1200&q=80',
        mediaType: 'video',
        status: 'ready'
      }
    ],
    tracks: [
      {
        id: 'track-v1-w',
        name: 'Video Master Track',
        type: 'video',
        color: '#10b981',
        muted: false,
        locked: false,
        clips: [
          {
            id: 'clip-w1',
            title: 'Sunlit Forest Canopy',
            start: 0,
            duration: 6,
            sourceStart: 0,
            mediaUrl: 'https://images.unsplash.com/photo-1511497584788-87676104235f?auto=format&fit=crop&w=1200&q=80',
            mediaType: 'video',
            volume: 1,
            speed: 1,
            opacity: 1,
            rotation: 0,
            scale: 1,
            transitionOut: { type: 'cross-dissolve', duration: 0.8 }
          },
          {
            id: 'clip-w2',
            title: 'Pipsqueak & Acorn',
            start: 6,
            duration: 6,
            sourceStart: 0,
            mediaUrl: 'https://images.unsplash.com/photo-1534447677768-be436bb09401?auto=format&fit=crop&w=1200&q=80',
            mediaType: 'video',
            volume: 1,
            speed: 1,
            opacity: 1,
            rotation: 0,
            scale: 1
          }
        ]
      },
      {
        id: 'track-bgm-w',
        name: 'Whimsical Score',
        type: 'audio',
        color: '#f59e0b',
        muted: false,
        locked: false,
        clips: [
          {
            id: 'clip-bgm-w',
            title: 'Morning Sunbeams (Acoustic Guitars)',
            start: 0,
            duration: 12,
            sourceStart: 0,
            mediaUrl: 'https://cdn.pixabay.com/download/audio/2022/01/18/audio_d0a13f69d2.mp3?filename=soft-acoustic-104928.mp3',
            mediaType: 'audio',
            volume: 0.4,
            speed: 1,
            opacity: 1,
            rotation: 0,
            scale: 1
          }
        ]
      }
    ],
    history: [
      {
        timestamp: new Date(Date.now() - 3600000 * 24 * 2).toISOString(),
        action: 'Project Created',
        version: 1,
        summary: 'Initialized 3D animation project with character reference.'
      }
    ]
  }
];

export class Database {
  private static projects: Project[] = [];
  private static jobs: AIJob[] = [];
  private static mediaAssets: MediaAsset[] = [];
  private static initialized = false;

  private static init() {
    if (this.initialized) return;
    try {
      if (fs.existsSync(PROJECTS_FILE)) {
        const raw = fs.readFileSync(PROJECTS_FILE, 'utf-8');
        this.projects = JSON.parse(raw);
      } else {
        this.projects = DEFAULT_PROJECTS;
        this.saveProjects();
      }

      if (fs.existsSync(JOBS_FILE)) {
        const raw = fs.readFileSync(JOBS_FILE, 'utf-8');
        this.jobs = JSON.parse(raw);
      } else {
        this.jobs = [];
        this.saveJobs();
      }

      if (fs.existsSync(MEDIA_FILE)) {
        const raw = fs.readFileSync(MEDIA_FILE, 'utf-8');
        this.mediaAssets = JSON.parse(raw);
      } else {
        this.mediaAssets = [];
        this.saveMedia();
      }
    } catch (e) {
      console.error('Error loading db:', e);
      this.projects = DEFAULT_PROJECTS;
    }
    this.initialized = true;
  }

  private static saveMedia() {
    try {
      fs.writeFileSync(MEDIA_FILE, JSON.stringify(this.mediaAssets, null, 2), 'utf-8');
    } catch (e) {
      console.error('Failed to save media to file', e);
    }
  }

  private static saveProjects() {
    try {
      fs.writeFileSync(PROJECTS_FILE, JSON.stringify(this.projects, null, 2), 'utf-8');
    } catch (e) {
      console.error('Failed to save projects to file', e);
    }
  }

  private static saveJobs() {
    try {
      fs.writeFileSync(JOBS_FILE, JSON.stringify(this.jobs, null, 2), 'utf-8');
    } catch (e) {
      console.error('Failed to save jobs to file', e);
    }
  }

  public static getProjects(query?: { search?: string; style?: string; trash?: boolean; sort?: string }): Project[] {
    this.init();
    let result = [...this.projects];

    const isTrash = query?.trash === true || query?.trash === ('true' as any);
    result = result.filter(p => !!p.isTrash === isTrash);

    if (query?.search) {
      const q = query.search.toLowerCase();
      result = result.filter(p =>
        p.title.toLowerCase().includes(q) ||
        p.description.toLowerCase().includes(q) ||
        p.tags.some(t => t.toLowerCase().includes(q))
      );
    }

    if (query?.style && query.style !== 'all') {
      result = result.filter(p => p.settings.defaultStyle === query.style);
    }

    if (query?.sort === 'oldest') {
      result.sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime());
    } else if (query?.sort === 'title') {
      result.sort((a, b) => a.title.localeCompare(b.title));
    } else {
      // Default: newest updated
      result.sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime());
    }

    return result;
  }

  public static getProjectById(id: string): Project | null {
    this.init();
    return this.projects.find(p => p.id === id) || null;
  }

  public static createProject(data: Partial<Project>): Project {
    this.init();
    const now = new Date().toISOString();
    const id = 'proj-' + Date.now() + '-' + Math.random().toString(36).substring(2, 7);

    const newProject: Project = {
      id,
      title: data.title || 'Untitled AI Masterpiece',
      description: data.description || 'Generated with CinePulse AI Video Studio',
      aspectRatio: data.aspectRatio || '16:9',
      resolution: data.resolution || '1080p',
      fps: data.fps || 30,
      duration: data.duration || 10,
      thumbnail: data.thumbnail || 'https://images.unsplash.com/photo-1574717024653-61fd2cf4d44d?auto=format&fit=crop&w=1200&q=80',
      createdAt: now,
      updatedAt: now,
      isTrash: false,
      version: 1,
      tags: data.tags || ['AI Video', 'Production'],
      scenes: data.scenes || [
        {
          id: 'scene-1',
          sceneNumber: 1,
          title: 'Opening Scene',
          scriptText: 'A breathtaking cinematic opening to capture the audience.',
          visualPrompt: 'Cinematic wide angle shot, dramatic lighting, 8k resolution, ultra detailed',
          style: data.settings?.defaultStyle || 'realistic-cinematic',
          duration: 5,
          cameraMovement: 'slow-pan-right',
          cameraAngle: 'eye-level',
          lighting: 'cinematic-golden',
          characterNotes: 'Hero protagonist',
          mediaUrl: 'https://images.unsplash.com/photo-1536440136628-849c177e76a1?auto=format&fit=crop&w=1200&q=80',
          mediaType: 'video',
          status: 'ready'
        }
      ],
      tracks: data.tracks || [
        {
          id: 'track-v1',
          name: 'Video Track 1',
          type: 'video',
          color: '#6366f1',
          muted: false,
          locked: false,
          clips: [
            {
              id: 'clip-1',
              title: 'Opening Scene',
              start: 0,
              duration: 5,
              sourceStart: 0,
              mediaUrl: 'https://images.unsplash.com/photo-1536440136628-849c177e76a1?auto=format&fit=crop&w=1200&q=80',
              mediaType: 'video',
              volume: 1,
              speed: 1,
              opacity: 1,
              rotation: 0,
              scale: 1
            }
          ]
        },
        {
          id: 'track-a1',
          name: 'Audio / Music',
          type: 'audio',
          color: '#06b6d4',
          muted: false,
          locked: false,
          clips: []
        },
        {
          id: 'track-s1',
          name: 'Subtitles',
          type: 'subtitle',
          color: '#f59e0b',
          muted: false,
          locked: false,
          clips: []
        }
      ],
      settings: {
        defaultStyle: data.settings?.defaultStyle || 'realistic-cinematic',
        defaultVoice: data.settings?.defaultVoice || 'voice-marcus-cinema',
        cameraMovement: data.settings?.cameraMovement || 'dolly-in',
        lightingPreset: data.settings?.lightingPreset || 'cinematic',
        negativePrompt: data.settings?.negativePrompt || 'blurry, distorted, low quality, artifacts',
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
      history: [
        {
          timestamp: now,
          action: 'Project Created',
          version: 1,
          summary: 'New project initialized in studio workspace.'
        }
      ]
    };

    this.projects.unshift(newProject);
    this.saveProjects();
    return newProject;
  }

  public static updateProject(id: string, updates: Partial<Project>, actionSummary?: string): Project | null {
    this.init();
    const index = this.projects.findIndex(p => p.id === id);
    if (index === -1) return null;

    const existing = this.projects[index];
    const newVersion = (existing.version || 1) + 1;
    const now = new Date().toISOString();

    const historyEntry = actionSummary ? {
      timestamp: now,
      action: actionSummary,
      version: newVersion,
      summary: actionSummary
    } : null;

    const updatedProject: Project = {
      ...existing,
      ...updates,
      id: existing.id,
      version: newVersion,
      updatedAt: now,
      history: historyEntry ? [historyEntry, ...(existing.history || [])] : existing.history
    };

    this.projects[index] = updatedProject;
    this.saveProjects();
    return updatedProject;
  }

  public static duplicateProject(id: string): Project | null {
    this.init();
    const source = this.projects.find(p => p.id === id);
    if (!source) return null;

    const copy = JSON.parse(JSON.stringify(source));
    copy.id = 'proj-' + Date.now() + '-' + Math.random().toString(36).substring(2, 7);
    copy.title = `${source.title} (Copy)`;
    copy.createdAt = new Date().toISOString();
    copy.updatedAt = new Date().toISOString();
    copy.version = 1;
    copy.isTrash = false;
    copy.history = [{
      timestamp: new Date().toISOString(),
      action: 'Project Duplicated',
      version: 1,
      summary: `Cloned from "${source.title}".`
    }];

    this.projects.unshift(copy);
    this.saveProjects();
    return copy;
  }

  public static softDeleteProject(id: string): boolean {
    this.init();
    const p = this.projects.find(proj => proj.id === id);
    if (!p) return false;
    p.isTrash = true;
    p.updatedAt = new Date().toISOString();
    this.saveProjects();
    return true;
  }

  public static restoreProject(id: string): boolean {
    this.init();
    const p = this.projects.find(proj => proj.id === id);
    if (!p) return false;
    p.isTrash = false;
    p.updatedAt = new Date().toISOString();
    this.saveProjects();
    return true;
  }

  public static purgeProject(id: string): boolean {
    this.init();
    const lenBefore = this.projects.length;
    this.projects = this.projects.filter(p => p.id !== id);
    if (this.projects.length !== lenBefore) {
      this.saveProjects();
      return true;
    }
    return false;
  }

  public static emptyTrash(): number {
    this.init();
    const count = this.projects.filter(p => p.isTrash).length;
    this.projects = this.projects.filter(p => !p.isTrash);
    this.saveProjects();
    return count;
  }

  // Jobs
  public static createJob(job: Partial<AIJob>): AIJob {
    this.init();
    const newJob: AIJob = {
      id: 'job-' + Date.now() + '-' + Math.random().toString(36).substring(2, 6),
      projectId: job.projectId || '',
      type: job.type || 'text-to-video',
      status: job.status || 'queued',
      progress: job.progress || 0,
      resultUrl: job.resultUrl,
      error: job.error,
      metadata: job.metadata || {},
      createdAt: new Date().toISOString()
    };
    this.jobs.unshift(newJob);
    this.saveJobs();
    return newJob;
  }

  public static getJob(id: string): AIJob | null {
    this.init();
    return this.jobs.find(j => j.id === id) || null;
  }

  public static getJobsByProject(projectId: string, type?: string): AIJob[] {
    this.init();
    return this.jobs.filter(
      j => j.projectId === projectId && (!type || j.type === type)
    );
  }

  public static updateJob(id: string, updates: Partial<AIJob>): AIJob | null {
    this.init();
    const j = this.jobs.find(job => job.id === id);
    if (!j) return null;
    Object.assign(j, updates);
    this.saveJobs();
    return j;
  }

  // Media Assets
  public static getMediaAssets(type?: string): MediaAsset[] {
    this.init();
    if (type && type !== 'all') {
      return this.mediaAssets.filter(m => m.type === type);
    }
    return [...this.mediaAssets];
  }

  public static getMediaAssetById(id: string): MediaAsset | null {
    this.init();
    return this.mediaAssets.find(m => m.id === id) || null;
  }

  public static addMediaAsset(asset: MediaAsset): MediaAsset {
    this.init();
    this.mediaAssets.unshift(asset);
    this.saveMedia();
    return asset;
  }

  public static updateMediaAsset(id: string, updates: Partial<MediaAsset>): MediaAsset | null {
    this.init();
    const asset = this.mediaAssets.find(m => m.id === id);
    if (!asset) return null;
    Object.assign(asset, updates);
    this.saveMedia();
    return asset;
  }

  public static deleteMediaAsset(id: string): boolean {
    this.init();
    const asset = this.mediaAssets.find(m => m.id === id);
    if (!asset) return false;

    const safeName = path.basename(asset.filename);
    const filePath = path.resolve(UPLOADS_DIR, safeName);
    if (filePath.startsWith(path.resolve(UPLOADS_DIR)) && fs.existsSync(filePath)) {
      try {
        fs.unlinkSync(filePath);
      } catch (e) {
        console.error('Failed to unlink media file:', e);
      }
    }

    this.mediaAssets = this.mediaAssets.filter(m => m.id !== id);
    this.saveMedia();
    return true;
  }
}
