// Tom's Thanksgiving Breakout — the game loop and state machine.
// Screens: title -> play -> caught | escaped, with pause and restart.
// The simulation advances in fixed 1/60 s steps from the run clock only:
// no Date.now, no Math.random, no wall clock anywhere in the game logic,
// so the same seed and the same inputs always play the same run.
//
// ?shot=<title|farm|kitchen|escaped|caught>&seed=<n> poses one fixed scene
// and renders a single frame: that is how the entry's screenshots are made.
import { VIEW_W, VIEW_H, GROUND_Y, GOAL_X, ESCAPE_BONUS, FARMER_CATCH_GAP } from './config.js';
import { createInput } from './input.js';
import { createAudio } from './audio.js';
import { buildWorld, obstaclesNear, ovenFlameOn } from './world.js';
import { createTurkey, updateTurkey, turkeyTrip, turkeyHurt, turkeyTryHide, turkeyDistanceM, turkeyBox } from './turkey.js';
import { createFarmer, updateFarmer, updateKnives, farmerGap } from './farmer.js';
import { render, TITLE_START_BTN, END_RESTART_BTN } from './render.js';
import { applyShot } from './shots.js';
import { stateHash } from './random.js';

const STEP = 1 / 60;

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const input = createInput(canvas);
const audio = createAudio();

function newRun(seed) {
  return {
    screen: 'title',
    seed,
    world: buildWorld(seed),
    tom: createTurkey(),
    farmer: createFarmer(120),
    knives: [],
    tick: 0,
    time: 0,
    input,
    over: false,
  };
}

let state = newRun(7);
let pausedFrom = null;

// ---- one fixed simulation step -------------------------------------------
function step(dt) {
  if (state.screen !== 'play') return; // the run is over: no more simulation
  const { tom, farmer } = state;
  state.tick += 1;
  state.time = state.tick * STEP;

  // Hiding: Down beside a haystack tucks Tom away.
  if (state.screen === 'play' && input.wasPressed('duck')) turkeyTryHide(tom, state.world, audio);

  updateTurkey(tom, input, state.world, dt, audio);
  // A haystack searched once stays searched only while Tom still hides there.
  if (!tom.hiding) farmer.searchedSpot = null;
  updateFarmer(farmer, tom, dt, state.knives, audio);
  const hits = updateKnives(state.knives, tom, dt);
  for (const _hit of hits) turkeyHurt(tom, audio);

  // Collisions with solid obstacles while on the ground.
  if (!tom.hiding && !tom.dead && tom.onGround) {
    const box = turkeyBox(tom);
    for (const o of obstaclesNear(state.world, box.x - 4, box.x + box.w + 4)) {
      const overlapX = box.x + box.w > o.x + 4 && box.x < o.x + o.w - 4;
      if (!overlapX) continue;
      if (o.kind === 'oven') {
        // The oven is solid: jump it, but only while its flame is down.
        if (ovenFlameOn(o, state.time) && box.y + box.h > GROUND_Y - o.h - 96) turkeyHurt(tom, audio);
        else if (box.y + box.h > GROUND_Y - o.h + 6) turkeyTrip(tom, audio);
        continue;
      }
      if (o.kind === 'haystack') continue; // hiding spots are soft
      if (box.y + box.h > GROUND_Y - o.h + 6) turkeyTrip(tom, audio);
    }
  }

  // The farmer caught up: dinner is served (never while Tom is hidden —
  // the farmer is searching then, not catching).
  if (state.screen === 'play' && !tom.dead && !tom.hiding && farmerGap(farmer, tom.x) <= FARMER_CATCH_GAP) {
    endRun(false);
  }
  // No hearts left: caught as well.
  if (state.screen === 'play' && tom.dead) endRun(false);
  // The forest gate: escaped.
  if (state.screen === 'play' && tom.x >= GOAL_X) endRun(true);

  input.endStep();
}

function endRun(escaped) {
  const { tom } = state;
  if (escaped) {
    tom.score += ESCAPE_BONUS;
    state.screen = 'escaped';
    audio.win();
  } else {
    state.screen = 'caught';
    audio.lose();
  }
  state.over = true;
}

function startRun() {
  const seed = state.seed;
  state = newRun(seed);
  state.screen = 'play';
  audio.unlock();
}

function restart() {
  startRun();
}

// ---- screen buttons and keys ---------------------------------------------
function handleScreens() {
  if (input.wasPressed('mute')) {
    const muted = audio.toggleMute();
    state.message = muted ? 'Muted' : 'Sound on';
  }
  if (state.screen === 'title') {
    if (input.wasPressed('confirm') || input.wasPressed('jump') ||
        input.clickedIn(TITLE_START_BTN.x, TITLE_START_BTN.y, TITLE_START_BTN.w, TITLE_START_BTN.h)) {
      startRun();
    }
  } else if (state.screen === 'caught' || state.screen === 'escaped') {
    if (input.wasPressed('restart') || input.wasPressed('confirm') ||
        input.clickedIn(END_RESTART_BTN.x, END_RESTART_BTN.y, END_RESTART_BTN.w, END_RESTART_BTN.h)) {
      restart();
    }
  } else if (state.screen === 'play') {
    if (input.wasPressed('pause')) {
      pausedFrom = 'play';
      state.screen = 'paused';
    }
    // Clicking the canvas jumps, so the mouse can play too.
    if (input.mouse.clicked) {
      input.mouse.clicked = false;
      input.pressed.add('jump');
    }
  } else if (state.screen === 'paused') {
    if (input.wasPressed('pause')) state.screen = pausedFrom || 'play';
  }
  if (state.screen !== 'play') input.endStep();
}

// ---- the loop: fixed steps, render every animation frame -----------------
let acc = 0;
let last = 0;
function frame(now) {
  requestAnimationFrame(frame);
  if (last === 0) last = now;
  let elapsed = (now - last) / 1000;
  last = now;
  if (elapsed > 0.25) elapsed = 0.25; // a hiccup never fast-forwards the run
  handleScreens();
  if (state.screen === 'play') {
    acc += elapsed;
    let n = 0;
    while (acc >= STEP && n < 5) {
      step(STEP);
      acc -= STEP;
      n += 1;
      if (state.screen !== 'play') { acc = 0; break; }
    }
    if (n === 5) acc = 0;
  }
  render(ctx, state);
}

// ---- deterministic shot mode: one posed frame, no loop --------------------
const params = new URLSearchParams(window.location.search);
const shotName = params.get('shot');
if (shotName) {
  const seed = Number(params.get('seed') || '7') || 7;
  const posed = applyShot(state, shotName, seed);
  if (posed) {
    render(ctx, state);
    document.title = `Tom's Thanksgiving Breakout — shot ${posed}`;
  } else {
    state.screen = 'title';
    render(ctx, state);
  }
} else {
  requestAnimationFrame(frame);
}

// ---- test hooks (used by the maker's own play-tests, not by the game) -----
// window.__tom lets a headless run drive the game and read its state:
// simulate(steps, keys) advances the fixed-step simulation with scripted
// input and returns a hash of the resulting state, so two runs with the
// same seed and inputs must hash the same.
window.__tom = {
  state: () => state,
  start: () => startRun(),
  restart: () => restart(),
  press(action) { input.pressed.add(action); input.held.add(action); },
  release(action) { input.held.delete(action); },
  warp(distanceM) { state.tom.x = 120 + distanceM * 10; },
  hurt() { turkeyHurt(state.tom, audio); },
  simulate(steps, keys) {
    if (state.screen !== 'play') startRun();
    for (const k of keys || []) input.held.add(k);
    for (let i = 0; i < steps; i++) step(STEP);
    for (const k of keys || []) input.held.delete(k);
    const t = state.tom;
    const f = state.farmer;
    return stateHash([
      state.screen, state.tick, Math.round(t.x), Math.round(t.y), t.hearts,
      t.score, t.corn, Math.round(f.x), f.state, state.knives.length,
      state.world.corns.filter((c) => c.taken).length,
    ]);
  },
  snapshot() {
    const t = state.tom;
    return {
      screen: state.screen, tick: state.tick, time: state.time,
      x: Math.round(t.x), y: Math.round(t.y), hearts: t.hearts,
      score: t.score, corn: t.corn, distanceM: turkeyDistanceM(t),
      farmerX: Math.round(state.farmer.x), farmerState: state.farmer.state,
      knives: state.knives.length, hiding: t.hiding,
    };
  },
};
