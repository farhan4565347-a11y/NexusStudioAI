import React, { useEffect, useState } from 'react';
import { Film, Sparkles, Download, Share2, Loader2, Upload, X, KeyRound } from 'lucide-react';
import type { ApiSettings, AspectRatioKey, GeneratedMedia } from '../types/studio';
import { ASPECT_MAP, enhancePromptWithAI, generateAiVideo } from '../utils/aiProviders';
import { saveMediaToDevice, shareMedia } from '../utils/storage';

interface VideoStudioProps {
  settings: ApiSettings;
  prefillImageUrl?: string | null;
  prefillPrompt?: string | null;
  onClearPrefill: () => void;
  onOpenSettings: () => void;
  onMediaCreated: (item: GeneratedMedia) => Promise<void>;
  onToast: (msg: string) => void;
}

export const VideoStudio: React.FC<VideoStudioProps> = ({
  settings,
  prefillImageUrl,
  prefillPrompt,
  onClearPrefill,
  onOpenSettings,
  onMediaCreated,
  onToast,
}) => {
  const [prompt, setPrompt] = useState(
    'Cinematic drone flythrough over a glowing futuristic metropolis at night, neon reflections, 4k'
  );
  const [provider, setProvider] = useState<'storyboard_free' | 'fal' | 'huggingface'>('storyboard_free');
  const [aspect, setAspect] = useState<AspectRatioKey>('16:9');
  const [durationSec, setDurationSec] = useState(6);
  const [sourceImgUrl, setSourceImgUrl] = useState<string | null>(null);

  const [generating, setGenerating] = useState(false);
  const [statusMsg, setStatusMsg] = useState('');
  const [progressPct, setProgressPct] = useState(0);
  const [videoUrl, setVideoUrl] = useState<string | null>(null);
  const [lastVideo, setLastVideo] = useState<GeneratedMedia | null>(null);

  useEffect(() => {
    if (prefillImageUrl) {
      setSourceImgUrl(prefillImageUrl);
    }
    if (prefillPrompt) {
      setPrompt(prefillPrompt);
    }
  }, [prefillImageUrl, prefillPrompt]);

  useEffect(() => {
    return () => {
      if (videoUrl) URL.revokeObjectURL(videoUrl);
    };
  }, [videoUrl]);

  const handleUploadImage = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const url = URL.createObjectURL(file);
    setSourceImgUrl(url);
    onClearPrefill();
  };

  const handleGenerate = async () => {
    if (!prompt.trim()) {
      onToast('Enter a video prompt first.');
      return;
    }
    setGenerating(true);
    setProgressPct(5);
    setStatusMsg('Initializing AI Video pipeline...');
    try {
      const res = await generateAiVideo({
        prompt,
        provider,
        aspect,
        durationSec,
        sourceImageUrl: sourceImgUrl || undefined,
        settings,
        onStatus: setStatusMsg,
        onProgress: setProgressPct,
      });

      if (videoUrl) URL.revokeObjectURL(videoUrl);
      const url = URL.createObjectURL(res.blob);
      setVideoUrl(url);

      const media: GeneratedMedia = {
        id: crypto.randomUUID ? crypto.randomUUID() : String(Date.now()),
        kind: 'video',
        studio: 'video',
        title: `AI Video • ${prompt.slice(0, 28)}`,
        prompt,
        createdAt: Date.now(),
        mimeType: res.mimeType,
        blob: res.blob,
        thumbnailDataUrl: res.thumbnailDataUrl,
        durationSec,
      };
      setLastVideo(media);
      await onMediaCreated(media);
      onToast(`Video generated (${res.providerLabel}) & saved to Vault!`);
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'Video generation failed');
    } finally {
      setGenerating(false);
    }
  };

  return (
    <div className="space-y-4">
      {/* Player Viewport */}
      <div className="glass-panel rounded-3xl p-3">
        <div className="relative rounded-2xl overflow-hidden bg-[#090b14] border border-white/10 min-h-[240px] flex items-center justify-center">
          {generating ? (
            <div className="py-14 px-6 text-center space-y-3">
              <Loader2 className="w-9 h-9 text-cyan-400 animate-spin mx-auto" />
              <p className="text-sm font-bold text-white">{statusMsg || 'Generating AI Video...'}</p>
              <div className="w-52 h-2 rounded-full bg-white/10 overflow-hidden mx-auto">
                <div
                  className="h-full bg-gradient-to-r from-violet-500 via-fuchsia-500 to-cyan-400 transition-all"
                  style={{ width: `${progressPct}%` }}
                />
              </div>
              <p className="text-[11px] text-slate-400">{progressPct}% complete</p>
            </div>
          ) : videoUrl ? (
            <video
              src={videoUrl}
              controls
              autoPlay
              loop
              playsInline
              className="w-full max-h-[340px] rounded-xl bg-black"
            />
          ) : (
            <div className="py-14 px-6 text-center">
              <div className="w-14 h-14 mx-auto rounded-2xl bg-gradient-to-br from-cyan-500/20 to-violet-500/20 border border-white/10 flex items-center justify-center mb-3">
                <Film className="w-7 h-7 text-cyan-300" />
              </div>
              <h3 className="text-sm font-bold text-white">AI Video Studio</h3>
              <p className="text-xs text-slate-400 mt-1 max-w-xs mx-auto">
                Use <strong>Free AI Storyboard Motion</strong> out-of-the-box or connect Fal.ai / HuggingFace in Settings for cloud GPU video.
              </p>
            </div>
          )}
        </div>

        {lastVideo && !generating && (
          <div className="grid grid-cols-2 gap-2 mt-3">
            <button
              onClick={async () => {
                const res = await saveMediaToDevice(lastVideo);
                onToast(res.method === 'capacitor' ? 'Saved to Documents/NexusStudioAI!' : 'Download started!');
              }}
              className="py-2.5 rounded-xl glass-chip hover:bg-white/10 text-xs font-semibold text-white flex items-center justify-center gap-1.5"
            >
              <Download className="w-3.5 h-3.5 text-cyan-400" />
              Save Video
            </button>
            <button
              onClick={() => shareMedia(lastVideo)}
              className="py-2.5 rounded-xl glass-chip hover:bg-white/10 text-xs font-semibold text-white flex items-center justify-center gap-1.5"
            >
              <Share2 className="w-3.5 h-3.5 text-violet-400" />
              Share Video
            </button>
          </div>
        )}
      </div>

      {/* Controls */}
      <div className="glass-panel rounded-3xl p-4 space-y-4">
        {/* Source image optional */}
        {sourceImgUrl ? (
          <div className="flex items-center justify-between gap-3 p-2.5 rounded-2xl bg-violet-500/10 border border-violet-400/25">
            <div className="flex items-center gap-2.5 min-w-0">
              <img src={sourceImgUrl} alt="Reference" className="w-11 h-11 rounded-xl object-cover border border-white/10" />
              <div className="min-w-0">
                <p className="text-xs font-bold text-white truncate">Image-to-Video Reference Attached</p>
                <p className="text-[10px] text-violet-200">Will animate with AI camera & particles</p>
              </div>
            </div>
            <button
              onClick={() => {
                setSourceImgUrl(null);
                onClearPrefill();
              }}
              className="w-7 h-7 rounded-full bg-black/40 flex items-center justify-center text-slate-300"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        ) : (
          <label className="flex items-center justify-center gap-2 py-2.5 px-3 rounded-2xl border border-dashed border-white/15 bg-white/[0.02] hover:bg-white/[0.05] cursor-pointer text-xs text-slate-300">
            <Upload className="w-3.5 h-3.5 text-cyan-400" />
            Optional: Attach an Image for Image-to-Video
            <input type="file" accept="image/*" onChange={handleUploadImage} className="hidden" />
          </label>
        )}

        <div>
          <div className="flex items-center justify-between mb-1.5">
            <label className="text-xs font-bold uppercase tracking-wider text-slate-300">Video Prompt</label>
            <button
              onClick={async () => {
                const better = await enhancePromptWithAI(prompt, settings.geminiKey);
                setPrompt(better);
                onToast('Video prompt enhanced!');
              }}
              className="text-[11px] font-semibold text-cyan-300 hover:underline flex items-center gap-1"
            >
              <Sparkles className="w-3 h-3" />
              Enhance
            </button>
          </div>
          <textarea
            rows={3}
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            placeholder="Describe motion, camera movement, lighting, scene..."
            className="w-full px-3.5 py-3 rounded-2xl bg-black/40 border border-white/10 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-cyan-400 resize-none"
          />
        </div>

        <div>
          <div className="flex items-center justify-between mb-1.5">
            <label className="text-xs font-bold uppercase tracking-wider text-slate-300">Video Engine</label>
            <button onClick={onOpenSettings} className="text-[11px] text-violet-300 flex items-center gap-1 hover:underline">
              <KeyRound className="w-3 h-3" />
              API Keys
            </button>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
            <button
              onClick={() => setProvider('storyboard_free')}
              className={`p-2.5 rounded-xl border text-left transition ${
                provider === 'storyboard_free'
                  ? 'bg-cyan-500/20 border-cyan-400 text-white'
                  : 'bg-white/[0.03] border-white/10 text-slate-400'
              }`}
            >
              <div className="text-xs font-bold">Storyboard Motion</div>
              <div className="text-[10px] text-emerald-300">Free • No Key Needed</div>
            </button>
            <button
              onClick={() => setProvider('fal')}
              className={`p-2.5 rounded-xl border text-left transition ${
                provider === 'fal'
                  ? 'bg-violet-500/20 border-violet-400 text-white'
                  : 'bg-white/[0.03] border-white/10 text-slate-400'
              }`}
            >
              <div className="text-xs font-bold">Fal.ai Wan 2.1</div>
              <div className="text-[10px] text-slate-400">{settings.falKey ? 'Key Connected' : 'Requires Fal Key'}</div>
            </button>
            <button
              onClick={() => setProvider('huggingface')}
              className={`p-2.5 rounded-xl border text-left transition ${
                provider === 'huggingface'
                  ? 'bg-fuchsia-500/20 border-fuchsia-400 text-white'
                  : 'bg-white/[0.03] border-white/10 text-slate-400'
              }`}
            >
              <div className="text-xs font-bold">HuggingFace T2V</div>
              <div className="text-[10px] text-slate-400">{settings.huggingfaceKey ? 'Token Connected' : 'Requires HF Token'}</div>
            </button>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="block text-[11px] font-semibold text-slate-400 mb-1">Aspect Ratio</label>
            <div className="grid grid-cols-4 gap-1">
              {(Object.keys(ASPECT_MAP) as AspectRatioKey[]).map((key) => (
                <button
                  key={key}
                  onClick={() => setAspect(key)}
                  className={`py-2 rounded-xl text-[11px] font-semibold border ${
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
            <label className="block text-[11px] font-semibold text-slate-400 mb-1">Duration</label>
            <select
              value={durationSec}
              onChange={(e) => setDurationSec(Number(e.target.value))}
              className="w-full px-3 py-2 rounded-xl bg-black/50 border border-white/10 text-xs text-white"
            >
              <option value={4} className="bg-[#0b0d17]">4 seconds</option>
              <option value={6} className="bg-[#0b0d17]">6 seconds</option>
              <option value={8} className="bg-[#0b0d17]">8 seconds</option>
              <option value={10} className="bg-[#0b0d17]">10 seconds</option>
            </select>
          </div>
        </div>

        <button
          onClick={handleGenerate}
          disabled={generating}
          className="w-full py-3.5 rounded-2xl bg-gradient-to-r from-cyan-500 via-violet-600 to-fuchsia-600 hover:brightness-110 active:scale-[0.99] disabled:opacity-60 transition text-sm font-bold text-white flex items-center justify-center gap-2 shadow-lg shadow-violet-600/30"
        >
          {generating ? <Loader2 className="w-4 h-4 animate-spin" /> : <Film className="w-4 h-4" />}
          {generating ? 'Synthesizing AI Video...' : 'Generate AI Video'}
        </button>
      </div>
    </div>
  );
};
