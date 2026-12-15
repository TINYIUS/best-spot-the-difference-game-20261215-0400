// Generated sound only — no audio files. A tiny WebAudio synth for the
// clicks, chimes and fanfares of Double Take. The context is created on the
// first user gesture, as browsers require; until then every call is a no-op.

export class Sfx {
  constructor() {
    this.ctx = null;
    this.muted = false;
  }

  /** Create/resume the context. Call from any click or key press. */
  ensure() {
    if (!this.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      this.ctx = new AC();
      this.master = this.ctx.createGain();
      this.master.gain.value = 0.5;
      this.master.connect(this.ctx.destination);
    }
    if (this.ctx.state === 'suspended') this.ctx.resume();
  }

  tone(freq, { dur = 0.15, type = 'sine', gain = 0.2, delay = 0, slide = 0 } = {}) {
    if (!this.ctx || this.muted) return;
    const t0 = this.ctx.currentTime + delay;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (slide) osc.frequency.exponentialRampToValueAtTime(Math.max(40, freq + slide), t0 + dur);
    g.gain.setValueAtTime(0, t0);
    g.gain.linearRampToValueAtTime(gain, t0 + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(g).connect(this.master);
    osc.start(t0);
    osc.stop(t0 + dur + 0.05);
  }

  click() { this.tone(660, { dur: 0.07, type: 'triangle', gain: 0.12 }); }

  /** A bright two-note chime; pitch climbs as more differences are found. */
  found(step = 0, swift = false) {
    const base = 523.25 * Math.pow(2, Math.min(step, 10) / 12);
    this.tone(base, { dur: 0.16, type: 'triangle', gain: 0.22 });
    this.tone(base * 1.5, { dur: 0.24, type: 'triangle', gain: 0.2, delay: 0.07 });
    this.tone(base * 2, { dur: 0.3, gain: 0.1, delay: 0.14 });
    if (swift) { // sparkle arpeggio on top for a swift find
      [2.5, 3, 4].forEach((m, i) =>
        this.tone(base * m, { dur: 0.22, gain: 0.09, delay: 0.16 + i * 0.055 }));
    }
  }

  wrong() {
    this.tone(196, { dur: 0.22, type: 'sawtooth', gain: 0.1, slide: -70 });
    this.tone(147, { dur: 0.26, type: 'sawtooth', gain: 0.08, delay: 0.05, slide: -40 });
  }

  hint() {
    this.tone(1174.66, { dur: 0.18, gain: 0.14 });
    this.tone(1567.98, { dur: 0.26, gain: 0.12, delay: 0.1 });
  }

  levelDone() {
    [523.25, 659.25, 783.99, 1046.5].forEach((f, i) =>
      this.tone(f, { dur: 0.32, type: 'triangle', gain: 0.2, delay: i * 0.11 }));
  }

  win() {
    [523.25, 659.25, 783.99, 1046.5, 783.99, 1046.5, 1318.5].forEach((f, i) =>
      this.tone(f, { dur: 0.4, type: 'triangle', gain: 0.2, delay: i * 0.14 }));
    this.tone(261.63, { dur: 1.1, gain: 0.1, delay: 0.1 });
    this.tone(392, { dur: 1.1, gain: 0.08, delay: 0.1 });
  }
}
