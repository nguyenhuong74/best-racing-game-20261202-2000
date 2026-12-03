// Entry point: wires input, audio, simulation and rendering together, runs
// the fixed-step race loop, and paints menu / pause / results overlays.
import { WORLD } from './track-layout.js';
import { Race, applyShotPose } from './race-state.js';
import { buildTrackCanvas } from './render-track.js';
import { drawCar, Effects } from './render-cars.js';
import { drawHud, drawCountdown, drawBanner, formatTime } from './hud.js';
import { Input } from './input.js';
import { RaceAudio } from './audio.js';
import { speedKmh } from './car-physics.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
canvas.width = WORLD.width;
canvas.height = WORLD.height;

const race = new Race();
const input = new Input(canvas);
const audio = new RaceAudio();
const effects = new Effects();
const trackCanvas = buildTrackCanvas();

const shot = new URLSearchParams(location.search).get('shot');
if (shot) {
  document.body.classList.add('shot');
  applyShotPose(race, shot);
  // Seed the frame with the traces a real lap leaves: skid marks through the
  // last corner, tyre smoke on the drifting car, dust on the gravel.
  for (const car of race.cars) {
    for (let k = 1; k <= 7; k++) {
      effects.skid(car.x - Math.cos(car.angle) * k * 13, car.y - Math.sin(car.angle) * k * 13, car.angle);
    }
    if (car.drifting) {
      for (let k = 0; k < 16; k++) {
        effects.puff(car.x - Math.cos(car.angle) * (14 + k * 3), car.y - Math.sin(car.angle) * (14 + k * 3) + (k % 3 - 1) * 6, '#e8e8e8', 12, 0.9, 8);
      }
    }
  }
}

const buttons = {
  start: document.getElementById('btn-start'),
  pause: document.getElementById('btn-pause'),
  restart: document.getElementById('btn-restart'),
  mute: document.getElementById('btn-mute'),
};
function refreshButtons() {
  buttons.start.textContent = race.phase === 'finished' ? 'Race again' : 'Start race';
  buttons.pause.textContent = race.phase === 'paused' ? 'Resume' : 'Pause';
  buttons.mute.textContent = audio.muted ? 'Unmute' : 'Mute';
}
buttons.start.addEventListener('click', () => { audio.ensure(); race.startCountdown(); refreshButtons(); });
buttons.restart.addEventListener('click', () => { audio.ensure(); race.startCountdown(); refreshButtons(); });
buttons.pause.addEventListener('click', () => togglePause());
buttons.mute.addEventListener('click', () => { audio.ensure(); audio.toggleMute(); refreshButtons(); });

function togglePause() {
  if (race.phase === 'racing') race.phase = 'paused';
  else if (race.phase === 'paused') race.phase = 'racing';
  refreshButtons();
}

function handleEvents(events) {
  for (const e of events) {
    if (e.type === 'beep') audio.beep(440, 0.16);
    if (e.type === 'go') audio.beep(880, 0.4);
    if (e.type === 'scrape') { audio.scrape(); effects.sparks(e.car.x, e.car.y, e.car.angle); }
    if (e.type === 'bump') audio.bump();
    if (e.type === 'lap' && e.car === race.cars[0]) audio.lap();
    if (e.type === 'finish' && e.car === race.cars[0]) { audio.fanfare(); refreshButtons(); }
  }
}

function emitTraces(dt) {
  for (const car of race.cars) {
    const speed = Math.hypot(car.vx, car.vy);
    if (speed < 60) continue;
    const bx = car.x - Math.cos(car.angle) * 16;
    const by = car.y - Math.sin(car.angle) * 16;
    if (car.drifting) {
      effects.skid(bx, by, car.angle);
      if (Math.random() < 0.75) effects.puff(bx, by, '#e8e8e8', 18, 0.65, 7);
    } else if (car.offRoad) {
      if (Math.random() < 0.8) effects.puff(bx, by, '#d9c08a', 34, 0.8, 8);
    } else if (speed > 240 && Math.random() < 0.22) {
      effects.puff(bx, by, 'rgba(255,255,255,0.8)', 8, 0.4, 4);
    }
  }
  void dt;
}

function drawMenu() {
  ctx.fillStyle = 'rgba(8,20,32,0.78)';
  ctx.beginPath(); ctx.roundRect(330, 218, 620, 330, 22); ctx.fill();
  ctx.strokeStyle = '#ffd23f'; ctx.lineWidth = 3; ctx.stroke();
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd23f';
  ctx.font = '900 52px system-ui, sans-serif';
  ctx.fillText('KESTREL BAY', 640, 292);
  ctx.fillStyle = '#ffffff';
  ctx.font = '900 34px system-ui, sans-serif';
  ctx.fillText('GRAND PRIX', 640, 336);
  ctx.font = '700 20px system-ui, sans-serif';
  ctx.fillStyle = '#d7e7f5';
  ctx.fillText('3 laps · 6 cars · harbour hairpin, cliff esses, lighthouse loop', 640, 382);
  ctx.fillText('Brake early for the hairpin — gravel is slow, kerbs are kind.', 640, 414);
  ctx.fillText('WASD / arrows drive · SPACE handbrake drift', 640, 456);
  ctx.fillStyle = '#ffd23f';
  ctx.font = '900 24px system-ui, sans-serif';
  ctx.fillText('Press ENTER or click Start race', 640, 508);
}

function drawResults() {
  const place = race.playerPlace();
  ctx.fillStyle = 'rgba(8,20,32,0.88)';
  ctx.beginPath(); ctx.roundRect(390, 196, 500, 386, 22); ctx.fill();
  ctx.strokeStyle = '#ffd23f'; ctx.lineWidth = 3; ctx.stroke();
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd23f';
  ctx.font = '900 46px system-ui, sans-serif';
  ctx.fillText(place === 1 ? 'YOU WIN!' : `FINISHED P${place}`, 640, 262);
  ctx.fillStyle = '#ffffff';
  ctx.font = '700 20px system-ui, sans-serif';
  ctx.fillText(`Race time ${formatTime(race.cars[0].finishTime)} · best lap ${formatTime(race.cars[0].bestLap)}`, 640, 296);
  race.standings.forEach((car, i) => {
    const y = 340 + i * 36;
    ctx.fillStyle = car.paint;
    ctx.beginPath(); ctx.roundRect(452, y - 17, 26, 19, 5); ctx.fill();
    ctx.fillStyle = car === race.cars[0] ? '#ffd23f' : '#ffffff';
    ctx.font = car === race.cars[0] ? '900 21px system-ui, sans-serif' : '700 20px system-ui, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(`${i + 1}. ${car.name}`, 492, y);
    ctx.textAlign = 'right';
    ctx.fillText(car.finished ? formatTime(car.finishTime) : `best ${formatTime(car.bestLap)}`, 848, y);
    ctx.textAlign = 'center';
  });
  ctx.fillStyle = '#d7e7f5';
  ctx.font = '700 19px system-ui, sans-serif';
  ctx.fillText('Press R or click Race again', 640, 562);
}

function render() {
  ctx.drawImage(trackCanvas, 0, 0);
  effects.draw(ctx);
  // Draw in standings order reversed so the leader sits on top in a pack.
  const order = [...race.cars].sort((a, b) => a.progress - b.progress);
  for (const car of order) drawCar(ctx, car, car === race.cars[0]);
  drawHud(ctx, race);
  if (race.phase === 'countdown' || (shot === 'start')) drawCountdown(ctx, race);
  if (race.phase === 'racing' && race.banner && race.time < race.bannerUntil) {
    drawBanner(ctx, race.banner, race.banner === 'FINAL LAP!' ? 'One lap to the checkered flag' : 'Hold your line');
  }
  if (race.phase === 'menu') drawMenu();
  if (race.phase === 'paused') drawBanner(ctx, 'PAUSED', 'Press P to resume');
  if (race.phase === 'finished') drawResults();
}

let last = performance.now();
let accumulator = 0;
function frame(now) {
  requestAnimationFrame(frame);
  const dt = Math.min(0.1, (now - last) / 1000);
  last = now;
  if (shot) { render(); return; }

  for (const action of input.takeActions()) {
    if (action === 'pause') togglePause();
    if (action === 'restart') { audio.ensure(); race.startCountdown(); refreshButtons(); }
    if (action === 'mute') { audio.ensure(); audio.toggleMute(); refreshButtons(); }
    if (action === 'confirm') {
      audio.ensure();
      if (race.phase === 'menu' || race.phase === 'finished') { race.startCountdown(); refreshButtons(); }
    }
  }

  accumulator += dt;
  const step = 1 / 120;
  const events = [];
  while (accumulator >= step) {
    race.update(step, input.playerControls(), events);
    accumulator -= step;
  }
  handleEvents(events);
  if (race.phase === 'racing') emitTraces(dt);
  effects.update(dt);
  audio.setEngine(Math.min(1, speedKmh(race.cars[0]) / 240), race.phase === 'racing');
  render();
}
refreshButtons();
requestAnimationFrame(frame);
