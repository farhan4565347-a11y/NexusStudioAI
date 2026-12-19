import React, { useEffect, useState } from 'react';
import { Capacitor } from '@capacitor/core';
import { StatusBar, Style } from '@capacitor/status-bar';
import type { ApiSettings, GeneratedMedia, StudioTab } from './types/studio';
import { deleteCreation, listCreations, loadSettings, saveCreation, saveSettings } from './utils/storage';
import { Header } from './components/Header';
import { BottomNav } from './components/BottomNav';
import { SettingsModal } from './components/SettingsModal';
import { ImageStudio } from './components/ImageStudio';
import { RobloxStudio } from './components/RobloxStudio';
import { StickmanStudio } from './components/StickmanStudio';
import { VideoStudio } from './components/VideoStudio';
import { GalleryVault } from './components/GalleryVault';

export function App() {
  const [activeTab, setActiveTab] = useState<StudioTab>('image');
  const [settings, setSettings] = useState<ApiSettings>(() => loadSettings());
  const [showSettings, setShowSettings] = useState(false);
  const [vault, setVault] = useState<GeneratedMedia[]>([]);
  const [toast, setToast] = useState<string | null>(null);

  const [videoPrefillImg, setVideoPrefillImg] = useState<string | null>(null);
  const [videoPrefillPrompt, setVideoPrefillPrompt] = useState<string | null>(null);

  useEffect(() => {
    if (Capacitor.isNativePlatform()) {
      StatusBar.setStyle({ style: Style.Dark }).catch(() => {});
      StatusBar.setBackgroundColor({ color: '#07080d' }).catch(() => {});
    }
    listCreations()
      .then(setVault)
      .catch(() => {});
  }, []);

  const showToast = (msg: string) => {
    setToast(msg);
  };

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 3200);
    return () => clearTimeout(t);
  }, [toast]);

  const handleSaveSettings = (next: ApiSettings) => {
    setSettings(next);
    saveSettings(next);
    showToast('Settings saved.');
  };

  const handleMediaCreated = async (item: GeneratedMedia) => {
    await saveCreation(item);
    const updated = await listCreations();
    setVault(updated);
  };

  const handleDeleteMedia = async (id: string) => {
    await deleteCreation(id);
    const updated = await listCreations();
    setVault(updated);
  };

  const handleSendToVideo = (imageUrl: string, prompt: string) => {
    setVideoPrefillImg(imageUrl);
    setVideoPrefillPrompt(prompt);
    setActiveTab('video');
    showToast('Image attached to AI Video Studio!');
  };

  return (
    <div className="min-h-screen bg-[#07080d] text-slate-100 relative overflow-x-hidden pb-28">
      {/* Ambient Neon Mesh Orbs */}
      <div className="pointer-events-none fixed inset-0 overflow-hidden z-0">
        <div className="absolute -top-28 -left-24 w-72 h-72 rounded-full bg-violet-600/20 blur-[100px] animate-pulse-glow" />
        <div className="absolute top-1/3 -right-24 w-72 h-72 rounded-full bg-cyan-500/15 blur-[110px] animate-pulse-glow" />
        <div className="absolute bottom-10 left-1/3 w-64 h-64 rounded-full bg-fuchsia-600/15 blur-[110px]" />
      </div>

      <Header activeTab={activeTab} settings={settings} onOpenSettings={() => setShowSettings(true)} />

      <main className="relative z-10 max-w-3xl mx-auto px-3.5 pt-4">
        {activeTab === 'image' && (
          <ImageStudio
            settings={settings}
            onMediaCreated={handleMediaCreated}
            onSendToVideo={handleSendToVideo}
            onToast={showToast}
          />
        )}

        {activeTab === 'roblox' && (
          <RobloxStudio settings={settings} onMediaCreated={handleMediaCreated} onToast={showToast} />
        )}

        {activeTab === 'stickman' && (
          <StickmanStudio settings={settings} onMediaCreated={handleMediaCreated} onToast={showToast} />
        )}

        {activeTab === 'video' && (
          <VideoStudio
            settings={settings}
            prefillImageUrl={videoPrefillImg}
            prefillPrompt={videoPrefillPrompt}
            onClearPrefill={() => {
              setVideoPrefillImg(null);
              setVideoPrefillPrompt(null);
            }}
            onOpenSettings={() => setShowSettings(true)}
            onMediaCreated={handleMediaCreated}
            onToast={showToast}
          />
        )}

        {activeTab === 'gallery' && (
          <GalleryVault items={vault} onDelete={handleDeleteMedia} onToast={showToast} />
        )}
      </main>

      <BottomNav activeTab={activeTab} onChange={setActiveTab} vaultCount={vault.length} />

      {showSettings && (
        <SettingsModal
          settings={settings}
          onSave={handleSaveSettings}
          onClose={() => setShowSettings(false)}
        />
      )}

      {toast && (
        <div className="fixed top-16 inset-x-0 z-50 flex justify-center px-4 pointer-events-none">
          <div className="px-4 py-2.5 rounded-2xl bg-[#121629]/95 border border-violet-400/35 shadow-xl shadow-black/50 backdrop-blur-md text-xs font-semibold text-white">
            {toast}
          </div>
        </div>
      )}
    </div>
  );
}

export default App;
