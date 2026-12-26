/**
 * Big Bad Chicken 2.5D - Illustrated Vector Sprite Cache
 * Pre-renders bespoke cel-shaded cartoon sprites with warm ink outlines (#1e1b2e)
 * into offscreen canvases for crisp high-FPS rendering across every tier.
 */

import { ITEM_BY_ID } from '../config/constants.js';

const INK = '#1e1b2e';

export class SpriteCache {
  constructor() {
    this.cache = new Map();
    this.canvasSize = 160;
    this.baseRadius = 46;
  }

  getSprite(spriteKey) {
    if (this.cache.has(spriteKey)) {
      return this.cache.get(spriteKey);
    }
    const c = document.createElement('canvas');
    c.width = this.canvasSize;
    c.height = this.canvasSize;
    const ctx = c.getContext('2d');
    ctx.save();
    ctx.translate(this.canvasSize / 2, this.canvasSize / 2);
    this._renderSprite(ctx, spriteKey, this.baseRadius);
    ctx.restore();
    this.cache.set(spriteKey, c);
    return c;
  }

  drawSprite(ctx, spriteKey, itemSize) {
    const sprite = this.getSprite(spriteKey);
    const drawHalf = (this.canvasSize / 2) * (itemSize / this.baseRadius);
    ctx.drawImage(sprite, -drawHalf, -drawHalf, drawHalf * 2, drawHalf * 2);
  }

  _outlineFill(ctx, fillStyle, lineWidth = 4) {
    ctx.fillStyle = fillStyle;
    ctx.fill();
    ctx.lineWidth = lineWidth;
    ctx.strokeStyle = INK;
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    ctx.stroke();
  }

  _renderSprite(ctx, key, r) {
    switch (key) {
      // ================================================================
      // TIER 1: SEEDS & INSECTS
      // ================================================================
      case 'seed_wheat': {
        ctx.save();
        ctx.rotate(-0.35);
        ctx.beginPath();
        ctx.ellipse(0, 0, r * 0.92, r * 0.48, 0, 0, Math.PI * 2);
        const g = ctx.createLinearGradient(0, -r * 0.5, 0, r * 0.5);
        g.addColorStop(0, '#fef08a');
        g.addColorStop(1, '#d97706');
        this._outlineFill(ctx, g, 5);
        // Center crease
        ctx.strokeStyle = '#92400e';
        ctx.lineWidth = 3.5;
        ctx.beginPath();
        ctx.moveTo(-r * 0.65, 0);
        ctx.quadraticCurveTo(0, r * 0.14, r * 0.65, 0);
        ctx.stroke();
        // Specular highlight
        ctx.fillStyle = 'rgba(255,255,255,0.6)';
        ctx.beginPath();
        ctx.ellipse(-r * 0.2, -r * 0.2, r * 0.35, r * 0.1, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
        break;
      }

      case 'bread_crumb': {
        ctx.beginPath();
        ctx.moveTo(-r * 0.78, -r * 0.18);
        ctx.quadraticCurveTo(-r * 0.45, -r * 0.78, r * 0.18, -r * 0.65);
        ctx.quadraticCurveTo(r * 0.85, -r * 0.42, r * 0.74, r * 0.25);
        ctx.quadraticCurveTo(r * 0.22, r * 0.78, -r * 0.45, r * 0.58);
        ctx.quadraticCurveTo(-r * 0.9, r * 0.32, -r * 0.78, -r * 0.18);
        ctx.closePath();
        this._outlineFill(ctx, '#fed7aa', 5);
        // Toasty golden crust edge
        ctx.fillStyle = '#d97706';
        ctx.beginPath();
        ctx.arc(r * 0.25, -r * 0.2, r * 0.14, 0, Math.PI * 2);
        ctx.arc(-r * 0.22, r * 0.22, r * 0.11, 0, Math.PI * 2);
        ctx.fill();
        break;
      }

      case 'seed_corn':
      case 'golden_corn': {
        const isGold = key === 'golden_corn';
        ctx.beginPath();
        ctx.moveTo(-r * 0.48, r * 0.68);
        ctx.quadraticCurveTo(-r * 0.82, -r * 0.1, -r * 0.32, -r * 0.72);
        ctx.quadraticCurveTo(0, -r * 0.9, r * 0.32, -r * 0.72);
        ctx.quadraticCurveTo(r * 0.82, -r * 0.1, r * 0.48, r * 0.68);
        ctx.quadraticCurveTo(0, r * 0.86, -r * 0.48, r * 0.68);
        ctx.closePath();
        const g = ctx.createLinearGradient(-r * 0.4, -r * 0.7, r * 0.4, r * 0.7);
        g.addColorStop(0, isGold ? '#fef9c3' : '#fef08a');
        g.addColorStop(0.55, isGold ? '#facc15' : '#eab308');
        g.addColorStop(1, isGold ? '#d97706' : '#ca8a04');
        this._outlineFill(ctx, g, 5);
        // Kernel base nub
        ctx.fillStyle = isGold ? '#fffbeb' : '#fef9c3';
        ctx.beginPath();
        ctx.ellipse(0, r * 0.48, r * 0.28, r * 0.16, 0, 0, Math.PI * 2);
        ctx.fill();
        // Gloss
        ctx.fillStyle = 'rgba(255,255,255,0.65)';
        ctx.beginPath();
        ctx.ellipse(-r * 0.22, -r * 0.32, r * 0.16, r * 0.28, -0.3, 0, Math.PI * 2);
        ctx.fill();
        break;
      }

      case 'blueberry': {
        ctx.beginPath();
        ctx.arc(0, r * 0.06, r * 0.82, 0, Math.PI * 2);
        const g = ctx.createRadialGradient(-r * 0.25, -r * 0.2, r * 0.1, 0, r * 0.06, r * 0.88);
        g.addColorStop(0, '#93c5fd');
        g.addColorStop(0.55, '#3b82f6');
        g.addColorStop(1, '#1e3a8a');
        this._outlineFill(ctx, g, 5);
        // Calyx crown
        ctx.fillStyle = '#1e3a8a';
        ctx.beginPath();
        for (let i = 0; i < 5; i++) {
          const a = (i / 5) * Math.PI * 2 - Math.PI / 2;
          const x = Math.cos(a) * r * 0.28;
          const y = -r * 0.56 + Math.sin(a) * r * 0.16;
          if (i === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = 'rgba(255,255,255,0.55)';
        ctx.beginPath();
        ctx.ellipse(-r * 0.3, -r * 0.25, r * 0.22, r * 0.12, -0.5, 0, Math.PI * 2);
        ctx.fill();
        break;
      }

      case 'ladybug': {
        // Legs
        ctx.strokeStyle = INK;
        ctx.lineWidth = 4;
        for (let s = -1; s <= 1; s += 2) {
          for (const ly of [-0.35, 0.05, 0.42]) {
            ctx.beginPath();
            ctx.moveTo(s * r * 0.55, ly * r);
            ctx.lineTo(s * r * 0.92, (ly + 0.12) * r);
            ctx.stroke();
          }
        }
        // Shell
        ctx.beginPath();
        ctx.arc(0, r * 0.08, r * 0.76, 0, Math.PI * 2);
        this._outlineFill(ctx, '#ef4444', 5);
        // Head
        ctx.beginPath();
        ctx.arc(0, -r * 0.55, r * 0.34, Math.PI, 0);
        ctx.closePath();
        this._outlineFill(ctx, INK, 4);
        // Wing split
        ctx.strokeStyle = INK;
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.moveTo(0, -r * 0.52);
        ctx.lineTo(0, r * 0.84);
        ctx.stroke();
        // Spots
        ctx.fillStyle = INK;
        const spots = [[-0.36, -0.05, 0.14], [0.36, -0.05, 0.14], [-0.28, 0.42, 0.13], [0.28, 0.42, 0.13]];
        for (const [sx, sy, sr] of spots) {
          ctx.beginPath();
          ctx.arc(sx * r, sy * r, sr * r, 0, Math.PI * 2);
          ctx.fill();
        }
        break;
      }

      case 'earthworm': {
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        // Outer ink stroke
        ctx.strokeStyle = INK;
        ctx.lineWidth = r * 0.52;
        ctx.beginPath();
        ctx.moveTo(-r * 0.78, r * 0.18);
        ctx.bezierCurveTo(-r * 0.35, -r * 0.65, r * 0.15, r * 0.7, r * 0.78, -r * 0.15);
        ctx.stroke();
        // Pink body
        ctx.strokeStyle = '#f472b6';
        ctx.lineWidth = r * 0.34;
        ctx.stroke();
        // Band
        ctx.strokeStyle = '#fb7185';
        ctx.lineWidth = r * 0.36;
        ctx.beginPath();
        ctx.moveTo(-r * 0.12, -r * 0.05);
        ctx.lineTo(r * 0.08, r * 0.12);
        ctx.stroke();
        // Cute eyes on front end
        ctx.fillStyle = INK;
        ctx.beginPath();
        ctx.arc(r * 0.78, -r * 0.22, r * 0.07, 0, Math.PI * 2);
        ctx.fill();
        break;
      }

      case 'grasshopper': {
        // Hind jumping legs
        ctx.strokeStyle = INK;
        ctx.lineWidth = 6;
        ctx.beginPath();
        ctx.moveTo(-r * 0.15, -r * 0.1);
        ctx.lineTo(-r * 0.58, -r * 0.68);
        ctx.lineTo(-r * 0.85, r * 0.18);
        ctx.stroke();
        ctx.strokeStyle = '#22c55e';
        ctx.lineWidth = 3;
        ctx.stroke();
        // Body
        ctx.beginPath();
        ctx.ellipse(0, 0, r * 0.76, r * 0.34, -0.08, 0, Math.PI * 2);
        this._outlineFill(ctx, '#4ade80', 4.5);
        // Eye & antennae
        ctx.fillStyle = INK;
        ctx.beginPath();
        ctx.arc(r * 0.54, -r * 0.1, r * 0.1, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = INK;
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.moveTo(r * 0.66, -r * 0.18);
        ctx.lineTo(r * 0.96, -r * 0.55);
        ctx.moveTo(r * 0.72, -r * 0.04);
        ctx.lineTo(r * 1.0, -r * 0.28);
        ctx.stroke();
        break;
      }

      // ================================================================
      // TIER 2: GARDEN CRITTERS & PRODUCE
      // ================================================================
      case 'farm_egg':
      case 'golden_egg': {
        const isGold = key === 'golden_egg';
        ctx.beginPath();
        ctx.moveTo(0, -r * 0.88);
        ctx.bezierCurveTo(r * 0.68, -r * 0.84, r * 0.78, r * 0.78, 0, r * 0.84);
        ctx.bezierCurveTo(-r * 0.78, r * 0.78, -r * 0.68, -r * 0.84, 0, -r * 0.88);
        ctx.closePath();
        const g = ctx.createRadialGradient(-r * 0.22, -r * 0.28, r * 0.08, 0, 0, r);
        g.addColorStop(0, isGold ? '#fef9c3' : '#ffffff');
        g.addColorStop(0.6, isGold ? '#facc15' : '#f1f5f9');
        g.addColorStop(1, isGold ? '#ca8a04' : '#cbd5e1');
        this._outlineFill(ctx, g, 5);
        if (!isGold) {
          ctx.fillStyle = '#d6d3d1';
          ctx.beginPath();
          ctx.arc(r * 0.24, r * 0.22, r * 0.07, 0, Math.PI * 2);
          ctx.arc(-r * 0.2, r * 0.42, r * 0.05, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.fillStyle = 'rgba(255,255,255,0.65)';
        ctx.beginPath();
        ctx.ellipse(-r * 0.22, -r * 0.35, r * 0.14, r * 0.26, -0.35, 0, Math.PI * 2);
        ctx.fill();
        break;
      }

      case 'field_mouse': {
        // Curly pink tail
        ctx.strokeStyle = INK;
        ctx.lineWidth = 6;
        ctx.beginPath();
        ctx.moveTo(-r * 0.55, r * 0.15);
        ctx.quadraticCurveTo(-r * 1.05, r * 0.45, -r * 0.92, -r * 0.15);
        ctx.stroke();
        ctx.strokeStyle = '#f9a8d4';
        ctx.lineWidth = 3;
        ctx.stroke();
        // Body
        ctx.beginPath();
        ctx.ellipse(0, r * 0.08, r * 0.74, r * 0.5, 0, 0, Math.PI * 2);
        this._outlineFill(ctx, '#a1a1aa', 5);
        // Round ears
        for (const ey of [-0.36, 0.44]) {
          ctx.beginPath();
          ctx.arc(r * 0.25, ey * r, r * 0.26, 0, Math.PI * 2);
          this._outlineFill(ctx, '#a1a1aa', 4);
          ctx.fillStyle = '#f9a8d4';
          ctx.beginPath();
          ctx.arc(r * 0.26, ey * r, r * 0.14, 0, Math.PI * 2);
          ctx.fill();
        }
        // Nose & eyes
        ctx.fillStyle = '#f472b6';
        ctx.beginPath();
        ctx.arc(r * 0.72, r * 0.08, r * 0.11, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = INK;
        ctx.beginPath();
        ctx.arc(r * 0.46, -r * 0.08, r * 0.08, 0, Math.PI * 2);
        ctx.arc(r * 0.46, r * 0.22, r * 0.08, 0, Math.PI * 2);
        ctx.fill();
        break;
      }

      case 'garden_frog': {
        // Bent hind legs
        ctx.fillStyle = '#16a34a';
        ctx.strokeStyle = INK;
        ctx.lineWidth = 4.5;
        for (const sy of [-1, 1]) {
          ctx.beginPath();
          ctx.ellipse(-r * 0.38, sy * r * 0.56, r * 0.34, r * 0.2, sy * 0.4, 0, Math.PI * 2);
          this._outlineFill(ctx, '#22c55e', 4.5);
        }
        // Body
        ctx.beginPath();
        ctx.ellipse(r * 0.04, 0, r * 0.68, r * 0.58, 0, 0, Math.PI * 2);
        this._outlineFill(ctx, '#4ade80', 5);
        // Bulging frog eyes
        for (const sy of [-0.38, 0.38]) {
          ctx.beginPath();
          ctx.arc(r * 0.34, sy * r, r * 0.22, 0, Math.PI * 2);
          this._outlineFill(ctx, '#fef08a', 4);
          ctx.fillStyle = INK;
          ctx.beginPath();
          ctx.arc(r * 0.38, sy * r, r * 0.1, 0, Math.PI * 2);
          ctx.fill();
        }
        break;
      }

      case 'vine_tomato': {
        ctx.beginPath();
        ctx.arc(0, r * 0.08, r * 0.78, 0, Math.PI * 2);
        const g = ctx.createRadialGradient(-r * 0.25, -r * 0.18, r * 0.1, 0, r * 0.08, r * 0.8);
        g.addColorStop(0, '#fca5a5');
        g.addColorStop(0.45, '#ef4444');
        g.addColorStop(1, '#b91c1c');
        this._outlineFill(ctx, g, 5);
        // Star green calyx
        ctx.fillStyle = '#16a34a';
        ctx.strokeStyle = INK;
        ctx.lineWidth = 3;
        ctx.beginPath();
        for (let i = 0; i < 10; i++) {
          const a = (i / 10) * Math.PI * 2;
          const rad = i % 2 === 0 ? r * 0.42 : r * 0.16;
          const px = Math.cos(a) * rad;
          const py = -r * 0.48 + Math.sin(a) * rad * 0.6;
          if (i === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        break;
      }

      case 'flowerpot': {
        // Terracotta pot base
        ctx.beginPath();
        ctx.moveTo(-r * 0.46, r * 0.1);
        ctx.lineTo(r * 0.46, r * 0.1);
        ctx.lineTo(r * 0.34, r * 0.82);
        ctx.lineTo(-r * 0.34, r * 0.82);
        ctx.closePath();
        this._outlineFill(ctx, '#ea580c', 5);
        // Pot rim
        ctx.beginPath();
        ctx.roundRect(-r * 0.54, -r * 0.05, r * 1.08, r * 0.24, 6);
        this._outlineFill(ctx, '#f97316', 5);
        // Flower petals
        for (let i = 0; i < 6; i++) {
          const a = (i / 6) * Math.PI * 2;
          ctx.beginPath();
          ctx.arc(Math.cos(a) * r * 0.3, -r * 0.46 + Math.sin(a) * r * 0.26, r * 0.22, 0, Math.PI * 2);
          this._outlineFill(ctx, '#f43f5e', 4);
        }
        ctx.beginPath();
        ctx.arc(0, -r * 0.46, r * 0.18, 0, Math.PI * 2);
        this._outlineFill(ctx, '#fde047', 4);
        break;
      }

      case 'lawn_gnome': {
        // Blue body coat
        ctx.beginPath();
        ctx.roundRect(-r * 0.46, r * 0.05, r * 0.92, r * 0.72, 14);
        this._outlineFill(ctx, '#2563eb', 5);
        // Fluffy white beard
        ctx.beginPath();
        ctx.moveTo(-r * 0.38, -r * 0.05);
        ctx.quadraticCurveTo(0, r * 0.72, r * 0.38, -r * 0.05);
        ctx.closePath();
        this._outlineFill(ctx, '#ffffff', 4.5);
        // Nose
        ctx.beginPath();
        ctx.arc(0, -r * 0.02, r * 0.14, 0, Math.PI * 2);
        this._outlineFill(ctx, '#fda4af', 3.5);
        // Tall pointed red hat
        ctx.beginPath();
        ctx.moveTo(-r * 0.44, -r * 0.12);
        ctx.quadraticCurveTo(0, -r * 1.12, r * 0.16, -r * 0.95);
        ctx.lineTo(r * 0.44, -r * 0.12);
        ctx.closePath();
        this._outlineFill(ctx, '#ef4444', 5);
        break;
      }

      case 'prize_pumpkin': {
        // Stem
        ctx.beginPath();
        ctx.roundRect(-r * 0.12, -r * 0.9, r * 0.24, r * 0.34, 5);
        this._outlineFill(ctx, '#15803d', 4);
        // Pumpkin ribs
        for (const ox of [-0.34, 0.34, 0]) {
          ctx.beginPath();
          ctx.ellipse(ox * r, r * 0.08, r * (ox === 0 ? 0.44 : 0.46), r * 0.72, 0, 0, Math.PI * 2);
          this._outlineFill(ctx, ox === 0 ? '#fb923c' : '#ea580c', 5);
        }
        ctx.fillStyle = 'rgba(255,255,255,0.35)';
        ctx.beginPath();
        ctx.ellipse(-r * 0.14, -r * 0.22, r * 0.12, r * 0.3, -0.2, 0, Math.PI * 2);
        ctx.fill();
        break;
      }

      // ================================================================
      // TIER 3: BARNYARD ANIMALS
      // ================================================================
      case 'fluffy_rabbit': {
        // Long ears
        for (const sy of [-0.28, 0.28]) {
          ctx.beginPath();
          ctx.ellipse(-r * 0.1, sy * r, r * 0.56, r * 0.18, sy * 0.45, 0, Math.PI * 2);
          this._outlineFill(ctx, '#f8fafc', 4.5);
          ctx.fillStyle = '#fda4af';
          ctx.beginPath();
          ctx.ellipse(-r * 0.1, sy * r, r * 0.36, r * 0.09, sy * 0.45, 0, Math.PI * 2);
          ctx.fill();
        }
        // Plump body & cotton tail
        ctx.beginPath();
        ctx.arc(-r * 0.68, 0, r * 0.22, 0, Math.PI * 2);
        this._outlineFill(ctx, '#ffffff', 4);
        ctx.beginPath();
        ctx.ellipse(r * 0.05, 0, r * 0.66, r * 0.48, 0, 0, Math.PI * 2);
        this._outlineFill(ctx, '#f8fafc', 5);
        ctx.fillStyle = INK;
        ctx.beginPath();
        ctx.arc(r * 0.44, -r * 0.14, r * 0.08, 0, Math.PI * 2);
        ctx.arc(r * 0.44, r * 0.14, r * 0.08, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#fb7185';
        ctx.beginPath();
        ctx.arc(r * 0.68, 0, r * 0.09, 0, Math.PI * 2);
        ctx.fill();
        break;
      }

      case 'barn_cat': {
        // Curled orange tail
        ctx.strokeStyle = INK;
        ctx.lineWidth = 10;
        ctx.beginPath();
        ctx.moveTo(-r * 0.55, 0);
        ctx.quadraticCurveTo(-r * 1.05, -r * 0.5, -r * 0.72, -r * 0.72);
        ctx.stroke();
        ctx.strokeStyle = '#fb923c';
        ctx.lineWidth = 5;
        ctx.stroke();
        // Body + Head
        ctx.beginPath();
        ctx.ellipse(-r * 0.08, 0, r * 0.62, r * 0.44, 0, 0, Math.PI * 2);
        this._outlineFill(ctx, '#fb923c', 5);
        // Pointed cat ears
        for (const sy of [-1, 1]) {
          ctx.beginPath();
          ctx.moveTo(r * 0.2, sy * r * 0.22);
          ctx.lineTo(r * 0.35, sy * r * 0.62);
          ctx.lineTo(r * 0.56, sy * r * 0.26);
          ctx.closePath();
          this._outlineFill(ctx, '#fb923c', 4.5);
        }
        ctx.beginPath();
        ctx.arc(r * 0.42, 0, r * 0.36, 0, Math.PI * 2);
        this._outlineFill(ctx, '#fdba74', 5);
        ctx.fillStyle = INK;
        ctx.beginPath();
        ctx.arc(r * 0.52, -r * 0.14, r * 0.07, 0, Math.PI * 2);
        ctx.arc(r * 0.52, r * 0.14, r * 0.07, 0, Math.PI * 2);
        ctx.fill();
        break;
      }

      case 'farm_dog': {
        // Wagging tail
        ctx.strokeStyle = INK;
        ctx.lineWidth = 9;
        ctx.beginPath();
        ctx.moveTo(-r * 0.6, 0);
        ctx.lineTo(-r * 0.92, -r * 0.35);
        ctx.stroke();
        ctx.strokeStyle = '#b45309';
        ctx.lineWidth = 4.5;
        ctx.stroke();
        // Body
        ctx.beginPath();
        ctx.ellipse(-r * 0.06, 0, r * 0.68, r * 0.46, 0, 0, Math.PI * 2);
        this._outlineFill(ctx, '#b45309', 5);
        // Floppy ears
        for (const sy of [-0.4, 0.4]) {
          ctx.beginPath();
          ctx.ellipse(r * 0.32, sy * r, r * 0.16, r * 0.28, sy * 0.3, 0, Math.PI * 2);
          this._outlineFill(ctx, '#78350f', 4.5);
        }
        // Head & pale muzzle
        ctx.beginPath();
        ctx.arc(r * 0.44, 0, r * 0.36, 0, Math.PI * 2);
        this._outlineFill(ctx, '#d97706', 5);
        ctx.fillStyle = '#fef3c7';
        ctx.beginPath();
        ctx.arc(r * 0.6, 0, r * 0.18, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = INK;
        ctx.beginPath();
        ctx.arc(r * 0.7, 0, r * 0.09, 0, Math.PI * 2);
        ctx.arc(r * 0.48, -r * 0.14, r * 0.07, 0, Math.PI * 2);
        ctx.arc(r * 0.48, r * 0.14, r * 0.07, 0, Math.PI * 2);
        ctx.fill();
        break;
      }

      case 'muddy_pig':
      case 'gold_piggy': {
        const isGold = key === 'gold_piggy';
        // Curly tail
        ctx.strokeStyle = INK;
        ctx.lineWidth = 6;
        ctx.beginPath();
        ctx.arc(-r * 0.82, -r * 0.06, r * 0.14, 0, Math.PI * 1.6);
        ctx.stroke();
        // Plump pig body
        ctx.beginPath();
        ctx.ellipse(0, 0, r * 0.78, r * 0.56, 0, 0, Math.PI * 2);
        const fill = isGold ? '#facc15' : '#f472b6';
        this._outlineFill(ctx, fill, 5);
        if (!isGold) {
          // Mud splash
          ctx.fillStyle = '#78350f';
          ctx.beginPath();
          ctx.ellipse(-r * 0.22, r * 0.14, r * 0.25, r * 0.18, 0.3, 0, Math.PI * 2);
          ctx.fill();
        } else {
          // Coin slot on back
          ctx.fillStyle = INK;
          ctx.beginPath();
          ctx.roundRect(-r * 0.24, -r * 0.06, r * 0.38, r * 0.12, 3);
          ctx.fill();
        }
        // Ears
        for (const sy of [-0.42, 0.42]) {
          ctx.beginPath();
          ctx.ellipse(r * 0.36, sy * r, r * 0.16, r * 0.13, sy * 0.4, 0, Math.PI * 2);
          this._outlineFill(ctx, isGold ? '#eab308' : '#ec4899', 4);
        }
        // Flat snout
        ctx.beginPath();
        ctx.ellipse(r * 0.74, 0, r * 0.16, r * 0.24, 0, 0, Math.PI * 2);
        this._outlineFill(ctx, isGold ? '#fef08a' : '#f9a8d4', 4);
        ctx.fillStyle = INK;
        ctx.beginPath();
        ctx.arc(r * 0.76, -r * 0.08, r * 0.045, 0, Math.PI * 2);
        ctx.arc(r * 0.76, r * 0.08, r * 0.045, 0, Math.PI * 2);
        ctx.fill();
        // Eyes
        ctx.beginPath();
        ctx.arc(r * 0.48, -r * 0.18, r * 0.07, 0, Math.PI * 2);
        ctx.arc(r * 0.48, r * 0.18, r * 0.07, 0, Math.PI * 2);
        ctx.fill();
        break;
      }

      // ================================================================
      // TIER 4: LIVESTOCK, TREES & FARM MACHINERY
      // ================================================================
      case 'woolly_sheep': {
        // Scalloped cloud wool puffs
        ctx.fillStyle = '#f8fafc';
        ctx.strokeStyle = INK;
        ctx.lineWidth = 4.5;
        for (let i = 0; i < 8; i++) {
          const a = (i / 8) * Math.PI * 2;
          ctx.beginPath();
          ctx.arc(Math.cos(a) * r * 0.42 - r * 0.08, Math.sin(a) * r * 0.34, r * 0.32, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
        }
        ctx.beginPath();
        ctx.ellipse(-r * 0.08, 0, r * 0.62, r * 0.48, 0, 0, Math.PI * 2);
        ctx.fill();
        // Dark face + wool tuft
        ctx.beginPath();
        ctx.ellipse(r * 0.56, 0, r * 0.28, r * 0.24, 0, 0, Math.PI * 2);
        this._outlineFill(ctx, '#334155', 4.5);
        ctx.beginPath();
        ctx.arc(r * 0.42, 0, r * 0.18, 0, Math.PI * 2);
        this._outlineFill(ctx, '#ffffff', 3.5);
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(r * 0.64, -r * 0.1, r * 0.06, 0, Math.PI * 2);
        ctx.arc(r * 0.64, r * 0.1, r * 0.06, 0, Math.PI * 2);
        ctx.fill();
        break;
      }

      case 'dairy_cow': {
        // Body
        ctx.beginPath();
        ctx.roundRect(-r * 0.72, -r * 0.46, r * 1.18, r * 0.92, r * 0.36);
        this._outlineFill(ctx, '#ffffff', 5);
        // Cow patches
        ctx.fillStyle = '#1e293b';
        ctx.beginPath();
        ctx.ellipse(-r * 0.34, -r * 0.14, r * 0.24, r * 0.18, 0.3, 0, Math.PI * 2);
        ctx.ellipse(r * 0.02, r * 0.2, r * 0.22, r * 0.16, -0.4, 0, Math.PI * 2);
        ctx.fill();
        // Curved horns
        for (const sy of [-1, 1]) {
          ctx.beginPath();
          ctx.arc(r * 0.48, sy * r * 0.32, r * 0.14, 0, Math.PI * 2);
          this._outlineFill(ctx, '#fef08a', 3.5);
        }
        // Head & pink muzzle
        ctx.beginPath();
        ctx.roundRect(r * 0.32, -r * 0.28, r * 0.52, r * 0.56, r * 0.18);
        this._outlineFill(ctx, '#f8fafc', 5);
        ctx.beginPath();
        ctx.ellipse(r * 0.72, 0, r * 0.16, r * 0.24, 0, 0, Math.PI * 2);
        this._outlineFill(ctx, '#fbcfe8', 4);
        ctx.fillStyle = INK;
        ctx.beginPath();
        ctx.arc(r * 0.52, -r * 0.14, r * 0.07, 0, Math.PI * 2);
        ctx.arc(r * 0.52, r * 0.14, r * 0.07, 0, Math.PI * 2);
        ctx.fill();
        break;
      }

      case 'galloping_horse': {
        // Flowing dark tail
        ctx.beginPath();
        ctx.moveTo(-r * 0.65, 0);
        ctx.quadraticCurveTo(-r * 1.05, -r * 0.3, -r * 0.95, r * 0.15);
        ctx.lineTo(-r * 0.62, r * 0.15);
        ctx.closePath();
        this._outlineFill(ctx, '#451a03', 4);
        // Body
        ctx.beginPath();
        ctx.ellipse(-r * 0.08, 0, r * 0.68, r * 0.42, 0, 0, Math.PI * 2);
        this._outlineFill(ctx, '#92400e', 5);
        // Neck & head
        ctx.beginPath();
        ctx.ellipse(r * 0.5, 0, r * 0.38, r * 0.22, 0, 0, Math.PI * 2);
        this._outlineFill(ctx, '#b45309', 5);
        // Mane stripe & white blaze
        ctx.fillStyle = '#451a03';
        ctx.fillRect(r * 0.18, -r * 0.08, r * 0.32, r * 0.16);
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(r * 0.58, -r * 0.05, r * 0.22, r * 0.1);
        break;
      }

      case 'apple_tree':
      case 'park_oak': {
        const isApple = key === 'apple_tree';
        // Trunk shadow
        ctx.fillStyle = 'rgba(0,0,0,0.22)';
        ctx.beginPath();
        ctx.ellipse(r * 0.14, r * 0.2, r * 0.72, r * 0.62, 0, 0, Math.PI * 2);
        ctx.fill();
        // Outer foliage lobes
        const lobes = 7;
        for (let i = 0; i < lobes; i++) {
          const a = (i / lobes) * Math.PI * 2;
          ctx.beginPath();
          ctx.arc(Math.cos(a) * r * 0.42, Math.sin(a) * r * 0.42, r * 0.48, 0, Math.PI * 2);
          this._outlineFill(ctx, isApple ? '#22c55e' : '#16a34a', 5);
        }
        // Center sunlit canopy
        ctx.beginPath();
        ctx.arc(-r * 0.08, -r * 0.08, r * 0.62, 0, Math.PI * 2);
        ctx.fillStyle = isApple ? '#4ade80' : '#22c55e';
        ctx.fill();
        // Apples or oak leaf highlights
        if (isApple) {
          ctx.fillStyle = '#ef4444';
          ctx.strokeStyle = INK;
          ctx.lineWidth = 2.5;
          for (const [ax, ay] of [[-0.3, -0.25], [0.28, -0.32], [0.32, 0.22], [-0.24, 0.3], [0.02, 0.02]]) {
            ctx.beginPath();
            ctx.arc(ax * r, ay * r, r * 0.11, 0, Math.PI * 2);
            ctx.fill();
            ctx.stroke();
          }
        } else {
          ctx.fillStyle = 'rgba(134, 239, 172, 0.45)';
          ctx.beginPath();
          ctx.arc(-r * 0.22, -r * 0.22, r * 0.26, 0, Math.PI * 2);
          ctx.fill();
        }
        break;
      }

      case 'red_tractor': {
        // Rear oversized lugged tires
        for (const sy of [-0.54, 0.54]) {
          ctx.beginPath();
          ctx.roundRect(-r * 0.66, sy * r - r * 0.18, r * 0.52, r * 0.36, 6);
          this._outlineFill(ctx, '#1e293b', 4.5);
          ctx.beginPath();
          ctx.roundRect(r * 0.34, sy * r - r * 0.12, r * 0.32, r * 0.24, 5);
          this._outlineFill(ctx, '#1e293b', 4);
        }
        // Red chassis
        ctx.beginPath();
        ctx.roundRect(-r * 0.54, -r * 0.36, r * 1.32, r * 0.72, 10);
        this._outlineFill(ctx, '#dc2626', 5);
        // Yellow cab roof
        ctx.beginPath();
        ctx.roundRect(-r * 0.46, -r * 0.3, r * 0.56, r * 0.6, 8);
        this._outlineFill(ctx, '#facc15', 4.5);
        // Exhaust stack
        ctx.beginPath();
        ctx.arc(r * 0.5, -r * 0.18, r * 0.09, 0, Math.PI * 2);
        this._outlineFill(ctx, '#475569', 3.5);
        break;
      }

      // ================================================================
      // TIER 5-6: VEHICLES
      // ================================================================
      case 'family_sedan':
      case 'police_cruiser': {
        const isPolice = key === 'police_cruiser';
        // Wheels peeking
        ctx.fillStyle = '#0f172a';
        for (const wx of [-0.52, 0.44]) {
          for (const wy of [-0.52, 0.4]) {
            ctx.fillRect(wx * r, wy * r, r * 0.24, r * 0.12);
          }
        }
        // Car chassis
        ctx.beginPath();
        ctx.roundRect(-r * 0.85, -r * 0.46, r * 1.7, r * 0.92, r * 0.22);
        this._outlineFill(ctx, isPolice ? '#1e293b' : '#3b82f6', 5);
        // Police white doors
        if (isPolice) {
          ctx.fillStyle = '#f8fafc';
          ctx.fillRect(-r * 0.36, -r * 0.43, r * 0.72, r * 0.86);
        }
        // Windshield & rear glass
        ctx.beginPath();
        ctx.roundRect(-r * 0.45, -r * 0.35, r * 0.96, r * 0.7, 10);
        this._outlineFill(ctx, '#0f172a', 3.5);
        // Roof panel
        ctx.beginPath();
        ctx.roundRect(-r * 0.3, -r * 0.31, r * 0.58, r * 0.62, 6);
        this._outlineFill(ctx, isPolice ? '#ffffff' : '#60a5fa', 3);
        // Light bar or glass shine
        if (isPolice) {
          ctx.fillStyle = '#ef4444';
          ctx.fillRect(-r * 0.06, -r * 0.26, r * 0.14, r * 0.24);
          ctx.fillStyle = '#38bdf8';
          ctx.fillRect(-r * 0.06, r * 0.02, r * 0.14, r * 0.24);
        }
        // Headlights
        ctx.fillStyle = '#fef08a';
        ctx.fillRect(r * 0.74, -r * 0.36, r * 0.1, r * 0.2);
        ctx.fillRect(r * 0.74, r * 0.16, r * 0.1, r * 0.2);
        break;
      }

      case 'school_bus': {
        ctx.beginPath();
        ctx.roundRect(-r * 0.92, -r * 0.44, r * 1.84, r * 0.88, r * 0.16);
        this._outlineFill(ctx, '#facc15', 5);
        // Windshield
        ctx.fillStyle = '#1e293b';
        ctx.beginPath();
        ctx.roundRect(r * 0.58, -r * 0.36, r * 0.22, r * 0.72, 4);
        ctx.fill();
        // Roof ribs & hatch
        ctx.strokeStyle = '#ca8a04';
        ctx.lineWidth = 3;
        for (const rx of [-0.55, -0.15, 0.25]) {
          ctx.beginPath();
          ctx.moveTo(rx * r, -r * 0.36);
          ctx.lineTo(rx * r, r * 0.36);
          ctx.stroke();
        }
        ctx.beginPath();
        ctx.roundRect(-r * 0.32, -r * 0.18, r * 0.32, r * 0.36, 4);
        this._outlineFill(ctx, '#fef08a', 3);
        break;
      }

      case 'semi_truck': {
        // Cargo Trailer
        ctx.beginPath();
        ctx.roundRect(-r * 0.94, -r * 0.44, r * 1.24, r * 0.88, 6);
        this._outlineFill(ctx, '#f8fafc', 5);
        ctx.fillStyle = '#cbd5e1';
        ctx.fillRect(-r * 0.86, -r * 0.1, r * 1.08, r * 0.2);
        // Cab
        ctx.beginPath();
        ctx.roundRect(r * 0.34, -r * 0.42, r * 0.58, r * 0.84, 10);
        this._outlineFill(ctx, '#ea580c', 5);
        ctx.fillStyle = '#0f172a';
        ctx.fillRect(r * 0.64, -r * 0.34, r * 0.18, r * 0.68);
        break;
      }

      default: {
        // Fallback crisp circular badge (for any extruded item preview in Feastopedia)
        const tpl = ITEM_BY_ID[key];
        const col = tpl ? tpl.color : '#facc15';
        const acc = tpl ? tpl.accentColor : '#f97316';
        ctx.beginPath();
        ctx.roundRect(-r * 0.68, -r * 0.68, r * 1.36, r * 1.36, 18);
        this._outlineFill(ctx, col, 5);
        ctx.beginPath();
        ctx.arc(0, 0, r * 0.38, 0, Math.PI * 2);
        this._outlineFill(ctx, acc, 4);
        break;
      }
    }
  }
}
