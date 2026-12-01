import fs from 'fs';
import path from 'path';
import { AIJob, MediaAsset } from '../types.js';
import { Database, UPLOADS_DIR } from '../db.js';
import { VIDEO_STYLES } from '../constants.js';
import { ProviderConfig, ProviderId } from '../services/providerConfig.js';

export type VideoProviderChoice = 'auto' | 'runway' | 'luma' | 'replicate' | 'openai';

export interface VideoGenRequest {
  userId: string;
  projectId: string;
  prompt: string;
  negativePrompt?: string;
  style: string;
  aspectRatio: string;
  duration: number;
  resolution?: string;
  cameraMovement?: string;
  cameraAngle?: string;
  lighting?: string;
  characterReferenceUrl?: string;
  motionIntensity?: number;
  sourceImageUrl?: string;
  provider?: VideoProviderChoice;
}

export class ProviderNotConfiguredError extends Error {
  public code = 'PROVIDER_NOT_CONFIGURED';
  public statusCode = 428;
  public provider: string;
  constructor(provider: string, message: string) {
    super(message);
    this.provider = provider;
  }
}

const cancelledJobs = new Set<string>();

async function saveGeneratedVideoLocally(
  userId: string,
  videoUrl: string,
  prefix: string
): Promise<string> {
  try {
    const res = await fetch(videoUrl);
    if (!res.ok) return videoUrl;
    const buf = Buffer.from(await res.arrayBuffer());
    if (buf.length === 0) return videoUrl;

    const filename = `${prefix}-${Date.now()}-${Math.random().toString(36).substring(2, 7)}.mp4`;
    const filePath = path.join(UPLOADS_DIR, filename);
    fs.writeFileSync(filePath, buf);

    const localUrl = `/api/media/files/${encodeURIComponent(filename)}`;
    const asset: MediaAsset = {
      id: 'media-ai-' + Date.now(),
      name: filename,
      originalName: filename,
      filename,
      type: 'video',
      mimeType: 'video/mp4',
      extension: 'MP4',
      size: buf.length,
      url: localUrl,
      createdAt: new Date().toISOString()
    };
    await Database.addMediaAsset(userId, asset);
    return localUrl;
  } catch {
    return videoUrl;
  }
}

export class AIVideoAdapter {
  public static async cancelJob(jobId: string, userId: string): Promise<boolean> {
    const job = await Database.getJob(jobId, userId);
    if (!job || job.status === 'completed' || job.status === 'failed') return false;
    cancelledJobs.add(jobId);
    await Database.updateJob(jobId, {
      status: 'failed',
      error: 'Generation cancelled by user.'
    });
    return true;
  }

  private static resolveProvider(choice?: VideoProviderChoice): { id: ProviderId; key: string } {
    const order: ProviderId[] =
      choice && choice !== 'auto'
        ? [choice as ProviderId]
        : ['runway', 'luma', 'replicate', 'openai'];

    for (const id of order) {
      const key = ProviderConfig.getKey(id);
      if (key) return { id, key };
    }

    if (choice && choice !== 'auto') {
      throw new ProviderNotConfiguredError(
        choice,
        `The selected AI video provider ("${choice}") is not configured. Open Settings → AI Provider Credentials or set its API key in .env to generate real AI videos.`
      );
    }

    throw new ProviderNotConfiguredError(
      'video',
      'No AI video provider key is configured (Runway, Luma Dream Machine, Replicate, or OpenAI). Open Settings to connect a provider key.'
    );
  }

  public static async generateVideo(req: VideoGenRequest): Promise<AIJob> {
    const styleObj = VIDEO_STYLES.find(s => s.id === req.style) || VIDEO_STYLES[0];
    const resolved = this.resolveProvider(req.provider);

    const enrichedPrompt = [
      req.prompt.trim(),
      styleObj.promptModifier,
      req.cameraMovement ? `Camera movement: ${req.cameraMovement}` : '',
      req.cameraAngle ? `Camera angle: ${req.cameraAngle}` : '',
      req.lighting ? `Lighting: ${req.lighting}` : ''
    ]
      .filter(Boolean)
      .join('. ');

    const job = await Database.createJob(req.userId, {
      projectId: req.projectId,
      type: req.sourceImageUrl ? 'image-to-video' : 'text-to-video',
      status: 'queued',
      progress: 5,
      metadata: {
        prompt: req.prompt,
        enrichedPrompt,
        negativePrompt: req.negativePrompt || '',
        style: req.style,
        styleName: styleObj.name,
        aspectRatio: req.aspectRatio,
        duration: req.duration,
        provider: resolved.id,
        isLiveAdapter: true,
        stage: `Submitting task to ${resolved.id}...`
      }
    });

    this.runProviderPipeline(job.id, resolved.id, resolved.key, enrichedPrompt, req).catch(async err => {
      if (!cancelledJobs.has(job.id)) {
        await Database.updateJob(job.id, {
          status: 'failed',
          error: err?.message || `AI provider (${resolved.id}) request failed.`
        });
      }
    });

    return job;
  }

  private static async runProviderPipeline(
    jobId: string,
    provider: ProviderId,
    apiKey: string,
    prompt: string,
    req: VideoGenRequest
  ) {
    await Database.updateJob(jobId, { status: 'processing', progress: 15 });

    let externalResultUrl = '';

    if (provider === 'luma') {
      externalResultUrl = await this.runLumaGeneration(jobId, apiKey, prompt, req);
    } else if (provider === 'runway') {
      externalResultUrl = await this.runRunwayGeneration(jobId, apiKey, prompt, req);
    } else if (provider === 'replicate') {
      externalResultUrl = await this.runReplicateGeneration(jobId, apiKey, prompt, req);
    } else if (provider === 'openai') {
      externalResultUrl = await this.runOpenAIGeneration(jobId, apiKey, prompt, req);
    } else {
      throw new Error(`Unsupported video provider: ${provider}`);
    }

    if (cancelledJobs.has(jobId)) return;

    const finalUrl = await saveGeneratedVideoLocally(req.userId, externalResultUrl, `ai-${provider}`);
    const curMeta = (await Database.getJob(jobId))?.metadata;

    await Database.updateJob(jobId, {
      status: 'completed',
      progress: 100,
      resultUrl: finalUrl,
      metadata: {
        ...curMeta,
        stage: 'Completed'
      }
    });
  }

  private static async runLumaGeneration(
    jobId: string,
    apiKey: string,
    prompt: string,
    req: VideoGenRequest
  ): Promise<string> {
    const body: any = {
      prompt,
      aspect_ratio: ['16:9', '9:16', '1:1', '21:9'].includes(req.aspectRatio)
        ? req.aspectRatio
        : '16:9'
    };
    if (req.sourceImageUrl && req.sourceImageUrl.startsWith('http')) {
      body.keyframes = { frame0: { type: 'image', url: req.sourceImageUrl } };
    }

    const createRes = await fetch('https://api.lumalabs.ai/dream-machine/v1/generations', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(body)
    });

    const created = await createRes.json().catch(() => ({}));
    if (!createRes.ok || !created.id) {
      throw new Error(created.detail || created.message || `Luma API error (${createRes.status})`);
    }

    const curMetaLuma = (await Database.getJob(jobId))?.metadata;
    await Database.updateJob(jobId, {
      progress: 30,
      metadata: { ...curMetaLuma, externalId: created.id, stage: 'Luma Dream Machine rendering...' }
    });

    for (let attempt = 0; attempt < 90; attempt++) {
      if (cancelledJobs.has(jobId)) throw new Error('Cancelled');
      await new Promise(r => setTimeout(r, 3000));

      const pollRes = await fetch(`https://api.lumalabs.ai/dream-machine/v1/generations/${created.id}`, {
        headers: { Authorization: `Bearer ${apiKey}` }
      });
      const statusData = await pollRes.json().catch(() => ({}));
      if (statusData.state === 'completed' && statusData.assets?.video) {
        return statusData.assets.video;
      }
      if (statusData.state === 'failed') {
        throw new Error(statusData.failure_reason || 'Luma generation failed');
      }
      Database.updateJob(jobId, { progress: Math.min(92, 30 + attempt * 2) });
    }
    throw new Error('Luma generation timed out');
  }

  private static async runRunwayGeneration(
    jobId: string,
    apiKey: string,
    prompt: string,
    req: VideoGenRequest
  ): Promise<string> {
    if (!req.sourceImageUrl || !req.sourceImageUrl.startsWith('http')) {
      throw new Error('Runway Gen-3 Image-to-Video requires a public HTTPS sourceImageUrl.');
    }

    const createRes = await fetch('https://api.dev.runwayml.com/v1/image_to_video', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'X-Runway-Version': '2024-11-06',
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        model: 'gen3a_turbo',
        promptImage: req.sourceImageUrl,
        promptText: prompt.slice(0, 500),
        duration: req.duration >= 10 ? 10 : 5,
        ratio: req.aspectRatio === '9:16' ? '768:1280' : '1280:768'
      })
    });

    const created = await createRes.json().catch(() => ({}));
    if (!createRes.ok || !created.id) {
      throw new Error(created.error || created.message || `Runway API error (${createRes.status})`);
    }

    const curMetaRunway = (await Database.getJob(jobId))?.metadata;
    await Database.updateJob(jobId, {
      progress: 30,
      metadata: { ...curMetaRunway, externalId: created.id, stage: 'Runway Gen-3 rendering...' }
    });

    for (let attempt = 0; attempt < 90; attempt++) {
      if (cancelledJobs.has(jobId)) throw new Error('Cancelled');
      await new Promise(r => setTimeout(r, 3000));

      const pollRes = await fetch(`https://api.dev.runwayml.com/v1/tasks/${created.id}`, {
        headers: {
          Authorization: `Bearer ${apiKey}`,
          'X-Runway-Version': '2024-11-06'
        }
      });
      const task = await pollRes.json().catch(() => ({}));
      if (task.status === 'SUCCEEDED' && task.output?.[0]) {
        return task.output[0];
      }
      if (task.status === 'FAILED') {
        throw new Error(task.failure || 'Runway generation failed');
      }
      Database.updateJob(jobId, { progress: Math.min(92, 30 + attempt * 2) });
    }
    throw new Error('Runway generation timed out');
  }

  private static async runReplicateGeneration(
    jobId: string,
    apiKey: string,
    prompt: string,
    req: VideoGenRequest
  ): Promise<string> {
    const input: any = { prompt };
    if (req.sourceImageUrl && req.sourceImageUrl.startsWith('http')) {
      input.first_frame_image = req.sourceImageUrl;
    }

    const createRes = await fetch('https://api.replicate.com/v1/models/minimax/video-01/predictions', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({ input })
    });

    const pred = await createRes.json().catch(() => ({}));
    if (!createRes.ok || !pred.id) {
      throw new Error(pred.detail || pred.error || `Replicate API error (${createRes.status})`);
    }

    const curMetaRep = (await Database.getJob(jobId))?.metadata;
    await Database.updateJob(jobId, {
      progress: 25,
      metadata: { ...curMetaRep, externalId: pred.id, stage: 'Replicate model rendering...' }
    });

    for (let attempt = 0; attempt < 90; attempt++) {
      if (cancelledJobs.has(jobId)) throw new Error('Cancelled');
      await new Promise(r => setTimeout(r, 3000));

      const pollRes = await fetch(`https://api.replicate.com/v1/predictions/${pred.id}`, {
        headers: { Authorization: `Bearer ${apiKey}` }
      });
      const pData = await pollRes.json().catch(() => ({}));
      if (pData.status === 'succeeded' && pData.output) {
        return Array.isArray(pData.output) ? pData.output[0] : pData.output;
      }
      if (pData.status === 'failed' || pData.status === 'canceled') {
        throw new Error(pData.error || 'Replicate prediction failed');
      }
      Database.updateJob(jobId, { progress: Math.min(92, 25 + attempt * 2) });
    }
    throw new Error('Replicate prediction timed out');
  }

  private static async runOpenAIGeneration(
    jobId: string,
    apiKey: string,
    prompt: string,
    req: VideoGenRequest
  ): Promise<string> {
    const res = await fetch('https://api.openai.com/v1/videos', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        model: 'sora-2',
        prompt: prompt.slice(0, 1000),
        seconds: String(req.duration >= 8 ? 8 : 4),
        size: req.aspectRatio === '9:16' ? '720x1280' : '1280x720'
      })
    });

    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      throw new Error(data.error?.message || `OpenAI Video API error (${res.status})`);
    }

    if (data.url || data.data?.[0]?.url) {
      return data.url || data.data[0].url;
    }

    if (data.id) {
      for (let attempt = 0; attempt < 90; attempt++) {
        if (cancelledJobs.has(jobId)) throw new Error('Cancelled');
        await new Promise(r => setTimeout(r, 3000));

        const pollRes = await fetch(`https://api.openai.com/v1/videos/${data.id}`, {
          headers: { Authorization: `Bearer ${apiKey}` }
        });
        const vData = await pollRes.json().catch(() => ({}));
        if (vData.status === 'completed' && (vData.url || vData.download_url)) {
          return vData.url || vData.download_url;
        }
        if (vData.status === 'failed') {
          throw new Error(vData.error?.message || 'OpenAI video generation failed');
        }
        Database.updateJob(jobId, { progress: Math.min(92, 25 + attempt * 2) });
      }
    }

    throw new Error('OpenAI video generation did not return a playable video URL.');
  }
}
