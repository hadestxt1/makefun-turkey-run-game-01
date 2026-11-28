// Farmer Jed: the chase. He trails Tom, throws carving knives, and when Tom
// hides he hurries to the last seen spot, sniffs around, then gives up and
// drops back. Every decision reads the run clock and the seeded stream only.
import {
  FARMER_CHASE_SPEED, FARMER_SEARCH_SPEED, FARMER_CATCH_GAP,
  KNIFE_SPEED, KNIFE_MIN_GAP, KNIFE_MAX_GAP, HIDE_SEARCH_TIME, GROUND_Y,
} from './config.js';
import { mulberry32, range } from './random.js';
import { turkeyBox } from './turkey.js';

export function createFarmer(turkeyX) {
  return {
    x: turkeyX - 240, // the opening gap
    y: GROUND_Y,
    state: 'chase', // chase | toHide | search | return
    timer: 0,
    throwTimer: 2.5,
    searchX: 0,
    searchSpot: null, // the haystack being searched
    searchedSpot: null, // the haystack already searched this hide
    rng: mulberry32(0x9e3779b9),
    windup: 0, // >0 while the arm is back, about to throw
    runCycle: 0,
    facing: 1,
  };
}

export function farmerGap(f, turkeyX) {
  return turkeyX - f.x;
}

export function updateFarmer(f, tom, dt, knives, audio) {
  const gap = farmerGap(f, tom.x);
  f.runCycle += dt * 7;

  if (f.state === 'chase') {
    f.x += FARMER_CHASE_SPEED * dt;
    f.facing = 1;
    // Tom hid: hurry to where he was last seen — unless this haystack
    // was already searched, in which case pace at a distance and wait.
    if (tom.hiding) {
      if (f.searchedSpot === tom.hideSpot) {
        const target = tom.x - 200;
        const dir = target > f.x ? 1 : -1;
        f.facing = dir;
        if (Math.abs(f.x - target) > 8) f.x += dir * FARMER_CHASE_SPEED * dt;
      } else {
        f.state = 'toHide';
        f.searchX = tom.x;
        f.searchSpot = tom.hideSpot;
      }
    } else {
      f.throwTimer -= dt;
      if (f.windup > 0) {
        f.windup -= dt;
        if (f.windup <= 0) throwKnife(f, tom, knives, audio);
      } else if (f.throwTimer <= 0 && gap < 700 && gap > 60) {
        f.windup = 0.5;
        f.throwTimer = range(f.rng, KNIFE_MIN_GAP, KNIFE_MAX_GAP);
      }
    }
  } else if (f.state === 'toHide') {
    const dir = f.searchX > f.x ? 1 : -1;
    f.facing = dir;
    f.x += dir * FARMER_SEARCH_SPEED * dt;
    if (Math.abs(f.x - f.searchX) < 12) {
      f.state = 'search';
      f.timer = HIDE_SEARCH_TIME;
    }
  } else if (f.state === 'search') {
    f.timer -= dt;
    // Sniffing: small steps back and forth around the haystack.
    f.x += Math.sin(f.timer * 6) * 14 * dt;
    if (f.timer <= 0) {
      f.searchedSpot = f.searchSpot;
      f.state = 'return';
    }
  } else if (f.state === 'return') {
    // He lost the trail: walk back until the gap is a fair 300 px again.
    f.facing = -1;
    f.x -= FARMER_SEARCH_SPEED * dt;
    if (farmerGap(f, tom.x) >= 300) {
      f.state = 'chase';
      f.throwTimer = range(f.rng, KNIFE_MIN_GAP, KNIFE_MAX_GAP);
    }
  }
}

function throwKnife(f, tom, knives, audio) {
  const box = turkeyBox(tom);
  knives.push({
    x: f.x + 40,
    y: box.y + box.h / 2, // aimed at Tom's chest as he stood
    vx: KNIFE_SPEED,
    vy: -40,
    spin: 0,
  });
  audio.knife();
}

export function updateKnives(knives, tom, dt) {
  const box = turkeyBox(tom);
  const hits = [];
  for (let i = knives.length - 1; i >= 0; i--) {
    const k = knives[i];
    k.x += k.vx * dt;
    k.y += k.vy * dt;
    k.vy += 500 * dt; // the blade arcs and drops
    k.spin += dt * 14;
    // A hit on Tom's body box costs a heart; the caller applies the damage.
    if (!tom.hiding && !tom.dead &&
        k.x > box.x - 6 && k.x < box.x + box.w + 6 &&
        k.y > box.y - 4 && k.y < box.y + box.h + 4) {
      knives.splice(i, 1);
      hits.push(k);
      continue;
    }
    if (k.y > GROUND_Y + 10 || k.x > tom.x + 1400) knives.splice(i, 1);
  }
  return hits;
}
