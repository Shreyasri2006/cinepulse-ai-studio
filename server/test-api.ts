import fs from 'fs';
import path from 'path';
import { spawn, execFileSync } from 'child_process';
import { prisma } from './prismaClient.js';
import { Database, EXPORTS_DIR, CACHE_DIR } from './db.js';
import { AuthService } from './services/authService.js';
import { getFFmpegBinary } from './services/ffmpegExporter.js';

async function waitForExportJob(baseUrl: string, jobId: string, token: string): Promise<any> {
  const deadline = Date.now() + 30000;
  while (Date.now() < deadline) {
    const res = await fetch(`${baseUrl}/api/ai/jobs/${jobId}`, {
      headers: { Authorization: `Bearer ${token}` }
    });
    const data = await res.json();
    const job = data.job;
    if (job.status === 'completed') return job;
    if (job.status === 'failed') {
      throw new Error(`Export job ${jobId} failed: ${job.error}`);
    }
    await new Promise(r => setTimeout(r, 300));
  }
  throw new Error(`Export job ${jobId} timed out`);
}

async function runTests() {
  console.log('=== 1. Prisma ORM & Database Unit Tests ===');
  const unitEmail = `unit-${Date.now()}@cinepulse.test`;
  const unitReg = await AuthService.register({
    email: unitEmail,
    password: 'password123',
    name: 'Unit Test Creator'
  });
  await Database.seedStarterProjectsForUser(unitReg.user.id);

  try {
    const projects = await Database.getProjects(unitReg.user.id);
    if (projects.length < 1) throw new Error('Expected starter project seeded for new user');
    console.log(`Found ${projects.length} seeded starter project(s) for user.`);

    const newP = await Database.createProject(unitReg.user.id, {
      title: 'Test Verification Project',
      description: 'Automated Prisma verification'
    });
    const fetched = await Database.getProjectById(newP.id, unitReg.user.id);
    if (!fetched || fetched.title !== 'Test Verification Project') {
      throw new Error('Project retrieval failed!');
    }
    const cloned = await Database.duplicateProject(newP.id, unitReg.user.id);
    if (!cloned) throw new Error('Duplicate project failed!');
    if (!(await Database.softDeleteProject(newP.id, unitReg.user.id))) throw new Error('Soft delete failed!');
    if (!(await Database.restoreProject(newP.id, unitReg.user.id))) throw new Error('Restore failed!');
    await Database.purgeProject(newP.id, unitReg.user.id);
    await Database.purgeProject(cloned.id, unitReg.user.id);
    console.log('✅ Prisma Database CRUD tests passed.');
  } finally {
    await prisma.user.delete({ where: { id: unitReg.user.id } }).catch(() => {});
  }

  console.log('\n=== 2. Live HTTP Auth, Isolation, Media, FFmpeg & AI Provider Tests ===');
  const TEST_PORT = 3099;
  const serverProc = spawn('npx', ['tsx', 'server/index.ts'], {
    env: { ...process.env, PORT: String(TEST_PORT) },
    shell: true,
    stdio: ['ignore', 'pipe', 'pipe']
  });

  await new Promise<void>((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error('Test server startup timeout')), 12000);
    serverProc.stdout?.on('data', (chunk: Buffer) => {
      if (chunk.toString().includes(String(TEST_PORT))) {
        clearTimeout(timer);
        resolve();
      }
    });
    serverProc.stderr?.on('data', (chunk: Buffer) => {
      const text = chunk.toString();
      if (text.toLowerCase().includes('error')) {
        console.error('Server stderr:', text);
      }
    });
  });

  const BASE = `http://localhost:${TEST_PORT}`;
  const createdMediaIds: string[] = [];
  const exportedFiles: string[] = [];
  const tempFixtures: string[] = [];
  const testUserEmails: string[] = [];

  try {
    // 2a. Health & Auth Config
    const healthRes = await fetch(`${BASE}/api/health`);
    if (!healthRes.ok) throw new Error('Health endpoint failed');
    const cfgRes = await fetch(`${BASE}/api/auth/config`);
    if (!cfgRes.ok) throw new Error('Auth config endpoint failed');
    console.log('✅ GET /api/health & /api/auth/config -> 200');

    // 2b. Unauthenticated guards must return 401
    for (const protectedPath of ['/api/projects', '/api/media', '/api/providers/status', '/api/auth/me']) {
      const unauthRes = await fetch(`${BASE}${protectedPath}`);
      if (unauthRes.status !== 401) {
        throw new Error(`Expected 401 for unauthenticated ${protectedPath}, got ${unauthRes.status}`);
      }
    }
    console.log('✅ Protected routes reject unauthenticated requests with 401');

    // 2c. Register User A & User B, verify login & session me
    const stamp = Date.now();
    const emailA = `creator-a-${stamp}@cinepulse.test`;
    const emailB = `creator-b-${stamp}@cinepulse.test`;
    testUserEmails.push(emailA, emailB);

    const regARes = await fetch(`${BASE}/api/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: emailA, password: 'PasswordA123!', name: 'Creator Alpha' })
    });
    if (regARes.status !== 201) throw new Error(`Register User A failed: ${regARes.status}`);
    const regAData = await regARes.json();
    const tokenA = regAData.token;
    if (!tokenA || regAData.user.email !== emailA) throw new Error('Missing User A token');

    const loginARes = await fetch(`${BASE}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: emailA, password: 'PasswordA123!' })
    });
    if (!loginARes.ok) throw new Error('Login User A failed');
    const loginAData = await loginARes.json();
    const authTokenA = loginAData.token;

    const meARes = await fetch(`${BASE}/api/auth/me`, {
      headers: { Authorization: `Bearer ${authTokenA}` }
    });
    if (!meARes.ok || (await meARes.json()).user.email !== emailA) {
      throw new Error('GET /api/auth/me verification failed');
    }

    const regBRes = await fetch(`${BASE}/api/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: emailB, password: 'PasswordB123!', name: 'Creator Beta' })
    });
    if (regBRes.status !== 201) throw new Error('Register User B failed');
    const tokenB = (await regBRes.json()).token;
    console.log('✅ User registration, login, and /api/auth/me verified');

    // Verify User A's projects & cross-user isolation against User B
    const projARes = await fetch(`${BASE}/api/projects`, {
      headers: { Authorization: `Bearer ${authTokenA}` }
    });
    const projAList = (await projARes.json()).projects;
    if (!Array.isArray(projAList) || projAList.length === 0) {
      throw new Error('Expected seeded starter project for User A');
    }
    const projectAId = projAList[0].id;

    const crossGetRes = await fetch(`${BASE}/api/projects/${projectAId}`, {
      headers: { Authorization: `Bearer ${tokenB}` }
    });
    if (crossGetRes.status !== 404) {
      throw new Error(`Cross-user project access must be denied (404), got ${crossGetRes.status}`);
    }
    console.log('✅ Cross-user project isolation verified (User B denied User A project)');

    // 2d. Reject invalid extension
    const badForm = new FormData();
    badForm.append('file', new Blob(['hello'], { type: 'text/plain' }), 'malicious.txt');
    const badRes = await fetch(`${BASE}/api/media/upload`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${authTokenA}` },
      body: badForm
    });
    if (badRes.status !== 400) {
      throw new Error(`Expected 400 for .txt upload, got ${badRes.status}`);
    }
    console.log('✅ Invalid file validation rejected with 400');

    // 2e. Generate real valid MP4 & WAV fixtures and upload as User A
    const ffmpegBin = getFFmpegBinary();
    const fixtureMp4 = path.join(CACHE_DIR, `fixture-${Date.now()}.mp4`);
    const fixtureWav = path.join(CACHE_DIR, `fixture-${Date.now()}.wav`);
    tempFixtures.push(fixtureMp4, fixtureWav);

    execFileSync(ffmpegBin, [
      '-y', '-f', 'lavfi', '-i', 'testsrc=duration=2:size=320x240:rate=24',
      '-c:v', 'libx264', '-pix_fmt', 'yuv420p', fixtureMp4
    ], { stdio: 'ignore' });

    execFileSync(ffmpegBin, [
      '-y', '-f', 'lavfi', '-i', 'sine=frequency=440:duration=2',
      fixtureWav
    ], { stdio: 'ignore' });

    const mp4Form = new FormData();
    mp4Form.append('file', new Blob([fs.readFileSync(fixtureMp4)], { type: 'video/mp4' }), 'sample-clip.mp4');
    mp4Form.append('duration', '2');
    mp4Form.append('width', '320');
    mp4Form.append('height', '240');
    const upMp4Res = await fetch(`${BASE}/api/media/upload`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${authTokenA}` },
      body: mp4Form
    });
    if (upMp4Res.status !== 201) throw new Error('Failed uploading real MP4 fixture');
    const upMp4 = (await upMp4Res.json()).media;
    createdMediaIds.push(upMp4.id);

    const wavForm = new FormData();
    wavForm.append('file', new Blob([fs.readFileSync(fixtureWav)], { type: 'audio/wav' }), 'sample-tone.wav');
    wavForm.append('duration', '2');
    const upWavRes = await fetch(`${BASE}/api/media/upload`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${authTokenA}` },
      body: wavForm
    });
    if (upWavRes.status !== 201) throw new Error('Failed uploading real WAV fixture');
    const upWav = (await upWavRes.json()).media;
    createdMediaIds.push(upWav.id);
    console.log(`✅ Uploaded real MP4 (${upMp4.filename}) & WAV (${upWav.filename})`);

    // Cross-user media isolation check (User B cannot stream User A's file)
    const crossMediaRes = await fetch(`${BASE}${upMp4.url}`, {
      headers: { Authorization: `Bearer ${tokenB}` }
    });
    if (crossMediaRes.status !== 403) {
      throw new Error(`Expected 403 for cross-user media stream, got ${crossMediaRes.status}`);
    }
    console.log('✅ Cross-user media file access blocked (403)');

    // 2f. Range streaming & path traversal block
    const rangeRes = await fetch(`${BASE}${upMp4.url}`, {
      headers: { Range: 'bytes=0-7', Authorization: `Bearer ${authTokenA}` }
    });
    if (rangeRes.status !== 206) throw new Error(`Expected 206 Partial Content, got ${rangeRes.status}`);
    console.log('✅ HTTP 206 Range streaming verified');

    const travRes = await fetch(`${BASE}/api/media/files/..%2F..%2Fpackage.json`, {
      headers: { Authorization: `Bearer ${authTokenA}` }
    });
    if (travRes.status === 200) throw new Error('Path traversal vulnerability!');
    console.log(`✅ Path traversal blocked (status ${travRes.status})`);

    // 2g. Real FFmpeg Exports (MP4, WebM, MP3, SRT) scoped to User A
    const testProjectSnapshot = {
      id: projectAId,
      title: 'FFmpeg Export Test',
      description: 'Testing real FFmpeg timeline render',
      aspectRatio: '16:9',
      resolution: '480p',
      fps: 24,
      duration: 2,
      thumbnail: '',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      isTrash: false,
      version: 1,
      tags: [],
      scenes: [],
      history: [],
      settings: {
        defaultStyle: 'realistic-cinematic',
        defaultVoice: 'voice-marcus-cinema',
        cameraMovement: 'none',
        lightingPreset: 'none',
        negativePrompt: '',
        musicVolume: 1,
        voiceVolume: 1,
        subtitlesEnabled: true,
        subtitleStyle: {
          fontFamily: 'Plus Jakarta Sans',
          fontSize: 20,
          textColor: '#ffffff',
          bgColor: 'rgba(0,0,0,0.75)',
          highlightColor: '#06b6d4',
          position: 'bottom',
          animation: 'none',
          outline: true
        }
      },
      tracks: [
        {
          id: 'tv1',
          name: 'Video Track',
          type: 'video',
          color: '#6366f1',
          muted: false,
          locked: false,
          clips: [
            {
              id: 'cv1',
              title: 'Sample MP4',
              start: 0,
              duration: 2,
              sourceStart: 0,
              mediaUrl: upMp4.url,
              mediaType: 'video',
              volume: 1,
              speed: 1,
              opacity: 1,
              rotation: 0,
              scale: 1,
              filter: 'contrast(1.15) saturate(1.25)'
            }
          ]
        },
        {
          id: 'ta1',
          name: 'Audio Track',
          type: 'audio',
          color: '#06b6d4',
          muted: false,
          locked: false,
          clips: [
            {
              id: 'ca1',
              title: 'Sample WAV',
              start: 0,
              duration: 2,
              sourceStart: 0,
              mediaUrl: upWav.url,
              mediaType: 'audio',
              volume: 0.7,
              speed: 1,
              opacity: 1,
              rotation: 0,
              scale: 1
            }
          ]
        },
        {
          id: 'ts1',
          name: 'Subtitles',
          type: 'subtitle',
          color: '#f59e0b',
          muted: false,
          locked: false,
          clips: [
            {
              id: 'cs1',
              title: 'Sub 1',
              start: 0.2,
              duration: 1.5,
              sourceStart: 0,
              mediaUrl: '',
              mediaType: 'subtitle',
              volume: 1,
              speed: 1,
              opacity: 1,
              rotation: 0,
              scale: 1,
              textOverlay: {
                text: 'Hello FFmpeg Render!',
                fontFamily: 'Plus Jakarta Sans',
                fontSize: 20,
                color: '#ffffff',
                align: 'center'
              }
            }
          ]
        }
      ]
    };

    const expMp4Res = await fetch(`${BASE}/api/export`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${authTokenA}`
      },
      body: JSON.stringify({
        projectId: testProjectSnapshot.id,
        projectSnapshot: testProjectSnapshot,
        format: 'mp4',
        resolution: '480p',
        aspectRatio: '16:9',
        fps: 24,
        qualityPreset: 'draft',
        burnSubtitles: true
      })
    });
    if (expMp4Res.status !== 202) throw new Error(`Expected 202 for MP4 export, got ${expMp4Res.status}`);
    const mp4Job = await waitForExportJob(BASE, (await expMp4Res.json()).job.id, authTokenA);
    exportedFiles.push(mp4Job.metadata.filename);

    // Cross-user export download check (User B cannot download User A's export)
    const crossExpDl = await fetch(`${BASE}${mp4Job.resultUrl}?download=1`, {
      headers: { Authorization: `Bearer ${tokenB}` }
    });
    if (crossExpDl.status !== 403) {
      throw new Error(`Expected 403 for cross-user export download, got ${crossExpDl.status}`);
    }

    const dlMp4 = await fetch(`${BASE}${mp4Job.resultUrl}?download=1`, {
      headers: { Authorization: `Bearer ${authTokenA}` }
    });
    if (dlMp4.status !== 200) throw new Error('Failed downloading rendered MP4');
    const mp4Buf = Buffer.from(await dlMp4.arrayBuffer());
    if (mp4Buf.length < 1000 || mp4Buf.subarray(4, 8).toString('ascii') !== 'ftyp') {
      throw new Error('Rendered MP4 does not have valid ISO BMFF ftyp header!');
    }
    console.log(`✅ Real FFmpeg MP4 export & cross-user lock verified (${mp4Buf.length} bytes)`);

    // Export WebM
    const expWebmRes = await fetch(`${BASE}/api/export`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${authTokenA}`
      },
      body: JSON.stringify({
        projectId: testProjectSnapshot.id,
        projectSnapshot: testProjectSnapshot,
        format: 'webm',
        resolution: '480p',
        aspectRatio: '16:9',
        fps: 24,
        qualityPreset: 'draft',
        burnSubtitles: false
      })
    });
    const webmJob = await waitForExportJob(BASE, (await expWebmRes.json()).job.id, authTokenA);
    exportedFiles.push(webmJob.metadata.filename);
    const dlWebm = await fetch(`${BASE}${webmJob.resultUrl}`, {
      headers: { Authorization: `Bearer ${authTokenA}` }
    });
    const webmBuf = Buffer.from(await dlWebm.arrayBuffer());
    if (webmBuf.length < 500 || webmBuf[0] !== 0x1a || webmBuf[1] !== 0x45 || webmBuf[2] !== 0xdf || webmBuf[3] !== 0xa3) {
      throw new Error('Rendered WebM does not have valid EBML Matroska header!');
    }
    console.log(`✅ Real FFmpeg WebM export verified (${webmBuf.length} bytes)`);

    // Export MP3
    const expMp3Res = await fetch(`${BASE}/api/export`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${authTokenA}`
      },
      body: JSON.stringify({
        projectId: testProjectSnapshot.id,
        projectSnapshot: testProjectSnapshot,
        format: 'mp3',
        resolution: '480p',
        aspectRatio: '16:9',
        fps: 24,
        qualityPreset: 'high',
        burnSubtitles: false
      })
    });
    const mp3Job = await waitForExportJob(BASE, (await expMp3Res.json()).job.id, authTokenA);
    exportedFiles.push(mp3Job.metadata.filename);
    const dlMp3 = await fetch(`${BASE}${mp3Job.resultUrl}`, {
      headers: { Authorization: `Bearer ${authTokenA}` }
    });
    const mp3Buf = Buffer.from(await dlMp3.arrayBuffer());
    if (mp3Buf.length < 500) throw new Error('Rendered MP3 too small');
    console.log(`✅ Real FFmpeg MP3 audio export verified (${mp3Buf.length} bytes)`);

    // Export SRT
    const expSrtRes = await fetch(`${BASE}/api/export`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${authTokenA}`
      },
      body: JSON.stringify({
        projectId: testProjectSnapshot.id,
        projectSnapshot: testProjectSnapshot,
        format: 'srt'
      })
    });
    const srtJob = await waitForExportJob(BASE, (await expSrtRes.json()).job.id, authTokenA);
    exportedFiles.push(srtJob.metadata.filename);
    const dlSrt = await (
      await fetch(`${BASE}${srtJob.resultUrl}`, {
        headers: { Authorization: `Bearer ${authTokenA}` }
      })
    ).text();
    if (!dlSrt.includes('Hello FFmpeg Render!')) {
      throw new Error('Exported SRT missing expected subtitle text');
    }
    console.log('✅ SRT subtitle export verified');

    // 2h. AI Provider Config, Masking & 428 checks
    const statusRes = await fetch(`${BASE}/api/providers/status`, {
      headers: { Authorization: `Bearer ${authTokenA}` }
    });
    const statusData = await statusRes.json();
    if (!Array.isArray(statusData.providers) || statusData.providers.length !== 5) {
      throw new Error('Expected 5 AI providers in /api/providers/status');
    }
    console.log('✅ GET /api/providers/status verified');

    const saveKeyRes = await fetch(`${BASE}/api/providers/config`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${authTokenA}`
      },
      body: JSON.stringify({ keys: { replicate: 'r8_test_secret_token_9999' } })
    });
    const saveKeyJson = await saveKeyRes.json();
    const repStatus = saveKeyJson.providers.find((p: any) => p.id === 'replicate');
    if (
      !repStatus?.configured ||
      repStatus.maskedKey !== 'r8_t••••9999' ||
      JSON.stringify(saveKeyJson).includes('r8_test_secret_token_9999')
    ) {
      throw new Error('Provider secret masking verification failed!');
    }
    await fetch(`${BASE}/api/providers/config/replicate`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${authTokenA}` }
    });
    console.log('✅ Server-side API key storage, masking, and clearing verified');

    const unconfVidRes = await fetch(`${BASE}/api/ai/generate-video`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${authTokenA}`
      },
      body: JSON.stringify({
        projectId: projectAId,
        prompt: 'test',
        style: 'cyberpunk',
        aspectRatio: '16:9',
        duration: 5,
        provider: 'luma'
      })
    });
    if (unconfVidRes.status !== 428) {
      throw new Error(`Expected 428 PROVIDER_NOT_CONFIGURED, got ${unconfVidRes.status}`);
    }
    console.log('✅ Unconfigured video provider returns 428 PROVIDER_NOT_CONFIGURED');

    const unconfTtsRes = await fetch(`${BASE}/api/ai/tts`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${authTokenA}`
      },
      body: JSON.stringify({ text: 'Hello world', voiceId: 'voice-marcus-cinema', provider: 'elevenlabs' })
    });
    if (unconfTtsRes.status !== 428) {
      throw new Error(`Expected 428 for unconfigured TTS, got ${unconfTtsRes.status}`);
    }
    console.log('✅ Unconfigured TTS provider returns 428 PROVIDER_NOT_CONFIGURED');

    // Cleanup uploaded test media
    for (const id of createdMediaIds) {
      await fetch(`${BASE}/api/media/${id}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${authTokenA}` }
      });
    }

    // 2i. Logout invalidates token
    const logoutRes = await fetch(`${BASE}/api/auth/logout`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${authTokenA}` }
    });
    if (!logoutRes.ok) throw new Error('Logout failed');
    const postLogoutMe = await fetch(`${BASE}/api/auth/me`, {
      headers: { Authorization: `Bearer ${authTokenA}` }
    });
    if (postLogoutMe.status !== 401) {
      throw new Error(`Expected 401 after logout, got ${postLogoutMe.status}`);
    }
    console.log('✅ Logout session invalidation verified');
  } finally {
    serverProc.kill();
    for (const f of [...tempFixtures, ...exportedFiles.map(fn => path.join(EXPORTS_DIR, fn))]) {
      if (fs.existsSync(f)) {
        try { fs.unlinkSync(f); } catch {}
      }
    }
    if (testUserEmails.length > 0) {
      await prisma.user.deleteMany({ where: { email: { in: testUserEmails } } }).catch(() => {});
    }
    await prisma.$disconnect();
  }

  console.log('\n✅ All Option 1 (Auth & Prisma DB), Option 2, Option 3 & Option 4 integration tests passed 100%!');
  process.exit(0);
}

runTests().catch(err => {
  console.error('❌ Test failed:', err);
  process.exit(1);
});
