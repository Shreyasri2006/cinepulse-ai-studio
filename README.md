# CinePulse AI Studio 🎬
### Professional-Grade AI Video Creation & Editing Platform

CinePulse is an advanced, commercial-grade web studio that combines cutting-edge AI video generation, traditional non-linear timeline editing, character animation, voice synthesis, intelligent subtitle creation, and effects processing into one cohesive web suite.

---

## 🌟 Key Capabilities & Features

### 1. Main Studio Dashboard
- **Create New Project**: Instant project initialization with custom aspect ratios (`16:9`, `9:16`, `1:1`, `4:5`, `21:9`) and resolutions (`720p`, `1080p`, `2K`, `4K`).
- **Project Lifecycle Management**: Search, tag filtering, style sorting, inline renaming, instant duplication, and audit timestamps.
- **Project Trash Bin**: Safe soft-deletion, instant restoration, permanent purge, and empty trash confirmation.

### 2. AI Video Generation Studio
- **Multi-Modal Generation**:
  - Text-to-Video
  - Image-to-Video
  - Multi-Image Animation
  - Story-to-Video
  - Video Enhancement
- **Visual Style Library (20 Fully Configured Styles)**:
  1. Realistic Cinematic (35mm anamorphic prime lens, DaVinci Resolve color grade)
  2. 3D Animation (Raytraced CGI, subsurface scattering)
  3. 2D Animation (Studio Ghibli cel animation fluidity)
  4. Cartoon Style (Squash and stretch physics)
  5. Anime Style (Makoto Shinkai starry twilight aesthetic)
  6. Pixar-Inspired 3D (Subsurface skin glow, emotive character rigs)
  7. Comic Book Style (Halftone dots, Spider-Verse ink crosshatching)
  8. Watercolor Animation (Artistic color bleeds, textured paper)
  9. Clay Animation (Tactile plasticine claymation)
  10. Fantasy Epic (Lord of the Rings scale, magical particles)
  11. Sci-Fi Future (Interstellar spaceship aesthetics, holographic HUDs)
  12. Cyberpunk Neon (Rain-slicked Neo-Tokyo streets, neon volumetric glow)
  13. Vintage Film (1970s Kodachrome 16mm grain and light leaks)
  14. Documentary (National Geographic / BBC Earth naturalistic realism)
  15. Educational Animation (Kurzgesagt flat vector infographics)
  16. Whiteboard Animation (Hand-drawn marker sketches)
  17. Motion Graphics (Kinetic typography and geometric branding)
  18. Minimalist Illustrations (Editorial negative space)
  19. Hyper-Realistic (8K Hasselblad uncompressed fidelity)
  20. Custom Style (User-tailored prompts, lighting, and LUT blends)
- **Advanced Character & Motion Generation**:
  - Seed-locked character consistency across sequential scenes
  - Facial expression controls (Determined, Joyous, Suspenseful, Calm, Fierce)
  - Locomotion & actions (Walking, running, dancing, talking with gestures)
  - AI lip synchronization toggle
  - Negative prompt exclusions for unwanted artifacts.

### 3. Script-to-Video Engine & Storyboard
- **Auto-Segmentation**: AI parses scripts into individual scenes with camera angles, lighting, and suggested durations.
- **Editable Storyboard**: Review, edit visual prompts, adjust durations, and **regenerate individual scenes** without re-rendering the entire project.
- **One-Click Timeline Assembly**: Compiles scenes into synchronized video, voiceover, background music, and subtitle tracks.

### 4. Professional Multi-Track Timeline Video Editor & Real Media Playback
- **Real Media Upload & Persistent Storage**:
  - Upload real `MP4`, `MOV`, `WEBM` videos, `MP3`, `WAV` audio, and `PNG`, `JPG` images (up to 200 MB per file).
  - Server-side validation, sanitized unique filenames stored in `server/uploads/`, persistent metadata in `server/data/media.json`, and HTTP `206 Partial Content` range streaming via `/api/media/files/:filename`.
  - Real upload progress bar (`XMLHttpRequest`), client-side duration/resolution extraction, and inline preview modal.
- **Drag-and-Drop Multi-Track Editing**:
  - Dedicated **Editor Media Bin** with drag-and-drop placement directly onto `Video`, `Image`, and `Audio` timeline tracks (or direct OS file drop onto tracks).
  - Real-time `<video>` and `<audio>` playback synchronized with the `<canvas>` preview compositor, supporting seeking/scrubbing, frame stepping, left/right clip trimming (with source in-point adjustment), splitting (`S`), track muting/locking, and deletion (`Del`).
  - Video master track, Image overlay tracks, Audio / Soundtrack track, AI Voiceover track, and Synchronized Subtitle track.
- **Effects & Transitions Library**:
  - Real-time CSS and Canvas filters (Teal & Orange, Cyberpunk Glow, Vintage 1970s, Noir B&W, Soft Glow, Film Grain)
  - Scene transitions (Fade in/out, Cross dissolve, Zoom, Slide, Wipe, Glitch flash).

### 5. AI Voice Generation Studio
- **Multi-Talent Voice Catalog**: Male and female voices spanning cinematic trailers, British storytelling, BBC nature documentaries, tech explainers, cartoon mascots, and broadcast news.
- **Acoustic Controls**: Speed cadence (`0.5x` - `2.0x`), pitch adjustments, emotional delivery modes, and volume control.
- **Compliance & Voice Cloning**: Custom voice cloning workflow with mandatory consent verification safeguard.

### 6. Automatic Subtitle Generator
- **Speech-to-Text Synchronization**: Word-level timestamps and punctuation.
- **Animated Captions**: Karaoke word glowing, bouncy pop-in, typewriter reveals.
- **Full Typography**: Custom fonts (JetBrains Mono, Plus Jakarta Sans, Inter, Impact), colors, outlines, and screen positioning.
- **SRT & VTT Export**: Immediate download of standardized subtitle files.

### 7. AI Creative Director Assistant
- Embedded drawer that reads active project context to enhance prompts, doctor scripts, suggest camera framing, and recommend voice/audio pairings.

### 8. Rich Theme & Design System
- **Dark Mode (Default)**: Cinematic obsidian, neon cyan, electric violet, and amber glows.
- **Light Mode**: High-productivity slate ivory interface.
- **System Default**: Automatically matches OS appearance settings.

---

## 🚀 Running Locally

### 1. Install Dependencies & Initialize Database
```bash
npm install
npm run db:generate
npm run db:push
```

### 2. Run in Development Mode
Starts both the frontend Vite dev server (port 5173) and backend API server (port 3001) concurrently:
```bash
npm run dev
```

Or run them individually:
```bash
npm run server   # Starts Express API backend on http://localhost:3001
npm run client   # Starts Vite development server on http://localhost:5173
```

### 3. Production Build & Run
```bash
npm run build    # Compiles TypeScript and builds optimized Vite bundle
npm run server   # Serves both the web studio and API on http://localhost:3001
```

### 4. Run Automated Tests
```bash
npx tsx server/test-api.ts
```

---

## 🔐 Authentication, Prisma Database & API Endpoints
- **Prisma ORM Storage**: Projects (`Project`), uploaded media metadata (`MediaAsset`), render/AI jobs (`AIJob`), user accounts (`User`), and opaque session tokens (`Session`) are stored in SQLite via `prisma/schema.prisma` (switchable to PostgreSQL via `DATABASE_URL`).
- **Per-User Data Isolation**: All projects, uploads, AI jobs, and exported files are scoped to the authenticated user.
- `GET /api/auth/config` — Public auth configuration (`googleClientId` if configured)
- `POST /api/auth/register` — Create account (scrypt salted password hash + session token + starter project seed)
- `POST /api/auth/login` — Authenticate with email/password (`HttpOnly` cookie + bearer token)
- `POST /api/auth/google` — Authenticate via Google ID token (when `GOOGLE_CLIENT_ID` is configured)
- `GET /api/auth/me` — Retrieve authenticated user profile
- `POST /api/auth/logout` — Revoke active session token and clear cookie
- `GET /api/media` — List uploaded media assets (optional `?type=video|audio|image`)
- `POST /api/media/upload` — Upload `MP4`, `MOV`, `WEBM`, `MP3`, `WAV`, `PNG`, `JPG` (`multipart/form-data`, `file` field, max 200 MB)
- `GET /api/media/files/:filename` — Stream media with HTTP Range (`206 Partial Content`) support and path-traversal protection
- `PATCH /api/media/:id` — Update media asset metadata
- `DELETE /api/media/:id` — Delete media asset metadata and file from disk
- `POST /api/export` — Start real server-side FFmpeg timeline render (`mp4`, `webm`, `mp3`, `wav`, `srt`, `vtt`; supports `480p`–`4K`, `16:9`/`9:16`/`1:1`/`4:5`/`21:9`, `24`/`30`/`60` fps, filter effects, audio mixing, and subtitle burn-in)
- `GET /api/ai/jobs/:id` — Poll real-time render progress and output URL
- `POST /api/export/:jobId/cancel` — Cancel an active FFmpeg render job
- `GET /api/export/files/:filename` — Stream or download (`?download=1`) completed renders
- `GET /api/export/history/:projectId` — List past export renders for a project
- `GET /api/providers/status` — Masked status of `openai`, `runway`, `luma`, `replicate`, and `elevenlabs`
- `POST /api/providers/config` — Securely store API keys on backend (`server/data/providers.json`, never exposed to frontend)
- `POST /api/providers/:providerId/test` — Verify live connectivity with the selected AI provider
- `POST /api/ai/generate-video` — Start real AI video generation (`428 PROVIDER_NOT_CONFIGURED` if unconfigured)
- `POST /api/ai/jobs/:id/cancel` — Cancel an active AI generation job
- `POST /api/ai/tts` — Synthesize studio MP3 voiceover via ElevenLabs or OpenAI TTS (`428` if unconfigured)
- `POST /api/ai/transcribe` — Transcribe uploaded audio/video via OpenAI Whisper (`428` if unconfigured)

---

## ⚙️ Environment Variables & AI Provider Setup

Configure in `.env` in the project root or through the in-app **Settings → AI Provider Adapter Credentials** panel (stored server-side only):

```env
PORT=3001
DATABASE_URL="file:./dev.db"
GOOGLE_CLIENT_ID=
FFMPEG_PATH=
RUNWAY_API_KEY=your_runway_key_here
LUMA_API_KEY=your_luma_key_here
REPLICATE_API_TOKEN=your_replicate_token_here
OPENAI_API_KEY=your_openai_key_here
ELEVENLABS_API_KEY=your_elevenlabs_key_here
```

*Note: When external video/voice provider keys are not configured, CinePulse displays a clear setup prompt rather than simulating fake AI generation results.*
