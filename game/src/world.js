// The simulation: one turkey, one farmer, a scrolling farm. The turkey runs right across
// three stages (farmyard, barn, kitchen) to the window at 1200 m; the farmer closes in
// whenever the turkey lags, hides without cover, or is hit. Pure logic — no drawing here.

import {
  FIELD, STEP, STAGES, ESCAPE_DISTANCE, TURKEY, FARMER, LIVES,
  OBSTACLE, KNIFE, OVEN, PICKUP, SPAWN, POOL_SIZE,
} from './config.js';
import { createRandom, pick, range } from './random.js';

export const EVENT_NONE = 0;
export const EVENT_PICKUP = 1;
export const EVENT_BIG_PICKUP = 2;
export const EVENT_HIT = 4;
export const EVENT_CAUGHT = 8;
export const EVENT_OVER = 16;
export const EVENT_WIN = 32;
export const EVENT_ALARM = 64;
export const EVENT_DODGE = 128;

export const KIND_FENCE = 'fence';
export const KIND_HAY = 'hay';
export const KIND_PUMPKIN = 'pumpkin';
export const KIND_SNARE = 'snare';
export const KIND_POT = 'pot';
export const KIND_OVEN = 'oven';
export const KIND_KNIFE = 'knife';
export const KIND_CORN = 'corn';
export const KIND_GOLD_PUMPKIN = 'goldpumpkin';
export const KIND_FEATHER = 'feather';

const STAGE_KINDS = [
  [KIND_FENCE, KIND_HAY, KIND_PUMPKIN, KIND_SNARE],
  [KIND_HAY, KIND_PUMPKIN, KIND_SNARE, KIND_FENCE, KIND_FENCE],
  [KIND_POT, KIND_OVEN, KIND_SNARE, KIND_FENCE, KIND_POT],
];

function obstacleSize(kind) {
  switch (kind) {
    case KIND_FENCE: return { ...OBSTACLE.fence };
    case KIND_HAY: return { ...OBSTACLE.hay };
    case KIND_PUMPKIN: return { ...OBSTACLE.pumpkin };
    case KIND_SNARE: return { ...OBSTACLE.snare };
    case KIND_POT: return { ...OBSTACLE.pot };
    case KIND_OVEN: return { width: OVEN.width, height: OVEN.height, points: 10 };
    default: return { width: 40, height: 40, points: 5 };
  }
}

/** A fresh world. `seed` fixes the whole run; `audio` is the sound board or null. */
export function createWorld(rand, audio = null) {
  const state = {
    time: 0,
    distance: 0,
    score: 0,
    lives: LIVES,
    best: 0,
    stageIndex: 0,
    gap: FARMER.startGap, // metres of farmer behind the turkey
    alarm: false,
    over: false,
    won: false,
    turkey: {
      x: 320, y: FIELD.groundY, vy: 0, grounded: true,
      hiding: false, hideTimer: 0, dashTimer: 0, dashCooldown: 0,
      invulnerable: 0, phase: 0, dashing: false,
    },
    items: [], // obstacles, knives, pickups, ovens — one pool, kinds by `kind`
    spawnObstacle: 1.2,
    spawnPickup: 0.8,
    spawnKnife: 2.2,
    throwTimer: FARMER.throwInterval,
    ovenPhase: 0,
    ovenFlame: 0,
    ovenFlipIn: 0,
    lastWholeMetre: 0,
    leaves: [],
  };

  for (let i = 0; i < POOL_SIZE; i += 1) {
    state.items.push({ active: false, kind: '', x: 0, y: 0, w: 0, h: 0, vy: 0, vx: 0, angle: 0, passed: false, flame: 0, bob: 0 });
  }
  for (let i = 0; i < 26; i += 1) {
    state.leaves.push({ x: rand() * FIELD.width, y: rand() * 300, s: 2 + rand() * 3, v: 12 + rand() * 22, sway: rand() * 6 });
  }

  function freeItem() {
    for (let i = 0; i < state.items.length; i += 1) {
      if (!state.items[i].active) return state.items[i];
    }
    return null;
  }

  function spawnObstacle() {
    const item = freeItem();
    if (!item) return;
    const kinds = STAGE_KINDS[state.stageIndex];
    const kind = pick(rand, kinds);
    const size = obstacleSize(kind);
    item.active = true;
    item.kind = kind;
    item.x = FIELD.width + 40 + rand() * 120;
    item.y = FIELD.groundY - size.height;
    item.w = size.width;
    item.h = size.height;
    item.vy = 0;
    item.vx = 0;
    item.angle = 0;
    item.passed = false;
    item.flame = 0;
  }

  function spawnKnife(falling) {
    const item = freeItem();
    if (!item) return;
    item.active = true;
    item.kind = KIND_KNIFE;
    item.w = KNIFE.width;
    item.h = KNIFE.height;
    item.passed = false;
    item.flame = 0;
    if (falling) {
      // A knife that spawns dead overhead with no warning is unfair: keep its
      // landing at least a turkey-width away from the turkey, so it can be dodged.
      item.x = 200 + rand() * (FIELD.width - 320);
      for (let tries = 0; tries < 6 && Math.abs(item.x - state.turkey.x) < 150; tries += 1) {
        item.x = 200 + rand() * (FIELD.width - 320);
      }
      item.y = -70;
      item.vy = KNIFE.fallSpeed + state.stageIndex * KNIFE.fallSpeedPerStage + rand() * 80;
      item.vx = 0;
      item.angle = (rand() - 0.5) * 0.5;
    } else {
      // Thrown by the farmer: flies right at chest height.
      item.x = Math.max(0, state.turkey.x - state.gap * 14);
      item.y = FIELD.groundY - 64;
      item.vy = 0;
      item.vx = 620 + state.stageIndex * 60;
      item.angle = Math.PI / 2;
    }
  }

  function spawnPickup() {
    const item = freeItem();
    if (!item) return;
    const roll = rand();
    const kind = roll < 0.62 ? KIND_CORN : roll < 0.88 ? KIND_GOLD_PUMPKIN : KIND_FEATHER;
    item.active = true;
    item.kind = kind;
    item.x = FIELD.width + 40;
    item.y = FIELD.groundY - (kind === KIND_FEATHER ? 150 + rand() * 90 : 60 + rand() * 90);
    item.w = kind === KIND_CORN ? PICKUP.corn.size : kind === KIND_GOLD_PUMPKIN ? PICKUP.pumpkin.size : PICKUP.feather.size;
    item.h = item.w;
    item.vy = 0;
    item.vx = 0;
    item.angle = 0;
    item.passed = false;
    item.bob = rand() * 6;
  }

  function stageOf(distance) {
    for (let i = STAGES.length - 1; i >= 0; i -= 1) {
      if (distance >= STAGES[i].start) return i;
    }
    return 0;
  }

  function nearHayCover() {
    const t = state.turkey;
    for (const item of state.items) {
      if (!item.active || item.kind !== KIND_HAY) continue;
      if (Math.abs(item.x + item.w / 2 - (t.x + TURKEY.width / 2)) < 90) return item;
    }
    return null;
  }

  function hurt(events) {
    const t = state.turkey;
    if (t.invulnerable > 0 || state.over || state.won) return events;
    state.lives -= 1;
    t.invulnerable = TURKEY.invulnerable;
    state.gap = Math.max(2, state.gap - FARMER.closeOnHit);
    if (audio) audio.hit();
    if (state.lives <= 0) {
      state.over = true;
      if (audio) audio.caught();
      return events | EVENT_HIT | EVENT_OVER;
    }
    return events | EVENT_HIT;
  }

  function reset() {
    state.time = 0;
    state.distance = 0;
    state.score = 0;
    state.lives = LIVES;
    state.stageIndex = 0;
    state.gap = FARMER.startGap;
    state.alarm = false;
    state.over = false;
    state.won = false;
    state.turkey.x = 320;
    state.turkey.y = FIELD.groundY;
    state.turkey.vy = 0;
    state.turkey.grounded = true;
    state.turkey.hiding = false;
    state.turkey.hideTimer = 0;
    state.turkey.dashTimer = 0;
    state.turkey.dashCooldown = 0;
    state.turkey.invulnerable = 0;
    state.turkey.phase = 0;
    state.turkey.dashing = false;
    for (const item of state.items) item.active = false;
    state.spawnObstacle = 1.0;
    state.spawnPickup = 0.6;
    state.spawnKnife = 2.0;
    state.throwTimer = FARMER.throwInterval;
    state.lastWholeMetre = 0;
  }

  /**
   * Advance the world one fixed step.
   * `input` = { move: -1 | 0 | 1, jump: bool, hide: bool, dash: bool }.
   * `title` = attract mode: the turkey jogs, nothing can hurt it.
   * Returns an event bitmask.
   */
  function step(dt, input, title = false) {
    let events = EVENT_NONE;
    const t = state.turkey;
    state.time += dt;
    state.stageIndex = stageOf(state.distance);

    // --- Turkey: lateral run, jump, hide, dash ---
    const lateral = 430;
    t.dashing = t.dashTimer > 0;
    if (t.dashTimer > 0) t.dashTimer -= dt;
    if (t.dashCooldown > 0) t.dashCooldown -= dt;
    if (t.invulnerable > 0) t.invulnerable -= dt;
    if (input.dash && t.dashCooldown <= 0 && !t.hiding) {
      t.dashTimer = TURKEY.dashTime;
      t.dashCooldown = TURKEY.dashCooldown;
      state.gap = Math.min(40, state.gap + FARMER.openOnDash);
      if (audio) audio.dash();
    }
    const dashBoost = t.dashing ? 260 : 0;
    if (input.hide && t.grounded) {
      if (!t.hiding) {
        t.hiding = true;
        t.hideTimer = TURKEY.hideTime;
      }
    }
    if (t.hiding) {
      t.hideTimer -= dt;
      if (t.hideTimer <= 0 || !input.hide) t.hiding = false;
    }
    if (!t.hiding) {
      t.x += (input.move * lateral + dashBoost) * dt;
      t.x = Math.max(70, Math.min(1020, t.x));
    }
    if (input.jump && t.grounded && !t.hiding) {
      t.vy = -TURKEY.jumpSpeed;
      t.grounded = false;
      if (audio) audio.jump();
    }
    t.vy += TURKEY.gravity * dt;
    t.y += t.vy * dt;
    if (t.y >= FIELD.groundY) {
      t.y = FIELD.groundY;
      t.vy = 0;
      t.grounded = true;
    }
    t.phase += dt * (t.hiding ? 0.4 : 1);

    // --- Scroll + distance ---
    const scroll = t.hiding ? TURKEY.runSpeed * 0.25 : TURKEY.runSpeed + (t.x > 560 ? 60 : 0) + dashBoost * 0.4;
    if (!title) {
      state.distance += (scroll * TURKEY.metresPerPx * dt) + (t.x > 560 ? 0.35 * dt : 0);
      const whole = Math.floor(state.distance);
      if (whole > state.lastWholeMetre) {
        state.score += whole - state.lastWholeMetre;
        state.lastWholeMetre = whole;
      }
    }

    // --- Farmer gap: the chase pressure ---
    if (!title) {
      const cover = t.hiding ? nearHayCover() : null;
      let dGap = FARMER.openOnCleanSecond;
      if (t.x < 300) dGap = -3.0;
      else if (t.x > 560) dGap = 2.0;
      if (t.hiding) dGap = cover ? 1.5 : -FARMER.closeOnSlow;
      state.gap = Math.max(0, Math.min(40, state.gap + dGap * dt));
      if (state.gap < 10 && !state.alarm) {
        state.alarm = true;
        events |= EVENT_ALARM;
        if (audio) audio.alarm();
      } else if (state.gap > 14) {
        state.alarm = false;
      }
      if (state.gap <= 0) {
        // Caught by the farmer: lose a life, the farmer is shoved back.
        state.lives -= 1;
        t.invulnerable = TURKEY.invulnerable;
        state.gap = 18;
        state.alarm = false;
        if (audio) audio.hit();
        events |= EVENT_CAUGHT;
        if (state.lives <= 0) {
          state.over = true;
          if (audio) audio.caught();
          events |= EVENT_OVER;
        }
      }
    }

    // --- Spawns ---
    const stageScale = Math.pow(SPAWN.obstacleScale, state.stageIndex);
    state.spawnObstacle -= dt;
    if (state.spawnObstacle <= 0) {
      // Keep obstacles spaced: never spawn while another ground obstacle's back edge
      // is still in the rightmost 320 px, or a jump's landing would fall on the next
      // one. Wide obstacles (the oven is 150 px) hold the lane longer, so the next
      // one trails further behind them.
      const crowded = state.items.some((it) => it.active && it.kind !== KIND_KNIFE
        && it.kind !== KIND_CORN && it.kind !== KIND_GOLD_PUMPKIN && it.kind !== KIND_FEATHER
        && it.x + it.w > FIELD.width - 320);
      if (!crowded) {
        spawnObstacle();
        state.spawnObstacle = Math.max(SPAWN.minObstacleEvery, SPAWN.obstacleEvery * stageScale) * (0.75 + rand() * 0.5);
      } else {
        state.spawnObstacle = 0.2;
      }
    }
    state.spawnPickup -= dt;
    if (state.spawnPickup <= 0) {
      spawnPickup();
      state.spawnPickup = SPAWN.pickupEvery * (0.7 + rand() * 0.6);
    }
    state.spawnKnife -= dt;
    if (state.spawnKnife <= 0 && state.stageIndex >= 0) {
      spawnKnife(true);
      state.spawnKnife = Math.max(SPAWN.minKnifeEvery, SPAWN.knifeEvery * Math.pow(SPAWN.knifeScale, state.stageIndex)) * (0.8 + rand() * 0.5);
    }
    if (!title && state.stageIndex >= 1) {
      state.throwTimer -= dt;
      if (state.throwTimer <= 0 && state.gap < 20) {
        spawnKnife(false);
        if (audio) audio.whoosh();
        state.throwTimer = state.stageIndex >= 2 ? FARMER.throwIntervalKitchen : FARMER.throwInterval;
      }
    }

    // --- Oven flame cycle (kitchen) ---
    // Exposed on the state so the autopilot (and the renderer) can time the pass:
    // `ovenFlame` is 1 while the flames are up, `ovenFlipIn` the seconds until they flip.
    state.ovenPhase += dt;
    const cycle = OVEN.flameSeconds + OVEN.calmSeconds;
    const phaseInCycle = state.ovenPhase % cycle;
    const ovenFlame = phaseInCycle < OVEN.flameSeconds ? 1 : 0;
    state.ovenFlame = ovenFlame;
    state.ovenFlipIn = ovenFlame ? OVEN.flameSeconds - phaseInCycle : cycle - phaseInCycle;

    // --- Items: scroll, fall, collide ---
    const tx = t.x;
    const ty = t.y - TURKEY.height;
    const tw = TURKEY.width;
    const th = TURKEY.height;
    for (const item of state.items) {
      if (!item.active) continue;
      if (item.kind === KIND_KNIFE) {
        item.x += (item.vx - scroll) * dt;
        item.y += item.vy * dt;
        if (item.y > FIELD.groundY + 80 || item.x < -80 || item.x > FIELD.width + 120) {
          if (!item.passed && item.y > FIELD.groundY) {
            item.passed = true;
            if (!title && Math.abs(item.x - tx) < 120) {
              state.score += KNIFE.points;
              events |= EVENT_DODGE;
            }
          }
          item.active = false;
          continue;
        }
      } else {
        item.x -= scroll * dt;
        if (item.x + item.w < -40) {
          if (!item.passed && item.kind !== KIND_CORN && item.kind !== KIND_GOLD_PUMPKIN && item.kind !== KIND_FEATHER) {
            item.passed = true;
            if (!title) {
              state.score += obstacleSize(item.kind).points;
              events |= EVENT_DODGE;
            }
          }
          item.active = false;
          continue;
        }
      }
      if (item.kind === KIND_OVEN) {
        item.flame = ovenFlame;
        item.warn = ovenFlame === 0 && state.ovenFlipIn < 0.8 ? 1 : 0;
      }
      if (title) continue;

      const overlap = item.x < tx + tw && item.x + item.w > tx && item.y < t.y && item.y + item.h > ty;
      if (!overlap) continue;
      if (item.kind === KIND_CORN || item.kind === KIND_GOLD_PUMPKIN || item.kind === KIND_FEATHER) {
        const pts = item.kind === KIND_CORN ? PICKUP.corn.points : item.kind === KIND_GOLD_PUMPKIN ? PICKUP.pumpkin.points : PICKUP.feather.points;
        state.score += pts;
        state.gap = Math.min(40, state.gap + FARMER.openOnCorn);
        item.active = false;
        if (audio) {
          if (item.kind === KIND_FEATHER) audio.bigPickup();
          else audio.pickup();
        }
        events |= item.kind === KIND_CORN ? EVENT_PICKUP : EVENT_BIG_PICKUP;
        continue;
      }
      if (item.kind === KIND_KNIFE) {
        if (t.invulnerable > 0) continue;
        item.active = false;
        events |= hurt(events);
        continue;
      }
      if (item.kind === KIND_HAY) {
        // Hay is cover: hiding behind it is safe; running into it still hurts.
        if (t.hiding) continue;
        if (t.grounded) {
          events |= hurt(events);
          item.active = false;
          continue;
        }
        continue; // jumped clean over it
      }
      if (item.kind === KIND_OVEN) {
        if (item.flame > 0 && t.grounded) {
          if (audio) audio.sizzle();
          events |= hurt(events);
        }
        continue;
      }
      // fence, pumpkin, snare, pot: must be jumped.
      if (t.grounded || ty + th > item.y + 14) {
        events |= hurt(events);
        item.active = false;
      }
    }

    // --- Leaves drift ---
    for (const leaf of state.leaves) {
      leaf.x -= (scroll * 0.3 + leaf.v) * dt;
      leaf.y += 14 * dt;
      if (leaf.x < -10) { leaf.x = FIELD.width + 10; leaf.y = rand() * 260; }
      if (leaf.y > FIELD.groundY) leaf.y = rand() * 120;
    }

    // --- Win / stage change ---
    if (!title && !state.over && state.distance >= ESCAPE_DISTANCE) {
      state.won = true;
      state.over = true;
      if (audio) audio.escaped();
      events |= EVENT_WIN | EVENT_OVER;
    }
    return events;
  }

  return { state, reset, step };
}

/** Stage object for a distance (for the renderer). */
export function stageFor(distance) {
  for (let i = STAGES.length - 1; i >= 0; i -= 1) {
    if (distance >= STAGES[i].start) return STAGES[i];
  }
  return STAGES[0];
}
