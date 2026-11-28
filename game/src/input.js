// Keyboard and mouse input. One-shot presses (confirm, jump, pause, mute) are
// queued as bit flags and taken once by the loop, so a press between two frames
// is never lost and never counted twice. Held keys report their state live:
// Down slides (and hides in a haystack), Left/Right nudge the running pace.
export const ACTION_CONFIRM = 1;
export const ACTION_JUMP = 2;
export const ACTION_PAUSE = 4;
export const ACTION_MUTE = 8;

const JUMP_KEYS = new Set(['Space', 'ArrowUp', 'KeyW']);
const SLIDE_KEYS = new Set(['ArrowDown', 'KeyS']);
const PACE_LEFT = new Set(['ArrowLeft', 'KeyA']);
const PACE_RIGHT = new Set(['ArrowRight', 'KeyD']);
const CONFIRM_KEYS = new Set(['Enter']);
const PAUSE_KEYS = new Set(['KeyP', 'Escape']);
const MUTE_KEYS = new Set(['KeyM']);

export function createInput(canvas) {
  let slide = false;
  let paceLeft = false;
  let paceRight = false;
  let actions = 0;
  let clickX = -1;
  let clickY = -1;

  window.addEventListener('keydown', (event) => {
    if (JUMP_KEYS.has(event.code)) {
      if (!event.repeat) actions |= ACTION_JUMP;
    } else if (SLIDE_KEYS.has(event.code)) slide = true;
    else if (PACE_LEFT.has(event.code)) paceLeft = true;
    else if (PACE_RIGHT.has(event.code)) paceRight = true;
    else if (CONFIRM_KEYS.has(event.code)) {
      if (!event.repeat) actions |= ACTION_CONFIRM;
    } else if (PAUSE_KEYS.has(event.code)) {
      if (!event.repeat) actions |= ACTION_PAUSE;
    } else if (MUTE_KEYS.has(event.code)) {
      if (!event.repeat) actions |= ACTION_MUTE;
    } else return;
    event.preventDefault();
  });
  window.addEventListener('keyup', (event) => {
    if (SLIDE_KEYS.has(event.code)) slide = false;
    else if (PACE_LEFT.has(event.code)) paceLeft = false;
    else if (PACE_RIGHT.has(event.code)) paceRight = false;
  });
  // A key released while the tab is hidden never sends keyup: let go on blur.
  window.addEventListener('blur', () => {
    slide = false;
    paceLeft = false;
    paceRight = false;
  });
  // A click during play is a jump; on a menu it is a confirm at that point.
  canvas.addEventListener('pointerdown', (event) => {
    const rect = canvas.getBoundingClientRect();
    clickX = ((event.clientX - rect.left) / rect.width) * 1280;
    clickY = ((event.clientY - rect.top) / rect.height) * 720;
    actions |= ACTION_JUMP | ACTION_CONFIRM;
  });

  return {
    sliding() { return slide; },
    /** -1 to ease off (farmer closes in, obstacles arrive slower), 1 to sprint (pull away, obstacles arrive faster), 0 to hold pace. */
    pace() { return (paceRight ? 1 : 0) - (paceLeft ? 1 : 0); },
    takeActions() {
      const taken = actions;
      actions = 0;
      return taken;
    },
    /** The last click in 1280x720 logical coordinates, or -1 when there was none. */
    takeClick() {
      const point = { x: clickX, y: clickY };
      clickX = -1;
      clickY = -1;
      return point;
    },
  };
}
