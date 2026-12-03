// Cars drawn from above, each silhouette distinct: the wedge is low and wide,
// the GT is boxy with a big wing, the longtail stretches behind the cabin.
// Drift smoke, gravel dust, scrape sparks and skid marks live here too.
function rounded(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

const SHAPES = {
  gt:       { len: 46, wid: 24, nose: 0.72, cabin: -2, wing: 26 },
  wedge:    { len: 48, wid: 26, nose: 0.42, cabin: -6, wing: 20 },
  longtail: { len: 52, wid: 23, nose: 0.6, cabin: 2, wing: 24 },
};

export function drawCar(ctx, car, isPlayer) {
  const s = SHAPES[car.shape] || SHAPES.gt;
  ctx.save();
  ctx.translate(car.x, car.y);
  // Soft shadow first so the car sits on the road, not in it.
  ctx.fillStyle = 'rgba(0,0,0,0.3)';
  ctx.beginPath(); ctx.ellipse(3, 5, s.len * 0.52, s.wid * 0.58, car.angle, 0, Math.PI * 2); ctx.fill();
  ctx.rotate(car.angle);

  // Wheels, front pair turned with the steering.
  ctx.fillStyle = '#101216';
  for (const [wx, wy, front] of [[14, -s.wid / 2, 1], [14, s.wid / 2, 1], [-15, -s.wid / 2, 0], [-15, s.wid / 2, 0]]) {
    ctx.save(); ctx.translate(wx, wy);
    if (front) ctx.rotate(car.steerVis * 0.42);
    rounded(ctx, -6, -3.4, 12, 6.8, 2.5); ctx.fill();
    ctx.restore();
  }

  // Body: pointed nose, flared rear haunches.
  const L = s.len / 2, W = s.wid / 2;
  ctx.beginPath();
  ctx.moveTo(L, 0);
  ctx.quadraticCurveTo(L * 0.72, -W * s.nose, L * 0.25, -W);
  ctx.lineTo(-L * 0.8, -W);
  ctx.quadraticCurveTo(-L, -W * 0.7, -L, 0);
  ctx.quadraticCurveTo(-L, W * 0.7, -L * 0.8, W);
  ctx.lineTo(L * 0.25, W);
  ctx.quadraticCurveTo(L * 0.72, W * s.nose, L, 0);
  ctx.closePath();
  ctx.fillStyle = car.paint; ctx.fill();
  ctx.lineWidth = 2; ctx.strokeStyle = 'rgba(0,0,0,0.45)'; ctx.stroke();

  // Racing stripe and nose flash in the trim colour.
  ctx.fillStyle = car.trim;
  ctx.fillRect(-L + 3, -3.2, s.len - 12, 6.4);
  ctx.beginPath(); ctx.moveTo(L - 1, 0); ctx.lineTo(L - 13, -6); ctx.lineTo(L - 13, 6);
  ctx.closePath(); ctx.fill();

  // Cabin glass with a sky highlight.
  rounded(ctx, s.cabin - 11, -W * 0.62, 22, W * 1.24, 7);
  const glass = ctx.createLinearGradient(s.cabin - 11, -W, s.cabin + 11, W);
  glass.addColorStop(0, '#bfe6ff'); glass.addColorStop(0.55, '#2c4a63'); glass.addColorStop(1, '#16283a');
  ctx.fillStyle = glass; ctx.fill();
  ctx.strokeStyle = 'rgba(0,0,0,0.5)'; ctx.lineWidth = 1.5; ctx.stroke();

  // Rear wing on two struts.
  ctx.fillStyle = '#1b2129';
  ctx.fillRect(-L - 2, -s.wing / 2, 6, s.wing);
  ctx.fillStyle = car.trim;
  ctx.fillRect(-L - 2, -s.wing / 2, 6, 4);
  ctx.fillRect(-L - 2, s.wing / 2 - 4, 6, 4);

  // Roundel with the car number, readable at screenshot size.
  ctx.beginPath(); ctx.arc(-L * 0.55, 0, 8.5, 0, Math.PI * 2);
  ctx.fillStyle = '#ffffff'; ctx.fill();
  ctx.fillStyle = '#14181d';
  ctx.font = '800 11px system-ui, sans-serif';
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(String(car.number), -L * 0.55, 0.5);
  ctx.textBaseline = 'alphabetic';
  ctx.restore();

  if (isPlayer) {
    // A bouncing marker so the player never loses their own car.
    const bob = Math.sin(performance.now() / 180) * 3;
    ctx.fillStyle = '#ffd23f';
    ctx.strokeStyle = '#173a5e'; ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(car.x, car.y - 30 + bob);
    ctx.lineTo(car.x - 9, car.y - 44 + bob);
    ctx.lineTo(car.x + 9, car.y - 44 + bob);
    ctx.closePath(); ctx.fill(); ctx.stroke();
  }
}

// Short-lived particles: tyre smoke, gravel dust, scrape sparks.
export class Effects {
  constructor() { this.parts = []; this.skids = []; }
  puff(x, y, colour, spread = 26, life = 0.7, size = 7) {
    this.parts.push({
      x, y, vx: (Math.random() - 0.5) * spread, vy: (Math.random() - 0.5) * spread,
      life, maxLife: life, colour, size: size * (0.7 + Math.random() * 0.7),
    });
    if (this.parts.length > 420) this.parts.splice(0, this.parts.length - 420);
  }
  sparks(x, y, angle) {
    for (let i = 0; i < 9; i++) {
      const a = angle + Math.PI + (Math.random() - 0.5) * 1.5;
      const v = 90 + Math.random() * 170;
      this.parts.push({
        x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v,
        life: 0.32, maxLife: 0.32, colour: '#ffcf4d', size: 2.4, spark: true,
      });
    }
  }
  skid(x, y, angle) {
    this.skids.push({ x, y, angle, life: 5 });
    if (this.skids.length > 700) this.skids.splice(0, this.skids.length - 700);
  }
  update(dt) {
    for (const p of this.parts) { p.x += p.vx * dt; p.y += p.vy * dt; p.life -= dt; }
    this.parts = this.parts.filter((p) => p.life > 0);
    for (const s of this.skids) s.life -= dt;
    this.skids = this.skids.filter((s) => s.life > 0);
  }
  draw(ctx) {
    for (const s of this.skids) {
      ctx.save(); ctx.translate(s.x, s.y); ctx.rotate(s.angle);
      ctx.fillStyle = `rgba(18,18,20,${Math.min(0.5, s.life * 0.16)})`;
      ctx.fillRect(-7, -9, 14, 4); ctx.fillRect(-7, 5, 14, 4);
      ctx.restore();
    }
    for (const p of this.parts) {
      const t = p.life / p.maxLife;
      ctx.globalAlpha = p.spark ? t : t * 0.42;
      ctx.fillStyle = p.colour;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.spark ? p.size : p.size * (1.7 - t), 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }
}
