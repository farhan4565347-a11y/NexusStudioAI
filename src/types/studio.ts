export type StudioTab = 'image' | 'roblox' | 'stickman' | 'video' | 'gallery';

export type MediaKind = 'image' | 'video';

export interface GeneratedMedia {
  id: string;
  kind: MediaKind;
  studio: Exclude<StudioTab, 'gallery'>;
  title: string;
  prompt: string;
  createdAt: number;
  mimeType: string;
  blob: Blob;
  thumbnailDataUrl?: string;
  durationSec?: number;
  width?: number;
  height?: number;
}

export interface ApiSettings {
  falKey: string;
  replicateKey: string;
  geminiKey: string;
  huggingfaceKey: string;
  defaultFps: 24 | 30 | 60;
  videoResolution: '720p' | '1080p';
}

export type AspectRatioKey = '1:1' | '16:9' | '9:16' | '4:5';

export interface RobloxConfig {
  prompt: string;
  avatarPreset: 'noob' | 'cyber' | 'ninja' | 'gold' | 'hacker';
  skinColor: string;
  shirtColor: string;
  pantsColor: string;
  accentColor: string;
  accessory: 'none' | 'sword' | 'crown' | 'visor';
  action: 'dance' | 'parkour' | 'sword' | 'backflip' | 'boss' | 'walk';
  world: 'obby' | 'cyber' | 'lava' | 'sky' | 'void';
  camera: 'orbit' | 'follow' | 'zoom' | 'hero';
  durationSec: number;
}

export interface StickmanConfig {
  prompt: string;
  scene: 'duel' | 'parkour' | 'motion' | 'powerup' | 'custom';
  theme: 'neon_dark' | 'cyber_grid' | 'sketch_paper' | 'sunset_studio';
  primaryColor: string;
  secondaryColor: string;
  headline: string;
  durationSec: number;
  showTrails: boolean;
  showParticles: boolean;
}
