import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import { spawn, ChildProcess, execFile } from 'child_process';
import ffmpegStatic from 'ffmpeg-static';
import { Database, UPLOADS_DIR, EXPORTS_DIR, CACHE_DIR } from '../db.js';
import { AISubtitleAdapter, SubtitleCue } from '../adapters/aiSubtitleAdapter.js';
import { AIJob, Project, TimelineClip, TimelineTrack } from '../types.js';

export type ExportFormat = 'mp4' | 'webm' | 'mp3' | 'wav' | 'srt' | 'vtt';
export type ExportResolution = '480p' | '720p' | '1080p' | '2K' | '4K';
export type ExportAspectRatio = '16:9' | '9:16' | '1:1' | '4:5' | '21:9';
export type ExportQuality = 'draft' | 'high' | 'maximum';

export interface ExportRequest {
  userId: string;
  project: Project;
  format: ExportFormat;
  resolution: ExportResolution;
  aspectRatio: ExportAspectRatio;
  fps: number;
  qualityPreset: ExportQuality;
  burnSubtitles: boolean;
}

const runningProcesses = new Map<string, ChildProcess>();

export function getFFmpegBinary(): string {
  return process.env.FFMPEG_PATH || (ffmpegStatic as unknown as string) || 'ffmpeg';
}

function getDimensions(
  resolution: ExportResolution,
  aspectRatio: ExportAspectRatio
): { width: number; height: number } {
  const shortEdgeMap: Record<ExportResolution, number> = {
    '480p': 480,
    '720p': 720,
    '1080p': 1080,
    '2K': 1440,
    '4K': 2160
  };
  const ratioMap: Record<ExportAspectRatio, [number, number]> = {
    '16:9': [16, 9],
    '9:16': [9, 16],
    '1:1': [1, 1],
    '4:5': [4, 5],
    '21:9': [21, 9]
  };

  const base = shortEdgeMap[resolution] || 1080;
  const [rw, rh] = ratioMap[aspectRatio] || [16, 9];

  let w: number;
  let h: number;
  if (rw >= rh) {
    h = base;
    w = Math.round((base * rw) / rh);
  } else {
    w = base;
    h = Math.round((base * rh) / rw);
  }

  // Ensure even dimensions required by yuv420p / libx264
  return {
    width: Math.max(2, Math.round(w / 2) * 2),
    height: Math.max(2, Math.round(h / 2) * 2)
  };
}

function isImagePathOrUrl(url: string, mediaType: string): boolean {
  if (mediaType === 'image') return true;
  if (/\.(png|jpe?g|webp|gif|bmp)(\?|$)/i.test(url)) return true;
  if (url.includes('images.unsplash.com') && !/\.(mp4|mov|webm)(\?|$)/i.test(url)) return true;
  return false;
}

async function resolveMediaFile(mediaUrl: string): Promise<string | null> {
  if (!mediaUrl) return null;

  // Local uploaded file served via /api/media/files/:filename
  const localPrefix = '/api/media/files/';
  if (mediaUrl.startsWith(localPrefix)) {
    const rawName = decodeURIComponent(mediaUrl.slice(localPrefix.length));
    const safeName = path.basename(rawName);
    const localPath = path.resolve(UPLOADS_DIR, safeName);
    if (localPath.startsWith(path.resolve(UPLOADS_DIR)) && fs.existsSync(localPath)) {
      return localPath;
    }
    return null;
  }

  // Remote URL -> download and cache locally in server/cache
  if (mediaUrl.startsWith('http://') || mediaUrl.startsWith('https://')) {
    const hash = crypto.createHash('sha1').update(mediaUrl).digest('hex').slice(0, 16);
    let ext = '.bin';
    if (/\.mp4(\?|$)/i.test(mediaUrl)) ext = '.mp4';
    else if (/\.webm(\?|$)/i.test(mediaUrl)) ext = '.webm';
    else if (/\.mov(\?|$)/i.test(mediaUrl)) ext = '.mov';
    else if (/\.mp3(\?|$)/i.test(mediaUrl)) ext = '.mp3';
    else if (/\.wav(\?|$)/i.test(mediaUrl)) ext = '.wav';
    else if (/\.png(\?|$)/i.test(mediaUrl)) ext = '.png';
    else if (/\.(jpg|jpeg)(\?|$)/i.test(mediaUrl) || mediaUrl.includes('images.unsplash.com')) ext = '.jpg';

    const cachedPath = path.join(CACHE_DIR, `${hash}${ext}`);
    if (fs.existsSync(cachedPath) && fs.statSync(cachedPath).size > 0) {
      return cachedPath;
    }

    try {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 15000);
      const res = await fetch(mediaUrl, { signal: controller.signal });
      clearTimeout(timeout);
      if (!res.ok) return null;

      const contentType = res.headers.get('content-type') || '';
      let finalPath = cachedPath;
      if (ext === '.bin') {
        if (contentType.includes('image/png')) finalPath = path.join(CACHE_DIR, `${hash}.png`);
        else if (contentType.includes('image/jpeg')) finalPath = path.join(CACHE_DIR, `${hash}.jpg`);
        else if (contentType.includes('audio/mpeg')) finalPath = path.join(CACHE_DIR, `${hash}.mp3`);
        else if (contentType.includes('video/mp4')) finalPath = path.join(CACHE_DIR, `${hash}.mp4`);
      }

      const buf = Buffer.from(await res.arrayBuffer());
      if (buf.length > 0) {
        fs.writeFileSync(finalPath, buf);
        return finalPath;
      }
    } catch (e) {
      console.warn('Could not cache remote media URL for export:', mediaUrl, e);
      return null;
    }
  }

  return null;
}

function hasAudioStream(filePath: string, ffmpegBin: string): Promise<boolean> {
  return new Promise(resolve => {
    execFile(ffmpegBin, ['-i', filePath], (_err, _stdout, stderr) => {
      resolve(/Stream #\d+:\d+.*Audio:/i.test(stderr || ''));
    });
  });
}

function mapClipFilterToFFmpeg(filterStr?: string): string[] {
  if (!filterStr) return [];
  const filters: string[] = [];

  const contrastMatch = filterStr.match(/contrast\(([\d.]+)\)/);
  const satMatch = filterStr.match(/saturate\(([\d.]+)\)/);
  const brightMatch = filterStr.match(/brightness\(([\d.]+)\)/);
  if (contrastMatch || satMatch || brightMatch) {
    const contrast = contrastMatch ? Number(contrastMatch[1]) : 1;
    const saturation = satMatch ? Number(satMatch[1]) : 1;
    const brightness = brightMatch ? Number(brightMatch[1]) - 1 : 0;
    filters.push(`eq=contrast=${contrast.toFixed(2)}:saturation=${saturation.toFixed(2)}:brightness=${brightness.toFixed(2)}`);
  }

  if (/grayscale\(1\)/.test(filterStr)) {
    filters.push('hue=s=0');
  }
  if (/sepia\(/.test(filterStr)) {
    filters.push('colorchannelmixer=.393:.769:.189:0:.349:.686:.168:0:.272:.534:.131');
  }
  const hueMatch = filterStr.match(/hue-rotate\(([-\d.]+)deg\)/);
  if (hueMatch) {
    filters.push(`hue=h=${Number(hueMatch[1])}`);
  }
  const blurMatch = filterStr.match(/blur\(([\d.]+)px\)/);
  if (blurMatch) {
    filters.push(`gblur=sigma=${Math.max(0.5, Number(blurMatch[1]))}`);
  }

  return filters;
}

function collectSubtitleCues(project: Project): SubtitleCue[] {
  const cues: SubtitleCue[] = [];
  for (const track of project.tracks) {
    if ((track.type === 'subtitle' || track.type === 'text') && !track.muted) {
      for (const clip of track.clips) {
        const text = clip.textOverlay?.text?.trim();
        if (text) {
          cues.push({
            id: clip.id,
            start: clip.start,
            end: clip.start + clip.duration,
            text
          });
        }
      }
    }
  }
  return cues.sort((a, b) => a.start - b.start);
}

function escapeFFmpegFilterPath(p: string): string {
  // Escape backslashes and colons for FFmpeg subtitles filter on Windows/POSIX
  return p.replace(/\\/g, '/').replace(/:/g, '\\:').replace(/'/g, "\\'");
}

function parseFFmpegTimeSeconds(line: string): number | null {
  const match = line.match(/time=(\d{2}):(\d{2}):(\d{2})\.(\d{2})/);
  if (!match) return null;
  const hrs = Number(match[1]);
  const mins = Number(match[2]);
  const secs = Number(match[3]);
  const centis = Number(match[4]);
  return hrs * 3600 + mins * 60 + secs + centis / 100;
}

function calculateProjectDuration(project: Project): number {
  let maxEnd = 0;
  for (const track of project.tracks) {
    if (track.muted) continue;
    for (const clip of track.clips) {
      const end = clip.start + clip.duration;
      if (end > maxEnd) maxEnd = end;
    }
  }
  return Math.max(1, Math.min(600, maxEnd || project.duration || 5));
}

export class FFmpegExporter {
  public static async startExport(req: ExportRequest): Promise<AIJob> {
    const safeTitle = (req.project.title || 'cinepulse_export')
      .replace(/[^a-zA-Z0-9_-]/g, '_')
      .slice(0, 40);
    const filename = `${safeTitle}-${req.resolution}-${Date.now()}.${req.format}`;
    const totalDuration = calculateProjectDuration(req.project);

    const job = await Database.createJob(req.userId, {
      projectId: req.project.id,
      type: 'export',
      status: 'queued',
      progress: 2,
      metadata: {
        format: req.format,
        resolution: req.resolution,
        aspectRatio: req.aspectRatio,
        fps: req.fps,
        qualityPreset: req.qualityPreset,
        burnSubtitles: req.burnSubtitles,
        filename,
        duration: totalDuration,
        stage: 'Preparing media assets...'
      }
    });

    // Run export pipeline asynchronously
    this.executeExportJob(job.id, req, filename, totalDuration).catch(async err => {
      console.error('Unhandled export error:', err);
      await Database.updateJob(job.id, {
        status: 'failed',
        error: err?.message || 'Unexpected render error'
      });
    });

    return job;
  }

  public static async cancelExport(jobId: string, userId: string): Promise<boolean> {
    const owned = await Database.getJob(jobId, userId);
    if (!owned) return false;
    const proc = runningProcesses.get(jobId);
    if (proc) {
      proc.kill('SIGKILL');
      runningProcesses.delete(jobId);
      await Database.updateJob(jobId, {
        status: 'failed',
        error: 'Export cancelled by user.'
      });
      return true;
    }
    return false;
  }

  private static async executeExportJob(
    jobId: string,
    req: ExportRequest,
    filename: string,
    totalDuration: number
  ) {
    const outputPath = path.join(EXPORTS_DIR, filename);

    // Handle direct Subtitle Export (SRT / VTT) without spawning video encoder
    if (req.format === 'srt' || req.format === 'vtt') {
      const cues = collectSubtitleCues(req.project);
      if (cues.length === 0) {
        await Database.updateJob(jobId, {
          status: 'failed',
          error: 'No active subtitle clips found on the project timeline.'
        });
        return;
      }
      const content =
        req.format === 'srt'
          ? AISubtitleAdapter.exportToSRT(cues)
          : AISubtitleAdapter.exportToVTT(cues);

      fs.writeFileSync(outputPath, content, 'utf-8');
      const stats = fs.statSync(outputPath);
      const currentJobMeta = (await Database.getJob(jobId))?.metadata;

      await Database.updateJob(jobId, {
        status: 'completed',
        progress: 100,
        resultUrl: `/api/export/files/${encodeURIComponent(filename)}`,
        metadata: {
          ...currentJobMeta,
          sizeBytes: stats.size,
          stage: 'Completed'
        }
      });
      return;
    }

    const ffmpegBin = getFFmpegBinary();
    const { width, height } = getDimensions(req.resolution, req.aspectRatio);
    const fps = req.fps || 30;
    const preMeta = (await Database.getJob(jobId))?.metadata;

    await Database.updateJob(jobId, {
      status: 'processing',
      progress: 8,
      metadata: {
        ...preMeta,
        width,
        height,
        stage: 'Resolving timeline media...'
      }
    });

    // Gather active visual & audio clips
    const visualTracks: TimelineTrack[] = [
      ...req.project.tracks.filter(t => t.type === 'video' && !t.muted),
      ...req.project.tracks.filter(t => t.type === 'image' && !t.muted)
    ];
    const audioTracks: TimelineTrack[] = req.project.tracks.filter(
      t => (t.type === 'audio' || t.type === 'voice') && !t.muted
    );

    interface ResolvedClip {
      clip: TimelineClip;
      track: TimelineTrack;
      filePath: string;
      isImage: boolean;
      hasAudio: boolean;
    }

    const resolvedVisuals: ResolvedClip[] = [];
    const resolvedAudios: ResolvedClip[] = [];

    if (req.format !== 'mp3' && req.format !== 'wav') {
      for (const track of visualTracks) {
        for (const clip of track.clips) {
          if (!clip.mediaUrl) continue;
          const filePath = await resolveMediaFile(clip.mediaUrl);
          if (!filePath) continue;
          const isImg = isImagePathOrUrl(clip.mediaUrl, clip.mediaType);
          const audioPresent = isImg ? false : await hasAudioStream(filePath, ffmpegBin);
          resolvedVisuals.push({ clip, track, filePath, isImage: isImg, hasAudio: audioPresent });
        }
      }
    }

    for (const track of audioTracks) {
      for (const clip of track.clips) {
        if (!clip.mediaUrl) continue;
        const filePath = await resolveMediaFile(clip.mediaUrl);
        if (!filePath) continue;
        const audioPresent = await hasAudioStream(filePath, ffmpegBin);
        if (audioPresent) {
          resolvedAudios.push({ clip, track, filePath, isImage: false, hasAudio: true });
        }
      }
    }

    // Also include audio from unmuted video clips
    for (const vis of resolvedVisuals) {
      if (vis.hasAudio && (vis.clip.volume ?? 1) > 0) {
        resolvedAudios.push(vis);
      }
    }

    const encMeta = (await Database.getJob(jobId))?.metadata;
    await Database.updateJob(jobId, {
      progress: 15,
      metadata: {
        ...encMeta,
        stage: 'Encoding with FFmpeg...'
      }
    });

    const args: string[] = ['-y'];
    const filterParts: string[] = [];
    let inputIndex = 0;

    // 1. Visual Inputs & Filter Graph
    let currentVideoLabel = '';
    if (req.format !== 'mp3' && req.format !== 'wav') {
      // Base dark canvas color source
      args.push(
        '-f', 'lavfi',
        '-i', `color=c=#07090e:s=${width}x${height}:d=${totalDuration}:r=${fps}`
      );
      const baseIdx = inputIndex++;
      currentVideoLabel = `[${baseIdx}:v]`;

      for (let i = 0; i < resolvedVisuals.length; i++) {
        const item = resolvedVisuals[i];
        const { clip, filePath, isImage } = item;

        if (isImage) {
          args.push('-loop', '1', '-t', String(clip.duration), '-i', filePath);
        } else {
          const speed = Math.max(0.25, Math.min(4, clip.speed || 1));
          if (clip.sourceStart > 0) {
            args.push('-ss', String(clip.sourceStart));
          }
          args.push('-t', String(clip.duration * speed), '-i', filePath);
        }

        const idx = inputIndex++;
        const vFilters: string[] = [];

        if (!isImage) {
          const speed = Math.max(0.25, Math.min(4, clip.speed || 1));
          if (speed !== 1) {
            vFilters.push(`setpts=(PTS-STARTPTS)/${speed.toFixed(3)}`);
          } else {
            vFilters.push('setpts=PTS-STARTPTS');
          }
        }

        // Aspect-ratio-preserving scale & pad
        vFilters.push(
          `scale=${width}:${height}:force_original_aspect_ratio=decrease`,
          `pad=${width}:${height}:(ow-iw)/2:(oh-ih)/2:color=#07090e`,
          `fps=${fps}`,
          'format=yuva420p'
        );

        // Apply custom visual filter effects
        vFilters.push(...mapClipFilterToFFmpeg(clip.filter));

        // Opacity
        if (clip.opacity !== undefined && clip.opacity < 1) {
          const alpha = Math.max(0, Math.min(1, clip.opacity));
          vFilters.push(`colorchannelmixer=aa=${alpha.toFixed(2)}`);
        }

        // Rotation
        if (clip.rotation && clip.rotation !== 0) {
          const rad = (clip.rotation * Math.PI) / 180;
          vFilters.push(`rotate=${rad.toFixed(4)}:c=none`);
        }

        // Shift clip PTS to timeline start time
        if (clip.start > 0) {
          vFilters.push(`setpts=PTS+${clip.start.toFixed(3)}/TB`);
        }

        const clipLabel = `[vclip${i}]`;
        filterParts.push(`[${idx}:v]${vFilters.join(',')}${clipLabel}`);

        const nextBaseLabel = `[vbase${i}]`;
        const endTime = (clip.start + clip.duration).toFixed(3);
        filterParts.push(
          `${currentVideoLabel}${clipLabel}overlay=0:0:eof_action=pass:enable='between(t,${clip.start.toFixed(3)},${endTime})'${nextBaseLabel}`
        );
        currentVideoLabel = nextBaseLabel;
      }

      // Burn subtitles if requested and subtitle clips exist
      let tempSrtPath: string | null = null;
      if (req.burnSubtitles) {
        const cues = collectSubtitleCues(req.project);
        if (cues.length > 0) {
          tempSrtPath = path.join(CACHE_DIR, `sub-${jobId}.srt`);
          fs.writeFileSync(tempSrtPath, AISubtitleAdapter.exportToSRT(cues), 'utf-8');
          const escapedSrt = escapeFFmpegFilterPath(tempSrtPath);
          const subOutLabel = '[vsub]';
          filterParts.push(
            `${currentVideoLabel}subtitles='${escapedSrt}':force_style='FontSize=20,PrimaryColour=&H00FFFFFF,BackColour=&H80000000,BorderStyle=3,Outline=1'${subOutLabel}`
          );
          currentVideoLabel = subOutLabel;
        }
      }

      // Finalize yuv420p for broad compatibility
      filterParts.push(`${currentVideoLabel}format=yuv420p[vout]`);
      currentVideoLabel = '[vout]';
    }

    // 2. Audio Inputs & Mix Graph
    let hasFinalAudio = false;
    const audioLabels: string[] = [];

    // Deduplicate audio sources if a visual clip already added an input? Easier & safer: add dedicated audio inputs
    for (let i = 0; i < resolvedAudios.length; i++) {
      const { clip, filePath } = resolvedAudios[i];
      const speed = Math.max(0.5, Math.min(2.0, clip.speed || 1));
      if (clip.sourceStart > 0) {
        args.push('-ss', String(clip.sourceStart));
      }
      args.push('-t', String(clip.duration * speed), '-i', filePath);
      const idx = inputIndex++;

      const aFilters: string[] = ['aformat=sample_fmts=fltp:sample_rates=44100:channel_layouts=stereo'];
      if (speed !== 1) {
        aFilters.push(`atempo=${speed.toFixed(2)}`);
      }
      const vol = Math.max(0, Math.min(2, clip.volume ?? 1));
      aFilters.push(`volume=${vol.toFixed(2)}`);

      if (clip.start > 0) {
        const delayMs = Math.round(clip.start * 1000);
        aFilters.push(`adelay=${delayMs}|${delayMs}`);
      }

      const aLabel = `[aclip${i}]`;
      filterParts.push(`[${idx}:a]${aFilters.join(',')}${aLabel}`);
      audioLabels.push(aLabel);
    }

    if (audioLabels.length === 1) {
      filterParts.push(`${audioLabels[0]}apad,atrim=0:${totalDuration}[aout]`);
      hasFinalAudio = true;
    } else if (audioLabels.length > 1) {
      filterParts.push(
        `${audioLabels.join('')}amix=inputs=${audioLabels.length}:duration=longest:normalize=0,apad,atrim=0:${totalDuration}[aout]`
      );
      hasFinalAudio = true;
    } else if (req.format === 'mp3' || req.format === 'wav') {
      // Audio-only export with no audio tracks -> generate silent track of project duration
      args.push('-f', 'lavfi', '-i', `anullsrc=r=44100:cl=stereo:d=${totalDuration}`);
      const silIdx = inputIndex++;
      filterParts.push(`[${silIdx}:a]anull[aout]`);
      hasFinalAudio = true;
    }

    // Attach filter_complex and output codecs
    if (filterParts.length > 0) {
      args.push('-filter_complex', filterParts.join(';'));
    }

    if (req.format === 'mp4') {
      args.push('-map', currentVideoLabel);
      if (hasFinalAudio) args.push('-map', '[aout]');

      const crf = req.qualityPreset === 'maximum' ? '16' : req.qualityPreset === 'draft' ? '28' : '21';
      const preset = req.qualityPreset === 'draft' ? 'ultrafast' : 'fast';
      args.push(
        '-c:v', 'libx264',
        '-preset', preset,
        '-crf', crf,
        '-pix_fmt', 'yuv420p',
        '-movflags', '+faststart'
      );
      if (hasFinalAudio) {
        args.push('-c:a', 'aac', '-b:a', '192k');
      }
      args.push('-t', String(totalDuration), outputPath);
    } else if (req.format === 'webm') {
      args.push('-map', currentVideoLabel);
      if (hasFinalAudio) args.push('-map', '[aout]');

      const crf = req.qualityPreset === 'maximum' ? '22' : req.qualityPreset === 'draft' ? '36' : '30';
      args.push(
        '-c:v', 'libvpx-vp9',
        '-crf', crf,
        '-b:v', '0',
        '-deadline', 'realtime',
        '-cpu-used', '4'
      );
      if (hasFinalAudio) {
        args.push('-c:a', 'libopus', '-b:a', '128k');
      }
      args.push('-t', String(totalDuration), outputPath);
    } else if (req.format === 'mp3') {
      args.push('-map', '[aout]', '-c:a', 'libmp3lame', '-b:a', '192k', '-t', String(totalDuration), outputPath);
    } else if (req.format === 'wav') {
      args.push('-map', '[aout]', '-c:a', 'pcm_s16le', '-t', String(totalDuration), outputPath);
    }

    // Spawn FFmpeg process
    await new Promise<void>((resolve, reject) => {
      const proc = spawn(ffmpegBin, args);
      runningProcesses.set(jobId, proc);

      let stderrBuffer = '';
      let lastReportedPct = 15;

      proc.stderr.on('data', (chunk: Buffer) => {
        const text = chunk.toString();
        stderrBuffer += text;
        if (stderrBuffer.length > 8000) {
          stderrBuffer = stderrBuffer.slice(-8000);
        }

        const encodedSeconds = parseFFmpegTimeSeconds(text);
        if (encodedSeconds !== null && totalDuration > 0) {
          const pct = Math.min(98, Math.max(15, Math.round((encodedSeconds / totalDuration) * 85 + 15)));
          if (pct > lastReportedPct) {
            lastReportedPct = pct;
            Database.updateJob(jobId, { progress: pct }).catch(() => {});
          }
        }
      });

      proc.on('error', err => {
        runningProcesses.delete(jobId);
        reject(err);
      });

      proc.on('close', async code => {
        runningProcesses.delete(jobId);

        // Clean temporary subtitle file if created
        const tempSub = path.join(CACHE_DIR, `sub-${jobId}.srt`);
        if (fs.existsSync(tempSub)) {
          try { fs.unlinkSync(tempSub); } catch {}
        }

        const currentJob = await Database.getJob(jobId);
        if (currentJob?.status === 'failed') {
          resolve();
          return;
        }

        if (code === 0 && fs.existsSync(outputPath) && fs.statSync(outputPath).size > 0) {
          const stats = fs.statSync(outputPath);
          await Database.updateJob(jobId, {
            status: 'completed',
            progress: 100,
            resultUrl: `/api/export/files/${encodeURIComponent(filename)}`,
            metadata: {
              ...currentJob?.metadata,
              sizeBytes: stats.size,
              stage: 'Completed'
            }
          });
          resolve();
        } else {
          const tailErr = stderrBuffer.split('\n').slice(-6).join(' ').trim();
          await Database.updateJob(jobId, {
            status: 'failed',
            error: tailErr || `FFmpeg exited with code ${code}`
          });
          resolve();
        }
      });
    });
  }
}
