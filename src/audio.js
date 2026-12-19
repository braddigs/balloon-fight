// Web Audio API 2A03-inspired 8-bit chiptune synthesizer

export class ChiptuneAudio {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this.bgmTimer = null;
    this.bgmStep = 0;
    this.isBossTheme = false;
  }

  ensureContext() {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return false;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return true;
  }

  toggleMute() {
    this.muted = !this.muted;
    return this.muted;
  }

  playTone(freq, duration, type = 'square', gainVal = 0.08, slideTo = null) {
    if (this.muted || !this.ensureContext()) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (slideTo !== null) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), now + duration);
    }
    gain.gain.setValueAtTime(gainVal, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + duration);
  }

  playNoise(duration, gainVal = 0.08) {
    if (this.muted || !this.ensureContext()) return;
    const bufferSize = Math.floor(this.ctx.sampleRate * duration);
    const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    const noise = this.ctx.createBufferSource();
    noise.buffer = buffer;
    const gain = this.ctx.createGain();
    const now = this.ctx.currentTime;
    gain.gain.setValueAtTime(gainVal, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
    noise.connect(gain);
    gain.connect(this.ctx.destination);
    noise.start(now);
  }

  sfxFlap() {
    this.playTone(210, 0.06, 'square', 0.05, 390);
  }

  sfxPop() {
    this.playNoise(0.09, 0.12);
    this.playTone(460, 0.07, 'square', 0.06, 120);
  }

  sfxSplash() {
    this.playNoise(0.18, 0.1);
    this.playTone(180, 0.14, 'triangle', 0.07, 80);
  }

  sfxFish() {
    this.playTone(130, 0.22, 'sawtooth', 0.09, 65);
    this.playNoise(0.12, 0.09);
  }

  sfxPowerup() {
    const notes = [523, 659, 784, 1046];
    notes.forEach((n, idx) => {
      setTimeout(() => this.playTone(n, 0.07, 'square', 0.06), idx * 55);
    });
  }

  sfxCheckpoint() {
    const notes = [440, 554, 659, 880];
    notes.forEach((n, idx) => {
      setTimeout(() => this.playTone(n, 0.09, 'triangle', 0.09), idx * 70);
    });
  }

  sfxShockwave() {
    this.playNoise(0.25, 0.14);
    this.playTone(880, 0.22, 'square', 0.08, 110);
  }

  sfxBossHit() {
    this.playNoise(0.14, 0.13);
    this.playTone(220, 0.15, 'sawtooth', 0.09, 90);
  }

  sfxCrumble() {
    this.playNoise(0.16, 0.11);
    this.playTone(140, 0.14, 'triangle', 0.08, 55);
  }

  sfxGameOver() {
    this.stopBGM();
    const notes = [392, 370, 349, 330, 261];
    notes.forEach((n, idx) => {
      setTimeout(() => this.playTone(n, 0.18, 'triangle', 0.09), idx * 160);
    });
  }

  sfxVictory() {
    this.stopBGM();
    const notes = [523, 659, 784, 659, 784, 1046];
    notes.forEach((n, idx) => {
      setTimeout(() => this.playTone(n, 0.14, 'square', 0.07), idx * 120);
    });
  }

  startBGM(bossMode = false) {
    this.isBossTheme = bossMode;
    if (this.bgmTimer) return;
    this.ensureContext();
    const stepMs = 155;
    // Classic 16-step NES-style arpeggio + bassline
    const normalLead = [523, 659, 784, 659, 587, 698, 880, 698, 523, 659, 784, 1046, 880, 784, 659, 587];
    const normalBass = [131, 131, 196, 131, 147, 147, 220, 147, 131, 131, 196, 131, 165, 196, 220, 196];
    const bossLead = [440, 523, 622, 523, 440, 622, 698, 622, 466, 554, 698, 554, 440, 392, 349, 330];
    const bossBass = [110, 110, 165, 110, 110, 110, 175, 110, 117, 117, 175, 117, 110, 98, 87, 82];

    this.bgmTimer = setInterval(() => {
      if (this.muted || !this.ctx || this.ctx.state !== 'running') return;
      const idx = this.bgmStep % 16;
      const lead = this.isBossTheme ? bossLead[idx] : normalLead[idx];
      const bass = this.isBossTheme ? bossBass[idx] : normalBass[idx];
      if (idx % 2 === 0) {
        this.playTone(lead, 0.09, 'square', 0.025);
      }
      this.playTone(bass, 0.12, 'triangle', 0.045);
      this.bgmStep++;
    }, stepMs);
  }

  setBossTheme(enabled) {
    this.isBossTheme = enabled;
  }

  stopBGM() {
    if (this.bgmTimer) {
      clearInterval(this.bgmTimer);
      this.bgmTimer = null;
    }
  }
}
