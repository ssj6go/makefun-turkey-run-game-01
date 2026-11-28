// The game's rules and state, with no drawing and no browser in it: the run's
// distance and score, the turkey, the farmer, the obstacles, and how they meet.
// step() advances one fixed step and returns what happened as bit flags, so the
// caller can play sounds and switch screens without the world knowing about them.
import {
  CORN_SCORE, ESCAPE_METERS, FEATHERS, GAP_CATCH, GAP_CORN, GAP_HIT, GROUND_Y, HIDE_TIME,
  PIE_SCORE, PX_PER_METER, runSpeed, stageFor,
} from './config.js';
import { createTurkey } from './turkey.js';
import { createFarmer } from './farmer.js';
import {
  KIND_BEAM, KIND_CORN, KIND_HAY, KIND_PIE, createObstacles,
} from './obstacles.js';

export const EVENT_HIT = 1;
export const EVENT_PICKUP = 2;
export const EVENT_CAUGHT = 4;
export const EVENT_ESCAPED = 8;
export const EVENT_HIDE = 16;
export const EVENT_LAND = 32;
export const EVENT_JUMP = 64;

export const OUTCOME_NONE = 'none';
export const OUTCOME_CAUGHT = 'caught';
export const OUTCOME_ESCAPED = 'escaped';

function overlaps(a, b) {
  return a.x < b.x + b.width && a.x + a.width > b.x && a.y < b.y + b.height && a.y + a.height > b.y;
}

export function createWorld(random) {
  const turkey = createTurkey();
  const farmer = createFarmer();
  const obstacles = createObstacles(random);
  const state = {
    distancePx: 0,
    score: 0,
    // One-off bonuses (pie, escaping) kept apart from the distance score so
    // the per-step recompute below never wipes them out.
    bonus: 0,
    corn: 0,
    feathers: FEATHERS,
    stage: 0,
    time: 0,
    outcome: OUTCOME_NONE,
    over: false,
    speed: 0,
    // Little bursts and puffs the renderer draws: {x, y, vx, vy, life, color, size}.
    particles: [],
  };

  function meters() {
    return state.distancePx / PX_PER_METER;
  }

  function reset() {
    state.distancePx = 0;
    state.score = 0;
    state.bonus = 0;
    state.corn = 0;
    state.feathers = FEATHERS;
    state.stage = 0;
    state.time = 0;
    state.outcome = OUTCOME_NONE;
    state.over = false;
    state.speed = 0;
    state.particles.length = 0;
    turkey.reset();
    farmer.reset();
    obstacles.reset();
  }

  function burst(x, y, color, count, power) {
    for (let i = 0; i < count; i += 1) {
      state.particles.push({
        x, y,
        vx: (random.next() - 0.5) * power,
        vy: -random.next() * power * 0.8,
        life: random.range(0.3, 0.7),
        color,
        size: random.range(3, 7),
      });
    }
  }

  function dust() {
    state.particles.push({
      x: turkey.turkey.x + 8,
      y: GROUND_Y - 4,
      vx: -40 - random.next() * 40,
      vy: -20 - random.next() * 30,
      life: 0.4,
      color: '#d8c49a',
      size: 5,
    });
  }

  function hitTurkey() {
    state.feathers -= 1;
    farmer.close(GAP_HIT);
    turkey.turkey.invulnerable = 1.4;
    burst(turkey.turkey.x + 32, turkey.turkey.y + 30, '#e8a33c', 14, 260);
    burst(turkey.turkey.x + 32, turkey.turkey.y + 30, '#a0522d', 8, 180);
    if (state.feathers <= 0 || farmer.farmer.gap <= GAP_CATCH) {
      state.over = true;
      state.outcome = OUTCOME_CAUGHT;
      return EVENT_HIT | EVENT_CAUGHT;
    }
    return EVENT_HIT;
  }

  // One fixed step of a run in progress. `controls` carries jump (edge), slide
  // (held) and pace (-1, 0, 1). With `attract` set the turkey runs on its own
  // behind the title screen: nothing scores and nothing can catch it.
  function step(dt, controls, attract) {
    let events = 0;
    if (state.over) return events;
    state.time += dt;
    const m = meters();
    state.stage = stageFor(m);
    const pace = controls.pace;
    const speed = runSpeed(m) * (pace > 0 ? 1.18 : pace < 0 ? 0.82 : 1);
    state.speed = speed;

    if (controls.jump && turkey.jump()) events |= EVENT_JUMP;
    if (!attract) {
      if (turkey.turkey.hidden) {
        turkey.turkey.hideTimer += dt;
        if (turkey.turkey.hideTimer > HIDE_TIME) turkey.emerge();
      }
      const caught = farmer.step(dt, turkey.turkey.hidden, pace);
      if (caught === 'caught') {
        state.over = true;
        state.outcome = OUTCOME_CAUGHT;
        return EVENT_CAUGHT;
      }
    }

    const landed = turkey.step(dt, controls.slide, speed);
    if (landed === 'landed') events |= EVENT_LAND;

    if (!turkey.turkey.hidden) {
      state.distancePx += speed * dt;
      state.score = Math.floor(meters()) + state.corn * CORN_SCORE + state.bonus;
      if (Math.floor(state.time * 8) !== Math.floor((state.time - dt) * 8) && turkey.turkey.grounded) dust();
    }

    obstacles.maybeSpawn(meters(), state.stage);
    const items = obstacles.items;
    for (let i = items.length - 1; i >= 0; i -= 1) {
      const item = items[i];
      if (!item.active) continue;
      item.x -= speed * dt;
      if (item.x + item.width < -80) {
        items.splice(i, 1);
        continue;
      }
      if (attract) continue;
      // A hidden turkey cannot be hit and cannot eat: it is inside the hay.
      if (turkey.turkey.hidden) continue;
      const body = turkey.box();
      if (item.kind === KIND_HAY) {
        // Ducking into a haystack while the farmer is close hides the turkey.
        if (controls.slide && turkey.turkey.grounded && !turkey.turkey.hidden && overlaps(body, obstacles.box(item, state.time))) {
          if (turkey.hide()) {
            farmer.startSearch();
            events |= EVENT_HIDE;
          }
        }
        continue;
      }
      if (item.kind === KIND_CORN || item.kind === KIND_PIE) {
        if (overlaps(body, obstacles.box(item, state.time))) {
          item.active = false;
          if (item.kind === KIND_CORN) {
            state.corn += 1;
            farmer.open(GAP_CORN);
            burst(item.x + 17, item.y + 22, '#f2c94c', 8, 140);
          } else {
            state.feathers = Math.min(FEATHERS, state.feathers + 1);
            state.bonus += PIE_SCORE;
            burst(item.x + 22, item.y + 15, '#d2691e', 10, 160);
          }
          events |= EVENT_PICKUP;
        }
        continue;
      }
      // Hazards: a low beam only hurts a turkey that is not sliding.
      if (item.kind === KIND_BEAM && turkey.turkey.sliding) continue;
      if (turkey.turkey.invulnerable > 0) continue;
      if (overlaps(body, obstacles.box(item, state.time))) {
        item.active = false;
        events |= hitTurkey();
        if (state.over) return events;
      }
    }

    for (let i = state.particles.length - 1; i >= 0; i -= 1) {
      const p = state.particles[i];
      p.life -= dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vy += 500 * dt;
      if (p.life <= 0) state.particles.splice(i, 1);
    }

    if (meters() >= ESCAPE_METERS) {
      state.over = true;
      state.outcome = OUTCOME_ESCAPED;
      state.bonus += 500;
      state.score = Math.floor(meters()) + state.corn * CORN_SCORE + state.bonus;
      events |= EVENT_ESCAPED;
    }
    return events;
  }

  reset();
  return { state, turkey, farmer, obstacles, meters, reset, step };
}
