import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const DATA_DIR = path.join(__dirname, '../data');
const PROVIDERS_FILE = path.join(DATA_DIR, 'providers.json');

export type ProviderId = 'openai' | 'runway' | 'luma' | 'replicate' | 'elevenlabs';

export interface ProviderStatusInfo {
  id: ProviderId;
  name: string;
  capabilities: string[];
  configured: boolean;
  source: 'env' | 'settings' | 'none';
  maskedKey?: string;
  docsUrl: string;
}

const PROVIDER_META: Record<
  ProviderId,
  { name: string; envVar: string; capabilities: string[]; docsUrl: string }
> = {
  openai: {
    name: 'OpenAI (GPT, Whisper STT, TTS, Sora)',
    envVar: 'OPENAI_API_KEY',
    capabilities: ['script', 'assistant', 'tts', 'stt', 'video'],
    docsUrl: 'https://platform.openai.com/api-keys'
  },
  runway: {
    name: 'Runway ML (Gen-3 / Gen-4 Video)',
    envVar: 'RUNWAY_API_KEY',
    capabilities: ['video', 'image-to-video'],
    docsUrl: 'https://dev.runwayml.com/'
  },
  luma: {
    name: 'Luma Labs (Dream Machine)',
    envVar: 'LUMA_API_KEY',
    capabilities: ['video', 'image-to-video'],
    docsUrl: 'https://lumalabs.ai/dream-machine/api'
  },
  replicate: {
    name: 'Replicate (Minimax / Kling / Flux Video)',
    envVar: 'REPLICATE_API_TOKEN',
    capabilities: ['video', 'image-to-video'],
    docsUrl: 'https://replicate.com/account/api-tokens'
  },
  elevenlabs: {
    name: 'ElevenLabs (AI Voice Synthesis)',
    envVar: 'ELEVENLABS_API_KEY',
    capabilities: ['tts'],
    docsUrl: 'https://elevenlabs.io/app/settings/api-keys'
  }
};

function maskSecret(secret: string): string {
  const trimmed = secret.trim();
  if (trimmed.length <= 8) return '••••••••';
  return `${trimmed.slice(0, 4)}••••${trimmed.slice(-4)}`;
}

export class ProviderConfig {
  private static storedKeys: Partial<Record<ProviderId, string>> = {};
  private static loaded = false;

  private static load() {
    if (this.loaded) return;
    try {
      if (!fs.existsSync(DATA_DIR)) {
        fs.mkdirSync(DATA_DIR, { recursive: true });
      }
      if (fs.existsSync(PROVIDERS_FILE)) {
        const raw = fs.readFileSync(PROVIDERS_FILE, 'utf-8');
        this.storedKeys = JSON.parse(raw) || {};
      }
    } catch (e) {
      console.error('Failed to load provider config:', e);
      this.storedKeys = {};
    }
    this.loaded = true;
  }

  private static save() {
    try {
      if (!fs.existsSync(DATA_DIR)) {
        fs.mkdirSync(DATA_DIR, { recursive: true });
      }
      fs.writeFileSync(PROVIDERS_FILE, JSON.stringify(this.storedKeys, null, 2), 'utf-8');
    } catch (e) {
      console.error('Failed to save provider config:', e);
    }
  }

  public static getKey(id: ProviderId): string | null {
    this.load();
    const stored = this.storedKeys[id]?.trim();
    if (stored) return stored;
    const envName = PROVIDER_META[id].envVar;
    const envVal = process.env[envName]?.trim();
    return envVal || null;
  }

  public static getStatusList(): ProviderStatusInfo[] {
    this.load();
    return (Object.keys(PROVIDER_META) as ProviderId[]).map(id => {
      const meta = PROVIDER_META[id];
      const stored = this.storedKeys[id]?.trim();
      const envVal = process.env[meta.envVar]?.trim();

      let source: 'env' | 'settings' | 'none' = 'none';
      let maskedKey: string | undefined;

      if (stored) {
        source = 'settings';
        maskedKey = maskSecret(stored);
      } else if (envVal) {
        source = 'env';
        maskedKey = maskSecret(envVal);
      }

      return {
        id,
        name: meta.name,
        capabilities: meta.capabilities,
        configured: source !== 'none',
        source,
        maskedKey,
        docsUrl: meta.docsUrl
      };
    });
  }

  public static setKeys(updates: Partial<Record<ProviderId, string>>): ProviderStatusInfo[] {
    this.load();
    for (const id of Object.keys(PROVIDER_META) as ProviderId[]) {
      if (updates[id] !== undefined) {
        const val = String(updates[id]).trim();
        if (val) {
          this.storedKeys[id] = val;
        }
      }
    }
    this.save();
    return this.getStatusList();
  }

  public static clearKey(id: ProviderId): ProviderStatusInfo[] {
    this.load();
    delete this.storedKeys[id];
    this.save();
    return this.getStatusList();
  }

  public static async testConnection(
    id: ProviderId
  ): Promise<{ ok: boolean; status: number; message: string }> {
    const key = this.getKey(id);
    if (!key) {
      return {
        ok: false,
        status: 428,
        message: `${PROVIDER_META[id].name} API key is not configured.`
      };
    }

    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 10000);

    try {
      let res: Response;
      if (id === 'openai') {
        res = await fetch('https://api.openai.com/v1/models', {
          headers: { Authorization: `Bearer ${key}` },
          signal: controller.signal
        });
      } else if (id === 'luma') {
        res = await fetch('https://api.lumalabs.ai/dream-machine/v1/generations?limit=1', {
          headers: { Authorization: `Bearer ${key}` },
          signal: controller.signal
        });
      } else if (id === 'replicate') {
        res = await fetch('https://api.replicate.com/v1/account', {
          headers: { Authorization: `Bearer ${key}` },
          signal: controller.signal
        });
      } else if (id === 'elevenlabs') {
        res = await fetch('https://api.elevenlabs.io/v1/user', {
          headers: { 'xi-api-key': key },
          signal: controller.signal
        });
      } else {
        // Runway ML
        res = await fetch('https://api.dev.runwayml.com/v1/organization', {
          headers: {
            Authorization: `Bearer ${key}`,
            'X-Runway-Version': '2024-11-06'
          },
          signal: controller.signal
        });
      }

      clearTimeout(timeout);
      if (res.ok) {
        return {
          ok: true,
          status: res.status,
          message: `Connected to ${PROVIDER_META[id].name} successfully.`
        };
      }

      const body = await res.text().catch(() => '');
      return {
        ok: false,
        status: res.status,
        message: `Authentication/API check failed (${res.status}): ${body.slice(0, 160) || res.statusText}`
      };
    } catch (err: any) {
      clearTimeout(timeout);
      return {
        ok: false,
        status: 502,
        message: err?.name === 'AbortError' ? 'Connection timed out.' : err?.message || 'Network error'
      };
    }
  }
}
