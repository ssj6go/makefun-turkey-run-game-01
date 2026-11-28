// Drawing only: the world's state and the current screen in, pixels out. The
// 1280x720 playfield is scaled to fit the window and centred. Everything is
// flat vector art drawn from code — the turkey, the farmer, the farm and the
// kitchen — in one autumn palette per stage, so the scene reads at a glance
// even shrunk to a contact sheet.
import { ESCAPE_METERS, FEATHERS, GAP_CATCH, GAP_MAX, GROUND_Y, PX_PER_METER, STAGES, VIEW_H, VIEW_W } from './config.js';
import { KIND_BEAM, KIND_CORN, KIND_FENCE, KIND_HAY, KIND_KNIFE, KIND_OVEN, KIND_PIE } from './obstacles.js';
import { FARMER_SEARCH } from './farmer.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_CAUGHT = 'caught';
export const SCREEN_ESCAPED = 'escaped';

export const START_BUTTON = { x: 440, y: 596, width: 400, height: 64 };
export const AGAIN_BUTTON = { x: 440, y: 560, width: 400, height: 64 };

const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';
const INK = '#3a2410';
const PAPER = '#fff6e0';

// Fixed clouds and tufts, placed by a tiny deterministic shuffle so the sky
// never changes between frames.
const CLOUDS = [90, 320, 560, 820, 1050].map((x, i) => ({ x, y: 90 + (i % 3) * 30, s: 0.7 + (i % 3) * 0.3 }));
const TUFTS = Array.from({ length: 26 }, (_, i) => ({ at: (i * 173) % 1280, h: 8 + (i % 3) * 4 }));

export function createRenderer(canvas) {
  const context = canvas.getContext('2d');
  const view = { scale: 1, x: 0, y: 0 };

  function resize() {
    const ratio = window.devicePixelRatio || 1;
    const width = Math.round(window.innerWidth * ratio);
    const height = Math.round(window.innerHeight * ratio);
    canvas.width = width;
    canvas.height = height;
    view.scale = Math.min(width / VIEW_W, height / VIEW_H);
    view.x = (width - VIEW_W * view.scale) / 2;
    view.y = (height - VIEW_H * view.scale) / 2;
  }

  const fonts = new Map();
  function text(value, x, y, size, color, align, weight = '700') {
    if (!fonts.has(size + weight)) fonts.set(size + weight, `${weight} ${size}px ${FONT}`);
    context.font = fonts.get(size + weight);
    context.fillStyle = color;
    context.textAlign = align;
    context.textBaseline = 'alphabetic';
    context.fillText(value, x, y);
  }

  function roundRect(x, y, w, h, r) {
    context.beginPath();
    context.moveTo(x + r, y);
    context.arcTo(x + w, y, x + w, y + h, r);
    context.arcTo(x + w, y + h, x, y + h, r);
    context.arcTo(x, y + h, x, y, r);
    context.arcTo(x, y, x + w, y, r);
    context.closePath();
  }

  function drawSky(stage, scroll) {
    const palette = STAGES[stage];
    const gradient = context.createLinearGradient(0, 0, 0, GROUND_Y);
    gradient.addColorStop(0, palette.sky[0]);
    gradient.addColorStop(1, palette.sky[1]);
    context.fillStyle = gradient;
    context.fillRect(0, 0, VIEW_W, GROUND_Y);
    // Low autumn sun.
    context.fillStyle = '#fff3c4';
    context.beginPath();
    context.arc(1080, 110, 52, 0, Math.PI * 2);
    context.fill();
    context.fillStyle = 'rgba(255,243,196,0.35)';
    context.beginPath();
    context.arc(1080, 110, 78, 0, Math.PI * 2);
    context.fill();
    context.fillStyle = 'rgba(255,255,255,0.85)';
    for (const cloud of CLOUDS) {
      const cx = ((cloud.x - scroll * 0.08) % 1400 + 1400) % 1400 - 60;
      context.beginPath();
      context.ellipse(cx, cloud.y, 52 * cloud.s, 20 * cloud.s, 0, 0, Math.PI * 2);
      context.ellipse(cx + 34 * cloud.s, cloud.y + 6, 36 * cloud.s, 16 * cloud.s, 0, 0, Math.PI * 2);
      context.fill();
    }
    // Rolling hills, two layers of parallax.
    context.fillStyle = palette.hill;
    context.beginPath();
    context.moveTo(0, GROUND_Y);
    for (let x = 0; x <= VIEW_W; x += 80) {
      const sx = x - ((scroll * 0.15) % 160);
      context.lineTo(sx, GROUND_Y - 90 - Math.sin((x + scroll * 0.15) * 0.004) * 34);
    }
    context.lineTo(VIEW_W, GROUND_Y);
    context.closePath();
    context.fill();
  }

  function drawGround(stage, scroll, meters) {
    const palette = STAGES[stage];
    context.fillStyle = palette.ground;
    context.fillRect(0, GROUND_Y, VIEW_W, VIEW_H - GROUND_Y);
    context.fillStyle = palette.grass;
    context.fillRect(0, GROUND_Y, VIEW_W, 14);
    // Grass tufts scrolling with the road.
    context.strokeStyle = palette.grass;
    context.lineWidth = 3;
    for (const tuft of TUFTS) {
      const x = ((tuft.at - scroll) % 1280 + 1280) % 1280;
      context.beginPath();
      context.moveTo(x, GROUND_Y + 4);
      context.lineTo(x - 4, GROUND_Y - tuft.h);
      context.moveTo(x + 4, GROUND_Y + 4);
      context.lineTo(x + 8, GROUND_Y - tuft.h);
      context.stroke();
    }
    // Stage dressing: a red barn in the middle leg, kitchen tiles in the last.
    if (stage === 1) {
      const bx = ((900 - scroll * 0.35) % 1600 + 1600) % 1600 - 160;
      context.fillStyle = '#a83c2a';
      context.fillRect(bx, GROUND_Y - 150, 150, 150);
      context.fillStyle = '#7c2a1d';
      context.beginPath();
      context.moveTo(bx - 12, GROUND_Y - 150);
      context.lineTo(bx + 75, GROUND_Y - 210);
      context.lineTo(bx + 162, GROUND_Y - 150);
      context.closePath();
      context.fill();
      context.fillStyle = '#fff6e0';
      context.fillRect(bx + 55, GROUND_Y - 90, 40, 90);
    }
    if (stage === 2) {
      // Kitchen windows, glowing warm, drifting slowly with the house.
      for (let i = 0; i < 3; i += 1) {
        const wx = ((i * 430 - scroll * 0.1) % 1400 + 1400) % 1400 - 60;
        context.fillStyle = 'rgba(255,220,150,0.30)';
        context.fillRect(wx, 110, 110, 130);
        context.strokeStyle = 'rgba(255,246,224,0.55)';
        context.lineWidth = 5;
        context.strokeRect(wx, 110, 110, 130);
        context.beginPath();
        context.moveTo(wx + 55, 110);
        context.lineTo(wx + 55, 240);
        context.moveTo(wx, 175);
        context.lineTo(wx + 110, 175);
        context.stroke();
      }
    }
    // The forest gate: two pines and an arch, waiting at the 1000 m mark.
    const gateX = 300 + (ESCAPE_METERS - meters) * PX_PER_METER;
    if (gateX > -120 && gateX < VIEW_W + 120) {
      context.fillStyle = '#2e5d33';
      for (const px of [gateX - 110, gateX + 110]) {
        context.beginPath();
        context.moveTo(px - 46, GROUND_Y);
        context.lineTo(px, GROUND_Y - 190);
        context.lineTo(px + 46, GROUND_Y);
        context.closePath();
        context.fill();
      }
      context.strokeStyle = '#6b4a26';
      context.lineWidth = 14;
      context.beginPath();
      context.arc(gateX, GROUND_Y - 6, 96, Math.PI, 0);
      context.stroke();
      text('FREEDOM', gateX, GROUND_Y - 108, 22, '#fff6e0', 'center');
    }
  }

  function drawTurkey(t, time) {
    if (t.hidden) return;
    const x = t.x;
    const y = t.y;
    const sliding = t.sliding;
    const blink = t.invulnerable > 0 && Math.floor(time * 10) % 2 === 0;
    if (blink) context.globalAlpha = 0.35;
    const legSwing = Math.sin(t.runCycle) * (t.grounded && !sliding ? 10 : 0);
    // Legs.
    context.strokeStyle = '#e8a33c';
    context.lineWidth = 5;
    context.beginPath();
    context.moveTo(x + 26, y + 58);
    context.lineTo(x + 26 + legSwing, GROUND_Y + 2);
    context.moveTo(x + 40, y + 58);
    context.lineTo(x + 40 - legSwing, GROUND_Y + 2);
    context.stroke();
    // Tail fan: five feathers fanning behind.
    const fan = ['#a0522d', '#d2691e', '#e8a33c', '#c96a2e', '#8a5230'];
    for (let i = 0; i < 5; i += 1) {
      const angle = -0.9 + i * 0.45;
      context.save();
      context.translate(x + 12, y + 34);
      context.rotate(angle);
      context.fillStyle = fan[i];
      context.beginPath();
      context.ellipse(-16, 0, 22, 9, 0, 0, Math.PI * 2);
      context.fill();
      context.restore();
    }
    // Body: low and long while sliding, round while running.
    context.fillStyle = '#8a5230';
    context.beginPath();
    if (sliding) context.ellipse(x + 34, y + 52, 34, 16, 0, 0, Math.PI * 2);
    else context.ellipse(x + 34, y + 36, 30, 32, 0, 0, Math.PI * 2);
    context.fill();
    // Wing.
    context.fillStyle = '#6d3f22';
    context.beginPath();
    context.ellipse(x + 30, y + 40, 16, 12, -0.4, 0, Math.PI * 2);
    context.fill();
    if (!sliding) {
      // Head, beak and wattle, looking right toward the escape.
      context.fillStyle = '#c9d2e3';
      context.beginPath();
      context.arc(x + 56, y + 12, 11, 0, Math.PI * 2);
      context.fill();
      context.fillStyle = '#e8a33c';
      context.beginPath();
      context.moveTo(x + 64, y + 10);
      context.lineTo(x + 76, y + 14);
      context.lineTo(x + 64, y + 18);
      context.closePath();
      context.fill();
      context.fillStyle = '#e5534b';
      context.beginPath();
      context.ellipse(x + 60, y + 24, 4, 7, 0, 0, Math.PI * 2);
      context.fill();
      context.fillStyle = INK;
      context.beginPath();
      context.arc(x + 59, y + 9, 2, 0, Math.PI * 2);
      context.fill();
    }
    context.globalAlpha = 1;
  }

  function drawFarmer(f, time) {
    const gap = f.gap;
    const x = 300 - gap - 40;
    if (x < -120) return;
    const y = GROUND_Y - 108;
    const swing = Math.sin(f.runCycle) * (f.mood === FARMER_SEARCH ? 2 : 12);
    // Legs in blue overalls.
    context.strokeStyle = '#2e4a7a';
    context.lineWidth = 8;
    context.beginPath();
    context.moveTo(x + 26, y + 62);
    context.lineTo(x + 26 + swing, GROUND_Y + 2);
    context.moveTo(x + 40, y + 62);
    context.lineTo(x + 40 - swing, GROUND_Y + 2);
    context.stroke();
    // Red shirt and overalls.
    context.fillStyle = '#c0392b';
    context.fillRect(x + 14, y + 26, 40, 40);
    context.fillStyle = '#2e4a7a';
    context.fillRect(x + 14, y + 52, 40, 18);
    // Head with straw hat and moustache.
    context.fillStyle = '#f2c89b';
    context.beginPath();
    context.arc(x + 34, y + 14, 13, 0, Math.PI * 2);
    context.fill();
    context.fillStyle = '#e8c33c';
    context.fillRect(x + 12, y - 2, 44, 6);
    context.fillRect(x + 22, y - 14, 24, 14);
    context.fillStyle = INK;
    context.fillRect(x + 36, y + 16, 14, 4);
    // Pitchfork, held high while chasing.
    context.strokeStyle = '#7a5a30';
    context.lineWidth = 4;
    context.beginPath();
    context.moveTo(x + 52, y + 30);
    context.lineTo(x + 66, y - 26);
    context.stroke();
    context.strokeStyle = '#c9ced6';
    context.lineWidth = 3;
    for (const dx of [-6, 0, 6]) {
      context.beginPath();
      context.moveTo(x + 66 + dx, y - 26);
      context.lineTo(x + 66 + dx, y - 40);
      context.stroke();
    }
    if (f.mood === FARMER_SEARCH) {
      text('?', x + 34, y - 34, 34, '#fff6e0', 'center');
      text('Where did that bird go?!', x + 34, y - 52, 18, '#fff6e0', 'center');
    }
  }

  function drawObstacle(item, time) {
    if (item.kind === KIND_FENCE) {
      context.fillStyle = '#7a5a30';
      context.fillRect(item.x, item.y, 6, item.height);
      context.fillRect(item.x + item.width - 6, item.y, 6, item.height);
      context.fillRect(item.x - 4, item.y + 12, item.width + 8, 8);
      context.fillRect(item.x - 4, item.y + 34, item.width + 8, 8);
      return;
    }
    if (item.kind === KIND_OVEN) {
      // A hot oven, door glowing: jump it, never touch it.
      context.fillStyle = '#3d3d46';
      context.fillRect(item.x, item.y, item.width, item.height);
      context.fillStyle = '#ff7b2f';
      context.fillRect(item.x + 14, item.y + 18, item.width - 28, 52);
      context.fillStyle = '#ffd23c';
      context.fillRect(item.x + 22, item.y + 26, item.width - 44, 36);
      context.fillStyle = '#c9ced6';
      context.fillRect(item.x + 10, item.y + 78, item.width - 20, 8);
      context.fillStyle = '#e5534b';
      for (let i = 0; i < 3; i += 1) {
        context.beginPath();
        context.arc(item.x + 16 + i * 20, item.y - 6 - Math.sin(time * 6 + i) * 4, 7, 0, Math.PI * 2);
        context.fill();
      }
      return;
    }
    if (item.kind === KIND_BEAM) {
      context.fillStyle = '#5d4a2a';
      context.fillRect(item.x, item.y, item.width, item.height);
      context.fillStyle = '#fff6e0';
      context.fillRect(item.x + 6, item.y + item.height, 8, GROUND_Y - (item.y + item.height));
      context.fillRect(item.x + item.width - 14, item.y + item.height, 8, GROUND_Y - (item.y + item.height));
      text('SLIDE!', item.x + item.width / 2, item.y - 12, 18, '#fff6e0', 'center');
      return;
    }
    if (item.kind === KIND_KNIFE) {
      // A carving knife on a rope, swinging from a beam above.
      const pivotX = item.x + item.width / 2;
      const pivotY = item.y;
      const angle = Math.sin(time * 1.9 + item.phase) * 0.55;
      const length = 380;
      const bx = pivotX + Math.sin(angle) * length;
      const by = pivotY + Math.cos(angle) * length;
      context.strokeStyle = '#8a6a42';
      context.lineWidth = 4;
      context.beginPath();
      context.moveTo(pivotX, pivotY);
      context.lineTo(bx, by);
      context.stroke();
      context.save();
      context.translate(bx, by);
      context.rotate(angle);
      context.fillStyle = '#7a4a26';
      context.fillRect(-7, -34, 14, 26);
      context.fillStyle = '#dfe3ea';
      context.beginPath();
      context.moveTo(-9, -8);
      context.lineTo(9, -8);
      context.lineTo(0, 42);
      context.closePath();
      context.fill();
      context.restore();
      return;
    }
    if (item.kind === KIND_HAY) {
      context.fillStyle = '#e8c33c';
      context.beginPath();
      context.ellipse(item.x + item.width / 2, item.y + item.height, item.width / 2, item.height, 0, Math.PI, 0);
      context.fill();
      context.strokeStyle = '#c9a227';
      context.lineWidth = 3;
      for (let i = -2; i <= 2; i += 1) {
        context.beginPath();
        context.moveTo(item.x + item.width / 2 + i * 18, item.y + 18);
        context.lineTo(item.x + item.width / 2 + i * 22, item.y + item.height - 6);
        context.stroke();
      }
      text('HIDE ↓', item.x + item.width / 2, item.y - 12, 18, '#fff6e0', 'center');
      return;
    }
    if (item.kind === KIND_CORN) {
      const cx = item.x + item.width / 2;
      const cy = item.y + item.height / 2;
      context.fillStyle = '#f2c94c';
      context.beginPath();
      context.ellipse(cx, cy, 11, 18, 0, 0, Math.PI * 2);
      context.fill();
      context.strokeStyle = '#d9a521';
      context.lineWidth = 2;
      for (let i = -1; i <= 1; i += 1) {
        context.beginPath();
        context.moveTo(cx + i * 6, cy - 14);
        context.lineTo(cx + i * 6, cy + 14);
        context.stroke();
      }
      context.fillStyle = '#5d8f3e';
      context.beginPath();
      context.ellipse(cx, cy + 18, 8, 5, 0, 0, Math.PI * 2);
      context.fill();
      return;
    }
    if (item.kind === KIND_PIE) {
      context.fillStyle = '#d2691e';
      context.beginPath();
      context.ellipse(item.x + 22, item.y + 18, 22, 12, 0, 0, Math.PI * 2);
      context.fill();
      context.fillStyle = '#f2e3c2';
      context.beginPath();
      context.ellipse(item.x + 22, item.y + 14, 18, 8, 0, 0, Math.PI * 2);
      context.fill();
      context.fillStyle = '#8a5230';
      context.beginPath();
      context.arc(item.x + 22, item.y + 12, 3, 0, Math.PI * 2);
      context.fill();
    }
  }

  function drawParticles(particles) {
    for (const p of particles) {
      context.globalAlpha = Math.max(0, p.life * 1.6);
      context.fillStyle = p.color;
      context.fillRect(p.x - p.size / 2, p.y - p.size / 2, p.size, p.size);
    }
    context.globalAlpha = 1;
  }

  function drawFeather(x, y, filled) {
    context.fillStyle = filled ? '#e8a33c' : 'rgba(255,255,255,0.25)';
    context.beginPath();
    context.ellipse(x, y, 9, 13, 0.4, 0, Math.PI * 2);
    context.fill();
    context.strokeStyle = filled ? '#a0522d' : 'rgba(255,255,255,0.4)';
    context.lineWidth = 2;
    context.beginPath();
    context.moveTo(x - 4, y + 8);
    context.lineTo(x + 4, y - 8);
    context.stroke();
  }

  function drawHud(world, best) {
    const s = world.state;
    const meters = world.meters();
    // Top bar.
    context.fillStyle = 'rgba(58,36,16,0.55)';
    roundRect(16, 12, 460, 54, 12);
    context.fill();
    text(`SCORE ${s.score}`, 32, 48, 26, '#fff6e0', 'left');
    text(`BEST ${Math.max(best, s.score)}`, 300, 48, 20, '#ffd98a', 'left');
    // Distance progress: a road to the forest gate.
    context.fillStyle = 'rgba(58,36,16,0.55)';
    roundRect(492, 12, 360, 54, 12);
    context.fill();
    text(`${Math.floor(meters)} m / 1000 m`, 672, 36, 20, '#fff6e0', 'center');
    context.fillStyle = 'rgba(255,255,255,0.3)';
    roundRect(508, 44, 328, 10, 5);
    context.fill();
    context.fillStyle = '#7dd069';
    roundRect(508, 44, 328 * Math.min(1, meters / ESCAPE_METERS), 10, 5);
    context.fill();
    text(STAGES[s.stage].name, 672, 62, 14, '#ffd98a', 'center');
    // Feathers (lives) on the right.
    context.fillStyle = 'rgba(58,36,16,0.55)';
    roundRect(868, 12, 190, 54, 12);
    context.fill();
    for (let i = 0; i < FEATHERS; i += 1) drawFeather(896 + i * 34, 40, i < s.feathers);
    text(`x${s.corn}`, 1010, 48, 22, '#fff6e0', 'left');
    // Farmer proximity: the closer the bar, the closer he is.
    context.fillStyle = 'rgba(58,36,16,0.55)';
    roundRect(1074, 12, 190, 54, 12);
    context.fill();
    text('FARMER', 1090, 36, 16, '#ffb3a0', 'left');
    const closeness = 1 - (world.farmer.farmer.gap - GAP_CATCH) / (GAP_MAX - GAP_CATCH);
    context.fillStyle = 'rgba(255,255,255,0.3)';
    roundRect(1090, 42, 158, 10, 5);
    context.fill();
    context.fillStyle = closeness > 0.66 ? '#e5534b' : closeness > 0.33 ? '#ff9e5e' : '#7dd069';
    roundRect(1090, 42, 158 * Math.max(0, Math.min(1, closeness)), 10, 5);
    context.fill();
    // Hint line at the bottom while running.
    text('SPACE / CLICK jump    ↓ slide & hide    ← → pace    P pause    M mute', VIEW_W / 2, VIEW_H - 16, 16, 'rgba(255,246,224,0.85)', 'center', '400');
  }

  function drawButton(rect, label) {
    context.fillStyle = '#e5534b';
    roundRect(rect.x, rect.y, rect.width, rect.height, 14);
    context.fill();
    context.fillStyle = 'rgba(0,0,0,0.18)';
    roundRect(rect.x, rect.y + rect.height - 12, rect.width, 12, 6);
    context.fill();
    text(label, rect.x + rect.width / 2, rect.y + 42, 28, '#fff6e0', 'center');
  }

  function drawPanel(title, lines, prompt) {
    context.fillStyle = 'rgba(30,18,8,0.45)';
    context.fillRect(0, 0, VIEW_W, VIEW_H);
    const width = 680;
    // Title at 74, first line at 128, then one line every 36: the panel ends
    // just below the last line (or the prompt), with no dead space.
    const height = 128 + (lines.length - 1) * 36 + 56;
    const x = (VIEW_W - width) / 2;
    const y = (VIEW_H - height) / 2;
    context.fillStyle = PAPER;
    roundRect(x, y, width, height, 20);
    context.fill();
    context.strokeStyle = '#e8a33c';
    context.lineWidth = 4;
    roundRect(x + 6, y + 6, width - 12, height - 12, 16);
    context.stroke();
    text(title, VIEW_W / 2, y + 74, 46, INK, 'center');
    for (let i = 0; i < lines.length; i += 1) {
      text(lines[i], VIEW_W / 2, y + 128 + i * 36, 22, '#5d4a2a', 'center', '400');
    }
    if (prompt) text(prompt, VIEW_W / 2, y + height - 28, 20, '#a0522d', 'center');
  }

  function drawField(world) {
    const s = world.state;
    const scroll = s.distancePx;
    drawSky(s.stage, scroll);
    drawGround(s.stage, scroll, world.meters());
    for (const item of world.obstacles.items) {
      if (item.active) drawObstacle(item, s.time);
    }
    drawFarmer(world.farmer.farmer, s.time);
    drawTurkey(world.turkey.turkey, s.time);
    drawParticles(s.particles);
  }

  /** Paint one frame: the field, then the HUD or a panel for the screen. */
  function draw(world, screen, best) {
    context.setTransform(1, 0, 0, 1, 0, 0);
    context.fillStyle = '#241608';
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.setTransform(view.scale, 0, 0, view.scale, view.x, view.y);
    drawField(world);
    if (screen === SCREEN_TITLE) {
      drawPanel('GOBBLE GETAWAY', [
        'Thanksgiving is coming — and you are the main course.',
        'Outrun Farmer Bram through the farmyard,',
        'the barn and the kitchen. Jump fences and ovens,',
        'slide under beams, dodge the carving knife,',
        'and hide in a haystack when he gets too close.',
        'Reach the forest gate at 1000 m and you are free.',
        `BEST SCORE ${best}`,
      ], '');
      drawButton(START_BUTTON, '▶  START THE ESCAPE');
      text('SPACE / CLICK to start    ·    M mute', VIEW_W / 2, 688, 18, '#fff6e0', 'center', '400');
      return;
    }
    drawHud(world, best);
    if (screen === SCREEN_PAUSED) {
      drawPanel('PAUSED', ['The farmer waits. The oven stays hot.'], 'Press P or click to keep running');
    } else if (screen === SCREEN_CAUGHT) {
      const s = world.state;
      drawPanel('CAUGHT!', [
        'Farmer Bram grabs you by the drumstick.',
        `You ran ${Math.floor(world.meters())} m and scored ${s.score} — dinner is served.`,
        `Corn eaten: ${s.corn}    ·    Best: ${Math.max(best, s.score)}`,
      ], '');
      drawButton(AGAIN_BUTTON, '↻  RUN AGAIN');
    } else if (screen === SCREEN_ESCAPED) {
      const s = world.state;
      drawPanel('ESCAPED!', [
        'You slipped through the forest gate — free at last!',
        `1000 m in the bag, score ${s.score}, ${s.corn} corn eaten.`,
        `Best: ${Math.max(best, s.score)}`,
      ], '');
      drawButton(AGAIN_BUTTON, '↻  RUN AGAIN');
    }
  }

  resize();
  window.addEventListener('resize', resize);
  return { draw };
}
