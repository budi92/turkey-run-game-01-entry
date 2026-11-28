// The screenshot scenes behind ?shot=start|play|kitchen|end. Each one plays the real
// rules forward from a fresh world for a fixed number of steps, steered by a simple
// autopilot (jump the obstacle ahead, steer away from a falling knife, dash when the
// farmer closes in, hide when a knife is overhead and hay is near), so the frame is what
// a short game really looks like and the same seed always gives the same frame.

import { FIELD, STEP, TURKEY, KIND_KNIFE, KIND_HAY } from './config.js';
import { EVENT_OVER } from './world.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';

const START_SECONDS = 5;
const PLAY_SECONDS = 24;
const KITCHEN_SECONDS = 12;
const END_LIMIT_SECONDS = 600;

/** The autopilot's move for this step: jump, steer, hide, dash. */
function autopilot(state) {
  const t = state.turkey;
  const input = { move: 0, jump: false, hide: false, dash: false };
  if (!t.grounded) return input;

  // Nearest ground obstacle ahead.
  let obstacle = null;
  for (const item of state.items) {
    if (!item.active || item.kind === KIND_KNIFE) continue;
    if (item.kind === 'corn' || item.kind === 'goldpumpkin' || item.kind === 'feather') continue;
    if (item.x > t.x && (obstacle === null || item.x < obstacle.x)) obstacle = item;
  }
  // A knife about to land on the turkey.
  let knife = null;
  for (const item of state.items) {
    if (!item.active || item.kind !== KIND_KNIFE || item.vy <= 0) continue;
    const landIn = (FIELD.groundY - item.y) / item.vy;
    if (landIn < 0.6 && Math.abs(item.x - t.x) < 90) { knife = item; break; }
  }
  if (knife) {
    // Step aside from the falling blade, or duck behind hay if it is right there.
    const hay = state.items.find((i) => i.active && i.kind === KIND_HAY && Math.abs(i.x - t.x) < 110);
    if (hay) {
      input.hide = true;
      return input;
    }
    input.move = knife.x > t.x ? -1 : 1;
    return input;
  }
  if (obstacle) {
    const gap = obstacle.x - (t.x + TURKEY.width);
    if (obstacle.kind === KIND_HAY && gap < 90 && gap > 0 && state.gap < 14) {
      input.hide = true;
      return input;
    }
    if (gap < 200 && gap > 0) {
      // Jump late enough to clear it, early enough to land past it.
      input.jump = gap < 150;
      input.move = 1;
      return input;
    }
  }
  // Push ahead when the farmer is close; ease off near the right edge.
  if (state.gap < 9 && t.dashCooldown <= 0) input.dash = true;
  input.move = t.x < 620 ? 1 : 0;
  return input;
}

/**
 * Set `world` to the named scene (start, play, kitchen or end; any other name is
 * start) and return the screen to draw over it and the best score to show.
 */
export function stageShot(name, world) {
  world.reset();
  if (name !== 'play' && name !== 'kitchen' && name !== 'end') {
    for (let i = 0; i < START_SECONDS / STEP; i += 1) world.step(STEP, { move: 0, jump: false, hide: false, dash: false }, true);
    return { screen: SCREEN_TITLE, best: 0 };
  }
  if (name === 'kitchen') {
    // Jump the turkey straight into the kitchen, then play it there.
    world.state.distance = 880;
    world.state.score = 940;
    world.state.lives = 2;
    for (let i = 0; i < KITCHEN_SECONDS / STEP; i += 1) {
      if (world.step(STEP, autopilot(world.state), false) & EVENT_OVER) break;
    }
    const over = world.state.lives === 0;
    return { screen: over ? SCREEN_OVER : SCREEN_PLAY, best: world.state.score };
  }
  const limit = name === 'end' ? END_LIMIT_SECONDS : PLAY_SECONDS;
  for (let i = 0; i < limit / STEP; i += 1) {
    if (world.step(STEP, autopilot(world.state), false) & EVENT_OVER) break;
    if (name === 'end' && world.state.won) break;
  }
  const over = world.state.lives === 0 || world.state.won;
  return { screen: over ? SCREEN_OVER : SCREEN_PLAY, best: world.state.score };
}
