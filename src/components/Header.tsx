import React from 'react';
import { Settings, Sparkles, Cpu } from 'lucide-react';
import type { ApiSettings, StudioTab } from '../types/studio';

interface HeaderProps {
  activeTab: StudioTab;
  settings: ApiSettings;
  onOpenSettings: () => void;
}

const TAB_SUBTITLES: Record<StudioTab, string> = {
  image: 'Flux & Neural Image Engine',
  roblox: 'Real-Time 3D Blocky Studio',
  stickman: '2D Kinetic Motion Engine',
  video: 'Cinema & Storyboard Video',
  gallery: 'Saved Creations Vault',
};

export const Header: React.FC<HeaderProps> = ({ activeTab, settings, onOpenSettings }) => {
  const hasAnyKey = Boolean(
    settings.falKey.trim() || settings.geminiKey.trim() || settings.huggingfaceKey.trim() || settings.replicateKey.trim()
  );

  return (
    <header className="sticky top-0 z-30 safe-pt px-4 pb-3 bg-[#07080d]/80 backdrop-blur-xl border-b border-white/[0.06]">
      <div className="max-w-3xl mx-auto flex items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <div className="relative w-10 h-10 rounded-2xl bg-gradient-to-br from-violet-500 via-fuchsia-500 to-cyan-400 p-[1px] shadow-lg shadow-violet-500/25 shrink-0">
            <div className="w-full h-full rounded-[15px] bg-[#0b0d17] flex items-center justify-center">
              <Sparkles className="w-5 h-5 text-violet-300" />
            </div>
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <h1 className="text-base font-bold tracking-tight text-white truncate">
                Nexus <span className="neon-gradient-text">Studio AI</span>
              </h1>
              <span className="hidden sm:inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-emerald-500/15 text-emerald-300 border border-emerald-500/25">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                PRO v1.0
              </span>
            </div>
            <p className="text-[11px] text-slate-400 truncate">{TAB_SUBTITLES[activeTab]}</p>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            onClick={onOpenSettings}
            className="flex items-center gap-1.5 px-3 py-2 rounded-xl glass-chip hover:bg-white/[0.08] active:scale-95 transition text-xs font-medium text-slate-200"
            aria-label="API & Export Settings"
          >
            <Cpu className={`w-3.5 h-3.5 ${hasAnyKey ? 'text-emerald-400' : 'text-cyan-400'}`} />
            <span className="hidden xs:inline">{hasAnyKey ? 'Keys Active' : 'Hybrid Free'}</span>
            <Settings className="w-3.5 h-3.5 text-slate-400" />
          </button>
        </div>
      </div>
    </header>
  );
};
