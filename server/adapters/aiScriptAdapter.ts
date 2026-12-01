import { Scene } from '../types.js';
import { VIDEO_STYLES } from '../constants.js';
import { ProviderConfig } from '../services/providerConfig.js';

export interface ScriptBreakdownRequest {
  script: string;
  style: string;
  targetDuration?: number;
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
    duration?: number;
  };
}

export class AIScriptAdapter {
  public static async breakdownScriptToScenes(
    req: ScriptBreakdownRequest
  ): Promise<{ scenes: Scene[]; provider: string }> {
    const openaiKey = ProviderConfig.getKey('openai');
    const styleObj = VIDEO_STYLES.find(s => s.id === req.style) || VIDEO_STYLES[0];

    if (openaiKey) {
      try {
        const res = await fetch('https://api.openai.com/v1/chat/completions', {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${openaiKey}`,
            'Content-Type': 'application/json'
          },
          body: JSON.stringify({
            model: 'gpt-4o-mini',
            response_format: { type: 'json_object' },
            messages: [
              {
                role: 'system',
                content:
                  'You are a film director and storyboard supervisor. Convert the user script into JSON: { "scenes": [ { "title": string, "scriptText": string, "visualPrompt": string, "duration": number, "cameraMovement": string, "cameraAngle": string, "lighting": string, "characterNotes": string } ] }. Keep 3 to 8 scenes matching targetDuration.'
              },
              {
                role: 'user',
                content: `Visual Style: ${styleObj.name} (${styleObj.promptModifier})\nTarget Duration: ${req.targetDuration || 18}s\nScript:\n${req.script}`
              }
            ]
          })
        });

        if (res.ok) {
          const data = await res.json();
          const parsed = JSON.parse(data.choices?.[0]?.message?.content || '{}');
          if (Array.isArray(parsed.scenes) && parsed.scenes.length > 0) {
            const scenes: Scene[] = parsed.scenes.map((sc: any, idx: number) => ({
              id: `scene-ai-${Date.now()}-${idx + 1}`,
              sceneNumber: idx + 1,
              title: sc.title || `Scene ${idx + 1}`,
              scriptText: sc.scriptText || '',
              visualPrompt: sc.visualPrompt || '',
              style: req.style,
              duration: Math.max(3, Math.min(12, Number(sc.duration) || 5)),
              cameraMovement: sc.cameraMovement || 'Cinematic slow dolly-in',
              cameraAngle: sc.cameraAngle || 'Eye-level cinematic portrait',
              lighting: sc.lighting || 'Volumetric studio lighting',
              characterNotes: sc.characterNotes || 'Maintain consistent character attire and proportions.',
              mediaUrl:
                'https://images.unsplash.com/photo-1536440136628-849c177e76a1?auto=format&fit=crop&w=1200&q=80',
              mediaType: 'video',
              voiceId: req.voiceId || 'voice-marcus-cinema',
              status: 'draft'
            }));
            return { scenes, provider: 'OpenAI GPT-4o-mini' };
          }
        }
      } catch (e) {
        console.warn('OpenAI script breakdown fallback to local parser:', e);
      }
    }

    // Deterministic script parser fallback (no fake AI claim)
    const lines = req.script
      .split(/\n\n+|\.\s+(?=[A-Z])/)
      .map(s => s.trim())
      .filter(s => s.length > 5);

    const totalScenes = Math.max(lines.length, 1);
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
      'https://images.unsplash.com/photo-1578632767115-351597cf2477?auto=format&fit=crop&w=1200&q=80'
    ];

    const scenes: Scene[] = (lines.length ? lines : [req.script.trim()]).slice(0, 6).map((line, idx) => ({
      id: `scene-parsed-${Date.now()}-${idx + 1}`,
      sceneNumber: idx + 1,
      title: `Scene ${idx + 1}: ${line.slice(0, 32)}...`,
      scriptText: line,
      visualPrompt: `${styleObj.promptModifier}, ${cameraAngles[idx % cameraAngles.length]}, depicting: ${line}. ${lightings[idx % lightings.length]}, ${cameraMovements[idx % cameraMovements.length]}.`,
      style: req.style,
      duration: durationPerScene,
      cameraMovement: cameraMovements[idx % cameraMovements.length],
      cameraAngle: cameraAngles[idx % cameraAngles.length],
      lighting: lightings[idx % lightings.length],
      characterNotes: 'Maintain visual consistency, attire details, and color harmony across sequential scenes.',
      mediaUrl: sampleImages[idx % sampleImages.length],
      mediaType: 'video',
      voiceId: req.voiceId || 'voice-marcus-cinema',
      status: 'ready'
    }));

    return { scenes, provider: 'Deterministic Script Parser' };
  }

  public static async answerCreativeAssistant(
    req: AssistantRequest
  ): Promise<{ reply: string; provider: string }> {
    const openaiKey = ProviderConfig.getKey('openai');

    if (openaiKey) {
      try {
        const res = await fetch('https://api.openai.com/v1/chat/completions', {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${openaiKey}`,
            'Content-Type': 'application/json'
          },
          body: JSON.stringify({
            model: 'gpt-4o-mini',
            messages: [
              {
                role: 'system',
                content: `You are the CinePulse AI Creative Director. Give concise, actionable advice on video prompts, scripts, camera angles, voiceover pacing, subtitles, and music. Active project context: title="${req.context?.projectTitle || 'Untitled'}", style="${req.context?.style || 'cinematic'}", duration=${req.context?.duration || 15}s.`
              },
              { role: 'user', content: req.message }
            ]
          })
        });

        if (res.ok) {
          const data = await res.json();
          const content = data.choices?.[0]?.message?.content;
          if (content) {
            return { reply: content, provider: 'OpenAI GPT-4o-mini' };
          }
        }
      } catch (e) {
        console.warn('OpenAI assistant fallback:', e);
      }
    }

    const query = req.message.toLowerCase();
    const style = req.context?.style || 'realistic cinematic';

    if (query.includes('prompt') || query.includes('improve') || query.includes('enhance')) {
      const base = req.context?.currentPrompt || req.message;
      return {
        provider: 'Built-in Creative Guide',
        reply:
          `✨ **Enhanced Cinematic Prompt Recommendation:**\n\n` +
          `> **"A breathtaking ${style} master shot, ${base}, captured with a 35mm anamorphic prime lens, subtle atmospheric haze, volumetric rim lighting, deep teal and warm amber color grade, fluid camera motion."**\n\n` +
          `**Camera Direction:** Slow continuous dolly push-in.\n` +
          `**Tip:** Connect an \`OPENAI_API_KEY\` in Settings for live GPT-4o-mini creative direction.`
      };
    }

    if (query.includes('script') || query.includes('story') || query.includes('scene')) {
      return {
        provider: 'Built-in Creative Guide',
        reply:
          `🎬 **Story Arc Structure:**\n\n` +
          `1. **Establishing (5s):** Wide atmospheric vista introducing setting & mood.\n` +
          `2. **Inciting Action (5s):** Eye-level framing on protagonist.\n` +
          `3. **Climax / Reveal (6s):** Dynamic camera orbit with peak contrast.\n` +
          `4. **Resolution (4s):** Slow pull-back with closing narration.\n\n` +
          `*Tip: Connect \`OPENAI_API_KEY\` in Settings for custom AI script writing.*`
      };
    }

    return {
      provider: 'Built-in Creative Guide',
      reply:
        `💡 **CinePulse Creative Director:**\n\n` +
        `Ask me to improve video prompts, structure a multi-scene script, or suggest voice/audio pairings for **${req.context?.projectTitle || 'your project'}**.\n\n` +
        `*(Connect an \`OPENAI_API_KEY\` in **Settings** for full GPT-4o-mini assistance.)*`
    };
  }
}
