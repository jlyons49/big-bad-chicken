/**
 * Big Bad Chicken 2.5D - Procedural Painterly Terrain Texture Generator
 * Generates seamless tileable offscreen canvas textures once at startup.
 */

function seededRand(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

export class TextureLibrary {
  constructor() {
    this.canvases = {};
    this.patterns = new WeakMap();
    this._generateAll();
  }

  _createTile(size, drawFn) {
    const c = document.createElement('canvas');
    c.width = size;
    c.height = size;
    const ctx = c.getContext('2d');
    drawFn(ctx, size);
    return c;
  }

  _wrapDraw(ctx, size, x, y, fn) {
    for (let ox = -size; ox <= size; ox += size) {
      for (let oy = -size; oy <= size; oy += size) {
        ctx.save();
        ctx.translate(x + ox, y + oy);
        fn(ctx);
        ctx.restore();
      }
    }
  }

  _generateAll() {
    // 1. Sunny Coop Meadow Grass
    this.canvases.coopGrass = this._createTile(256, (ctx, S) => {
      const rand = seededRand(101);
      ctx.fillStyle = '#78c850';
      ctx.fillRect(0, 0, S, S);

      // Soft velvety painterly sunlit patches
      for (let i = 0; i < 16; i++) {
        const x = rand() * S;
        const y = rand() * S;
        const r = 28 + rand() * 44;
        const col = i % 2 === 0 ? 'rgba(134, 239, 172, 0.22)' : 'rgba(54, 145, 42, 0.16)';
        this._wrapDraw(ctx, S, x, y, (c) => {
          const g = c.createRadialGradient(0, 0, 0, 0, 0, r);
          g.addColorStop(0, col);
          g.addColorStop(1, 'rgba(120, 200, 80, 0)');
          c.fillStyle = g;
          c.beginPath();
          c.arc(0, 0, r, 0, Math.PI * 2);
          c.fill();
        });
      }

      // Stylized grass blade tufts
      ctx.strokeStyle = 'rgba(46, 125, 50, 0.28)';
      ctx.lineWidth = 2;
      ctx.lineCap = 'round';
      for (let i = 0; i < 42; i++) {
        const x = rand() * S;
        const y = rand() * S;
        this._wrapDraw(ctx, S, x, y, (c) => {
          c.beginPath();
          c.moveTo(-4, 4);
          c.quadraticCurveTo(-5, -4, -7, -7);
          c.moveTo(0, 4);
          c.quadraticCurveTo(0, -5, 1, -9);
          c.moveTo(4, 4);
          c.quadraticCurveTo(6, -3, 8, -6);
          c.stroke();
        });
      }

      // Tiny wildflowers
      for (let i = 0; i < 12; i++) {
        const x = rand() * S;
        const y = rand() * S;
        const petal = i % 3 === 0 ? '#fef08a' : '#ffffff';
        this._wrapDraw(ctx, S, x, y, (c) => {
          c.fillStyle = petal;
          for (let p = 0; p < 4; p++) {
            const a = (p / 4) * Math.PI * 2;
            c.beginPath();
            c.arc(Math.cos(a) * 3, Math.sin(a) * 3, 2, 0, Math.PI * 2);
            c.fill();
          }
          c.fillStyle = '#f59e0b';
          c.beginPath();
          c.arc(0, 0, 1.8, 0, Math.PI * 2);
          c.fill();
        });
      }
    });

    // 2. Kitchen Garden Turf & Clover
    this.canvases.gardenSoil = this._createTile(256, (ctx, S) => {
      const rand = seededRand(202);
      ctx.fillStyle = '#5eb642';
      ctx.fillRect(0, 0, S, S);

      for (let i = 0; i < 18; i++) {
        const x = rand() * S;
        const y = rand() * S;
        const r = 26 + rand() * 42;
        const col = i % 2 === 0 ? 'rgba(101, 163, 13, 0.2)' : 'rgba(163, 230, 53, 0.15)';
        this._wrapDraw(ctx, S, x, y, (c) => {
          const g = c.createRadialGradient(0, 0, 0, 0, 0, r);
          g.addColorStop(0, col);
          g.addColorStop(1, 'rgba(94, 182, 66, 0)');
          c.fillStyle = g;
          c.beginPath();
          c.arc(0, 0, r, 0, Math.PI * 2);
          c.fill();
        });
      }

      // Clover clusters & blossoms
      for (let i = 0; i < 26; i++) {
        const x = rand() * S;
        const y = rand() * S;
        this._wrapDraw(ctx, S, x, y, (c) => {
          c.fillStyle = 'rgba(21, 128, 61, 0.25)';
          c.beginPath();
          c.arc(-2.5, 0, 3, 0, Math.PI * 2);
          c.arc(2.5, 0, 3, 0, Math.PI * 2);
          c.arc(0, -3, 3, 0, Math.PI * 2);
          c.fill();
        });
      }
    });

    // 3. Rolling Golden-Green Pasture
    this.canvases.pastureGrass = this._createTile(256, (ctx, S) => {
      const rand = seededRand(303);
      ctx.fillStyle = '#62a83c';
      ctx.fillRect(0, 0, S, S);

      for (let i = 0; i < 14; i++) {
        const x = rand() * S;
        const y = rand() * S;
        const w = 42 + rand() * 48;
        const col = i % 2 === 0 ? 'rgba(163, 230, 53, 0.16)' : 'rgba(21, 128, 61, 0.16)';
        this._wrapDraw(ctx, S, x, y, (c) => {
          const g = c.createRadialGradient(0, 0, 0, 0, 0, w);
          g.addColorStop(0, col);
          g.addColorStop(1, 'rgba(98, 168, 60, 0)');
          c.fillStyle = g;
          c.beginPath();
          c.arc(0, 0, w, 0, Math.PI * 2);
          c.fill();
        });
      }

      ctx.strokeStyle = 'rgba(254, 240, 138, 0.22)';
      ctx.lineWidth = 1.8;
      for (let i = 0; i < 24; i++) {
        const x = rand() * S;
        const y = rand() * S;
        this._wrapDraw(ctx, S, x, y, (c) => {
          c.beginPath();
          c.moveTo(0, 5);
          c.quadraticCurveTo(3, -3, 6, -8);
          c.stroke();
        });
      }
    });

    // 4. Suburban Manicured Lawn
    this.canvases.suburbGrass = this._createTile(256, (ctx, S) => {
      const rand = seededRand(404);
      ctx.fillStyle = '#65a86b';
      ctx.fillRect(0, 0, S, S);

      // Subtle diagonal mower bands
      ctx.fillStyle = 'rgba(255, 255, 255, 0.045)';
      ctx.fillRect(0, 0, S, 64);
      ctx.fillRect(0, 128, S, 64);

      for (let i = 0; i < 32; i++) {
        const x = rand() * S;
        const y = rand() * S;
        this._wrapDraw(ctx, S, x, y, (c) => {
          c.fillStyle = 'rgba(20, 83, 45, 0.16)';
          c.fillRect(-1, -3, 2, 6);
        });
      }
    });

    // 5. Urban City Pavement
    this.canvases.cityAsphalt = this._createTile(256, (ctx, S) => {
      const rand = seededRand(505);
      ctx.fillStyle = '#3f4b5e';
      ctx.fillRect(0, 0, S, S);

      // Subtle sidewalk / plaza grid lines
      ctx.strokeStyle = 'rgba(15, 23, 42, 0.24)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      for (let g = 0; g < S; g += 64) {
        ctx.moveTo(g, 0);
        ctx.lineTo(g, S);
        ctx.moveTo(0, g);
        ctx.lineTo(S, g);
      }
      ctx.stroke();

      // Aggregate texture speckles
      for (let i = 0; i < 90; i++) {
        const x = rand() * S;
        const y = rand() * S;
        ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.09)';
        ctx.fillRect(x, y, 2.5, 2.5);
      }
    });

    // 6. Illustrated Ocean / Harbor Water
    this.canvases.oceanWater = this._createTile(256, (ctx, S) => {
      const rand = seededRand(606);
      ctx.fillStyle = '#0284c7';
      ctx.fillRect(0, 0, S, S);

      for (let i = 0; i < 12; i++) {
        const x = rand() * S;
        const y = rand() * S;
        this._wrapDraw(ctx, S, x, y, (c) => {
          c.fillStyle = 'rgba(56, 189, 248, 0.18)';
          c.beginPath();
          c.ellipse(0, 0, 32, 12, 0, 0, Math.PI * 2);
          c.fill();
        });
      }

      ctx.strokeStyle = 'rgba(224, 242, 254, 0.38)';
      ctx.lineWidth = 2.5;
      ctx.lineCap = 'round';
      for (let i = 0; i < 16; i++) {
        const x = rand() * S;
        const y = rand() * S;
        this._wrapDraw(ctx, S, x, y, (c) => {
          c.beginPath();
          c.moveTo(-14, 2);
          c.quadraticCurveTo(-5, -4, 4, 2);
          c.quadraticCurveTo(11, 6, 18, 0);
          c.stroke();
        });
      }
    });

    // 7. Cosmic Starfield Space
    this.canvases.cosmicSpace = this._createTile(512, (ctx, S) => {
      const rand = seededRand(707);
      ctx.fillStyle = '#070b1e';
      ctx.fillRect(0, 0, S, S);

      // Soft nebula washes
      const nebulae = [
        [140, 160, 150, 'rgba(99, 102, 241, 0.12)'],
        [360, 340, 180, 'rgba(192, 132, 252, 0.1)'],
        [410, 90, 110, 'rgba(56, 189, 248, 0.09)'],
      ];
      for (const [nx, ny, nr, col] of nebulae) {
        this._wrapDraw(ctx, S, nx, ny, (c) => {
          const g = c.createRadialGradient(0, 0, 0, 0, 0, nr);
          g.addColorStop(0, col);
          g.addColorStop(1, 'rgba(7, 11, 30, 0)');
          c.fillStyle = g;
          c.beginPath();
          c.arc(0, 0, nr, 0, Math.PI * 2);
          c.fill();
        });
      }

      // Twinkling stars & diamond sparkles
      for (let i = 0; i < 110; i++) {
        const x = rand() * S;
        const y = rand() * S;
        const r = 0.8 + rand() * 1.8;
        ctx.fillStyle = i % 7 === 0 ? '#fde047' : i % 5 === 0 ? '#bae6fd' : '#ffffff';
        ctx.globalAlpha = 0.45 + rand() * 0.55;
        ctx.beginPath();
        ctx.arc(x, y, r, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1.0;

      for (let i = 0; i < 8; i++) {
        const x = rand() * S;
        const y = rand() * S;
        this._wrapDraw(ctx, S, x, y, (c) => {
          c.fillStyle = 'rgba(255, 255, 255, 0.85)';
          c.beginPath();
          c.moveTo(0, -6);
          c.lineTo(1.5, -1.5);
          c.lineTo(6, 0);
          c.lineTo(1.5, 1.5);
          c.lineTo(0, 6);
          c.lineTo(-1.5, 1.5);
          c.lineTo(-6, 0);
          c.lineTo(-1.5, -1.5);
          c.closePath();
          c.fill();
        });
      }
    });
  }

  getPattern(ctx, key) {
    let map = this.patterns.get(ctx);
    if (!map) {
      map = {};
      this.patterns.set(ctx, map);
    }
    if (!map[key] && this.canvases[key]) {
      map[key] = ctx.createPattern(this.canvases[key], 'repeat');
    }
    return map[key] || null;
  }
}
