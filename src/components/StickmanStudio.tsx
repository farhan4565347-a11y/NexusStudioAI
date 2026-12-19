import React, { useEffect, useRef, useState } from 'react';
import { Play, Pause, Video, Wand2, Download, Share2, Loader2, PersonStanding } from 'lucide-react';
import type { ApiSettings, GeneratedMedia, StickmanConfig } from '../types/studio';
import { parseStickmanPrompt, renderStickmanFrame } from '../engines/stickmanEngine';
import { recordCanvasVideo, saveMediaToDevice, shareMedia } from '../utils/storage';

interface StickmanStudioProps {
  settings: ApiSettings;
  onMediaCreated: (item: GeneratedMedia) => Promise<void>;
  onToast: (msg: string) => void;
}

const INITIAL_CONFIG: StickmanConfig = {
  prompt: 'Two neon stickmen in an epic cyber sword duel with shockwaves',
  scene: 'duel',
  theme: 'neon_dark',
  primaryColor: '#38bdf8',
  secondaryColor: '#f43f5e',
  headline: 'CYBER DUEL // NEXUS',
  durationSec: 6,
  showTrails: true,
  showParticles: true,
};

export const StickmanStudio: React.FC<StickmanStudioProps> = ({ settings, onMediaCreated, onToast }) => {
  const [config, setConfig] = useState<StickmanConfig>(INITIAL_CONFIG);
  const [playing, setPlaying] = useState(true);
  const [recording, setRecording] = useState(false);
  const [progressPct, setProgressPct] = useState(0);
  const [lastVideo, setLastVideo] = useState<GeneratedMedia | null>(null);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    canvas.width = 800;
    canvas.height = 480;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let rafId = 0;
    const start = performance.now();

    const loop = (now: number) => {
      if (playing && !recording) {
        const elapsed = (now - start) / 1000;
        const p = (elapsed % config.durationSec) / config.durationSec;
        renderStickmanFrame(ctx, canvas.width, canvas.height, config, p, elapsed);
      }
      rafId = requestAnimationFrame(loop);
    };

    renderStickmanFrame(ctx, canvas.width, canvas.height, config, 0.25, 1.2);
    rafId = requestAnimationFrame(loop);

    return () => cancelAnimationFrame(rafId);
  }, [config, playing, recording]);

  const handleAutoDirect = () => {
    const patch = parseStickmanPrompt(config.prompt);
    setConfig((prev) => ({
      ...prev,
      ...patch,
      headline: config.prompt.slice(0, 32).toUpperCase(),
    }));
    onToast('Stickman choreography synced to your prompt!');
  };

  const handleExport = async () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    setRecording(true);
    setProgressPct(0);
    try {
      const rec = await recordCanvasVideo(
        canvas,
        config.durationSec,
        settings.defaultFps,
        (p, sec) => renderStickmanFrame(ctx, canvas.width, canvas.height, config, p, sec),
        (pct) => setProgressPct(pct)
      );

      const media: GeneratedMedia = {
        id: crypto.randomUUID ? crypto.randomUUID() : String(Date.now()),
        kind: 'video',
        studio: 'stickman',
        title: `Stickman • ${config.scene.toUpperCase()}`,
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
      onToast('Motion Graphics Video exported & saved to Vault!');
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'Export failed');
    } finally {
      setRecording(false);
    }
  };

  return (
    <div className="space-y-4">
      {/* Live Canvas Preview */}
      <div className="glass-panel rounded-3xl p-3">
        <div className="relative rounded-2xl overflow-hidden bg-black border border-white/10">
          <canvas ref={canvasRef} className="w-full aspect-[5/3] block" />

          <div className="absolute top-3 left-3 flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-black/60 backdrop-blur-md border border-white/10 text-[10px] font-semibold text-fuchsia-300">
            <PersonStanding className="w-3 h-3" />
            Kinetic 2D Motion Engine
          </div>

          <button
            onClick={() => setPlaying((p) => !p)}
            className="absolute bottom-3 right-3 w-10 h-10 rounded-full bg-black/70 backdrop-blur-md border border-white/20 flex items-center justify-center text-white hover:bg-fuchsia-600/80 transition"
          >
            {playing ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4 ml-0.5" />}
          </button>

          {recording && (
            <div className="absolute inset-0 bg-black/70 backdrop-blur-xs flex flex-col items-center justify-center gap-3 p-4">
              <Loader2 className="w-8 h-8 text-fuchsia-400 animate-spin" />
              <p className="text-sm font-bold text-white">Rendering Stickman Motion... {progressPct}%</p>
              <div className="w-48 h-2 rounded-full bg-white/10 overflow-hidden">
                <div
                  className="h-full bg-gradient-to-r from-fuchsia-500 to-cyan-400 transition-all"
                  style={{ width: `${progressPct}%` }}
                />
              </div>
            </div>
          )}
        </div>

        {lastVideo && !recording && (
          <div className="mt-3 p-2.5 rounded-2xl bg-emerald-500/10 border border-emerald-500/25 flex items-center justify-between gap-2">
            <span className="text-xs font-semibold text-emerald-200 truncate">
              Motion video ready ({(lastVideo.blob.size / 1024 / 1024).toFixed(2)} MB)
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
                className="px-3 py-1.5 rounded-xl bg-fuchsia-500/30 hover:bg-fuchsia-500/45 text-xs font-semibold text-white flex items-center gap-1"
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
            <label className="text-xs font-bold uppercase tracking-wider text-slate-300">Motion Prompt</label>
            <button
              onClick={handleAutoDirect}
              className="flex items-center gap-1 px-2.5 py-1 rounded-lg bg-fuchsia-500/20 border border-fuchsia-400/30 text-[11px] font-semibold text-fuchsia-200 hover:bg-fuchsia-500/30"
            >
              <Wand2 className="w-3 h-3" />
              Direct Scene
            </button>
          </div>
          <input
            type="text"
            value={config.prompt}
            onChange={(e) => setConfig({ ...config, prompt: e.target.value })}
            placeholder="e.g. Stickman powerup with lightning aura, or SaaS motion explainer"
            className="w-full px-3.5 py-2.5 rounded-xl bg-black/40 border border-white/10 text-xs text-white focus:outline-none focus:border-fuchsia-400"
          />
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-300 mb-1.5">Choreography</label>
            <select
              value={config.scene}
              onChange={(e) => setConfig({ ...config, scene: e.target.value as StickmanConfig['scene'] })}
              className="w-full px-3 py-2.5 rounded-xl bg-black/50 border border-white/10 text-xs font-semibold text-white"
            >
              <option value="duel" className="bg-[#0b0d17]">Stickman Sword Duel</option>
              <option value="parkour" className="bg-[#0b0d17]">Neon Parkour Run</option>
              <option value="powerup" className="bg-[#0b0d17]">Lightning Power-Up</option>
              <option value="motion" className="bg-[#0b0d17]">Kinetic UI Explainer</option>
              <option value="custom" className="bg-[#0b0d17]">Prompt Driven</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-300 mb-1.5">Canvas Theme</label>
            <select
              value={config.theme}
              onChange={(e) => setConfig({ ...config, theme: e.target.value as StickmanConfig['theme'] })}
              className="w-full px-3 py-2.5 rounded-xl bg-black/50 border border-white/10 text-xs font-semibold text-white"
            >
              <option value="neon_dark" className="bg-[#0b0d17]">Neon Obsidian</option>
              <option value="cyber_grid" className="bg-[#0b0d17]">Cyber Grid</option>
              <option value="sunset_studio" className="bg-[#0b0d17]">Ultraviolet Dusk</option>
              <option value="sketch_paper" className="bg-[#0b0d17]">Blueprint Sketch</option>
            </select>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-[11px] font-semibold text-slate-400 mb-1">On-Screen Kinetic Title</label>
            <input
              type="text"
              value={config.headline}
              onChange={(e) => setConfig({ ...config, headline: e.target.value })}
              className="w-full px-3 py-2 rounded-xl bg-black/40 border border-white/10 text-xs text-white"
            />
          </div>
          <div className="grid grid-cols-3 gap-2">
            <div>
              <label className="block text-[11px] font-semibold text-slate-400 mb-1">Hero 1</label>
              <input
                type="color"
                value={config.primaryColor}
                onChange={(e) => setConfig({ ...config, primaryColor: e.target.value })}
                className="w-full h-9 rounded-xl bg-transparent cursor-pointer border border-white/10"
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-slate-400 mb-1">Hero 2</label>
              <input
                type="color"
                value={config.secondaryColor}
                onChange={(e) => setConfig({ ...config, secondaryColor: e.target.value })}
                className="w-full h-9 rounded-xl bg-transparent cursor-pointer border border-white/10"
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-slate-400 mb-1">Length</label>
              <select
                value={config.durationSec}
                onChange={(e) => setConfig({ ...config, durationSec: Number(e.target.value) })}
                className="w-full h-9 px-2 rounded-xl bg-black/50 border border-white/10 text-xs text-white"
              >
                <option value={4} className="bg-[#0b0d17]">4s</option>
                <option value={6} className="bg-[#0b0d17]">6s</option>
                <option value={8} className="bg-[#0b0d17]">8s</option>
                <option value={10} className="bg-[#0b0d17]">10s</option>
              </select>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-4 text-xs text-slate-300">
          <label className="flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={config.showTrails}
              onChange={(e) => setConfig({ ...config, showTrails: e.target.checked })}
              className="accent-fuchsia-500 rounded"
            />
            Motion Ghost Trails
          </label>
          <label className="flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={config.showParticles}
              onChange={(e) => setConfig({ ...config, showParticles: e.target.checked })}
              className="accent-cyan-500 rounded"
            />
            Energy Particles
          </label>
        </div>

        <button
          onClick={handleExport}
          disabled={recording}
          className="w-full py-3.5 rounded-2xl bg-gradient-to-r from-fuchsia-600 via-violet-600 to-cyan-500 hover:brightness-110 active:scale-[0.99] disabled:opacity-60 transition text-sm font-bold text-white flex items-center justify-center gap-2 shadow-lg shadow-fuchsia-600/25"
        >
          {recording ? <Loader2 className="w-4 h-4 animate-spin" /> : <Video className="w-4 h-4" />}
          {recording ? `Rendering Motion Video (${progressPct}%)` : 'Generate Stickman Motion Video'}
        </button>
      </div>
    </div>
  );
};
