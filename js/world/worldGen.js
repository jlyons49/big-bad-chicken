/**
 * Big Bad Chicken 2.5D - World Generation, Roads, Ponds & Intentional Cluster Layout
 */

import {
  BIOMES,
  GAME_CONFIG,
  ITEM_BY_ID,
  ITEM_TIERS,
  getBiomeAt,
} from '../config/constants.js';
import { DualSpatialHash } from './spatialHash.js';
import { PropItem, LivingCritter, TrafficVehicle } from './entities.js';

export class WorldMap {
  constructor() {
    this.width = GAME_CONFIG.WORLD_SIZE;
    this.height = GAME_CONFIG.WORLD_SIZE;
    this.centerX = GAME_CONFIG.WORLD_CENTER;
    this.centerY = GAME_CONFIG.WORLD_CENTER;

    this.spatialHash = new DualSpatialHash(320, 2200);
    this.staticItems = [];
    this.activeSuckedItems = [];
    this.critters = [];
    this.vehicles = [];
    this.roads = [];
    this.ponds = [];
    this.hotspots = { 1: [], 2: [], 3: [], 4: [], 5: [], 6: [], 7: [] };

    this._initInfrastructure();
    this.populateInitialWorld();
  }

  _initInfrastructure() {
    const cx = this.centerX;
    const cy = this.centerY;

    this.roads = [
      { type: 'ring', r: 3800, width: 88, surface: 'paved', color: '#64748b', edge: '#94a3b8', line: '#fde047' },
      { type: 'ring', r: 7400, width: 112, surface: 'dirt', color: '#a16207', edge: '#ca8a04', line: null },
      { type: 'ring', r: 12800, width: 165, surface: 'paved', color: '#475569', edge: '#64748b', line: '#facc15' },
      { type: 'ring', r: 22500, width: 245, surface: 'paved', color: '#334155', edge: '#475569', line: '#facc15' },
      { type: 'ring', r: 32500, width: 340, surface: 'highway', color: '#1e293b', edge: '#64748b', line: '#facc15' },
      // Cross boulevards
      { type: 'line', axis: 'x', x1: cx - 34800, y1: cy, x2: cx + 34800, y2: cy, minGap: 2100, width: 210, color: '#334155', line: '#facc15' },
      { type: 'line', axis: 'y', x1: cx, y1: cy - 34800, x2: cx, y2: cy + 34800, minGap: 2100, width: 210, color: '#334155', line: '#facc15' },
    ];

    this.ponds = [
      { x: cx + 1950, y: cy - 1250, rx: 430, ry: 300, angle: -0.25 },
      { x: cx - 2200, y: cy + 1650, rx: 320, ry: 220, angle: 0.4 },
      { x: cx + 8200, y: cy + 6800, rx: 720, ry: 490, angle: 0.15 },
      { x: cx - 9100, y: cy - 5900, rx: 640, ry: 440, angle: -0.35 },
    ];
  }

  _isOnRoadOrPond(x, y, margin = 40) {
    const cx = this.centerX;
    const cy = this.centerY;
    const r = Math.hypot(x - cx, y - cy);

    for (let i = 0; i < this.roads.length; i++) {
      const rd = this.roads[i];
      if (rd.type === 'ring') {
        if (Math.abs(r - rd.r) < rd.width * 0.55 + margin) return true;
      } else if (rd.type === 'line') {
        if (r > rd.minGap && r < 35000) {
          if (rd.axis === 'x' && Math.abs(y - rd.y1) < rd.width * 0.55 + margin) return true;
          if (rd.axis === 'y' && Math.abs(x - rd.x1) < rd.width * 0.55 + margin) return true;
        }
      }
    }

    for (let i = 0; i < this.ponds.length; i++) {
      const p = this.ponds[i];
      const dx = x - p.x;
      const dy = y - p.y;
      if (dx * dx + dy * dy < (Math.max(p.rx, p.ry) + margin) ** 2) return true;
    }

    return false;
  }

  _addProp(x, y, id) {
    const tpl = ITEM_BY_ID[id];
    if (!tpl) return null;
    const item = new PropItem(x, y, tpl);
    this.staticItems.push(item);
    this.spatialHash.insert(item);
    return item;
  }

  _addCritter(x, y, id) {
    const tpl = ITEM_BY_ID[id];
    if (!tpl) return null;
    const critter = new LivingCritter(x, y, tpl);
    this.critters.push(critter);
    return critter;
  }

  _tryPlaceLargeProp(x, y, id, placedBounds, avoidRoads = true) {
    const tpl = ITEM_BY_ID[id];
    if (!tpl) return null;
    if (avoidRoads && this._isOnRoadOrPond(x, y, tpl.size * 0.9)) return null;

    for (let i = 0; i < placedBounds.length; i++) {
      const b = placedBounds[i];
      const minDist = (b.size + tpl.size) * 1.15;
      const dx = x - b.x;
      const dy = y - b.y;
      if (dx * dx + dy * dy < minDist * minDist) {
        return null;
      }
    }

    const item = this._addProp(x, y, id);
    if (item) {
      placedBounds.push({ x, y, size: tpl.size });
    }
    return item;
  }

  spawnDynamicItem(x, y, id, popVx = 0, popVy = 0) {
    const tpl = ITEM_BY_ID[id];
    if (!tpl) return null;

    if (tpl.isLiving) {
      const critter = new LivingCritter(x, y, tpl);
      critter.vx = popVx;
      critter.vy = popVy;
      this.critters.push(critter);
      return critter;
    }

    const item = new PropItem(x, y, tpl);
    item.popVx = popVx;
    item.popVy = popVy;
    item.popTimer = 0.45;
    this.staticItems.push(item);
    this.spatialHash.insert(item);
    return item;
  }

  populateInitialWorld() {
    this.spatialHash.clear();
    this.staticItems = [];
    this.activeSuckedItems = [];
    this.critters = [];
    this.vehicles = [];
    this.hotspots = { 1: [], 2: [], 3: [], 4: [], 5: [], 6: [], 7: [] };

    const cx = this.centerX;
    const cy = this.centerY;

    // ------------------------------------------------------------------
    // ZONE 1: Sunny Coop & Backyard (r = 0 .. 1600) -> Tier 1
    // ------------------------------------------------------------------
    // 6 curved appetizing trails radiating right from spawn so combos start immediately!
    const t1SnackIds = ['seed_wheat', 'bread_crumb', 'seed_corn', 'blueberry', 'ladybug', 'earthworm'];
    for (let arm = 0; arm < 6; arm++) {
      const baseAngle = (arm / 6) * Math.PI * 2;
      for (let step = 0; step < 26; step++) {
        const dist = 85 + step * 52;
        const a = baseAngle + Math.sin(step * 0.35) * 0.25;
        const x = cx + Math.cos(a) * dist + (Math.random() - 0.5) * 14;
        const y = cy + Math.sin(a) * dist + (Math.random() - 0.5) * 14;
        const id = step % 9 === 8 ? 'golden_corn' : t1SnackIds[step % t1SnackIds.length];
        this._addProp(x, y, id);
        if (step === 14) {
          this.hotspots[1].push({ x, y, id: 'golden_corn' });
        }
      }
    }

    // Backyard clusters of grain, worms, berries, bugs & golden corn
    for (let c = 0; c < 48; c++) {
      const angle = Math.random() * Math.PI * 2;
      const dist = 220 + Math.random() * 1350;
      const bx = cx + Math.cos(angle) * dist;
      const by = cy + Math.sin(angle) * dist;
      const count = 8 + Math.floor(Math.random() * 6);
      const primaryId = t1SnackIds[c % t1SnackIds.length];
      for (let k = 0; k < count; k++) {
        const px = bx + (Math.random() - 0.5) * 180;
        const py = by + (Math.random() - 0.5) * 180;
        this._addProp(px, py, k === 0 && c % 4 === 0 ? 'golden_corn' : primaryId);
      }
      if (c % 4 === 0) {
        this.hotspots[1].push({ x: bx, y: by });
      }
    }

    // Hopping grasshoppers in Zone 1
    for (let i = 0; i < 42; i++) {
      const a = Math.random() * Math.PI * 2;
      const d = 260 + Math.random() * 1320;
      this._addCritter(cx + Math.cos(a) * d, cy + Math.sin(a) * d, 'grasshopper');
    }

    // ------------------------------------------------------------------
    // ZONE 2: Kitchen Garden & Pond (r = 1400 .. 3800) -> Tier 2
    // ------------------------------------------------------------------
    // Neat garden rows (tomatoes, pumpkins, flowerpots, eggs, gnomes)
    const gardenPlots = 36;
    for (let p = 0; p < gardenPlots; p++) {
      const angle = (p / gardenPlots) * Math.PI * 2 + (Math.random() - 0.5) * 0.1;
      const dist = 1650 + Math.random() * 1950;
      const px = cx + Math.cos(angle) * dist;
      const py = cy + Math.sin(angle) * dist;
      if (this._isOnRoadOrPond(px, py, 120)) continue;

      const rot = Math.random() * Math.PI;
      const cosR = Math.cos(rot);
      const sinR = Math.sin(rot);
      const cropId = p % 3 === 0 ? 'prize_pumpkin' : p % 2 === 0 ? 'vine_tomato' : 'flowerpot';
      for (let row = -1; row <= 1; row++) {
        for (let col = -2; col <= 2; col++) {
          const lx = col * 95;
          const ly = row * 95;
          const gx = px + lx * cosR - ly * sinR;
          const gy = py + lx * sinR + ly * cosR;
          if (!this._isOnRoadOrPond(gx, gy, 35)) {
            this._addProp(gx, gy, cropId);
          }
        }
      }
      // Corner gnomes & golden egg nest
      this._addProp(px + 220 * cosR, py + 220 * sinR, 'lawn_gnome');
      if (p % 3 === 0) {
        this._addProp(px - 200 * cosR, py - 200 * sinR, 'golden_egg');
        this.hotspots[2].push({ x: px, y: py });
      }
    }

    // Scattered farm eggs & gnomes
    for (let i = 0; i < 240; i++) {
      const a = Math.random() * Math.PI * 2;
      const d = 1450 + Math.random() * 2300;
      const x = cx + Math.cos(a) * d;
      const y = cy + Math.sin(a) * d;
      if (this._isOnRoadOrPond(x, y, 30)) continue;
      const id = i % 11 === 0 ? 'golden_egg' : i % 3 === 0 ? 'farm_egg' : i % 2 === 0 ? 'lawn_gnome' : 'vine_tomato';
      this._addProp(x, y, id);
    }

    // Pond-rim frogs & field mice
    for (let i = 0; i < 45; i++) {
      const pond = this.ponds[i % 2];
      const a = Math.random() * Math.PI * 2;
      const x = pond.x + Math.cos(a) * (pond.rx + 60 + Math.random() * 140);
      const y = pond.y + Math.sin(a) * (pond.ry + 60 + Math.random() * 140);
      this._addCritter(x, y, 'garden_frog');
    }
    for (let i = 0; i < 55; i++) {
      const a = Math.random() * Math.PI * 2;
      const d = 1500 + Math.random() * 2200;
      this._addCritter(cx + Math.cos(a) * d, cy + Math.sin(a) * d, i % 3 === 0 ? 'garden_frog' : 'field_mouse');
    }

    // ------------------------------------------------------------------
    // ZONE 3: Barnyard & Paddock (r = 3400 .. 7400) -> Tier 3
    // ------------------------------------------------------------------
    const tier3Bounds = [];
    const paddocks = 34;
    for (let p = 0; p < paddocks; p++) {
      const a = (p / paddocks) * Math.PI * 2 + (Math.random() - 0.5) * 0.1;
      const d = 4050 + Math.random() * 3100;
      const px = cx + Math.cos(a) * d;
      const py = cy + Math.sin(a) * d;
      if (this._isOnRoadOrPond(px, py, 240)) continue;

      // Picket fence paddock corners
      const half = 210;
      const fenceOffsets = [
        [-half, -half], [0, -half], [half, -half],
        [-half, half], [0, half], [half, half],
      ];
      for (const [ox, oy] of fenceOffsets) {
        this._tryPlaceLargeProp(px + ox, py + oy, 'picket_fence', tier3Bounds);
      }
      // Hay bales inside
      this._tryPlaceLargeProp(px - 65, py, 'hay_bale', tier3Bounds);
      this._tryPlaceLargeProp(px + 65, py + 40, 'hay_bale', tier3Bounds);
      // Pigs & Gold Piggy Banks
      this._addCritter(px, py - 45, 'muddy_pig');
      this._addCritter(px + 55, py - 25, 'fluffy_rabbit');
      if (p % 2 === 0) {
        this._tryPlaceLargeProp(px, py + 90, 'gold_piggy', tier3Bounds);
        this.hotspots[3].push({ x: px, y: py });
      }
    }

    // Loose hay bales & gold piggies
    for (let i = 0; i < 160; i++) {
      const a = Math.random() * Math.PI * 2;
      const d = 3950 + Math.random() * 3350;
      const x = cx + Math.cos(a) * d;
      const y = cy + Math.sin(a) * d;
      const id = i % 10 === 0 ? 'gold_piggy' : i % 2 === 0 ? 'hay_bale' : 'picket_fence';
      this._tryPlaceLargeProp(x, y, id, tier3Bounds);
    }

    // Living critters: rabbits, cats, dogs, pigs, and flocks of Rival AI Chickens
    for (let i = 0; i < 42; i++) {
      const a = Math.random() * Math.PI * 2;
      const d = 3200 + Math.random() * 4400;
      this._addCritter(cx + Math.cos(a) * d, cy + Math.sin(a) * d, 'rival_chicken');
    }
    const barnyardCritters = ['fluffy_rabbit', 'barn_cat', 'farm_dog', 'muddy_pig'];
    for (let i = 0; i < 85; i++) {
      const a = Math.random() * Math.PI * 2;
      const d = 3600 + Math.random() * 3800;
      this._addCritter(cx + Math.cos(a) * d, cy + Math.sin(a) * d, barnyardCritters[i % barnyardCritters.length]);
    }

    // ------------------------------------------------------------------
    // ZONE 4: Rolling Pastures & Farms (r = 6800 .. 13200) -> Tier 4
    // ------------------------------------------------------------------
    const tier4Bounds = [];
    const farmsteads = 44;
    for (let f = 0; f < farmsteads; f++) {
      const a = (f / farmsteads) * Math.PI * 2 + (Math.random() - 0.5) * 0.08;
      const d = 7950 + Math.random() * 4500;
      const fx = cx + Math.cos(a) * d;
      const fy = cy + Math.sin(a) * d;
      if (this._isOnRoadOrPond(fx, fy, 450)) continue;

      const barn = this._tryPlaceLargeProp(fx, fy, 'red_barn', tier4Bounds);
      if (!barn) continue;

      this._tryPlaceLargeProp(fx + 430, fy - 120, 'grain_silo', tier4Bounds);
      this._tryPlaceLargeProp(fx - 380, fy + 220, 'red_tractor', tier4Bounds);
      this._tryPlaceLargeProp(fx + 350, fy + 310, 'apple_tree', tier4Bounds);
      this._tryPlaceLargeProp(fx - 420, fy - 240, 'apple_tree', tier4Bounds);

      // Herd of livestock grazing around farmstead
      this._addCritter(fx - 120, fy + 380, 'dairy_cow');
      this._addCritter(fx + 140, fy + 420, 'dairy_cow');
      this._addCritter(fx + 320, fy + 80, 'woolly_sheep');
      this._addCritter(fx - 320, fy + 40, 'galloping_horse');

      this.hotspots[4].push({ x: fx, y: fy });
    }

    // Additional tractors, apple orchards & loose silos
    for (let i = 0; i < 160; i++) {
      const a = Math.random() * Math.PI * 2;
      const d = 7600 + Math.random() * 5100;
      const x = cx + Math.cos(a) * d;
      const y = cy + Math.sin(a) * d;
      const id = i % 4 === 0 ? 'grain_silo' : i % 3 === 0 ? 'red_tractor' : 'apple_tree';
      this._tryPlaceLargeProp(x, y, id, tier4Bounds);
    }

    // Pasture herds
    const livestockIds = ['woolly_sheep', 'dairy_cow', 'galloping_horse'];
    for (let i = 0; i < 75; i++) {
      const a = Math.random() * Math.PI * 2;
      const d = 7650 + Math.random() * 5200;
      this._addCritter(cx + Math.cos(a) * d, cy + Math.sin(a) * d, livestockIds[i % livestockIds.length]);
    }

    // ------------------------------------------------------------------
    // ZONE 5: Suburbia & Town Square (r = 12200 .. 22500) -> Tier 5
    // ------------------------------------------------------------------
    const tier5Bounds = [];
    const neighborhoods = 72;
    for (let n = 0; n < neighborhoods; n++) {
      const a = (n / neighborhoods) * Math.PI * 2 + (Math.random() - 0.5) * 0.05;
      const d = 13600 + (n % 3) * 2600 + Math.random() * 1400;
      const bx = cx + Math.cos(a) * d;
      const by = cy + Math.sin(a) * d;
      if (this._isOnRoadOrPond(bx, by, 700)) continue;

      // Suburban house pair + park oak + occasional mart/water tower
      this._tryPlaceLargeProp(bx - 390, by - 220, 'suburban_house', tier5Bounds);
      this._tryPlaceLargeProp(bx + 390, by - 200, 'suburban_house', tier5Bounds);
      this._tryPlaceLargeProp(bx - 360, by + 440, 'park_oak', tier5Bounds);

      if (n % 3 === 0) {
        this._tryPlaceLargeProp(bx + 420, by + 480, 'grocery_mart', tier5Bounds);
        this.hotspots[5].push({ x: bx, y: by });
      } else if (n % 4 === 1) {
        this._tryPlaceLargeProp(bx + 420, by + 450, 'water_tower', tier5Bounds);
        this.hotspots[5].push({ x: bx, y: by });
      } else {
        this._tryPlaceLargeProp(bx + 380, by + 440, 'park_oak', tier5Bounds);
      }
    }

    // Parked suburban cars & extra oak trees
    for (let i = 0; i < 150; i++) {
      const a = Math.random() * Math.PI * 2;
      const d = 13200 + Math.random() * 8900;
      const x = cx + Math.cos(a) * d;
      const y = cy + Math.sin(a) * d;
      const id = i % 5 === 0 ? 'school_bus' : i % 4 === 0 ? 'police_cruiser' : i % 2 === 0 ? 'family_sedan' : 'park_oak';
      this._tryPlaceLargeProp(x, y, id, tier5Bounds);
    }

    // ------------------------------------------------------------------
    // ZONE 6: Downtown Metropolis & Harbor (r = 21000 .. 36500) -> Tier 6
    // ------------------------------------------------------------------
    const tier6Bounds = [];
    const districts = 48;
    for (let dIdx = 0; dIdx < districts; dIdx++) {
      const a = (dIdx / districts) * Math.PI * 2 + (Math.random() - 0.5) * 0.04;
      const rad = 23600 + (dIdx % 2 === 0 ? 1500 : 5400) + Math.random() * 1800;
      const dx = cx + Math.cos(a) * rad;
      const dy = cy + Math.sin(a) * rad;
      if (this._isOnRoadOrPond(dx, dy, 1100)) continue;

      this._tryPlaceLargeProp(dx - 820, dy - 780, 'office_tower', tier6Bounds);
      this._tryPlaceLargeProp(dx + 860, dy - 750, 'mega_skyscraper', tier6Bounds);
      this._tryPlaceLargeProp(dx - 860, dy + 820, 'mega_skyscraper', tier6Bounds);
      if (dIdx % 3 === 0) {
        this._tryPlaceLargeProp(dx + 920, dy + 860, 'sports_stadium', tier6Bounds);
      } else {
        this._tryPlaceLargeProp(dx + 850, dy + 820, 'office_tower', tier6Bounds);
      }
      this.hotspots[6].push({ x: dx, y: dy });
    }

    // Ocean Cruise Liners in the harbor sea ring (r = 35400 .. 39200)
    for (let i = 0; i < 18; i++) {
      const a = (i / 18) * Math.PI * 2 + 0.14;
      const d = 36200 + (i % 2) * 2100;
      const sx = cx + Math.cos(a) * d;
      const sy = cy + Math.sin(a) * d;
      this._tryPlaceLargeProp(sx, sy, 'cruise_liner', tier6Bounds, false);
    }

    // ------------------------------------------------------------------
    // ZONE 7: Alpine Rim, Volcanoes & Cosmic Orbit (r = 34200 .. 50500) -> Tier 7
    // ------------------------------------------------------------------
    const tier7Bounds = [];
    // Alpine Mountain range along coast/skyline rim
    for (let i = 0; i < 24; i++) {
      const a = (i / 24) * Math.PI * 2 + 0.08;
      const d = 34400 + (i % 2) * 1200;
      const mx = cx + Math.cos(a) * d;
      const my = cy + Math.sin(a) * d;
      const m = this._tryPlaceLargeProp(mx, my, 'alpine_mountain', tier7Bounds, false);
      if (m && i % 3 === 0) this.hotspots[7].push({ x: mx, y: my });
    }

    // Active Volcanoes along outer ocean islands
    for (let i = 0; i < 14; i++) {
      const a = (i / 14) * Math.PI * 2 + 0.22;
      const d = 37800 + (i % 2) * 1400;
      const vx = cx + Math.cos(a) * d;
      const vy = cy + Math.sin(a) * d;
      const v = this._tryPlaceLargeProp(vx, vy, 'active_volcano', tier7Bounds, false);
      if (v) this.hotspots[7].push({ x: vx, y: vy });
    }

    // Orbital Rocket Pads on outer launch platforms
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      const d = 41400 + (i % 2) * 1200;
      this._tryPlaceLargeProp(cx + Math.cos(a) * d, cy + Math.sin(a) * d, 'rocket_pad', tier7Bounds, false);
    }

    // Golden Orbital Satellites
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2 + 0.26;
      const d = 44200 + (i % 2) * 1200;
      const sx = cx + Math.cos(a) * d;
      const sy = cy + Math.sin(a) * d;
      this._tryPlaceLargeProp(sx, sy, 'orbital_satellite', tier7Bounds, false);
      this.hotspots[7].push({ x: sx, y: sy });
    }

    // 8 Colossal Lunar Moons orbiting evenly in outer space!
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      const d = 47400;
      const mx = cx + Math.cos(a) * d;
      const my = cy + Math.sin(a) * d;
      this._tryPlaceLargeProp(mx, my, 'the_moon', tier7Bounds, false);
      this.hotspots[7].push({ x: mx, y: my, isMoon: true });
    }

    // ------------------------------------------------------------------
    // LIVE DRIVING ROAD TRAFFIC (Tier 5 & Tier 6 vehicles!)
    // ------------------------------------------------------------------
    const sedanTpl = ITEM_BY_ID['family_sedan'];
    const policeTpl = ITEM_BY_ID['police_cruiser'];
    const busTpl = ITEM_BY_ID['school_bus'];
    const semiTpl = ITEM_BY_ID['semi_truck'];

    // Ring road traffic at r=12800 and r=22500
    for (let i = 0; i < 20; i++) {
      const a = (i / 20) * Math.PI * 2;
      const dir = i % 2 === 0 ? 1 : -1;
      const tpl = i % 5 === 0 ? policeTpl : i % 4 === 0 ? busTpl : sedanTpl;
      this.vehicles.push(new TrafficVehicle(tpl, {
        mode: 'ring',
        ringRadius: 12800,
        laneOffset: dir * 38,
        ringAngle: a,
        direction: dir,
        speed: 620 + (i % 3) * 80,
      }));
    }

    for (let i = 0; i < 24; i++) {
      const a = (i / 24) * Math.PI * 2;
      const dir = i % 2 === 0 ? 1 : -1;
      const tpl = i % 4 === 0 ? policeTpl : i % 3 === 0 ? busTpl : sedanTpl;
      this.vehicles.push(new TrafficVehicle(tpl, {
        mode: 'ring',
        ringRadius: 22500,
        laneOffset: dir * 56,
        ringAngle: a,
        direction: dir,
        speed: 780 + (i % 3) * 95,
      }));
    }

    // Highway Semi-Trucks on r=32500
    for (let i = 0; i < 18; i++) {
      const a = (i / 18) * Math.PI * 2;
      const dir = i % 2 === 0 ? 1 : -1;
      this.vehicles.push(new TrafficVehicle(i % 3 === 0 ? policeTpl : semiTpl, {
        mode: 'ring',
        ringRadius: 32500,
        laneOffset: dir * 75,
        ringAngle: a,
        direction: dir,
        speed: 1050 + (i % 3) * 120,
      }));
    }

    // Cross avenue commuters
    for (let i = 0; i < 12; i++) {
      const dir = i % 2 === 0 ? 1 : -1;
      const axis = i < 6 ? 'x' : 'y';
      const offset = 13500 + (i % 6) * 3200;
      const pos = cx + (dir > 0 ? -offset : offset);
      this.vehicles.push(new TrafficVehicle(i % 3 === 0 ? busTpl : sedanTpl, {
        mode: 'line',
        axis,
        fixedCoord: (axis === 'x' ? cy : cx) + dir * 48,
        pos,
        direction: dir,
        minPos: cx - 34000,
        maxPos: cx + 34000,
        speed: 740,
      }));
    }
  }

  getBiome(x, y) {
    return getBiomeAt(x, y);
  }

  findNearestHotspot(x, y, targetTier) {
    const clampedTier = Math.min(7, Math.max(1, targetTier));
    const list = this.hotspots[clampedTier];
    if (!list || list.length === 0) return null;

    let best = null;
    let bestDistSq = Infinity;
    for (let i = 0; i < list.length; i++) {
      const h = list[i];
      const dx = h.x - x;
      const dy = h.y - y;
      const dSq = dx * dx + dy * dy;
      if (dSq < bestDistSq) {
        bestDistSq = dSq;
        best = h;
      }
    }
    return best;
  }
}
