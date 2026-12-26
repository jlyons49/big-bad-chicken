/**
 * Big Bad Chicken 2.5D - UI Manager (Menu, Live Portraits, Chicken Coop, Feastopedia, HUD & Modals)
 */

import {
  ALL_ITEMS,
  GAME_CONFIG,
  ITEM_TIERS,
  LEVEL_MILESTONES,
  calculateLevelData,
  formatHeight,
  formatNumber,
  formatTime,
} from '../config/constants.js';
import { CHICKEN_SKINS } from '../config/skins.js';
import { drawChicken, drawChickenPortrait } from '../graphics/chickenRenderer.js';
import { drawExtrudedStructure } from '../graphics/extrusion.js';
import { progression } from './progression.js';
import { sound } from '../audio/soundEngine.js';

export class UIManager {
  constructor(renderer) {
    this.renderer = renderer;
    this.portraitAnimId = null;
    this.portraitTime = 0;
    this.shopCanvases = [];
    this.bannerTimeout = null;
    this.biomeTimeout = null;
    this.lastBiomeId = null;

    this._bindElements();
    this._syncAudioButtons();
  }

  _bindElements() {
    this.els = {
      mainMenu: document.getElementById('mainMenu'),
      shopModal: document.getElementById('shopModal'),
      feastModal: document.getElementById('feastModal'),
      pauseModal: document.getElementById('pauseModal'),
      victoryModal: document.getElementById('victoryModal'),
      gameOverModal: document.getElementById('gameOverModal'),
      gameHUD: document.getElementById('gameHUD'),
      dashBtn: document.getElementById('dashBtn'),
      minimapWrap: document.getElementById('minimapWrap'),

      // Audio buttons
      soundBtns: [document.getElementById('soundToggleBtn'), document.getElementById('hudSoundBtn')],
      musicBtns: [document.getElementById('musicToggleBtn'), document.getElementById('hudMusicBtn')],

      // Menu
      equippedPreviewCanvas: document.getElementById('equippedPreviewCanvas'),
      equippedSkinName: document.getElementById('equippedSkinName'),
      equippedSkinPerk: document.getElementById('equippedSkinPerk'),
      menuCoins: document.getElementById('menuCoins'),
      menuHighScore: document.getElementById('menuHighScore'),
      menuMaxLevel: document.getElementById('menuMaxLevel'),
      menuMaxHeight: document.getElementById('menuMaxHeight'),
      menuFeastCount: document.getElementById('menuFeastCount'),

      // Shop & Feastopedia
      shopCoins: document.getElementById('shopCoins'),
      shopItemsContainer: document.getElementById('shopItemsContainer'),
      feastProgressText: document.getElementById('feastProgressText'),
      feastContainer: document.getElementById('feastContainer'),

      // HUD
      hungerContainer: document.getElementById('hungerContainer'),
      hungerFill: document.getElementById('hungerFill'),
      hungerText: document.getElementById('hungerText'),
      staminaFill: document.getElementById('staminaFill'),
      biomePill: document.getElementById('biomePill'),
      biomeToast: document.getElementById('biomeToast'),
      levelBadge: document.getElementById('levelBadge'),
      levelTitle: document.getElementById('levelTitle'),
      levelNumber: document.getElementById('levelNumber'),
      levelHeight: document.getElementById('levelHeight'),
      levelFill: document.getElementById('levelFill'),
      hudRunTimer: document.getElementById('hudRunTimer'),
      hudNextThreshold: document.getElementById('hudNextThreshold'),
      hudTimerCard: document.getElementById('hudTimerCard'),
      hudCoinCard: document.getElementById('hudCoinCard'),
      hudCoins: document.getElementById('hudCoins'),
      comboBadge: document.getElementById('comboBadge'),
      comboText: document.getElementById('comboText'),
      frenzyBarWrap: document.getElementById('frenzyBarWrap'),
      frenzyFill: document.getElementById('frenzyFill'),
      frenzyLabel: document.getElementById('frenzyLabel'),
      milestoneBanner: document.getElementById('milestoneBanner'),
      controlHint: document.getElementById('controlHint'),

      // Victory
      victoryTime: document.getElementById('victoryTime'),
      victoryScore: document.getElementById('victoryScore'),
      victoryCoins: document.getElementById('victoryCoins'),

      // Summary / GameOver
      summaryHeaderTitle: document.getElementById('summaryHeaderTitle'),
      summaryHeaderSub: document.getElementById('summaryHeaderSub'),
      gameOverLevel: document.getElementById('gameOverLevel'),
      gameOverHeight: document.getElementById('gameOverHeight'),
      gameOverBiggest: document.getElementById('gameOverBiggest'),
      gameOverScore: document.getElementById('gameOverScore'),
      gameOverEaten: document.getElementById('gameOverEaten'),
      gameOverTime: document.getElementById('gameOverTime'),
      gameOverDiscoveries: document.getElementById('gameOverDiscoveries'),
      gameOverCoins: document.getElementById('gameOverCoins'),
    };
  }

  bindHandlers(callbacks) {
    document.getElementById('playBtn').onclick = () => {
      sound.uiClick();
      callbacks.onStart();
    };
    document.getElementById('shopBtn').onclick = () => {
      sound.uiClick();
      this.openShop();
    };
    document.getElementById('closeShopBtn').onclick = () => {
      sound.uiClick();
      this.closeShop();
    };
    document.getElementById('feastBtn').onclick = () => {
      sound.uiClick();
      this.openFeastopedia();
    };
    document.getElementById('closeFeastBtn').onclick = () => {
      sound.uiClick();
      this.closeFeastopedia();
    };
    document.getElementById('pauseBtn').onclick = () => {
      sound.uiClick();
      callbacks.onTogglePause();
    };
    document.getElementById('resumeBtn').onclick = () => {
      sound.uiClick();
      callbacks.onTogglePause();
    };
    document.getElementById('restartBtn').onclick = () => {
      sound.uiClick();
      this.els.pauseModal.classList.remove('active');
      callbacks.onStart();
    };
    document.getElementById('quitBtn').onclick = () => {
      sound.uiClick();
      this.els.pauseModal.classList.remove('active');
      callbacks.onMenu();
    };
    document.getElementById('playAgainBtn').onclick = () => {
      sound.uiClick();
      this.els.gameOverModal.classList.remove('active');
      callbacks.onStart();
    };
    document.getElementById('gameOverMenuBtn').onclick = () => {
      sound.uiClick();
      this.els.gameOverModal.classList.remove('active');
      callbacks.onMenu();
    };
    document.getElementById('endlessBtn').onclick = () => {
      sound.uiClick();
      this.els.victoryModal.classList.remove('active');
      callbacks.onContinueEndless();
    };
    document.getElementById('victoryFinishBtn').onclick = () => {
      sound.uiClick();
      this.els.victoryModal.classList.remove('active');
      callbacks.onFinishVictory();
    };

    for (const btn of this.els.soundBtns) {
      if (!btn) continue;
      btn.onclick = () => {
        sound.toggleSound();
        this._syncAudioButtons();
      };
    }
    for (const btn of this.els.musicBtns) {
      if (!btn) continue;
      btn.onclick = () => {
        sound.toggleMusic();
        this._syncAudioButtons();
      };
    }
  }

  _syncAudioButtons() {
    for (const btn of this.els.soundBtns) {
      if (!btn) continue;
      btn.classList.toggle('muted', sound.soundMuted);
      btn.textContent = sound.soundMuted ? '🔇' : '🔊';
    }
    for (const btn of this.els.musicBtns) {
      if (!btn) continue;
      btn.classList.toggle('muted', sound.musicMuted);
      btn.textContent = sound.musicMuted ? '🔇' : '🎵';
    }
  }

  startPortraitAnimation() {
    if (this.portraitAnimId) return;
    const tick = () => {
      this.portraitTime += 0.016;
      if (this.els.mainMenu.classList.contains('active') && this.els.equippedPreviewCanvas) {
        drawChickenPortrait(this.els.equippedPreviewCanvas, progression.getEquippedSkin(), this.portraitTime);
      }
      if (this.els.shopModal.classList.contains('active')) {
        for (const entry of this.shopCanvases) {
          drawChickenPortrait(entry.canvas, entry.skin, this.portraitTime);
        }
      }
      this.portraitAnimId = requestAnimationFrame(tick);
    };
    this.portraitAnimId = requestAnimationFrame(tick);
  }

  stopPortraitAnimation() {
    if (this.portraitAnimId) {
      cancelAnimationFrame(this.portraitAnimId);
      this.portraitAnimId = null;
    }
  }

  updateMenu() {
    const skin = progression.getEquippedSkin();
    if (this.els.menuCoins) this.els.menuCoins.textContent = progression.coins.toLocaleString();
    if (this.els.menuHighScore) this.els.menuHighScore.textContent = progression.stats.highScore.toLocaleString();
    if (this.els.menuMaxLevel) this.els.menuMaxLevel.textContent = formatNumber(progression.stats.highestLevel);
    if (this.els.menuMaxHeight) this.els.menuMaxHeight.textContent = formatHeight(progression.stats.maxHeightMeters);
    if (this.els.menuFeastCount) {
      this.els.menuFeastCount.textContent = `${progression.getDiscoveryCount()}/${ALL_ITEMS.length}`;
    }
    if (this.els.equippedSkinName) this.els.equippedSkinName.textContent = skin.name;
    if (this.els.equippedSkinPerk) this.els.equippedSkinPerk.textContent = skin.perk;
    if (this.els.equippedPreviewCanvas) {
      drawChickenPortrait(this.els.equippedPreviewCanvas, skin, this.portraitTime);
    }
  }

  showMainMenu() {
    this.els.gameHUD.classList.remove('active');
    this.els.dashBtn.classList.add('hidden');
    if (this.els.minimapWrap) this.els.minimapWrap.classList.add('hidden');
    this.els.pauseModal.classList.remove('active');
    this.els.victoryModal.classList.remove('active');
    this.els.gameOverModal.classList.remove('active');
    this.els.mainMenu.classList.add('active');
    this.lastBiomeId = null;
    this.updateMenu();
    this.startPortraitAnimation();
  }

  showHUD() {
    this.stopPortraitAnimation();
    this.els.mainMenu.classList.remove('active');
    this.els.shopModal.classList.remove('active');
    this.els.feastModal.classList.remove('active');
    this.els.gameHUD.classList.add('active');
    this.els.dashBtn.classList.remove('hidden');
    if (this.els.minimapWrap) this.els.minimapWrap.classList.remove('hidden');
    if (this.els.controlHint) {
      this.els.controlHint.classList.remove('fade-out');
      setTimeout(() => {
        if (this.els.controlHint) this.els.controlHint.classList.add('fade-out');
      }, 6500);
    }
  }

  openShop() {
    this._renderShop();
    this.els.shopModal.classList.add('active');
    this.startPortraitAnimation();
  }

  closeShop() {
    this.els.shopModal.classList.remove('active');
    this.updateMenu();
  }

  _renderShop() {
    if (this.els.shopCoins) this.els.shopCoins.textContent = progression.coins.toLocaleString();
    const container = this.els.shopItemsContainer;
    if (!container) return;
    container.innerHTML = '';
    this.shopCanvases = [];

    CHICKEN_SKINS.forEach((skin) => {
      const unlocked = progression.isUnlocked(skin.id);
      const equipped = progression.isEquipped(skin.id);
      const affordable = progression.canAfford(skin.id);

      const card = document.createElement('div');
      card.className = `shop-card rarity-${skin.rarity.toLowerCase()} ${equipped ? 'equipped' : ''}`;
      card.innerHTML = `
        <div class="shop-card-badge">${skin.rarity}</div>
        <div class="skin-preview-wrap">
          <canvas class="skin-canvas" width="96" height="96"></canvas>
        </div>
        <div class="shop-card-info">
          <h3 class="skin-title">${skin.name}</h3>
          <p class="skin-subtitle">${skin.subtitle}</p>
          <div class="skin-perk">✨ ${skin.perk}</div>
        </div>
        <div class="shop-card-action">
          ${
            equipped
              ? `<button class="btn btn-equipped" disabled>EQUIPPED</button>`
              : unlocked
              ? `<button class="btn btn-equip" data-action="equip" data-id="${skin.id}">EQUIP</button>`
              : `<button class="btn btn-buy ${affordable ? '' : 'disabled'}" data-action="buy" data-id="${skin.id}"><span class="coin-chip"></span> ${skin.cost.toLocaleString()}</button>`
          }
        </div>
      `;
      container.appendChild(card);

      const cvs = card.querySelector('.skin-canvas');
      drawChickenPortrait(cvs, skin, this.portraitTime);
      this.shopCanvases.push({ canvas: cvs, skin });
    });

    container.onclick = (e) => {
      const btn = e.target.closest('button[data-action]');
      if (!btn) return;
      const action = btn.dataset.action;
      const id = btn.dataset.id;
      if (action === 'buy' && progression.buySkin(id)) {
        this._renderShop();
        this.updateMenu();
      } else if (action === 'equip' && progression.equipSkin(id)) {
        this._renderShop();
        this.updateMenu();
      }
    };
  }

  openFeastopedia() {
    this._renderFeastopedia();
    this.els.feastModal.classList.add('active');
  }

  closeFeastopedia() {
    this.els.feastModal.classList.remove('active');
  }

  _renderFeastopedia() {
    const count = progression.getDiscoveryCount();
    if (this.els.feastProgressText) {
      this.els.feastProgressText.textContent = `${count} / ${ALL_ITEMS.length} Discovered`;
    }
    const container = this.els.feastContainer;
    if (!container) return;
    container.innerHTML = '';

    ITEM_TIERS.forEach((tierObj) => {
      const section = document.createElement('div');
      section.className = 'feast-tier-section';
      const tierDiscovered = tierObj.items.filter((i) => progression.getItemCount(i.id) > 0).length;

      section.innerHTML = `
        <div class="feast-tier-header">
          <span>${tierObj.badge} Tier ${tierObj.tier}: ${tierObj.name}</span>
          <span class="feast-tier-count">${tierDiscovered}/${tierObj.items.length}</span>
        </div>
        <div class="feast-grid"></div>
      `;

      const grid = section.querySelector('.feast-grid');
      tierObj.items.forEach((item) => {
        const eatenCount = progression.getItemCount(item.id);
        const found = eatenCount > 0;
        const card = document.createElement('div');
        card.className = `feast-card ${found ? 'discovered' : 'locked'}`;
        card.innerHTML = `
          <canvas class="feast-icon" width="64" height="64"></canvas>
          <div class="feast-name">${found ? item.name : '???'}</div>
          <div class="feast-meta">${found ? `Eaten: ${eatenCount}` : `Tier ${item.tier} Target`}</div>
        `;
        grid.appendChild(card);

        const cvs = card.querySelector('.feast-icon');
        this._drawItemThumbnail(cvs, item, found);
      });

      container.appendChild(section);
    });
  }

  _drawItemThumbnail(canvas, item, found) {
    const ctx = canvas.getContext('2d');
    const w = canvas.width;
    const h = canvas.height;
    ctx.clearRect(0, 0, w, h);

    if (!this._thumbScratch) {
      this._thumbScratch = document.createElement('canvas');
      this._thumbScratch.width = 64;
      this._thumbScratch.height = 64;
    }
    const sCtx = this._thumbScratch.getContext('2d');
    sCtx.clearRect(0, 0, 64, 64);
    sCtx.save();

    if (item.extrudeType) {
      sCtx.translate(32, 37);
      const fakeScale = 18 / Math.max(18, item.size);
      const mockItem = {
        x: 0,
        y: 0,
        size: item.size,
        height: item.height || item.size,
        scale: fakeScale,
        extrudeType: item.extrudeType,
        color: item.color,
        accentColor: item.accentColor,
        suctionHeight: 0,
        rattleTimer: 0,
        wobblePhase: 0,
        isSucked: false,
        rotation: 0,
      };
      drawExtrudedStructure(sCtx, mockItem, 0, 120, 1.0, 0);
    } else if (item.id === 'rival_chicken') {
      sCtx.translate(32, 36);
      drawChicken(
        sCtx,
        {
          x: 0,
          y: 0,
          size: 20,
          facing: 1,
          bodyColor: '#ffffff',
          walkCycle: 0,
          wingFlap: 0.15,
          beakOpen: 0.2,
          isMoving: false,
        },
        0,
        false
      );
    } else {
      sCtx.translate(32, 32);
      this.renderer.sprites.drawSprite(sCtx, item.spriteKey, 20);
    }
    sCtx.restore();

    if (!found) {
      sCtx.save();
      sCtx.globalCompositeOperation = 'source-in';
      sCtx.fillStyle = '#64748b';
      sCtx.fillRect(0, 0, 64, 64);
      sCtx.restore();
      ctx.save();
      ctx.globalAlpha = 0.42;
      ctx.drawImage(this._thumbScratch, 0, 0, w, h);
      ctx.restore();
    } else {
      ctx.drawImage(this._thumbScratch, 0, 0, w, h);
    }
  }

  showMilestoneBanner(milestone, totalCoins, speedEarned) {
    if (!this.els.milestoneBanner) return;
    clearTimeout(this.bannerTimeout);
    this.els.milestoneBanner.innerHTML = `
      <div class="milestone-badge">${milestone.badge}</div>
      <div class="milestone-text">
        <div class="milestone-sub">${speedEarned ? '⚡ PAR TIME BEATEN! SPEED BONUS!' : '🎉 MILESTONE REACHED!'}</div>
        <div class="milestone-title">${milestone.title} &bull; LVL ${formatNumber(milestone.level)}</div>
        <div class="milestone-lvl">Reward: <strong>+${totalCoins} <span class="coin-chip"></span></strong>${speedEarned ? ` (incl. Speed Bonus!)` : ''}</div>
      </div>
    `;
    this.els.milestoneBanner.classList.add('show');
    this.bannerTimeout = setTimeout(() => {
      this.els.milestoneBanner.classList.remove('show');
    }, 3400);
  }

  showBiomeToast(biome) {
    if (!biome || biome.id === this.lastBiomeId) return;
    this.lastBiomeId = biome.id;
    if (this.els.biomePill) {
      this.els.biomePill.textContent = `${biome.badge} ${biome.name}`;
    }
    if (this.els.biomeToast) {
      clearTimeout(this.biomeTimeout);
      this.els.biomeToast.textContent = `${biome.badge} Entering ${biome.name}`;
      this.els.biomeToast.classList.add('show');
      this.biomeTimeout = setTimeout(() => {
        this.els.biomeToast.classList.remove('show');
      }, 2400);
    }
  }

  bumpCoins() {
    if (!this.els.hudCoinCard) return;
    this.els.hudCoinCard.classList.remove('bump');
    void this.els.hudCoinCard.offsetWidth;
    this.els.hudCoinCard.classList.add('bump');
  }

  updateHUD(player, game) {
    if (!player) return;

    // Hunger bar
    const hungerPct = Math.max(0, Math.min(100, player.hunger));
    if (this.els.hungerFill) {
      this.els.hungerFill.style.width = `${hungerPct}%`;
      this.els.hungerFill.classList.toggle('low', hungerPct <= GAME_CONFIG.HUNGER_LOW_THRESHOLD);
      this.els.hungerFill.classList.toggle('frenzied', player.isFrenzied);
    }
    if (this.els.hungerText) {
      this.els.hungerText.textContent = player.isFrenzied ? 'FRENZY!' : `${Math.ceil(hungerPct)}%`;
    }
    if (this.els.hungerContainer) {
      this.els.hungerContainer.classList.toggle('danger-pulse', !player.isFrenzied && hungerPct <= GAME_CONFIG.HUNGER_LOW_THRESHOLD);
    }

    // Stamina bar
    if (this.els.staminaFill) {
      const stamPct = Math.max(0, Math.min(100, (player.stamina / GAME_CONFIG.MAX_STAMINA) * 100));
      this.els.staminaFill.style.width = `${stamPct}%`;
    }

    // Scale & Synchronized Level
    const levelData = calculateLevelData(player.size);
    const heightM = player.getHeightMeters();
    if (this.els.levelBadge) this.els.levelBadge.textContent = levelData.badge;
    if (this.els.levelTitle) this.els.levelTitle.textContent = levelData.currentTierTitle;
    if (this.els.levelNumber) this.els.levelNumber.textContent = levelData.formattedLevel;
    if (this.els.levelHeight) this.els.levelHeight.textContent = formatHeight(heightM);
    if (this.els.levelFill) this.els.levelFill.style.width = `${Math.round(levelData.progress * 100)}%`;

    // Timer & Next Par
    if (this.els.hudRunTimer) this.els.hudRunTimer.textContent = formatTime(game.runTimer);
    if (this.els.hudNextThreshold) {
      let nextM = null;
      for (let i = 0; i < LEVEL_MILESTONES.length; i++) {
        const m = LEVEL_MILESTONES[i];
        if (m.baseCoins > 0 && !game.claimedMilestones.has(m.level)) {
          nextM = m;
          break;
        }
      }
      if (nextM) {
        const onPace = game.runTimer <= nextM.targetSeconds;
        this.els.hudNextThreshold.textContent = `Par: Lvl ${formatNumber(nextM.level)} < ${formatTime(nextM.targetSeconds)}`;
        if (this.els.hudTimerCard) {
          this.els.hudTimerCard.classList.toggle('on-pace', onPace);
          this.els.hudTimerCard.classList.toggle('behind-pace', !onPace);
        }
      } else {
        this.els.hudNextThreshold.textContent = 'All Par Milestones Done!';
        if (this.els.hudTimerCard) {
          this.els.hudTimerCard.classList.add('on-pace');
          this.els.hudTimerCard.classList.remove('behind-pace');
        }
      }
    }

    // Coins
    if (this.els.hudCoins) {
      this.els.hudCoins.textContent = (progression.coins + game.sessionCoins).toLocaleString();
    }

    // Combo & Feast Frenzy bar
    if (this.els.frenzyFill && this.els.frenzyLabel && this.els.frenzyBarWrap) {
      if (player.isFrenzied) {
        const maxDur = GAME_CONFIG.FRENZY_DURATION + (player.skin.frenzyDurationBonus || 0);
        const pct = Math.max(0, Math.min(100, (player.frenzyTimer / maxDur) * 100));
        this.els.frenzyFill.style.width = `${pct}%`;
        this.els.frenzyLabel.textContent = `🔥 FEAST FRENZY ${player.frenzyTimer.toFixed(1)}s (2x!)`;
        this.els.frenzyBarWrap.classList.add('active-frenzy');
      } else {
        const pct = Math.max(0, Math.min(100, player.frenzyCharge));
        this.els.frenzyFill.style.width = `${pct}%`;
        this.els.frenzyLabel.textContent = pct >= 85 ? '⚡ FRENZY ALMOST READY!' : `FRENZY ${Math.round(pct)}%`;
        this.els.frenzyBarWrap.classList.remove('active-frenzy');
      }
    }

    if (this.els.comboBadge && this.els.comboText) {
      if (game.comboCount >= 2 || player.isFrenzied) {
        this.els.comboBadge.classList.add('active');
        this.els.comboText.textContent = player.isFrenzied
          ? `🔥 FRENZY ${game.comboCount}x (${(game.comboMultiplier * 2).toFixed(1)}x!)`
          : `🔥 ${game.comboCount}x COMBO (${game.comboMultiplier.toFixed(1)}x)`;
      } else {
        this.els.comboBadge.classList.remove('active');
      }
    }
  }

  showVictoryModal({ runTime, score, sessionCoins }) {
    if (this.els.victoryTime) this.els.victoryTime.textContent = formatTime(runTime);
    if (this.els.victoryScore) this.els.victoryScore.textContent = score.toLocaleString();
    if (this.els.victoryCoins) this.els.victoryCoins.innerHTML = `+${sessionCoins.toLocaleString()} <span class="coin-chip"></span>`;
    this.els.victoryModal.classList.add('active');
  }

  showSummaryModal({ wonCosmic, level, heightMeters, biggestItemName, score, itemsEaten, runTime, newDiscoveries, sessionCoins }) {
    if (this.els.summaryHeaderTitle) {
      this.els.summaryHeaderTitle.textContent = wonCosmic ? 'COSMIC APOCALYPSE COMPLETE!' : 'FEAST COMPLETE!';
    }
    if (this.els.summaryHeaderSub) {
      this.els.summaryHeaderSub.textContent = wonCosmic
        ? 'You devoured the planet, the Moon, and conquered the universe!'
        : 'Your hunger ran dry, but what an incredible feast!';
    }
    if (this.els.gameOverLevel) this.els.gameOverLevel.textContent = formatNumber(level);
    if (this.els.gameOverHeight) this.els.gameOverHeight.textContent = formatHeight(heightMeters);
    if (this.els.gameOverBiggest) this.els.gameOverBiggest.textContent = biggestItemName || 'Wheat Grain';
    if (this.els.gameOverScore) this.els.gameOverScore.textContent = score.toLocaleString();
    if (this.els.gameOverEaten) this.els.gameOverEaten.textContent = itemsEaten.toLocaleString();
    if (this.els.gameOverTime) this.els.gameOverTime.textContent = formatTime(runTime);
    if (this.els.gameOverDiscoveries) this.els.gameOverDiscoveries.textContent = `+${newDiscoveries} New`;
    if (this.els.gameOverCoins) this.els.gameOverCoins.innerHTML = `+${sessionCoins.toLocaleString()} <span class="coin-chip"></span>`;

    this.els.gameOverModal.classList.add('active');
  }
}
