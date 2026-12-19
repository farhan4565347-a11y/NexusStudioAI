import React, { useState } from 'react';
import { X, KeyRound, Sliders, ShieldCheck, Check } from 'lucide-react';
import type { ApiSettings } from '../types/studio';

interface SettingsModalProps {
  settings: ApiSettings;
  onSave: (next: ApiSettings) => void;
  onClose: () => void;
}

export const SettingsModal: React.FC<SettingsModalProps> = ({ settings, onSave, onClose }) => {
  const [draft, setDraft] = useState<ApiSettings>(settings);

  const handleSave = () => {
    onSave(draft);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/75 backdrop-blur-sm p-0 sm:p-4">
      <div className="w-full max-w-lg glass-panel rounded-t-3xl sm:rounded-3xl p-5 max-h-[88vh] overflow-y-auto border border-white/10">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-violet-500/20 border border-violet-400/30 flex items-center justify-center">
              <KeyRound className="w-4 h-4 text-violet-300" />
            </div>
            <div>
              <h2 className="text-base font-bold text-white">Studio Engine & API Keys</h2>
              <p className="text-[11px] text-slate-400">Stored locally on your device only</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="w-8 h-8 rounded-full glass-chip flex items-center justify-center text-slate-400 hover:text-white"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="mb-4 p-3 rounded-2xl bg-emerald-500/10 border border-emerald-500/20 flex items-start gap-2.5">
          <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
          <p className="text-xs text-emerald-200/90 leading-relaxed">
            <strong>Free Hybrid Mode works without keys:</strong> AI Images (Pollinations Flux), Roblox 3D Videos, Stickman Motion Graphics, and AI Storyboard Videos run without any API key. Add keys below to unlock cloud GPU video models.
          </p>
        </div>

        <div className="space-y-3.5">
          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1">Fal.ai API Key (Wan 2.1 Video & Flux Schnell)</label>
            <input
              type="password"
              value={draft.falKey}
              onChange={(e) => setDraft({ ...draft, falKey: e.target.value })}
              placeholder="fal_key_..."
              className="w-full px-3.5 py-2.5 rounded-xl bg-black/40 border border-white/10 text-xs text-white placeholder:text-slate-600 focus:outline-none focus:border-violet-400"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1">Google Gemini API Key (Smart Prompt Enhancer)</label>
            <input
              type="password"
              value={draft.geminiKey}
              onChange={(e) => setDraft({ ...draft, geminiKey: e.target.value })}
              placeholder="AIza..."
              className="w-full px-3.5 py-2.5 rounded-xl bg-black/40 border border-white/10 text-xs text-white placeholder:text-slate-600 focus:outline-none focus:border-violet-400"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1">HuggingFace Token (Inference T2V)</label>
            <input
              type="password"
              value={draft.huggingfaceKey}
              onChange={(e) => setDraft({ ...draft, huggingfaceKey: e.target.value })}
              placeholder="hf_..."
              className="w-full px-3.5 py-2.5 rounded-xl bg-black/40 border border-white/10 text-xs text-white placeholder:text-slate-600 focus:outline-none focus:border-violet-400"
            />
          </div>

          <div className="pt-2 border-t border-white/10">
            <div className="flex items-center gap-2 mb-2">
              <Sliders className="w-3.5 h-3.5 text-cyan-400" />
              <span className="text-xs font-semibold text-slate-200">Video Export Frame Rate</span>
            </div>
            <div className="grid grid-cols-3 gap-2">
              {([24, 30, 60] as const).map((fps) => (
                <button
                  key={fps}
                  onClick={() => setDraft({ ...draft, defaultFps: fps })}
                  className={`py-2 rounded-xl text-xs font-semibold border transition ${
                    draft.defaultFps === fps
                      ? 'bg-violet-500/25 border-violet-400 text-white'
                      : 'bg-white/[0.03] border-white/10 text-slate-400'
                  }`}
                >
                  {fps} FPS
                </button>
              ))}
            </div>
          </div>
        </div>

        <button
          onClick={handleSave}
          className="mt-5 w-full py-3 rounded-2xl bg-gradient-to-r from-violet-600 to-cyan-500 hover:brightness-110 active:scale-[0.99] transition text-sm font-bold text-white flex items-center justify-center gap-2 shadow-lg shadow-violet-600/25"
        >
          <Check className="w-4 h-4" />
          Save Studio Settings
        </button>
      </div>
    </div>
  );
};
