// Tom's Thanksgiving Breakout — shared tuning constants.
// One metre of the escape is 10 pixels of world; the forest gate waits at 1000 m.
export const VIEW_W = 1280;
export const VIEW_H = 720;
export const GROUND_Y = 620;
export const PX_PER_M = 10;
export const GOAL_M = 1000;
export const GOAL_X = 120 + GOAL_M * PX_PER_M; // Tom starts at x=120, so the gate sits at 1000 m

export const GRAVITY = 2200; // px/s^2
export const JUMP_V = 820; // px/s, clears a 120 px oven
export const RUN_SPEED = 250; // px/s, Tom's steady waddle-run
export const SPRINT_SPEED = 330; // px/s while holding Right / Shift
export const STUMBLE_SPEED = 110; // px/s right after tripping
export const STUMBLE_TIME = 0.9; // s of slow running after a trip
export const FARMER_CHASE_SPEED = 238; // px/s, a little slower than Tom
export const FARMER_SEARCH_SPEED = 300; // px/s hurrying to the last seen spot
export const FARMER_CATCH_GAP = 34; // px: closer than this and Tom is dinner
export const KNIFE_SPEED = 560; // px/s, thrown forward by the farmer
export const KNIFE_MIN_GAP = 3.1; // s between throws, seeded jitter on top
export const KNIFE_MAX_GAP = 4.6;
export const INVULN_TIME = 1.2; // s of flashing safety after a hit
export const HIDE_SEARCH_TIME = 2.5; // s the farmer sniffs around a haystack
export const CORN_SCORE = 10;
export const ESCAPE_BONUS = 500;

// The three legs of the escape. The palette and the hazards change per zone.
export const ZONES = [
  { name: 'Farmyard', fromM: 0, toM: 350, skyTop: '#8ec9ee', skyBot: '#fde9c8', ground: '#7fae56', dirt: '#b98a4e' },
  { name: 'The Barn', fromM: 350, toM: 700, skyTop: '#e8a34c', skyBot: '#f6d9a0', ground: '#8a6b3f', dirt: '#a97c46' },
  { name: 'The Kitchen', fromM: 700, toM: 1000, skyTop: '#5d4a7a', skyBot: '#e88a5a', ground: '#6e4a35', dirt: '#8a5a3b' },
];

export function zoneAt(distanceM) {
  for (const z of ZONES) if (distanceM < z.toM) return z;
  return ZONES[ZONES.length - 1];
}
