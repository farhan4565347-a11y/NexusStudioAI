import * as THREE from 'three';
import type { RobloxConfig } from '../types/studio';

export const ROBLOX_PRESETS: Record<
  RobloxConfig['avatarPreset'],
  Pick<RobloxConfig, 'skinColor' | 'shirtColor' | 'pantsColor' | 'accentColor' | 'accessory'>
> = {
  noob: {
    skinColor: '#facc15',
    shirtColor: '#2563eb',
    pantsColor: '#22c55e',
    accentColor: '#38bdf8',
    accessory: 'crown',
  },
  cyber: {
    skinColor: '#cbd5e1',
    shirtColor: '#1e1b4b',
    pantsColor: '#0f172a',
    accentColor: '#a855f7',
    accessory: 'visor',
  },
  ninja: {
    skinColor: '#e2c799',
    shirtColor: '#111827',
    pantsColor: '#090d16',
    accentColor: '#ef4444',
    accessory: 'sword',
  },
  gold: {
    skinColor: '#fde047',
    shirtColor: '#ca8a04',
    pantsColor: '#854d0e',
    accentColor: '#fef08a',
    accessory: 'crown',
  },
  hacker: {
    skinColor: '#0f172a',
    shirtColor: '#064e3b',
    pantsColor: '#022c22',
    accentColor: '#10b981',
    accessory: 'visor',
  },
};

export function parseRobloxPrompt(prompt: string, current: RobloxConfig): Partial<RobloxConfig> {
  const p = prompt.toLowerCase();
  const patch: Partial<RobloxConfig> = {};

  if (p.includes('ninja') || p.includes('samurai') || p.includes('shadow')) {
    Object.assign(patch, ROBLOX_PRESETS.ninja, { avatarPreset: 'ninja' });
  } else if (p.includes('cyber') || p.includes('neon') || p.includes('robot')) {
    Object.assign(patch, ROBLOX_PRESETS.cyber, { avatarPreset: 'cyber' });
  } else if (p.includes('gold') || p.includes('king') || p.includes('royal')) {
    Object.assign(patch, ROBLOX_PRESETS.gold, { avatarPreset: 'gold' });
  } else if (p.includes('hacker') || p.includes('matrix') || p.includes('green')) {
    Object.assign(patch, ROBLOX_PRESETS.hacker, { avatarPreset: 'hacker' });
  } else if (p.includes('noob') || p.includes('classic')) {
    Object.assign(patch, ROBLOX_PRESETS.noob, { avatarPreset: 'noob' });
  }

  if (p.includes('sword') || p.includes('katana') || p.includes('blade') || p.includes('fight')) {
    patch.accessory = 'sword';
    patch.action = 'sword';
  } else if (p.includes('backflip') || p.includes('flip') || p.includes('stunt')) {
    patch.action = 'backflip';
  } else if (p.includes('parkour') || p.includes('obby') || p.includes('jump') || p.includes('run')) {
    patch.action = 'parkour';
  } else if (p.includes('dance') || p.includes('party') || p.includes('emote')) {
    patch.action = 'dance';
  } else if (p.includes('boss') || p.includes('power') || p.includes('fly')) {
    patch.action = 'boss';
  }

  if (p.includes('lava') || p.includes('volcano') || p.includes('fire')) {
    patch.world = 'lava';
  } else if (p.includes('obby') || p.includes('tower') || p.includes('obstacle')) {
    patch.world = 'obby';
  } else if (p.includes('sky') || p.includes('cloud') || p.includes('island')) {
    patch.world = 'sky';
  } else if (p.includes('city') || p.includes('cyber')) {
    patch.world = 'cyber';
  }

  return patch;
}

function createRobloxFaceTexture(skinHex: string, accentHex: string): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = skinHex;
  ctx.fillRect(0, 0, 256, 256);

  // Eyes
  ctx.fillStyle = '#0f172a';
  ctx.beginPath();
  ctx.roundRect(62, 88, 32, 46, 14);
  ctx.roundRect(162, 88, 32, 46, 14);
  ctx.fill();

  // Eye highlights
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(73, 102, 7, 0, Math.PI * 2);
  ctx.arc(173, 102, 7, 0, Math.PI * 2);
  ctx.fill();

  // Cool eyebrows
  ctx.strokeStyle = '#0f172a';
  ctx.lineWidth = 8;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(56, 72);
  ctx.lineTo(100, 78);
  ctx.moveTo(200, 72);
  ctx.lineTo(156, 78);
  ctx.stroke();

  // Confident smirk
  ctx.strokeStyle = '#0f172a';
  ctx.lineWidth = 9;
  ctx.beginPath();
  ctx.arc(128, 152, 40, 0.2 * Math.PI, 0.8 * Math.PI);
  ctx.stroke();

  // Subtle cheek accent
  ctx.fillStyle = accentHex;
  ctx.globalAlpha = 0.22;
  ctx.beginPath();
  ctx.arc(54, 148, 12, 0, Math.PI * 2);
  ctx.arc(202, 148, 12, 0, Math.PI * 2);
  ctx.fill();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export interface RobloxSceneController {
  renderAt: (progress01: number, elapsedSec: number) => void;
  resize: (width: number, height: number) => void;
  dispose: () => void;
}

export function createRobloxScene(canvas: HTMLCanvasElement, config: RobloxConfig): RobloxSceneController {
  const renderer = new THREE.WebGLRenderer({
    canvas,
    antialias: true,
    preserveDrawingBuffer: true,
    powerPreference: 'high-performance',
  });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.15;

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(48, canvas.width / Math.max(1, canvas.height), 0.1, 120);

  // World Atmosphere
  const worldColors: Record<RobloxConfig['world'], { bg: string; fog: string; floor: string }> = {
    obby: { bg: '#090d1f', fog: '#090d1f', floor: '#131b3a' },
    cyber: { bg: '#070412', fog: '#0b061d', floor: '#0f0a26' },
    lava: { bg: '#160705', fog: '#240b06', floor: '#2b120d' },
    sky: { bg: '#38bdf8', fog: '#7dd3fc', floor: '#22c55e' },
    void: { bg: '#05060c', fog: '#05060c', floor: '#0e111d' },
  };
  const palette = worldColors[config.world];
  scene.background = new THREE.Color(palette.bg);
  scene.fog = new THREE.FogExp2(palette.fog, config.world === 'sky' ? 0.018 : 0.032);

  // Lighting
  const hemi = new THREE.HemisphereLight(
    config.world === 'sky' ? '#ffffff' : '#c4b5fd',
    config.world === 'lava' ? '#fb923c' : '#0f172a',
    config.world === 'sky' ? 1.1 : 0.8
  );
  scene.add(hemi);

  const keyLight = new THREE.DirectionalLight('#ffffff', 1.8);
  keyLight.position.set(5, 10, 7);
  keyLight.castShadow = true;
  keyLight.shadow.mapSize.set(1024, 1024);
  scene.add(keyLight);

  const rimLight = new THREE.PointLight(config.accentColor, 18, 22);
  rimLight.position.set(-4, 4, -4);
  scene.add(rimLight);

  // Build World Props
  const animatedProps: Array<(t: number) => void> = [];

  if (config.world === 'sky') {
    const island = new THREE.Mesh(
      new THREE.BoxGeometry(10, 1.4, 10),
      new THREE.MeshStandardMaterial({ color: '#22c55e', roughness: 0.7 })
    );
    island.position.y = -0.7;
    island.receiveShadow = true;
    scene.add(island);

    const dirt = new THREE.Mesh(
      new THREE.BoxGeometry(9.6, 2.2, 9.6),
      new THREE.MeshStandardMaterial({ color: '#78350f', roughness: 0.9 })
    );
    dirt.position.y = -2.5;
    scene.add(dirt);

    for (let i = 0; i < 6; i++) {
      const cloud = new THREE.Mesh(
        new THREE.BoxGeometry(2.6 + (i % 2), 0.7, 1.5),
        new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.95 })
      );
      const baseX = (i - 2.5) * 4.2;
      cloud.position.set(baseX, 4 + (i % 3) * 1.1, -6 - (i % 2) * 4);
      scene.add(cloud);
      animatedProps.push((t) => {
        cloud.position.x = baseX + Math.sin(t * 0.4 + i) * 0.8;
      });
    }
  } else {
    const floorGeo = new THREE.BoxGeometry(26, 0.5, 26);
    const floorMat = new THREE.MeshStandardMaterial({
      color: palette.floor,
      roughness: config.world === 'lava' ? 0.35 : 0.45,
      metalness: 0.3,
      emissive: config.world === 'lava' ? new THREE.Color('#dc2626') : new THREE.Color('#000000'),
      emissiveIntensity: config.world === 'lava' ? 0.45 : 0,
    });
    const floor = new THREE.Mesh(floorGeo, floorMat);
    floor.position.y = -0.25;
    floor.receiveShadow = true;
    scene.add(floor);

    if (config.world === 'cyber' || config.world === 'obby') {
      const grid = new THREE.GridHelper(26, 26, config.accentColor, '#1e293b');
      grid.position.y = 0.02;
      scene.add(grid);
    }
  }

  // Add floating Roblox-style platforms / pillars
  const pillarCount = config.world === 'void' ? 3 : 7;
  for (let i = 0; i < pillarCount; i++) {
    const angle = (i / pillarCount) * Math.PI * 2;
    const radius = 5.5 + (i % 2) * 2.2;
    const h = config.world === 'cyber' ? 3 + (i % 4) * 2.2 : 0.7;
    const w = config.world === 'cyber' ? 1.5 : 1.9;
    const mesh = new THREE.Mesh(
      new THREE.BoxGeometry(w, h, w),
      new THREE.MeshStandardMaterial({
        color: config.world === 'lava' ? '#1c1917' : '#1e293b',
        emissive: i % 2 === 0 ? new THREE.Color(config.accentColor) : new THREE.Color('#0ea5e9'),
        emissiveIntensity: config.world === 'void' ? 0.35 : 0.22,
        roughness: 0.4,
        metalness: 0.35,
      })
    );
    const baseY = config.world === 'cyber' ? h / 2 : 0.8 + (i % 3) * 0.65;
    mesh.position.set(Math.cos(angle) * radius, baseY, Math.sin(angle) * radius);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    scene.add(mesh);

    if (config.world !== 'cyber') {
      animatedProps.push((t) => {
        mesh.position.y = baseY + Math.sin(t * 1.8 + i) * 0.25;
        mesh.rotation.y = t * 0.3 + i;
      });
    }
  }

  // Glowing studio ring on floor
  const ring = new THREE.Mesh(
    new THREE.TorusGeometry(2.1, 0.05, 12, 48),
    new THREE.MeshStandardMaterial({
      color: config.accentColor,
      emissive: config.accentColor,
      emissiveIntensity: 1.8,
    })
  );
  ring.rotation.x = Math.PI / 2;
  ring.position.y = 0.05;
  scene.add(ring);
  animatedProps.push((t) => {
    const s = 1 + Math.sin(t * 3) * 0.06;
    ring.scale.set(s, s, 1);
  });

  // Build Articulated Blocky Roblox Avatar
  const character = new THREE.Group();
  scene.add(character);

  const skinMat = new THREE.MeshStandardMaterial({ color: config.skinColor, roughness: 0.38, metalness: 0.05 });
  const shirtMat = new THREE.MeshStandardMaterial({ color: config.shirtColor, roughness: 0.45, metalness: 0.1 });
  const pantsMat = new THREE.MeshStandardMaterial({ color: config.pantsColor, roughness: 0.5, metalness: 0.08 });
  const accentMat = new THREE.MeshStandardMaterial({
    color: config.accentColor,
    emissive: config.accentColor,
    emissiveIntensity: 0.9,
    roughness: 0.25,
  });

  const faceTex = createRobloxFaceTexture(config.skinColor, config.accentColor);
  const headMats = [skinMat, skinMat, skinMat, skinMat, new THREE.MeshStandardMaterial({ map: faceTex, roughness: 0.35 }), skinMat];

  const hips = new THREE.Group();
  hips.position.y = 1.5;
  character.add(hips);

  // Torso
  const torso = new THREE.Mesh(new THREE.BoxGeometry(1.15, 1.15, 0.62), shirtMat);
  torso.position.y = 0.58;
  torso.castShadow = true;
  hips.add(torso);

  // Neon chest stripe
  const stripe = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.14, 0.64), accentMat);
  stripe.position.y = 0.62;
  hips.add(stripe);

  // Head
  const headPivot = new THREE.Group();
  headPivot.position.y = 1.2;
  hips.add(headPivot);

  const head = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.72, 0.76), headMats);
  head.position.y = 0.36;
  head.castShadow = true;
  headPivot.add(head);

  // Accessories
  if (config.accessory === 'crown') {
    const crown = new THREE.Mesh(
      new THREE.CylinderGeometry(0.32, 0.4, 0.26, 6),
      new THREE.MeshStandardMaterial({ color: '#facc15', emissive: '#ca8a04', emissiveIntensity: 0.45, metalness: 0.7, roughness: 0.2 })
    );
    crown.position.y = 0.82;
    headPivot.add(crown);
  } else if (config.accessory === 'visor') {
    const visor = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.2, 0.24), accentMat);
    visor.position.set(0, 0.42, 0.34);
    headPivot.add(visor);
  }

  // Arms (pivoted at shoulders)
  const leftArmPivot = new THREE.Group();
  leftArmPivot.position.set(-0.84, 1.1, 0);
  hips.add(leftArmPivot);
  const leftArm = new THREE.Mesh(new THREE.BoxGeometry(0.46, 1.1, 0.48), skinMat);
  leftArm.position.y = -0.45;
  leftArm.castShadow = true;
  leftArmPivot.add(leftArm);
  const leftSleeve = new THREE.Mesh(new THREE.BoxGeometry(0.49, 0.42, 0.51), shirtMat);
  leftSleeve.position.y = -0.14;
  leftArmPivot.add(leftSleeve);

  const rightArmPivot = new THREE.Group();
  rightArmPivot.position.set(0.84, 1.1, 0);
  hips.add(rightArmPivot);
  const rightArm = new THREE.Mesh(new THREE.BoxGeometry(0.46, 1.1, 0.48), skinMat);
  rightArm.position.y = -0.45;
  rightArm.castShadow = true;
  rightArmPivot.add(rightArm);
  const rightSleeve = new THREE.Mesh(new THREE.BoxGeometry(0.49, 0.42, 0.51), shirtMat);
  rightSleeve.position.y = -0.14;
  rightArmPivot.add(rightSleeve);

  if (config.accessory === 'sword') {
    const hilt = new THREE.Mesh(
      new THREE.BoxGeometry(0.14, 0.4, 0.14),
      new THREE.MeshStandardMaterial({ color: '#1e293b', metalness: 0.8 })
    );
    hilt.position.set(0, -1.0, 0.25);
    hilt.rotation.x = Math.PI / 2;
    rightArmPivot.add(hilt);

    const blade = new THREE.Mesh(new THREE.BoxGeometry(0.1, 1.55, 0.22), accentMat);
    blade.position.set(0, -1.0, 1.1);
    blade.rotation.x = Math.PI / 2;
    rightArmPivot.add(blade);
  }

  // Legs (pivoted at hips)
  const leftLegPivot = new THREE.Group();
  leftLegPivot.position.set(-0.3, 0, 0);
  hips.add(leftLegPivot);
  const leftLeg = new THREE.Mesh(new THREE.BoxGeometry(0.52, 1.45, 0.54), pantsMat);
  leftLeg.position.y = -0.74;
  leftLeg.castShadow = true;
  leftLegPivot.add(leftLeg);

  const rightLegPivot = new THREE.Group();
  rightLegPivot.position.set(0.3, 0, 0);
  hips.add(rightLegPivot);
  const rightLeg = new THREE.Mesh(new THREE.BoxGeometry(0.52, 1.45, 0.54), pantsMat);
  rightLeg.position.y = -0.74;
  rightLeg.castShadow = true;
  rightLegPivot.add(rightLeg);

  const resize = (width: number, height: number) => {
    renderer.setSize(width, height, false);
    camera.aspect = width / Math.max(1, height);
    camera.updateProjectionMatrix();
  };
  resize(canvas.width, canvas.height);

  const renderAt = (progress01: number, elapsedSec: number) => {
    const t = elapsedSec;
    animatedProps.forEach((fn) => fn(t));

    // Reset transforms
    hips.position.set(0, 1.5, 0);
    hips.rotation.set(0, 0, 0);
    headPivot.rotation.set(0, 0, 0);
    leftArmPivot.rotation.set(0, 0, 0);
    rightArmPivot.rotation.set(0, 0, 0);
    leftLegPivot.rotation.set(0, 0, 0);
    rightLegPivot.rotation.set(0, 0, 0);

    switch (config.action) {
      case 'dance': {
        const beat = t * 6.5;
        hips.position.y = 1.5 + Math.abs(Math.sin(beat)) * 0.28;
        hips.rotation.y = Math.sin(t * 2.2) * 0.55;
        hips.rotation.z = Math.sin(beat * 0.5) * 0.1;
        headPivot.rotation.z = Math.sin(beat) * 0.14;
        leftArmPivot.rotation.x = -Math.PI * 0.65 + Math.sin(beat) * 0.45;
        leftArmPivot.rotation.z = -0.35;
        rightArmPivot.rotation.x = -Math.PI * 0.65 - Math.sin(beat) * 0.45;
        rightArmPivot.rotation.z = 0.35;
        leftLegPivot.rotation.x = Math.sin(beat) * 0.45;
        rightLegPivot.rotation.x = -Math.sin(beat) * 0.45;
        break;
      }
      case 'parkour': {
        const cycle = t * 7.5;
        const jumpArc = Math.max(0, Math.sin(t * 2.6)) * 1.45;
        hips.position.y = 1.5 + jumpArc;
        hips.position.z = Math.sin(t * 1.3) * 1.2;
        hips.rotation.x = jumpArc > 0.2 ? 0.22 : 0.12;
        leftArmPivot.rotation.x = Math.sin(cycle) * 1.1;
        rightArmPivot.rotation.x = -Math.sin(cycle) * 1.1;
        leftLegPivot.rotation.x = -Math.sin(cycle) * 0.95;
        rightLegPivot.rotation.x = Math.sin(cycle) * 0.95;
        break;
      }
      case 'sword': {
        const slash = (t * 2.4) % (Math.PI * 2);
        hips.position.y = 1.5 + Math.abs(Math.sin(t * 4)) * 0.14;
        hips.rotation.y = Math.sin(slash) * 0.7;
        rightArmPivot.rotation.x = -1.35 + Math.sin(slash * 2) * 1.25;
        rightArmPivot.rotation.z = 0.4 + Math.cos(slash * 2) * 0.5;
        leftArmPivot.rotation.x = -0.5;
        leftArmPivot.rotation.z = -0.4;
        leftLegPivot.rotation.x = -0.35;
        rightLegPivot.rotation.x = 0.35;
        break;
      }
      case 'backflip': {
        const p = (t * 0.7) % 1;
        const air = Math.sin(p * Math.PI);
        hips.position.y = 1.5 + air * 2.1;
        hips.rotation.x = p > 0.15 && p < 0.85 ? -((p - 0.15) / 0.7) * Math.PI * 2 : 0.15;
        leftArmPivot.rotation.x = -air * 2.4;
        rightArmPivot.rotation.x = -air * 2.4;
        leftLegPivot.rotation.x = air * 0.9;
        rightLegPivot.rotation.x = air * 0.9;
        break;
      }
      case 'boss': {
        hips.position.y = 2.05 + Math.sin(t * 2.5) * 0.25;
        hips.rotation.y = t * 0.5;
        leftArmPivot.rotation.z = -0.9 - Math.sin(t * 3) * 0.2;
        rightArmPivot.rotation.z = 0.9 + Math.sin(t * 3) * 0.2;
        leftArmPivot.rotation.x = -0.4;
        rightArmPivot.rotation.x = -0.4;
        leftLegPivot.rotation.x = 0.25;
        rightLegPivot.rotation.x = -0.15;
        break;
      }
      case 'walk':
      default: {
        const w = t * 5.5;
        hips.position.y = 1.5 + Math.abs(Math.sin(w)) * 0.09;
        leftArmPivot.rotation.x = Math.sin(w) * 0.75;
        rightArmPivot.rotation.x = -Math.sin(w) * 0.75;
        leftLegPivot.rotation.x = -Math.sin(w) * 0.7;
        rightLegPivot.rotation.x = Math.sin(w) * 0.7;
        break;
      }
    }

    // Camera choreography
    const target = new THREE.Vector3(0, hips.position.y + 0.55, hips.position.z);
    if (config.camera === 'orbit') {
      const ang = progress01 * Math.PI * 2 + 0.5;
      camera.position.set(Math.sin(ang) * 6.2, 3.6 + Math.sin(t) * 0.35, Math.cos(ang) * 6.2);
    } else if (config.camera === 'follow') {
      camera.position.set(2.4 + Math.sin(t * 0.8) * 1.1, 3.1, 5.4 + hips.position.z);
    } else if (config.camera === 'zoom') {
      const dist = 7.4 - progress01 * 3.1;
      camera.position.set(Math.sin(t * 0.6) * 2.0, 2.9, dist);
    } else {
      // hero low-angle
      camera.position.set(Math.sin(t * 0.7) * 2.6, 1.35, 5.0);
    }
    camera.lookAt(target);

    renderer.render(scene, camera);
  };

  const dispose = () => {
    faceTex.dispose();
    renderer.dispose();
  };

  return { renderAt, resize, dispose };
}
