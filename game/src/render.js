// Paints the world: backdrop, farmer, items, turkey, HUD, and the title / pause /
// end screens. Nothing here changes the simulation; it only reads `state`.

import { FIELD, STAGES, ESCAPE_DISTANCE, TURKEY, PALETTE, FONT } from './config.js';
import { stageFor } from './world.js';
import {
  drawTurkey, drawFarmer, drawFence, drawHay, drawPumpkin, drawCorn, drawFeather,
  drawKnife, drawOven, drawSnare, drawPot, drawBackdrop,
} from './art.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_OVER = 'over';

/** Fit the fixed logical field onto the canvas, letterboxed. */
function fit(canvas) {
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  const w = canvas.clientWidth || FIELD.width;
  const h = canvas.clientHeight || FIELD.height;
  if (canvas.width !== w * dpr || canvas.height !== h * dpr) {
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
  }
  const ctx = canvas.getContext('2d');
  const scale = Math.min(canvas.width / FIELD.width, canvas.height / FIELD.height);
  ctx.setTransform(scale, 0, 0, scale, (canvas.width - FIELD.width * scale) / 2, (canvas.height - FIELD.height * scale) / 2);
  return ctx;
}

function panel(ctx, x, y, w, h, alpha = 0.82) {
  ctx.fillStyle = `rgba(20, 12, 8, ${alpha})`;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 18);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255, 201, 60, 0.5)';
  ctx.lineWidth = 2;
  ctx.stroke();
}

function text(ctx, str, x, y, size, color, align = 'center', weight = 700) {
  ctx.fillStyle = color;
  ctx.font = `${weight} ${size}px ${FONT}`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillText(str, x, y);
}

function drawHud(ctx, state, best) {
  const { width } = FIELD;
  ctx.fillStyle = PALETTE.panel;
  ctx.fillRect(0, 0, width, 64);
  text(ctx, `SCORE ${state.score}`, 24, 32, 26, PALETTE.text, 'left');
  const stage = stageFor(state.distance);
  text(ctx, `${stage.name}  ·  ${Math.floor(state.distance)} m / ${ESCAPE_DISTANCE} m`, width / 2, 20, 22, PALETTE.gold);
  // Progress bar to the window.
  const bw = 420;
  const bx = width / 2 - bw / 2;
  ctx.fillStyle = 'rgba(255,255,255,0.18)';
  ctx.fillRect(bx, 36, bw, 10);
  ctx.fillStyle = PALETTE.gold;
  ctx.fillRect(bx, 36, bw * Math.min(1, state.distance / ESCAPE_DISTANCE), 10);
  ctx.fillStyle = PALETTE.text;
  ctx.font = `700 13px ${FONT}`;
  ctx.textAlign = 'left';
  ctx.fillText('🏠', bx - 24, 41);
  ctx.fillText('🪟', bx + bw + 6, 41);
  // Lives as hearts.
  for (let i = 0; i < 3; i += 1) {
    const hx = width - 250 + i * 34;
    ctx.font = '26px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(i < state.lives ? '❤️' : '🖤', hx, 32);
  }
  text(ctx, `BEST ${Math.max(best, state.score)}`, width - 16, 32, 20, PALETTE.muted, 'right');
  // Farmer gap meter.
  const gap = state.gap;
  const gy = 84;
  ctx.fillStyle = PALETTE.panel;
  ctx.fillRect(16, gy, 250, 30);
  ctx.fillStyle = gap < 10 ? PALETTE.danger : gap < 16 ? PALETTE.gold : PALETTE.good;
  ctx.fillRect(20, gy + 5, 120 * (1 - gap / 40), 20);
  text(ctx, gap < 10 ? '⚠️ FARMER ON YOU!' : `FARMER ${Math.round(gap)}m BEHIND`, 150, gy + 15, 15, PALETTE.text, 'left');
  // Dash readiness.
  const t = state.turkey;
  text(ctx, t.dashCooldown <= 0 ? '⚡ DASH READY (Shift)' : '⚡ dash…', width - 16, 84, 15, t.dashCooldown <= 0 ? PALETTE.good : PALETTE.muted, 'right');
}

function drawItems(ctx, state, onlyHay) {
  for (const item of state.items) {
    if (!item.active) continue;
    const isHay = item.kind === 'hay';
    if (onlyHay !== isHay) continue;
    switch (item.kind) {
      case 'fence': drawFence(ctx, item.x, FIELD.groundY, item.w); break;
      case 'hay': drawHay(ctx, item.x, FIELD.groundY, item.w, item.h); break;
      case 'pumpkin': drawPumpkin(ctx, item.x + item.w / 2, FIELD.groundY, item.w / 2); break;
      case 'snare': drawSnare(ctx, item.x, FIELD.groundY); break;
      case 'pot': drawPot(ctx, item.x + item.w / 2, FIELD.groundY); break;
      case 'oven': drawOven(ctx, item.x, FIELD.groundY, item.flame, item.warn); break;
      case 'knife': drawKnife(ctx, item.x + item.w / 2, item.y + item.h / 2, item.angle); break;
      case 'corn': drawCorn(ctx, item.x + item.w / 2, item.y + Math.sin(state.time * 4 + item.bob) * 4); break;
      case 'goldpumpkin': drawPumpkin(ctx, item.x + item.w / 2, item.y + item.h / 2, item.w / 2); break;
      case 'feather': drawFeather(ctx, item.x + item.w / 2, item.y, state.time); break;
      default: break;
    }
  }
}

function drawLeaves(ctx, state) {
  ctx.fillStyle = 'rgba(232, 163, 60, 0.8)';
  for (const leaf of state.leaves) {
    ctx.save();
    ctx.translate(leaf.x, leaf.y);
    ctx.rotate(Math.sin(state.time + leaf.sway) * 0.8);
    ctx.fillRect(-leaf.s, -leaf.s / 2, leaf.s * 2, leaf.s);
    ctx.restore();
  }
}

/** Create the renderer for `canvas`. */
export function createRenderer(canvas) {
  function draw(state, screen, best, opts = {}) {
    const ctx = fit(canvas);
    const { width, height, groundY } = FIELD;
    const stage = stageFor(state.distance);
    const t = state.turkey;

    drawBackdrop(ctx, stage, state.time, state.distance);
    drawLeaves(ctx, state);

    // The farmer, chasing from the left; off-screen he is a warning at the edge.
    const farmerX = t.x - state.gap * 14;
    if (screen === SCREEN_PLAY || screen === SCREEN_PAUSED) {
      if (farmerX > -90) {
        drawFarmer(ctx, farmerX, groundY, state.time, { angry: state.gap < 12 });
      } else {
        ctx.fillStyle = PALETTE.danger;
        ctx.font = `700 20px ${FONT}`;
        ctx.textAlign = 'left';
        ctx.fillText(`👨‍🌾 ${Math.round(state.gap)}m`, 16, groundY - 120);
      }
    }

    drawItems(ctx, state, false);
    // The turkey (crouched and half-hidden when hiding).
    const blink = t.invulnerable > 0 && screen === SCREEN_PLAY;
    drawTurkey(ctx, t.x, t.y, t.phase, { hidden: t.hiding, blink, dashing: t.dashing });
    drawItems(ctx, state, true); // hay in front: the hiding place

    if (screen === SCREEN_PLAY || screen === SCREEN_PAUSED) {
      drawHud(ctx, state, best);
      if (t.hiding) text(ctx, '🤫 HIDDEN — the farmer lost your trail…', width / 2, 140, 22, PALETTE.text);
      if (state.alarm) {
        ctx.fillStyle = `rgba(255, 60, 40, ${0.12 + 0.08 * Math.sin(state.time * 10)})`;
        ctx.fillRect(0, 0, width, height);
        text(ctx, 'SPOTTED! RUN!', width / 2, 180, 34, PALETTE.danger);
      }
      if (screen === SCREEN_PAUSED) {
        ctx.fillStyle = 'rgba(10, 6, 4, 0.6)';
        ctx.fillRect(0, 0, width, height);
        panel(ctx, width / 2 - 260, height / 2 - 110, 520, 220);
        text(ctx, '⏸ PAUSED', width / 2, height / 2 - 60, 40, PALETTE.text);
        text(ctx, 'Press P or click to keep running', width / 2, height / 2, 20, PALETTE.muted);
        text(ctx, 'M — sound on/off', width / 2, height / 2 + 36, 18, PALETTE.muted);
      }
      return;
    }

    if (screen === SCREEN_TITLE) {
      ctx.fillStyle = 'rgba(20, 10, 5, 0.45)';
      ctx.fillRect(0, 0, width, height);
      drawTurkey(ctx, width / 2 - 40, groundY - 8, state.time, {});
      drawFarmer(ctx, 150, groundY - 40, state.time, { angry: false });
      text(ctx, '🦃 GOBBLE ESCAPE 🦃', width / 2, 118, 64, PALETTE.gold);
      text(ctx, 'A turkey’s dash for freedom', width / 2, 168, 26, PALETTE.text);
      panel(ctx, width / 2 - 330, 210, 660, 190);
      text(ctx, 'Thanksgiving is coming — and YOU are the main course.', width / 2, 244, 20, PALETTE.text);
      text(ctx, 'Outrun the farmer, dodge the carving knives,', width / 2, 276, 20, PALETTE.text);
      text(ctx, 'slip past the oven and escape through the window!', width / 2, 308, 20, PALETTE.text);
      text(ctx, 'Farmyard → Barn → Kitchen  ·  1200 m to freedom', width / 2, 350, 20, PALETTE.gold);
      text(ctx, '← → run  ·  SPACE jump  ·  ↓ hide in the hay  ·  SHIFT dash', width / 2, 440, 20, PALETTE.text);
      text(ctx, 'Mouse: click to jump · hold a side to steer · P pause · M mute', width / 2, 472, 18, PALETTE.muted);
      if (Math.floor(state.time * 2) % 2 === 0) {
        text(ctx, '▶  PRESS SPACE OR CLICK TO START  ◀', width / 2, 540, 28, PALETTE.good);
      }
      if (best > 0) text(ctx, `BEST SCORE ${best}`, width / 2, 590, 20, PALETTE.muted);
      return;
    }

    // End screen: escaped or caught.
    ctx.fillStyle = 'rgba(10, 6, 4, 0.55)';
    ctx.fillRect(0, 0, width, height);
    const won = state.won;
    panel(ctx, width / 2 - 320, height / 2 - 170, 640, 340);
    if (won) {
      // No second turkey here: the world turkey is already drawn at the window.
      text(ctx, '🎉 YOU ESCAPED! 🎉', width / 2, height / 2 - 130, 44, PALETTE.gold);
      text(ctx, 'The feast is off — this turkey lives', width / 2, height / 2 - 80, 22, PALETTE.text);
      text(ctx, 'to gobble another day.', width / 2, height / 2 - 50, 22, PALETTE.text);
    } else {
      drawFarmer(ctx, 150, height / 2 + 60, state.time, { angry: true });
      text(ctx, '😱 CAUGHT!', width / 2, height / 2 - 130, 44, PALETTE.danger);
      text(ctx, 'The farmer got you… but every great escape', width / 2, height / 2 - 80, 22, PALETTE.text);
      text(ctx, 'deserves a second try.', width / 2, height / 2 - 50, 22, PALETTE.text);
    }
    text(ctx, `SCORE ${state.score}   ·   DISTANCE ${Math.floor(state.distance)} m   ·   BEST ${Math.max(best, state.score)}`, width / 2, height / 2 + 30, 22, PALETTE.text);
    text(ctx, won ? 'You reached the window at 1200 m!' : `You made it ${Math.floor(state.distance)} m — the window is at 1200 m.`, width / 2, height / 2 + 66, 18, PALETTE.muted);
    if (Math.floor(state.time * 2) % 2 === 0) {
      text(ctx, '▶  PRESS SPACE OR CLICK TO RUN AGAIN  ◀', width / 2, height / 2 + 116, 24, PALETTE.good);
    }
  }

  return { draw };
}
