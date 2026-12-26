/**
 * Big Bad Chicken 2.5D - Meta-Progression, Chicken Coop Store & Feastopedia Save State
 */

import { CHICKEN_SKINS } from '../config/skins.js';
import { sound } from '../audio/soundEngine.js';

const STORAGE_PREFIX = 'bbc2_';

export class ProgressionManager {
  constructor() {
    this.coins = 0;
    this.unlockedSkins = new Set(['classic']);
    this.equippedSkinId = 'classic';
    this.discoveredItems = {};
    this.stats = {
      highScore: 0,
      highestLevel: 1,
      maxHeightMeters: 0.15,
      totalEaten: 0,
      gamesPlayed: 0,
      moonsEaten: 0,
      bestVictoryTime: null,
    };

    this.load();
  }

  load() {
    try {
      const savedCoins = localStorage.getItem(`${STORAGE_PREFIX}coins`);
      if (savedCoins !== null) this.coins = Math.max(0, parseInt(savedCoins, 10) || 0);

      const savedSkins = localStorage.getItem(`${STORAGE_PREFIX}skins`);
      if (savedSkins) {
        this.unlockedSkins = new Set(JSON.parse(savedSkins));
      }
      this.unlockedSkins.add('classic');

      const savedEquipped = localStorage.getItem(`${STORAGE_PREFIX}equipped`);
      if (savedEquipped && this.unlockedSkins.has(savedEquipped)) {
        this.equippedSkinId = savedEquipped;
      }

      const savedDisc = localStorage.getItem(`${STORAGE_PREFIX}feastopedia`);
      if (savedDisc) {
        this.discoveredItems = JSON.parse(savedDisc) || {};
      }

      const savedStats = localStorage.getItem(`${STORAGE_PREFIX}stats`);
      if (savedStats) {
        this.stats = { ...this.stats, ...JSON.parse(savedStats) };
      }
    } catch (e) {
      console.warn('Error loading progression:', e);
    }
  }

  save() {
    try {
      localStorage.setItem(`${STORAGE_PREFIX}coins`, String(this.coins));
      localStorage.setItem(`${STORAGE_PREFIX}skins`, JSON.stringify([...this.unlockedSkins]));
      localStorage.setItem(`${STORAGE_PREFIX}equipped`, this.equippedSkinId);
      localStorage.setItem(`${STORAGE_PREFIX}feastopedia`, JSON.stringify(this.discoveredItems));
      localStorage.setItem(`${STORAGE_PREFIX}stats`, JSON.stringify(this.stats));
    } catch (e) {
      console.warn('Error saving progression:', e);
    }
  }

  getEquippedSkin() {
    return CHICKEN_SKINS.find((s) => s.id === this.equippedSkinId) || CHICKEN_SKINS[0];
  }

  isUnlocked(skinId) {
    return this.unlockedSkins.has(skinId);
  }

  isEquipped(skinId) {
    return this.equippedSkinId === skinId;
  }

  canAfford(skinId) {
    const skin = CHICKEN_SKINS.find((s) => s.id === skinId);
    return !!skin && this.coins >= skin.cost;
  }

  buySkin(skinId) {
    const skin = CHICKEN_SKINS.find((s) => s.id === skinId);
    if (!skin || this.isUnlocked(skinId) || this.coins < skin.cost) return false;
    this.coins -= skin.cost;
    this.unlockedSkins.add(skinId);
    this.equippedSkinId = skinId;
    this.save();
    sound.purchase();
    return true;
  }

  equipSkin(skinId) {
    if (!this.isUnlocked(skinId)) return false;
    this.equippedSkinId = skinId;
    this.save();
    sound.uiClick();
    return true;
  }

  recordDiscovery(itemId) {
    const isNew = !this.discoveredItems[itemId];
    this.discoveredItems[itemId] = (this.discoveredItems[itemId] || 0) + 1;
    return isNew;
  }

  getDiscoveryCount() {
    return Object.keys(this.discoveredItems).length;
  }

  getItemCount(itemId) {
    return this.discoveredItems[itemId] || 0;
  }

  recordRunEnd({ score, level, heightMeters, itemsEaten, coinsEarned, wonCosmic, runTime }) {
    this.stats.gamesPlayed += 1;
    this.stats.totalEaten += itemsEaten;
    if (score > this.stats.highScore) this.stats.highScore = score;
    if (level > this.stats.highestLevel) this.stats.highestLevel = level;
    if (heightMeters > this.stats.maxHeightMeters) this.stats.maxHeightMeters = heightMeters;
    if (coinsEarned > 0) this.coins += Math.round(coinsEarned);
    if (wonCosmic) {
      this.stats.moonsEaten += 1;
      if (this.stats.bestVictoryTime === null || runTime < this.stats.bestVictoryTime) {
        this.stats.bestVictoryTime = runTime;
      }
    }
    this.save();
  }
}

export const progression = new ProgressionManager();
