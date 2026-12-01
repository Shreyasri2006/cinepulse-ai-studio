import { Scene } from '../types.js';
import { VIDEO_STYLES } from '../constants.js';

export interface ScriptBreakdownRequest {
  script: string;
  style: string;
  targetDuration?: number; // total duration in seconds
  voiceId?: string;
  musicCategory?: string;
}

export interface AssistantRequest {
  message: string;
  context?: {
    currentPrompt?: string;
    script?: string;
    style?: string;
    projectTitle?: string;
  };
}

export class AIScriptAdapter {
  public static async breakdownScriptToScenes(req: ScriptBreakdownRequest): Promise<Scene[]> {
    const lines = req.script
      .split(/\n\n+|\.\s+(?=[A-Z])/)
      .map(s => s.trim())
      .filter(s => s.length > 5);

    const styleObj = VIDEO_STYLES.find(s => s.id === req.style) || VIDEO_STYLES[0];
    const totalScenes = Math.max(lines.length, 3);
    const durationPerScene = Math.max(4, Math.min(8, Math.round((req.targetDuration || 18) / totalScenes)));

    const cameraMovements = [
      'Cinematic slow dolly-in',
      'Smooth aerial glide forward',
      'Tracking shot following subject',
      'Gentle orbital 180-degree rotation',
      'Dynamic low-angle pedestal up'
    ];

    const cameraAngles = [
      'Eye-level cinematic portrait',
      'Wide atmospheric establishing shot',
      'Close-up focus on emotions',
      'Low heroic perspective',
      'High-angle panoramic view'
    ];

    const lightings = [
      'Dramatic golden hour backlight',
      'Volumetric neon glow with soft shadows',
      'Soft diffused studio lighting',
      'High-contrast chiaroscuro shadows',
      'Atmospheric twilight radiance'
    ];

    const sampleImages = [
      'https://images.unsplash.com/photo-1536440136628-849c177e76a1?auto=format&fit=crop&w=1200&q=80',
      'https://images.unsplash.com/photo-1518709268805-4e9042af9f23?auto=format&fit=crop&w=1200&q=80',
      'https://images.unsplash.com/photo-1508739773434-c26b3d09e071?auto=format&fit=crop&w=1200&q=80',
      'https://images.unsplash.com/photo-1578632767115-351597cf2477?auto=format&fit=crop&w=1200&q=80',
      'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?auto=format&fit=crop&w=1200&q=80'
    ];

    const scenes: Scene[] = lines.slice(0, 6).map((line, idx) => {
      const camMove = cameraMovements[idx % cameraMovements.length];
      const camAngle = cameraAngles[idx % cameraAngles.length];
      const lighting = lightings[idx % lightings.length];

      return {
        id: `scene-gen-${Date.now()}-${idx + 1}`,
        sceneNumber: idx + 1,
        title: `Scene ${idx + 1}: ${line.slice(0, 32)}...`,
        scriptText: line,
        visualPrompt: `${styleObj.promptModifier}, ${camAngle}, depicting: ${line}. ${lighting}, ${camMove}, 8k, Masterpiece composition.`,
        style: req.style,
        duration: durationPerScene,
        cameraMovement: camMove,
        cameraAngle: camAngle,
        lighting: lighting,
        characterNotes: 'Maintain visual consistency, attire details, color harmony across sequential frames.',
        mediaUrl: sampleImages[idx % sampleImages.length],
        mediaType: 'video',
        voiceId: req.voiceId || 'voice-marcus-cinema',
        status: 'ready'
      };
    });

    return scenes;
  }

  public static async answerCreativeAssistant(req: AssistantRequest): Promise<string> {
    const query = req.message.toLowerCase();
    const style = req.context?.style || 'realistic cinematic';

    if (query.includes('prompt') || query.includes('improve') || query.includes('enhance')) {
      const base = req.context?.currentPrompt || req.message;
      return `✨ **Enhanced Cinematic Prompt Recommendation:**\n\n` +
        `> **"A breathtaking ${style} master shot, ${base}, captured with an Arri Alexa LF 35mm anamorphic prime lens, subtle atmospheric haze, volumetric rim lighting, deep teal and warm amber cinematic color grade, 8K ultra-detailed photorealism, fluid cinematic motion."**\n\n` +
        `**Key Camera Direction:** Slow continuous dolly push-in with gentle 15mm focal rack.\n` +
        `**Lighting Preset:** Golden hour twilight with rim-light contouring.\n` +
        `**Negative Prompt to Include:** "blurry, oversaturated, deformed anatomy, plastic skin, jittery frame, low resolution artifacts."`;
    }

    if (query.includes('script') || query.includes('story') || query.includes('scene')) {
      return `🎬 **Script Breakdown & Story Arc Idea:**\n\n` +
        `**Scene 1 (Establishing):** Wide atmospheric vista introducing the primary environment and emotional mood (6s).\n` +
        `**Scene 2 (Inciting Action):** Protagonist encounters an unexpected catalyst, intimate eye-level framing with expressive lighting (5s).\n` +
        `**Scene 3 (Climax / Reveal):** High-energy dynamic camera orbit, intense visual contrast and heightened audio cues (7s).\n` +
        `**Scene 4 (Resolution):** Poetic slow pull-back with lingering warm light and resonant closing voiceover (6s).\n\n` +
        `*Would you like me to inject this directly into your storyboard scenes?*`;
    }

    if (query.includes('voice') || query.includes('audio') || query.includes('sound')) {
      return `🎙️ **Voice & Sound Design Recommendation:**\n\n` +
        `For a **${style}** production, I recommend **Marcus Vance** (Deep Cinematic Narration) paired with a slow orchestral score at 84 BPM.\n\n` +
        `- **Speech Speed:** 0.95x (allows dramatic weight for each word)\n` +
        `- **Pitch:** -1.5 semitones for gravitas\n` +
        `- **Audio Ducking:** Enable 12dB music ducking during voiceover segments\n` +
        `- **Subtitle Preset:** Neon Karaoke style with 22px JetBrains Mono font.`;
    }

    return `💡 **CinePulse Creative Intelligence:**\n\n` +
      `I can help you:\n` +
      `1. **Generate complete video prompts** with custom camera and lighting parameters.\n` +
      `2. **Convert your raw ideas into structured storyboards** with scene-by-scene timing.\n` +
      `3. **Optimize character consistency** across multiple generation passes.\n` +
      `4. **Recommend voice talents, sound effects, and subtitle styling** suited for your genre.\n\n` +
      `Tell me your story premise or paste your video concept to get started!`;
  }
}
