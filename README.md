# Nexus Studio AI

A modern, dark-glassmorphic Android Studio app built with **React + TypeScript + Tailwind CSS + Three.js + Capacitor**, featuring four real-time creative engines:

1. **AI Image Studio** — Generate high-res artwork using Flux, Anime, Realism, Roblox 3D, and Turbo models with prompt enhancement and aspect ratio presets.
2. **Roblox 3D Studio** — Real-time interactive Three.js blocky R6 avatar & world choreographer (Obby, Cyber City, Lava Arena, Sky Island, Studio Void) with one-tap video export.
3. **Stickman & Kinetic Motion Graphics** — Procedural 2D animator with sword duels, parkour runs, lightning power-ups, and kinetic UI explainers with ghost trails and particle bursts.
4. **AI Video Studio** — Free AI Storyboard Motion Video (animating AI keyframes with Ken Burns camera motion & particles) plus optional Fal.ai Wan 2.1, HuggingFace T2V, and Gemini prompt enhancement.
5. **Creations Vault** — Persistent offline IndexedDB gallery with native Android Save & Share.

## Build & Release APK

GitHub Actions (`.github/workflows/release-apk.yml`) automatically builds the Android APK and publishes it to **GitHub Releases** on every push to `main` or `v*` tag.

```bash
pnpm install
pnpm build
npx cap add android
npx cap sync android
```
