// All sound is synthesised with WebAudio oscillators: an engine note that
// follows speed, countdown beeps, scrape noise and a little finish fanfare.
// Nothing starts until the player's first key press or click.
export class RaceAudio {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this.engine = null;
    this.engineGain = null;
  }

  ensure() {
    if (this.ctx) { if (this.ctx.state === 'suspended') this.ctx.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    this.ctx = new AC();
    this.engine = this.ctx.createOscillator();
    this.engine.type = 'sawtooth';
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass'; filter.frequency.value = 900;
    this.engineGain = this.ctx.createGain();
    this.engineGain.gain.value = 0;
    this.engine.connect(filter).connect(this.engineGain).connect(this.ctx.destination);
    this.engine.start();
  }

  setEngine(speedRatio, running) {
    if (!this.ctx || !this.engine) return;
    const t = this.ctx.currentTime;
    const rpm = 55 + speedRatio * 190;
    this.engine.frequency.setTargetAtTime(rpm, t, 0.06);
    const vol = this.muted || !running ? 0 : 0.028 + speedRatio * 0.03;
    this.engineGain.gain.setTargetAtTime(vol, t, 0.09);
  }

  beep(freq, seconds, type = 'square', vol = 0.08) {
    if (!this.ctx || this.muted) return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type; osc.frequency.value = freq;
    gain.gain.setValueAtTime(vol, t);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + seconds);
    osc.connect(gain).connect(this.ctx.destination);
    osc.start(t); osc.stop(t + seconds);
  }

  scrape() { this.beep(1400 + Math.random() * 900, 0.09, 'sawtooth', 0.035); }
  bump() { this.beep(90, 0.16, 'sine', 0.16); }
  lap() { this.beep(880, 0.14); setTimeout(() => this.beep(1174, 0.2), 130); }
  fanfare() {
    [523, 659, 784, 1046].forEach((f, i) =>
      setTimeout(() => this.beep(f, 0.34, 'triangle', 0.11), i * 150));
  }
  toggleMute() {
    this.muted = !this.muted;
    if (this.muted) this.setEngine(0, false);
    return this.muted;
  }
}
