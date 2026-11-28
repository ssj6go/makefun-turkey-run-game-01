// The turkey itself: its body on the ground line, its vertical speed, and the
// three moves — jump, slide, and hiding in a haystack. It never advances across
// the screen; the world scrolls under it, so its x stays fixed.
import { GRAVITY, GROUND_Y, JUMP_VY, SLIDE_H, SLIDE_TIME, TURKEY_H, TURKEY_W, TURKEY_X } from './config.js';

export function createTurkey() {
  const turkey = {
    x: TURKEY_X,
    y: GROUND_Y - TURKEY_H,
    vy: 0,
    grounded: true,
    sliding: false,
    slideTimer: 0,
    hidden: false,
    hideTimer: 0,
    hideCooldown: 0,
    // Brief grace after a hit, during which a second hit cannot land.
    invulnerable: 0,
    runCycle: 0,
    wasGrounded: true,
  };

  function height() {
    return turkey.sliding ? SLIDE_H : TURKEY_H;
  }

  function box() {
    const h = height();
    return { x: turkey.x + 6, y: turkey.y + (TURKEY_H - h), width: TURKEY_W - 12, height: h };
  }

  function jump() {
    if (turkey.hidden || !turkey.grounded) return false;
    turkey.vy = JUMP_VY;
    turkey.grounded = false;
    turkey.sliding = false;
    turkey.slideTimer = 0;
    return true;
  }

  function startSlide() {
    if (!turkey.grounded || turkey.hidden) return;
    turkey.sliding = true;
    turkey.slideTimer = SLIDE_TIME;
  }

  function hide() {
    if (!turkey.grounded || turkey.hideCooldown > 0) return false;
    turkey.hidden = true;
    turkey.hideTimer = 0;
    turkey.sliding = false;
    return true;
  }

  function emerge() {
    turkey.hidden = false;
    turkey.hideCooldown = 1.2;
  }

  // Advance one step. Returns 'landed' on the step the turkey touches down.
  function step(dt, wantSlide, speed) {
    turkey.runCycle += dt * speed * 0.045;
    if (turkey.invulnerable > 0) turkey.invulnerable = Math.max(0, turkey.invulnerable - dt);
    if (turkey.hideCooldown > 0) turkey.hideCooldown -= dt;
    if (turkey.hidden) return null;
    if (wantSlide && turkey.grounded) startSlide();
    if (turkey.sliding) {
      turkey.slideTimer -= dt;
      if (turkey.slideTimer <= 0) turkey.sliding = false;
    }
    if (!turkey.grounded) {
      turkey.vy += GRAVITY * dt;
      turkey.y += turkey.vy * dt;
      if (turkey.y >= GROUND_Y - TURKEY_H) {
        turkey.y = GROUND_Y - TURKEY_H;
        turkey.vy = 0;
        turkey.grounded = true;
      }
    }
    const landed = !turkey.wasGrounded && turkey.grounded;
    turkey.wasGrounded = turkey.grounded;
    return landed ? 'landed' : null;
  }

  function reset() {
    turkey.y = GROUND_Y - TURKEY_H;
    turkey.vy = 0;
    turkey.grounded = true;
    turkey.sliding = false;
    turkey.slideTimer = 0;
    turkey.hidden = false;
    turkey.hideTimer = 0;
    turkey.hideCooldown = 0;
    turkey.invulnerable = 0;
    turkey.runCycle = 0;
    turkey.wasGrounded = true;
  }

  return { turkey, height, box, jump, startSlide, hide, emerge, step, reset };
}
