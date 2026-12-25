// Cozy Web Audio API Synthesizer & Kalimba Music-Box Lullaby BGM — Zero external assets

const LULLABY_NOTES = [
  // Gentle F-major pentatonic music-box melody + bass harmony (Hz)
  { m: 523.25, b: 174.61 }, // C5 / F3
  { m: 587.33, b: null },   // D5
  { m: 698.46, b: 261.63 }, // F5 / C4
  { m: 880.00, b: null },   // A5
  { m: 783.99, b: 220.00 }, // G5 / A3
  { m: 698.46, b: null },   // F5
  { m: 587.33, b: 196.00 }, // D5 / G3
  { m: 523.25, b: null },   // C5
  { m: 440.00, b: 174.61 }, // A4 / F3
  { m: 523.25, b: null },   // C5
  { m: 698.46, b: 233.08 }, // F5 / Bb3
  { m: 587.33, b: null },   // D5
  { m: 523.25, b: 261.63 }, // C5 / C4
  { m: null,   b: null },   // gentle breath
];

export class CozyAudio {
  constructor() {
    this.ctx = null;
    this.mode = 'all'; // 'all' (BGM + SFX) | 'sfx' (SFX only) | 'mute'
    this.muted = false;
    this.tabHidden = false;
    this.bgmTimer = null;
    this.bgmStep = 0;
  }

  _ensure() {
    if (this.mode === 'mute' || this.muted || this.tabHidden) return null;
    if (typeof window === 'undefined') return null;
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return null;
    if (!this.ctx) {
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  setTabHidden(hidden) {
    this.tabHidden = Boolean(hidden);
    if (!this.ctx) return;
    if (this.tabHidden) {
      if (this.ctx.state === 'running') {
        this.ctx.suspend().catch(() => {});
      }
    } else if (this.mode !== 'mute' && !this.muted && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
  }

  startBgmIfAllowed() {
    if (this.mode !== 'all' || this.bgmTimer) return;
    const ctx = this._ensure();
    if (!ctx) return;
    this.bgmTimer = setInterval(() => {
      if (this.tabHidden || this.mode !== 'all' || !this.ctx || this.ctx.state !== 'running') return;
      const step = LULLABY_NOTES[this.bgmStep % LULLABY_NOTES.length];
      this.bgmStep += 1;
      if (step.m) {
        this._tone(step.m, 0.42, { type: 'sine', gain: 0.028 });
      }
      if (step.b) {
        this._tone(step.b, 0.62, { type: 'triangle', gain: 0.022 });
      }
    }, 540);
  }

  stopBgm() {
    if (this.bgmTimer) {
      clearInterval(this.bgmTimer);
      this.bgmTimer = null;
    }
  }

  cycleMode() {
    if (this.mode === 'all') {
      this.mode = 'sfx';
      this.muted = false;
      this.stopBgm();
    } else if (this.mode === 'sfx') {
      this.mode = 'mute';
      this.muted = true;
      this.stopBgm();
    } else {
      this.mode = 'all';
      this.muted = false;
      this.startBgmIfAllowed();
    }
    return this.mode;
  }

  toggleMute() {
    return this.cycleMode() === 'mute';
  }

  _tone(freq, duration = 0.14, { type = 'sine', gain = 0.12, slideTo = null, delay = 0 } = {}) {
    const ctx = this._ensure();
    if (!ctx) return;
    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (slideTo) {
      osc.frequency.exponentialRampToValueAtTime(slideTo, now + duration);
    }
    g.gain.setValueAtTime(0.0008, now);
    g.gain.linearRampToValueAtTime(gain, now + 0.016);
    g.gain.exponentialRampToValueAtTime(0.0008, now + duration);
    osc.connect(g);
    g.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.025);
  }

  playPlant() {
    this._tone(260, 0.09, { type: 'triangle', gain: 0.12, slideTo: 360 });
  }

  playWater() {
    this._tone(420, 0.08, { type: 'sine', gain: 0.09, slideTo: 620 });
    this._tone(560, 0.1, { type: 'sine', gain: 0.08, slideTo: 780, delay: 0.05 });
  }

  playHarvest() {
    this._tone(523.25, 0.09, { type: 'triangle', gain: 0.12 });
    this._tone(659.25, 0.11, { type: 'triangle', gain: 0.12, delay: 0.06 });
    this._tone(783.99, 0.14, { type: 'sine', gain: 0.11, delay: 0.11 });
  }

  playSizzle() {
    this._tone(580, 0.08, { type: 'triangle', gain: 0.09, slideTo: 740 });
  }

  playGolden() {
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((n, i) => {
      this._tone(n, 0.16, { type: 'triangle', gain: 0.13, delay: i * 0.06 });
    });
  }

  playCoins() {
    [784, 988, 1175, 1318].forEach((n, i) => {
      this._tone(n, 0.11, { type: 'sine', gain: 0.1, delay: i * 0.045 });
    });
  }

  playPop() {
    this._tone(340, 0.08, { type: 'sine', gain: 0.13, slideTo: 860 });
    this._tone(1046.5, 0.14, { type: 'triangle', gain: 0.11, delay: 0.07 });
  }

  playQuest() {
    [523.25, 698.46, 880, 1046.5].forEach((n, i) => {
      this._tone(n, 0.18, { type: 'triangle', gain: 0.13, delay: i * 0.065 });
    });
  }

  playServe() {
    this._tone(660, 0.1, { type: 'sine', gain: 0.1 });
    this._tone(880, 0.16, { type: 'sine', gain: 0.1, delay: 0.07 });
  }

  playMeow() {
    this._tone(620, 0.14, { type: 'sine', gain: 0.085, slideTo: 820 });
    this._tone(800, 0.12, { type: 'sine', gain: 0.075, slideTo: 580, delay: 0.1 });
  }

  playUpgrade() {
    const notes = [440, 554.37, 659.25, 880];
    notes.forEach((n, i) => {
      this._tone(n, 0.18, { type: 'triangle', gain: 0.12, delay: i * 0.07 });
    });
  }

  playLevelUp() {
    const notes = [523.25, 659.25, 783.99, 1046.5, 1318.5];
    notes.forEach((n, i) => {
      this._tone(n, 0.24, { type: 'triangle', gain: 0.14, delay: i * 0.08 });
    });
  }

  playTab() {
    this._tone(480, 0.06, { type: 'sine', gain: 0.07, slideTo: 540 });
  }
}
