import { Project, VideoStyleOption, VoiceProfile } from '../types';

export const FALLBACK_VIDEO_STYLES: VideoStyleOption[] = [
  {
    id: 'realistic-cinematic',
    name: 'Realistic Cinematic',
    category: 'Cinematic',
    description: '35mm anamorphic lens, shallow depth of field, dramatic atmospheric lighting, natural skin tones.',
    promptModifier: 'cinematic 35mm film shot, anamorphic lens flare, photorealistic, 8k resolution, Masterpiece lighting, color graded in DaVinci Resolve',
    badge: 'Popular',
    previewBg: 'linear-gradient(135deg, #1e1b4b, #312e81, #0f172a)'
  },
  {
    id: '3d-animation',
    name: '3D Animation',
    category: 'Animation',
    description: 'Vibrant CGI rendering, dynamic subsurface scattering, expressive character rigs and smooth motion.',
    promptModifier: 'high-end 3D CGI animation, raytraced global illumination, octane render, stylized Disney-Dreamworks visual fidelity',
    badge: 'Trending',
    previewBg: 'linear-gradient(135deg, #065f46, #047857, #10b981)'
  },
  {
    id: '2d-animation',
    name: '2D Animation',
    category: 'Animation',
    description: 'Traditional hand-drawn animation feel, fluid keyframes, rich line art and expressive shading.',
    promptModifier: 'traditional hand-drawn 2D animation, clean cel animation lines, vivid color palettes, Studio Ghibli inspired fluidity',
    badge: 'Classic',
    previewBg: 'linear-gradient(135deg, #991b1b, #b91c1c, #f87171)'
  },
  {
    id: 'cartoon-style',
    name: 'Cartoon Style',
    category: 'Animation',
    description: 'Playful proportions, whimsical physics, bold outlines, vibrant primary hues and cheerful humor.',
    promptModifier: 'modern cartoon style, bold vector outlines, bouncy expressive squash and stretch physics, colorful and joyful',
    badge: 'Fun',
    previewBg: 'linear-gradient(135deg, #c2410c, #ea580c, #fb923c)'
  },
  {
    id: 'anime-style',
    name: 'Anime Style',
    category: 'Animation',
    description: 'Japanese animation aesthetic, emotive oversized eyes, glowing particle effects, dramatic speed lines.',
    promptModifier: 'modern Japanese anime style, Makoto Shinkai aesthetic, detailed starry sky, volumetric lighting, vibrant anime characters',
    badge: 'Top Pick',
    previewBg: 'linear-gradient(135deg, #4c1d95, #6d28d9, #c084fc)'
  },
  {
    id: 'pixar-3d',
    name: 'Pixar-Inspired 3D Aesthetic',
    category: 'Animation',
    description: 'Warm emotive lighting, hyper-detailed textures, lovable stylized character features, touching warmth.',
    promptModifier: 'Pixar-inspired 3D rendered character animation, tactile micro-textures, subsurface skin glow, emotional expressive eyes',
    badge: 'Premium',
    previewBg: 'linear-gradient(135deg, #0369a1, #0284c7, #38bdf8)'
  },
  {
    id: 'comic-book',
    name: 'Comic Book Style',
    category: 'Artistic',
    description: 'Halftone dot patterns, ink crosshatching, dynamic graphic panels and superhero impact aesthetics.',
    promptModifier: 'Into The Spider-Verse comic book animation style, halftone dots, visible ink lines, CMYK chromatic aberration, dynamic action',
    badge: 'Action',
    previewBg: 'linear-gradient(135deg, #831843, #9d174d, #f472b6)'
  },
  {
    id: 'watercolor-animation',
    name: 'Watercolor Animation',
    category: 'Artistic',
    description: 'Fluid color bleeds, textured watercolor paper grain, delicate brush strokes, dreamlike atmosphere.',
    promptModifier: 'flowing watercolor animation, soft color bleeds, textured rag paper grain, painterly artistic motion, poetic visuals',
    badge: 'Artistic',
    previewBg: 'linear-gradient(135deg, #115e59, #0f766e, #2dd4bf)'
  },
  {
    id: 'clay-animation',
    name: 'Clay Animation',
    category: 'Animation',
    description: 'Tactile stop-motion feel, subtle fingerprint textures, charming organic movement and physical depth.',
    promptModifier: 'stop-motion claymation, Aardman aesthetic, tangible plasticine clay textures, subtle thumbprints, tactile lighting',
    badge: 'Unique',
    previewBg: 'linear-gradient(135deg, #78350f, #92400e, #d97706)'
  },
  {
    id: 'fantasy',
    name: 'Fantasy Epic',
    category: 'Cinematic',
    description: 'Majestic ancient worlds, magical aura glows, mythical creatures, golden hour kingdom vistas.',
    promptModifier: 'epic high fantasy cinematic, Lord of the Rings scale, magical particle emissions, golden majestic sunlight, ethereal atmosphere',
    badge: 'Epic',
    previewBg: 'linear-gradient(135deg, #14532d, #166534, #4ade80)'
  },
  {
    id: 'sci-fi',
    name: 'Sci-Fi Future',
    category: 'Futuristic',
    description: 'Sleek orbital starships, holographic HUD interfaces, deep space starfields, high-tech minimalism.',
    promptModifier: 'hard sci-fi cinematic film, Interstellar aesthetic, pristine spaceship interior, glowing holographic displays, cosmic nebula',
    badge: 'Sci-Fi',
    previewBg: 'linear-gradient(135deg, #0f172a, #1e293b, #38bdf8)'
  },
  {
    id: 'cyberpunk',
    name: 'Cyberpunk Neon',
    category: 'Futuristic',
    description: 'Rain-soaked asphalt reflections, vivid neon cyan and magenta signage, towering dystopian megacity.',
    promptModifier: 'Blade Runner 2049 cyberpunk aesthetic, rainy neon city streets, holographic advertisements, moody steam, high contrast glowing lights',
    badge: 'Neon',
    previewBg: 'linear-gradient(135deg, #581c87, #7e22ce, #06b6d4)'
  },
  {
    id: 'vintage-film',
    name: 'Vintage Film',
    category: 'Cinematic',
    description: 'Authentic 16mm/Super-8 grain, nostalgic warm color grading, subtle film jitter and light leak flashes.',
    promptModifier: 'vintage 1970s Kodachrome film stock, authentic heavy grain, light leaks, warm nostalgic color tones, retro cinematic framing',
    badge: 'Retro',
    previewBg: 'linear-gradient(135deg, #713f12, #854d0e, #eab308)'
  },
  {
    id: 'documentary',
    name: 'Documentary',
    category: 'Documentary',
    description: 'Grounded realism, natural ambient lighting, journalistic camera framing, authentic human intimacy.',
    promptModifier: 'National Geographic documentary realism, natural lighting, handheld stabilized camera, raw authentic detail, BBC Earth fidelity',
    badge: 'Real',
    previewBg: 'linear-gradient(135deg, #374151, #4b5563, #9ca3af)'
  },
  {
    id: 'educational-animation',
    name: 'Educational Animation',
    category: 'Animation',
    description: 'Clear geometric concepts, friendly character diagrams, neat infographics and focused pacing.',
    promptModifier: 'Kurzgesagt style vector animation, flat vibrant modern design, clean scientific infographics, clear educational storytelling',
    badge: 'Learn',
    previewBg: 'linear-gradient(135deg, #1d4ed8, #2563eb, #60a5fa)'
  },
  {
    id: 'whiteboard-animation',
    name: 'Whiteboard Animation',
    category: 'Artistic',
    description: 'Hand-drawn marker strokes appearing on crisp white canvas, clean line diagrams and step-by-step logic.',
    promptModifier: 'crisp whiteboard explainer animation, black marker line drawings on clean white background, fast-paced illustrative visual sketch',
    badge: 'Explainer',
    previewBg: 'linear-gradient(135deg, #334155, #64748b, #cbd5e1)'
  },
  {
    id: 'motion-graphics',
    name: 'Motion Graphics',
    category: 'Artistic',
    description: 'Dynamic kinetic typography, abstract 3D geometric shapes, rhythmic snappy transitions, sleek branding.',
    promptModifier: 'award-winning motion graphics design, kinetic typography, smooth easing curves, abstract geometric compositions, commercial polish',
    badge: 'Design',
    previewBg: 'linear-gradient(135deg, #4f46e5, #6366f1, #a855f7)'
  },
  {
    id: 'minimalist-illustrations',
    name: 'Minimalist Illustrations',
    category: 'Artistic',
    description: 'Harmonious pastel palettes, generous negative space, gentle soothing animation, modern editorial look.',
    promptModifier: 'minimalist editorial illustration, tasteful pastel color palette, clean negative space, sophisticated aesthetic, gentle movement',
    badge: 'Clean',
    previewBg: 'linear-gradient(135deg, #3f3f46, #52525b, #a1a1aa)'
  },
  {
    id: 'hyper-realistic',
    name: 'Hyper-Realistic',
    category: 'Cinematic',
    description: 'Uncompromising photorealism, micro-pore skin detail, accurate physical light simulation, IMAX scale.',
    promptModifier: 'hyper-realistic 8k raw footage, Hasselblad 100MP clarity, physics-based light rendering, uncompressed realistic details',
    badge: 'Ultra',
    previewBg: 'linear-gradient(135deg, #09090b, #18181b, #27272a)'
  },
  {
    id: 'custom-style',
    name: 'Custom Style',
    category: 'Artistic',
    description: 'User-defined artistic parameters, blending multiple styles, customized color LUTs and camera parameters.',
    promptModifier: 'custom stylized artistic rendering, tailored visual palette, directed cinematic mood',
    badge: 'Custom',
    previewBg: 'linear-gradient(135deg, #831843, #581c87, #0284c7)'
  }
];

export const FALLBACK_VOICE_PROFILES: VoiceProfile[] = [
  {
    id: 'voice-marcus-cinema',
    name: 'Marcus Vance',
    gender: 'male',
    age: 'middle',
    style: 'Deep Cinematic Narration',
    description: 'Resonant, authoritative, dramatic bass tones perfect for movie trailers and profound documentaries.',
    language: 'English (US)',
    accent: 'General American'
  },
  {
    id: 'voice-elena-story',
    name: 'Elena Rostova',
    gender: 'female',
    age: 'young',
    style: 'Storytelling & Mystery',
    description: 'Intimate, warm, suspenseful narrative voice with delicate pacing and subtle emotional inflection.',
    language: 'English (UK)',
    accent: 'British RP'
  },
  {
    id: 'voice-david-edu',
    name: 'Dr. David Chen',
    gender: 'male',
    age: 'middle',
    style: 'Educational Explainer',
    description: 'Clear, articulate, engaging and encouraging delivery ideal for tutorials, science and tech reviews.',
    language: 'English (US)',
    accent: 'Neutral American'
  },
  {
    id: 'voice-sophia-promo',
    name: 'Sophia Laurent',
    gender: 'female',
    age: 'young',
    style: 'Energetic Commercial',
    description: 'Upbeat, charismatic, crisp and persuasive tone tailored for SaaS marketing, ads and social media.',
    language: 'English (US)',
    accent: 'California Crisp'
  },
  {
    id: 'voice-arthur-doc',
    name: 'Arthur Sterling',
    gender: 'male',
    age: 'senior',
    style: 'Calm BBC Nature Documentary',
    description: 'Gentle, wise, contemplative narration carrying the grandeur of natural history explorations.',
    language: 'English (UK)',
    accent: 'Oxford British'
  },
  {
    id: 'voice-kai-anime',
    name: 'Kai Takahashi',
    gender: 'male',
    age: 'young',
    style: 'Anime Protagonist',
    description: 'Passionate, vibrant, expressive delivery filled with youthful determination and excitement.',
    language: 'Japanese / English',
    accent: 'Tokyo Transatlantic'
  },
  {
    id: 'voice-luna-cartoon',
    name: 'Luna Spark',
    gender: 'female',
    age: 'child',
    style: 'Playful Cartoon Mascot',
    description: 'High-energy, bouncy, cheerful character voice that brings animated cartoons and stories to life.',
    language: 'English (US)',
    accent: 'Animated Whimsical'
  },
  {
    id: 'voice-charlotte-news',
    name: 'Charlotte Wright',
    gender: 'female',
    age: 'middle',
    style: 'Broadcast News Anchor',
    description: 'Polished, professional, neutral cadence with steady broadcast authority and clarity.',
    language: 'English (US)',
    accent: 'Midwest Broadcast'
  }
];

export const FALLBACK_AUDIO_ASSETS = {
  tracks: [
    {
      id: 'audio-cinematic-epic',
      title: 'Echoes of Eternity',
      artist: 'CinePulse Orchestra',
      category: 'Cinematic',
      duration: 32,
      bpm: 92,
      license: 'Royalty-Free Commercial License (Included)',
      tags: ['Orchestral', 'Inspirational', 'Strings', 'Hybrid FX'],
      url: 'https://cdn.pixabay.com/download/audio/2022/03/15/audio_c8c8a73467.mp3?filename=cinematic-epic-111162.mp3'
    },
    {
      id: 'audio-ambient-cyber',
      title: 'Neon Horizon 2099',
      artist: 'SynthWave Labs',
      category: 'Electronic',
      duration: 28,
      bpm: 118,
      license: 'Royalty-Free Commercial License (Included)',
      tags: ['Cyberpunk', 'Synthesizers', 'Moody', 'Driving'],
      url: 'https://cdn.pixabay.com/download/audio/2022/05/27/audio_1808fbf07a.mp3?filename=neon-gaming-112662.mp3'
    },
    {
      id: 'audio-acoustic-warm',
      title: 'Morning Sunbeams',
      artist: 'Acoustic Haven',
      category: 'Acoustic',
      duration: 24,
      bpm: 84,
      license: 'Royalty-Free Commercial License (Included)',
      tags: ['Gentle Guitar', 'Uplifting', 'Story', 'Cozy'],
      url: 'https://cdn.pixabay.com/download/audio/2022/01/18/audio_d0a13f69d2.mp3?filename=soft-acoustic-104928.mp3'
    },
    {
      id: 'audio-corporate-tech',
      title: 'Pulse of Innovation',
      artist: 'Modern Beat Co.',
      category: 'Corporate',
      duration: 30,
      bpm: 124,
      license: 'Royalty-Free Commercial License (Included)',
      tags: ['Modern Tech', 'Positive', 'Promo', 'Drums'],
      url: 'https://cdn.pixabay.com/download/audio/2021/08/08/audio_dc39bde808.mp3?filename=technology-background-ambient-tech-7896.mp3'
    }
  ],
  sfx: [
    { id: 'sfx-whoosh', title: 'Cinematic Air Whoosh', category: 'Transitions', duration: 1.8 },
    { id: 'sfx-glitch', title: 'Digital Hologram Glitch', category: 'Sci-Fi', duration: 0.9 },
    { id: 'sfx-riser', title: 'Orchestral Tension Riser', category: 'Cinematic', duration: 3.5 },
    { id: 'sfx-impact', title: 'Sub-Bass Deep Impact', category: 'Cinematic', duration: 2.2 },
    { id: 'sfx-camera-click', title: 'Vintage Shutter Snap', category: 'Foley', duration: 0.6 },
    { id: 'sfx-rewind', title: 'Tape Rewind Quick', category: 'Effects', duration: 1.2 }
  ]
};

export const FALLBACK_PROJECTS: Project[] = [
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
        timestamp: new Date(Date.now() - 3600000 * 24 * 3).toISOString(),
        action: 'Project Created',
        version: 1,
        summary: 'Initialized project with Cyberpunk style and script template.'
      }
    ]
  }
];
