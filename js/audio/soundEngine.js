/**
 * Big Bad Chicken 2.5D - Procedural Web Audio Synthesizer & Dynamic BGM
 * Zero-dependency Web Audio engine with soft compressor limiting,
 * scale-aware foley, and upbeat Feast Frenzy layering.
 */

class SoundEngine {
  constructor() {
    this.ctx = null;
    this.compressor = null;
    this.masterGain = null;
    this.sfxGain = null;
    this.bgmGain = null;

    this.soundMuted = false;
    this.musicMuted = false;

    this.isPlayingMusic = false;
    this.musicTimer = null;
    this.musicStep = 0;
    this.tempoBpm = 122;
    this.frenzyActive = false;

    this.heartbeatTimer = null;
    this.isHeartbeatPlaying = false;
    this.lastEatTime = 0;
    this.lastLevelTime = 0;
    this.lastBumpTime = 0;

    this._loadSettings();
  }

  _loadSettings() {
    try {
      this.soundMuted = localStorage.getItem('bbc2_sound_muted') === 'true';
      this.musicMuted = localStorage.getItem('bbc2_music_muted') === 'true';
    } catch (e) {}
  }

  _saveSettings() {
    try {
      localStorage.setItem('bbc2_sound_muted', String(this.soundMuted));
      localStorage.setItem('bbc2_music_muted', String(this.musicMuted));
    } catch (e) {}
  }

  init() {
    if (this.ctx) return;
    try {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      this.ctx = new AudioCtx();

      this.compressor = this.ctx.createDynamicsCompressor();
      this.compressor.threshold.value = -14;
      this.compressor.knee.value = 18;
      this.compressor.ratio.value = 6;
      this.compressor.attack.value = 0.004;
      this.compressor.release.value = 0.16;

      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = 0.85;
      this.masterGain.connect(this.compressor);
      this.compressor.connect(this.ctx.destination);

      this.sfxGain = this.ctx.createGain();
      this.sfxGain.gain.value = this.soundMuted ? 0 : 0.9;
      this.sfxGain.connect(this.masterGain);

      this.bgmGain = this.ctx.createGain();
      this.bgmGain.gain.value = this.musicMuted ? 0 : 0.34;
      this.bgmGain.connect(this.masterGain);
    } catch (e) {
      console.warn('Web Audio unavailable:', e);
    }
  }

  ensureContext() {
    if (!this.ctx) this.init();
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
  }

  toggleSound() {
    this.soundMuted = !this.soundMuted;
    if (this.sfxGain) this.sfxGain.gain.value = this.soundMuted ? 0 : 0.9;
    if (this.soundMuted) this.stopHeartbeat();
    this._saveSettings();
    return !this.soundMuted;
  }

  toggleMusic() {
    this.musicMuted = !this.musicMuted;
    if (this.bgmGain) this.bgmGain.gain.value = this.musicMuted ? 0 : 0.34;
    if (!this.musicMuted && !this.isPlayingMusic) {
      this.startMusic();
    } else if (this.musicMuted && this.isPlayingMusic) {
      this.stopMusic();
    }
    this._saveSettings();
    return !this.musicMuted;
  }

  setFrenzyMode(active) {
    this.frenzyActive = !!active;
  }

  setTempoMultiplier(mult = 1.0) {
    this.tempoBpm = Math.min(168, Math.max(115, 122 * mult));
  }

  uiClick() {
    if (this.soundMuted) return;
    this.ensureContext();
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(520, now);
    osc.frequency.exponentialRampToValueAtTime(220, now + 0.05);
    g.gain.setValueAtTime(0.32, now);
    g.gain.exponentialRampToValueAtTime(0.005, now + 0.055);
    osc.connect(g);
    g.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.06);
  }

  eat(tier = 1, combo = 1) {
    if (this.soundMuted) return;
    this.ensureContext();
    if (!this.ctx) return;

    const now = this.ctx.currentTime;
    if (now - this.lastEatTime < 0.045) return;
    this.lastEatTime = now;

    // Harmonic combo pitch climb
    const comboStep = Math.min(12, combo % 13);
    const pitchClimb = Math.pow(1.045, comboStep);
    const baseFreq = Math.max(120, (660 - tier * 52) * pitchClimb);

    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = tier >= 5 ? 'sawtooth' : tier >= 3 ? 'triangle' : 'sine';
    osc.frequency.setValueAtTime(baseFreq * 0.85, now);
    osc.frequency.exponentialRampToValueAtTime(baseFreq * 1.65, now + 0.045);
    osc.frequency.exponentialRampToValueAtTime(baseFreq * 0.48, now + 0.13);

    g.gain.setValueAtTime(0.42, now);
    g.gain.exponentialRampToValueAtTime(0.008, now + 0.14);
    osc.connect(g);
    g.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.15);

    if (tier >= 3) {
      this._crunch(tier);
    }
    if (tier >= 5) {
      this._subThump(tier);
    }
  }

  _crunch(tier) {
    const now = this.ctx.currentTime;
    const len = Math.floor(this.ctx.sampleRate * 0.13);
    const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (len * 0.28));
    }
    const src = this.ctx.createBufferSource();
    src.buffer = buf;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(Math.min(2600, 650 + tier * 240), now);

    const g = this.ctx.createGain();
    g.gain.setValueAtTime(Math.min(0.65, 0.25 + tier * 0.06), now);
    g.gain.exponentialRampToValueAtTime(0.008, now + 0.13);

    src.connect(filter);
    filter.connect(g);
    g.connect(this.sfxGain);
    src.start(now);
  }

  _subThump(tier) {
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(tier >= 7 ? 105 : 130, now);
    osc.frequency.exponentialRampToValueAtTime(34, now + 0.22);
    g.gain.setValueAtTime(0.55, now);
    g.gain.exponentialRampToValueAtTime(0.008, now + 0.23);
    osc.connect(g);
    g.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.24);
  }

  bump(rattled = false) {
    if (this.soundMuted) return;
    this.ensureContext();
    if (!this.ctx) return;

    const now = this.ctx.currentTime;
    if (now - this.lastBumpTime < 0.12) return;
    this.lastBumpTime = now;

    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(rattled ? 190 : 140, now);
    osc.frequency.exponentialRampToValueAtTime(rattled ? 95 : 70, now + 0.11);
    g.gain.setValueAtTime(0.36, now);
    g.gain.exponentialRampToValueAtTime(0.008, now + 0.12);
    osc.connect(g);
    g.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.13);
  }

  pinataPop() {
    if (this.soundMuted) return;
    this.ensureContext();
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((f, idx) => {
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(f, now + idx * 0.035);
      g.gain.setValueAtTime(0.28, now + idx * 0.035);
      g.gain.exponentialRampToValueAtTime(0.008, now + idx * 0.035 + 0.18);
      osc.connect(g);
      g.connect(this.sfxGain);
      osc.start(now + idx * 0.035);
      osc.stop(now + idx * 0.035 + 0.19);
    });
  }

  dash() {
    if (this.soundMuted) return;
    this.ensureContext();
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(340, now);
    osc.frequency.exponentialRampToValueAtTime(110, now + 0.16);
    g.gain.setValueAtTime(0.35, now);
    g.gain.exponentialRampToValueAtTime(0.008, now + 0.17);
    osc.connect(g);
    g.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.18);
  }

  frenzyStart() {
    if (this.soundMuted) return;
    this.ensureContext();
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    const chord = [523.25, 659.25, 783.99, 1046.5, 1318.51];
    chord.forEach((f, idx) => {
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(f, now + idx * 0.045);
      g.gain.setValueAtTime(0.32, now + idx * 0.045);
      g.gain.exponentialRampToValueAtTime(0.008, now + idx * 0.045 + 0.34);
      osc.connect(g);
      g.connect(this.sfxGain);
      osc.start(now + idx * 0.045);
      osc.stop(now + idx * 0.045 + 0.36);
    });
  }

  cluck(excited = false) {
    if (this.soundMuted) return;
    this.ensureContext();
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'sawtooth';
    const f0 = excited ? 580 : 440;
    osc.frequency.setValueAtTime(f0, now);
    osc.frequency.linearRampToValueAtTime(f0 + 130, now + 0.06);
    osc.frequency.exponentialRampToValueAtTime(250, now + 0.15);

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 1800;

    g.gain.setValueAtTime(0.3, now);
    g.gain.exponentialRampToValueAtTime(0.008, now + 0.16);
    osc.connect(filter);
    filter.connect(g);
    g.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.17);
  }

  levelUp() {
    if (this.soundMuted) return;
    this.ensureContext();
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    if (now - this.lastLevelTime < 0.2) return;
    this.lastLevelTime = now;

    const notes = [440, 554.37, 659.25, 880];
    notes.forEach((f, idx) => {
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(f, now + idx * 0.055);
      g.gain.setValueAtTime(0.28, now + idx * 0.055);
      g.gain.exponentialRampToValueAtTime(0.008, now + idx * 0.055 + 0.22);
      osc.connect(g);
      g.connect(this.sfxGain);
      osc.start(now + idx * 0.055);
      osc.stop(now + idx * 0.055 + 0.24);
    });
  }

  milestone(hasSpeedBonus = false) {
    if (this.soundMuted) return;
    this.ensureContext();
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    const notes = hasSpeedBonus
      ? [392, 493.88, 587.33, 783.99, 987.77, 1174.66]
      : [392, 493.88, 587.33, 783.99];
    notes.forEach((f, idx) => {
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(f, now + idx * 0.055);
      g.gain.setValueAtTime(0.36, now + idx * 0.055);
      g.gain.exponentialRampToValueAtTime(0.008, now + idx * 0.055 + 0.36);
      osc.connect(g);
      g.connect(this.sfxGain);
      osc.start(now + idx * 0.055);
      osc.stop(now + idx * 0.055 + 0.38);
    });
  }

  coin() {
    if (this.soundMuted) return;
    this.ensureContext();
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(987.77, now);
    osc.frequency.setValueAtTime(1318.51, now + 0.06);
    g.gain.setValueAtTime(0.28, now);
    g.gain.exponentialRampToValueAtTime(0.008, now + 0.24);
    osc.connect(g);
    g.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.26);
  }

  purchase() {
    if (this.soundMuted) return;
    this.ensureContext();
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    [523.25, 659.25, 783.99, 1046.5].forEach((f) => {
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(f, now);
      g.gain.setValueAtTime(0.25, now);
      g.gain.exponentialRampToValueAtTime(0.008, now + 0.34);
      osc.connect(g);
      g.connect(this.sfxGain);
      osc.start(now);
      osc.stop(now + 0.36);
    });
  }

  victory() {
    if (this.soundMuted) return;
    this.ensureContext();
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    const fanfare = [523.25, 659.25, 783.99, 1046.5, 987.77, 1046.5, 1318.51, 1567.98];
    fanfare.forEach((f, idx) => {
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(f, now + idx * 0.09);
      g.gain.setValueAtTime(0.36, now + idx * 0.09);
      g.gain.exponentialRampToValueAtTime(0.008, now + idx * 0.09 + 0.42);
      osc.connect(g);
      g.connect(this.sfxGain);
      osc.start(now + idx * 0.09);
      osc.stop(now + idx * 0.09 + 0.45);
    });
  }

  gameOver() {
    this.stopHeartbeat();
    if (this.soundMuted) return;
    this.ensureContext();
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    [392, 349.23, 329.63, 261.63].forEach((f, idx) => {
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(f, now + idx * 0.13);
      g.gain.setValueAtTime(0.34, now + idx * 0.13);
      g.gain.exponentialRampToValueAtTime(0.008, now + idx * 0.13 + 0.25);
      osc.connect(g);
      g.connect(this.sfxGain);
      osc.start(now + idx * 0.13);
      osc.stop(now + idx * 0.13 + 0.27);
    });
  }

  startHeartbeat() {
    if (this.isHeartbeatPlaying || this.soundMuted) return;
    this.isHeartbeatPlaying = true;
    this._playHeartbeat();
    this.heartbeatTimer = setInterval(() => this._playHeartbeat(), 650);
  }

  stopHeartbeat() {
    if (!this.isHeartbeatPlaying) return;
    this.isHeartbeatPlaying = false;
    if (this.heartbeatTimer) {
      clearInterval(this.heartbeatTimer);
      this.heartbeatTimer = null;
    }
  }

  _playHeartbeat() {
    if (this.soundMuted || !this.isHeartbeatPlaying) return;
    this.ensureContext();
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(76, now);
    osc.frequency.exponentialRampToValueAtTime(34, now + 0.14);
    g.gain.setValueAtTime(0.55, now);
    g.gain.exponentialRampToValueAtTime(0.008, now + 0.16);
    osc.connect(g);
    g.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.17);
  }

  startMusic() {
    if (this.musicMuted || this.isPlayingMusic) return;
    this.ensureContext();
    if (!this.ctx) return;
    this.isPlayingMusic = true;
    this.musicStep = 0;
    this._scheduleStep();
  }

  stopMusic() {
    this.isPlayingMusic = false;
    if (this.musicTimer) {
      clearTimeout(this.musicTimer);
      this.musicTimer = null;
    }
  }

  _scheduleStep() {
    if (!this.isPlayingMusic || !this.ctx) return;
    const bpm = this.frenzyActive ? Math.max(142, this.tempoBpm * 1.12) : this.tempoBpm;
    const stepMs = (60 / bpm / 2) * 1000;
    this._playMusicStep(this.musicStep);
    this.musicStep = (this.musicStep + 1) % 32;
    this.musicTimer = setTimeout(() => this._scheduleStep(), stepMs);
  }

  _playMusicStep(step) {
    if (this.musicMuted || !this.ctx) return;
    const now = this.ctx.currentTime;

    const bass = [
      130.81, null, 196.0, null, 146.83, null, 196.0, null,
      164.81, null, 220.0, null, 174.61, null, 196.0, null,
      130.81, null, 196.0, null, 220.0, null, 196.0, null,
      174.61, null, 164.81, null, 146.83, null, 196.0, null,
    ];
    const bFreq = bass[step];
    if (bFreq) {
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(bFreq, now);
      g.gain.setValueAtTime(0.18, now);
      g.gain.exponentialRampToValueAtTime(0.008, now + 0.18);
      osc.connect(g);
      g.connect(this.bgmGain);
      osc.start(now);
      osc.stop(now + 0.19);
    }

    const melody = [
      523.25, null, 659.25, null, 783.99, null, 659.25, null,
      880.0, null, 783.99, null, 659.25, null, 587.33, null,
      523.25, null, 659.25, null, 783.99, null, 1046.5, null,
      880.0, null, 783.99, null, 659.25, null, 523.25, null,
    ];
    const mFreq = melody[step];
    if (mFreq) {
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(mFreq, now);
      g.gain.setValueAtTime(0.11, now);
      g.gain.exponentialRampToValueAtTime(0.005, now + 0.2);
      osc.connect(g);
      g.connect(this.bgmGain);
      osc.start(now);
      osc.stop(now + 0.22);
    }

    // Extra percussive hi-hat & sparkle arpeggio during Feast Frenzy
    if (this.frenzyActive) {
      if (step % 2 === 1) {
        const arpFreq = [1046.5, 1318.51, 1567.98, 2093.0][step % 4];
        const osc = this.ctx.createOscillator();
        const g = this.ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(arpFreq, now);
        g.gain.setValueAtTime(0.06, now);
        g.gain.exponentialRampToValueAtTime(0.004, now + 0.09);
        osc.connect(g);
        g.connect(this.bgmGain);
        osc.start(now);
        osc.stop(now + 0.1);
      }
    }
  }
}

export const sound = new SoundEngine();
