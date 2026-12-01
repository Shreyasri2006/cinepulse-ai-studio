import { VOICE_PROFILES } from '../constants.js';
import { VoiceProfile } from '../types.js';

export interface TTSRequest {
  text: string;
  voiceId: string;
  speed?: number; // 0.5 to 2.0
  pitch?: number; // -10 to +10
  emotion?: 'neutral' | 'dramatic' | 'enthusiastic' | 'mysterious' | 'calm' | 'authoritative';
  volume?: number;
  consentVerified?: boolean; // For custom voice cloning
}

export interface TTSResult {
  audioUrl: string;
  duration: number; // in seconds
  voiceId: string;
  voiceName: string;
  wordTimestamps: { word: string; start: number; end: number }[];
}

export class AIVoiceAdapter {
  public static getVoices(): VoiceProfile[] {
    return VOICE_PROFILES;
  }

  public static async synthesizeSpeech(req: TTSRequest): Promise<TTSResult> {
    const voice = VOICE_PROFILES.find(v => v.id === req.voiceId) || VOICE_PROFILES[0];
    const speed = req.speed || 1.0;
    
    // Calculate accurate duration based on word count and speed
    const words = req.text.trim().split(/\s+/).filter(w => w.length > 0);
    const averageWpm = 145 * speed; // standard speaking rate
    const totalDurationSeconds = Math.max(1.5, Math.round((words.length / averageWpm) * 60 * 10) / 10);

    // Compute word-level timestamps for synchronized subtitles
    let currentTime = 0.2;
    const wordTimestamps = words.map((w, idx) => {
      const charWeight = Math.max(0.2, (w.length / 5) * (0.35 / speed));
      const start = Math.round(currentTime * 100) / 100;
      currentTime += charWeight;
      const end = Math.round(currentTime * 100) / 100;
      return { word: w, start, end };
    });

    return {
      audioUrl: '', // Client plays through Web Speech API or integrated WebAudio oscillator synthesizer
      duration: totalDurationSeconds,
      voiceId: voice.id,
      voiceName: voice.name,
      wordTimestamps
    };
  }
}
