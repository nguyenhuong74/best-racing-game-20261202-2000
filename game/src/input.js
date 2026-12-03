// Keyboard and mouse input. Keys drive the car; the on-screen buttons mirror
// them for mouse players, and one-shot keys (pause, restart, mute) are queued
// as actions the race state consumes once.
export class Input {
  constructor(canvas) {
    this.keys = new Set();
    this.actions = [];
    this.mouseSteer = 0;
    this.mouseThrottle = false;
    window.addEventListener('keydown', (e) => {
      const k = e.key.toLowerCase();
      if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(k)) e.preventDefault();
      if (!e.repeat) {
        if (k === 'p' || k === 'escape') this.actions.push('pause');
        if (k === 'r') this.actions.push('restart');
        if (k === 'm') this.actions.push('mute');
        if (k === 'enter') this.actions.push('confirm');
      }
      this.keys.add(k);
    });
    window.addEventListener('keyup', (e) => this.keys.delete(e.key.toLowerCase()));
    window.addEventListener('blur', () => this.keys.clear());

    // Hold the mouse on the left or right half of the track to steer toward
    // it, with the button held down as the throttle.
    const toWorld = (e) => {
      const r = canvas.getBoundingClientRect();
      return { x: (e.clientX - r.left) / r.width, y: (e.clientY - r.top) / r.height };
    };
    canvas.addEventListener('pointerdown', (e) => {
      const p = toWorld(e);
      this.mouseThrottle = true;
      this.mouseSteer = p.x < 0.42 ? -1 : p.x > 0.58 ? 1 : 0;
      this.actions.push('confirm');
    });
    canvas.addEventListener('pointermove', (e) => {
      if (!this.mouseThrottle) return;
      const p = toWorld(e);
      this.mouseSteer = p.x < 0.42 ? -1 : p.x > 0.58 ? 1 : 0;
    });
    const release = () => { this.mouseThrottle = false; this.mouseSteer = 0; };
    canvas.addEventListener('pointerup', release);
    canvas.addEventListener('pointerleave', release);
  }

  playerControls() {
    const k = this.keys;
    const steer = (k.has('a') || k.has('arrowleft') ? -1 : 0)
      + (k.has('d') || k.has('arrowright') ? 1 : 0)
      + this.mouseSteer;
    return {
      throttle: k.has('w') || k.has('arrowup') || this.mouseThrottle,
      brake: k.has('s') || k.has('arrowdown'),
      steer: Math.max(-1, Math.min(1, steer)),
      handbrake: k.has(' '),
    };
  }

  takeActions() {
    const out = this.actions;
    this.actions = [];
    return out;
  }
}
