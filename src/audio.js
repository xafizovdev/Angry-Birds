/**
 * audio.js — a tiny procedural sound engine built on the Web Audio API.
 *
 * All sounds are synthesised at runtime (oscillators + filtered noise), so the
 * project ships with zero audio files. The context is created lazily on the
 * first user gesture to satisfy browser autoplay policies.
 */
export class AudioEngine {
  constructor() {
    this.ctx = null;
    this.master = null;
    this.muted = false;
  }

  /** Must be called from a user gesture (e.g. the Play button). */
  init() {
    if (this.ctx) return;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    try {
      this.ctx = new AC();
    } catch {
      return;
    }
    this.master = this.ctx.createGain();
    this.master.gain.value = this.muted ? 0 : 0.5;
    this.master.connect(this.ctx.destination);
  }

  setMuted(m) {
    this.muted = m;
    if (this.master) this.master.gain.value = m ? 0 : 0.5;
  }

  _now() {
    return this.ctx.currentTime;
  }

  /** A short tone with an exponential decay envelope. */
  _tone(freq, dur, type = 'sine', gain = 0.3, slideTo = null) {
    if (!this.ctx || this.muted) return;
    const t = this._now();
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
    g.gain.setValueAtTime(gain, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(g).connect(this.master);
    osc.start(t);
    osc.stop(t + dur);
  }

  /** A burst of filtered white noise — used for impacts and explosions. */
  _noise(dur, cutoff = 1200, gain = 0.4) {
    if (!this.ctx || this.muted) return;
    const t = this._now();
    const n = Math.floor(this.ctx.sampleRate * dur);
    const buffer = this.ctx.createBuffer(1, n, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < n; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / n);
    const src = this.ctx.createBufferSource();
    src.buffer = buffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = cutoff;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(gain, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    src.connect(filter).connect(g).connect(this.master);
    src.start(t);
  }

  // ---- game sounds ----
  stretch() {
    this._tone(180, 0.12, 'triangle', 0.15, 240);
  }
  launch() {
    this._tone(520, 0.18, 'square', 0.22, 160);
  }
  hitWood() {
    this._noise(0.12, 900, 0.35);
  }
  hitStone() {
    this._noise(0.1, 500, 0.45);
  }
  hitGlass() {
    this._tone(2200, 0.12, 'triangle', 0.25, 600);
    this._noise(0.08, 4000, 0.2);
  }
  pop() {
    this._tone(420, 0.1, 'square', 0.3, 820);
    this._tone(620, 0.14, 'sine', 0.2, 300);
  }
  explode() {
    this._noise(0.5, 400, 0.6);
    this._tone(90, 0.5, 'sawtooth', 0.35, 40);
  }
  win() {
    [523, 659, 784, 1047].forEach((f, i) =>
      setTimeout(() => this._tone(f, 0.25, 'triangle', 0.25), i * 120),
    );
  }
  fail() {
    this._tone(300, 0.5, 'sawtooth', 0.25, 110);
  }
  click() {
    this._tone(660, 0.06, 'square', 0.18);
  }
}
