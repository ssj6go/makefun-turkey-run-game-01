// The screenshot scenes behind ?shot=title|play|escaped|caught. Each one runs
// the real rules forward from a fresh world, steered by a simple autopilot, so
// the frame is what a short game really looks like and the same seed always
// gives the same frame. The play pilot jumps and slides in time; the caught
// pilot never reacts at all, so the farmer catches it, as a careless player is.
import { STEP, TURKEY_X } from './config.js';
import { KIND_BEAM, KIND_FENCE, KIND_KNIFE, KIND_OVEN } from './obstacles.js';
import { OUTCOME_CAUGHT, OUTCOME_ESCAPED } from './world.js';
import { SCREEN_CAUGHT, SCREEN_ESCAPED, SCREEN_PLAY, SCREEN_TITLE } from './render.js';

const TITLE_SECONDS = 4;
const PLAY_SECONDS = 24;
const LIMIT_SECONDS = 900;

/** The nearest thing ahead of the turkey that can hurt it: fences, ovens, low
 * beams and knives only — corn and haystacks never count, or the pilot would
 * chase a cob straight into the fence behind it. */
function nearestHazard(world) {
  let found = null;
  for (const item of world.obstacles.items) {
    if (!item.active) continue;
    if (item.kind !== KIND_FENCE && item.kind !== KIND_OVEN && item.kind !== KIND_BEAM && item.kind !== KIND_KNIFE) continue;
    if (item.x + item.width < TURKEY_X) continue;
    if (found === null || item.x < found.x) found = item;
  }
  return found;
}

function autopilot(world, careful) {
  const t = world.turkey.turkey;
  if (!careful || t.hidden) return { jump: false, slide: false, pace: 0 };
  const hazard = nearestHazard(world);
  if (hazard === null) return { jump: false, slide: false, pace: 1 };
  const distance = hazard.x - (TURKEY_X + 64);
  if (hazard.kind === KIND_BEAM) {
    return { jump: false, slide: distance < 170, pace: 0 };
  }
  if (hazard.kind === KIND_KNIFE) {
    // The blade swings wide of its pivot, so judge by the blade itself: jump
    // only while it hangs low near the turkey, and run under it while it is
    // swung up — its arc then clears the turkey's head.
    const blade = world.obstacles.knifeBlade(hazard, world.state.time);
    const bladeDistance = blade.x - (TURKEY_X + 64);
    const low = blade.y > 480;
    return { jump: low && bladeDistance < 150 && t.grounded, slide: false, pace: 0 };
  }
  if (hazard.kind === KIND_FENCE || hazard.kind === KIND_OVEN) {
    return { jump: distance < 150 && t.grounded, slide: false, pace: 0 };
  }
  return { jump: false, slide: false, pace: 1 };
}

/**
 * Set `world` to the named scene and return the screen to draw over it and
 * the best score to show. Unknown names stage the title.
 */
export function stageShot(name, world) {
  world.reset();
  if (name !== 'play' && name !== 'escaped' && name !== 'caught') {
    for (let i = 0; i < TITLE_SECONDS / STEP; i += 1) {
      world.step(STEP, { jump: false, slide: false, pace: 0 }, true);
    }
    return { screen: SCREEN_TITLE, best: 1234 };
  }
  const careful = name !== 'caught';
  const limit = name === 'play' ? PLAY_SECONDS : LIMIT_SECONDS;
  let outcome = null;
  for (let i = 0; i < limit / STEP; i += 1) {
    world.step(STEP, autopilot(world, careful), false);
    if (world.state.over) {
      outcome = world.state.outcome;
      break;
    }
  }
  if (outcome === OUTCOME_ESCAPED) return { screen: SCREEN_ESCAPED, best: world.state.score };
  if (outcome === OUTCOME_CAUGHT) return { screen: SCREEN_CAUGHT, best: world.state.score };
  return { screen: SCREEN_PLAY, best: world.state.score };
}
