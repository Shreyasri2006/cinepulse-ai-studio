import fs from 'fs';
import path from 'path';
import { VOICE_PROFILES } from '../constants.js';
import { MediaAsset, VoiceProfile } from '../types.js';
import { Database, UPLOADS_DIR } from '../db.js';
import { ProviderConfig } from '../services/providerConfig.js';
import { ProviderNotConfiguredError } from './aiVideoAdapter.js';

export interface TTSRequest {
  userId: string;
  text: string;
  voiceId: string;
  provider?: 'auto' | 'elevenlabs' | 'openai';
  speed?: number;
  pitch?: number;
  emotion?: 'neutral' | 'dramatic' | 'enthusiastic' | 'mysterious' | 'calm' | 'authoritative';
  volume?: number;
  consentVerified?: boolean;
}

export interface TTSResult {
  audioUrl: string;
  mediaAsset?: MediaAsset;
  duration: number;
  voiceId: string;
  voiceName: string;
  provider: string;
  wordTimestamps: { word: string; start: number; end: number }[];
}

const ELEVENLABS_VOICE_MAP: Record<string, string> = {
  'voice-marcus-cinema': 'pNInz6obpgDQGcFmaJgB', // Adam
  'voice-elena-story': 'EXAVITQu4vr4xnSDxMaL', // Bella
  'voice-david-edu': 'TxGEqnHWrfWFTfGW9XjX', // Josh
  'voice-sophia-promo': '21m00Tcm4TlvDq8ikWAM', // Rachel
  'voice-arthur-doc': 'VR6AewLTigWG4xSOukaG', // Arnold
  'voice-kai-anime': 'yoZ06aMxZJJ28mfd3POQ', // Sam
  'voice-luna-cartoon': 'AZnzlk1XvdvUeBnXmlld', // Domi
  'voice-charlotte-news': 'MF3mGyEYCl7XYWbV9V6O' // Elli
};

const OPENAI_VOICE_MAP: Record<string, string> = {
  'voice-marcus-cinema': 'onyx',
  'voice-elena-story': 'nova',
  'voice-david-edu': 'echo',
  'voice-sophia-promo': 'shimmer',
  'voice-arthur-doc': 'fable',
  'voice-kai-anime': 'alloy',
  'voice-luna-cartoon': 'shimmer',
  'voice-charlotte-news': 'nova'
};

export class AIVoiceAdapter {
  public static getVoices(): VoiceProfile[] {
    return VOICE_PROFILES;
  }

  public static async synthesizeSpeech(req: TTSRequest): Promise<TTSResult> {
    const voice = VOICE_PROFILES.find(v => v.id === req.voiceId) || VOICE_PROFILES[0];
    const speed = Math.max(0.5, Math.min(2.0, req.speed || 1.0));

    const elevenKey = ProviderConfig.getKey('elevenlabs');
    const openaiKey = ProviderConfig.getKey('openai');

    let chosenProvider: 'elevenlabs' | 'openai' | null = null;
    if (req.provider === 'elevenlabs' && elevenKey) chosenProvider = 'elevenlabs';
    else if (req.provider === 'openai' && openaiKey) chosenProvider = 'openai';
    else if (!req.provider || req.provider === 'auto') {
      if (elevenKey) chosenProvider = 'elevenlabs';
      else if (openaiKey) chosenProvider = 'openai';
    }

    if (!chosenProvider) {
      throw new ProviderNotConfiguredError(
        'voice',
        'No AI voice provider key is configured (ElevenLabs or OpenAI). Add an API key in Settings → AI Provider Credentials to synthesize studio MP3 audio, or use Browser Web Speech Preview.'
      );
    }

    let audioBuffer: Buffer;
    let providerLabel = '';

    if (chosenProvider === 'elevenlabs' && elevenKey) {
      const targetVoiceId = ELEVENLABS_VOICE_MAP[voice.id] || '21m00Tcm4TlvDq8ikWAM';
      const res = await fetch(`https://api.elevenlabs.io/v1/text-to-speech/${targetVoiceId}`, {
        method: 'POST',
        headers: {
          'xi-api-key': elevenKey,
          'Content-Type': 'application/json',
          Accept: 'audio/mpeg'
        },
        body: JSON.stringify({
          text: req.text,
          model_id: 'eleven_multilingual_v2',
          voice_settings: {
            stability: req.emotion === 'dramatic' ? 0.35 : 0.65,
            similarity_boost: 0.78
          }
        })
      });

      if (!res.ok) {
        const errBody = await res.text().catch(() => '');
        throw new Error(`ElevenLabs TTS failed (${res.status}): ${errBody.slice(0, 160)}`);
      }
      audioBuffer = Buffer.from(await res.arrayBuffer());
      providerLabel = 'ElevenLabs v2';
    } else if (openaiKey) {
      const targetVoice = OPENAI_VOICE_MAP[voice.id] || 'onyx';
      const res = await fetch('https://api.openai.com/v1/audio/speech', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${openaiKey}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          model: 'tts-1',
          input: req.text,
          voice: targetVoice,
          speed
        })
      });

      if (!res.ok) {
        const errData = await res.json().catch(() => ({}));
        throw new Error(errData.error?.message || `OpenAI TTS failed (${res.status})`);
      }
      audioBuffer = Buffer.from(await res.arrayBuffer());
      providerLabel = 'OpenAI TTS-1';
    } else {
      throw new ProviderNotConfiguredError('voice', 'Voice provider not configured.');
    }

    const words = req.text.trim().split(/\s+/).filter(w => w.length > 0);
    const averageWpm = 145 * speed;
    const totalDurationSeconds = Math.max(1.5, Math.round((words.length / averageWpm) * 60 * 10) / 10);

    let currentTime = 0.2;
    const wordTimestamps = words.map(w => {
      const charWeight = Math.max(0.2, (w.length / 5) * (0.35 / speed));
      const start = Math.round(currentTime * 100) / 100;
      currentTime += charWeight;
      const end = Math.round(currentTime * 100) / 100;
      return { word: w, start, end };
    });

    const filename = `voice-${voice.id}-${Date.now()}.mp3`;
    const filePath = path.join(UPLOADS_DIR, filename);
    fs.writeFileSync(filePath, audioBuffer);

    const audioUrl = `/api/media/files/${encodeURIComponent(filename)}`;
    const asset: MediaAsset = {
      id: 'media-voice-' + Date.now(),
      name: `${voice.name} - Voiceover.mp3`,
      originalName: filename,
      filename,
      type: 'audio',
      mimeType: 'audio/mpeg',
      extension: 'MP3',
      size: audioBuffer.length,
      duration: totalDurationSeconds,
      url: audioUrl,
      createdAt: new Date().toISOString()
    };
    await Database.addMediaAsset(req.userId, asset);

    return {
      audioUrl,
      mediaAsset: asset,
      duration: totalDurationSeconds,
      voiceId: voice.id,
      voiceName: voice.name,
      provider: providerLabel,
      wordTimestamps
    };
  }
}
