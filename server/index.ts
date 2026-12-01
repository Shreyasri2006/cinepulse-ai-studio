import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';
import { Database } from './db.js';
import { VIDEO_STYLES, VOICE_PROFILES, STOCK_AUDIO_TRACKS, SFX_LIBRARY } from './constants.js';
import { AIVideoAdapter } from './adapters/aiVideoAdapter.js';
import { AIScriptAdapter } from './adapters/aiScriptAdapter.js';
import { AIVoiceAdapter } from './adapters/aiVoiceAdapter.js';
import { AISubtitleAdapter } from './adapters/aiSubtitleAdapter.js';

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

// AI Video Generation
app.post('/api/ai/generate-video', async (req, res) => {
  try {
    const job = await AIVideoAdapter.generateVideo(req.body);
    res.status(202).json({ job });
  } catch (err: any) {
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

// AI Script & Storyboard Engine
app.post('/api/ai/script-to-scenes', async (req, res) => {
  try {
    const scenes = await AIScriptAdapter.breakdownScriptToScenes(req.body);
    res.json({ scenes });
  } catch (err: any) {
    res.status(500).json({ error: err.message || 'Script breakdown failed' });
  }
});

// AI Creative Assistant
app.post('/api/ai/assistant', async (req, res) => {
  try {
    const reply = await AIScriptAdapter.answerCreativeAssistant(req.body);
    res.json({ reply });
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
    res.status(500).json({ error: err.message || 'Speech synthesis failed' });
  }
});

// AI Subtitles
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

// Export pipeline
app.post('/api/export', (req, res) => {
  const { projectId, resolution, format, fps } = req.body;
  const project = Database.getProjectById(projectId);

  if (!project) {
    return res.status(404).json({ error: 'Project not found' });
  }

  const exportJob = Database.createJob({
    projectId,
    type: 'export',
    status: 'completed',
    progress: 100,
    resultUrl: project.thumbnail,
    metadata: {
      resolution: resolution || project.resolution,
      format: format || 'mp4',
      fps: fps || project.fps,
      exportedAt: new Date().toISOString()
    }
  });

  res.json({
    job: exportJob,
    message: 'Video rendering completed successfully.'
  });
});

// Single Page Application Fallback Route
app.get('*', (req, res) => {
  res.sendFile(path.join(distPath, 'index.html'));
});

app.listen(PORT, () => {
  console.log(`🎬 CinePulse AI Studio Server running on http://localhost:${PORT}`);
});
