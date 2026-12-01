import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { prisma } from './prismaClient.js';
import { Project, AIJob, MediaAsset } from './types.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const DATA_DIR = path.join(__dirname, 'data');
export const UPLOADS_DIR = path.join(__dirname, 'uploads');
export const EXPORTS_DIR = path.join(__dirname, 'exports');
export const CACHE_DIR = path.join(__dirname, 'cache');

for (const dir of [DATA_DIR, UPLOADS_DIR, EXPORTS_DIR, CACHE_DIR]) {
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
}

function createStarterProjectsTemplate(): Omit<Project, 'id' | 'createdAt' | 'updatedAt'>[] {
  return [
    {
      title: 'Neon Odyssey: Chronicles of 2099',
      description: 'An immersive cinematic cyberpunk narrative exploring autonomous sentient drones in Neo-Shinjuku.',
      aspectRatio: '16:9',
      resolution: '1080p',
      fps: 30,
      duration: 18,
      thumbnail: 'https://images.unsplash.com/photo-1542751371-adc38448a05e?auto=format&fit=crop&w=1200&q=80',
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
          outline: true
        }
      },
      scenes: [
        {
          id: 'scene-1',
          sceneNumber: 1,
          title: 'Aerial View of Neo-Shinjuku',
          scriptText: 'In the high altitudes above the rain-slicked towers, synthetic light fractures into endless purple rain.',
          visualPrompt: 'Wide aerial establishing shot of cyberpunk megacity at night, holographic advertisements glowing through heavy volumetric fog.',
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
          visualPrompt: 'Close up shot of a cybernetic humanoid character with glowing cyan biometric eye lenses.',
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
          visualPrompt: 'Low angle medium shot holding a floating geometric holographic sphere.',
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
              filter: 'contrast(1.15) saturate(1.2)'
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
              filter: 'contrast(1.2) hue-rotate(10deg)'
            }
          ]
        },
        {
          id: 'track-img-1',
          name: 'Image Overlay Track',
          type: 'image',
          color: '#a855f7',
          muted: false,
          locked: false,
          clips: []
        },
        {
          id: 'track-audio',
          name: 'Soundtrack & SFX',
          type: 'audio',
          color: '#06b6d4',
          muted: false,
          locked: false,
          clips: []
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
            }
          ]
        }
      ],
      history: [
        {
          timestamp: new Date().toISOString(),
          action: 'Starter Project Provisioned',
          version: 1,
          summary: 'Initialized starter Cyberpunk production in workspace.'
        }
      ]
    }
  ];
}

function rowToProject(row: any): Project {
  return {
    id: row.id,
    title: row.title,
    description: row.description,
    aspectRatio: row.aspectRatio as Project['aspectRatio'],
    resolution: row.resolution as Project['resolution'],
    fps: row.fps,
    duration: row.duration,
    thumbnail: row.thumbnail,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
    isTrash: row.isTrash,
    version: row.version,
    tags: JSON.parse(row.tagsJson || '[]'),
    scenes: JSON.parse(row.scenesJson || '[]'),
    tracks: JSON.parse(row.tracksJson || '[]'),
    settings: JSON.parse(row.settingsJson || '{}'),
    history: JSON.parse(row.historyJson || '[]')
  };
}

function rowToMedia(row: any): MediaAsset {
  return {
    id: row.id,
    name: row.name,
    originalName: row.originalName,
    filename: row.filename,
    type: row.type as MediaAsset['type'],
    mimeType: row.mimeType,
    extension: row.extension,
    size: row.size,
    duration: row.duration ?? undefined,
    width: row.width ?? undefined,
    height: row.height ?? undefined,
    url: row.url,
    createdAt: row.createdAt.toISOString()
  };
}

function rowToJob(row: any): AIJob {
  return {
    id: row.id,
    projectId: row.projectId,
    type: row.type as AIJob['type'],
    status: row.status as AIJob['status'],
    progress: row.progress,
    resultUrl: row.resultUrl ?? undefined,
    error: row.error ?? undefined,
    metadata: JSON.parse(row.metadataJson || '{}'),
    createdAt: row.createdAt.toISOString()
  };
}

export class Database {
  public static async seedStarterProjectsForUser(userId: string): Promise<void> {
    const existingCount = await prisma.project.count({ where: { userId } });
    if (existingCount > 0) return;

    const templates = createStarterProjectsTemplate();
    for (const tpl of templates) {
      await this.createProject(userId, tpl);
    }
  }

  public static async getProjects(
    userId: string,
    query?: { search?: string; style?: string; trash?: boolean; sort?: string }
  ): Promise<Project[]> {
    const isTrash = query?.trash === true || query?.trash === ('true' as any);
    const rows = await prisma.project.findMany({
      where: { userId, isTrash },
      orderBy:
        query?.sort === 'oldest'
          ? { createdAt: 'asc' }
          : query?.sort === 'title'
          ? { title: 'asc' }
          : { updatedAt: 'desc' }
    });

    let result = rows.map(rowToProject);

    if (query?.search) {
      const q = query.search.toLowerCase();
      result = result.filter(
        p =>
          p.title.toLowerCase().includes(q) ||
          p.description.toLowerCase().includes(q) ||
          p.tags.some(t => t.toLowerCase().includes(q))
      );
    }

    if (query?.style && query.style !== 'all') {
      result = result.filter(p => p.settings.defaultStyle === query.style);
    }

    return result;
  }

  public static async getProjectById(id: string, userId: string): Promise<Project | null> {
    const row = await prisma.project.findFirst({ where: { id, userId } });
    return row ? rowToProject(row) : null;
  }

  public static async createProject(userId: string, data: Partial<Project>): Promise<Project> {
    const now = new Date().toISOString();
    const id = 'proj-' + Date.now() + '-' + Math.random().toString(36).substring(2, 7);

    const defaultSettings = {
      defaultStyle: data.settings?.defaultStyle || 'realistic-cinematic',
      defaultVoice: data.settings?.defaultVoice || 'voice-marcus-cinema',
      cameraMovement: data.settings?.cameraMovement || 'dolly-in',
      lightingPreset: data.settings?.lightingPreset || 'cinematic',
      negativePrompt: data.settings?.negativePrompt || 'blurry, distorted, low quality, artifacts',
      musicVolume: data.settings?.musicVolume ?? 0.6,
      voiceVolume: data.settings?.voiceVolume ?? 1.0,
      subtitlesEnabled: data.settings?.subtitlesEnabled ?? true,
      subtitleStyle: data.settings?.subtitleStyle || {
        fontFamily: 'Plus Jakarta Sans',
        fontSize: 22,
        textColor: '#ffffff',
        bgColor: 'rgba(0,0,0,0.7)',
        highlightColor: '#6366f1',
        position: 'bottom',
        animation: 'karaoke',
        outline: true
      }
    };

    const defaultScenes = data.scenes || [
      {
        id: 'scene-1',
        sceneNumber: 1,
        title: 'Opening Scene',
        scriptText: 'A breathtaking cinematic opening to capture the audience.',
        visualPrompt: 'Cinematic wide angle shot, dramatic lighting, 8k resolution, ultra detailed',
        style: defaultSettings.defaultStyle,
        duration: 5,
        cameraMovement: 'slow-pan-right',
        cameraAngle: 'eye-level',
        lighting: 'cinematic-golden',
        characterNotes: 'Hero protagonist',
        mediaUrl: 'https://images.unsplash.com/photo-1536440136628-849c177e76a1?auto=format&fit=crop&w=1200&q=80',
        mediaType: 'video',
        status: 'ready'
      }
    ];

    const defaultTracks = data.tracks || [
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
        id: 'track-img-1',
        name: 'Image Overlay',
        type: 'image',
        color: '#a855f7',
        muted: false,
        locked: false,
        clips: []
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
    ];

    const defaultHistory = data.history || [
      {
        timestamp: now,
        action: 'Project Created',
        version: 1,
        summary: 'New project initialized in studio workspace.'
      }
    ];

    const row = await prisma.project.create({
      data: {
        id,
        userId,
        title: data.title || 'Untitled AI Masterpiece',
        description: data.description || 'Generated with CinePulse AI Video Studio',
        aspectRatio: data.aspectRatio || '16:9',
        resolution: data.resolution || '1080p',
        fps: data.fps || 30,
        duration: data.duration || 10,
        thumbnail:
          data.thumbnail ||
          'https://images.unsplash.com/photo-1574717024653-61fd2cf4d44d?auto=format&fit=crop&w=1200&q=80',
        isTrash: false,
        version: data.version || 1,
        tagsJson: JSON.stringify(data.tags || ['AI Video', 'Production']),
        scenesJson: JSON.stringify(defaultScenes),
        tracksJson: JSON.stringify(defaultTracks),
        settingsJson: JSON.stringify(defaultSettings),
        historyJson: JSON.stringify(defaultHistory)
      }
    });

    return rowToProject(row);
  }

  public static async updateProject(
    id: string,
    userId: string,
    updates: Partial<Project>,
    actionSummary?: string
  ): Promise<Project | null> {
    const existingRow = await prisma.project.findFirst({ where: { id, userId } });
    if (!existingRow) return null;

    const existing = rowToProject(existingRow);
    const newVersion = (existing.version || 1) + 1;
    const now = new Date().toISOString();

    const nextHistory = actionSummary
      ? [
          { timestamp: now, action: actionSummary, version: newVersion, summary: actionSummary },
          ...(existing.history || [])
        ]
      : existing.history;

    const updatedRow = await prisma.project.update({
      where: { id },
      data: {
        title: updates.title ?? existing.title,
        description: updates.description ?? existing.description,
        aspectRatio: updates.aspectRatio ?? existing.aspectRatio,
        resolution: updates.resolution ?? existing.resolution,
        fps: updates.fps ?? existing.fps,
        duration: updates.duration ?? existing.duration,
        thumbnail: updates.thumbnail ?? existing.thumbnail,
        isTrash: updates.isTrash ?? existing.isTrash,
        version: newVersion,
        tagsJson: updates.tags ? JSON.stringify(updates.tags) : existingRow.tagsJson,
        scenesJson: updates.scenes ? JSON.stringify(updates.scenes) : existingRow.scenesJson,
        tracksJson: updates.tracks ? JSON.stringify(updates.tracks) : existingRow.tracksJson,
        settingsJson: updates.settings ? JSON.stringify(updates.settings) : existingRow.settingsJson,
        historyJson: JSON.stringify(nextHistory)
      }
    });

    return rowToProject(updatedRow);
  }

  public static async duplicateProject(id: string, userId: string): Promise<Project | null> {
    const source = await this.getProjectById(id, userId);
    if (!source) return null;

    return this.createProject(userId, {
      ...source,
      title: `${source.title} (Copy)`,
      isTrash: false,
      version: 1,
      history: [
        {
          timestamp: new Date().toISOString(),
          action: 'Project Duplicated',
          version: 1,
          summary: `Cloned from "${source.title}".`
        }
      ]
    });
  }

  public static async softDeleteProject(id: string, userId: string): Promise<boolean> {
    const res = await prisma.project.updateMany({
      where: { id, userId },
      data: { isTrash: true }
    });
    return res.count > 0;
  }

  public static async restoreProject(id: string, userId: string): Promise<boolean> {
    const res = await prisma.project.updateMany({
      where: { id, userId },
      data: { isTrash: false }
    });
    return res.count > 0;
  }

  public static async purgeProject(id: string, userId: string): Promise<boolean> {
    const res = await prisma.project.deleteMany({
      where: { id, userId }
    });
    return res.count > 0;
  }

  public static async emptyTrash(userId: string): Promise<number> {
    const res = await prisma.project.deleteMany({
      where: { userId, isTrash: true }
    });
    return res.count;
  }

  // Jobs
  public static async createJob(userId: string, job: Partial<AIJob>): Promise<AIJob> {
    const id = 'job-' + Date.now() + '-' + Math.random().toString(36).substring(2, 6);
    const row = await prisma.aIJob.create({
      data: {
        id,
        userId,
        projectId: job.projectId || '',
        type: job.type || 'text-to-video',
        status: job.status || 'queued',
        progress: job.progress || 0,
        resultUrl: job.resultUrl || null,
        error: job.error || null,
        metadataJson: JSON.stringify(job.metadata || {})
      }
    });
    return rowToJob(row);
  }

  public static async getJob(id: string, userId?: string): Promise<AIJob | null> {
    const row = await prisma.aIJob.findFirst({
      where: userId ? { id, userId } : { id }
    });
    return row ? rowToJob(row) : null;
  }

  public static async getJobsByProject(
    projectId: string,
    userId: string,
    type?: string
  ): Promise<AIJob[]> {
    const rows = await prisma.aIJob.findMany({
      where: { projectId, userId, ...(type ? { type } : {}) },
      orderBy: { createdAt: 'desc' }
    });
    return rows.map(rowToJob);
  }

  public static async updateJob(id: string, updates: Partial<AIJob>): Promise<AIJob | null> {
    const existing = await prisma.aIJob.findUnique({ where: { id } });
    if (!existing) return null;

    const row = await prisma.aIJob.update({
      where: { id },
      data: {
        status: updates.status ?? existing.status,
        progress: updates.progress ?? existing.progress,
        resultUrl: updates.resultUrl !== undefined ? updates.resultUrl : existing.resultUrl,
        error: updates.error !== undefined ? updates.error : existing.error,
        metadataJson: updates.metadata ? JSON.stringify(updates.metadata) : existing.metadataJson
      }
    });
    return rowToJob(row);
  }

  // Media Assets
  public static async getMediaAssets(userId: string, type?: string): Promise<MediaAsset[]> {
    const rows = await prisma.mediaAsset.findMany({
      where: { userId, ...(type && type !== 'all' ? { type } : {}) },
      orderBy: { createdAt: 'desc' }
    });
    return rows.map(rowToMedia);
  }

  public static async getMediaAssetById(id: string, userId?: string): Promise<MediaAsset | null> {
    const row = await prisma.mediaAsset.findFirst({
      where: userId ? { id, userId } : { id }
    });
    return row ? rowToMedia(row) : null;
  }

  public static async isMediaOwnedByUser(filename: string, userId: string): Promise<boolean> {
    const count = await prisma.mediaAsset.count({
      where: { filename, userId }
    });
    return count > 0;
  }

  public static async isExportOwnedByUser(filename: string, userId: string): Promise<boolean> {
    const jobs = await prisma.aIJob.findMany({
      where: { userId, type: 'export', status: 'completed' }
    });
    return jobs.some(j => {
      const meta = JSON.parse(j.metadataJson || '{}');
      return meta.filename === filename;
    });
  }

  public static async addMediaAsset(userId: string, asset: MediaAsset): Promise<MediaAsset> {
    const row = await prisma.mediaAsset.create({
      data: {
        id: asset.id,
        userId,
        name: asset.name,
        originalName: asset.originalName,
        filename: asset.filename,
        type: asset.type,
        mimeType: asset.mimeType,
        extension: asset.extension,
        size: asset.size,
        duration: asset.duration ?? null,
        width: asset.width ?? null,
        height: asset.height ?? null,
        url: asset.url
      }
    });
    return rowToMedia(row);
  }

  public static async updateMediaAsset(
    id: string,
    userId: string,
    updates: Partial<MediaAsset>
  ): Promise<MediaAsset | null> {
    const existing = await prisma.mediaAsset.findFirst({ where: { id, userId } });
    if (!existing) return null;

    const row = await prisma.mediaAsset.update({
      where: { id },
      data: {
        name: updates.name ?? existing.name,
        duration: updates.duration !== undefined ? updates.duration : existing.duration,
        width: updates.width !== undefined ? updates.width : existing.width,
        height: updates.height !== undefined ? updates.height : existing.height
      }
    });
    return rowToMedia(row);
  }

  public static async deleteMediaAsset(id: string, userId: string): Promise<boolean> {
    const asset = await prisma.mediaAsset.findFirst({ where: { id, userId } });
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

    await prisma.mediaAsset.delete({ where: { id } });
    return true;
  }
}
