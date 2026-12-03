// Race flow: menu, countdown lights, three laps against five rivals, then a
// results table. Also holds the seeded screenshot poses so the cover shot is
// a real frame of this same simulation, frozen mid-battle.
import { gridSlot, roadPoint, TOTAL_LAPS } from './track-layout.js';
import { makeCar, placeOnGrid, stepCar, resolveContacts } from './car-physics.js';
import { FIELD, opponentControls } from './opponent-ai.js';

export class Race {
  constructor() {
    this.cars = FIELD.map((spec, i) => makeCar(spec, i));
    this.phase = 'menu';            // menu | countdown | racing | paused | finished
    this.countdown = 0;
    this.time = 0;
    this.banner = '';
    this.bannerUntil = 0;
    this.standings = [...this.cars];
    this.resetGrid();
  }

  resetGrid() {
    this.cars.forEach((car, i) => placeOnGrid(car, gridSlot(i)));
    this.time = 0;
    this.banner = '';
    this.sortStandings();
  }

  startCountdown() {
    this.resetGrid();
    this.phase = 'countdown';
    this.countdown = 3.2;
    this.lastBeep = 4;
  }

  sortStandings() {
    this.standings = [...this.cars].sort((a, b) => b.progress - a.progress);
  }

  update(dt, playerControls, events) {
    if (this.phase === 'countdown') {
      this.countdown -= dt;
      const beepAt = Math.ceil(this.countdown / 0.8);
      if (beepAt !== this.lastBeep && beepAt >= 0) {
        this.lastBeep = beepAt;
        events.push({ type: beepAt === 0 ? 'go' : 'beep' });
      }
      if (this.countdown <= 0) {
        this.phase = 'racing';
        this.cars.forEach((c) => { c.lapStart = 0; });
        this.banner = 'GO!';
        this.bannerUntil = 1.1;
      }
      return;
    }
    if (this.phase !== 'racing') return;
    this.time += dt;

    const player = this.cars[0];
    this.cars.forEach((car, i) => {
      if (car.finished) {
        stepCar(car, { throttle: false, brake: true, steer: 0, handbrake: false }, dt, this.time, events);
        return;
      }
      const controls = i === 0 ? playerControls : opponentControls(car, player, this.time);
      stepCar(car, controls, dt, this.time, events);
    });
    resolveContacts(this.cars, events);
    this.sortStandings();

    for (const car of this.cars) {
      if (!car.finished && car.lap > TOTAL_LAPS) {
        car.finished = true;
        car.finishTime = this.time;
        events.push({ type: 'finish', car });
        if (car === player) {
          this.phase = 'finished';
          this.banner = '';
        } else if (this.standings[0] === car) {
          this.banner = `${car.name} WINS`;
          this.bannerUntil = this.time + 2.4;
        }
      }
    }
    const p = this.cars[0];
    if (p.lap === TOTAL_LAPS && !this.finalLapShown) {
      this.finalLapShown = true;
      this.banner = 'FINAL LAP!';
      this.bannerUntil = this.time + 2.2;
    }
  }

  playerPlace() {
    return this.standings.indexOf(this.cars[0]) + 1;
  }
}

// Place a car at an exact road position with a set speed, for screenshot poses.
function pose(car, sample, lateral, lap, speed, angleOffset = 0) {
  const p = roadPoint(sample, 0, lateral);
  car.x = p.x; car.y = p.y;
  car.angle = p.angle + angleOffset;
  car.vx = Math.cos(p.angle) * speed;
  car.vy = Math.sin(p.angle) * speed;
  car.sample = p.index;
  car.lateral = lateral;
  car.lap = lap;
  car.progress = (lap - 1) * 520 + p.index;
  car.offRoad = Math.abs(lateral) > 46;
  car.drifting = Math.abs(angleOffset) > 0.18;
  car.steerVis = angleOffset > 0 ? 0.7 : angleOffset < 0 ? -0.7 : 0;
}

// Seeded poses (?shot=cover|start|race|finish): the same cars, track and HUD,
// arranged at the moments a screenshot should prove the game is complete.
export function applyShotPose(race, shot) {
  const [you, mira, tomas, ana, jules, sara] = race.cars;
  if (shot === 'start') {
    race.resetGrid();
    race.phase = 'countdown';
    race.countdown = 1.2;
    return;
  }
  if (shot === 'race') {
    race.phase = 'racing'; race.time = 24.3;
    pose(mira, 132, -14, 2, 168);
    pose(you, 122, 16, 2, 196, 0.34);
    pose(tomas, 116, -20, 2, 205);
    pose(ana, 108, 8, 2, 214);
    pose(jules, 100, -12, 2, 222);
    pose(sara, 92, 18, 2, 228);
    you.bestLap = 20.8;
    race.banner = 'HARBOUR HAIRPIN';
    race.bannerUntil = 99;
  } else if (shot === 'finish') {
    race.phase = 'finished'; race.time = 63.4;
    pose(you, 26, -10, 4, 250);
    pose(mira, 505, 14, 3, 292);
    pose(tomas, 488, -16, 3, 288);
    pose(ana, 470, 10, 3, 284);
    pose(jules, 452, -8, 3, 280);
    pose(sara, 434, 16, 3, 276);
    you.finished = true; you.finishTime = 63.4; you.bestLap = 20.4; you.lastLap = 20.9;
    race.cars.forEach((c, i) => { if (i > 0) c.bestLap = 20.6 + i * 0.35; });
  } else { // cover: crossing the line into the final lap, field in tow
    race.phase = 'racing'; race.time = 42.6;
    pose(mira, 14, 18, 3, 306);
    pose(you, 3, -16, 3, 303, 0.06);
    pose(tomas, 503, 12, 2, 300);
    pose(ana, 486, -20, 2, 296);
    pose(jules, 468, 16, 2, 292);
    pose(sara, 450, -10, 2, 288);
    you.bestLap = 20.6; you.lastLap = 21.0;
    race.banner = 'FINAL LAP!';
    race.bannerUntil = 99;
  }
  race.sortStandings();
}
