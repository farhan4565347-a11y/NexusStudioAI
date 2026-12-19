import type { StickmanConfig } from '../types/studio';

interface JointPose {
  x: number;
  y: number;
  torsoAngle: number; // radians, 0 = upright
  headTilt: number;
  leftShoulder: number;
  leftElbow: number;
  rightShoulder: number;
  rightElbow: number;
  leftHip: number;
  leftKnee: number;
  rightHip: number;
  rightKnee: number;
  scale?: number;
  hasSword?: boolean;
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

function easeInOut(t: number): number {
  return t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
}

function drawStickman(
  ctx: CanvasRenderingContext2D,
  pose: JointPose,
  color: string,
  glowColor: string,
  alpha: number,
  isLightBg: boolean
) {
  ctx.save();
  ctx.globalAlpha = alpha;
  const s = pose.scale ?? 1;
  const torsoLen = 46 * s;
  const upperArm = 26 * s;
  const lowerArm = 24 * s;
  const upperLeg = 30 * s;
  const lowerLeg = 28 * s;
  const headR = 14 * s;

  const hipX = pose.x;
  const hipY = pose.y;
  const neckX = hipX + Math.sin(pose.torsoAngle) * torsoLen;
  const neckY = hipY - Math.cos(pose.torsoAngle) * torsoLen;
  const headX = neckX + Math.sin(pose.torsoAngle + pose.headTilt) * (headR + 4 * s);
  const headY = neckY - Math.cos(pose.torsoAngle + pose.headTilt) * (headR + 4 * s);

  const limb = (
    sx: number,
    sy: number,
    a1: number,
    l1: number,
    a2: number,
    l2: number,
    drawBlade = false
  ) => {
    const mx = sx + Math.sin(a1) * l1;
    const my = sy + Math.cos(a1) * l1;
    const ex = mx + Math.sin(a1 + a2) * l2;
    const ey = my + Math.cos(a1 + a2) * l2;

    ctx.beginPath();
    ctx.moveTo(sx, sy);
    ctx.lineTo(mx, my);
    ctx.lineTo(ex, ey);
    ctx.stroke();

    // Joint dot
    ctx.beginPath();
    ctx.arc(ex, ey, 3.2 * s, 0, Math.PI * 2);
    ctx.fill();

    if (drawBlade) {
      ctx.save();
      const bladeAngle = a1 + a2 - 0.2;
      const bx = ex + Math.sin(bladeAngle) * 44 * s;
      const by = ey + Math.cos(bladeAngle) * 44 * s;
      ctx.strokeStyle = glowColor;
      ctx.lineWidth = 4.2 * s;
      ctx.shadowBlur = isLightBg ? 4 : 18;
      ctx.shadowColor = glowColor;
      ctx.beginPath();
      ctx.moveTo(ex, ey);
      ctx.lineTo(bx, by);
      ctx.stroke();
      ctx.restore();
    }
  };

  ctx.strokeStyle = color;
  ctx.fillStyle = color;
  ctx.lineWidth = 5.2 * s;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.shadowColor = glowColor;
  ctx.shadowBlur = isLightBg ? 0 : 14;

  // Back limbs slightly dimmer
  ctx.save();
  ctx.globalAlpha = alpha * 0.78;
  limb(hipX, hipY, pose.leftHip, upperLeg, pose.leftKnee, lowerLeg);
  limb(neckX, neckY, pose.leftShoulder, upperArm, pose.leftElbow, lowerArm);
  ctx.restore();

  // Torso
  ctx.beginPath();
  ctx.moveTo(hipX, hipY);
  ctx.lineTo(neckX, neckY);
  ctx.stroke();

  // Head
  ctx.beginPath();
  ctx.arc(headX, headY, headR, 0, Math.PI * 2);
  ctx.fill();

  // Cool glowing eye slit
  ctx.save();
  ctx.fillStyle = isLightBg ? '#ffffff' : glowColor;
  ctx.shadowBlur = 8;
  ctx.fillRect(headX + 2 * s, headY - 3 * s, 7 * s, 3 * s);
  ctx.restore();

  // Front limbs
  limb(hipX, hipY, pose.rightHip, upperLeg, pose.rightKnee, lowerLeg);
  limb(neckX, neckY, pose.rightShoulder, upperArm, pose.rightElbow, lowerArm, pose.hasSword);

  ctx.restore();
}

function drawShockwave(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, color: string, alpha: number) {
  if (r <= 0 || alpha <= 0) return;
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.strokeStyle = color;
  ctx.lineWidth = 3.5;
  ctx.shadowBlur = 16;
  ctx.shadowColor = color;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();
}

function drawLightning(ctx: CanvasRenderingContext2D, x1: number, y1: number, x2: number, y2: number, color: string, seed: number) {
  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineWidth = 2.4;
  ctx.shadowBlur = 14;
  ctx.shadowColor = color;
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  const steps = 6;
  for (let i = 1; i < steps; i++) {
    const t = i / steps;
    const jitter = Math.sin(seed * 19.3 + i * 7.1) * 18;
    ctx.lineTo(lerp(x1, x2, t) + jitter, lerp(y1, y2, t) + Math.cos(seed + i * 5) * 10);
  }
  ctx.lineTo(x2, y2);
  ctx.stroke();
  ctx.restore();
}

export function parseStickmanPrompt(prompt: string): Partial<StickmanConfig> {
  const p = prompt.toLowerCase();
  const patch: Partial<StickmanConfig> = {};
  if (p.includes('fight') || p.includes('duel') || p.includes('vs') || p.includes('sword')) {
    patch.scene = 'duel';
  } else if (p.includes('parkour') || p.includes('run') || p.includes('jump')) {
    patch.scene = 'parkour';
  } else if (p.includes('power') || p.includes('saiyan') || p.includes('lightning') || p.includes('aura')) {
    patch.scene = 'powerup';
  } else if (p.includes('motion') || p.includes('explainer') || p.includes('text') || p.includes('ui')) {
    patch.scene = 'motion';
  }
  return patch;
}

export function renderStickmanFrame(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  config: StickmanConfig,
  progress: number,
  elapsedSec: number
): void {
  const isSketch = config.theme === 'sketch_paper';
  const groundY = h * 0.78;
  const t = elapsedSec;

  // 1. Background
  if (config.theme === 'sketch_paper') {
    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.25)';
    ctx.lineWidth = 1;
    for (let x = 0; x < w; x += 36) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, h);
      ctx.stroke();
    }
    for (let y = 0; y < h; y += 36) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(w, y);
      ctx.stroke();
    }
  } else if (config.theme === 'sunset_studio') {
    const g = ctx.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, '#1e1b4b');
    g.addColorStop(0.55, '#4c1d95');
    g.addColorStop(1, '#090d16');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
  } else {
    const g = ctx.createRadialGradient(w * 0.5, h * 0.42, 20, w * 0.5, h * 0.5, Math.max(w, h) * 0.8);
    g.addColorStop(0, config.theme === 'cyber_grid' ? '#131836' : '#111322');
    g.addColorStop(1, '#05060b');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);

    // Perspective / Motion Grid
    ctx.strokeStyle = config.theme === 'cyber_grid' ? 'rgba(56, 189, 248, 0.14)' : 'rgba(139, 92, 246, 0.1)';
    ctx.lineWidth = 1;
    const offset = (t * 48) % 44;
    for (let x = -44; x < w + 44; x += 44) {
      ctx.beginPath();
      ctx.moveTo(x + offset * 0.5, 0);
      ctx.lineTo(x + offset * 0.5, h);
      ctx.stroke();
    }
    for (let y = 0; y < h; y += 44) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(w, y);
      ctx.stroke();
    }
  }

  // Determine effective scene
  const effectiveScene =
    config.scene === 'custom'
      ? config.prompt.toLowerCase().includes('parkour')
        ? 'parkour'
        : config.prompt.toLowerCase().includes('power')
        ? 'powerup'
        : config.prompt.toLowerCase().includes('motion')
        ? 'motion'
        : 'duel'
      : config.scene;

  // Camera shake on impact moments
  let shakeX = 0;
  let shakeY = 0;
  if (effectiveScene === 'duel') {
    const clashPhase = Math.abs(Math.sin(t * 2.6));
    if (clashPhase > 0.94) {
      shakeX = Math.sin(t * 85) * 6;
      shakeY = Math.cos(t * 73) * 5;
    }
  } else if (effectiveScene === 'powerup' && progress > 0.45) {
    shakeX = Math.sin(t * 70) * 3.5;
    shakeY = Math.cos(t * 64) * 3.5;
  }

  ctx.save();
  ctx.translate(shakeX, shakeY);

  // Ground line
  ctx.strokeStyle = isSketch ? '#334155' : 'rgba(255,255,255,0.22)';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(0, groundY);
  ctx.lineTo(w, groundY);
  ctx.stroke();

  // Floating particles
  if (config.showParticles) {
    for (let i = 0; i < 24; i++) {
      const px = ((i * 97 + t * (28 + (i % 4) * 14)) % (w + 40)) - 20;
      const py = (i * 61 + Math.sin(t * 2 + i) * 26) % groundY;
      ctx.fillStyle = i % 2 === 0 ? config.primaryColor : config.secondaryColor;
      ctx.globalAlpha = 0.25 + (i % 3) * 0.18;
      ctx.beginPath();
      ctx.arc(px, py, 1.5 + (i % 3), 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  // Scene Choreography
  if (effectiveScene === 'duel') {
    const clash = (t * 0.85) % 1;
    const dist = Math.abs(Math.cos(clash * Math.PI)) * (w * 0.22) + 42;
    const cx = w * 0.5;

    const makeFighter = (xPos: number, dir: 1 | -1, phaseOffset: number, sword: boolean): JointPose => {
      const swing = Math.sin(t * 9 + phaseOffset);
      const jump = Math.max(0, Math.sin(t * 4.5 + phaseOffset)) * 42;
      return {
        x: xPos,
        y: groundY - 56 - jump,
        torsoAngle: dir * 0.28 + swing * 0.12,
        headTilt: dir * 0.1,
        leftShoulder: -dir * 0.7 + swing * 0.35,
        leftElbow: -dir * 0.8,
        rightShoulder: dir * (1.1 + swing * 0.9),
        rightElbow: dir * 0.45,
        leftHip: -dir * 0.45 - swing * 0.2,
        leftKnee: dir * 0.4,
        rightHip: dir * 0.55 + swing * 0.2,
        rightKnee: dir * 0.35,
        scale: Math.min(w, h) / 420,
        hasSword: sword,
      };
    };

    const p1 = makeFighter(cx - dist, 1, 0, true);
    const p2 = makeFighter(cx + dist, -1, 1.4, true);

    if (config.showTrails) {
      drawStickman(ctx, { ...p1, x: p1.x - 16 }, config.primaryColor, config.primaryColor, 0.2, isSketch);
      drawStickman(ctx, { ...p2, x: p2.x + 16 }, config.secondaryColor, config.secondaryColor, 0.2, isSketch);
    }

    drawStickman(ctx, p1, isSketch ? '#0f172a' : '#f8fafc', config.primaryColor, 1, isSketch);
    drawStickman(ctx, p2, isSketch ? '#1e293b' : '#f8fafc', config.secondaryColor, 1, isSketch);

    if (dist < 64) {
      const ringR = ((64 - dist) / 22) * 85;
      drawShockwave(ctx, cx, groundY - 95, ringR, config.primaryColor, 0.85);
      drawLightning(ctx, cx - 35, groundY - 120, cx + 35, groundY - 75, '#facc15', t * 12);
    }
  } else if (effectiveScene === 'parkour') {
    const scroll = (t * 210) % (w + 180);
    // Platforms & obstacles
    for (let i = 0; i < 4; i++) {
      const ox = ((i * 220 - scroll + w * 2) % (w + 220)) - 110;
      const oh = 36 + (i % 2) * 32;
      ctx.fillStyle = isSketch ? '#cbd5e1' : 'rgba(30, 41, 59, 0.85)';
      ctx.strokeStyle = i % 2 === 0 ? config.primaryColor : config.secondaryColor;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(ox, groundY - oh, 78, oh, 8);
      ctx.fill();
      ctx.stroke();
    }

    const cycle = t * 9.5;
    const vaultJump = Math.abs(Math.sin(t * 2.8)) * 95;
    const runner: JointPose = {
      x: w * 0.36,
      y: groundY - 56 - vaultJump,
      torsoAngle: 0.35 + (vaultJump > 50 ? 0.45 : 0),
      headTilt: -0.1,
      leftShoulder: Math.sin(cycle) * 1.1,
      leftElbow: 0.65,
      rightShoulder: -Math.sin(cycle) * 1.1,
      rightElbow: 0.65,
      leftHip: -Math.sin(cycle) * 0.95,
      leftKnee: 0.55,
      rightHip: Math.sin(cycle) * 0.95,
      rightKnee: 0.55,
      scale: Math.min(w, h) / 420,
    };

    if (config.showTrails) {
      for (let g = 1; g <= 3; g++) {
        drawStickman(
          ctx,
          { ...runner, x: runner.x - g * 18, y: runner.y + g * 4 },
          config.primaryColor,
          config.primaryColor,
          0.26 - g * 0.07,
          isSketch
        );
      }
    }
    drawStickman(ctx, runner, isSketch ? '#0f172a' : '#ffffff', config.primaryColor, 1, isSketch);
  } else if (effectiveScene === 'powerup') {
    const cx = w * 0.5;
    const charge = easeInOut(Math.min(1, progress * 1.4));
    const floatY = charge > 0.5 ? (charge - 0.5) * 45 : 0;

    // Aura flame circles
    for (let i = 0; i < 4; i++) {
      const r = 36 + i * 24 + Math.sin(t * 10 + i) * 8;
      drawShockwave(ctx, cx, groundY - 82 - floatY, r * charge, config.primaryColor, 0.35 - i * 0.06);
    }

    // Lightning bolts around character
    if (charge > 0.25) {
      for (let i = 0; i < 4; i++) {
        const ang = t * 4 + (i * Math.PI) / 2;
        drawLightning(
          ctx,
          cx + Math.cos(ang) * 28,
          groundY - 90 - floatY,
          cx + Math.cos(ang + 0.5) * 105,
          groundY - 140 - floatY + Math.sin(ang) * 45,
          i % 2 === 0 ? config.primaryColor : '#facc15',
          t * 10 + i
        );
      }
    }

    const hero: JointPose = {
      x: cx,
      y: groundY - 58 - floatY,
      torsoAngle: -0.1,
      headTilt: -0.25,
      leftShoulder: -1.1 - Math.sin(t * 12) * 0.15,
      leftElbow: -0.85,
      rightShoulder: 1.1 + Math.sin(t * 12) * 0.15,
      rightElbow: 0.85,
      leftHip: -0.35,
      leftKnee: 0.25,
      rightHip: 0.35,
      rightKnee: 0.25,
      scale: Math.min(w, h) / 400,
    };
    drawStickman(ctx, hero, isSketch ? '#0f172a' : '#ffffff', config.primaryColor, 1, isSketch);
  } else {
    // 'motion' — Kinetic Motion Graphics + Stickman Presenter
    const slideIn = easeInOut(Math.min(1, progress * 2.2));
    const cardW = Math.min(260, w * 0.42);
    const cardH = 128;
    const cardX = lerp(w + 40, w * 0.5 - cardW * 0.15, slideIn);
    const cardY = h * 0.24 + Math.sin(t * 2) * 6;

    // Animated morphing accent ring behind card
    ctx.save();
    ctx.strokeStyle = config.secondaryColor;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(w * 0.72, h * 0.36, 68 + Math.sin(t * 3) * 8, t, t + Math.PI * 1.45);
    ctx.stroke();
    ctx.restore();

    // Floating Glass Bento Card
    ctx.save();
    ctx.fillStyle = isSketch ? 'rgba(255,255,255,0.92)' : 'rgba(15, 23, 42, 0.84)';
    ctx.strokeStyle = config.primaryColor;
    ctx.lineWidth = 2;
    ctx.shadowBlur = isSketch ? 12 : 24;
    ctx.shadowColor = 'rgba(0,0,0,0.45)';
    ctx.beginPath();
    ctx.roundRect(cardX, cardY, cardW, cardH, 16);
    ctx.fill();
    ctx.stroke();

    // Animated progress bars inside card
    for (let b = 0; b < 3; b++) {
      const bw = (cardW - 36) * (0.45 + 0.45 * Math.abs(Math.sin(t * 1.6 + b)));
      ctx.fillStyle = b === 0 ? config.primaryColor : b === 1 ? config.secondaryColor : '#38bdf8';
      ctx.beginPath();
      ctx.roundRect(cardX + 18, cardY + 28 + b * 28, bw, 12, 6);
      ctx.fill();
    }
    ctx.restore();

    // Stickman mascot gesturing toward the card
    const presenter: JointPose = {
      x: w * 0.24,
      y: groundY - 56,
      torsoAngle: 0.14,
      headTilt: -0.05,
      leftShoulder: -0.5,
      leftElbow: 0.35,
      rightShoulder: 1.55 + Math.sin(t * 4) * 0.2,
      rightElbow: 0.2,
      leftHip: -0.22,
      leftKnee: 0.1,
      rightHip: 0.25,
      rightKnee: 0.1,
      scale: Math.min(w, h) / 410,
    };
    drawStickman(ctx, presenter, isSketch ? '#0f172a' : '#f8fafc', config.primaryColor, 1, isSketch);
  }

  // Kinetic Title / Headline Banner
  const titleText = (config.headline || config.prompt || 'NEXUS MOTION STUDIO').trim();
  if (titleText) {
    const titleAlpha = Math.min(1, progress * 3.5);
    ctx.save();
    ctx.globalAlpha = titleAlpha;
    ctx.font = `800 ${Math.max(18, Math.round(w * 0.036))}px Inter, sans-serif`;
    ctx.textAlign = 'center';
    ctx.fillStyle = isSketch ? '#0f172a' : '#f8fafc';
    ctx.shadowColor = config.primaryColor;
    ctx.shadowBlur = isSketch ? 0 : 12;
    ctx.fillText(titleText.slice(0, 38).toUpperCase(), w * 0.5, h * 0.13);
    ctx.restore();
  }

  ctx.restore();

  // Bottom progress accent line
  ctx.fillStyle = config.primaryColor;
  ctx.fillRect(0, h - 4, w * progress, 4);
}
