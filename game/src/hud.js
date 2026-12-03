// Heads-up display: lap counter, position tower, speed readout and race
// clock, kept in the corners so the interface stays off the road.
import { TOTAL_LAPS } from './track-layout.js';
import { speedKmh } from './car-physics.js';

export function formatTime(seconds) {
  if (!seconds || seconds < 0) return '--:--.-';
  const m = Math.floor(seconds / 60);
  const s = seconds - m * 60;
  return `${m}:${s.toFixed(1).padStart(4, '0')}`;
}

function panel(ctx, x, y, w, h) {
  ctx.fillStyle = 'rgba(10,26,40,0.82)';
  ctx.beginPath(); ctx.roundRect(x, y, w, h, 12); ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.22)'; ctx.lineWidth = 1.5; ctx.stroke();
}

export function drawHud(ctx, race) {
  const player = race.cars[0];
  const place = race.standings.indexOf(player) + 1;

  // Top bar: title, lap counter, clock.
  panel(ctx, 14, 12, 1252, 58);
  ctx.textAlign = 'left';
  ctx.fillStyle = '#ffd23f';
  ctx.font = '900 25px system-ui, sans-serif';
  ctx.fillText('KESTREL BAY GRAND PRIX', 30, 42);
  ctx.fillStyle = '#bfe6ff';
  ctx.font = '700 16px system-ui, sans-serif';
  ctx.fillText(`TIME ${formatTime(race.time)} · BEST LAP ${formatTime(player.bestLap)}`, 30, 63);
  ctx.fillStyle = '#ffffff';
  ctx.font = '900 32px system-ui, sans-serif';
  ctx.textAlign = 'center';
  const lapShown = Math.max(1, Math.min(player.lap, TOTAL_LAPS));
  ctx.fillText(`LAP ${lapShown}/${TOTAL_LAPS}`, 700, 53);
  ctx.textAlign = 'right';
  ctx.fillStyle = '#ffffff';
  ctx.font = '900 30px system-ui, sans-serif';
  ctx.fillText(`P${place} / ${race.cars.length}`, 1250, 51);

  // Position tower down the left edge.
  panel(ctx, 14, 82, 196, 34 + race.cars.length * 30);
  ctx.textAlign = 'left';
  ctx.fillStyle = '#ffd23f';
  ctx.font = '800 15px system-ui, sans-serif';
  ctx.fillText('POSITIONS', 28, 106);
  race.standings.forEach((car, i) => {
    const y = 134 + i * 30;
    if (car === player) {
      ctx.fillStyle = 'rgba(255,210,63,0.22)';
      ctx.beginPath(); ctx.roundRect(20, y - 19, 184, 26, 7); ctx.fill();
    }
    ctx.fillStyle = car.paint;
    ctx.beginPath(); ctx.roundRect(28, y - 14, 20, 15, 4); ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.font = car === player ? '900 16px system-ui, sans-serif' : '700 15px system-ui, sans-serif';
    ctx.fillText(`${i + 1}. ${car.name}`, 56, y);
  });

  // Speed readout, bottom right, big enough to read in a thumbnail.
  panel(ctx, 1042, 676, 224, 110);
  const kmh = speedKmh(player);
  ctx.textAlign = 'right';
  ctx.fillStyle = kmh > 200 ? '#ff9d5c' : '#ffffff';
  ctx.font = '900 58px system-ui, sans-serif';
  ctx.fillText(String(kmh), 1178, 742);
  ctx.font = '800 20px system-ui, sans-serif';
  ctx.fillStyle = '#bfe6ff';
  ctx.fillText('km/h', 1252, 742);
  // Rev bar under the number.
  ctx.fillStyle = 'rgba(255,255,255,0.18)';
  ctx.beginPath(); ctx.roundRect(1058, 754, 192, 12, 6); ctx.fill();
  const rev = Math.min(1, kmh / 240);
  ctx.fillStyle = rev > 0.86 ? '#e63b3b' : '#ffd23f';
  if (rev > 0.01) { ctx.beginPath(); ctx.roundRect(1058, 754, 192 * rev, 12, 6); ctx.fill(); }
  if (player.drifting) {
    ctx.fillStyle = '#ffd23f';
    ctx.font = '900 19px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('DRIFT!', 1154, 700);
  } else if (player.offRoad) {
    ctx.fillStyle = '#ff9d5c';
    ctx.font = '900 19px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('GRAVEL!', 1154, 700);
  }

  // Controls reminder, bottom left, quiet.
  panel(ctx, 14, 724, 430, 62);
  ctx.textAlign = 'left';
  ctx.fillStyle = '#d7e7f5';
  ctx.font = '700 16px system-ui, sans-serif';
  ctx.fillText('WASD / Arrows drive · SPACE handbrake', 28, 750);
  ctx.fillText('P pause · R restart · M mute · click buttons', 28, 774);
}

export function drawCountdown(ctx, race) {
  const lit = race.countdown > 2.4 ? 1 : race.countdown > 1.6 ? 2 : race.countdown > 0.8 ? 3 : race.countdown > 0 ? 4 : 0;
  ctx.fillStyle = 'rgba(8,20,32,0.88)';
  ctx.beginPath(); ctx.roundRect(490, 196, 300, 92, 16); ctx.fill();
  for (let i = 0; i < 4; i++) {
    ctx.beginPath(); ctx.arc(545 + i * 64, 232, 24, 0, Math.PI * 2);
    ctx.fillStyle = race.phase === 'racing' ? '#27b36b' : (i < lit ? '#e63b3b' : '#3a4652');
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.35)'; ctx.lineWidth = 2; ctx.stroke();
  }
  ctx.fillStyle = '#ffffff';
  ctx.font = '900 22px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(race.phase === 'racing' ? 'GO!' : 'ON THE GRID…', 640, 278);
}

export function drawBanner(ctx, text, sub) {
  ctx.fillStyle = 'rgba(8,20,32,0.85)';
  ctx.beginPath(); ctx.roundRect(420, 308, 440, 88, 18); ctx.fill();
  ctx.strokeStyle = '#ffd23f'; ctx.lineWidth = 3; ctx.stroke();
  ctx.fillStyle = '#ffd23f';
  ctx.font = '900 40px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(text, 640, 354);
  ctx.fillStyle = '#ffffff';
  ctx.font = '700 19px system-ui, sans-serif';
  ctx.fillText(sub, 640, 382);
}
