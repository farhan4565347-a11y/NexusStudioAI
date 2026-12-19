import { Capacitor } from '@capacitor/core';
import { Filesystem, Directory } from '@capacitor/filesystem';
import { Share } from '@capacitor/share';
import type { ApiSettings, GeneratedMedia } from '../types/studio';

const DB_NAME = 'nexus_studio_ai_db';
const DB_VERSION = 1;
const STORE_NAME = 'creations';
const SETTINGS_KEY = 'nexus_studio_api_settings_v1';

export const DEFAULT_SETTINGS: ApiSettings = {
  falKey: '',
  replicateKey: '',
  geminiKey: '',
  huggingfaceKey: '',
  defaultFps: 30,
  videoResolution: '720p',
};

export function loadSettings(): ApiSettings {
  try {
    const raw = localStorage.getItem(SETTINGS_KEY);
    if (!raw) return DEFAULT_SETTINGS;
    return { ...DEFAULT_SETTINGS, ...JSON.parse(raw) };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

export function saveSettings(settings: ApiSettings): void {
  try {
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
  } catch (err) {
    console.warn('Failed to persist settings:', err);
  }
}

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        const store = db.createObjectStore(STORE_NAME, { keyPath: 'id' });
        store.createIndex('createdAt', 'createdAt', { unique: false });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

export async function saveCreation(item: GeneratedMedia): Promise<void> {
  const db = await openDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite');
    tx.objectStore(STORE_NAME).put(item);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

export async function listCreations(): Promise<GeneratedMedia[]> {
  const db = await openDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readonly');
    const req = tx.objectStore(STORE_NAME).getAll();
    req.onsuccess = () => {
      const items = (req.result as GeneratedMedia[]) || [];
      items.sort((a, b) => b.createdAt - a.createdAt);
      resolve(items);
    };
    req.onerror = () => reject(req.error);
  });
}

export async function deleteCreation(id: string): Promise<void> {
  const db = await openDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite');
    tx.objectStore(STORE_NAME).delete(id);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

export function pickSupportedVideoMime(): string {
  if (typeof MediaRecorder === 'undefined') return 'video/webm';
  const candidates = [
    'video/mp4;codecs=avc1.42E01E',
    'video/mp4',
    'video/webm;codecs=vp9',
    'video/webm;codecs=vp8',
    'video/webm',
  ];
  for (const mime of candidates) {
    if (MediaRecorder.isTypeSupported(mime)) {
      return mime;
    }
  }
  return 'video/webm';
}

export function getExtensionFromMime(mimeType: string): string {
  if (mimeType.includes('mp4')) return 'mp4';
  if (mimeType.includes('webm')) return 'webm';
  if (mimeType.includes('jpeg') || mimeType.includes('jpg')) return 'jpg';
  if (mimeType.includes('webp')) return 'webp';
  return 'png';
}

function blobToBase64(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => {
      const result = reader.result as string;
      const base64 = result.split(',')[1] || '';
      resolve(base64);
    };
    reader.onerror = reject;
    reader.readAsDataURL(blob);
  });
}

export async function saveMediaToDevice(item: GeneratedMedia): Promise<{ method: string; path?: string }> {
  const ext = getExtensionFromMime(item.mimeType);
  const safeName = `${item.studio}-${item.id.slice(0, 8)}.${ext}`;

  if (Capacitor.isNativePlatform()) {
    const base64 = await blobToBase64(item.blob);
    const saved = await Filesystem.writeFile({
      path: `NexusStudioAI/${safeName}`,
      data: base64,
      directory: Directory.Documents,
      recursive: true,
    });
    return { method: 'capacitor', path: saved.uri };
  }

  const url = URL.createObjectURL(item.blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = safeName;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  return { method: 'web', path: safeName };
}

export async function shareMedia(item: GeneratedMedia): Promise<void> {
  const ext = getExtensionFromMime(item.mimeType);
  const safeName = `${item.studio}-${item.id.slice(0, 8)}.${ext}`;

  if (Capacitor.isNativePlatform()) {
    const base64 = await blobToBase64(item.blob);
    const written = await Filesystem.writeFile({
      path: safeName,
      data: base64,
      directory: Directory.Cache,
    });
    await Share.share({
      title: item.title,
      text: item.prompt,
      url: written.uri,
      dialogTitle: 'Share AI Creation',
    });
    return;
  }

  if (navigator.share) {
    const file = new File([item.blob], safeName, { type: item.mimeType });
    if (navigator.canShare && navigator.canShare({ files: [file] })) {
      await navigator.share({
        title: item.title,
        text: item.prompt,
        files: [file],
      });
      return;
    }
  }

  await saveMediaToDevice(item);
}

export async function recordCanvasVideo(
  canvas: HTMLCanvasElement,
  durationSec: number,
  fps: number,
  renderFrame: (progress01: number, elapsedSec: number) => void,
  onProgress?: (pct: number) => void
): Promise<{ blob: Blob; mimeType: string; thumbnailDataUrl: string }> {
  if (typeof MediaRecorder === 'undefined' || typeof canvas.captureStream !== 'function') {
    throw new Error('Video recording (MediaRecorder / captureStream) is not supported in this WebView.');
  }

  const mimeType = pickSupportedVideoMime();
  const stream = canvas.captureStream(fps);
  const chunks: BlobPart[] = [];

  const recorder = new MediaRecorder(stream, {
    mimeType,
    videoBitsPerSecond: 4_500_000,
  });

  recorder.ondataavailable = (e) => {
    if (e.data && e.data.size > 0) {
      chunks.push(e.data);
    }
  };

  let thumbnailDataUrl = '';
  const durationMs = Math.max(1000, durationSec * 1000);

  return new Promise((resolve, reject) => {
    recorder.onerror = (ev) => {
      reject(new Error('MediaRecorder error: ' + String(ev)));
    };

    recorder.onstop = () => {
      stream.getTracks().forEach((t) => t.stop());
      const blob = new Blob(chunks, { type: mimeType.split(';')[0] || 'video/webm' });
      resolve({
        blob,
        mimeType: blob.type,
        thumbnailDataUrl,
      });
    };

    // Draw first frame before starting so the stream has valid pixels immediately
    renderFrame(0, 0);
    recorder.start(200);

    const startTime = performance.now();
    let capturedThumb = false;

    const tick = (now: number) => {
      const elapsedMs = now - startTime;
      const progress = Math.min(1, elapsedMs / durationMs);
      renderFrame(progress, elapsedMs / 1000);

      if (!capturedThumb && progress >= 0.25) {
        try {
          thumbnailDataUrl = canvas.toDataURL('image/jpeg', 0.75);
        } catch {
          thumbnailDataUrl = '';
        }
        capturedThumb = true;
      }

      if (onProgress) {
        onProgress(Math.round(progress * 100));
      }

      if (progress < 1) {
        requestAnimationFrame(tick);
      } else {
        setTimeout(() => {
          if (recorder.state !== 'inactive') {
            recorder.stop();
          }
        }, 120);
      }
    };

    requestAnimationFrame(tick);
  });
}
