/**
 * Big Bad Chicken 2.5D - Main Game Engine & Loop Coordinator
 */

import {
  GAME_CONFIG,
  ITEM_BY_ID,
  LEVEL_MILESTONES,
  calculateLevelData,
  computeHungerRestore,
  formatNumber,
  formatTime,
  getPlayerTier,
} from '../config/constants.js';
import {
  FloatingText,
  GroundDecal,
  Particle,
  PlayerChicken,
} from '../world/entities.js';
import { WorldMap } from '../world/worldGen.js';
import { GameRenderer } from '../graphics/renderer.js';
import { InputController } from './input.js';
import { sound } from '../audio/soundEngine.js';
import { progression } from '../ui/progression.js';
import { UIManager } from '../ui/uiManager.js';

export class BigBadChickenGame {
  constructor() {
    this.state = 'MENU'; // 'MENU' | 'PLAYING' | 'PAUSED' | 'VICTORY' | 'ENDLESS' | 'GAMEOVER'

    this.canvas = document.getElementById('gameCanvas');
    this.minimapCanvas = document.getElementById('minimapCanvas');
    this.renderer = new GameRenderer(this.canvas, this.minimapCanvas);
    this.controls = new InputController();
    this.worldMap = new WorldMap();
    this.ui = new UIManager(this.renderer);

    this.player = null;
    this.particles = [];
    this.decals = [];
    this.floatingTexts = [];
    this._queryBuf = [];

    this.score = 0;
    this.currentLevel = 1;
    this.itemsEaten = 0;
    this.sessionCoins = 0;
    this.runTimer = 0;
    this.comboCount = 0;
    this.comboTimer = 0;
    this.comboMultiplier = 1.0;
    this.claimedMilestones = new Set();
    this.biggestItem = null;
    this.newDiscoveries = 0;
    this.victoryTriggered = false;
    this.hitstopTimer = 0;
    this.nearestPrey = null;
    this.compassRefreshTimer = 0;

    this.lastTime = performance.now();
    this.animationId = null;

    this._initBindings();
    this._exposeDebugHandle();
    this.ui.showMainMenu();
    this._checkDemoPreviewParams();
    this.loop(performance.now());
  }

  _checkDemoPreviewParams() {
    if (location.hostname !== '127.0.0.1' && location.hostname !== 'localhost') return;
    const params = new URLSearchParams(location.search);
    const tierParam = parseInt(params.get('demoTier'), 10);
    if (tierParam >= 1 && tierParam <= 7) {
      this.startGame();
      const sizeMap = { 1: 20, 2: 52, 3: 110, 4: 230, 5: 480, 6: 960, 7: 2150 };
      const sz = sizeMap[tierParam] || 20;
      this.player.size = sz;
      this.player.targetSize = sz;
      this.currentLevel = calculateLevelData(sz).level;
      const spot =
        tierParam === 7
          ? this.worldMap.hotspots[7].find((h) => h.isMoon) || this.worldMap.findNearestHotspot(this.player.x, this.player.y, 7)
          : this.worldMap.findNearestHotspot(this.player.x, this.player.y, tierParam);
      if (spot) {
        this.player.x = spot.x - sz * 2.1;
        this.player.y = spot.y;
      }
      if (params.get('frenzy') === '1') {
        this.player.startFrenzy();
        sound.setFrenzyMode(true);
      }
      this.renderer.snapCameraTo(this.player.x, this.player.y, sz);
      this.ui.showBiomeToast(this.worldMap.getBiome(this.player.x, this.player.y));
      this.ui.updateHUD(this.player, this);
    } else if (params.get('demoVictory') === '1') {
      this.startGame();
      this.player.size = 2250;
      this.player.targetSize = 2250;
      this.currentLevel = GAME_CONFIG.MAX_LEVEL;
      this.score = 450000000;
      this.sessionCoins = 1850;
      this.triggerCosmicVictory();
    }
  }

  _initBindings() {
    this.controls.bindUIElements(
      this.canvas,
      document.getElementById('joystickBase'),
      document.getElementById('joystickThumb'),
      document.getElementById('dashBtn')
    );

    this.ui.bindHandlers({
      onStart: () => this.startGame(),
      onTogglePause: () => this.togglePause(),
      onMenu: () => this.returnToMenu(),
      onContinueEndless: () => this.continueEndless(),
      onFinishVictory: () => this.endRun(true),
    });
  }

  _exposeDebugHandle() {
    window.__bbcDebug = {
      getState: () => ({
        state: this.state,
        size: this.player ? this.player.size : 0,
        level: this.currentLevel,
        hunger: this.player ? this.player.hunger : 0,
        stamina: this.player ? this.player.stamina : 0,
        frenzy: this.player ? this.player.isFrenzied : false,
        coins: progression.coins + this.sessionCoins,
        biome: this.player ? this.worldMap.getBiome(this.player.x, this.player.y).id : null,
      }),
      setPlayerSize: (size) => {
        if (!this.player) return;
        this.player.size = size;
        this.player.targetSize = size;
        this.currentLevel = calculateLevelData(size).level;
        this.renderer.snapCameraTo(this.player.x, this.player.y, size);
      },
      teleportTo: (x, y) => {
        if (!this.player) return;
        this.player.x = x;
        this.player.y = y;
        this.renderer.snapCameraTo(x, y, this.player.size);
      },
      teleportToZone: (tier) => {
        if (!this.player) return;
        const spot = this.worldMap.findNearestHotspot(this.player.x, this.player.y, tier);
        if (spot) {
          this.player.x = spot.x - this.player.size * 2.2;
          this.player.y = spot.y;
          this.renderer.snapCameraTo(this.player.x, this.player.y, this.player.size);
        }
      },
      triggerFrenzy: () => {
        if (!this.player) return;
        this.player.startFrenzy();
        sound.setFrenzyMode(true);
      },
    };
  }

  startGame() {
    sound.ensureContext();
    sound.stopHeartbeat();
    sound.setFrenzyMode(false);
    sound.setTempoMultiplier(1.0);
    sound.startMusic();
    sound.cluck(true);

    const equippedSkin = progression.getEquippedSkin();
    this.worldMap.populateInitialWorld();
    this.player = new PlayerChicken(this.worldMap.centerX, this.worldMap.centerY, equippedSkin);
    this.renderer.snapCameraTo(this.player.x, this.player.y, this.player.size);

    this.particles = [];
    this.decals = [];
    this.floatingTexts = [];
    this.score = 0;
    this.currentLevel = calculateLevelData(this.player.size).level;
    this.itemsEaten = 0;
    this.sessionCoins = 0;
    this.runTimer = 0;
    this.comboCount = 0;
    this.comboTimer = 0;
    this.comboMultiplier = 1.0;
    this.claimedMilestones = new Set();
    this.biggestItem = null;
    this.newDiscoveries = 0;
    this.victoryTriggered = false;
    this.hitstopTimer = 0;
    this.nearestPrey = null;

    this.ui.showHUD();
    this.ui.showBiomeToast(this.worldMap.getBiome(this.player.x, this.player.y));
    this.ui.updateHUD(this.player, this);
    this.state = 'PLAYING';
    this.lastTime = performance.now();
  }

  returnToMenu() {
    this.state = 'MENU';
    sound.stopMusic();
    sound.stopHeartbeat();
    sound.setFrenzyMode(false);
    this.ui.showMainMenu();
  }

  togglePause() {
    if (this.state === 'PLAYING' || this.state === 'ENDLESS') {
      this._prePauseState = this.state;
      this.state = 'PAUSED';
      sound.stopHeartbeat();
      document.getElementById('pauseModal').classList.add('active');
    } else if (this.state === 'PAUSED') {
      this.state = this._prePauseState || 'PLAYING';
      document.getElementById('pauseModal').classList.remove('active');
      this.lastTime = performance.now();
    }
  }

  triggerCosmicVictory() {
    if (this.victoryTriggered) return;
    this.victoryTriggered = true;
    this.state = 'VICTORY';
    sound.victory();
    sound.stopHeartbeat();
    this.controls.haptic(120);
    this._spawnCelebrationFireworks(60);
    this.ui.showVictoryModal({
      runTime: this.runTimer,
      score: this.score,
      sessionCoins: this.sessionCoins,
    });
  }

  continueEndless() {
    this.state = 'ENDLESS';
    this.player.hunger = GAME_CONFIG.MAX_HUNGER;
    this.lastTime = performance.now();
  }

  endRun(wonCosmic = false) {
    this.state = 'GAMEOVER';
    if (!wonCosmic) {
      sound.gameOver();
    }
    sound.stopHeartbeat();
    sound.setFrenzyMode(false);
    this.controls.haptic(90);

    const heightMeters = this.player ? this.player.getHeightMeters() : 0.15;
    progression.recordRunEnd({
      score: this.score,
      level: this.currentLevel,
      heightMeters,
      itemsEaten: this.itemsEaten,
      coinsEarned: this.sessionCoins,
      wonCosmic: wonCosmic || this.victoryTriggered,
      runTime: this.runTimer,
    });

    this.ui.showSummaryModal({
      wonCosmic: wonCosmic || this.victoryTriggered,
      level: this.currentLevel,
      heightMeters,
      biggestItemName: this.biggestItem ? this.biggestItem.name : 'Wheat Grain',
      score: this.score,
      itemsEaten: this.itemsEaten,
      runTime: this.runTimer,
      newDiscoveries: this.newDiscoveries,
      sessionCoins: this.sessionCoins,
    });
  }

  loop(now) {
    this.animationId = requestAnimationFrame((t) => this.loop(t));
    const dt = Math.min(0.06, Math.max(0.001, (now - this.lastTime) / 1000));
    this.lastTime = now;

    if (this.controls.consumeMuteToggle()) {
      sound.toggleSound();
      this.ui._syncAudioButtons();
    }

    if (this.controls.consumePause()) {
      if (this.state === 'PLAYING' || this.state === 'ENDLESS' || this.state === 'PAUSED') {
        this.togglePause();
      }
    }

    if (this.state === 'MENU') {
      this.renderer.updateAttractCamera(dt);
      this.renderer.render(this.worldMap, null, this.particles, this.decals, this.floatingTexts, dt, {
        isMenuAttract: true,
      });
      return;
    }

    if (this.state === 'PLAYING' || this.state === 'ENDLESS') {
      if (this.hitstopTimer > 0) {
        this.hitstopTimer = Math.max(0, this.hitstopTimer - dt);
      } else {
        this._updateGameplay(dt);
      }
    }

    if (this.player) {
      this.renderer.updateCamera(this.player, dt);
      this.renderer.render(this.worldMap, this.player, this.particles, this.decals, this.floatingTexts, dt, {
        nearestPrey: this.nearestPrey,
      });
    }
  }

  _updateGameplay(dt) {
    this.runTimer += dt;
    const player = this.player;

    // 1. Input & Dash-Lunge Impulse
    this.controls.update(this.renderer.width / 2, this.renderer.height / 2);
    if (this.controls.consumeLunge()) {
      if (player.triggerLunge()) {
        sound.dash();
        this._spawnDashBurst(player);
      }
    }

    // 2. Update Player
    const wasFrenzied = player.isFrenzied;
    player.update(dt, this.controls.moveVector, this.controls.isDashing);
    if (wasFrenzied && !player.isFrenzied) {
      sound.setFrenzyMode(false);
    }

    // Dash feather / theme trail particles
    if (player.isMoving && (player.isDashing || player.isFrenzied)) {
      player.trailAccum += dt;
      if (player.trailAccum >= 0.055) {
        player.trailAccum = 0;
        this._spawnTrailParticle(player);
      }
    }

    // 3. Hunger Game Over & Low Warning
    if (player.hunger <= 0 && this.state !== 'ENDLESS') {
      this.endRun(false);
      return;
    }

    if (!player.isFrenzied && player.hunger <= GAME_CONFIG.HUNGER_LOW_THRESHOLD && this.state !== 'ENDLESS') {
      sound.startHeartbeat();
    } else {
      sound.stopHeartbeat();
    }

    // 4. Biome Toast check
    const curBiome = this.worldMap.getBiome(player.x, player.y);
    this.ui.showBiomeToast(curBiome);

    // 5. Combo Decay
    if (this.comboCount > 0) {
      this.comboTimer -= dt;
      if (this.comboTimer <= 0) {
        this.comboCount = 0;
        this.comboMultiplier = 1.0;
        sound.setTempoMultiplier(1.0);
      }
    }

    // 6. Query nearby Static Props for Suction & Solid Bump/Rattle
    const suctionR = player.getSuctionRadius();
    const suctionSq = suctionR * suctionR;
    const queryPad = suctionR + player.size * 1.8;
    const candidates = this.worldMap.spatialHash.queryRect(
      player.x - queryPad,
      player.y - queryPad,
      player.x + queryPad,
      player.y + queryPad,
      0,
      this._queryBuf
    );

    for (let i = 0; i < candidates.length; i++) {
      const item = candidates[i];
      if (item.isEaten || item.isSucked) continue;
      if (item.rattleTimer > 0) item.rattleTimer = Math.max(0, item.rattleTimer - dt);
      if (item.popTimer > 0) item.updatePop(dt);

      const dx = player.x - item.x;
      const dy = player.y - item.y;
      const distSq = dx * dx + dy * dy;

      if (player.canEat(item.size)) {
        if (distSq <= suctionSq) {
          item.isSucked = true;
          this.worldMap.spatialHash.remove(item);
          this.worldMap.activeSuckedItems.push(item);
        }
      } else {
        // Solid Bump & Rattle against oversized objects!
        const minSep = player.size * 0.68 + item.size * 0.68;
        if (distSq < minSep * minSep && distSq > 0.0001) {
          const dist = Math.sqrt(distSq);
          const nx = dx / dist;
          const ny = dy / dist;
          const overlap = minSep - dist;
          player.x += nx * overlap;
          player.y += ny * overlap;

          if (player.bumpCooldown <= 0) {
            const canRattle = player.canRattle(item.size);
            player.triggerBump(nx, ny, canRattle ? 0.85 : 1.05);
            sound.bump(canRattle);
            this.renderer.addScreenShake(0.22);

            if (canRattle && item.shakeCount < GAME_CONFIG.MAX_RATTLE_SHAKES) {
              item.shakeCount += 1;
              item.rattle();
              this._shakeBonusSnack(item);
            }
          }
        }
      }
    }

    // 7. Update Active Sucked Props
    for (let i = this.worldMap.activeSuckedItems.length - 1; i >= 0; i--) {
      const item = this.worldMap.activeSuckedItems[i];
      if (item.isEaten) {
        this.worldMap.activeSuckedItems.splice(i, 1);
        continue;
      }
      if (item.updateSuction(dt, player)) {
        this.worldMap.activeSuckedItems.splice(i, 1);
        this._consumeItem(item, item.x, item.y);
      }
    }

    // 8. Update Living Critters (including Rival Chickens)
    for (let i = this.worldMap.critters.length - 1; i >= 0; i--) {
      const c = this.worldMap.critters[i];
      c.update(dt, player);
      if (c.isEaten) {
        this.worldMap.critters.splice(i, 1);
        continue;
      }
      if (!c.isSucked && player.canEat(c.size)) {
        const dx = player.x - c.x;
        const dy = player.y - c.y;
        if (dx * dx + dy * dy <= suctionSq) {
          c.isSucked = true;
        }
      }
      if (c.isSucked && c.updateSuction(dt, player)) {
        this.worldMap.critters.splice(i, 1);
        this._consumeItem(c, c.x, c.y);
      }
    }

    // 9. Update Moving Traffic Vehicles
    for (let i = this.worldMap.vehicles.length - 1; i >= 0; i--) {
      const v = this.worldMap.vehicles[i];
      v.update(dt, player);
      if (v.isEaten) {
        this.worldMap.vehicles.splice(i, 1);
        continue;
      }
      if (!v.isSucked && player.canEat(v.size)) {
        const dx = player.x - v.x;
        const dy = player.y - v.y;
        if (dx * dx + dy * dy <= suctionSq) {
          v.isSucked = true;
        }
      }
      if (v.isSucked && v.updateSuction(dt, player)) {
        this.worldMap.vehicles.splice(i, 1);
        this._consumeItem(v, v.x, v.y);
      }
    }

    // 10. Particles, Decals, Floating Texts
    for (let i = this.particles.length - 1; i >= 0; i--) {
      if (this.particles[i].update(dt)) this.particles.splice(i, 1);
    }
    for (let i = this.decals.length - 1; i >= 0; i--) {
      if (this.decals[i].update(dt)) this.decals.splice(i, 1);
    }
    for (let i = this.floatingTexts.length - 1; i >= 0; i--) {
      if (this.floatingTexts[i].update(dt)) this.floatingTexts.splice(i, 1);
    }

    // 11. Refresh Nearest Optimal Prey Hotspot for Radar & Compass
    this.compassRefreshTimer -= dt;
    if (this.compassRefreshTimer <= 0) {
      this.compassRefreshTimer = 0.45;
      const tier = getPlayerTier(player.size);
      this.nearestPrey = this.worldMap.findNearestHotspot(player.x, player.y, tier);
    }

    // 12. Update HUD
    this.ui.updateHUD(player, this);
  }

  _shakeBonusSnack(item) {
    const snackMap = {
      2: 'seed_corn',
      3: 'farm_egg',
      4: 'vine_tomato',
      5: 'fluffy_rabbit',
      6: 'family_sedan',
      7: 'golden_egg',
    };
    const spawnId = snackMap[item.tier] || 'golden_corn';
    const ang = Math.random() * Math.PI * 2;
    const speed = item.size * 3.2;
    this.worldMap.spawnDynamicItem(
      item.x + Math.cos(ang) * item.size * 0.7,
      item.y + Math.sin(ang) * item.size * 0.7,
      spawnId,
      Math.cos(ang) * speed,
      Math.sin(ang) * speed
    );
    this._spawnPopParticles(item.x, item.y, '#fef08a', 6, item.size * 0.14);
  }

  _spawnDashBurst(player) {
    const s = player.size;
    // Wind shockwave ring
    this.particles.push(
      new Particle(player.x, player.y, 0, 0, player.skin.colors.aura || '#ffffff', s * 0.8, 0.32, 'ring', {
        maxRadius: s * 2.4,
      })
    );
    // Skin dash shockwave (Lava fire or T-Rex seismic stomp!)
    if (player.skin.dashShockwave) {
      const shockR = s * 2.8;
      const near = this.worldMap.spatialHash.queryRadius(player.x, player.y, shockR, []);
      for (let i = 0; i < near.length; i++) {
        const it = near[i];
        if (!it.isEaten && !it.isSucked && Math.hypot(it.x - player.x, it.y - player.y) <= shockR) {
          it.rattle();
        }
      }
      this.renderer.addScreenShake(0.28);
    }
  }

  _spawnTrailParticle(player) {
    const s = player.size;
    const type = player.skin.trailType || 'feather';
    const colMap = {
      feather: ['#ffffff', '#fef08a'],
      lightning: ['#fde047', '#38bdf8'],
      shadow: ['#8b5cf6', '#312e81'],
      fire: ['#f97316', '#fde047'],
      disco: ['#ec4899', '#06b6d4', '#facc15'],
      cyber: ['#00f0ff', '#38bdf8'],
      gold: ['#fde047', '#f59e0b'],
      dino: ['#4ade80', '#16a34a'],
      cosmic: ['#818cf8', '#e879f9'],
    };
    const palette = colMap[type] || colMap.feather;
    const col = palette[Math.floor(Math.random() * palette.length)];
    const shape = type === 'feather' ? 'feather' : 'star';
    this.particles.push(
      new Particle(
        player.x - Math.cos(player.angle) * s * 0.7,
        player.y - Math.sin(player.angle) * s * 0.7,
        (Math.random() - 0.5) * s * 1.5,
        (Math.random() - 0.5) * s * 1.5,
        col,
        Math.max(3, s * 0.18),
        0.38,
        shape,
        { vz: s * 1.2, gravity: s * 4 }
      )
    );
  }

  _consumeItem(item, x, y) {
    const player = this.player;
    this.itemsEaten += 1;
    this.controls.haptic(item.tier >= 5 ? 45 : 18);

    // Track biggest item & Feastopedia discovery
    if (!this.biggestItem || item.size > this.biggestItem.size) {
      this.biggestItem = { id: item.id, name: item.name, size: item.size };
    }
    if (item.id && progression.recordDiscovery(item.id)) {
      this.newDiscoveries += 1;
      const scale = player.size / GAME_CONFIG.INITIAL_PLAYER_SIZE;
      this.floatingTexts.push(
        new FloatingText(x, y - player.size * 1.35, `✨ NEW: ${item.name}!`, '#38bdf8', 22, 1.35, scale)
      );
    }

    // Combo progression
    this.comboCount += 1;
    this.comboTimer = GAME_CONFIG.COMBO_TIMEOUT * (player.skin.comboWindowMult || 1.0);
    if (this.comboCount >= 25) this.comboMultiplier = 3.2;
    else if (this.comboCount >= 14) this.comboMultiplier = 2.4;
    else if (this.comboCount >= 7) this.comboMultiplier = 1.8;
    else if (this.comboCount >= 2) this.comboMultiplier = 1.3;
    else this.comboMultiplier = 1.0;

    sound.setTempoMultiplier(1.0 + Math.min(0.32, this.comboCount * 0.012));

    // Score & Coins
    const frenzyScoreMult = player.isFrenzied ? GAME_CONFIG.FRENZY_SCORE_MULT : 1.0;
    const gainedScore = Math.round(item.points * this.comboMultiplier * frenzyScoreMult);
    this.score += gainedScore;

    if (item.coins > 0) {
      const frenzyCoinMult = player.isFrenzied ? GAME_CONFIG.FRENZY_COIN_MULT : 1.0;
      const earned = Math.max(1, Math.round(item.coins * player.coinMult * frenzyCoinMult));
      this.sessionCoins += earned;
      sound.coin();
      this.ui.bumpCoins();
      this.floatingTexts.push(
        new FloatingText(x, y - player.size * 0.9, `+${earned} GOLD`, '#fde047', 24, 1.2, player.size / 20)
      );
    }

    // Forgiving Hunger & Mass-Ratio Growth + Feast Frenzy charge
    const hungerRestored = computeHungerRestore(player.size, item);
    const ratio = item.size / Math.max(1, player.size);
    const frenzyGain = ratio >= 0.55 ? 10 : ratio >= 0.28 ? 6 : 3;
    const triggeredFrenzy = player.feed(item.size, hungerRestored, frenzyGain);

    if (triggeredFrenzy) {
      sound.frenzyStart();
      sound.setFrenzyMode(true);
      this.renderer.addScreenShake(0.45);
      this.renderer.triggerZoomPunch(0.08);
      this.floatingTexts.push(
        new FloatingText(player.x, player.y - player.size * 1.5, '🔥 FEAST FRENZY! 2X!', '#fde047', 30, 1.5, player.size / 20)
      );
    }

    // Audio & Scale-Aware Tactile Impact (Hitstop + Decals + Shake)
    sound.eat(item.tier || 1, this.comboCount);
    if (item.tier >= 5 || item.extrudeType) {
      const trauma = Math.min(0.85, 0.22 + (item.tier || 1) * 0.09);
      this.renderer.addScreenShake(trauma);
      if (item.tier >= 5) {
        this.hitstopTimer = Math.min(0.042, 0.02 + (item.tier - 5) * 0.01);
        this.renderer.triggerZoomPunch(0.05);
      }
    }

    // Uproot crater or feather decal
    if (item.extrudeType || item.id === 'rival_chicken' || item.tier >= 4) {
      if (this.decals.length >= 220) this.decals.shift();
      this.decals.push(
        new GroundDecal(
          x,
          y,
          item.size * 0.72,
          item.id === 'rival_chicken' ? 'feathers' : 'crater',
          item.id === 'rival_chicken' ? 'rgba(255, 255, 255, 0.7)' : 'rgba(69, 43, 21, 0.36)',
          18
        )
      );
    }

    // Juicy burst particles
    this._spawnPopParticles(x, y, item.color || '#fef08a', 5 + (item.tier || 1) * 2, item.size * 0.24, item.extrudeType ? 'splinter' : 'crumb');

    // Piñata Chain Reaction Pop-Outs (Barns, Houses, Gold Piggies, Volcanoes, etc.)
    if (item.pinata) {
      this._triggerPinata(item, x, y);
    }

    // Synchronized Level & Milestone Checks
    const prevLevel = this.currentLevel;
    const levelData = calculateLevelData(player.targetSize);
    this.currentLevel = levelData.level;

    if (this.currentLevel > prevLevel) {
      const diff = this.currentLevel - prevLevel;
      if (diff >= 10 || this.currentLevel <= 10 || Math.random() < 0.35) {
        this.floatingTexts.push(
          new FloatingText(
            player.x,
            player.y - player.size * 1.15,
            `+${formatNumber(diff)} LVL!`,
            '#38bdf8',
            22,
            1.1,
            player.size / 20
          )
        );
      }
      sound.levelUp();
    }

    for (let i = 0; i < LEVEL_MILESTONES.length; i++) {
      const m = LEVEL_MILESTONES[i];
      if (m.baseCoins > 0 && this.currentLevel >= m.level && !this.claimedMilestones.has(m.level)) {
        this.claimedMilestones.add(m.level);
        const speedEarned = this.runTimer <= m.targetSeconds;
        const rawReward = m.baseCoins + (speedEarned ? m.speedBonusCoins : 0);
        const totalCoins = Math.max(1, Math.round(rawReward * player.coinMult));
        this.sessionCoins += totalCoins;
        player.milestoneGraceTimer = GAME_CONFIG.MILESTONE_HUNGER_GRACE;

        sound.milestone(speedEarned);
        this.ui.bumpCoins();
        this.ui.showMilestoneBanner(m, totalCoins, speedEarned);
        this._spawnCelebrationFireworks(35);
      }
    }

    // Check Cosmic Victory (eating The Moon or hitting Level 1,000,000!)
    if ((item.isVictoryTarget || this.currentLevel >= GAME_CONFIG.MAX_LEVEL) && !this.victoryTriggered) {
      this.triggerCosmicVictory();
    }
  }

  _triggerPinata(item, x, y) {
    sound.pinataPop();
    const p = item.pinata;
    const spawnBurst = (id, count) => {
      for (let i = 0; i < count; i++) {
        const a = (i / Math.max(1, count)) * Math.PI * 2 + Math.random() * 0.5;
        const speed = item.size * (2.6 + Math.random() * 1.5);
        this.worldMap.spawnDynamicItem(
          x + Math.cos(a) * item.size * 0.35,
          y + Math.sin(a) * item.size * 0.35,
          id,
          Math.cos(a) * speed,
          Math.sin(a) * speed
        );
      }
    };

    if (p.spawnId && p.count) spawnBurst(p.spawnId, p.count);
    if (p.altSpawnId && p.altCount) spawnBurst(p.altSpawnId, p.altCount);

    if (p.coinBurst > 0) {
      const frenzyMult = this.player.isFrenzied ? GAME_CONFIG.FRENZY_COIN_MULT : 1.0;
      const bonus = Math.max(1, Math.round(p.coinBurst * this.player.coinMult * frenzyMult));
      this.sessionCoins += bonus;
      this.ui.bumpCoins();
      this.floatingTexts.push(
        new FloatingText(x, y - item.size * 0.6, `PIÑATA! +${bonus} GOLD!`, '#fde047', 26, 1.3, this.player.size / 20)
      );
    }

    this.particles.push(
      new Particle(x, y, 0, 0, '#fde047', item.size * 0.4, 0.4, 'ring', { maxRadius: item.size * 2.2 })
    );
  }

  _spawnPopParticles(x, y, color, count, baseSize, shape = 'crumb') {
    const s = Math.max(3, baseSize);
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const spd = s * (3.5 + Math.random() * 5.5);
      this.particles.push(
        new Particle(x, y, Math.cos(a) * spd, Math.sin(a) * spd, color, s * (0.45 + Math.random() * 0.45), 0.48 + Math.random() * 0.28, shape, {
          vz: s * (4 + Math.random() * 5),
          gravity: s * 16,
        })
      );
    }
  }

  _spawnCelebrationFireworks(count = 40) {
    if (!this.player) return;
    const colors = ['#fde047', '#f97316', '#38bdf8', '#4ade80', '#ec4899'];
    const s = this.player.size;
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const spd = s * (4 + Math.random() * 7);
      this.particles.push(
        new Particle(
          this.player.x,
          this.player.y,
          Math.cos(a) * spd,
          Math.sin(a) * spd,
          colors[i % colors.length],
          Math.max(5, s * 0.22),
          0.95 + Math.random() * 0.4,
          'star',
          { vz: s * 6, gravity: s * 12 }
        )
      );
    }
  }
}
