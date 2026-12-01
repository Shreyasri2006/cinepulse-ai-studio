import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import path from 'path';
import fs from 'fs';
import multer from 'multer';
import { fileURLToPath } from 'url';
import { Database, UPLOADS_DIR, EXPORTS_DIR } from './db.js';
import { VIDEO_STYLES, VOICE_PROFILES, STOCK_AUDIO_TRACKS, SFX_LIBRARY } from './constants.js';
import { AIVideoAdapter, ProviderNotConfiguredError } from './adapters/aiVideoAdapter.js';
import { AIScriptAdapter } from './adapters/aiScriptAdapter.js';
import { AIVoiceAdapter } from './adapters/aiVoiceAdapter.js';
import { AISubtitleAdapter } from './adapters/aiSubtitleAdapter.js';
import { FFmpegExporter } from './services/ffmpegExporter.js';
import { ProviderConfig, ProviderId } from './services/providerConfig.js';
import { MediaAsset } from './types.js';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = process.env.PORT || 3001;

app.use(cors());
app.use(express.json({ limit: '50mb' }));
app.use(express.urlencoded({ extended: true, limit: '50mb' }));

// Static frontend delivery
const distPath = path.join(__dirname, '../dist');
app.use(express.static(distPath));

// Health Check
app.get('/api/health', (req, res) => {
  res.json({
    status: 'online',
    version: '4.2.0',
    studio: 'CinePulse AI Studio',
    timestamp: new Date().toISOString()
  });
});

// Projects API
app.get('/api/projects', (req, res) => {
  const { search, style, trash, sort } = req.query;
  const projects = Database.getProjects({
    search: search as string,
    style: style as string,
    trash: trash === 'true',
    sort: sort as string
  });
  res.json({ projects, count: projects.length });
});

app.post('/api/projects', (req, res) => {
  const project = Database.createProject(req.body);
  res.status(201).json({ project });
});

app.get('/api/projects/:id', (req, res) => {
  const project = Database.getProjectById(req.params.id);
  if (!project) {
    return res.status(404).json({ error: 'Project not found' });
  }
  res.json({ project });
});

app.put('/api/projects/:id', (req, res) => {
  const { updates, actionSummary } = req.body;
  const updated = Database.updateProject(req.params.id, updates || req.body, actionSummary);
  if (!updated) {
    return res.status(404).json({ error: 'Project not found' });
  }
  res.json({ project: updated });
});

app.post('/api/projects/:id/duplicate', (req, res) => {
  const cloned = Database.duplicateProject(req.params.id);
  if (!cloned) {
    return res.status(404).json({ error: 'Project not found' });
  }
  res.status(201).json({ project: cloned });
});

app.delete('/api/projects/:id', (req, res) => {
  const success = Database.softDeleteProject(req.params.id);
  if (!success) {
    return res.status(404).json({ error: 'Project not found' });
  }
  res.json({ success: true, message: 'Project moved to trash' });
});

app.post('/api/projects/:id/restore', (req, res) => {
  const success = Database.restoreProject(req.params.id);
  if (!success) {
    return res.status(404).json({ error: 'Project not found' });
  }
  res.json({ success: true, message: 'Project restored from trash' });
});

app.delete('/api/projects/:id/purge', (req, res) => {
  const success = Database.purgeProject(req.params.id);
  if (!success) {
    return res.status(404).json({ error: 'Project not found' });
  }
  res.json({ success: true, message: 'Project permanently deleted' });
});

app.delete('/api/trash/empty', (req, res) => {
  const purgedCount = Database.emptyTrash();
  res.json({ success: true, count: purgedCount });
});

// Catalogs
app.get('/api/styles', (req, res) => {
  res.json({ styles: VIDEO_STYLES });
});

app.get('/api/voices', (req, res) => {
  res.json({ voices: VOICE_PROFILES });
});

app.get('/api/audio', (req, res) => {
  res.json({
    tracks: STOCK_AUDIO_TRACKS,
    sfx: SFX_LIBRARY
  });
});

// Secure Media Upload & Storage Pipeline
const ALLOWED_MEDIA_EXTENSIONS: Record<string, { type: 'video' | 'audio' | 'image'; mimes: string[] }> = {
  '.mp4': { type: 'video', mimes: ['video/mp4'] },
  '.mov': { type: 'video', mimes: ['video/quicktime', 'video/mov'] },
  '.webm': { type: 'video', mimes: ['video/webm'] },
  '.mp3': { type: 'audio', mimes: ['audio/mpeg', 'audio/mp3'] },
  '.wav': { type: 'audio', mimes: ['audio/wav', 'audio/x-wav', 'audio/wave'] },
  '.png': { type: 'image', mimes: ['image/png'] },
  '.jpg': { type: 'image', mimes: ['image/jpeg', 'image/jpg'] },
  '.jpeg': { type: 'image', mimes: ['image/jpeg', 'image/jpg'] }
};

const MAX_UPLOAD_SIZE_BYTES = 200 * 1024 * 1024; // 200 MB

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => {
    cb(null, UPLOADS_DIR);
  },
  filename: (_req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    const base = path.basename(file.originalname, ext).replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 48);
    const unique = `${Date.now()}-${Math.random().toString(36).substring(2, 8)}`;
    cb(null, `${base || 'media'}-${unique}${ext}`);
  }
});

const upload = multer({
  storage,
  limits: { fileSize: MAX_UPLOAD_SIZE_BYTES },
  fileFilter: (_req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    const rule = ALLOWED_MEDIA_EXTENSIONS[ext];
    if (!rule) {
      return cb(new Error(`Unsupported file format "${ext}". Allowed formats: MP4, MOV, WEBM, MP3, WAV, PNG, JPG.`));
    }
    const mimeOk = rule.mimes.includes(file.mimetype.toLowerCase()) || file.mimetype === 'application/octet-stream';
    if (!mimeOk) {
      return cb(new Error(`Invalid MIME type "${file.mimetype}" for ${ext} file.`));
    }
    cb(null, true);
  }
});

app.get('/api/media', (req, res) => {
  const { type } = req.query;
  const media = Database.getMediaAssets(type as string);
  res.json({ media, count: media.length });
});

app.post('/api/media/upload', (req, res) => {
  upload.single('file')(req, res, (err: any) => {
    if (err) {
      if (err instanceof multer.MulterError && err.code === 'LIMIT_FILE_SIZE') {
        return res.status(413).json({ error: 'File exceeds the 200 MB maximum upload limit.' });
      }
      return res.status(400).json({ error: err.message || 'File upload validation failed.' });
    }

    if (!req.file) {
      return res.status(400).json({ error: 'No media file was provided.' });
    }

    const ext = path.extname(req.file.originalname).toLowerCase();
    const rule = ALLOWED_MEDIA_EXTENSIONS[ext];
    const parsedDuration = req.body.duration ? Number(req.body.duration) : undefined;
    const parsedWidth = req.body.width ? Number(req.body.width) : undefined;
    const parsedHeight = req.body.height ? Number(req.body.height) : undefined;

    const asset: MediaAsset = {
      id: 'media-' + Date.now() + '-' + Math.random().toString(36).substring(2, 6),
      name: path.basename(req.file.originalname),
      originalName: req.file.originalname,
      filename: req.file.filename,
      type: rule.type,
      mimeType: req.file.mimetype,
      extension: ext.replace('.', '').toUpperCase(),
      size: req.file.size,
      duration: Number.isFinite(parsedDuration) && (parsedDuration as number) > 0 ? parsedDuration : undefined,
      width: Number.isFinite(parsedWidth) && (parsedWidth as number) > 0 ? parsedWidth : undefined,
      height: Number.isFinite(parsedHeight) && (parsedHeight as number) > 0 ? parsedHeight : undefined,
      url: `/api/media/files/${encodeURIComponent(req.file.filename)}`,
      createdAt: new Date().toISOString()
    };

    Database.addMediaAsset(asset);
    res.status(201).json({ media: asset });
  });
});

app.patch('/api/media/:id', (req, res) => {
  const { name, duration, width, height } = req.body;
  const updated = Database.updateMediaAsset(req.params.id, {
    ...(name !== undefined ? { name } : {}),
    ...(duration !== undefined ? { duration: Number(duration) } : {}),
    ...(width !== undefined ? { width: Number(width) } : {}),
    ...(height !== undefined ? { height: Number(height) } : {})
  });
  if (!updated) {
    return res.status(404).json({ error: 'Media asset not found' });
  }
  res.json({ media: updated });
});

app.delete('/api/media/:id', (req, res) => {
  const ok = Database.deleteMediaAsset(req.params.id);
  if (!ok) {
    return res.status(404).json({ error: 'Media asset not found' });
  }
  res.json({ success: true });
});

app.get('/api/media/files/:filename', (req, res) => {
  const safeName = path.basename(req.params.filename);
  const resolvedPath = path.resolve(UPLOADS_DIR, safeName);

  if (!resolvedPath.startsWith(path.resolve(UPLOADS_DIR))) {
    return res.status(403).json({ error: 'Access denied' });
  }
  if (!fs.existsSync(resolvedPath)) {
    return res.status(404).json({ error: 'Media file not found' });
  }

  // Express sendFile natively supports HTTP Range headers for smooth video/audio seeking
  res.sendFile(resolvedPath);
});

// Secure Server-Side AI Provider Configuration (keys never returned in plain text)
app.get('/api/providers/status', (_req, res) => {
  res.json({ providers: ProviderConfig.getStatusList() });
});

app.post('/api/providers/config', (req, res) => {
  const { keys } = req.body;
  if (!keys || typeof keys !== 'object') {
    return res.status(400).json({ error: 'Invalid keys payload' });
  }
  const providers = ProviderConfig.setKeys(keys);
  res.json({ providers, message: 'Provider credentials stored securely on server.' });
});

app.delete('/api/providers/config/:providerId', (req, res) => {
  const providers = ProviderConfig.clearKey(req.params.providerId as ProviderId);
  res.json({ providers, message: 'Provider key cleared.' });
});

app.post('/api/providers/:providerId/test', async (req, res) => {
  const result = await ProviderConfig.testConnection(req.params.providerId as ProviderId);
  res.status(result.ok ? 200 : result.status).json(result);
});

// AI Video Generation
app.post('/api/ai/generate-video', async (req, res) => {
  try {
    const job = await AIVideoAdapter.generateVideo(req.body);
    res.status(202).json({ job });
  } catch (err: any) {
    if (err instanceof ProviderNotConfiguredError) {
      return res.status(428).json({
        code: err.code,
        provider: err.provider,
        error: err.message
      });
    }
    res.status(500).json({ error: err.message || 'Failed to start video generation' });
  }
});

app.get('/api/ai/jobs/:id', (req, res) => {
  const job = Database.getJob(req.params.id);
  if (!job) {
    return res.status(404).json({ error: 'Job not found' });
  }
  res.json({ job });
});

app.post('/api/ai/jobs/:id/cancel', (req, res) => {
  const cancelled = AIVideoAdapter.cancelJob(req.params.id);
  res.json({ cancelled });
});

// AI Script & Storyboard Engine
app.post('/api/ai/script-to-scenes', async (req, res) => {
  try {
    const result = await AIScriptAdapter.breakdownScriptToScenes(req.body);
    res.json(result);
  } catch (err: any) {
    res.status(500).json({ error: err.message || 'Script breakdown failed' });
  }
});

// AI Creative Assistant
app.post('/api/ai/assistant', async (req, res) => {
  try {
    const result = await AIScriptAdapter.answerCreativeAssistant(req.body);
    res.json(result);
  } catch (err: any) {
    res.status(500).json({ error: err.message || 'Creative assistant error' });
  }
});

// AI Voice
app.post('/api/ai/tts', async (req, res) => {
  try {
    const result = await AIVoiceAdapter.synthesizeSpeech(req.body);
    res.json({ result });
  } catch (err: any) {
    if (err instanceof ProviderNotConfiguredError) {
      return res.status(428).json({
        code: err.code,
        provider: err.provider,
        error: err.message
      });
    }
    res.status(500).json({ error: err.message || 'Speech synthesis failed' });
  }
});

// AI Subtitles (Text & Whisper Transcription)
app.post('/api/ai/transcribe', async (req, res) => {
  try {
    const { mediaId, language } = req.body;
    if (!mediaId) {
      return res.status(400).json({ error: 'mediaId is required for speech-to-text transcription.' });
    }
    const result = await AISubtitleAdapter.transcribeMediaWithWhisper(mediaId, language);
    res.json(result);
  } catch (err: any) {
    if (err instanceof ProviderNotConfiguredError) {
      return res.status(428).json({
        code: err.code,
        provider: err.provider,
        error: err.message
      });
    }
    res.status(500).json({ error: err.message || 'Transcription failed' });
  }
});

app.post('/api/ai/subtitles', (req, res) => {
  try {
    const { text, duration, format } = req.body;
    const cues = AISubtitleAdapter.generateCuesFromText(text || '', duration || 10);
    
    let rawOutput = '';
    if (format === 'srt') {
      rawOutput = AISubtitleAdapter.exportToSRT(cues);
    } else if (format === 'vtt') {
      rawOutput = AISubtitleAdapter.exportToVTT(cues);
    }

    res.json({ cues, rawOutput });
  } catch (err: any) {
    res.status(500).json({ error: err.message || 'Subtitle processing failed' });
  }
});

// Real FFmpeg Export Pipeline
app.post('/api/export', (req, res) => {
  try {
    const {
      projectId,
      projectSnapshot,
      resolution,
      aspectRatio,
      format,
      fps,
      qualityPreset,
      burnSubtitles
    } = req.body;

    const project = projectSnapshot || Database.getProjectById(projectId);
    if (!project) {
      return res.status(404).json({ error: 'Project not found' });
    }

    const allowedFormats = ['mp4', 'webm', 'mp3', 'wav', 'srt', 'vtt'];
    const targetFormat = (format || 'mp4').toLowerCase();
    if (!allowedFormats.includes(targetFormat)) {
      return res.status(400).json({ error: `Unsupported export format: ${targetFormat}` });
    }

    const job = FFmpegExporter.startExport({
      project,
      format: targetFormat as any,
      resolution: resolution || project.resolution || '1080p',
      aspectRatio: aspectRatio || project.aspectRatio || '16:9',
      fps: Number(fps) || project.fps || 30,
      qualityPreset: qualityPreset || 'high',
      burnSubtitles: burnSubtitles !== false
    });

    res.status(202).json({
      job,
      message: 'FFmpeg render job started.'
    });
  } catch (err: any) {
    res.status(500).json({ error: err.message || 'Failed to start export render' });
  }
});

app.post('/api/export/:jobId/cancel', (req, res) => {
  const cancelled = FFmpegExporter.cancelExport(req.params.jobId);
  res.json({ cancelled });
});

app.get('/api/export/history/:projectId', (req, res) => {
  const jobs = Database.getJobsByProject(req.params.projectId, 'export');
  res.json({ exports: jobs });
});

app.get('/api/export/files/:filename', (req, res) => {
  const safeName = path.basename(req.params.filename);
  const resolvedPath = path.resolve(EXPORTS_DIR, safeName);

  if (!resolvedPath.startsWith(path.resolve(EXPORTS_DIR))) {
    return res.status(403).json({ error: 'Access denied' });
  }
  if (!fs.existsSync(resolvedPath)) {
    return res.status(404).json({ error: 'Exported file not found' });
  }

  if (req.query.download === '1') {
    return res.download(resolvedPath, safeName);
  }
  res.sendFile(resolvedPath);
});

// API 404 Handler (prevent HTML fallback for unknown /api routes)
app.all('/api/*', (req, res) => {
  res.status(404).json({ error: `API endpoint not found: ${req.method} ${req.path}` });
});

// Single Page Application Fallback Route
app.get('*', (req, res) => {
  res.sendFile(path.join(distPath, 'index.html'));
});

app.listen(PORT, () => {
  console.log(`🎬 CinePulse AI Studio Server running on http://localhost:${PORT}`);
});
