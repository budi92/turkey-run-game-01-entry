// The screenshot scenes behind ?shot=start|play|kitchen|end. Each one plays the real
// rules forward from a fresh world for a fixed number of steps, steered by a simple
// autopilot (jump each obstacle at its own distance, steer away from a falling knife,
// jump a knife the farmer throws, run the oven's calm or jump it late, dash when the
// farmer closes in, hide when a knife is overhead and hay is near), so the frame is what a
// short game really looks like and the same seed always gives the same frame.

import { FIELD, KNIFE, STEP, TURKEY } from './config.js';
import { EVENT_OVER, KIND_KNIFE, KIND_HAY, KIND_OVEN } from './world.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';

const START_SECONDS = 5;
const PLAY_SECONDS = 24;
const KITCHEN_SECONDS = 12;
const END_LIMIT_SECONDS = 600;

// Jump when the obstacle's front edge is this far ahead of the turkey's front. The
// jump lasts 0.97 s and its travel (242 px) stays short of the 320 px spawn spacing,
// so the landing falls between obstacles instead of on the next one.
const JUMP_GAP = { fence: 70, hay: 70, pumpkin: 70, snare: 70, pot: 70 };

/** The nearest ground obstacle that still overlaps the turkey or lies ahead of it.
 * Measured by the obstacle's back edge: once its front has passed the turkey's front
 * the turkey is already inside it, and the autopilot must still see it. */
function nearestObstacle(state) {
  const t = state.turkey;
  let obstacle = null;
  for (const item of state.items) {
    if (!item.active || item.kind === KIND_KNIFE) continue;
    if (item.kind === 'corn' || item.kind === 'goldpumpkin' || item.kind === 'feather') continue;
    if (item.x + item.w > t.x && item.x < t.x + 420 && (obstacle === null || item.x < obstacle.x)) obstacle = item;
  }
  return obstacle;
}

/** The autopilot's move for this step: jump, steer, hide, dash, or wait. */
export function autopilot(state) {
  const t = state.turkey;
  const input = { move: 0, jump: false, hide: false, dash: false };
  const obstacle = nearestObstacle(state);
  const gap = obstacle ? obstacle.x - (t.x + TURKEY.width) : Infinity;

  // The oven is jumped LATE, straight up: its 150 px pass takes 0.86 s at scroll
  // speed, inside the 0.97 s jump, so no run-up is needed — and jumping it outranks
  // a knife steer, or the turkey runs into the stove while dodging the blade.
  if (t.grounded && obstacle && obstacle.kind === KIND_OVEN && gap < 10) {
    input.jump = true;
    input.move = 1;
    return input;
  }
  // An obstacle at jump distance outranks everything: a late jump still clears it,
  // and steering for a knife instead would run the turkey straight into it.
  if (t.grounded && obstacle && obstacle.kind !== KIND_OVEN && gap < 70) {
    input.jump = true;
    input.move = 1;
    return input;
  }

  // A knife about to land on the turkey: step aside — even mid-air, the turkey
  // can still steer. But never step left while a ground obstacle is close: moving
  // left at 430 px/s outruns the obstacle's 250 px/s scroll, so its back edge can
  // never clear the turkey's front and the turkey lands inside it. When an
  // obstacle is near, push right instead — the jump check fires as it closes in,
  // and the jump dodges the knife too. Two ways a falling knife hits: it crosses
  // the turkey's body on the way down (centres within 60 px, landing within 0.5 s),
  // or it lands where the scroll carries it — a knife 130 px to the right now lands
  // on the turkey half a second later, so the landing spot is checked too.
  for (const item of state.items) {
    if (!item.active || item.kind !== KIND_KNIFE || item.vy <= 0) continue;
    const landIn = (FIELD.groundY - item.y) / item.vy;
    if (landIn > 1.0) continue;
    const scroll = TURKEY.runSpeed + (t.x > 560 ? 60 : 0);
    const landX = item.x - scroll * landIn;
    const center = t.x + TURKEY.width / 2;
    const knifeCenter = item.x + KNIFE.width / 2;
    const crossing = landIn < 0.5 && Math.abs(knifeCenter - center) < 60;
    const landing = Math.abs(landX + KNIFE.width / 2 - center) < 70;
    if (crossing || landing) {
      if (obstacle && gap < 130) {
        if (t.grounded) input.jump = true;
        input.move = 1;
        return input;
      }
      if (obstacle && gap < 200) {
        input.move = 1;
        return input;
      }
      // Duck behind hay if it is right there and the turkey is grounded.
      if (t.grounded) {
        const hay = state.items.find((i) => i.active && i.kind === KIND_HAY && Math.abs(i.x - t.x) < 110);
        if (hay) {
          input.hide = true;
          return input;
        }
      }
      const threatX = crossing ? knifeCenter : landX + KNIFE.width / 2;
      input.move = threatX > center ? -1 : 1;
      return input;
    }
  }
  // Mid-air, only run right when the next obstacle is far: the jump lasts 0.97 s
  // and obstacles are spaced ~0.65 s apart at chase speed, so chasing right runs
  // the turkey into the next obstacle's descent window. Standing still in the air
  // lets it pass under instead — a late jump clears every obstacle at scroll speed.
  if (!t.grounded) {
    input.move = gap > 550 ? 1 : 0;
    return input;
  }

  // A knife the farmer threw: it flies at chest height — jump it.
  for (const item of state.items) {
    if (!item.active || item.kind !== KIND_KNIFE || item.vx <= 0) continue;
    if (item.x > t.x - 40 && item.x < t.x + 260) {
      input.jump = true;
      input.move = 1;
      return input;
    }
  }

  if (obstacle) {
    if (obstacle.kind === KIND_OVEN) {
      // The oven: run through while the flames are down and the calm outlasts the
      // 0.86 s pass with margin; otherwise walk up to it — the imminent-jump check
      // above fires the late straight-up jump once its front is at the turkey.
      if (gap < 280 && gap > 0) {
        if (obstacle.flame === 0 && state.ovenFlipIn > 1.2) {
          input.move = 1;
          return input;
        }
        input.move = 1;
        return input;
      }
    } else if (obstacle.kind === KIND_HAY && gap < 90 && gap > 0 && state.gap < 14) {
      input.hide = true;
      return input;
    } else {
      const jumpAt = JUMP_GAP[obstacle.kind] ?? 80;
      if (gap < jumpAt + 60) {
        input.jump = gap < jumpAt;
        input.move = 1;
        return input;
      }
    }
  }
  // Push ahead when the farmer is close. Otherwise ease back toward mid-field in
  // short pulses (every 3rd step): a steady run left is faster than the scroll and
  // runs the turkey back into the obstacle it just jumped over, while a pulse drifts
  // left slower than the obstacle scrolls away. Never drift left into a near obstacle.
  if (state.gap < 9 && t.dashCooldown <= 0) input.dash = true;
  // Recover from the left edge first: below x=400 the farmer closes in fast
  // (dGap is negative there), so push right even with an obstacle approaching —
  // the jump check fires as it closes in.
  if (t.x < 400) input.move = 1;
  else if (obstacle && gap < 250) input.move = 0;
  else if (t.x < 480) input.move = 1;
  else if (t.x > 620 && Math.floor(state.time / STEP) % 2 === 0) input.move = -1;
  else input.move = 0;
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
    if (!over) world.state.gap = 8; // stage the frame mid-chase: the farmer is on screen
    return { screen: over ? SCREEN_OVER : SCREEN_PLAY, best: world.state.score };
  }
  const limit = name === 'end' ? END_LIMIT_SECONDS : PLAY_SECONDS;
  for (let i = 0; i < limit / STEP; i += 1) {
    if (world.step(STEP, autopilot(world.state), false) & EVENT_OVER) break;
    if (name === 'end' && world.state.won) break;
  }
  const over = world.state.lives === 0 || world.state.won;
  if (!over) world.state.gap = 10; // stage the frame mid-chase: the farmer is on screen
  return { screen: over ? SCREEN_OVER : SCREEN_PLAY, best: world.state.score };
}
