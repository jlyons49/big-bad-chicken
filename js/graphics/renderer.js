/**
 * Big Bad Chicken 2.5D - Main Multi-Layer 2.5D Illustrated Renderer
 * Combines painterly textured biomes, organic borders, roads/ponds, ground decals,
 * Katamari wind ribbons, Y-sorted cached sprites & 2.5D extruded structures,
 * parallax clouds, screen-space Frenzy/Compass cues, and circular Minimap Radar.
 */

import {
  BIOMES,
  GAME_CONFIG,
  getBiomeBoundaryRadius,
  getPlayerTier,
  clamp,
} from '../config/constants.js';
import { TextureLibrary } from './textures.js';
import { SpriteCache } from './spriteCache.js';
import { drawExtrudedStructure } from './extrusion.js';
import { drawChicken } from './chickenRenderer.js';

const INK = '#1e1b2e';

export class GameRenderer {
  constructor(canvas, minimapCanvas = null) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.minimapCanvas = minimapCanvas;
    this.minimapCtx = minimapCanvas ? minimapCanvas.getContext('2d') : null;

    this.textures = new TextureLibrary();
    this.sprites = new SpriteCache();

    this.width = window.innerWidth;
    this.height = window.innerHeight;
    this.dpr = Math.min(2, window.devicePixelRatio || 1);

    this.camX = GAME_CONFIG.WORLD_CENTER;
    this.camY = GAME_CONFIG.WORLD_CENTER;
    this.zoom = 2.0;
    this.targetZoom = 2.0;
    this.shakeTrauma = 0;
    this.punchZoom = 0;
    this.time = 0;

    // Reusable buffers to avoid GC churn
    this._queryBuf = [];
    this._drawList = [];

    // Generate 28 deterministic drifting 2.5D clouds across the continent
    this.clouds = this._initClouds();

    this.resize();
    window.addEventListener('resize', () => this.resize());
  }

  _initClouds() {
    const clouds = [];
    const c = GAME_CONFIG.WORLD_CENTER;
    for (let i = 0; i < 28; i++) {
      const a = (i / 28) * Math.PI * 2 + (i % 3) * 0.2;
      const dist = 2800 + (i % 7) * 4800;
      clouds.push({
        x: c + Math.cos(a) * dist,
        y: c + Math.sin(a) * dist,
        scale: 320 + (i % 5) * 180,
        speed: 45 + (i % 4) * 20,
        seed: i * 1.7,
      });
    }
    return clouds;
  }

  resize() {
    this.width = window.innerWidth;
    this.height = window.innerHeight;
    this.dpr = Math.min(2, window.devicePixelRatio || 1);
    this.canvas.width = Math.round(this.width * this.dpr);
    this.canvas.height = Math.round(this.height * this.dpr);
    this.canvas.style.width = `${this.width}px`;
    this.canvas.style.height = `${this.height}px`;
  }

  addScreenShake(trauma = 0.35) {
    this.shakeTrauma = Math.min(1.0, Math.max(this.shakeTrauma, trauma));
  }

  triggerZoomPunch(amount = 0.06) {
    this.punchZoom = Math.min(0.14, this.punchZoom + amount);
  }

  getTargetScreenRadius(playerSize) {
    const minDim = Math.min(this.width, this.height);
    const tierFrac = clamp(Math.log10(Math.max(20, playerSize) / 20) / 2.1, 0, 1);
    const base = clamp(minDim * 0.072, 36, 48);
    return base + tierFrac * 14;
  }

  snapCameraTo(x, y, playerSize) {
    this.camX = x;
    this.camY = y;
    this.zoom = this.getTargetScreenRadius(playerSize) / Math.max(1, playerSize);
    this.targetZoom = this.zoom;
  }

  updateCamera(player, dt) {
    this.time += dt;

    // Smooth tracking with gentle velocity lookahead
    const lookX = player.x + (player.vx || 0) * 0.14;
    const lookY = player.y + (player.vy || 0) * 0.14;
    const camLerp = Math.min(1, dt * 8.5);
    this.camX += (lookX - this.camX) * camLerp;
    this.camY += (lookY - this.camY) * camLerp;

    const screenR = this.getTargetScreenRadius(player.size);
    const frenzyZoomOut = player.isFrenzied ? 0.92 : 1.0;
    this.targetZoom = (screenR / Math.max(1, player.size)) * frenzyZoomOut * (1 - this.punchZoom);
    this.zoom += (this.targetZoom - this.zoom) * Math.min(1, dt * 6.5);

    this.punchZoom = Math.max(0, this.punchZoom - dt * 0.32);
    this.shakeTrauma = Math.max(0, this.shakeTrauma - dt * 2.1);

    // Drift clouds gently across sky
    for (let i = 0; i < this.clouds.length; i++) {
      const cl = this.clouds[i];
      cl.x += cl.speed * dt;
      if (cl.x > GAME_CONFIG.WORLD_SIZE - 4000) {
        cl.x = 4000;
      }
    }
  }

  updateAttractCamera(dt) {
    this.time += dt;
    const c = GAME_CONFIG.WORLD_CENTER;
    const orbitA = this.time * 0.08;
    this.camX = c + Math.cos(orbitA) * 1100;
    this.camY = c + Math.sin(orbitA) * 850;
    this.zoom = 1.45;
  }

  render(worldMap, player, particles, decals, floatingTexts, dt, options = {}) {
    const ctx = this.ctx;
    ctx.save();
    ctx.scale(this.dpr, this.dpr);

    // Damped quadratic camera shake
    const shakeMag = this.shakeTrauma * this.shakeTrauma * 18;
    const shakeX = shakeMag > 0.1 ? (Math.random() - 0.5) * 2 * shakeMag : 0;
    const shakeY = shakeMag > 0.1 ? (Math.random() - 0.5) * 2 * shakeMag : 0;

    ctx.fillStyle = '#070b1e';
    ctx.fillRect(0, 0, this.width, this.height);

    ctx.save();
    ctx.translate(this.width / 2 + shakeX, this.height / 2 + shakeY);
    ctx.scale(this.zoom, this.zoom);
    ctx.translate(-this.camX, -this.camY);

    const halfW = this.width / (2 * this.zoom) + 140 / this.zoom;
    const halfH = this.height / (2 * this.zoom) + 140 / this.zoom;
    const vL = this.camX - halfW;
    const vR = this.camX + halfW;
    const vT = this.camY - halfH;
    const vB = this.camY + halfH;

    // 1. Painterly Biomes, Harbor Ocean, Cosmic Space, Roads & Ponds
    this._drawTerrain(ctx, worldMap, vL, vR, vT, vB);

    // 2. Ground Decals
    this._drawDecals(ctx, decals, vL, vR, vT, vB);

    // 3. Player Suction Ring, Stamina Arc & Wind Ribbons
    if (player) {
      this._drawSuctionVortex(ctx, worldMap, player);
    }

    // 4. Below-cloud pass or above-cloud pass depending on chicken scale
    const playerSize = player ? player.size : 20;
    if (playerSize > 620) {
      this._drawClouds(ctx, vL, vR, vT, vB, playerSize);
    }

    // 5. Viewport-culled & Y-sorted Entities (Props + Sucked Props + Critters + Traffic + Player)
    this._drawEntitiesSorted(ctx, worldMap, player, vL, vR, vT, vB);

    // 6. Airborne Particles & Comic Popups
    this._drawParticles(ctx, particles, vL, vR, vT, vB);
    this._drawFloatingTexts(ctx, floatingTexts);

    // High drifting clouds cast shadows over tiny players
    if (playerSize <= 620) {
      this._drawClouds(ctx, vL, vR, vT, vB, playerSize);
    }

    ctx.restore(); // End world space

    // 7. Screen-space Atmosphere: Frenzy Speed-Lines, Hunger Vignette & Off-Screen Food Compass
    if (player && !options.isMenuAttract) {
      this._drawScreenAtmosphere(ctx, worldMap, player, options.nearestPrey);
      if (this.minimapCtx) {
        this._drawMinimap(worldMap, player, options.nearestPrey);
      }
    }

    ctx.restore();
  }

  _drawTerrain(ctx, worldMap, vL, vR, vT, vB) {
    const cx = worldMap.centerX;
    const cy = worldMap.centerY;

    // Outer Cosmic Space pattern
    const spacePat = this.textures.getPattern(ctx, 'cosmicSpace');
    ctx.fillStyle = spacePat || '#070b1e';
    ctx.fillRect(vL - 400, vT - 400, vR - vL + 800, vB - vT + 800);

    // Playable subtle orbital rim glow
    ctx.strokeStyle = 'rgba(192, 132, 252, 0.25)';
    ctx.lineWidth = Math.max(24, 18 / this.zoom);
    ctx.beginPath();
    ctx.arc(cx, cy, GAME_CONFIG.PLAYABLE_RADIUS, 0, Math.PI * 2);
    ctx.stroke();

    // Outer Ocean Ring (r = 35000 .. 40500)
    const oceanPat = this.textures.getPattern(ctx, 'oceanWater');
    const cosmicBiome = BIOMES[BIOMES.length - 1];
    ctx.beginPath();
    ctx.arc(cx, cy, cosmicBiome.oceanMaxR, 0, Math.PI * 2);
    ctx.fillStyle = oceanPat || '#0284c7';
    ctx.fill();
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = Math.max(12, 6 / this.zoom);
    ctx.stroke();

    // Organic Biome Layers drawn outside -> inside (City down to Coop)
    for (let i = BIOMES.length - 2; i >= 0; i--) {
      const b = BIOMES[i];
      // Skip inner biome rings if viewport doesn't intersect their bounding circle
      const maxReach = b.maxR + b.noiseAmp * 1.5;
      if (vR < cx - maxReach || vL > cx + maxReach || vB < cy - maxReach || vT > cy + maxReach) {
        continue;
      }

      const steps = b.maxR > 15000 ? 96 : 64;
      ctx.beginPath();
      for (let s = 0; s <= steps; s++) {
        const a = (s / steps) * Math.PI * 2;
        const rad = getBiomeBoundaryRadius(b, a);
        const px = cx + Math.cos(a) * rad;
        const py = cy + Math.sin(a) * rad;
        if (s === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();

      const pat = this.textures.getPattern(ctx, b.texture);
      ctx.fillStyle = pat || b.color;
      ctx.fill();

      // Soft biome edge rim
      ctx.strokeStyle = b.edgeColor;
      ctx.lineWidth = Math.max(6, 5 / this.zoom);
      ctx.stroke();
    }

    // Roads (rings and cross boulevards)
    for (let i = 0; i < worldMap.roads.length; i++) {
      const rd = worldMap.roads[i];
      if (rd.type === 'ring') {
        const outer = rd.r + rd.width;
        if (vR < cx - outer || vL > cx + outer || vB < cy - outer || vT > cy + outer) continue;

        // Road border
        ctx.beginPath();
        ctx.arc(cx, cy, rd.r, 0, Math.PI * 2);
        ctx.strokeStyle = rd.edge;
        ctx.lineWidth = rd.width + 12;
        ctx.stroke();

        // Road surface
        ctx.strokeStyle = rd.color;
        ctx.lineWidth = rd.width;
        ctx.stroke();

        // Dashed center line
        if (rd.line && rd.width * this.zoom > 4) {
          ctx.strokeStyle = rd.line;
          ctx.lineWidth = Math.max(3, rd.width * 0.045);
          ctx.setLineDash([rd.width * 0.65, rd.width * 0.55]);
          ctx.stroke();
          ctx.setLineDash([]);
        }
      } else if (rd.type === 'line') {
        // Draw two segments skipping the inner coop/garden core
        const segments =
          rd.axis === 'x'
            ? [
                [rd.x1, rd.y1, cx - rd.minGap, rd.y1],
                [cx + rd.minGap, rd.y1, rd.x2, rd.y2],
              ]
            : [
                [rd.x1, rd.y1, rd.x1, cy - rd.minGap],
                [rd.x1, cy + rd.minGap, rd.x2, rd.y2],
              ];
        for (const [x1, y1, x2, y2] of segments) {
          ctx.beginPath();
          ctx.moveTo(x1, y1);
          ctx.lineTo(x2, y2);
          ctx.strokeStyle = '#64748b';
          ctx.lineWidth = rd.width + 12;
          ctx.stroke();
          ctx.strokeStyle = rd.color;
          ctx.lineWidth = rd.width;
          ctx.stroke();
          if (rd.line && rd.width * this.zoom > 4) {
            ctx.strokeStyle = rd.line;
            ctx.lineWidth = Math.max(3, rd.width * 0.05);
            ctx.setLineDash([rd.width * 0.65, rd.width * 0.55]);
            ctx.stroke();
            ctx.setLineDash([]);
          }
        }
      }
    }

    // Ponds with sandy rim & animated water ripples
    for (let i = 0; i < worldMap.ponds.length; i++) {
      const p = worldMap.ponds[i];
      const maxR = Math.max(p.rx, p.ry) + 40;
      if (p.x + maxR < vL || p.x - maxR > vR || p.y + maxR < vT || p.y - maxR > vB) continue;

      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(p.angle);

      // Sandy rim
      ctx.beginPath();
      ctx.ellipse(0, 0, p.rx + 26, p.ry + 22, 0, 0, Math.PI * 2);
      ctx.fillStyle = '#fde68a';
      ctx.fill();
      ctx.strokeStyle = INK;
      ctx.lineWidth = 4;
      ctx.stroke();

      // Water body
      ctx.beginPath();
      ctx.ellipse(0, 0, p.rx, p.ry, 0, 0, Math.PI * 2);
      ctx.fillStyle = '#38bdf8';
      ctx.fill();
      ctx.strokeStyle = '#0284c7';
      ctx.lineWidth = 5;
      ctx.stroke();

      // Animated ripple highlight
      const rip = 0.45 + Math.sin(this.time * 2.2 + i) * 0.08;
      ctx.strokeStyle = 'rgba(224, 242, 254, 0.55)';
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.ellipse(-p.rx * 0.12, -p.ry * 0.1, p.rx * rip, p.ry * rip, 0, 0, Math.PI * 2);
      ctx.stroke();

      ctx.restore();
    }
  }

  _drawDecals(ctx, decals, vL, vR, vT, vB) {
    for (let i = 0; i < decals.length; i++) {
      const d = decals[i];
      if (d.x + d.radius < vL || d.x - d.radius > vR || d.y + d.radius < vT || d.y - d.radius > vB) continue;
      const alpha = clamp(d.life / d.maxLife, 0, 1);
      ctx.save();
      ctx.translate(d.x, d.y);
      ctx.rotate(d.angle);
      ctx.globalAlpha = alpha * 0.7;

      if (d.kind === 'crater') {
        ctx.fillStyle = d.color;
        ctx.beginPath();
        ctx.ellipse(0, 0, d.radius, d.radius * 0.72, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = 'rgba(30, 27, 46, 0.35)';
        ctx.lineWidth = Math.max(1.5, d.radius * 0.1);
        ctx.stroke();
      } else {
        ctx.fillStyle = d.color;
        ctx.beginPath();
        ctx.ellipse(-d.radius * 0.3, 0, d.radius * 0.32, d.radius * 0.14, 0.4, 0, Math.PI * 2);
        ctx.ellipse(d.radius * 0.3, d.radius * 0.2, d.radius * 0.28, d.radius * 0.13, -0.5, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }
  }

  _drawSuctionVortex(ctx, worldMap, player) {
    const s = player.size;
    const suctionR = player.getSuctionRadius();

    // Soft glowing suction range boundary
    ctx.save();
    ctx.translate(player.x, player.y);

    ctx.beginPath();
    ctx.arc(0, 0, suctionR, 0, Math.PI * 2);
    ctx.fillStyle = player.isFrenzied ? 'rgba(250, 204, 21, 0.06)' : 'rgba(255, 255, 255, 0.03)';
    ctx.fill();
    ctx.strokeStyle = player.isFrenzied ? 'rgba(250, 204, 21, 0.32)' : 'rgba(255, 255, 255, 0.16)';
    ctx.lineWidth = Math.max(1.5, 2.5 / this.zoom);
    ctx.setLineDash([10 / this.zoom, 10 / this.zoom]);
    ctx.lineDashOffset = -this.time * (35 / this.zoom);
    ctx.stroke();
    ctx.setLineDash([]);

    // Rotating subtle wind swirl arcs inside suction zone
    if (player.isFrenzied || player.isDashing || worldMap.activeSuckedItems.length > 0) {
      ctx.strokeStyle = player.isFrenzied ? 'rgba(253, 224, 71, 0.45)' : 'rgba(255, 255, 255, 0.25)';
      ctx.lineWidth = Math.max(1.5, 2.2 / this.zoom);
      for (let i = 0; i < 3; i++) {
        const baseA = this.time * 4.5 + (i * Math.PI * 2) / 3;
        ctx.beginPath();
        ctx.arc(0, 0, suctionR * (0.55 + i * 0.14), baseA, baseA + 0.9);
        ctx.stroke();
      }
    }

    // Subtle Stamina Ring right under player when stamina < 99%
    if (player.stamina < 99) {
      const frac = clamp(player.stamina / GAME_CONFIG.MAX_STAMINA, 0, 1);
      const ringR = s * 1.15;
      ctx.strokeStyle = 'rgba(15, 23, 42, 0.45)';
      ctx.lineWidth = Math.max(3, 5 / this.zoom);
      ctx.beginPath();
      ctx.arc(0, 0, ringR, Math.PI * 0.15, Math.PI * 0.85);
      ctx.stroke();

      ctx.strokeStyle = player.isDashing ? '#fde047' : '#38bdf8';
      ctx.lineWidth = Math.max(2, 3.5 / this.zoom);
      ctx.beginPath();
      ctx.arc(0, 0, ringR, Math.PI * 0.15, Math.PI * 0.15 + Math.PI * 0.7 * frac);
      ctx.stroke();
    }

    ctx.restore();

    // Curved Suction Ribbon trails connecting pulled items to chicken's open beak
    const mouthDist = player.size * 0.72;
    const mouthX = player.x + Math.cos(player.angle) * mouthDist;
    const mouthY = player.y + Math.sin(player.angle) * mouthDist;

    ctx.save();
    ctx.strokeStyle = player.isFrenzied ? 'rgba(250, 204, 21, 0.55)' : 'rgba(254, 249, 195, 0.42)';
    ctx.lineWidth = Math.max(1.5, 2.5 / this.zoom);
    for (let i = 0; i < worldMap.activeSuckedItems.length; i++) {
      const item = worldMap.activeSuckedItems[i];
      if (item.isEaten) continue;
      ctx.beginPath();
      ctx.moveTo(item.x, item.y - (item.suctionHeight || 0));
      const mx = (item.x + mouthX) * 0.5 + (item.y - mouthY) * 0.18;
      const my = (item.y + mouthY) * 0.5 - (item.x - mouthX) * 0.18;
      ctx.quadraticCurveTo(mx, my, mouthX, mouthY);
      ctx.stroke();
    }
    ctx.restore();
  }

  _drawEntitiesSorted(ctx, worldMap, player, vL, vR, vT, vB) {
    // LOD threshold: skip sub-pixel specks when camera is zoomed way out
    const minItemSize = Math.max(0, 1.25 / Math.max(0.001, this.zoom));
    const nearbyStatic = worldMap.spatialHash.queryRect(vL, vT, vR, vB, minItemSize, this._queryBuf);

    const list = this._drawList;
    list.length = 0;

    for (let i = 0; i < nearbyStatic.length; i++) {
      const item = nearbyStatic[i];
      if (item.isEaten || item.isSucked) continue;
      const pad = item.size * 1.8 + (item.height || 0);
      if (item.x + pad < vL || item.x - pad > vR || item.y + pad < vT || item.y - pad > vB) continue;
      list.push({ sortY: item.y, kind: 'prop', entity: item });
    }

    for (let i = 0; i < worldMap.activeSuckedItems.length; i++) {
      const item = worldMap.activeSuckedItems[i];
      if (item.isEaten) continue;
      list.push({ sortY: item.y + 40, kind: 'prop', entity: item });
    }

    for (let i = 0; i < worldMap.critters.length; i++) {
      const c = worldMap.critters[i];
      if (c.isEaten || c.size < minItemSize) continue;
      if (c.x + c.size * 2 < vL || c.x - c.size * 2 > vR || c.y + c.size * 2 < vT || c.y - c.size * 2 > vB) continue;
      list.push({ sortY: c.y + (c.isSucked ? 40 : 0), kind: 'critter', entity: c });
    }

    for (let i = 0; i < worldMap.vehicles.length; i++) {
      const v = worldMap.vehicles[i];
      if (v.isEaten || v.size < minItemSize) continue;
      if (v.x + v.size * 2 < vL || v.x - v.size * 2 > vR || v.y + v.size * 2 < vT || v.y - v.size * 2 > vB) continue;
      list.push({ sortY: v.y + (v.isSucked ? 40 : 0), kind: 'vehicle', entity: v });
    }

    if (player) {
      list.push({ sortY: player.y + 2, kind: 'player', entity: player });
    }

    // Painter's depth sort by world Y coordinate
    list.sort((a, b) => a.sortY - b.sortY);

    const highlightPrey = !!(player && player.skin && player.skin.highlightPrey);
    const eatLimit = player ? player.getEatThreshold() : 999999;

    for (let i = 0; i < list.length; i++) {
      const entry = list[i];
      const e = entry.entity;

      if (entry.kind === 'player') {
        drawChicken(ctx, e, this.time, true);
      } else if (entry.kind === 'critter') {
        this._drawCritter(ctx, e);
      } else if (entry.kind === 'vehicle') {
        this._drawVehicle(ctx, e);
      } else if (entry.kind === 'prop') {
        // Golden aura or Cyber Cluck optimal prey ring
        if (e.isGolden || (highlightPrey && e.size <= eatLimit && e.size >= player.size * 0.45)) {
          ctx.save();
          ctx.translate(e.x, e.y);
          const pulse = 1 + Math.sin(this.time * 5 + e.wobblePhase) * 0.08;
          ctx.beginPath();
          ctx.arc(0, 0, e.size * 1.28 * pulse, 0, Math.PI * 2);
          ctx.fillStyle = e.isGolden ? 'rgba(250, 204, 21, 0.22)' : 'rgba(34, 211, 238, 0.14)';
          ctx.fill();
          ctx.strokeStyle = e.isGolden ? '#fde047' : '#22d3ee';
          ctx.lineWidth = Math.max(1.5, 2.5 / this.zoom);
          ctx.stroke();
          ctx.restore();
        }

        if (e.extrudeType) {
          drawExtrudedStructure(ctx, e, this.camX, this.camY, this.zoom, this.time);
        } else {
          this._drawPropSprite(ctx, e);
        }
      }
    }
  }

  _drawPropSprite(ctx, item) {
    const s = item.size * item.scale;
    const lift = item.suctionHeight || 0;
    const wobble = item.rattleTimer > 0 ? Math.sin(this.time * 48 + item.wobblePhase) * 0.16 : 0;

    ctx.save();
    ctx.translate(item.x, item.y);

    // Shadow on ground
    const shScale = Math.max(0.4, 1 - lift / (s * 2.5 + 1));
    ctx.fillStyle = 'rgba(15, 23, 42, 0.24)';
    ctx.beginPath();
    ctx.ellipse(0, s * 0.42, s * 0.8 * shScale, s * 0.34 * shScale, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.translate(0, -lift);
    ctx.rotate(item.rotation + wobble);
    this.sprites.drawSprite(ctx, item.spriteKey, s);
    ctx.restore();
  }

  _drawCritter(ctx, c) {
    if (c.isLiving === 'chicken') {
      drawChicken(ctx, c, this.time, false);
      return;
    }

    const s = c.size * c.scale;
    const lift = c.suctionHeight || 0;
    const hop = c.hopZ || 0;

    ctx.save();
    ctx.translate(c.x, c.y);

    // Ground shadow
    const shScale = Math.max(0.45, 1 - (lift + hop) / (s * 2.2 + 1));
    ctx.fillStyle = 'rgba(15, 23, 42, 0.24)';
    ctx.beginPath();
    ctx.ellipse(0, s * 0.44, s * 0.78 * shScale, s * 0.32 * shScale, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.translate(0, -lift - hop);
    if (c.isSucked) {
      ctx.rotate(c.rotation);
    } else {
      ctx.scale(c.facing || 1, 1);
      // Cute waddle tilt when scurrying/grazing
      if (c.speed > 5) {
        ctx.rotate(Math.sin(c.walkCycle) * 0.08);
      }
    }

    this.sprites.drawSprite(ctx, c.spriteKey, s);

    // Panic exclamation icon when fleeing
    if (c.isPanicking && !c.isSucked) {
      ctx.scale(c.facing || 1, 1);
      ctx.fillStyle = '#fde047';
      ctx.strokeStyle = INK;
      ctx.lineWidth = Math.max(1.5, s * 0.06);
      ctx.font = `900 ${Math.max(12, s * 0.5)}px Outfit, sans-serif`;
      ctx.textAlign = 'center';
      ctx.strokeText('!', 0, -s * 0.95);
      ctx.fillText('!', 0, -s * 0.95);
    }

    ctx.restore();
  }

  _drawVehicle(ctx, v) {
    const s = v.size * v.scale;
    const lift = v.suctionHeight || 0;

    ctx.save();
    ctx.translate(v.x, v.y);

    // Shadow
    const shScale = Math.max(0.45, 1 - lift / (s * 2.5 + 1));
    ctx.fillStyle = 'rgba(15, 23, 42, 0.3)';
    ctx.beginPath();
    ctx.ellipse(0, s * 0.26, s * 0.9 * shScale, s * 0.48 * shScale, v.angle, 0, Math.PI * 2);
    ctx.fill();

    ctx.translate(0, -lift);
    ctx.rotate(v.angle + (v.isSucked ? v.rotation : 0));
    this.sprites.drawSprite(ctx, v.spriteKey, s);

    // Flashing animated siren glow on Police Cruisers
    if (v.id === 'police_cruiser' && !v.isSucked) {
      const redActive = Math.sin(v.sirenPhase) > 0;
      ctx.fillStyle = redActive ? 'rgba(239, 68, 68, 0.45)' : 'rgba(56, 189, 248, 0.45)';
      ctx.beginPath();
      ctx.arc(0, redActive ? -s * 0.14 : s * 0.14, s * 0.42, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();
  }

  _drawParticles(ctx, particles, vL, vR, vT, vB) {
    for (let i = 0; i < particles.length; i++) {
      const p = particles[i];
      if (p.x + p.maxRadius < vL || p.x - p.maxRadius > vR || p.y + p.maxRadius < vT || p.y - p.maxRadius > vB) {
        continue;
      }
      const alpha = clamp(p.life / p.maxLife, 0, 1);

      ctx.save();
      ctx.globalAlpha = alpha;

      if (p.shape === 'ring') {
        const progress = 1 - alpha;
        const rad = p.size + (p.maxRadius - p.size) * progress;
        ctx.strokeStyle = p.color;
        ctx.lineWidth = Math.max(2, (1 - progress) * (6 / this.zoom));
        ctx.beginPath();
        ctx.arc(p.x, p.y, rad, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
        continue;
      }

      // Shadow if elevated
      if (p.z > 2) {
        ctx.fillStyle = 'rgba(15, 23, 42, 0.18)';
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size * 0.65, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.translate(p.x, p.y - p.z);
      ctx.rotate(p.rotation);
      ctx.fillStyle = p.color;

      if (p.shape === 'feather') {
        ctx.beginPath();
        ctx.ellipse(0, 0, p.size * 1.15, p.size * 0.45, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = INK;
        ctx.lineWidth = Math.max(1, p.size * 0.14);
        ctx.stroke();
      } else if (p.shape === 'splinter') {
        ctx.fillRect(-p.size * 0.9, -p.size * 0.3, p.size * 1.8, p.size * 0.6);
      } else if (p.shape === 'star' || p.shape === 'coin') {
        ctx.beginPath();
        ctx.arc(0, 0, p.size, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = INK;
        ctx.lineWidth = Math.max(1, p.size * 0.18);
        ctx.stroke();
      } else {
        ctx.beginPath();
        ctx.arc(0, 0, p.size, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.restore();
    }
  }

  _drawFloatingTexts(ctx, floatingTexts) {
    for (let i = 0; i < floatingTexts.length; i++) {
      const ft = floatingTexts[i];
      const alpha = clamp(ft.life / ft.maxLife, 0, 1);
      const pop = ft.elapsed < 0.14 ? 0.5 + (ft.elapsed / 0.14) * 0.65 : 1.0;

      ctx.save();
      ctx.translate(ft.x, ft.y);
      ctx.scale(pop, pop);
      ctx.globalAlpha = alpha;

      const renderSize = Math.max(14, ft.fontSize / this.zoom);
      ctx.font = `900 ${renderSize}px 'Outfit', sans-serif`;
      ctx.textAlign = 'center';
      ctx.lineJoin = 'round';
      ctx.lineWidth = Math.max(3, 5 / this.zoom);
      ctx.strokeStyle = ft.strokeColor || INK;
      ctx.strokeText(ft.text, 0, 0);
      ctx.fillStyle = ft.color;
      ctx.fillText(ft.text, 0, 0);
      ctx.restore();
    }
  }

  _drawClouds(ctx, vL, vR, vT, vB, playerSize) {
    // Softly fade clouds as chicken crosses cloud layer (350..650), then float gently below!
    let opacity = 0.36;
    if (playerSize > 320 && playerSize <= 620) {
      opacity = 0.36 * (1 - (playerSize - 320) / 300) + 0.08;
    } else if (playerSize > 620) {
      opacity = 0.24;
    }

    ctx.save();
    ctx.globalAlpha = opacity;
    for (let i = 0; i < this.clouds.length; i++) {
      const cl = this.clouds[i];
      const rad = cl.scale * 1.4;
      if (cl.x + rad < vL || cl.x - rad > vR || cl.y + rad < vT || cl.y - rad > vB) continue;

      ctx.save();
      ctx.translate(cl.x, cl.y);
      ctx.fillStyle = playerSize > 620 ? 'rgba(241, 245, 249, 0.72)' : 'rgba(255, 255, 255, 0.65)';
      ctx.beginPath();
      ctx.arc(-cl.scale * 0.35, 0, cl.scale * 0.45, 0, Math.PI * 2);
      ctx.arc(0, -cl.scale * 0.14, cl.scale * 0.56, 0, Math.PI * 2);
      ctx.arc(cl.scale * 0.4, cl.scale * 0.04, cl.scale * 0.42, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
    ctx.restore();
  }

  _drawScreenAtmosphere(ctx, worldMap, player, nearestPrey) {
    // 1. Feast Frenzy Golden Glow & Dynamic Speed Lines
    if (player.isFrenzied) {
      const pulse = 0.5 + 0.5 * Math.sin(this.time * 12);
      const grad = ctx.createRadialGradient(
        this.width / 2,
        this.height / 2,
        Math.min(this.width, this.height) * 0.35,
        this.width / 2,
        this.height / 2,
        Math.max(this.width, this.height) * 0.72
      );
      grad.addColorStop(0, 'rgba(250, 204, 21, 0)');
      grad.addColorStop(1, `rgba(249, 115, 22, ${0.18 + pulse * 0.14})`);
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, this.width, this.height);

      // Comic edge speed streaks
      ctx.save();
      ctx.translate(this.width / 2, this.height / 2);
      ctx.strokeStyle = `rgba(254, 240, 138, ${0.22 + pulse * 0.16})`;
      ctx.lineWidth = 3;
      const maxR = Math.hypot(this.width, this.height) * 0.55;
      for (let i = 0; i < 16; i++) {
        const a = (i / 16) * Math.PI * 2 + this.time * 0.8;
        const inner = maxR * (0.76 + ((i * 37) % 10) * 0.015);
        ctx.beginPath();
        ctx.moveTo(Math.cos(a) * inner, Math.sin(a) * inner);
        ctx.lineTo(Math.cos(a) * maxR, Math.sin(a) * maxR);
        ctx.stroke();
      }
      ctx.restore();
    }

    // 2. Low Hunger Pulse Vignette (< 22%)
    if (player.hunger <= GAME_CONFIG.HUNGER_LOW_THRESHOLD) {
      const pulse = Math.abs(Math.sin(this.time * 6.5));
      const urgency = 1 - player.hunger / GAME_CONFIG.HUNGER_LOW_THRESHOLD;
      const alpha = pulse * (0.18 + urgency * 0.38);
      const grad = ctx.createRadialGradient(
        this.width / 2,
        this.height / 2,
        Math.min(this.width, this.height) * 0.34,
        this.width / 2,
        this.height / 2,
        Math.max(this.width, this.height) * 0.7
      );
      grad.addColorStop(0, 'rgba(239, 68, 68, 0)');
      grad.addColorStop(1, `rgba(220, 38, 38, ${alpha})`);
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, this.width, this.height);
    }

    // 3. Off-Screen Optimal Prey Compass Pointer (clamped neatly along viewport perimeter)
    if (nearestPrey) {
      const sx = (nearestPrey.x - this.camX) * this.zoom + this.width / 2;
      const sy = (nearestPrey.y - this.camY) * this.zoom + this.height / 2;
      const pad = 42;
      if (sx < pad || sx > this.width - pad || sy < pad || sy > this.height - pad) {
        const cx = this.width / 2;
        const cy = this.height / 2;
        const dx = sx - cx;
        const dy = sy - cy;
        const ang = Math.atan2(dy, dx);
        const halfX = Math.max(40, this.width / 2 - 28);
        const topMargin = this.width < 720 ? 155 : 104;
        const botMargin = 46;
        const scaleX = dx !== 0 ? halfX / Math.abs(dx) : Infinity;
        const scaleY = dy > 0 ? (this.height - botMargin - cy) / dy : dy < 0 ? (cy - topMargin) / -dy : Infinity;
        const t = Math.min(scaleX, scaleY);
        const ax = cx + dx * t;
        const ay = cy + dy * t;

        ctx.save();
        ctx.translate(ax, ay);
        ctx.rotate(ang);
        ctx.fillStyle = nearestPrey.isMoon ? '#fde047' : '#fb923c';
        ctx.strokeStyle = INK;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(14, 0);
        ctx.lineTo(-9, -9);
        ctx.lineTo(-4, 0);
        ctx.lineTo(-9, 9);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      }
    }
  }

  _drawMinimap(worldMap, player, nearestPrey) {
    const mCtx = this.minimapCtx;
    const cw = this.minimapCanvas.width;
    const ch = this.minimapCanvas.height;
    const cx = cw / 2;
    const cy = ch / 2;
    const r = cw * 0.48;
    const scale = r / GAME_CONFIG.WORLD_RADIUS;

    mCtx.clearRect(0, 0, cw, ch);
    mCtx.save();
    mCtx.beginPath();
    mCtx.arc(cx, cy, r, 0, Math.PI * 2);
    mCtx.clip();

    // Cosmic outer background
    mCtx.fillStyle = '#070b1e';
    mCtx.fillRect(0, 0, cw, ch);

    // Ocean ring
    mCtx.beginPath();
    mCtx.arc(cx, cy, BIOMES[6].oceanMaxR * scale, 0, Math.PI * 2);
    mCtx.fillStyle = '#0284c7';
    mCtx.fill();

    // Biome rings
    for (let i = BIOMES.length - 2; i >= 0; i--) {
      const b = BIOMES[i];
      mCtx.beginPath();
      mCtx.arc(cx, cy, b.maxR * scale, 0, Math.PI * 2);
      mCtx.fillStyle = b.color;
      mCtx.fill();
    }

    // Current optimal tier hotspot dots
    const tier = getPlayerTier(player.size);
    const spots = worldMap.hotspots[tier] || [];
    const pulse = 0.7 + 0.3 * Math.sin(this.time * 6);
    for (let i = 0; i < spots.length; i++) {
      const sp = spots[i];
      const mx = cx + (sp.x - worldMap.centerX) * scale;
      const my = cy + (sp.y - worldMap.centerY) * scale;
      mCtx.fillStyle = sp.isMoon ? '#fde047' : '#ffffff';
      mCtx.globalAlpha = pulse;
      mCtx.beginPath();
      mCtx.arc(mx, my, sp.isMoon ? 3.5 : 2.2, 0, Math.PI * 2);
      mCtx.fill();
    }
    mCtx.globalAlpha = 1.0;

    // Nearest target ping ring
    if (nearestPrey) {
      const nx = cx + (nearestPrey.x - worldMap.centerX) * scale;
      const ny = cy + (nearestPrey.y - worldMap.centerY) * scale;
      mCtx.strokeStyle = '#fde047';
      mCtx.lineWidth = 1.8;
      mCtx.beginPath();
      mCtx.arc(nx, ny, 4 + pulse * 3, 0, Math.PI * 2);
      mCtx.stroke();
    }

    // Player arrow
    const px = cx + (player.x - worldMap.centerX) * scale;
    const py = cy + (player.y - worldMap.centerY) * scale;
    mCtx.save();
    mCtx.translate(px, py);
    mCtx.rotate(player.angle);
    mCtx.fillStyle = '#f97316';
    mCtx.strokeStyle = '#ffffff';
    mCtx.lineWidth = 1.8;
    mCtx.beginPath();
    mCtx.moveTo(6.5, 0);
    mCtx.lineTo(-4.5, -4.5);
    mCtx.lineTo(-2, 0);
    mCtx.lineTo(-4.5, 4.5);
    mCtx.closePath();
    mCtx.fill();
    mCtx.stroke();
    mCtx.restore();

    mCtx.restore();

    // Crisp dark rim
    mCtx.strokeStyle = INK;
    mCtx.lineWidth = 3;
    mCtx.beginPath();
    mCtx.arc(cx, cy, r, 0, Math.PI * 2);
    mCtx.stroke();
  }
}
