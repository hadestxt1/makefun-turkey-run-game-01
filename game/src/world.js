// The farm Tom runs through: a deterministic level built from one seed.
// Obstacles, corn and haystacks are placed by the seeded stream, so the same
// seed always builds the same farm. Distances are in pixels (10 px = 1 m).
import { GOAL_X, GROUND_Y } from './config.js';
import { mulberry32, range, rangeInt, pick } from './random.js';

// An obstacle is { kind, x, w, h, ... } with x the left edge in world pixels.
// fence / pumpkin / crate: jump it or trip. haystack: press Down beside it to
// hide. oven: jump it, but only while its flame is down.
export function buildWorld(seed) {
  const rng = mulberry32(seed);
  const obstacles = [];
  const corns = [];
  const clouds = [];
  const trees = [];
  const barns = [];

  // Scenery: clouds and trees drift nowhere, they are placed, not simulated.
  for (let i = 0; i < 26; i++) {
    clouds.push({ x: range(rng, 0, GOAL_X), y: range(rng, 40, 220), s: range(rng, 0.6, 1.5) });
  }
  for (let i = 0; i < 40; i++) {
    trees.push({ x: range(rng, 200, GOAL_X), s: range(rng, 0.8, 1.4), kind: pick(rng, ['pine', 'oak']) });
  }
  barns.push({ x: 3600, w: 420, h: 260 });
  barns.push({ x: 5600, w: 360, h: 230 });

  // The first 600 px are clear so Tom can find his feet.
  let x = 800;
  while (x < GOAL_X - 400) {
    const m = x / 10;
    const roll = rng();
    if (m >= 700) {
      // The Kitchen: ovens with timed flames, the deadliest stretch.
      if (roll < 0.45) {
        obstacles.push({ kind: 'oven', x, w: 110, h: 120, phase: range(rng, 0, 2), period: 2.0 });
        x += range(rng, 560, 760);
      } else if (roll < 0.7) {
        obstacles.push({ kind: 'crate', x, w: 60, h: 60 });
        x += range(rng, 380, 520);
      } else {
        obstacles.push({ kind: 'fence', x, w: 26, h: 70 });
        x += range(rng, 380, 520);
      }
    } else if (roll < 0.3) {
      obstacles.push({ kind: 'fence', x, w: 26, h: 70 });
      x += range(rng, 400, 560);
    } else if (roll < 0.55) {
      obstacles.push({ kind: 'pumpkin', x, w: 46, h: 36 });
      x += range(rng, 360, 520);
    } else if (roll < 0.75) {
      obstacles.push({ kind: 'crate', x, w: 60, h: 60 });
      x += range(rng, 420, 560);
    } else {
      // A haystack is a hiding spot: Tom can duck behind it and lose the farmer.
      obstacles.push({ kind: 'haystack', x, w: 96, h: 112 });
      x += range(rng, 900, 1300);
    }
  }

  // Corn trails: clusters of three, sometimes floating so Tom must jump.
  let cx = 650;
  while (cx < GOAL_X - 300) {
    const high = rng() < 0.35;
    for (let i = 0; i < 3; i++) {
      corns.push({
        x: cx + i * 46,
        y: high ? GROUND_Y - 170 : GROUND_Y - 34,
        taken: false,
        golden: rng() < 0.08,
      });
    }
    cx += range(rng, 300, 480);
  }

  return { obstacles, corns, clouds, trees, barns, seed };
}

export function obstaclesNear(world, x0, x1) {
  return world.obstacles.filter((o) => o.x + o.w >= x0 && o.x <= x1);
}

export function cornsNear(world, x0, x1) {
  return world.corns.filter((c) => !c.taken && c.x >= x0 && c.x <= x1);
}

// Is an oven's flame up at this moment? The flame cycle is a pure function
// of the run clock, so a replay with the same seed sees the same flames.
export function ovenFlameOn(oven, time) {
  const t = (time + oven.phase) % oven.period;
  return t >= 0.8 && t < 1.5;
}

export function ovenWarningOn(oven, time) {
  const t = (time + oven.phase) % oven.period;
  return t >= 0.45 && t < 0.8;
}
