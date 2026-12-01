export const ALLOWED_EXTENSIONS = ['.mp4', '.mov', '.webm', '.mp3', '.wav', '.png', '.jpg', '.jpeg'];
export const MAX_FILE_SIZE_BYTES = 200 * 1024 * 1024; // 200 MB

export interface ValidationResult {
  valid: boolean;
  error?: string;
  mediaType?: 'video' | 'audio' | 'image';
}

export function validateMediaFile(file: File): ValidationResult {
  const nameLower = file.name.toLowerCase();
  const dotIdx = nameLower.lastIndexOf('.');
  const ext = dotIdx >= 0 ? nameLower.slice(dotIdx) : '';

  if (!ALLOWED_EXTENSIONS.includes(ext)) {
    return {
      valid: false,
      error: `Unsupported file "${file.name}". Allowed: MP4, MOV, WEBM, MP3, WAV, PNG, JPG.`
    };
  }

  if (file.size <= 0) {
    return {
      valid: false,
      error: `File "${file.name}" is empty.`
    };
  }

  if (file.size > MAX_FILE_SIZE_BYTES) {
    return {
      valid: false,
      error: `"${file.name}" (${formatBytes(file.size)}) exceeds the 200 MB upload limit.`
    };
  }

  let mediaType: 'video' | 'audio' | 'image' = 'image';
  if (['.mp4', '.mov', '.webm'].includes(ext)) mediaType = 'video';
  else if (['.mp3', '.wav'].includes(ext)) mediaType = 'audio';

  return { valid: true, mediaType };
}

export interface ExtractedMetadata {
  duration?: number;
  width?: number;
  height?: number;
}

export function extractMediaMetadata(
  file: File,
  mediaType: 'video' | 'audio' | 'image'
): Promise<ExtractedMetadata> {
  return new Promise(resolve => {
    const objectUrl = URL.createObjectURL(file);
    const cleanup = () => URL.revokeObjectURL(objectUrl);
    const timeout = setTimeout(() => {
      cleanup();
      resolve({});
    }, 5000);

    if (mediaType === 'image') {
      const img = new Image();
      img.onload = () => {
        clearTimeout(timeout);
        const res = { width: img.naturalWidth, height: img.naturalHeight };
        cleanup();
        resolve(res);
      };
      img.onerror = () => {
        clearTimeout(timeout);
        cleanup();
        resolve({});
      };
      img.src = objectUrl;
      return;
    }

    if (mediaType === 'video') {
      const video = document.createElement('video');
      video.preload = 'metadata';
      video.onloadedmetadata = () => {
        clearTimeout(timeout);
        const res = {
          duration: Number.isFinite(video.duration) ? Math.round(video.duration * 100) / 100 : undefined,
          width: video.videoWidth || undefined,
          height: video.videoHeight || undefined
        };
        cleanup();
        resolve(res);
      };
      video.onerror = () => {
        clearTimeout(timeout);
        cleanup();
        resolve({});
      };
      video.src = objectUrl;
      return;
    }

    // Audio
    const audio = document.createElement('audio');
    audio.preload = 'metadata';
    audio.onloadedmetadata = () => {
      clearTimeout(timeout);
      const res = {
        duration: Number.isFinite(audio.duration) ? Math.round(audio.duration * 100) / 100 : undefined
      };
      cleanup();
      resolve(res);
    };
    audio.onerror = () => {
      clearTimeout(timeout);
      cleanup();
      resolve({});
    };
    audio.src = objectUrl;
  });
}

export function formatBytes(bytes: number): string {
  if (!bytes || bytes <= 0) return '0 B';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export function formatDuration(seconds?: number): string {
  if (!seconds || !Number.isFinite(seconds)) return '—';
  const mins = Math.floor(seconds / 60);
  const secs = Math.floor(seconds % 60);
  if (mins > 0) return `${mins}:${secs.toString().padStart(2, '0')}`;
  return `${seconds.toFixed(1)}s`;
}

export function isVideoStreamUrl(url: string): boolean {
  if (!url) return false;
  return /\.(mp4|mov|webm)(\?|$)/i.test(url) || url.startsWith('blob:');
}
