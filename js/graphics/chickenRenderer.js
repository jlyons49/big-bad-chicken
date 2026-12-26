/**
 * Big Bad Chicken 2.5D - Expressive 3/4 Illustrated Chicken & Skin Renderer
 * Renders both the Hero Player Chicken (all 9 breeds) and Rival AI Chickens,
 * plus live animated portraits for the Menu & Coop Shop.
 */

const INK = '#1e1b2e';

export function drawChicken(ctx, entity, time, isPlayer = false) {
  const s = entity.size;
  const skin = entity.skin || null;
  const colors = skin
    ? skin.colors
    : {
        body: entity.bodyColor || '#ffffff',
        belly: '#f8fafc',
        shadow: '#cbd5e1',
        wing: '#e2e8f0',
        comb: '#ef4444',
        combShade: '#b91c1c',
        beak: '#f59e0b',
        beakShade: '#d97706',
        eyes: '#1e1b2e',
        legs: '#f97316',
        aura: null,
      };

  const facing = entity.facing || (Math.cos(entity.angle || 0) >= 0 ? 1 : -1);
  const hopOffset = entity.hopZ || (entity.isMoving ? Math.abs(Math.sin(entity.walkCycle || 0)) * s * 0.12 : 0);
  const pulseScale = isPlayer ? 1.0 + (entity.growPulse || 0) * 0.12 : 1.0;
  const squashX = (entity.squashX || 1.0) * pulseScale;
  const squashY = (entity.squashY || 1.0) * pulseScale;
  const lw = Math.max(1.8, s * 0.085);

  ctx.save();
  ctx.translate(entity.x, entity.y);

  // Ground shadow (shrinks when hopping/airborne)
  const shScale = Math.max(0.55, 1.0 - hopOffset / (s * 1.8));
  ctx.fillStyle = 'rgba(15, 23, 42, 0.28)';
  ctx.beginPath();
  ctx.ellipse(0, s * 0.56, s * 0.88 * shScale, s * 0.34 * shScale, 0, 0, Math.PI * 2);
  ctx.fill();

  // Skin aura / Feast Frenzy halo under body
  if (isPlayer && (colors.aura || entity.isFrenzied)) {
    const auraColor = entity.isFrenzied ? '#facc15' : colors.aura;
    const auraR = s * (entity.isFrenzied ? 1.55 : 1.32) * (1 + Math.sin(time * 8) * 0.06);
    const g = ctx.createRadialGradient(0, 0, s * 0.25, 0, 0, auraR);
    g.addColorStop(0, auraColor);
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.save();
    ctx.globalAlpha = entity.isFrenzied ? 0.52 : 0.3;
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(0, 0, auraR, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // Lift & orient in 3/4 space
  ctx.translate(0, -hopOffset);
  ctx.scale(facing * squashX, squashY);
  ctx.rotate(entity.tilt || 0);

  // Cosmic orbiting planets behind/around chicken
  if (skin && skin.id === 'cosmic') {
    for (let p = 0; p < 2; p++) {
      const a = time * 2.4 + p * Math.PI;
      const px = Math.cos(a) * s * 1.25;
      const py = Math.sin(a) * s * 0.55 - s * 0.1;
      ctx.fillStyle = p === 0 ? '#38bdf8' : '#f472b6';
      ctx.strokeStyle = INK;
      ctx.lineWidth = lw * 0.65;
      ctx.beginPath();
      ctx.arc(px, py, s * 0.16, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
  }

  // Cyber jetpack thrusters
  if (skin && skin.id === 'cyber' && isPlayer && (entity.isDashing || entity.lungeTimer > 0)) {
    ctx.fillStyle = '#00f0ff';
    ctx.beginPath();
    ctx.moveTo(-s * 0.72, -s * 0.1);
    ctx.lineTo(-s * 1.55 - Math.sin(time * 40) * s * 0.25, -s * 0.05);
    ctx.lineTo(-s * 0.72, s * 0.18);
    ctx.closePath();
    ctx.fill();
  }

  // 1. Strutting Legs & Claws
  const legPhase = entity.walkCycle || 0;
  const legSwing = entity.isMoving ? Math.sin(legPhase) * s * 0.26 : 0;
  ctx.strokeStyle = INK;
  ctx.lineWidth = lw * 1.45;
  ctx.lineCap = 'round';
  for (const [lx, swing] of [[-s * 0.22, legSwing], [s * 0.14, -legSwing]]) {
    ctx.beginPath();
    ctx.moveTo(lx, s * 0.35);
    ctx.lineTo(lx + swing, s * 0.72);
    ctx.lineTo(lx + swing + s * 0.18, s * 0.74);
    ctx.stroke();
    ctx.strokeStyle = colors.legs;
    ctx.lineWidth = lw * 0.75;
    ctx.stroke();
    ctx.strokeStyle = INK;
    ctx.lineWidth = lw * 1.45;
  }

  // 2. Tail Feathers (or Dino Tail for T-Rex!)
  ctx.save();
  ctx.translate(-s * 0.65, -s * 0.08);
  ctx.rotate(-(entity.tailLag || 0));
  if (skin && skin.id === 'trex') {
    ctx.beginPath();
    ctx.moveTo(0, -s * 0.22);
    ctx.quadraticCurveTo(-s * 0.85, -s * 0.05, -s * 0.95, s * 0.26);
    ctx.quadraticCurveTo(-s * 0.45, s * 0.34, 0, s * 0.26);
    ctx.closePath();
    ctx.fillStyle = colors.body;
    ctx.fill();
    ctx.strokeStyle = INK;
    ctx.lineWidth = lw;
    ctx.stroke();
  } else {
    for (const [ang, len, col] of [[-0.45, 0.7, colors.comb], [-0.1, 0.78, colors.combShade || colors.comb], [0.28, 0.62, colors.comb]]) {
      ctx.save();
      ctx.rotate(ang);
      ctx.beginPath();
      ctx.ellipse(-s * len * 0.42, 0, s * len * 0.48, s * 0.2, 0, 0, Math.PI * 2);
      ctx.fillStyle = col;
      ctx.fill();
      ctx.strokeStyle = INK;
      ctx.lineWidth = lw * 0.85;
      ctx.stroke();
      ctx.restore();
    }
  }
  ctx.restore();

  // 3. Plump Cel-Shaded Body + Gulp Bulge
  const bulge = 1 + (entity.eatBulge || 0) * 0.14;
  ctx.beginPath();
  ctx.ellipse(0, 0, s * 0.86 * bulge, s * 0.76 * bulge, 0, 0, Math.PI * 2);
  ctx.fillStyle = colors.body;
  ctx.fill();

  // Belly highlight & bottom cel-shade
  ctx.save();
  ctx.clip();
  ctx.fillStyle = colors.shadow || 'rgba(0,0,0,0.08)';
  ctx.beginPath();
  ctx.ellipse(-s * 0.08, s * 0.45, s * 0.9, s * 0.45, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = colors.belly || 'rgba(255,255,255,0.4)';
  ctx.beginPath();
  ctx.ellipse(s * 0.2, -s * 0.26, s * 0.55, s * 0.36, -0.2, 0, Math.PI * 2);
  ctx.fill();

  // Lava glowing magma cracks
  if (skin && skin.id === 'lava') {
    ctx.strokeStyle = '#fde047';
    ctx.lineWidth = lw * 0.65;
    ctx.beginPath();
    ctx.moveTo(-s * 0.45, -s * 0.2);
    ctx.lineTo(-s * 0.15, s * 0.05);
    ctx.lineTo(-s * 0.3, s * 0.32);
    ctx.stroke();
  }
  ctx.restore();

  // Outer Body Ink Outline
  ctx.beginPath();
  ctx.ellipse(0, 0, s * 0.86 * bulge, s * 0.76 * bulge, 0, 0, Math.PI * 2);
  ctx.strokeStyle = INK;
  ctx.lineWidth = lw;
  ctx.stroke();

  // 4. Red Scalloped Comb (or T-Rex Spikes)
  ctx.save();
  ctx.translate(s * 0.12, -s * 0.72);
  ctx.rotate(-(entity.combLag || 0));
  ctx.fillStyle = colors.comb;
  ctx.strokeStyle = INK;
  ctx.lineWidth = lw * 0.9;
  if (skin && skin.id === 'trex') {
    ctx.beginPath();
    ctx.moveTo(-s * 0.48, s * 0.12);
    ctx.lineTo(-s * 0.34, -s * 0.28);
    ctx.lineTo(-s * 0.14, s * 0.05);
    ctx.lineTo(0, -s * 0.34);
    ctx.lineTo(s * 0.18, s * 0.06);
    ctx.lineTo(s * 0.34, -s * 0.22);
    ctx.lineTo(s * 0.44, s * 0.15);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else {
    ctx.beginPath();
    ctx.arc(-s * 0.24, s * 0.04, s * 0.2, Math.PI * 0.85, Math.PI * 2.1);
    ctx.arc(0, -s * 0.06, s * 0.25, Math.PI * 0.9, Math.PI * 2.1);
    ctx.arc(s * 0.24, s * 0.06, s * 0.19, Math.PI * 0.95, Math.PI * 2.15);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }
  ctx.restore();

  // 5. Golden Crown for Golden Nugget
  if (skin && skin.id === 'golden') {
    ctx.fillStyle = '#fde047';
    ctx.strokeStyle = INK;
    ctx.lineWidth = lw * 0.85;
    ctx.beginPath();
    ctx.moveTo(-s * 0.16, -s * 0.82);
    ctx.lineTo(-s * 0.22, -s * 1.18);
    ctx.lineTo(0, -s * 0.98);
    ctx.lineTo(s * 0.18, -s * 1.24);
    ctx.lineTo(s * 0.36, -s * 0.96);
    ctx.lineTo(s * 0.44, -s * 0.78);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }

  // 6. Hinged Two-Part Snapping Beak + Red Wattle
  const gap = (entity.beakOpen || 0) * s * 0.24;
  // Wattle under beak
  ctx.beginPath();
  ctx.ellipse(s * 0.66, s * 0.22, s * 0.14, s * 0.22, 0.15, 0, Math.PI * 2);
  ctx.fillStyle = colors.comb;
  ctx.fill();
  ctx.strokeStyle = INK;
  ctx.lineWidth = lw * 0.85;
  ctx.stroke();

  if (gap > s * 0.03) {
    // Open gullet interior
    ctx.beginPath();
    ctx.moveTo(s * 0.68, -gap * 0.65);
    ctx.lineTo(s * 1.12, 0);
    ctx.lineTo(s * 0.68, gap * 0.8);
    ctx.closePath();
    ctx.fillStyle = '#991b1b';
    ctx.fill();
  }

  // Upper beak
  ctx.beginPath();
  ctx.moveTo(s * 0.65, -s * 0.22);
  ctx.quadraticCurveTo(s * 1.12, -s * 0.14 - gap * 0.4, s * 1.28, -gap * 0.55);
  ctx.lineTo(s * 0.66, -gap * 0.15);
  ctx.closePath();
  ctx.fillStyle = colors.beak;
  ctx.fill();
  ctx.stroke();

  // Lower beak
  ctx.beginPath();
  ctx.moveTo(s * 0.66, gap * 0.15);
  ctx.lineTo(s * 1.15, gap * 0.55);
  ctx.quadraticCurveTo(s * 0.95, s * 0.18 + gap * 0.3, s * 0.64, s * 0.15);
  ctx.closePath();
  ctx.fillStyle = colors.beakShade || colors.beak;
  ctx.fill();
  ctx.stroke();

  // 7. Expressive Eyes + Brows + Skin Eyewear
  const eyeX = s * 0.44;
  const eyeY = -s * 0.24;
  if (entity.isBlinking) {
    ctx.strokeStyle = INK;
    ctx.lineWidth = lw;
    ctx.beginPath();
    ctx.moveTo(eyeX - s * 0.12, eyeY);
    ctx.lineTo(eyeX + s * 0.14, eyeY);
    ctx.stroke();
  } else {
    ctx.beginPath();
    ctx.arc(eyeX, eyeY, s * 0.21, 0, Math.PI * 2);
    ctx.fillStyle = '#ffffff';
    ctx.fill();
    ctx.strokeStyle = INK;
    ctx.lineWidth = lw * 0.85;
    ctx.stroke();

    // Pupil
    ctx.beginPath();
    ctx.arc(eyeX + s * 0.05, eyeY, s * 0.11, 0, Math.PI * 2);
    ctx.fillStyle = entity.isFrenzied ? '#f59e0b' : colors.eyes;
    ctx.fill();

    // Specular catchlight
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(eyeX + s * 0.08, eyeY - s * 0.05, s * 0.045, 0, Math.PI * 2);
    ctx.fill();

    // Fierce/happy brow
    ctx.strokeStyle = INK;
    ctx.lineWidth = lw * 0.95;
    ctx.beginPath();
    ctx.moveTo(eyeX - s * 0.18, eyeY - s * 0.24);
    ctx.lineTo(eyeX + s * 0.18, eyeY - s * 0.1);
    ctx.stroke();
  }

  // Skin Eyewear overlays
  if (skin && skin.id === 'speedy') {
    // Racing aviator goggles
    ctx.strokeStyle = '#334155';
    ctx.lineWidth = lw * 0.9;
    ctx.beginPath();
    ctx.arc(eyeX, eyeY, s * 0.23, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = 'rgba(56, 189, 248, 0.35)';
    ctx.fill();
  } else if (skin && skin.id === 'disco') {
    // Retro cyan/magenta sunglasses
    ctx.fillStyle = '#06b6d4';
    ctx.strokeStyle = INK;
    ctx.lineWidth = lw * 0.75;
    ctx.beginPath();
    ctx.roundRect(eyeX - s * 0.22, eyeY - s * 0.16, s * 0.44, s * 0.3, 6);
    ctx.fill();
    ctx.stroke();
  } else if (skin && skin.id === 'cyber') {
    // Glowing cyan visor
    ctx.fillStyle = 'rgba(0, 240, 255, 0.72)';
    ctx.strokeStyle = '#0ea5e9';
    ctx.lineWidth = lw * 0.8;
    ctx.beginPath();
    ctx.roundRect(eyeX - s * 0.18, eyeY - s * 0.13, s * 0.48, s * 0.24, 5);
    ctx.fill();
    ctx.stroke();
  }

  // 8. Flapping Feathered Wing (or Tiny T-Rex Arm!)
  ctx.save();
  ctx.translate(-s * 0.12, s * 0.05);
  ctx.rotate(entity.wingFlap || 0);
  if (skin && skin.id === 'trex') {
    ctx.beginPath();
    ctx.roundRect(s * 0.18, -s * 0.05, s * 0.34, s * 0.16, 6);
    ctx.fillStyle = colors.belly;
    ctx.fill();
    ctx.strokeStyle = INK;
    ctx.lineWidth = lw * 0.8;
    ctx.stroke();
  } else {
    ctx.beginPath();
    ctx.ellipse(-s * 0.08, s * 0.06, s * 0.46, s * 0.28, -0.25, 0, Math.PI * 2);
    ctx.fillStyle = colors.wing;
    ctx.fill();
    ctx.strokeStyle = INK;
    ctx.lineWidth = lw * 0.9;
    ctx.stroke();
  }
  ctx.restore();

  // Panic sweat drop for fleeing AI chickens
  if (!isPlayer && entity.isPanicking) {
    ctx.fillStyle = '#38bdf8';
    ctx.strokeStyle = INK;
    ctx.lineWidth = lw * 0.6;
    ctx.beginPath();
    ctx.moveTo(-s * 0.45, -s * 0.75);
    ctx.quadraticCurveTo(-s * 0.62, -s * 0.45, -s * 0.45, -s * 0.4);
    ctx.quadraticCurveTo(-s * 0.28, -s * 0.45, -s * 0.45, -s * 0.75);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }

  ctx.restore();
}

export function drawChickenPortrait(canvas, skin, time = 0) {
  const ctx = canvas.getContext('2d');
  const w = canvas.width;
  const h = canvas.height;
  ctx.clearRect(0, 0, w, h);

  const mockEntity = {
    x: w * 0.48,
    y: h * 0.56 + Math.sin(time * 2.6) * 2.5,
    size: Math.min(w, h) * 0.29,
    skin,
    facing: 1,
    angle: 0,
    tilt: Math.sin(time * 2) * 0.04,
    walkCycle: time * 4,
    wingFlap: Math.sin(time * 4) * 0.22,
    beakOpen: Math.max(0, Math.sin(time * 1.9)) * 0.45,
    combLag: Math.sin(time * 2.6) * 0.08,
    tailLag: Math.cos(time * 2.6) * 0.08,
    squashX: 1,
    squashY: 1,
    eatBulge: 0,
    growPulse: 0,
    isBlinking: Math.sin(time * 1.4) > 0.97,
    isMoving: false,
    isFrenzied: false,
  };

  drawChicken(ctx, mockEntity, time, true);
}
