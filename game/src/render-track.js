// The circuit picture: mown grass, gravel runoff, red-and-white kerbs, the
// checkered finish line and the harbour scenery, painted once to an offscreen
// canvas and blitted each frame so the race itself stays cheap to draw.
import { SAMPLES, ROAD_HALF, RUNOFF, WORLD, CORNER_NAMES, roadPoint } from './track-layout.js';

function seeded(seed) {
  let s = seed;
  return () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; };
}

function strokeRoad(ctx, width, style, dash) {
  ctx.beginPath();
  SAMPLES.forEach((p, i) => (i === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y)));
  ctx.closePath();
  ctx.lineWidth = width;
  ctx.strokeStyle = style;
  ctx.lineJoin = 'round';
  ctx.setLineDash(dash || []);
  ctx.stroke();
  ctx.setLineDash([]);
}

function paintGrass(ctx) {
  ctx.fillStyle = '#3f9e4d';
  ctx.fillRect(0, 0, WORLD.width, WORLD.height);
  for (let x = 0; x < WORLD.width; x += 96) {
    ctx.fillStyle = (x / 96) % 2 ? 'rgba(255,255,255,0.055)' : 'rgba(0,60,20,0.07)';
    ctx.fillRect(x, 0, 96, WORLD.height);
  }
  // Infield lake with a pale shore.
  ctx.beginPath();
  ctx.ellipse(560, 415, 215, 118, -0.12, 0, Math.PI * 2);
  ctx.fillStyle = '#e8d9a8'; ctx.fill();
  ctx.beginPath();
  ctx.ellipse(560, 415, 198, 103, -0.12, 0, Math.PI * 2);
  const water = ctx.createLinearGradient(380, 320, 740, 520);
  water.addColorStop(0, '#3fa7d6'); water.addColorStop(1, '#1d6fa8');
  ctx.fillStyle = water; ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.5)'; ctx.lineWidth = 3;
  for (const [x, y, w] of [[470, 385, 70], [585, 440, 90], [640, 375, 55]]) {
    ctx.beginPath(); ctx.moveTo(x, y); ctx.quadraticCurveTo(x + w / 2, y - 9, x + w, y); ctx.stroke();
  }
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  ctx.font = '700 17px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('KESTREL BAY', 560, 422);
}

function paintTreesAndStands(ctx) {
  const rand = seeded(20261202);
  for (let i = 0; i < 130; i++) {
    const x = 24 + rand() * (WORLD.width - 48);
    const y = 96 + rand() * (WORLD.height - 130);
    let clear = true;
    for (let k = 0; k < SAMPLES.length; k += 6) {
      const p = SAMPLES[k];
      if ((p.x - x) ** 2 + (p.y - y) ** 2 < 92 ** 2) { clear = false; break; }
    }
    if (!clear || ((x - 560) / 235) ** 2 + ((y - 415) / 135) ** 2 < 1) continue;
    const r = 9 + rand() * 10;
    ctx.fillStyle = 'rgba(0,0,0,0.18)';
    ctx.beginPath(); ctx.ellipse(x + 3, y + 4, r, r * 0.7, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = rand() > 0.5 ? '#1e6b34' : '#2a7d3f';
    ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.16)';
    ctx.beginPath(); ctx.arc(x - r * 0.3, y - r * 0.3, r * 0.45, 0, Math.PI * 2); ctx.fill();
  }
  // Grandstand opposite the finish line, striped roof and dotted crowd.
  ctx.save();
  ctx.translate(680, 764);
  ctx.fillStyle = '#274b73'; ctx.fillRect(-120, -18, 240, 30);
  for (let i = 0; i < 12; i++) {
    ctx.fillStyle = i % 2 ? '#f4f6f8' : '#e63b3b';
    ctx.fillRect(-120 + i * 20, -28, 20, 11);
  }
  const crowd = seeded(77);
  for (let i = 0; i < 180; i++) {
    ctx.fillStyle = ['#ffd23f', '#ffffff', '#7fd4ff', '#ff9d9d'][i % 4];
    ctx.fillRect(-114 + crowd() * 228, -12 + crowd() * 20, 3, 3);
  }
  ctx.restore();
}

function paintFinishLine(ctx) {
  const s = SAMPLES[0];
  ctx.save();
  ctx.translate(s.x, s.y);
  ctx.rotate(s.angle);
  const rows = 8, cols = 2, cell = (ROAD_HALF * 2) / rows;
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      ctx.fillStyle = (r + c) % 2 ? '#14181d' : '#ffffff';
      ctx.fillRect(-cell * 0.8 + c * cell * 0.8, -ROAD_HALF + r * cell, cell * 0.8, cell);
    }
  }
  ctx.restore();
  // Start gantry: two posts and a banner the field drives under.
  const left = roadPoint(0, 0, -ROAD_HALF - 16);
  const right = roadPoint(0, 0, ROAD_HALF + 16);
  ctx.strokeStyle = '#22303e'; ctx.lineWidth = 7;
  ctx.beginPath(); ctx.moveTo(left.x, left.y); ctx.lineTo(right.x, right.y); ctx.stroke();
  ctx.fillStyle = '#173a5e';
  ctx.fillRect(s.x - 92, s.y - ROAD_HALF - 34, 184, 26);
  ctx.fillStyle = '#ffd23f';
  ctx.font = '800 16px system-ui, sans-serif'; ctx.textAlign = 'center';
  ctx.fillText('START · FINISH', s.x, s.y - ROAD_HALF - 16);
}

function paintGridAndBoards(ctx) {
  ctx.strokeStyle = 'rgba(255,255,255,0.75)'; ctx.lineWidth = 3;
  for (let slot = 0; slot < 6; slot++) {
    const p = roadPoint(0, -14 - Math.floor(slot / 2) * 15, slot % 2 ? 22 : -22);
    ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.angle);
    ctx.strokeRect(-24, -15, 48, 30);
    ctx.restore();
  }
  // Braking boards before the three named corners.
  ctx.font = '800 13px system-ui, sans-serif'; ctx.textAlign = 'center';
  for (const corner of CORNER_NAMES) {
    const p = roadPoint(corner.at, -46, -ROAD_HALF - 22);
    ctx.fillStyle = '#ffffff'; ctx.fillRect(p.x - 34, p.y - 11, 68, 22);
    ctx.fillStyle = '#c22f2f'; ctx.fillText('BRAKE', p.x, p.y + 4);
    const sign = roadPoint(corner.at, 6, ROAD_HALF + 30);
    ctx.fillStyle = 'rgba(10,30,45,0.82)';
    const w = ctx.measureText(corner.label).width + 18;
    ctx.fillRect(sign.x - w / 2, sign.y - 12, w, 24);
    ctx.fillStyle = '#ffffff'; ctx.fillText(corner.label, sign.x, sign.y + 4);
  }
  // Direction chevrons on the asphalt.
  ctx.fillStyle = 'rgba(255,255,255,0.4)';
  for (let i = 30; i < SAMPLES.length; i += 52) {
    const p = SAMPLES[i];
    ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.angle);
    ctx.beginPath(); ctx.moveTo(14, 0); ctx.lineTo(-8, -11); ctx.lineTo(-2, 0); ctx.lineTo(-8, 11);
    ctx.closePath(); ctx.fill(); ctx.restore();
  }
}

export function buildTrackCanvas() {
  const c = document.createElement('canvas');
  c.width = WORLD.width; c.height = WORLD.height;
  const ctx = c.getContext('2d');
  paintGrass(ctx);
  strokeRoad(ctx, (ROAD_HALF + RUNOFF) * 2, '#d9c08a');            // gravel
  strokeRoad(ctx, (ROAD_HALF + 9) * 2, '#f4f6f8');                 // kerb base
  strokeRoad(ctx, (ROAD_HALF + 9) * 2, '#d63a35', [26, 26]);       // kerb red
  strokeRoad(ctx, ROAD_HALF * 2, '#333a42');                       // asphalt
  strokeRoad(ctx, ROAD_HALF * 2 - 14, '#3a424c');                  // worn centre
  strokeRoad(ctx, 4, 'rgba(255,255,255,0.55)', [22, 30]);          // centre dashes
  paintTreesAndStands(ctx);
  paintGridAndBoards(ctx);
  paintFinishLine(ctx);
  return c;
}
