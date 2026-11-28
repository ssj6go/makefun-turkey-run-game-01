// Tuning for Gobble Getaway: one place holds every number the rest of the game
// shares, so balancing the chase is editing values here, not hunting through code.
export const VIEW_W = 1280;
export const VIEW_H = 720;
export const GROUND_Y = 600;
export const STEP = 1 / 60;
export const BEST_KEY = 'gobble-getaway-best';

// The run is 1000 metres from the farmyard gate to the forest gate.
export const ESCAPE_METERS = 1000;
export const PX_PER_METER = 12;

// The turkey never moves across the screen; the world scrolls past it instead.
export const TURKEY_X = 300;
export const TURKEY_W = 64;
export const TURKEY_H = 72;
export const SLIDE_H = 38;
export const GRAVITY = 2000;
export const JUMP_VY = -950;
export const SLIDE_TIME = 0.7;

// The farmer trails behind by this many pixels. A hit closes the gap; corn
// and a good hiding spot open it back up. At zero the farmer grabs the turkey.
export const GAP_START = 170;
export const GAP_MAX = 250;
export const GAP_CATCH = 34;
export const GAP_HIT = 46;
export const GAP_CORN = 12;
export const GAP_HIDE = 55;

export const FEATHERS = 3;
export const CORN_SCORE = 25;
export const PIE_SCORE = 150;
export const HIDE_TIME = 1.6;

// Speed grows with distance so the kitchen feels faster than the farmyard.
export function runSpeed(meters) {
  return Math.min(430, 272 + meters * 0.16);
}

// The three legs of the escape, each with its own palette and hazards.
export const STAGES = [
  { name: 'The Farmyard', until: 300, sky: ['#ffd98a', '#ff9e5e'], hill: '#7fae4e', ground: '#8a5a2b', grass: '#5d8f3e' },
  { name: 'The Barn', until: 650, sky: ['#ffb36b', '#e56b3d'], hill: '#6d8a3f', ground: '#7a4a24', grass: '#4f7a33' },
  { name: 'The Kitchen', until: 1000, sky: ['#ff8f6b', '#c94b3a'], hill: '#5d5a4a', ground: '#6e3f22', grass: '#7a6a4a' },
];

export function stageFor(meters) {
  for (let i = 0; i < STAGES.length; i += 1) {
    if (meters < STAGES[i].until) return i;
  }
  return STAGES.length - 1;
}
