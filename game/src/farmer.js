// The farmer: he trails the turkey by a gap in pixels and has two moods.
// Chasing, he closes in whenever the turkey stumbles and falls back when the
// turkey eats corn or slips away. Searching, he has lost the turkey in a
// haystack: he stops, looks around, then gives up and the gap opens again.
import { GAP_CATCH, GAP_HIDE, GAP_MAX, GAP_START, HIDE_TIME } from './config.js';

export const FARMER_CHASE = 'chase';
export const FARMER_SEARCH = 'search';

export function createFarmer() {
  const farmer = { gap: GAP_START, mood: FARMER_CHASE, searchTimer: 0, runCycle: 0 };

  function reset() {
    farmer.gap = GAP_START;
    farmer.mood = FARMER_CHASE;
    farmer.searchTimer = 0;
    farmer.runCycle = 0;
  }

  function open(amount) {
    farmer.gap = Math.min(GAP_MAX, farmer.gap + amount);
  }

  function close(amount) {
    farmer.gap = Math.max(0, farmer.gap - amount);
  }

  function startSearch() {
    farmer.mood = FARMER_SEARCH;
    farmer.searchTimer = HIDE_TIME;
  }

  // Advance one step. Returns 'caught' when the farmer reaches the turkey.
  function step(dt, turkeyHidden, sprint) {
    farmer.runCycle += dt * (turkeyHidden ? 2 : 14);
    if (farmer.mood === FARMER_SEARCH) {
      farmer.searchTimer -= dt;
      if (farmer.searchTimer <= 0) {
        farmer.mood = FARMER_CHASE;
        open(GAP_HIDE);
      }
      return null;
    }
    if (turkeyHidden) return null;
    // Sprinting opens the gap (the turkey pulls away) but the world scrolls
    // faster, so obstacles arrive sooner. Easing off buys reaction time and
    // lets the farmer close in. Holding pace, the gap creeps back slowly.
    if (sprint > 0) farmer.gap += 30 * dt;
    else if (sprint < 0) farmer.gap -= 22 * dt;
    else farmer.gap = Math.min(GAP_MAX, farmer.gap + 3 * dt);
    if (farmer.gap <= GAP_CATCH) return 'caught';
    return null;
  }

  return { farmer, reset, open, close, startSearch, step };
}
