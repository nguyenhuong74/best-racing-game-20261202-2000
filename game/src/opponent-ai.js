// Opponent drivers: each aims at a point up the road, brakes for the bend it
// can see coming, and keeps a personal racing line so the field spreads out
// across the asphalt instead of forming a single-file train.
import { bendAhead, roadPoint } from './track-layout.js';

function wrapAngle(a) {
  while (a > Math.PI) a -= Math.PI * 2;
  while (a < -Math.PI) a += Math.PI * 2;
  return a;
}

// Mild rubber-banding: a rival far behind the player finds a little pace,
// one far ahead eases off, so a whole race stays a fight without teleporting.
function paceFactor(car, playerProgress) {
  const gap = playerProgress - car.progress;      // samples behind the player
  return Math.max(0.94, Math.min(1.07, 1 + gap * 0.00016));
}

export function opponentControls(car, player, raceTime) {
  const speed = Math.hypot(car.vx, car.vy);
  const lookAhead = 16 + Math.round(speed * 0.11);
  // Personal line: a slow weave around the centre, different phase per car.
  const line = Math.sin(car.sample * 0.012 + car.slot * 2.1) * 20;
  const target = roadPoint(car.sample, lookAhead, line);
  const desired = Math.atan2(target.y - car.y, target.x - car.x);
  const error = wrapAngle(desired - car.angle);
  const steer = Math.max(-1, Math.min(1, error * 2.4));

  // Corner speed from the sharpest bend in the next stretch of road.
  let worst = 0;
  for (const span of [18, 30, 44, 60]) {
    worst = Math.max(worst, Math.abs(bendAhead(car.sample + span * 0.4, span)));
  }
  const cornerSpeed = 330 - Math.min(215, worst * 235);
  const targetSpeed = cornerSpeed * car.skill * paceFactor(car, player.progress);

  const offLine = Math.abs(car.lateral) > 40;
  return {
    throttle: speed < targetSpeed && Math.abs(error) < 0.85,
    brake: speed > targetSpeed + 26 || (offLine && speed > 150),
    steer,
    handbrake: Math.abs(error) > 0.95 && speed > 190,
  };
}

// The field: five rivals told apart by paint, silhouette and temperament.
export const FIELD = [
  { name: 'YOU', number: 7, paint: '#ffd23f', trim: '#173a5e', shape: 'gt', skill: 1 },
  { name: 'MIRA VOSS', number: 3, paint: '#e63b3b', trim: '#ffffff', shape: 'wedge', skill: 0.996 },
  { name: 'TOMAS REY', number: 11, paint: '#2e7de0', trim: '#ffd23f', shape: 'gt', skill: 0.988 },
  { name: 'ANA KOVAC', number: 5, paint: '#27b36b', trim: '#10231a', shape: 'wedge', skill: 0.978 },
  { name: 'JULES PERRIN', number: 9, paint: '#8b4fd8', trim: '#ffe9ff', shape: 'longtail', skill: 0.968 },
  { name: 'SARA LIND', number: 14, paint: '#f2f2f2', trim: '#e63b3b', shape: 'longtail', skill: 0.958 },
];
