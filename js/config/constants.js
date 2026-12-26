/**
 * Big Bad Chicken 2.5D - Core Configuration, Biomes, Scale Math & Consumables
 */

export const GAME_CONFIG = {
  WORLD_RADIUS: 52000,
  WORLD_SIZE: 104000,
  WORLD_CENTER: 52000,
  PLAYABLE_RADIUS: 51200,

  INITIAL_PLAYER_SIZE: 20,
  MAX_PLAYER_SIZE: 2400,

  // Agile base world speed (scales with player.size / INITIAL_PLAYER_SIZE)
  BASE_SPEED: 235,

  // Stamina-powered Dash & Peck-Lunge (does NOT punish hunger!)
  MAX_STAMINA: 100,
  DASH_STAMINA_COST: 36,
  STAMINA_REGEN: 28,
  STAMINA_REGEN_DELAY: 0.32,
  STAMINA_ON_EAT: 7,
  DASH_SPEED_MULT: 1.62,
  DASH_SUCTION_MULT: 1.3,
  LUNGE_DURATION: 0.18,
  LUNGE_SPEED_MULT: 2.05,

  // Forgiving Power-Fantasy Hunger
  INITIAL_HUNGER: 100,
  MAX_HUNGER: 100,
  BASE_HUNGER_DRAIN: 1.15,
  HUNGER_LOW_THRESHOLD: 22,
  MILESTONE_HUNGER_GRACE: 1.5,

  // Katamari Suction & Edibility
  SUCTION_RANGE_RATIO: 1.95,
  SUCTION_SPEED: 540,
  EAT_RATIO: 1.03,
  FRENZY_EAT_RATIO: 1.28,
  RATTLE_RATIO: 1.45,
  MAX_RATTLE_SHAKES: 2,

  // Combo & Feast Frenzy
  COMBO_TIMEOUT: 3.4,
  FRENZY_MAX_CHARGE: 100,
  FRENZY_DURATION: 7.0,
  FRENZY_SPEED_MULT: 1.3,
  FRENZY_SUCTION_MULT: 1.5,
  FRENZY_SCORE_MULT: 2.0,
  FRENZY_COIN_MULT: 2.0,
  FRENZY_BIG_EXTEND: 0.35,
  FRENZY_MAX_TIME: 10.5,

  MAX_LEVEL: 1000000,
};

export const BIOMES = [
  {
    id: 'coop',
    tier: 1,
    name: 'Sunny Coop & Backyard',
    badge: '🐣',
    minR: 0,
    maxR: 1600,
    noiseAmp: 110,
    noiseFreq: 5,
    seed: 1.1,
    texture: 'coopGrass',
    color: '#78c850',
    edgeColor: '#63b03d',
    accentColor: '#fde047',
  },
  {
    id: 'garden',
    tier: 2,
    name: 'Kitchen Garden & Pond',
    badge: '🌻',
    minR: 1400,
    maxR: 3800,
    noiseAmp: 220,
    noiseFreq: 6,
    seed: 2.3,
    texture: 'gardenSoil',
    color: '#5eb642',
    edgeColor: '#4c9c33',
    accentColor: '#fb923c',
  },
  {
    id: 'barnyard',
    tier: 3,
    name: 'Barnyard & Paddock',
    badge: '🌾',
    minR: 3400,
    maxR: 7400,
    noiseAmp: 380,
    noiseFreq: 5,
    seed: 3.7,
    texture: 'pastureGrass',
    color: '#84b83f',
    edgeColor: '#6ea12f',
    accentColor: '#facc15',
  },
  {
    id: 'pasture',
    tier: 4,
    name: 'Rolling Pastures & Farms',
    badge: '🐄',
    minR: 6800,
    maxR: 13200,
    noiseAmp: 620,
    noiseFreq: 7,
    seed: 4.9,
    texture: 'pastureGrass',
    color: '#549f3e',
    edgeColor: '#41852e',
    accentColor: '#a3e635',
  },
  {
    id: 'suburb',
    tier: 5,
    name: 'Suburbia & Town Square',
    badge: '🏡',
    minR: 12200,
    maxR: 22500,
    noiseAmp: 950,
    noiseFreq: 6,
    seed: 6.2,
    texture: 'suburbGrass',
    color: '#65a86b',
    edgeColor: '#508d56',
    accentColor: '#38bdf8',
  },
  {
    id: 'city',
    tier: 6,
    name: 'Downtown Metropolis & Harbor',
    badge: '🏙️',
    minR: 21000,
    maxR: 36500,
    noiseAmp: 1200,
    noiseFreq: 8,
    seed: 7.8,
    texture: 'cityAsphalt',
    color: '#475569',
    edgeColor: '#334155',
    accentColor: '#60a5fa',
  },
  {
    id: 'cosmic',
    tier: 7,
    name: 'Alpine Rim & Cosmic Orbit',
    badge: '🌌',
    minR: 35000,
    maxR: 52000,
    oceanMinR: 35000,
    oceanMaxR: 40500,
    noiseAmp: 1400,
    noiseFreq: 6,
    seed: 9.4,
    texture: 'cosmicSpace',
    color: '#0b1026',
    edgeColor: '#1e1b4b',
    accentColor: '#c084fc',
  },
];

export const LEVEL_MILESTONES = [
  { level: 1, title: 'Hatchling', badge: '🐣', targetSeconds: 0, baseCoins: 0, speedBonusCoins: 0 },
  { level: 10, title: 'Yard Pecking Order', badge: '🐥', targetSeconds: 30, baseCoins: 12, speedBonusCoins: 8 },
  { level: 50, title: 'Garden Menace', badge: '🌻', targetSeconds: 65, baseCoins: 20, speedBonusCoins: 15 },
  { level: 100, title: 'Barnyard Terror', badge: '🐔', targetSeconds: 110, baseCoins: 30, speedBonusCoins: 20 },
  { level: 500, title: 'Apex Rooster', badge: '🐓', targetSeconds: 165, baseCoins: 45, speedBonusCoins: 30 },
  { level: 1000, title: 'Township Devourer', badge: '🏘️', targetSeconds: 230, baseCoins: 65, speedBonusCoins: 45 },
  { level: 5000, title: 'Suburban Leviathan', badge: '🚗', targetSeconds: 300, baseCoins: 90, speedBonusCoins: 65 },
  { level: 10000, title: 'Kaiju Clucker', badge: '🦖', targetSeconds: 380, baseCoins: 130, speedBonusCoins: 90 },
  { level: 50000, title: 'Skyscraper Crusher', badge: '🏙️', targetSeconds: 470, baseCoins: 185, speedBonusCoins: 135 },
  { level: 100000, title: 'Metropolis Feaster', badge: '🌆', targetSeconds: 560, baseCoins: 260, speedBonusCoins: 190 },
  { level: 500000, title: 'Titan of the Coop', badge: '🌋', targetSeconds: 660, baseCoins: 380, speedBonusCoins: 280 },
  { level: 1000000, title: 'COSMIC APOCALYPSE CHICKEN', badge: '🌌', targetSeconds: 780, baseCoins: 650, speedBonusCoins: 550 },
];

export const SIZE_TO_METERS_STOPS = [
  [20, 0.15],
  [44, 0.55],
  [95, 2.2],
  [200, 8.5],
  [420, 35],
  [880, 220],
  [1650, 2500],
  [2100, 120000],
  [2400, 3500000],
];

export const SIZE_TO_LEVEL_STOPS = [
  [20, 1],
  [34, 10],
  [55, 50],
  [95, 100],
  [165, 500],
  [250, 1000],
  [450, 5000],
  [720, 10000],
  [1100, 50000],
  [1450, 100000],
  [1900, 500000],
  [2300, 1000000],
];

export const ITEM_TIERS = [
  {
    tier: 1,
    name: 'Seeds & Insects',
    badge: '🌱',
    minPlayerSize: 0,
    items: [
      { id: 'seed_wheat', name: 'Wheat Grain', tier: 1, size: 6.5, height: 0, points: 15, hunger: 2.5, coins: 0, spriteKey: 'seed_wheat', color: '#fef08a', accentColor: '#eab308' },
      { id: 'bread_crumb', name: 'Golden Crumb', tier: 1, size: 7.5, height: 0, points: 22, hunger: 3.0, coins: 0, spriteKey: 'bread_crumb', color: '#fed7aa', accentColor: '#d97706' },
      { id: 'seed_corn', name: 'Corn Kernel', tier: 1, size: 9, height: 0, points: 32, hunger: 3.8, coins: 0, spriteKey: 'seed_corn', color: '#facc15', accentColor: '#ca8a04' },
      { id: 'blueberry', name: 'Sweet Blueberry', tier: 1, size: 10.5, height: 0, points: 44, hunger: 4.5, coins: 0, spriteKey: 'blueberry', color: '#60a5fa', accentColor: '#1d4ed8' },
      { id: 'ladybug', name: 'Spotted Ladybug', tier: 1, size: 12, height: 0, points: 60, hunger: 5.5, coins: 0, spriteKey: 'ladybug', color: '#ef4444', accentColor: '#1e1b2e' },
      { id: 'earthworm', name: 'Wiggly Earthworm', tier: 1, size: 13.5, height: 0, points: 78, hunger: 6.8, coins: 0, spriteKey: 'earthworm', color: '#f472b6', accentColor: '#db2777' },
      { id: 'grasshopper', name: 'Crispy Grasshopper', tier: 1, size: 15.5, height: 0, points: 105, hunger: 8.2, coins: 0, spriteKey: 'grasshopper', color: '#86efac', accentColor: '#15803d', isLiving: 'hop' },
      { id: 'golden_corn', name: 'Golden Corn', tier: 1, size: 11, height: 0, points: 135, hunger: 12.0, coins: 4, spriteKey: 'golden_corn', color: '#fde047', accentColor: '#f59e0b', isGolden: true },
    ],
  },
  {
    tier: 2,
    name: 'Garden Critters & Produce',
    badge: '🍅',
    minPlayerSize: 40,
    items: [
      { id: 'farm_egg', name: 'Farm Egg', tier: 2, size: 19, height: 0, points: 170, hunger: 9.5, coins: 0, spriteKey: 'farm_egg', color: '#f8fafc', accentColor: '#e2e8f0' },
      { id: 'field_mouse', name: 'Field Mouse', tier: 2, size: 22, height: 0, points: 240, hunger: 11.5, coins: 0, spriteKey: 'field_mouse', color: '#a1a1aa', accentColor: '#f472b6', isLiving: 'scurry' },
      { id: 'garden_frog', name: 'Garden Frog', tier: 2, size: 25, height: 0, points: 320, hunger: 13.5, coins: 0, spriteKey: 'garden_frog', color: '#4ade80', accentColor: '#16a34a', isLiving: 'hop' },
      { id: 'vine_tomato', name: 'Vine Tomato', tier: 2, size: 27, height: 0, points: 390, hunger: 14.5, coins: 0, spriteKey: 'vine_tomato', color: '#ef4444', accentColor: '#22c55e' },
      { id: 'flowerpot', name: 'Terracotta Flowerpot', tier: 2, size: 31, height: 0, points: 510, hunger: 16.5, coins: 0, spriteKey: 'flowerpot', color: '#ea580c', accentColor: '#f43f5e' },
      { id: 'lawn_gnome', name: 'Lawn Gnome', tier: 2, size: 35, height: 0, points: 680, hunger: 18.5, coins: 0, spriteKey: 'lawn_gnome', color: '#ef4444', accentColor: '#38bdf8' },
      { id: 'prize_pumpkin', name: 'Prize Pumpkin', tier: 2, size: 40, height: 0, points: 880, hunger: 21.0, coins: 0, spriteKey: 'prize_pumpkin', color: '#f97316', accentColor: '#15803d' },
      { id: 'golden_egg', name: 'Golden Egg', tier: 2, size: 24, height: 0, points: 640, hunger: 22.0, coins: 10, spriteKey: 'golden_egg', color: '#fbbf24', accentColor: '#fef08a', isGolden: true },
    ],
  },
  {
    tier: 3,
    name: 'Barnyard Animals & Obstacles',
    badge: '🐷',
    minPlayerSize: 88,
    items: [
      { id: 'fluffy_rabbit', name: 'Fluffy Rabbit', tier: 3, size: 44, height: 0, points: 1350, hunger: 23.0, coins: 0, spriteKey: 'fluffy_rabbit', color: '#f1f5f9', accentColor: '#fb7185', isLiving: 'hop' },
      { id: 'barn_cat', name: 'Barn Cat', tier: 3, size: 51, height: 0, points: 2100, hunger: 27.0, coins: 0, spriteKey: 'barn_cat', color: '#fb923c', accentColor: '#fef3c7', isLiving: 'scurry' },
      { id: 'rival_chicken', name: 'Rival Chicken', tier: 3, size: 54, height: 0, points: 2900, hunger: 31.0, coins: 0, spriteKey: 'rival_chicken', color: '#ffffff', accentColor: '#ef4444', isLiving: 'chicken' },
      { id: 'picket_fence', name: 'Picket Fence', tier: 3, size: 56, height: 34, extrudeType: 'fence', points: 2700, hunger: 26.0, coins: 0, spriteKey: 'picket_fence', color: '#f8fafc', accentColor: '#cbd5e1' },
      { id: 'farm_dog', name: 'Farm Dog', tier: 3, size: 62, height: 0, points: 3700, hunger: 32.0, coins: 0, spriteKey: 'farm_dog', color: '#b45309', accentColor: '#fef3c7', isLiving: 'scurry' },
      { id: 'hay_bale', name: 'Giant Hay Bale', tier: 3, size: 70, height: 48, extrudeType: 'hay', points: 4900, hunger: 35.0, coins: 0, spriteKey: 'hay_bale', color: '#facc15', accentColor: '#ca8a04' },
      { id: 'muddy_pig', name: 'Muddy Pig', tier: 3, size: 78, height: 0, points: 6600, hunger: 40.0, coins: 0, spriteKey: 'muddy_pig', color: '#f472b6', accentColor: '#db2777', isLiving: 'graze' },
      { id: 'gold_piggy', name: 'Gold Piggy Bank', tier: 3, size: 66, height: 0, points: 5400, hunger: 42.0, coins: 22, spriteKey: 'gold_piggy', color: '#fbbf24', accentColor: '#fef08a', isGolden: true, pinata: { spawnId: 'golden_corn', count: 3, coinBurst: 16 } },
    ],
  },
  {
    tier: 4,
    name: 'Livestock & Farmsteads',
    badge: '🚜',
    minPlayerSize: 190,
    items: [
      { id: 'woolly_sheep', name: 'Woolly Sheep', tier: 4, size: 92, height: 0, points: 11000, hunger: 44.0, coins: 0, spriteKey: 'woolly_sheep', color: '#f8fafc', accentColor: '#334155', isLiving: 'graze' },
      { id: 'dairy_cow', name: 'Dairy Cow', tier: 4, size: 112, height: 0, points: 18500, hunger: 52.0, coins: 0, spriteKey: 'dairy_cow', color: '#ffffff', accentColor: '#1e293b', isLiving: 'graze' },
      { id: 'galloping_horse', name: 'Galloping Horse', tier: 4, size: 128, height: 0, points: 27500, hunger: 58.0, coins: 0, spriteKey: 'galloping_horse', color: '#92400e', accentColor: '#451a03', isLiving: 'graze' },
      { id: 'apple_tree', name: 'Orchard Apple Tree', tier: 4, size: 138, height: 0, points: 35000, hunger: 55.0, coins: 0, spriteKey: 'apple_tree', color: '#22c55e', accentColor: '#ef4444', pinata: { spawnId: 'vine_tomato', count: 4, coinBurst: 4 } },
      { id: 'red_tractor', name: 'Red Farm Tractor', tier: 4, size: 152, height: 0, points: 47000, hunger: 65.0, coins: 0, spriteKey: 'red_tractor', color: '#dc2626', accentColor: '#facc15' },
      { id: 'grain_silo', name: 'Grain Silo', tier: 4, size: 168, height: 155, extrudeType: 'silo', points: 66000, hunger: 72.0, coins: 0, spriteKey: 'grain_silo', color: '#cbd5e1', accentColor: '#dc2626' },
      { id: 'red_barn', name: 'Red Gambrel Barn', tier: 4, size: 188, height: 145, extrudeType: 'barn', points: 95000, hunger: 85.0, coins: 0, spriteKey: 'red_barn', color: '#b91c1c', accentColor: '#f8fafc', pinata: { spawnId: 'dairy_cow', count: 2, altSpawnId: 'woolly_sheep', altCount: 2, coinBurst: 15 } },
    ],
  },
  {
    tier: 5,
    name: 'Suburbs & Road Traffic',
    badge: '🚗',
    minPlayerSize: 400,
    items: [
      { id: 'family_sedan', name: 'Family Sedan', tier: 5, size: 196, height: 0, points: 135000, hunger: 75.0, coins: 0, spriteKey: 'family_sedan', color: '#3b82f6', accentColor: '#93c5fd', isVehicle: true },
      { id: 'police_cruiser', name: 'Police Cruiser', tier: 5, size: 215, height: 0, points: 185000, hunger: 80.0, coins: 0, spriteKey: 'police_cruiser', color: '#1e293b', accentColor: '#38bdf8', isVehicle: true },
      { id: 'park_oak', name: 'Park Oak Tree', tier: 5, size: 242, height: 0, points: 245000, hunger: 75.0, coins: 0, spriteKey: 'park_oak', color: '#16a34a', accentColor: '#854d0e' },
      { id: 'school_bus', name: 'Yellow School Bus', tier: 5, size: 268, height: 0, points: 340000, hunger: 90.0, coins: 0, spriteKey: 'school_bus', color: '#facc15', accentColor: '#1e293b', isVehicle: true },
      { id: 'suburban_house', name: 'Suburban House', tier: 5, size: 310, height: 190, extrudeType: 'house', points: 540000, hunger: 95.0, coins: 0, spriteKey: 'suburban_house', color: '#f8fafc', accentColor: '#ea580c', pinata: { spawnId: 'family_sedan', count: 1, altSpawnId: 'farm_dog', altCount: 2, coinBurst: 12 } },
      { id: 'water_tower', name: 'Water Tower', tier: 5, size: 355, height: 290, extrudeType: 'watertower', points: 790000, hunger: 100.0, coins: 0, spriteKey: 'water_tower', color: '#38bdf8', accentColor: '#0284c7' },
      { id: 'grocery_mart', name: 'Mega Grocery Mart', tier: 5, size: 395, height: 210, extrudeType: 'mart', points: 1180000, hunger: 100.0, coins: 0, spriteKey: 'grocery_mart', color: '#10b981', accentColor: '#f97316', pinata: { spawnId: 'family_sedan', count: 2, altSpawnId: 'prize_pumpkin', altCount: 3, coinBurst: 18 } },
    ],
  },
  {
    tier: 6,
    name: 'Metropolis & Mega Structures',
    badge: '🏙️',
    minPlayerSize: 840,
    items: [
      { id: 'semi_truck', name: 'Highway Semi-Truck', tier: 6, size: 420, height: 0, points: 1680000, hunger: 100.0, coins: 0, spriteKey: 'semi_truck', color: '#ea580c', accentColor: '#f8fafc', isVehicle: true },
      { id: 'office_tower', name: 'Glass Office Tower', tier: 6, size: 520, height: 480, extrudeType: 'office', points: 3250000, hunger: 100.0, coins: 0, spriteKey: 'office_tower', color: '#38bdf8', accentColor: '#bae6fd' },
      { id: 'sports_stadium', name: 'Sports Stadium', tier: 6, size: 640, height: 260, extrudeType: 'stadium', points: 5900000, hunger: 100.0, coins: 0, spriteKey: 'sports_stadium', color: '#94a3b8', accentColor: '#22c55e' },
      { id: 'mega_skyscraper', name: 'Mega Skyscraper', tier: 6, size: 740, height: 760, extrudeType: 'skyscraper', points: 9600000, hunger: 100.0, coins: 0, spriteKey: 'mega_skyscraper', color: '#6366f1', accentColor: '#fde047' },
      { id: 'cruise_liner', name: 'Ocean Cruise Liner', tier: 6, size: 830, height: 320, extrudeType: 'ship', points: 14200000, hunger: 100.0, coins: 0, spriteKey: 'cruise_liner', color: '#f8fafc', accentColor: '#ef4444' },
    ],
  },
  {
    tier: 7,
    name: 'Cosmic & Planetary Wonders',
    badge: '🌌',
    minPlayerSize: 1550,
    items: [
      { id: 'alpine_mountain', name: 'Alpine Mountain Peak', tier: 7, size: 880, height: 780, extrudeType: 'mountain', points: 22500000, hunger: 100.0, coins: 0, spriteKey: 'alpine_mountain', color: '#64748b', accentColor: '#f8fafc' },
      { id: 'active_volcano', name: 'Active Volcano', tier: 7, size: 1120, height: 920, extrudeType: 'volcano', points: 46000000, hunger: 100.0, coins: 40, spriteKey: 'active_volcano', color: '#451a03', accentColor: '#f97316', pinata: { spawnId: 'golden_egg', count: 3, coinBurst: 30 } },
      { id: 'rocket_pad', name: 'Orbital Rocket Pad', tier: 7, size: 1380, height: 1150, extrudeType: 'rocket', points: 86000000, hunger: 100.0, coins: 60, spriteKey: 'rocket_pad', color: '#f8fafc', accentColor: '#ef4444' },
      { id: 'orbital_satellite', name: 'Orbital Satellite', tier: 7, size: 1620, height: 600, extrudeType: 'satellite', points: 145000000, hunger: 100.0, coins: 90, spriteKey: 'orbital_satellite', color: '#facc15', accentColor: '#38bdf8', isGolden: true, pinata: { spawnId: 'golden_egg', count: 2, coinBurst: 45 } },
      { id: 'the_moon', name: 'The Moon', tier: 7, size: 2050, height: 1200, extrudeType: 'moon', points: 320000000, hunger: 100.0, coins: 250, spriteKey: 'the_moon', color: '#e2e8f0', accentColor: '#94a3b8', isVictoryTarget: true },
    ],
  },
];

export const ALL_ITEMS = ITEM_TIERS.flatMap((t) => t.items);
export const ITEM_BY_ID = Object.fromEntries(ALL_ITEMS.map((item) => [item.id, item]));

export function clamp(v, min, max) {
  return v < min ? min : v > max ? max : v;
}

export function lerp(a, b, t) {
  return a + (b - a) * t;
}

/**
 * Returns organic boundary radius for a biome at polar angle (radians).
 */
export function getBiomeBoundaryRadius(biome, angle) {
  const w1 = Math.sin(angle * biome.noiseFreq + biome.seed) * biome.noiseAmp;
  const w2 = Math.cos(angle * (biome.noiseFreq - 2) - biome.seed * 1.7) * (biome.noiseAmp * 0.45);
  return biome.maxR + w1 + w2;
}

/**
 * Resolves current biome from world (x, y) coordinates.
 */
export function getBiomeAt(x, y) {
  const dx = x - GAME_CONFIG.WORLD_CENTER;
  const dy = y - GAME_CONFIG.WORLD_CENTER;
  const dist = Math.hypot(dx, dy);
  const angle = Math.atan2(dy, dx);

  for (let i = 0; i < BIOMES.length - 1; i++) {
    const b = BIOMES[i];
    if (dist <= getBiomeBoundaryRadius(b, angle)) {
      return b;
    }
  }
  return BIOMES[BIOMES.length - 1];
}

/**
 * Returns player's current item tier (1..7) based on player size.
 */
export function getPlayerTier(playerSize) {
  for (let i = ITEM_TIERS.length - 1; i >= 0; i--) {
    if (playerSize >= ITEM_TIERS[i].minPlayerSize) {
      return ITEM_TIERS[i].tier;
    }
  }
  return 1;
}

/**
 * Mass-ratio growth delta guaranteeing ~20-28 optimal items per doubling across all 7 tiers.
 */
export function computeGrowth(playerSize, itemSize, growthMult = 1.0) {
  const r = Math.max(0.01, itemSize / Math.max(1, playerSize));
  const scaled = clamp(Math.pow(r, 1.65), 0.0025, 1.35);
  return playerSize * 0.056 * scaled * growthMult;
}

/**
 * Forgiving hunger replenishment curve — full value for relevant prey, gentle floor for small snacks.
 */
export function computeHungerRestore(playerSize, item) {
  const baseHunger = item.hunger || 5;
  const ratio = (item.size || 10) / Math.max(1, playerSize);
  if (ratio >= 0.32) {
    return baseHunger;
  }
  const t = clamp(ratio / 0.32, 0, 1);
  const mult = 0.12 + 0.88 * Math.pow(t, 1.15);
  return Math.max(0.8, baseHunger * mult);
}

/**
 * Computes player real-world height in meters via log-linear interpolation.
 */
export function getHeightMeters(playerSize) {
  const stops = SIZE_TO_METERS_STOPS;
  if (playerSize <= stops[0][0]) {
    return stops[0][1] * (playerSize / stops[0][0]);
  }
  for (let i = 0; i < stops.length - 1; i++) {
    const [s0, m0] = stops[i];
    const [s1, m1] = stops[i + 1];
    if (playerSize <= s1) {
      const t = (playerSize - s0) / (s1 - s0);
      return Math.exp(lerp(Math.log(m0), Math.log(m1), t));
    }
  }
  const [sLast, mLast] = stops[stops.length - 1];
  return mLast * (playerSize / sLast);
}

export function formatHeight(meters) {
  if (meters < 1) {
    return `${Math.max(1, Math.round(meters * 100))} cm`;
  }
  if (meters < 100) {
    return `${meters.toFixed(1)} m`;
  }
  if (meters < 1000) {
    return `${Math.round(meters)} m`;
  }
  const km = meters / 1000;
  if (km < 100) {
    return `${km.toFixed(1)} km`;
  }
  return `${Math.round(km).toLocaleString()} km`;
}

/**
 * Synchronized level curve driven directly by player physical scale (1 -> 1,000,000).
 */
export function calculateLevelData(playerSize) {
  const stops = SIZE_TO_LEVEL_STOPS;
  let rawLevel = 1;

  if (playerSize >= stops[stops.length - 1][0]) {
    rawLevel = GAME_CONFIG.MAX_LEVEL;
  } else {
    for (let i = 0; i < stops.length - 1; i++) {
      const [s0, l0] = stops[i];
      const [s1, l1] = stops[i + 1];
      if (playerSize <= s1) {
        const t = clamp((playerSize - s0) / (s1 - s0), 0, 1);
        rawLevel = Math.floor(lerp(l0, l1, Math.pow(t, 1.15)));
        break;
      }
    }
  }

  rawLevel = clamp(rawLevel, 1, GAME_CONFIG.MAX_LEVEL);

  let currentMilestone = LEVEL_MILESTONES[0];
  let nextMilestone = LEVEL_MILESTONES[1];
  for (let i = 0; i < LEVEL_MILESTONES.length; i++) {
    if (rawLevel >= LEVEL_MILESTONES[i].level) {
      currentMilestone = LEVEL_MILESTONES[i];
      nextMilestone = LEVEL_MILESTONES[i + 1] || LEVEL_MILESTONES[i];
    } else {
      break;
    }
  }

  let progress = 1;
  if (nextMilestone.level > currentMilestone.level) {
    progress = clamp(
      (rawLevel - currentMilestone.level) / (nextMilestone.level - currentMilestone.level),
      0,
      1
    );
  }

  return {
    level: rawLevel,
    progress,
    currentTierTitle: currentMilestone.title,
    badge: currentMilestone.badge,
    nextMilestoneLevel: nextMilestone.level,
    formattedLevel: formatNumber(rawLevel),
  };
}

export function formatNumber(num) {
  if (num >= 1000000) {
    return (num / 1000000).toFixed(num % 1000000 === 0 ? 0 : 2) + 'M';
  }
  if (num >= 10000) {
    return (num / 1000).toFixed(num % 1000 === 0 ? 0 : 1) + 'K';
  }
  return Math.round(num).toLocaleString();
}

export function formatTime(sec) {
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${m}:${s < 10 ? '0' : ''}${s}`;
}
