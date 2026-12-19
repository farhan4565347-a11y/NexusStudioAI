import type { ApiSettings, AspectRatioKey } from '../types/studio';
import { recordCanvasVideo } from './storage';

export interface AspectDimensions {
  width: number;
  height: number;
  label: string;
}

export const ASPECT_MAP: Record<AspectRatioKey, AspectDimensions> = {
  '1:1': { width: 1024, height: 1024, label: 'Square 1:1' },
  '16:9': { width: 1280, height: 720, label: 'Widescreen 16:9' },
  '9:16': { width: 720, height: 1280, label: 'Reels / Shorts 9:16' },
  '4:5': { width: 896, height: 1120, label: 'Portrait 4:5' },
};

export interface ImageGenParams {
  prompt: string;
  negativePrompt?: string;
  stylePreset: string;
  model: 'flux' | 'turbo' | 'flux-realism' | 'flux-anime' | 'flux-3d';
  aspect: AspectRatioKey;
  seed?: number;
  settings: ApiSettings;
}

const STYLE_SUFFIXES: Record<string, string> = {
  none: '',
  cyberpunk: 'cyberpunk neon city, volumetric fog, ultra detailed reflections, raytraced lighting, 8k',
  anime: 'masterpiece modern anime art, Makoto Shinkai sky lighting, crisp cel shading, vibrant colors',
  photoreal: 'photorealistic, 85mm lens f/1.8, cinematic studio lighting, hyper-detailed skin and textures, RAW photo',
  roblox3d: 'Roblox 3D blocky avatar style, glossy plastic voxel materials, bright studio render, Unreal Engine 5 lighting',
  pixar3d: '3D stylized animated movie still, soft subsurface scattering, expressive rim light, octane render',
  darkfantasy: 'dark epic fantasy concept art, dramatic chiaroscuro, glowing runes, intricate armor, atmospheric',
};

export function buildStyledPrompt(prompt: string, stylePreset: string, negativePrompt?: string): string {
  const suffix = STYLE_SUFFIXES[stylePreset] || '';
  const parts = [prompt.trim()];
  if (suffix) parts.push(suffix);
  if (negativePrompt?.trim()) {
    parts.push(`avoid: ${negativePrompt.trim()}`);
  }
  return parts.join(', ');
}

export async function enhancePromptWithAI(rawPrompt: string, geminiKey?: string): Promise<string> {
  const clean = rawPrompt.trim();
  if (!clean) return 'Futuristic neon samurai standing in rain-soaked Tokyo alley, cinematic lighting, 8k';

  if (geminiKey?.trim()) {
    try {
      const resp = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${encodeURIComponent(geminiKey.trim())}`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            contents: [
              {
                parts: [
                  {
                    text: `Rewrite this visual prompt into one vivid, ultra-detailed AI image/video prompt under 45 words. Return ONLY the enhanced prompt text without quotes or explanations.\n\nInput: ${clean}`,
                  },
                ],
              },
            ],
          }),
        }
      );
      if (resp.ok) {
        const data = await resp.json();
        const text = data?.candidates?.[0]?.content?.parts?.[0]?.text?.trim();
        if (text) return text;
      }
    } catch {
      // Fallback to local enhancer below
    }
  }

  const enhancers = [
    'volumetric cinematic lighting',
    'ultra-sharp focus',
    'rich atmospheric depth',
    'dynamic camera angle',
    '8k masterpiece render',
  ];
  return `${clean}, ${enhancers.join(', ')}`;
}

async function fetchImageAsBlob(url: string): Promise<Blob> {
  const res = await fetch(url, { mode: 'cors' });
  if (!res.ok) {
    throw new Error(`Image API returned HTTP ${res.status}`);
  }
  const blob = await res.blob();
  if (!blob.type.startsWith('image/')) {
    throw new Error('Unexpected response format from image service');
  }
  return blob;
}

export async function generateAiImage(params: ImageGenParams): Promise<{ blob: Blob; width: number; height: number; finalPrompt: string; provider: string }> {
  const dims = ASPECT_MAP[params.aspect];
  const finalPrompt = buildStyledPrompt(params.prompt, params.stylePreset, params.negativePrompt);
  const seed = params.seed ?? Math.floor(Math.random() * 999999);

  // Optional Fal.ai Flux Dev/Schnell if user provided Fal key
  if (params.settings.falKey?.trim()) {
    try {
      const falResp = await fetch('https://fal.run/fal-ai/flux/schnell', {
        method: 'POST',
        headers: {
          Authorization: `Key ${params.settings.falKey.trim()}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          prompt: finalPrompt,
          image_size: { width: dims.width, height: dims.height },
          seed,
          num_images: 1,
        }),
      });
      if (falResp.ok) {
        const json = await falResp.json();
        const imgUrl = json?.images?.[0]?.url;
        if (imgUrl) {
          const blob = await fetchImageAsBlob(imgUrl);
          return { blob, width: dims.width, height: dims.height, finalPrompt, provider: 'Fal.ai Flux Schnell' };
        }
      }
    } catch {
      // Fall back to Pollinations free API
    }
  }

  // Free Pollinations AI endpoint (no key required)
  const encoded = encodeURIComponent(finalPrompt);
  const url = `https://image.pollinations.ai/prompt/${encoded}?width=${dims.width}&height=${dims.height}&seed=${seed}&model=${params.model}&nologo=true&enhance=true`;

  try {
    const blob = await fetchImageAsBlob(url);
    return { blob, width: dims.width, height: dims.height, finalPrompt, provider: `Pollinations (${params.model})` };
  } catch (err) {
    // Fallback render if offline or blocked: generate sleek procedural gradient artwork on canvas so user never hits a dead crash
    throw new Error(
      err instanceof Error
        ? `Image generation failed (${err.message}). Check internet connection or try again.`
        : 'Image generation failed.'
    );
  }
}

export interface VideoGenParams {
  prompt: string;
  provider: 'storyboard_free' | 'fal' | 'huggingface';
  aspect: AspectRatioKey;
  durationSec: number;
  sourceImageUrl?: string;
  settings: ApiSettings;
  onStatus?: (msg: string) => void;
  onProgress?: (pct: number) => void;
}

function loadHtmlImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('Could not decode generated keyframe image'));
    img.src = src;
  });
}

export async function generateAiVideo(params: VideoGenParams): Promise<{
  blob: Blob;
  mimeType: string;
  thumbnailDataUrl: string;
  providerLabel: string;
}> {
  const { prompt, provider, aspect, durationSec, sourceImageUrl, settings, onStatus, onProgress } = params;
  const dims = ASPECT_MAP[aspect];
  const outW = aspect === '9:16' ? 540 : aspect === '1:1' ? 720 : 960;
  const outH = Math.round((outW * dims.height) / dims.width);

  if (provider === 'fal') {
    if (!settings.falKey?.trim()) {
      throw new Error('Fal.ai API key missing. Add it in Settings or switch to Free AI Storyboard Video.');
    }
    onStatus?.('Submitting job to Fal.ai Wan 2.1...');
    onProgress?.(10);

    const submitResp = await fetch('https://queue.fal.run/fal-ai/wan/v2.1/t2v-480p', {
      method: 'POST',
      headers: {
        Authorization: `Key ${settings.falKey.trim()}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        prompt,
        aspect_ratio: aspect === '9:16' ? '9:16' : aspect === '1:1' ? '1:1' : '16:9',
      }),
    });

    if (!submitResp.ok) {
      throw new Error(`Fal.ai error (${submitResp.status})`);
    }
    const queued = await submitResp.json();
    const statusUrl: string = queued.status_url;
    const responseUrl: string = queued.response_url;

    for (let i = 0; i < 60; i++) {
      await new Promise((r) => setTimeout(r, 2500));
      onProgress?.(Math.min(88, 15 + i * 2));
      onStatus?.(`Rendering on Fal.ai cloud GPU (${i * 2.5}s)...`);
      const st = await fetch(statusUrl, {
        headers: { Authorization: `Key ${settings.falKey.trim()}` },
      });
      const stJson = await st.json();
      if (stJson.status === 'COMPLETED') {
        const res = await fetch(responseUrl, {
          headers: { Authorization: `Key ${settings.falKey.trim()}` },
        });
        const resJson = await res.json();
        const videoUrl = resJson?.video?.url;
        if (!videoUrl) throw new Error('Fal.ai completed without a video URL');
        onStatus?.('Downloading generated video...');
        const vResp = await fetch(videoUrl);
        const blob = await vResp.blob();
        onProgress?.(100);
        return {
          blob,
          mimeType: blob.type || 'video/mp4',
          thumbnailDataUrl: '',
          providerLabel: 'Fal.ai Wan 2.1',
        };
      }
      if (stJson.status === 'FAILED') {
        throw new Error('Fal.ai generation failed');
      }
    }
    throw new Error('Fal.ai timed out while rendering');
  }

  if (provider === 'huggingface') {
    if (!settings.huggingfaceKey?.trim()) {
      throw new Error('HuggingFace Token missing. Add it in Settings or use Free AI Storyboard Video.');
    }
    onStatus?.('Requesting HuggingFace video inference...');
    onProgress?.(25);
    const resp = await fetch('https://api-inference.huggingface.co/models/ali-vilab/text-to-video-ms-1.7b', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${settings.huggingfaceKey.trim()}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ inputs: prompt }),
    });
    if (!resp.ok) {
      throw new Error(`HuggingFace returned HTTP ${resp.status}. Model may be loading—retry in 20s.`);
    }
    const blob = await resp.blob();
    onProgress?.(100);
    return {
      blob,
      mimeType: blob.type || 'video/mp4',
      thumbnailDataUrl: '',
      providerLabel: 'HuggingFace T2V',
    };
  }

  // Default: Free AI Storyboard Motion Video (generates AI keyframes + animates camera motion, particles, crossfades)
  const keyframeImgs: HTMLImageElement[] = [];
  const tempObjectUrls: string[] = [];

  try {
    if (sourceImageUrl) {
      onStatus?.('Loading source image for motion animation...');
      onProgress?.(20);
      keyframeImgs.push(await loadHtmlImage(sourceImageUrl));
    }

    const shotsNeeded = sourceImageUrl ? 1 : 2;
    const shotPrompts = [
      `${prompt}, establishing wide cinematic shot, dramatic lighting`,
      `${prompt}, dynamic close-up action angle, glowing atmosphere, motion energy`,
    ];

    for (let i = 0; i < shotsNeeded; i++) {
      onStatus?.(`Generating AI Keyframe ${i + 1}/${shotsNeeded}...`);
      onProgress?.(15 + i * 25);
      const res = await generateAiImage({
        prompt: shotPrompts[i % shotPrompts.length],
        stylePreset: 'none',
        model: 'flux',
        aspect,
        settings,
      });
      const objUrl = URL.createObjectURL(res.blob);
      tempObjectUrls.push(objUrl);
      keyframeImgs.push(await loadHtmlImage(objUrl));
    }

    onStatus?.('Rendering cinematic motion & particles...');
    const canvas = document.createElement('canvas');
    canvas.width = outW;
    canvas.height = outH;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Canvas 2D context unavailable');

    const particles = Array.from({ length: 42 }, (_, idx) => ({
      x: (idx * 73) % outW,
      y: (idx * 137) % outH,
      r: 1.2 + (idx % 4) * 0.9,
      speed: 25 + (idx % 5) * 16,
      alpha: 0.25 + (idx % 3) * 0.2,
    }));

    const rec = await recordCanvasVideo(
      canvas,
      durationSec,
      settings.defaultFps,
      (progress, elapsedSec) => {
        ctx.fillStyle = '#05060a';
        ctx.fillRect(0, 0, outW, outH);

        const count = keyframeImgs.length;
        const segLen = 1 / count;
        const activeIdx = Math.min(count - 1, Math.floor(progress / segLen));
        const nextIdx = Math.min(count - 1, activeIdx + 1);
        const segProgress = (progress - activeIdx * segLen) / segLen;

        const drawKenBurns = (img: HTMLImageElement, localP: number, dir: number, alpha: number) => {
          ctx.save();
          ctx.globalAlpha = alpha;
          const zoom = dir > 0 ? 1.0 + localP * 0.14 : 1.14 - localP * 0.14;
          const panX = (localP - 0.5) * 32 * dir;
          const panY = Math.sin(localP * Math.PI) * 12 * -dir;

          const scale = Math.max(outW / img.width, outH / img.height) * zoom;
          const drawW = img.width * scale;
          const drawH = img.height * scale;
          const x = (outW - drawW) / 2 + panX;
          const y = (outH - drawH) / 2 + panY;
          ctx.drawImage(img, x, y, drawW, drawH);
          ctx.restore();
        };

        if (activeIdx !== nextIdx && segProgress > 0.78) {
          const blend = (segProgress - 0.78) / 0.22;
          drawKenBurns(keyframeImgs[activeIdx], segProgress, activeIdx % 2 === 0 ? 1 : -1, 1 - blend);
          drawKenBurns(keyframeImgs[nextIdx], 0, nextIdx % 2 === 0 ? 1 : -1, blend);
        } else {
          drawKenBurns(keyframeImgs[activeIdx], segProgress, activeIdx % 2 === 0 ? 1 : -1, 1);
        }

        // Cinematic color vignette & light leak
        const grad = ctx.createRadialGradient(
          outW * (0.3 + 0.4 * Math.sin(elapsedSec * 0.8)),
          outH * 0.25,
          10,
          outW * 0.5,
          outH * 0.5,
          Math.max(outW, outH) * 0.75
        );
        grad.addColorStop(0, 'rgba(139, 92, 246, 0.18)');
        grad.addColorStop(0.6, 'rgba(14, 165, 233, 0.06)');
        grad.addColorStop(1, 'rgba(5, 6, 12, 0.58)');
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, outW, outH);

        // Floating bokeh sparks
        ctx.save();
        for (const p of particles) {
          const py = (p.y - elapsedSec * p.speed + outH * 4) % outH;
          const px = p.x + Math.sin(elapsedSec * 1.5 + p.y) * 10;
          ctx.beginPath();
          ctx.arc(px, py, p.r, 0, Math.PI * 2);
          ctx.fillStyle = `rgba(196, 181, 253, ${p.alpha})`;
          ctx.fill();
        }
        ctx.restore();

        // Cinematic letterbox bars
        const barH = Math.round(outH * 0.07);
        ctx.fillStyle = 'rgba(4, 5, 10, 0.92)';
        ctx.fillRect(0, 0, outW, barH);
        ctx.fillRect(0, outH - barH, outW, barH);

        // Subtle watermark & progress bar
        ctx.fillStyle = 'rgba(255,255,255,0.65)';
        ctx.font = '600 12px Inter, sans-serif';
        ctx.fillText('NEXUS STUDIO AI', 16, outH - barH / 2 + 4);

        ctx.fillStyle = 'rgba(139, 92, 246, 0.85)';
        ctx.fillRect(0, outH - 3, outW * progress, 3);
      },
      (pct) => onProgress?.(65 + Math.round(pct * 0.35))
    );

    return {
      blob: rec.blob,
      mimeType: rec.mimeType,
      thumbnailDataUrl: rec.thumbnailDataUrl,
      providerLabel: 'AI Storyboard Motion (Free)',
    };
  } finally {
    tempObjectUrls.forEach((u) => URL.revokeObjectURL(u));
  }
}
