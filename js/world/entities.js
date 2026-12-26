/**
 * Big Bad Chicken 2.5D - World Entities
 * PlayerChicken, PropItem, LivingCritter, TrafficVehicle, GroundDecal, Particle, FloatingText
 */

import {
  GAME_CONFIG,
  clamp,
  computeGrowth,
  getHeightMeters,
} from '../config/constants.js';

export class PlayerChicken {
  constructor(x, y, skin) {
    this.x = x;
    this.y = y;
    this.vx = 0;
    this.vy = 0;
    this.knockVx = 0;
    this.knockVy = 0;
    this.angle = 0;
    this.targetAngle = 0;
    this.facing = 1; // +1 right, -1 left (3/4 illustrated orientation)

    this.skin = skin;
    this.size = GAME_CONFIG.INITIAL_PLAYER_SIZE * (skin.startSizeMult || 1.0);
    this.targetSize = this.size;
    this.hunger = GAME_CONFIG.INITIAL_HUNGER;
    this.stamina = GAME_CONFIG.MAX_STAMINA;
    this.staminaDelay = 0;

    this.baseSpeed = GAME_CONFIG.BASE_SPEED * (skin.speedMult || 1.0);
    this.suctionMult = skin.suctionMult || 1.0;
    this.hungerDrainMult = skin.hungerDrainMult || 1.0;
    this.staminaRegenMult = skin.staminaRegenMult || 1.0;
    this.lungeMult = skin.lungeMult || 1.0;
    this.coinMult = skin.coinMult || 1.0;
    this.growthMult = skin.growthMult || 1.0;

    // Active states
    this.isDashing = false;
    this.lungeTimer = 0;
    this.frenzyCharge = 0;
    this.frenzyTimer = 0;
    this.isFrenzied = false;
    this.milestoneGraceTimer = 0;
    this.bumpCooldown = 0;

    // Expressive Animation state
    this.walkCycle = 0;
    this.wingFlap = 0;
    this.beakOpen = 0;
    this.eatBulge = 0;
    this.squashX = 1.0;
    this.squashY = 1.0;
    this.tilt = 0;
    this.combLag = 0;
    this.tailLag = 0;
    this.growPulse = 0;
    this.blinkTimer = 2.2;
    this.isBlinking = false;
    this.trailAccum = 0;
    this.isMoving = false;
  }

  getEatThreshold() {
    const ratio = this.isFrenzied ? GAME_CONFIG.FRENZY_EAT_RATIO : GAME_CONFIG.EAT_RATIO;
    return this.size * ratio;
  }

  getSuctionRadius() {
    let mult = this.suctionMult;
    if (this.isDashing || this.lungeTimer > 0) mult *= GAME_CONFIG.DASH_SUCTION_MULT;
    if (this.isFrenzied) mult *= GAME_CONFIG.FRENZY_SUCTION_MULT;
    return this.size * GAME_CONFIG.SUCTION_RANGE_RATIO * mult;
  }

  getHeightMeters() {
    return getHeightMeters(this.size);
  }

  canEat(objectSize) {
    return objectSize <= this.getEatThreshold();
  }

  canRattle(objectSize) {
    return objectSize <= this.size * GAME_CONFIG.RATTLE_RATIO;
  }

  triggerLunge() {
    if (this.stamina < 10) return false;
    this.lungeTimer = GAME_CONFIG.LUNGE_DURATION;
    this.stamina = Math.max(0, this.stamina - 8);
    this.staminaDelay = GAME_CONFIG.STAMINA_REGEN_DELAY;
    this.squashX = 1.24;
    this.squashY = 0.8;
    this.beakOpen = 0.9;
    return true;
  }

  triggerBump(nx, ny, forceScale = 1.0) {
    const speedScale = this.size / GAME_CONFIG.INITIAL_PLAYER_SIZE;
    const impulse = 280 * speedScale * forceScale;
    this.knockVx = nx * impulse;
    this.knockVy = ny * impulse;
    this.bumpCooldown = 0.16;
    this.squashX = 0.78;
    this.squashY = 1.22;
  }

  startFrenzy() {
    this.isFrenzied = true;
    this.frenzyCharge = 0;
    this.frenzyTimer = GAME_CONFIG.FRENZY_DURATION + (this.skin.frenzyDurationBonus || 0);
    this.squashX = 1.28;
    this.squashY = 0.78;
    this.growPulse = 1.0;
  }

  feed(itemSize, hungerRestored, frenzyGain = 0) {
    this.hunger = Math.min(GAME_CONFIG.MAX_HUNGER, this.hunger + hungerRestored);
    this.stamina = Math.min(GAME_CONFIG.MAX_STAMINA, this.stamina + GAME_CONFIG.STAMINA_ON_EAT);

    const growthDelta = computeGrowth(this.size, itemSize, this.growthMult);
    this.targetSize = Math.min(GAME_CONFIG.MAX_PLAYER_SIZE, this.targetSize + growthDelta);

    const ratio = clamp(itemSize / Math.max(1, this.size), 0.15, 1.3);
    this.beakOpen = 1.0;
    this.eatBulge = Math.min(1.0, this.eatBulge + 0.35 + ratio * 0.45);
    this.squashX = 1.0 + 0.16 * ratio;
    this.squashY = 1.0 - 0.12 * ratio;
    this.growPulse = Math.min(1.0, this.growPulse + 0.35 + ratio * 0.45);

    if (this.isFrenzied) {
      if (ratio >= 0.55) {
        const cap = GAME_CONFIG.FRENZY_MAX_TIME + (this.skin.frenzyDurationBonus || 0);
        this.frenzyTimer = Math.min(cap, this.frenzyTimer + GAME_CONFIG.FRENZY_BIG_EXTEND);
      }
    } else if (frenzyGain > 0) {
      this.frenzyCharge = Math.min(
        GAME_CONFIG.FRENZY_MAX_CHARGE,
        this.frenzyCharge + frenzyGain * (this.skin.frenzyChargeMult || 1.0)
      );
      if (this.frenzyCharge >= GAME_CONFIG.FRENZY_MAX_CHARGE) {
        this.startFrenzy();
        return true; // Signifies Feast Frenzy triggered
      }
    }
    return false;
  }

  update(dt, inputVector, wantsDash) {
    if (this.bumpCooldown > 0) this.bumpCooldown = Math.max(0, this.bumpCooldown - dt);
    if (this.milestoneGraceTimer > 0) {
      this.milestoneGraceTimer = Math.max(0, this.milestoneGraceTimer - dt);
    }

    // 1. Feast Frenzy countdown
    if (this.isFrenzied) {
      this.frenzyTimer -= dt;
      if (this.frenzyTimer <= 0) {
        this.frenzyTimer = 0;
        this.isFrenzied = false;
      }
    }

    // 2. Forgiving Hunger Drain (pauses during Feast Frenzy & milestone grace!)
    if (!this.isFrenzied && this.milestoneGraceTimer <= 0) {
      const metabolismMult = Math.pow(this.size / GAME_CONFIG.INITIAL_PLAYER_SIZE, 0.14);
      const drainRate = GAME_CONFIG.BASE_HUNGER_DRAIN * this.hungerDrainMult * metabolismMult;
      this.hunger = Math.max(0, this.hunger - drainRate * dt);
    }

    // 3. Stamina & Dash / Lunge
    if (this.lungeTimer > 0) {
      this.lungeTimer = Math.max(0, this.lungeTimer - dt);
    }
    if (wantsDash && this.stamina > 1 && (inputVector.x !== 0 || inputVector.y !== 0)) {
      this.isDashing = true;
      this.stamina = Math.max(0, this.stamina - GAME_CONFIG.DASH_STAMINA_COST * dt);
      this.staminaDelay = GAME_CONFIG.STAMINA_REGEN_DELAY;
      if (this.stamina <= 0.5) {
        this.isDashing = false;
      }
    } else {
      this.isDashing = false;
      if (this.staminaDelay > 0) {
        this.staminaDelay = Math.max(0, this.staminaDelay - dt);
      } else {
        this.stamina = Math.min(
          GAME_CONFIG.MAX_STAMINA,
          this.stamina + GAME_CONFIG.STAMINA_REGEN * this.staminaRegenMult * dt
        );
      }
    }

    // 4. Movement
    const scaleFactor = this.size / GAME_CONFIG.INITIAL_PLAYER_SIZE;
    let speed = this.baseSpeed * scaleFactor;
    if (this.isDashing) speed *= GAME_CONFIG.DASH_SPEED_MULT;
    if (this.lungeTimer > 0) speed *= GAME_CONFIG.LUNGE_SPEED_MULT * (0.85 + 0.15 * this.lungeMult);
    if (this.isFrenzied) speed *= GAME_CONFIG.FRENZY_SPEED_MULT;

    const mag = Math.hypot(inputVector.x, inputVector.y);
    this.isMoving = mag > 0.06;

    if (this.isMoving) {
      const targetVx = inputVector.x * speed;
      const targetVy = inputVector.y * speed;
      const accel = Math.min(1, dt * 16);
      this.vx += (targetVx - this.vx) * accel;
      this.vy += (targetVy - this.vy) * accel;
      this.targetAngle = Math.atan2(inputVector.y, inputVector.x);

      // Update horizontal facing with deadzone hysteresis so straight up/down never flickers
      const dirX = Math.cos(this.targetAngle);
      if (dirX > 0.18) this.facing = 1;
      else if (dirX < -0.18) this.facing = -1;

      const cadence = this.isDashing || this.lungeTimer > 0 ? 19 : this.isFrenzied ? 15 : 11;
      this.walkCycle += dt * cadence * clamp(mag, 0.5, 1.2);
      this.wingFlap = Math.sin(this.walkCycle) * (this.isDashing ? 0.65 : 0.4);
      const targetTilt = (this.isDashing || this.lungeTimer > 0 ? 0.22 : 0.11) * mag;
      this.tilt += (targetTilt - this.tilt) * Math.min(1, dt * 12);
    } else {
      const damp = Math.pow(0.002, dt);
      this.vx *= damp;
      this.vy *= damp;
      this.wingFlap *= Math.pow(0.02, dt);
      this.tilt += (0 - this.tilt) * Math.min(1, dt * 10);
    }

    // Apply knockback decay
    this.knockVx *= Math.pow(0.0008, dt);
    this.knockVy *= Math.pow(0.0008, dt);

    // Smooth angle interpolation
    let diff = this.targetAngle - this.angle;
    while (diff < -Math.PI) diff += Math.PI * 2;
    while (diff > Math.PI) diff -= Math.PI * 2;
    this.angle += diff * Math.min(1, dt * 15);

    this.x += (this.vx + this.knockVx) * dt;
    this.y += (this.vy + this.knockVy) * dt;

    // Circular world soft boundary pushback
    const cx = GAME_CONFIG.WORLD_CENTER;
    const cy = GAME_CONFIG.WORLD_CENTER;
    const dx = this.x - cx;
    const dy = this.y - cy;
    const distFromCenter = Math.hypot(dx, dy);
    const maxR = GAME_CONFIG.PLAYABLE_RADIUS - this.size * 0.5;
    if (distFromCenter > maxR && distFromCenter > 0.001) {
      this.x = cx + (dx / distFromCenter) * maxR;
      this.y = cy + (dy / distFromCenter) * maxR;
    }

    // Smooth growth interpolation
    if (this.size < this.targetSize) {
      this.size += (this.targetSize - this.size) * Math.min(1, dt * 7.5);
    }

    // Secondary squash & spring motion recovery
    this.squashX += (1.0 - this.squashX) * Math.min(1, dt * 14);
    this.squashY += (1.0 - this.squashY) * Math.min(1, dt * 14);
    this.eatBulge = Math.max(0, this.eatBulge - dt * 2.4);
    this.growPulse = Math.max(0, this.growPulse - dt * 3.2);
    this.beakOpen = Math.max(0, this.beakOpen - dt * 5.2);

    const speedRatio = clamp(Math.hypot(this.vx, this.vy) / Math.max(1, speed), 0, 1.5);
    this.combLag += (speedRatio * 0.32 - this.combLag) * Math.min(1, dt * 10);
    this.tailLag += (speedRatio * 0.25 - this.tailLag) * Math.min(1, dt * 9);

    // Blinking
    this.blinkTimer -= dt;
    if (this.blinkTimer <= 0) {
      this.isBlinking = true;
      if (this.blinkTimer <= -0.14) {
        this.isBlinking = false;
        this.blinkTimer = 1.9 + Math.random() * 2.6;
      }
    }
  }
}

export class PropItem {
  constructor(x, y, template) {
    this.x = x;
    this.y = y;
    this.template = template;
    this.tier = template.tier;
    this.id = template.id;
    this.name = template.name;
    this.size = template.size;
    this.height = template.height || 0;
    this.extrudeType = template.extrudeType || null;
    this.points = template.points;
    this.hunger = template.hunger;
    this.coins = template.coins || 0;
    this.spriteKey = template.spriteKey;
    this.color = template.color;
    this.accentColor = template.accentColor;
    this.isGolden = !!template.isGolden;
    this.pinata = template.pinata || null;
    this.isVictoryTarget = !!template.isVictoryTarget;

    // Slight organic jitter on rotation for natural look (structures keep clean cardinal angles)
    this.rotation = this.extrudeType ? 0 : (Math.random() - 0.5) * 0.45;
    this.scale = 1.0;
    this.isSucked = false;
    this.isEaten = false;
    this.rattleTimer = 0;
    this.shakeCount = 0;
    this.suctionHeight = 0;
    this.suctionProgress = 0;
    this.wobblePhase = Math.random() * Math.PI * 2;
    this.spinSpeed = (Math.random() < 0.5 ? -1 : 1) * (5 + Math.random() * 4);
    this.popVx = 0;
    this.popVy = 0;
    this.popTimer = 0;
  }

  rattle() {
    this.rattleTimer = 0.35;
  }

  updatePop(dt) {
    if (this.popTimer <= 0) return;
    this.popTimer = Math.max(0, this.popTimer - dt);
    this.x += this.popVx * dt;
    this.y += this.popVy * dt;
    this.popVx *= Math.pow(0.05, dt);
    this.popVy *= Math.pow(0.05, dt);
    this.suctionHeight = Math.sin((this.popTimer / 0.45) * Math.PI) * this.size * 0.9;
  }

  updateSuction(dt, player) {
    if (!this.isSucked || this.isEaten) return false;

    const mouthDist = player.size * 0.72;
    const mouthX = player.x + Math.cos(player.angle) * mouthDist;
    const mouthY = player.y + Math.sin(player.angle) * mouthDist;

    const dx = mouthX - this.x;
    const dy = mouthY - this.y;
    const dist = Math.hypot(dx, dy);

    const scaleRatio = player.size / GAME_CONFIG.INITIAL_PLAYER_SIZE;
    const pullSpeed = Math.max(400, GAME_CONFIG.SUCTION_SPEED * scaleRatio * (player.isFrenzied ? 1.25 : 1.0));
    const step = pullSpeed * dt;

    if (dist <= Math.max(12, step * 1.45, player.size * 0.25)) {
      this.isEaten = true;
      this.isSucked = false;
      return true;
    }

    // Slight spiral tangential swirl for Katamari-style vortex pull
    const nx = dx / dist;
    const ny = dy / dist;
    const swirl = step * 0.22;
    this.x += nx * step - ny * swirl;
    this.y += ny * step + nx * swirl;

    const normDist = clamp(dist / Math.max(1, player.getSuctionRadius()), 0, 1);
    this.suctionProgress = 1 - normDist;
    this.suctionHeight = Math.sin(this.suctionProgress * Math.PI) * Math.max(this.size * 0.6, player.size * 0.45);
    this.scale = clamp(0.18 + normDist * 0.85, 0.18, 1.0);
    this.rotation += this.spinSpeed * dt;

    return false;
  }
}

export class LivingCritter {
  constructor(x, y, template) {
    this.x = x;
    this.y = y;
    this.homeX = x;
    this.homeY = y;
    this.vx = 0;
    this.vy = 0;
    this.angle = Math.random() * Math.PI * 2;
    this.targetAngle = this.angle;
    this.facing = Math.cos(this.angle) >= 0 ? 1 : -1;

    this.template = template;
    this.tier = template.tier;
    this.id = template.id;
    this.name = template.name;
    this.size = template.size * (0.94 + Math.random() * 0.14);
    this.points = template.points;
    this.hunger = template.hunger;
    this.coins = template.coins || 0;
    this.spriteKey = template.spriteKey;
    this.color = template.color;
    this.accentColor = template.accentColor;
    this.isLiving = template.isLiving; // 'hop' | 'scurry' | 'graze' | 'chicken'

    this.state = 'wander';
    this.stateTimer = 0.6 + Math.random() * 2.4;
    this.walkCycle = Math.random() * 10;
    this.wingFlap = 0;
    this.beakOpen = 0;
    this.hopZ = 0;
    this.hopTimer = Math.random() * 1.4;
    this.isPanicking = false;
    this.isSucked = false;
    this.isEaten = false;
    this.scale = 1.0;
    this.rotation = 0;
    this.suctionHeight = 0;

    if (this.isLiving === 'chicken') {
      const hues = ['#ffffff', '#fef08a', '#fed7aa', '#e2e8f0', '#fdba74', '#d6d3d1'];
      this.bodyColor = hues[Math.floor(Math.random() * hues.length)];
    }

    this.baseSpeed = this.isLiving === 'graze' ? 55 : this.isLiving === 'chicken' ? 115 : 85;
  }

  update(dt, player) {
    if (this.isEaten) return;
    if (this.isSucked) {
      return;
    }

    const dx = player.x - this.x;
    const dy = player.y - this.y;
    const distToPlayer = Math.hypot(dx, dy);
    const panicDist = player.size * 4.8 + this.size * 2.2;

    if (player.canEat(this.size) && distToPlayer < panicDist) {
      this.state = 'flee';
      this.isPanicking = true;
      this.targetAngle = Math.atan2(-dy, -dx);
      const fleeMult = this.isLiving === 'graze' ? 2.2 : 2.35;
      this.speed = Math.min(player.baseSpeed * (player.size / GAME_CONFIG.INITIAL_PLAYER_SIZE) * 0.72, this.baseSpeed * fleeMult + this.size * 1.1);
    } else {
      this.isPanicking = false;
      this.stateTimer -= dt;
      if (this.stateTimer <= 0) {
        if (Math.random() < 0.65) {
          this.state = 'wander';
          // Gently steer back toward home territory if drifted far
          const hdx = this.homeX - this.x;
          const hdy = this.homeY - this.y;
          if (Math.hypot(hdx, hdy) > 900) {
            this.targetAngle = Math.atan2(hdy, hdx) + (Math.random() - 0.5) * 0.7;
          } else {
            this.targetAngle = Math.random() * Math.PI * 2;
          }
          this.stateTimer = 1.2 + Math.random() * 2.4;
          this.speed = this.baseSpeed * (0.7 + Math.random() * 0.45);
        } else {
          this.state = 'idle';
          this.stateTimer = 0.7 + Math.random() * 1.4;
          this.speed = 0;
        }
      }
    }

    // Angle smoothing & facing update
    let diff = this.targetAngle - this.angle;
    while (diff < -Math.PI) diff += Math.PI * 2;
    while (diff > Math.PI) diff -= Math.PI * 2;
    this.angle += diff * Math.min(1, dt * (this.isPanicking ? 11 : 6));
    const cosA = Math.cos(this.angle);
    if (cosA > 0.16) this.facing = 1;
    else if (cosA < -0.16) this.facing = -1;

    if (this.speed > 0) {
      this.vx = Math.cos(this.angle) * this.speed;
      this.vy = Math.sin(this.angle) * this.speed;
      this.walkCycle += dt * (this.isPanicking ? 20 : 9);
      this.wingFlap = Math.sin(this.walkCycle) * (this.isPanicking ? 0.7 : 0.3);

      if (this.isLiving === 'hop') {
        this.hopTimer += dt * (this.isPanicking ? 7.5 : 3.8);
        this.hopZ = Math.abs(Math.sin(this.hopTimer)) * this.size * 0.55;
      } else {
        this.hopZ = Math.abs(Math.sin(this.walkCycle)) * this.size * 0.08;
      }
    } else {
      this.vx = 0;
      this.vy = 0;
      this.wingFlap *= Math.pow(0.05, dt);
      this.hopZ *= Math.pow(0.05, dt);
      this.beakOpen = Math.abs(Math.sin(this.walkCycle + dt * 6));
    }

    this.x += this.vx * dt;
    this.y += this.vy * dt;

    // Keep inside playable circle
    const cx = GAME_CONFIG.WORLD_CENTER;
    const cy = GAME_CONFIG.WORLD_CENTER;
    const rdx = this.x - cx;
    const rdy = this.y - cy;
    const r = Math.hypot(rdx, rdy);
    const maxR = GAME_CONFIG.PLAYABLE_RADIUS - this.size;
    if (r > maxR && r > 0.001) {
      this.x = cx + (rdx / r) * maxR;
      this.y = cy + (rdy / r) * maxR;
    }
  }

  updateSuction(dt, player) {
    if (!this.isSucked || this.isEaten) return false;
    const mouthDist = player.size * 0.72;
    const mouthX = player.x + Math.cos(player.angle) * mouthDist;
    const mouthY = player.y + Math.sin(player.angle) * mouthDist;
    const dx = mouthX - this.x;
    const dy = mouthY - this.y;
    const dist = Math.hypot(dx, dy);

    const scaleRatio = player.size / GAME_CONFIG.INITIAL_PLAYER_SIZE;
    const pullSpeed = Math.max(420, GAME_CONFIG.SUCTION_SPEED * scaleRatio * (player.isFrenzied ? 1.25 : 1.0));
    const step = pullSpeed * dt;

    if (dist <= Math.max(12, step * 1.45, player.size * 0.25)) {
      this.isEaten = true;
      this.isSucked = false;
      return true;
    }

    this.x += (dx / dist) * step;
    this.y += (dy / dist) * step;
    const normDist = clamp(dist / Math.max(1, player.getSuctionRadius()), 0, 1);
    this.suctionHeight = Math.sin((1 - normDist) * Math.PI) * Math.max(this.size * 0.65, player.size * 0.45);
    this.scale = clamp(0.2 + normDist * 0.85, 0.2, 1.0);
    this.rotation += dt * 11;
    this.wingFlap = Math.sin(this.rotation * 2) * 0.75;
    return false;
  }
}

export class TrafficVehicle {
  constructor(template, pathConfig) {
    this.template = template;
    this.tier = template.tier;
    this.id = template.id;
    this.name = template.name;
    this.size = template.size;
    this.points = template.points;
    this.hunger = template.hunger;
    this.coins = template.coins || 0;
    this.spriteKey = template.spriteKey;
    this.color = template.color;
    this.accentColor = template.accentColor;

    this.path = pathConfig; // { mode: 'ring', ringRadius, laneOffset, ringAngle, direction } | { mode: 'line', axis, fixedCoord, pos, direction, minPos, maxPos }
    this.speed = pathConfig.speed || 580;
    this.sirenPhase = Math.random() * Math.PI * 2;
    this.isSucked = false;
    this.isEaten = false;
    this.scale = 1.0;
    this.rotation = 0;
    this.suctionHeight = 0;
    this.angle = 0;
    this.x = 0;
    this.y = 0;

    this._syncPosition();
  }

  _syncPosition() {
    const c = GAME_CONFIG.WORLD_CENTER;
    if (this.path.mode === 'ring') {
      const r = this.path.ringRadius + this.path.laneOffset;
      this.x = c + Math.cos(this.path.ringAngle) * r;
      this.y = c + Math.sin(this.path.ringAngle) * r;
      this.angle = this.path.ringAngle + (this.path.direction > 0 ? Math.PI / 2 : -Math.PI / 2);
    } else if (this.path.axis === 'x') {
      this.x = this.path.pos;
      this.y = this.path.fixedCoord;
      this.angle = this.path.direction > 0 ? 0 : Math.PI;
    } else {
      this.x = this.path.fixedCoord;
      this.y = this.path.pos;
      this.angle = this.path.direction > 0 ? Math.PI / 2 : -Math.PI / 2;
    }
  }

  update(dt, player) {
    if (this.isEaten || this.isSucked) return;

    this.sirenPhase += dt * 10;

    // Slight slowdown if giant chicken looms near
    let curSpeed = this.speed;
    if (player && player.canEat(this.size)) {
      const d = Math.hypot(player.x - this.x, player.y - this.y);
      if (d < player.size * 5) {
        curSpeed *= 1.35; // Hit the gas to escape!
      }
    }

    if (this.path.mode === 'ring') {
      const r = this.path.ringRadius + this.path.laneOffset;
      const angularVel = (curSpeed / Math.max(100, r)) * this.path.direction;
      this.path.ringAngle += angularVel * dt;
    } else {
      this.path.pos += curSpeed * this.path.direction * dt;
      if (this.path.pos > this.path.maxPos) {
        this.path.pos = this.path.minPos;
      } else if (this.path.pos < this.path.minPos) {
        this.path.pos = this.path.maxPos;
      }
    }

    this._syncPosition();
  }

  updateSuction(dt, player) {
    if (!this.isSucked || this.isEaten) return false;
    const mouthDist = player.size * 0.72;
    const mouthX = player.x + Math.cos(player.angle) * mouthDist;
    const mouthY = player.y + Math.sin(player.angle) * mouthDist;
    const dx = mouthX - this.x;
    const dy = mouthY - this.y;
    const dist = Math.hypot(dx, dy);

    const scaleRatio = player.size / GAME_CONFIG.INITIAL_PLAYER_SIZE;
    const pullSpeed = Math.max(500, GAME_CONFIG.SUCTION_SPEED * scaleRatio * (player.isFrenzied ? 1.25 : 1.0));
    const step = pullSpeed * dt;

    if (dist <= Math.max(16, step * 1.45, player.size * 0.28)) {
      this.isEaten = true;
      this.isSucked = false;
      return true;
    }

    this.x += (dx / dist) * step;
    this.y += (dy / dist) * step;
    const normDist = clamp(dist / Math.max(1, player.getSuctionRadius()), 0, 1);
    this.suctionHeight = Math.sin((1 - normDist) * Math.PI) * Math.max(this.size * 0.55, player.size * 0.45);
    this.scale = clamp(0.22 + normDist * 0.82, 0.22, 1.0);
    this.rotation += dt * 7;
    return false;
  }
}

export class GroundDecal {
  constructor(x, y, radius, kind = 'crater', color = 'rgba(82, 56, 33, 0.42)', life = 16) {
    this.x = x;
    this.y = y;
    this.radius = radius;
    this.angle = Math.random() * Math.PI * 2;
    this.kind = kind;
    this.color = color;
    this.life = life;
    this.maxLife = life;
  }

  update(dt) {
    this.life -= dt;
    return this.life <= 0;
  }
}

export class Particle {
  constructor(x, y, vx, vy, color, size, life, shape = 'crumb', opts = {}) {
    this.x = x;
    this.y = y;
    this.z = opts.z || 0;
    this.vx = vx;
    this.vy = vy;
    this.vz = opts.vz || 0;
    this.gravity = opts.gravity !== undefined ? opts.gravity : 420;
    this.color = color;
    this.accentColor = opts.accentColor || '#ffffff';
    this.size = size;
    this.life = life;
    this.maxLife = life;
    this.shape = shape;
    this.rotation = Math.random() * Math.PI * 2;
    this.rotationSpeed = (Math.random() - 0.5) * 10;
    this.maxRadius = opts.maxRadius || size * 4;
  }

  update(dt) {
    this.x += this.vx * dt;
    this.y += this.vy * dt;
    this.vx *= Math.pow(0.08, dt);
    this.vy *= Math.pow(0.08, dt);
    if (this.shape !== 'ring') {
      this.vz -= this.gravity * dt;
      this.z = Math.max(0, this.z + this.vz * dt);
      if (this.z === 0 && this.vz < -20) {
        this.vz = -this.vz * 0.35;
      }
    }
    this.rotation += this.rotationSpeed * dt;
    this.life -= dt;
    return this.life <= 0;
  }
}

export class FloatingText {
  constructor(x, y, text, color = '#fef08a', fontSize = 20, life = 1.0, scale = 1.0) {
    this.x = x;
    this.y = y;
    this.text = text;
    this.color = color;
    this.fontSize = fontSize;
    this.life = life;
    this.maxLife = life;
    this.vy = -52 * Math.max(1, scale);
    this.elapsed = 0;
  }

  update(dt) {
    this.elapsed += dt;
    this.y += this.vy * dt;
    this.vy *= Math.pow(0.25, dt);
    this.life -= dt;
    return this.life <= 0;
  }
}
