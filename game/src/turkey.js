// Tom the turkey: the player. He runs forward on his own; the player steers
// with jump, duck/hide and sprint. All motion is fixed-step physics, driven by
// the run clock, never by the wall clock.
import {
  GRAVITY, GROUND_Y, JUMP_V, RUN_SPEED, SPRINT_SPEED, STUMBLE_SPEED,
  STUMBLE_TIME, INVULN_TIME, CORN_SCORE,
} from './config.js';

export function createTurkey() {
  return {
    x: 120, y: GROUND_Y, vy: 0,
    w: 52, h: 64, // standing body box
    onGround: true, ducking: false, hiding: false, hideSpot: null,
    hearts: 3, invuln: 0, stumble: 0, sprinting: false,
    score: 0, corn: 0, hides: 0,
    runCycle: 0, // leg animation phase, advances with distance
    dead: false,
  };
}

// Current speed: sprinting is faster, stumbling is slow, hiding is still.
export function turkeySpeed(t) {
  if (t.hiding) return 0;
  if (t.stumble > 0) return STUMBLE_SPEED;
  return t.sprinting ? SPRINT_SPEED : RUN_SPEED;
}

export function turkeyBox(t) {
  const h = t.ducking || t.hiding ? 40 : t.h;
  return { x: t.x - t.w / 2, y: t.y - h, w: t.w, h };
}

export function turkeyDistanceM(t) {
  return Math.max(0, Math.floor((t.x - 120) / 10));
}

export function updateTurkey(t, input, world, dt, audio) {
  if (t.dead || t.hiding) {
    // Hidden Tom waits; Up or Right slips out of the haystack.
    if (t.hiding && (input.wasPressed('jump') || input.isDown('sprint'))) {
      t.hiding = false;
      t.hideSpot = null;
      audio.found();
    }
    return;
  }
  t.sprinting = input.isDown('sprint');
  t.ducking = input.isDown('duck') && t.onGround;

  if (input.wasPressed('jump') && t.onGround) {
    t.vy = -JUMP_V;
    t.onGround = false;
    t.ducking = false;
    audio.jump();
  }
  if (!t.onGround) {
    t.vy += GRAVITY * dt;
    t.y += t.vy * dt;
    if (t.y >= GROUND_Y) {
      t.y = GROUND_Y;
      t.vy = 0;
      t.onGround = true;
    }
  }

  const speed = turkeySpeed(t);
  t.x += speed * dt;
  t.runCycle += (speed * dt) / 26;
  if (t.stumble > 0) t.stumble -= dt;
  if (t.invuln > 0) t.invuln -= dt;

  // Corn: close enough and it is eaten, golden corn pays double.
  const box = turkeyBox(t);
  for (const c of world.corns) {
    if (c.taken) continue;
    const dx = c.x - (box.x + box.w / 2);
    const dy = c.y - (box.y + box.h / 2);
    if (dx * dx + dy * dy < 38 * 38) {
      c.taken = true;
      t.corn += 1;
      t.score += c.golden ? CORN_SCORE * 2 : CORN_SCORE;
      audio.corn();
    }
  }
}

// Tripping on a fence, pumpkin or crate: no heart lost, but Tom slows and
// the farmer gains ground.
export function turkeyTrip(t, audio) {
  if (t.stumble > 0 || !t.onGround) return false;
  t.stumble = STUMBLE_TIME;
  audio.stumble();
  return true;
}

// A knife or a flame: one heart, a flash of invulnerability, and a knock
// back in the air so the same knife cannot hit twice.
export function turkeyHurt(t, audio) {
  if (t.invuln > 0 || t.dead) return false;
  t.hearts -= 1;
  t.invuln = INVULN_TIME;
  if (t.hearts <= 0) t.dead = true;
  audio.hurt();
  return true;
}

// Ducking beside a haystack hides Tom. Returns the haystack or null.
export function turkeyTryHide(t, world, audio) {
  if (!t.onGround || t.hiding) return null;
  for (const o of world.obstacles) {
    if (o.kind !== 'haystack') continue;
    if (Math.abs(t.x - (o.x + o.w / 2)) < 90) {
      t.hiding = true;
      t.hideSpot = o;
      t.ducking = false;
      t.hides += 1;
      t.score += 25;
      audio.hide();
      return o;
    }
  }
  return null;
}
