// Arcade car model: velocity is split into forward and sideways parts every
// step, so grip, drift and gravel all fall out of one small simulation.
import { ROAD_HALF, RUNOFF, SAMPLES, SAMPLE_COUNT, nearestSample } from './track-layout.js';

export const TOP_SPEED = 330;         // world px/s, shown as ~238 km/h
export const KMH_PER_PX = 0.72;

export function makeCar(spec, slot) {
  return {
    name: spec.name, number: spec.number, paint: spec.paint,
    trim: spec.trim, shape: spec.shape, skill: spec.skill,
    x: 0, y: 0, angle: 0, vx: 0, vy: 0, steerVis: 0,
    sample: 0, lateral: 0, offRoad: false, drifting: false,
    lap: 1, progress: 0, lapStart: 0, lastLap: 0, bestLap: 0,
    finished: false, finishTime: 0, slot, scrape: 0, wheelSpin: 0,
  };
}

export function placeOnGrid(car, point) {
  car.x = point.x; car.y = point.y; car.angle = point.angle;
  car.vx = 0; car.vy = 0; car.sample = point.index;
  // Lap 0 on the grid: crossing the line starts lap 1, so three full laps
  // are driven before lap 4 ends the race.
  car.lap = 0; car.progress = point.index - SAMPLE_COUNT; car.finished = false;
  car.lastLap = 0; car.bestLap = 0; car.lapStart = 0;
}

// controls: { throttle, brake, steer (-1..1), handbrake }
export function stepCar(car, controls, dt, raceTime, events) {
  const fx = Math.cos(car.angle), fy = Math.sin(car.angle);
  let fwd = car.vx * fx + car.vy * fy;
  let side = car.vx * -fy + car.vy * fx;

  const near = nearestSample(car.x, car.y, car.sample);
  const wrapped = near.index - car.sample;
  car.sample = near.index;
  car.lateral = near.lateral;
  car.offRoad = near.dist > ROAD_HALF;
  if (wrapped < -260) {                       // crossed the line forwards
    car.lap += 1;
    if (raceTime > 0 && car.lapStart > 0) {
      car.lastLap = raceTime - car.lapStart;
      if (!car.bestLap || car.lastLap < car.bestLap) car.bestLap = car.lastLap;
    }
    car.lapStart = raceTime;
    events.push({ type: 'lap', car });
  } else if (wrapped > 260) {
    car.lap = Math.max(0, car.lap - 1);
  }
  car.progress = (car.lap - 1) * SAMPLE_COUNT + car.sample;

  // Steering only bites while rolling; handbrake loosens the rear end.
  const speedFactor = Math.min(1, Math.abs(fwd) / 90);
  const turnRate = 2.55 * speedFactor * (controls.handbrake ? 1.45 : 1);
  car.angle += controls.steer * turnRate * dt * (fwd < -4 ? -1 : 1);
  car.steerVis += (controls.steer - car.steerVis) * Math.min(1, dt * 10);

  const nfx = Math.cos(car.angle), nfy = Math.sin(car.angle);
  fwd = car.vx * nfx + car.vy * nfy;
  side = car.vx * -nfy + car.vy * nfx;

  const gravel = car.offRoad;
  const engine = gravel ? 150 : 265;
  if (controls.throttle) fwd += engine * dt * (1 - Math.max(0, fwd) / (TOP_SPEED * 1.12));
  if (controls.brake) fwd -= (fwd > 12 ? 330 : 130) * dt;
  if (controls.handbrake) fwd -= fwd * 1.15 * dt;

  // Rolling drag, much heavier on gravel so cutting corners never pays.
  const drag = gravel ? 1.55 : 0.34;
  fwd -= fwd * drag * dt;
  if (!controls.throttle && !controls.brake) fwd -= fwd * 0.55 * dt;
  fwd = Math.max(-95, Math.min(TOP_SPEED, fwd));

  // Sideways velocity bleeds off through tyre grip; handbrake keeps the slide.
  const grip = controls.handbrake ? 1.7 : (gravel ? 3.2 : 7.5);
  side -= side * Math.min(1, grip * dt);
  car.drifting = Math.abs(side) > 52 && Math.abs(fwd) > 90;

  car.vx = nfx * fwd + -nfy * side;
  car.vy = nfy * fwd + nfx * side;
  car.x += car.vx * dt;
  car.y += car.vy * dt;
  car.wheelSpin += fwd * dt * 0.09;
  car.scrape = Math.max(0, car.scrape - dt * 3);

  // Barrier: a firm shove back toward the road, speed scrubbed, sparks flying.
  const after = nearestSample(car.x, car.y, car.sample);
  if (after.dist > ROAD_HALF + RUNOFF) {
    const anchor = SAMPLES[car.sample];
    const pull = (ROAD_HALF + RUNOFF) / after.dist;
    car.x = anchor.x + (car.x - anchor.x) * pull;
    car.y = anchor.y + (car.y - anchor.y) * pull;
    car.vx *= 0.55; car.vy *= 0.55;
    if (Math.abs(fwd) > 70) { car.scrape = 1; events.push({ type: 'scrape', car }); }
  }
  return { fwd, side };
}

export function speedKmh(car) {
  return Math.round(Math.hypot(car.vx, car.vy) * KMH_PER_PX);
}

// Gentle car-to-car contact: overlapping cars push apart and trade a little
// speed, so the field can run door to door without ghosting through.
export function resolveContacts(cars, events) {
  for (let i = 0; i < cars.length; i++) {
    for (let j = i + 1; j < cars.length; j++) {
      const a = cars[i], b = cars[j];
      const dx = b.x - a.x, dy = b.y - a.y;
      const d2 = dx * dx + dy * dy;
      if (d2 > 34 * 34 || d2 < 0.01) continue;
      const d = Math.sqrt(d2), push = (34 - d) / 2;
      const ux = dx / d, uy = dy / d;
      a.x -= ux * push; a.y -= uy * push;
      b.x += ux * push; b.y += uy * push;
      const rel = (b.vx - a.vx) * ux + (b.vy - a.vy) * uy;
      if (rel < 0) {
        a.vx += ux * rel * 0.45; a.vy += uy * rel * 0.45;
        b.vx -= ux * rel * 0.45; b.vy -= uy * rel * 0.45;
        if (rel < -55) events.push({ type: 'bump', car: a, other: b });
      }
    }
  }
}
