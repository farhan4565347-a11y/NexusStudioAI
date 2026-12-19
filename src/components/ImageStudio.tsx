import React, { useState, useEffect } from 'react';
import { Sparkles, Wand2, Download, Share2, Film, Loader2, RefreshCw } from 'lucide-react';
import type { ApiSettings, AspectRatioKey, GeneratedMedia } from '../types/studio';
import { ASPECT_MAP, enhancePromptWithAI, generateAiImage } from '../utils/aiProviders';
import { saveMediaToDevice, shareMedia } from '../utils/storage';

interface ImageStudioProps {
  settings: ApiSettings;
  onMediaCreated: (item: GeneratedMedia) => Promise<void>;
  onSendToVideo: (imageUrl: string, prompt: string) => void;
  onToast: (msg: string) => void;
}

const STYLES = [
  { id: 'cyberpunk', label: 'Cyberpunk', badge: 'Neon' },
  { id: 'anime', label: 'Anime', badge: '2D' },
  { id: 'photoreal', label: 'Photoreal', badge: '8K' },
  { id: 'roblox3d', label: 'Roblox 3D', badge: 'Blocky' },
  { id: 'pixar3d', label: '3D Cinema', badge: 'Render' },
  { id: 'darkfantasy', label: 'Fantasy', badge: 'Epic' },
  { id: 'none', label: 'Raw Prompt', badge: 'Pure' },
];

const MODELS: Array<{ id: 'flux' | 'turbo' | 'flux-realism' | 'flux-anime' | 'flux-3d'; label: string }> = [
  { id: 'flux', label: 'Flux Pro' },
  { id: 'flux-anime', label: 'Flux Anime' },
  { id: 'flux-3d', label: 'Flux 3D' },
  { id: 'flux-realism', label: 'Realism' },
  { id: 'turbo', label: 'Turbo Fast' },
];

export const ImageStudio: React.FC<ImageStudioProps> = ({ settings, onMediaCreated, onSendToVideo, onToast }) => {
  const [prompt, setPrompt] = useState('Futuristic cyber samurai standing in glowing neon Tokyo rain, cinematic reflections');
  const [negativePrompt, setNegativePrompt] = useState('');
  const [stylePreset, setStylePreset] = useState('cyberpunk');
  const [model, setModel] = useState<'flux' | 'turbo' | 'flux-realism' | 'flux-anime' | 'flux-3d'>('flux');
  const [aspect, setAspect] = useState<AspectRatioKey>('1:1');
  const [loading, setLoading] = useState(false);
  const [enhancing, setEnhancing] = useState(false);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [lastMedia, setLastMedia] = useState<GeneratedMedia | null>(null);
  const [providerUsed, setProviderUsed] = useState<string>('');

  useEffect(() => {
    return () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl);
    };
  }, [previewUrl]);

  const handleEnhance = async () => {
    setEnhancing(true);
    try {
      const better = await enhancePromptWithAI(prompt, settings.geminiKey);
      setPrompt(better);
      onToast('Prompt enhanced for maximum detail!');
    } finally {
      setEnhancing(false);
    }
  };

  const handleGenerate = async () => {
    if (!prompt.trim()) {
      onToast('Please enter a prompt first.');
      return;
    }
    setLoading(true);
    try {
      const res = await generateAiImage({
        prompt,
        negativePrompt,
        stylePreset,
        model,
        aspect,
        settings,
      });
      if (previewUrl) URL.revokeObjectURL(previewUrl);
      const url = URL.createObjectURL(res.blob);
      setPreviewUrl(url);
      setProviderUsed(res.provider);

      const media: GeneratedMedia = {
        id: crypto.randomUUID ? crypto.randomUUID() : String(Date.now()),
        kind: 'image',
        studio: 'image',
        title: prompt.slice(0, 42),
        prompt: res.finalPrompt,
        createdAt: Date.now(),
        mimeType: res.blob.type || 'image/png',
        blob: res.blob,
        width: res.width,
        height: res.height,
      };
      setLastMedia(media);
      await onMediaCreated(media);
      onToast('Image generated & saved to Vault!');
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'Generation failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-4">
      {/* Preview Viewport */}
      <div className="glass-panel rounded-3xl p-3 relative overflow-hidden">
        <div className="relative rounded-2xl bg-[#090b14] border border-white/[0.06] overflow-hidden min-h-[260px] flex items-center justify-center">
          {loading ? (
            <div className="flex flex-col items-center gap-3 py-16">
              <div className="relative">
                <div className="w-14 h-14 rounded-2xl bg-violet-500/20 border border-violet-400/40 flex items-center justify-center">
                  <Loader2 className="w-7 h-7 text-violet-300 animate-spin" />
                </div>
              </div>
              <div className="text-center">
                <p className="text-sm font-semibold text-white">Synthesizing Neural Artwork...</p>
                <p className="text-xs text-slate-400 mt-0.5">Rendering {ASPECT_MAP[aspect].width}×{ASPECT_MAP[aspect].height}</p>
              </div>
            </div>
          ) : previewUrl ? (
            <img
              src={previewUrl}
              alt="AI Generated Preview"
              className="w-full max-h-[380px] object-contain rounded-xl"
            />
          ) : (
            <div className="text-center px-6 py-14">
              <div className="w-14 h-14 mx-auto rounded-2xl bg-gradient-to-br from-violet-500/20 to-cyan-500/20 border border-white/10 flex items-center justify-center mb-3">
                <Sparkles className="w-7 h-7 text-violet-300" />
              </div>
              <h3 className="text-sm font-bold text-white">AI Image Studio</h3>
              <p className="text-xs text-slate-400 mt-1 max-w-xs mx-auto">
                Describe anything below — Flux, Anime, Photoreal, or Roblox 3D art renders right here.
              </p>
            </div>
          )}

          {providerUsed && !loading && (
            <span className="absolute top-3 left-3 px-2.5 py-1 rounded-full text-[10px] font-semibold bg-black/65 backdrop-blur-md text-cyan-300 border border-white/10">
              {providerUsed}
            </span>
          )}
        </div>

        {lastMedia && !loading && (
          <div className="grid grid-cols-3 gap-2 mt-3">
            <button
              onClick={async () => {
                const res = await saveMediaToDevice(lastMedia);
                onToast(res.method === 'capacitor' ? 'Saved to Documents/NexusStudioAI!' : 'Download started!');
              }}
              className="py-2.5 px-3 rounded-xl glass-chip hover:bg-white/10 text-xs font-semibold text-white flex items-center justify-center gap-1.5"
            >
              <Download className="w-3.5 h-3.5 text-cyan-400" />
              Save
            </button>
            <button
              onClick={() => shareMedia(lastMedia)}
              className="py-2.5 px-3 rounded-xl glass-chip hover:bg-white/10 text-xs font-semibold text-white flex items-center justify-center gap-1.5"
            >
              <Share2 className="w-3.5 h-3.5 text-violet-400" />
              Share
            </button>
            <button
              onClick={() => previewUrl && onSendToVideo(previewUrl, prompt)}
              className="py-2.5 px-3 rounded-xl bg-fuchsia-500/20 border border-fuchsia-400/35 hover:bg-fuchsia-500/30 text-xs font-semibold text-fuchsia-200 flex items-center justify-center gap-1.5"
            >
              <Film className="w-3.5 h-3.5" />
              Animate
            </button>
          </div>
        )}
      </div>

      {/* Prompt Composer */}
      <div className="glass-panel rounded-3xl p-4 space-y-4">
        <div>
          <div className="flex items-center justify-between mb-2">
            <label className="text-xs font-bold uppercase tracking-wider text-slate-300">Prompt</label>
            <button
              onClick={handleEnhance}
              disabled={enhancing}
              className="flex items-center gap-1 px-2.5 py-1 rounded-lg bg-violet-500/20 border border-violet-400/30 text-[11px] font-semibold text-violet-200 hover:bg-violet-500/30 disabled:opacity-50"
            >
              {enhancing ? <RefreshCw className="w-3 h-3 animate-spin" /> : <Wand2 className="w-3 h-3" />}
              Magic Enhance
            </button>
          </div>
          <textarea
            rows={3}
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            placeholder="Describe your scene, lighting, character, mood..."
            className="w-full px-3.5 py-3 rounded-2xl bg-black/40 border border-white/10 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-violet-400 resize-none"
          />
          <input
            type="text"
            value={negativePrompt}
            onChange={(e) => setNegativePrompt(e.target.value)}
            placeholder="Negative prompt (optional: blurry, low quality, extra limbs)"
            className="mt-2 w-full px-3.5 py-2 rounded-xl bg-black/30 border border-white/[0.07] text-xs text-slate-200 placeholder:text-slate-600 focus:outline-none focus:border-violet-400"
          />
        </div>

        {/* Style Presets */}
        <div>
          <label className="block text-xs font-bold uppercase tracking-wider text-slate-300 mb-2">Art Style</label>
          <div className="flex gap-2 overflow-x-auto no-scrollbar pb-1">
            {STYLES.map((st) => (
              <button
                key={st.id}
                onClick={() => setStylePreset(st.id)}
                className={`shrink-0 px-3 py-2 rounded-xl border text-left transition ${
                  stylePreset === st.id
                    ? 'bg-violet-500/25 border-violet-400 text-white'
                    : 'bg-white/[0.03] border-white/10 text-slate-400 hover:text-slate-200'
                }`}
              >
                <div className="text-xs font-semibold">{st.label}</div>
                <div className="text-[10px] text-cyan-300/80">{st.badge}</div>
              </button>
            ))}
          </div>
        </div>

        {/* Aspect Ratio & Model */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-300 mb-2">Aspect Ratio</label>
            <div className="grid grid-cols-4 gap-1.5">
              {(Object.keys(ASPECT_MAP) as AspectRatioKey[]).map((key) => (
                <button
                  key={key}
                  onClick={() => setAspect(key)}
                  className={`py-2 rounded-xl text-xs font-semibold border transition ${
                    aspect === key
                      ? 'bg-cyan-500/20 border-cyan-400 text-cyan-200'
                      : 'bg-white/[0.03] border-white/10 text-slate-400'
                  }`}
                >
                  {key}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-300 mb-2">AI Model</label>
            <select
              value={model}
              onChange={(e) => setModel(e.target.value as typeof model)}
              className="w-full px-3 py-2 rounded-xl bg-black/50 border border-white/10 text-xs font-semibold text-white focus:outline-none focus:border-violet-400"
            >
              {MODELS.map((m) => (
                <option key={m.id} value={m.id} className="bg-[#0b0d17]">
                  {m.label}
                </option>
              ))}
            </select>
          </div>
        </div>

        <button
          onClick={handleGenerate}
          disabled={loading}
          className="w-full py-3.5 rounded-2xl bg-gradient-to-r from-violet-600 via-fuchsia-600 to-cyan-500 hover:brightness-110 active:scale-[0.99] disabled:opacity-60 transition text-sm font-bold text-white flex items-center justify-center gap-2 shadow-lg shadow-violet-600/30"
        >
          {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
          {loading ? 'Generating Artwork...' : 'Generate AI Image'}
        </button>
      </div>
    </div>
  );
};
