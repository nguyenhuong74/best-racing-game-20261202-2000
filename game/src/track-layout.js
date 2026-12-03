// Kestrel Bay circuit: one closed centreline, sampled once and shared by
// physics, opponent steering, lap timing and every renderer.
export const WORLD = { width: 1280, height: 800 };
export const ROAD_HALF = 46;          // asphalt half-width in world pixels
export const RUNOFF = 30;             // gravel band before the barrier bites
export const TOTAL_LAPS = 3;

// Control points run clockwise from the start straight (bottom, heading east):
// a fast run to the harbour hairpin, the cliff esses across the top, then the
// lighthouse loop down the left side and back onto the straight.
const CONTROL = [
  [430, 688], [650, 688], [860, 682], [1020, 650], [1122, 575],
  [1116, 468], [1028, 402], [1088, 298], [1042, 194], [906, 140],
  [762, 186], [622, 130], [472, 166], [352, 114], [216, 150],
  [140, 246], [206, 342], [150, 452], [186, 566], [286, 650],
];

function catmull(p0, p1, p2, p3, t) {
  const t2 = t * t, t3 = t2 * t;
  return [
    0.5 * (2 * p1[0] + (-p0[0] + p2[0]) * t + (2 * p0[0] - 5 * p1[0] + 4 * p2[0] - p3[0]) * t2 + (-p0[0] + 3 * p1[0] - 3 * p2[0] + p3[0]) * t3),
    0.5 * (2 * p1[1] + (-p0[1] + p2[1]) * t + (2 * p0[1] - 5 * p1[1] + 4 * p2[1] - p3[1]) * t2 + (-p0[1] + 3 * p1[1] - 3 * p2[1] + p3[1]) * t3),
  ];
}

function buildSamples() {
  const pts = [];
  const n = CONTROL.length;
  const per = 26;
  for (let i = 0; i < n; i++) {
    const p0 = CONTROL[(i + n - 1) % n], p1 = CONTROL[i];
    const p2 = CONTROL[(i + 1) % n], p3 = CONTROL[(i + 2) % n];
    for (let j = 0; j < per; j++) pts.push(catmull(p0, p1, p2, p3, j / per));
  }
  return pts.map(([x, y], i) => {
    const [nx, ny] = pts[(i + 1) % pts.length];
    const [px, py] = pts[(i + pts.length - 1) % pts.length];
    const dx = nx - px, dy = ny - py;
    const len = Math.hypot(dx, dy) || 1;
    return { x, y, tx: dx / len, ty: dy / len, angle: Math.atan2(dy, dx) };
  });
}

export const SAMPLES = buildSamples();
export const SAMPLE_COUNT = SAMPLES.length;

// Signed curvature ahead of a sample: how sharply the road bends, used by the
// opponents (and the braking boards) to judge corner speed.
export function bendAhead(index, span = 34) {
  const start = Math.floor(index);
  const a = SAMPLES[((start % SAMPLE_COUNT) + SAMPLE_COUNT) % SAMPLE_COUNT];
  const b = SAMPLES[(((start + span) % SAMPLE_COUNT) + SAMPLE_COUNT) % SAMPLE_COUNT];
  let d = b.angle - a.angle;
  while (d > Math.PI) d -= Math.PI * 2;
  while (d < -Math.PI) d += Math.PI * 2;
  return d;
}

// Nearest centreline sample to a point, searching a window around the car's
// last known sample so progress can never teleport across the infield.
export function nearestSample(x, y, hint) {
  let best = hint, bestD = Infinity;
  for (let k = -70; k <= 70; k++) {
    const i = (((hint + k) % SAMPLE_COUNT) + SAMPLE_COUNT) % SAMPLE_COUNT;
    const s = SAMPLES[i];
    const d = (s.x - x) * (s.x - x) + (s.y - y) * (s.y - y);
    if (d < bestD) { bestD = d; best = i; }
  }
  const s = SAMPLES[best];
  // Signed lateral offset: positive is right of the direction of travel,
  // matching roadPoint's sideways shift.
  const lateral = (x - s.x) * -s.ty + (y - s.y) * s.tx;
  return { index: best, dist: Math.sqrt(bestD), lateral };
}

// A point on the road `ahead` samples past `index`, shifted sideways.
export function roadPoint(index, ahead, lateral = 0) {
  const i = (((index + ahead) % SAMPLE_COUNT) + SAMPLE_COUNT) % SAMPLE_COUNT;
  const s = SAMPLES[i];
  return { x: s.x - s.ty * lateral, y: s.y + s.tx * lateral, angle: s.angle, index: i };
}

// Grid slots behind the finish line: two staggered columns.
export function gridSlot(slot) {
  const row = Math.floor(slot / 2);
  const side = slot % 2 === 0 ? -22 : 22;
  return roadPoint(0, -14 - row * 15, side);
}

export const CORNER_NAMES = [
  { at: 118, label: 'HARBOUR HAIRPIN' },
  { at: 238, label: 'CLIFF ESSES' },
  { at: 392, label: 'LIGHTHOUSE LOOP' },
];
