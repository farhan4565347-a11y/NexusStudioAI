import React, { useEffect, useRef, useState } from 'react';
import { Play, Pause, Video, Wand2, Download, Share2, Loader2, Box } from 'lucide-react';
import type { ApiSettings, GeneratedMedia, RobloxConfig } from '../types/studio';
import { createRobloxScene, parseRobloxPrompt, ROBLOX_PRESETS } from '../engines/robloxEngine';
import { recordCanvasVideo, saveMediaToDevice, shareMedia } from '../utils/storage';

interface RobloxStudioProps {
  settings: ApiSettings;
  onMediaCreated: (item: GeneratedMedia) => Promise<void>;
  onToast: (msg: string) => void;
}

const INITIAL_CONFIG: RobloxConfig = {
  prompt: 'Cyberpunk ninja with glowing sword doing backflip in neon obby',
  avatarPreset: 'cyber',
  ...ROBLOX_PRESETS.cyber,
  accessory: 'sword',
  action: 'backflip',
  world: 'cyber',
  camera: 'orbit',
  durationSec: 5,
};

export const RobloxStudio: React.FC<RobloxStudioProps> = ({ settings, onMediaCreated, onToast }) => {
  const [config, setConfig] = useState<RobloxConfig>(INITIAL_CONFIG);
  const [playing, setPlaying] = useState(true);
  const [recording, setRecording] = useState(false);
  const [progressPct, setProgressPct] = useState(0);
  const [lastVideo, setLastVideo] = useState<GeneratedMedia | null>(null);
  const [lastVideoUrl, setLastVideoUrl] = useState<string | null>(null);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const controllerRef = useRef<ReturnType<typeof createRobloxScene> | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    canvas.width = 720;
    canvas.height = 480;

    const ctrl = createRobloxScene(canvas, config);
    controllerRef.current = ctrl;

    let rafId = 0;
    const start = performance.now();

    const loop = (now: number) => {
      if (playing && !recording) {
        const elapsed = (now - start) / 1000;
        const p = (elapsed % config.durationSec) / config.durationSec;
        ctrl.renderAt(p, elapsed);
      }
      rafId = requestAnimationFrame(loop);
    };

    ctrl.renderAt(0, 0);
    rafId = requestAnimationFrame(loop);

    return () => {
      cancelAnimationFrame(rafId);
      ctrl.dispose();
      controllerRef.current = null;
    };
  }, [config, playing, recording]);

  useEffect(() => {
    return () => {
      if (lastVideoUrl) URL.revokeObjectURL(lastVideoUrl);
    };
  }, [lastVideoUrl]);

  const applyPreset = (preset: RobloxConfig['avatarPreset']) => {
    setConfig((prev) => ({
      ...prev,
      avatarPreset: preset,
      ...ROBLOX_PRESETS[preset],
    }));
  };

  const applyPromptDirector = () => {
    const patch = parseRobloxPrompt(config.prompt, config);
    setConfig((prev) => ({ ...prev, ...patch }));
    onToast('3D Scene & Avatar auto-configured from prompt!');
  };

  const handleExportVideo = async () => {
    const canvas = canvasRef.current;
    const ctrl = controllerRef.current;
    if (!canvas || !ctrl) return;

    setRecording(true);
    setProgressPct(0);
    try {
      const rec = await recordCanvasVideo(
        canvas,
        config.durationSec,
        settings.defaultFps,
        (p, sec) => ctrl.renderAt(p, sec),
        (pct) => setProgressPct(pct)
      );

      if (lastVideoUrl) URL.revokeObjectURL(lastVideoUrl);
      const url = URL.createObjectURL(rec.blob);
      setLastVideoUrl(url);

      const media: GeneratedMedia = {
        id: crypto.randomUUID ? crypto.randomUUID() : String(Date.now()),
        kind: 'video',
        studio: 'roblox',
        title: `Roblox 3D • ${config.action.toUpperCase()}`,
        prompt: config.prompt,
        createdAt: Date.now(),
        mimeType: rec.mimeType,
        blob: rec.blob,
        thumbnailDataUrl: rec.thumbnailDataUrl,
        durationSec: config.durationSec,
        width: canvas.width,
        height: canvas.height,
      };
      setLastVideo(media);
      await onMediaCreated(media);
      onToast('Roblox 3D Video exported & saved to Vault!');
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'Video export failed');
    } finally {
      setRecording(false);
    }
  };

  return (
    <div className="space-y-4">
      {/* Real-time 3D Viewport */}
      <div className="glass-panel rounded-3xl p-3">
        <div className="relative rounded-2xl overflow-hidden bg-black border border-white/10">
          <canvas ref={canvasRef} className="w-full aspect-[3/2] block" />

          <div className="absolute top-3 left-3 flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-black/60 backdrop-blur-md border border-white/10 text-[10px] font-semibold text-cyan-300">
            <Box className="w-3 h-3" />
            Live Three.js R6 Engine
          </div>

          <button
            onClick={() => setPlaying((p) => !p)}
            className="absolute bottom-3 right-3 w-10 h-10 rounded-full bg-black/70 backdrop-blur-md border border-white/20 flex items-center justify-center text-white hover:bg-violet-600/80 transition"
            aria-label={playing ? 'Pause preview' : 'Play preview'}
          >
            {playing ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4 ml-0.5" />}
          </button>

          {recording && (
            <div className="absolute inset-0 bg-black/70 backdrop-blur-xs flex flex-col items-center justify-center gap-3 p-4">
              <Loader2 className="w-8 h-8 text-cyan-400 animate-spin" />
              <p className="text-sm font-bold text-white">Recording 3D Video... {progressPct}%</p>
              <div className="w-48 h-2 rounded-full bg-white/10 overflow-hidden">
                <div
                  className="h-full bg-gradient-to-r from-violet-500 to-cyan-400 transition-all"
                  style={{ width: `${progressPct}%` }}
                />
              </div>
            </div>
          )}
        </div>

        {lastVideo && !recording && (
          <div className="mt-3 p-2.5 rounded-2xl bg-emerald-500/10 border border-emerald-500/25 flex items-center justify-between gap-2">
            <span className="text-xs font-semibold text-emerald-200 truncate">
              Video ready ({(lastVideo.blob.size / 1024 / 1024).toFixed(2)} MB)
            </span>
            <div className="flex items-center gap-2 shrink-0">
              <button
                onClick={async () => {
                  const res = await saveMediaToDevice(lastVideo);
                  onToast(res.method === 'capacitor' ? 'Saved to Documents/NexusStudioAI!' : 'Download started!');
                }}
                className="px-3 py-1.5 rounded-xl bg-white/10 hover:bg-white/20 text-xs font-semibold text-white flex items-center gap-1"
              >
                <Download className="w-3.5 h-3.5 text-cyan-300" />
                Save
              </button>
              <button
                onClick={() => shareMedia(lastVideo)}
                className="px-3 py-1.5 rounded-xl bg-violet-500/30 hover:bg-violet-500/45 text-xs font-semibold text-white flex items-center gap-1"
              >
                <Share2 className="w-3.5 h-3.5" />
                Share
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Controls */}
      <div className="glass-panel rounded-3xl p-4 space-y-4">
        <div>
          <div className="flex items-center justify-between mb-1.5">
            <label className="text-xs font-bold uppercase tracking-wider text-slate-300">Scene Prompt</label>
            <button
              onClick={applyPromptDirector}
              className="flex items-center gap-1 px-2.5 py-1 rounded-lg bg-cyan-500/20 border border-cyan-400/30 text-[11px] font-semibold text-cyan-200 hover:bg-cyan-500/30"
            >
              <Wand2 className="w-3 h-3" />
              Auto-Direct 3D
            </button>
          </div>
          <input
            type="text"
            value={config.prompt}
            onChange={(e) => setConfig({ ...config, prompt: e.target.value })}
            placeholder="e.g. Golden king doing sword dance in lava world"
            className="w-full px-3.5 py-2.5 rounded-xl bg-black/40 border border-white/10 text-xs text-white focus:outline-none focus:border-cyan-400"
          />
        </div>

        {/* Avatar Presets */}
        <div>
          <label className="block text-xs font-bold uppercase tracking-wider text-slate-300 mb-2">Roblox Avatar</label>
          <div className="grid grid-cols-5 gap-1.5">
            {(['noob', 'cyber', 'ninja', 'gold', 'hacker'] as const).map((preset) => (
              <button
                key={preset}
                onClick={() => applyPreset(preset)}
                className={`py-2 px-1 rounded-xl text-[11px] font-semibold capitalize border transition ${
                  config.avatarPreset === preset
                    ? 'bg-violet-500/25 border-violet-400 text-white'
                    : 'bg-white/[0.03] border-white/10 text-slate-400'
                }`}
              >
                {preset}
              </button>
            ))}
          </div>
        </div>

        {/* Action & World */}
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-300 mb-1.5">Animation</label>
            <select
              value={config.action}
              onChange={(e) => setConfig({ ...config, action: e.target.value as RobloxConfig['action'] })}
              className="w-full px-3 py-2.5 rounded-xl bg-black/50 border border-white/10 text-xs font-semibold text-white"
            >
              <option value="backflip" className="bg-[#0b0d17]">Aerial Backflip</option>
              <option value="sword" className="bg-[#0b0d17]">Sword Slash</option>
              <option value="parkour" className="bg-[#0b0d17]">Obby Parkour</option>
              <option value="dance" className="bg-[#0b0d17]">Victory Dance</option>
              <option value="boss" className="bg-[#0b0d17]">Boss Levitate</option>
              <option value="walk" className="bg-[#0b0d17]">Hero Walk</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-300 mb-1.5">3D World</label>
            <select
              value={config.world}
              onChange={(e) => setConfig({ ...config, world: e.target.value as RobloxConfig['world'] })}
              className="w-full px-3 py-2.5 rounded-xl bg-black/50 border border-white/10 text-xs font-semibold text-white"
            >
              <option value="cyber" className="bg-[#0b0d17]">Cyber City</option>
              <option value="obby" className="bg-[#0b0d17]">Neon Obby</option>
              <option value="lava" className="bg-[#0b0d17]">Lava Arena</option>
              <option value="sky" className="bg-[#0b0d17]">Sky Island</option>
              <option value="void" className="bg-[#0b0d17]">Studio Void</option>
            </select>
          </div>
        </div>

        {/* Accessory, Camera, Duration */}
        <div className="grid grid-cols-3 gap-2">
          <div>
            <label className="block text-[11px] font-semibold text-slate-400 mb-1">Gear</label>
            <select
              value={config.accessory}
              onChange={(e) => setConfig({ ...config, accessory: e.target.value as RobloxConfig['accessory'] })}
              className="w-full px-2.5 py-2 rounded-xl bg-black/50 border border-white/10 text-xs text-white"
            >
              <option value="sword" className="bg-[#0b0d17]">Neon Sword</option>
              <option value="crown" className="bg-[#0b0d17]">Gold Crown</option>
              <option value="visor" className="bg-[#0b0d17]">Cyber Visor</option>
              <option value="none" className="bg-[#0b0d17]">None</option>
            </select>
          </div>
          <div>
            <label className="block text-[11px] font-semibold text-slate-400 mb-1">Camera</label>
            <select
              value={config.camera}
              onChange={(e) => setConfig({ ...config, camera: e.target.value as RobloxConfig['camera'] })}
              className="w-full px-2.5 py-2 rounded-xl bg-black/50 border border-white/10 text-xs text-white"
            >
              <option value="orbit" className="bg-[#0b0d17]">360 Orbit</option>
              <option value="hero" className="bg-[#0b0d17]">Hero Low</option>
              <option value="zoom" className="bg-[#0b0d17]">Epic Zoom</option>
              <option value="follow" className="bg-[#0b0d17]">Follow Cam</option>
            </select>
          </div>
          <div>
            <label className="block text-[11px] font-semibold text-slate-400 mb-1">Duration</label>
            <select
              value={config.durationSec}
              onChange={(e) => setConfig({ ...config, durationSec: Number(e.target.value) })}
              className="w-full px-2.5 py-2 rounded-xl bg-black/50 border border-white/10 text-xs text-white"
            >
              <option value={4} className="bg-[#0b0d17]">4 sec</option>
              <option value={6} className="bg-[#0b0d17]">6 sec</option>
              <option value={8} className="bg-[#0b0d17]">8 sec</option>
              <option value={10} className="bg-[#0b0d17]">10 sec</option>
            </select>
          </div>
        </div>

        <button
          onClick={handleExportVideo}
          disabled={recording}
          className="w-full py-3.5 rounded-2xl bg-gradient-to-r from-cyan-500 via-blue-600 to-violet-600 hover:brightness-110 active:scale-[0.99] disabled:opacity-60 transition text-sm font-bold text-white flex items-center justify-center gap-2 shadow-lg shadow-cyan-500/25"
        >
          {recording ? <Loader2 className="w-4 h-4 animate-spin" /> : <Video className="w-4 h-4" />}
          {recording ? `Exporting Video (${progressPct}%)` : 'Generate Roblox 3D Video'}
        </button>
      </div>
    </div>
  );
};
