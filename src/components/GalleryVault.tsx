import React, { useEffect, useMemo, useState } from 'react';
import { Download, Share2, Trash2, Play, FolderHeart, X } from 'lucide-react';
import type { GeneratedMedia } from '../types/studio';
import { saveMediaToDevice, shareMedia } from '../utils/storage';

interface GalleryVaultProps {
  items: GeneratedMedia[];
  onDelete: (id: string) => Promise<void>;
  onToast: (msg: string) => void;
}

export const GalleryVault: React.FC<GalleryVaultProps> = ({ items, onDelete, onToast }) => {
  const [filter, setFilter] = useState<'all' | 'image' | 'roblox' | 'stickman' | 'video'>('all');
  const [selected, setSelected] = useState<GeneratedMedia | null>(null);
  const [urls, setUrls] = useState<Record<string, string>>({});

  useEffect(() => {
    const next: Record<string, string> = {};
    for (const item of items) {
      next[item.id] = URL.createObjectURL(item.blob);
    }
    setUrls(next);
    return () => {
      Object.values(next).forEach((u) => URL.revokeObjectURL(u));
    };
  }, [items]);

  const filtered = useMemo(() => {
    if (filter === 'all') return items;
    return items.filter((i) => i.studio === filter);
  }, [items, filter]);

  return (
    <div className="space-y-4">
      <div className="flex gap-2 overflow-x-auto no-scrollbar pb-1">
        {(
          [
            ['all', 'All Creations'],
            ['image', 'AI Images'],
            ['roblox', 'Roblox 3D'],
            ['stickman', 'Stickman'],
            ['video', 'AI Video'],
          ] as const
        ).map(([id, label]) => (
          <button
            key={id}
            onClick={() => setFilter(id)}
            className={`shrink-0 px-3.5 py-2 rounded-xl text-xs font-semibold border transition ${
              filter === id
                ? 'bg-violet-500/25 border-violet-400 text-white'
                : 'bg-white/[0.03] border-white/10 text-slate-400'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {filtered.length === 0 ? (
        <div className="glass-panel rounded-3xl p-10 text-center">
          <FolderHeart className="w-10 h-10 text-slate-500 mx-auto mb-3" />
          <h3 className="text-sm font-bold text-white">Your Vault is Empty</h3>
          <p className="text-xs text-slate-400 mt-1">
            Generate AI Images, Roblox 3D scenes, or Stickman Motion videos to save them offline here.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
          {filtered.map((item) => {
            const mediaUrl = urls[item.id];
            return (
              <div
                key={item.id}
                onClick={() => setSelected(item)}
                className="group glass-panel rounded-2xl overflow-hidden cursor-pointer border border-white/10 hover:border-violet-400/50 transition"
              >
                <div className="relative aspect-square bg-black/60 flex items-center justify-center overflow-hidden">
                  {item.kind === 'image' && mediaUrl ? (
                    <img src={mediaUrl} alt={item.title} className="w-full h-full object-cover" />
                  ) : item.thumbnailDataUrl ? (
                    <img src={item.thumbnailDataUrl} alt={item.title} className="w-full h-full object-cover" />
                  ) : mediaUrl ? (
                    <video src={mediaUrl} className="w-full h-full object-cover" muted />
                  ) : null}

                  {item.kind === 'video' && (
                    <div className="absolute inset-0 bg-black/25 flex items-center justify-center">
                      <div className="w-10 h-10 rounded-full bg-black/65 border border-white/25 flex items-center justify-center text-white">
                        <Play className="w-4 h-4 ml-0.5" />
                      </div>
                    </div>
                  )}

                  <span className="absolute top-2 left-2 px-2 py-0.5 rounded-full text-[9px] font-bold uppercase bg-black/70 text-cyan-300 border border-white/10">
                    {item.studio}
                  </span>
                </div>
                <div className="p-2.5">
                  <p className="text-xs font-semibold text-white truncate">{item.title}</p>
                  <p className="text-[10px] text-slate-400 mt-0.5">
                    {new Date(item.createdAt).toLocaleDateString()} • {(item.blob.size / 1024).toFixed(0)} KB
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Lightbox Modal */}
      {selected && (
        <div className="fixed inset-0 z-50 bg-black/85 backdrop-blur-md flex items-center justify-center p-4">
          <div className="w-full max-w-lg glass-panel rounded-3xl p-4 space-y-3 border border-white/15">
            <div className="flex items-center justify-between gap-2">
              <div className="min-w-0">
                <h3 className="text-sm font-bold text-white truncate">{selected.title}</h3>
                <p className="text-[11px] text-slate-400 truncate">{selected.prompt}</p>
              </div>
              <button
                onClick={() => setSelected(null)}
                className="w-8 h-8 rounded-full glass-chip flex items-center justify-center text-slate-300 shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="rounded-2xl overflow-hidden bg-black border border-white/10">
              {selected.kind === 'image' ? (
                <img src={urls[selected.id]} alt={selected.title} className="w-full max-h-[60vh] object-contain" />
              ) : (
                <video src={urls[selected.id]} controls autoPlay loop playsInline className="w-full max-h-[60vh]" />
              )}
            </div>

            <div className="grid grid-cols-3 gap-2">
              <button
                onClick={async () => {
                  const res = await saveMediaToDevice(selected);
                  onToast(res.method === 'capacitor' ? 'Saved to Documents/NexusStudioAI!' : 'Download started!');
                }}
                className="py-2.5 rounded-xl glass-chip hover:bg-white/10 text-xs font-semibold text-white flex items-center justify-center gap-1.5"
              >
                <Download className="w-3.5 h-3.5 text-cyan-400" />
                Save
              </button>
              <button
                onClick={() => shareMedia(selected)}
                className="py-2.5 rounded-xl glass-chip hover:bg-white/10 text-xs font-semibold text-white flex items-center justify-center gap-1.5"
              >
                <Share2 className="w-3.5 h-3.5 text-violet-400" />
                Share
              </button>
              <button
                onClick={async () => {
                  await onDelete(selected.id);
                  setSelected(null);
                  onToast('Deleted from Vault.');
                }}
                className="py-2.5 rounded-xl bg-rose-500/20 border border-rose-500/30 hover:bg-rose-500/30 text-xs font-semibold text-rose-200 flex items-center justify-center gap-1.5"
              >
                <Trash2 className="w-3.5 h-3.5" />
                Delete
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
