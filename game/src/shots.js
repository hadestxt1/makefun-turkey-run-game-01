// Fixed scenes for the entry's screenshots: ?shot=<name>&seed=<n>.
// Each scene sets an exact, deterministic game state and renders one frame,
// so the same URL always paints the same picture. This is how the entry's
// four screenshots are taken, and how the judge sees the game at its best.
import { GROUND_Y } from './config.js';
import { createTurkey } from './turkey.js';
import { createFarmer } from './farmer.js';
import { buildWorld } from './world.js';

// Every shot starts from a fresh run with the requested seed, then the scene
// is posed: the numbers below are the pose, not play.
export function applyShot(state, name, seed) {
  state.seed = seed;
  state.world = buildWorld(seed);
  state.tom = createTurkey();
  state.farmer = createFarmer(state.tom.x);
  state.knives = [];
  state.tick = 0;
  state.time = 0;

  if (name === 'title') {
    state.screen = 'title';
    state.tick = 120; // a lived-in farmyard behind the title card
    state.time = 2;
    return 'title';
  }

  if (name === 'farm') {
    // Mid-chase in the Farmyard: the farmer close behind, a knife in the air,
    // corn ahead, a haystack to hide in.
    state.screen = 'play';
    state.tom.x = 1200;
    state.tom.score = 145;
    state.tom.corn = 6;
    state.tom.runCycle = 2.1;
    state.farmer.x = 1200 - 150;
    state.farmer.state = 'chase';
    state.farmer.windup = 0.2;
    state.knives = [{ x: 1180, y: GROUND_Y - 90, vx: 560, vy: -40, spin: 1.2 }];
    state.tick = 240;
    state.time = 4;
    return 'farm';
  }

  if (name === 'kitchen') {
    // The Kitchen: Tom mid-jump over a flaming oven, knife incoming. The
    // pose is computed from the real level: the first oven past 7300 px,
    // with the run clock set so its flame is up.
    state.screen = 'play';
    const oven = state.world.obstacles.find((o) => o.kind === 'oven' && o.x > 7300);
    const ox = oven ? oven.x : 7600;
    state.tom.x = ox + 55; // Tom right above the oven, mid-jump over it
    state.tom.score = 862;
    state.tom.corn = 21;
    state.tom.y = GROUND_Y - 96;
    state.tom.vy = -320;
    state.tom.onGround = false;
    state.tom.runCycle = 5.4;
    state.farmer.x = state.tom.x - 210;
    state.farmer.state = 'chase';
    state.knives = [{ x: state.tom.x + 120, y: GROUND_Y - 120, vx: 560, vy: 60, spin: 2.6 }];
    state.tick = 300;
    // Flame is up while (time + phase) % 2.0 is in [0.8, 1.5): aim for 1.1.
    state.time = oven ? (((1.1 - oven.phase) % 2.0) + 2.0) % 2.0 : 5;
    state.tick = Math.round(state.time * 60);
    return 'kitchen';
  }

  if (name === 'escaped') {
    // The end screen after a full escape.
    state.screen = 'escaped';
    state.tom.x = 10120;
    state.tom.score = 1000 + 21 * 10 + 500;
    state.tom.corn = 21;
    state.tom.hides = 3;
    state.tom.hearts = 2;
    state.tick = 0;
    state.time = 0;
    return 'escaped';
  }

  if (name === 'caught') {
    // The end screen after the farmer wins.
    state.screen = 'caught';
    state.tom.x = 4200;
    state.tom.score = 480;
    state.tom.corn = 9;
    state.tom.hides = 1;
    state.tom.hearts = 0;
    state.tom.dead = true;
    state.farmer.x = 4200 - 30;
    state.tick = 0;
    state.time = 0;
    return 'caught';
  }

  return null; // unknown shot name: the caller falls back to the title screen
}
