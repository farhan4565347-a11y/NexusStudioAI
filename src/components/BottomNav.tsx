import React from 'react';
import { Image as ImageIcon, Box, PersonStanding, Film, FolderHeart } from 'lucide-react';
import type { StudioTab } from '../types/studio';

interface BottomNavProps {
  activeTab: StudioTab;
  onChange: (tab: StudioTab) => void;
  vaultCount: number;
}

const NAV_ITEMS: Array<{
  id: StudioTab;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  { id: 'image', label: 'Image', icon: ImageIcon },
  { id: 'roblox', label: 'Roblox 3D', icon: Box },
  { id: 'stickman', label: 'Stickman', icon: PersonStanding },
  { id: 'video', label: 'AI Video', icon: Film },
  { id: 'gallery', label: 'Vault', icon: FolderHeart },
];

export const BottomNav: React.FC<BottomNavProps> = ({ activeTab, onChange, vaultCount }) => {
  return (
    <nav className="fixed bottom-0 inset-x-0 z-40 safe-pb px-3 pt-2 pointer-events-none">
      <div className="max-w-xl mx-auto pointer-events-auto glass-panel rounded-2xl p-1.5 flex items-center justify-between gap-1">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const active = activeTab === item.id;
          return (
            <button
              key={item.id}
              onClick={() => onChange(item.id)}
              className={`relative flex-1 flex flex-col items-center justify-center py-2 px-1 rounded-xl transition-all duration-200 ${
                active
                  ? 'bg-gradient-to-b from-violet-500/25 to-cyan-500/15 text-white border border-violet-400/30 shadow-inner'
                  : 'text-slate-400 hover:text-slate-200 active:scale-95'
              }`}
            >
              <div className="relative">
                <Icon className={`w-5 h-5 ${active ? 'text-violet-300' : ''}`} />
                {item.id === 'gallery' && vaultCount > 0 && (
                  <span className="absolute -top-1.5 -right-2.5 min-w-[16px] h-4 px-1 rounded-full bg-fuchsia-500 text-[9px] font-bold text-white flex items-center justify-center">
                    {vaultCount > 99 ? '99+' : vaultCount}
                  </span>
                )}
              </div>
              <span className={`mt-1 text-[10px] font-semibold tracking-tight ${active ? 'text-violet-200' : ''}`}>
                {item.label}
              </span>
            </button>
          );
        })}
      </div>
    </nav>
  );
};
