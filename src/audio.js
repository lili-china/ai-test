export class SoundFX {
  constructor() {
    this.enabled = true;
    this.ctx = null;
    this.lastPlay = {};
  }

  unlock() {
    if (!this.enabled) return;
    if (!this.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (AC) this.ctx = new AC();
    }
    if (this.ctx?.state === 'suspended') this.ctx.resume();
  }

  tone(freq, endFreq, duration, type = 'sine', volume = 0.12, delay = 0) {
    if (!this.enabled || !this.ctx) return;
    const now = this.ctx.currentTime + delay;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), now + duration);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(volume, now + Math.min(0.02, duration * 0.2));
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    osc.connect(gain); gain.connect(this.ctx.destination);
    osc.start(now); osc.stop(now + duration + 0.02);
  }

  noise(duration = 0.2, volume = 0.08) {
    if (!this.enabled || !this.ctx) return;
    const len = Math.floor(this.ctx.sampleRate * duration);
    const buffer = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = this.ctx.createBufferSource();
    src.buffer = buffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass'; filter.frequency.value = 900;
    const gain = this.ctx.createGain(); gain.gain.value = volume;
    src.connect(filter); filter.connect(gain); gain.connect(this.ctx.destination);
    src.start();
  }

  play(name) {
    if (!this.enabled) return;
    this.unlock();
    if (!this.ctx) return;
    const now = performance.now();
    if (now - (this.lastPlay[name] || 0) < (name === 'hit' ? 65 : 110)) return;
    this.lastPlay[name] = now;
    switch (name) {
      case 'attack': this.tone(240, 95, 0.11, 'sawtooth', 0.055); break;
      case 'arrow': this.tone(900, 360, 0.13, 'triangle', 0.045); break;
      case 'skill': this.tone(220, 680, 0.24, 'sine', 0.1); this.tone(440, 220, 0.28, 'triangle', 0.06, 0.04); break;
      case 'heavy': this.tone(120, 42, 0.38, 'sawtooth', 0.13); this.noise(0.28, 0.11); break;
      case 'hit': this.noise(0.08, 0.045); this.tone(150, 80, 0.06, 'square', 0.025); break;
      case 'kill': this.tone(330, 660, 0.25, 'triangle', 0.11); this.tone(495, 990, 0.32, 'sine', 0.1, 0.12); break;
      case 'death': this.tone(360, 80, 0.65, 'sawtooth', 0.1); break;
      case 'heal': this.tone(440, 880, 0.4, 'sine', 0.07); this.tone(660, 1100, 0.38, 'sine', 0.05, 0.08); break;
      case 'buy': this.tone(880, 1320, 0.12, 'sine', 0.08); this.tone(1320, 1760, 0.15, 'sine', 0.06, 0.1); break;
      case 'tower': this.tone(180, 45, 0.8, 'sawtooth', 0.14); this.noise(0.6, 0.12); break;
      case 'victory': [523, 659, 784, 1046].forEach((f, i) => this.tone(f, f * 1.01, 0.5, 'triangle', 0.11, i * 0.14)); break;
      case 'defeat': [392, 330, 262, 196].forEach((f, i) => this.tone(f, f * 0.98, 0.55, 'sawtooth', 0.08, i * 0.18)); break;
      case 'click': this.tone(620, 480, 0.06, 'sine', 0.04); break;
    }
  }

  toggle() {
    this.enabled = !this.enabled;
    if (this.enabled) this.unlock();
    return this.enabled;
  }
}
