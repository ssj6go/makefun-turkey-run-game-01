// Everything the turkey meets on the road: fences and ovens to jump, a low
// beam to slide under, a swinging carving knife to time, haystacks to hide in,
// and corn and pumpkin pie to eat. Spawning is distance-driven: the next thing
// appears a random stretch ahead, closer together as the run gets faster.
import { GROUND_Y, VIEW_W } from './config.js';

export const KIND_FENCE = 'fence';
export const KIND_OVEN = 'oven';
export const KIND_BEAM = 'beam';
export const KIND_KNIFE = 'knife';
export const KIND_HAY = 'hay';
export const KIND_CORN = 'corn';
export const KIND_PIE = 'pie';

const HAZARDS = {
  [KIND_FENCE]: { width: 26, height: 62 },
  [KIND_OVEN]: { width: 72, height: 108 },
  [KIND_BEAM]: { width: 72, height: 18, hang: 52 },
  [KIND_KNIFE]: { width: 44, height: 74 },
  [KIND_HAY]: { width: 112, height: 82 },
  [KIND_CORN]: { width: 34, height: 44 },
  [KIND_PIE]: { width: 44, height: 30 },
};

function hazardTable(stage) {
  if (stage === 0) return [KIND_FENCE, KIND_FENCE, KIND_BEAM, KIND_CORN, KIND_CORN, KIND_HAY];
  if (stage === 1) return [KIND_FENCE, KIND_BEAM, KIND_KNIFE, KIND_HAY, KIND_CORN, KIND_OVEN, KIND_PIE];
  return [KIND_OVEN, KIND_KNIFE, KIND_KNIFE, KIND_BEAM, KIND_FENCE, KIND_CORN, KIND_PIE];
}

export function createObstacles(random) {
  const items = [];
  let nextAtMeters = 14;

  function reset() {
    items.length = 0;
    nextAtMeters = 14;
  }

  function spawn(kind, meters, x) {
    const size = HAZARDS[kind];
    const item = { kind, x, width: size.width, height: size.height, active: true, passed: false, phase: random.range(0, Math.PI * 2), air: false };
    if (kind === KIND_BEAM) item.y = GROUND_Y - size.hang - size.height;
    else if (kind === KIND_KNIFE) item.y = 130;
    else if (kind === KIND_CORN) {
      item.air = random.next() < 0.45;
      item.y = item.air ? GROUND_Y - 150 : GROUND_Y - size.height;
    } else if (kind === KIND_PIE) item.y = GROUND_Y - size.height;
    else item.y = GROUND_Y - size.height;
    items.push(item);
    return item;
  }

  // Lay out the next stretch of road once the turkey has run past the mark.
  function maybeSpawn(meters, stage) {
    if (meters < nextAtMeters) return;
    const kind = random.pick(hazardTable(stage));
    spawn(kind, meters, VIEW_W + random.range(40, 160));
    // A second corn cob sometimes trails a hazard, as a reward for the jump.
    if (random.next() < 0.3) {
      const corn = spawn(KIND_CORN, meters, VIEW_W + random.range(220, 320));
      corn.air = true;
      corn.y = GROUND_Y - 150;
    }
    nextAtMeters = meters + random.range(24, 40) * (1 - stage * 0.05);
  }

  // The swinging knife's blade position: it hangs from a beam and sweeps.
  function knifeBlade(item, time) {
    const pivotX = item.x + item.width / 2;
    const pivotY = item.y;
    const length = 380;
    const angle = Math.sin(time * 1.9 + item.phase) * 0.55;
    return {
      x: pivotX + Math.sin(angle) * length - 20,
      y: pivotY + Math.cos(angle) * length - 10,
      width: 40,
      height: 64,
      angle,
    };
  }

  function box(item, time) {
    if (item.kind === KIND_KNIFE) return knifeBlade(item, time);
    return { x: item.x, y: item.y, width: item.width, height: item.height };
  }

  return { items, reset, maybeSpawn, spawn, knifeBlade, box };
}
