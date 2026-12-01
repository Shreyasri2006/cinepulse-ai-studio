import fs from 'fs';
import path from 'path';
import { spawn } from 'child_process';
import { Database, UPLOADS_DIR } from './db.js';

async function runTests() {
  console.log('=== 1. Database Unit Tests ===');
  const projects = Database.getProjects();
  console.log(`Found ${projects.length} initial seeded projects.`);

  const newP = Database.createProject({
    title: 'Test Verification Project',
    description: 'Automated test suite verification'
  });
  const fetched = Database.getProjectById(newP.id);
  if (!fetched || fetched.title !== 'Test Verification Project') {
    throw new Error('Project retrieval failed!');
  }
  const cloned = Database.duplicateProject(newP.id);
  if (!cloned) throw new Error('Duplicate project failed!');
  if (!Database.softDeleteProject(newP.id)) throw new Error('Soft delete failed!');
  if (!Database.restoreProject(newP.id)) throw new Error('Restore failed!');
  Database.purgeProject(newP.id);
  Database.purgeProject(cloned.id);
  console.log('✅ Database CRUD tests passed.');

  console.log('\n=== 2. Live HTTP Upload & Streaming Integration Tests ===');
  const TEST_PORT = 3099;
  const serverProc = spawn('npx', ['tsx', 'server/index.ts'], {
    env: { ...process.env, PORT: String(TEST_PORT) },
    shell: true,
    stdio: ['ignore', 'pipe', 'pipe']
  });

  // Wait for test server to listen
  await new Promise<void>((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error('Test server startup timeout')), 10000);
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
  const createdIds: string[] = [];

  try {
    // 2a. Health
    const healthRes = await fetch(`${BASE}/api/health`);
    if (!healthRes.ok) throw new Error('Health endpoint failed');
    console.log('✅ GET /api/health -> 200');

    // 2b. Reject invalid extension
    const badForm = new FormData();
    badForm.append('file', new Blob(['hello'], { type: 'text/plain' }), 'malicious.txt');
    const badRes = await fetch(`${BASE}/api/media/upload`, { method: 'POST', body: badForm });
    if (badRes.status !== 400) {
      throw new Error(`Expected 400 for .txt upload, got ${badRes.status}`);
    }
    const badJson = await badRes.json();
    if (!badJson.error) throw new Error('Expected JSON error message for invalid upload');
    console.log(`✅ Invalid file validation rejected with 400: "${badJson.error}"`);

    // 2c. Upload valid PNG, MP4, MP3
    const validSamples = [
      { name: 'test-frame.png', mime: 'image/png', bytes: 'PNGDATA1234567890', type: 'image', w: '1920', h: '1080' },
      { name: 'test-clip.mp4', mime: 'video/mp4', bytes: 'MP4STREAMDATA1234567890', type: 'video', dur: '12.5', w: '1280', h: '720' },
      { name: 'test-audio.mp3', mime: 'audio/mpeg', bytes: 'MP3AUDIODATA1234567890', type: 'audio', dur: '8.4' }
    ];

    let uploadedVideoUrl = '';
    let uploadedVideoFilename = '';

    for (const sample of validSamples) {
      const form = new FormData();
      form.append('file', new Blob([sample.bytes], { type: sample.mime }), sample.name);
      if (sample.dur) form.append('duration', sample.dur);
      if (sample.w) form.append('width', sample.w);
      if (sample.h) form.append('height', sample.h);

      const upRes = await fetch(`${BASE}/api/media/upload`, { method: 'POST', body: form });
      if (upRes.status !== 201) {
        throw new Error(`Failed uploading ${sample.name}: status ${upRes.status}`);
      }
      const upJson = await upRes.json();
      const asset = upJson.media;
      createdIds.push(asset.id);
      if (asset.type !== sample.type || asset.name !== sample.name) {
        throw new Error(`Unexpected asset metadata for ${sample.name}`);
      }
      if (sample.type === 'video') {
        uploadedVideoUrl = asset.url;
        uploadedVideoFilename = asset.filename;
      }
      console.log(`✅ Uploaded ${sample.name} -> id=${asset.id}, url=${asset.url}`);
    }

    // 2d. List media & verify filtering
    const listRes = await fetch(`${BASE}/api/media?type=video`);
    const listJson = await listRes.json();
    if (!listJson.media.some((m: any) => m.filename === uploadedVideoFilename)) {
      throw new Error('Uploaded video not found in GET /api/media?type=video');
    }
    console.log('✅ GET /api/media?type=video verified');

    // 2e. Serve media file + HTTP Range request (206 Partial Content)
    const fileRes = await fetch(`${BASE}${uploadedVideoUrl}`);
    if (fileRes.status !== 200) throw new Error(`Expected 200 serving uploaded file, got ${fileRes.status}`);

    const rangeRes = await fetch(`${BASE}${uploadedVideoUrl}`, {
      headers: { Range: 'bytes=0-3' }
    });
    if (rangeRes.status !== 206) {
      throw new Error(`Expected 206 Partial Content for Range request, got ${rangeRes.status}`);
    }
    const partial = await rangeRes.text();
    if (partial !== 'MP4S') {
      throw new Error(`Unexpected range payload: ${partial}`);
    }
    console.log('✅ Media streaming & HTTP 206 Range request verified');

    // 2f. Verify path traversal blocked / safely returns 404
    const travRes = await fetch(`${BASE}/api/media/files/..%2F..%2Fpackage.json`);
    if (travRes.status === 200) {
      throw new Error('Path traversal vulnerability detected!');
    }
    console.log(`✅ Path traversal blocked safely (status ${travRes.status})`);

    // 2g. Cleanup: Delete uploaded test media & verify physical file removed
    for (const id of createdIds) {
      const delRes = await fetch(`${BASE}/api/media/${id}`, { method: 'DELETE' });
      if (!delRes.ok) throw new Error(`Failed deleting media ${id}`);
    }
    const diskPath = path.join(UPLOADS_DIR, uploadedVideoFilename);
    if (fs.existsSync(diskPath)) {
      throw new Error('Uploaded file still exists on disk after DELETE!');
    }
    console.log('✅ DELETE /api/media/:id removed metadata & disk file');
  } finally {
    serverProc.kill();
  }

  console.log('\n✅ All Option 2 backend, upload, validation, streaming & cleanup tests passed!');
  process.exit(0);
}

runTests().catch(err => {
  console.error('❌ Test failed:', err);
  process.exit(1);
});
