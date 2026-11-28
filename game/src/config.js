// Every tuning number and colour in one place. The playfield is a fixed 1280x720 logical
// area; the renderer scales it to the window, so no rule below depends on screen size.
// Gobble Escape: a turkey outruns the farmer across farmyard, barn and kitchen to the window.

export const FIELD = { width: 1280, height: 720, groundY: 608 };

/** The simulation's fixed step, in seconds: 60 updates a second whatever the display rate. */
export const STEP = 1 / 60;

/** Metres of escape: farmyard, barn, kitchen, then the window. */
export const STAGES = [
  { name: 'FARMYARD', start: 0, end: 400, sky: ['#ffd9a0', '#ff9e5e', '#c96f3b'], ground: '#8a5a2b', grass: '#7da23c' },
  { name: 'BARN', start: 400, end: 800, sky: ['#5a3a28', '#3a2418', '#241610'], ground: '#6b4423', grass: '#5c6e2f' },
  { name: 'KITCHEN', start: 800, end: 1200, sky: ['#2b1d33', '#1c1424', '#120d18'], ground: '#4a3436', grass: '#7a4a2e' },
];
export const ESCAPE_DISTANCE = 1200;

export const TURKEY = {
  width: 64,
  height: 58,
  runSpeed: 250, // px/s of world scroll at full run
  sprintSpeed: 330,
  brakeSpeed: 120,
  jumpSpeed: 800,
  gravity: 1650,
  dashSpeed: 560,
  dashTime: 0.35,
  dashCooldown: 2.2,
  hideTime: 1.6,
  invulnerable: 1.6,
  metresPerPx: 0.045, // distance earned per px scrolled
};

/** The farmer closes in whenever the turkey is slowed, hidden too long, or hit. */
export const FARMER = {
  startGap: 26, // metres behind the turkey
  catchGap: 0,
  closeOnHit: 9,
  closeOnSlow: 2.4, // metres per second while the turkey brakes or hides
  openOnDash: 7,
  openOnCorn: 0.6,
  openOnCleanSecond: 0.9, // metres gained per clean second at full run
  throwInterval: 4.5, // seconds between thrown knives (barn and kitchen only)
  throwIntervalKitchen: 3.2,
};

export const LIVES = 3;

export const OBSTACLE = {
  fence: { width: 46, height: 64, points: 5 },
  hay: { width: 84, height: 62, points: 5 },
  pumpkin: { width: 52, height: 44, points: 5 },
  snare: { width: 56, height: 18, points: 5 },
  pot: { width: 58, height: 40, points: 5 },
};

export const KNIFE = {
  width: 26,
  height: 54,
  fallSpeed: 420,
  fallSpeedPerStage: 90,
  points: 5, // dodged knife
};

export const OVEN = {
  width: 150,
  height: 120,
  flameSeconds: 0.9, // flames up
  calmSeconds: 2.4, // flames down — long enough to run through once they die
  damage: 1,
};

export const PICKUP = {
  corn: { size: 26, points: 10 },
  pumpkin: { size: 34, points: 25 },
  feather: { size: 30, points: 50 },
};

export const SPAWN = {
  obstacleEvery: 1.35, // seconds between obstacle spawns (shrinks per stage)
  obstacleScale: 0.92,
  minObstacleEvery: 0.55,
  pickupEvery: 1.5,
  knifeEvery: 2.6, // falling knives from the sky
  knifeScale: 0.85,
  minKnifeEvery: 1.4,
};

/** How many moving things can exist at once; pools are allocated once, at boot. */
export const POOL_SIZE = 96;

export const PALETTE = {
  panel: 'rgba(20, 12, 8, 0.72)',
  text: '#fff3d6',
  muted: '#e8c890',
  danger: '#ff5a4e',
  good: '#8fd14f',
  gold: '#ffc93c',
  turkeyBody: '#8a5230',
  turkeyWing: '#6e3f22',
  turkeyTail: ['#a0522d', '#d2691e', '#e8a33c', '#c94f2e', '#7a3b1e'],
  turkeyHead: '#e8d8c0',
  turkeyWattle: '#e5534b',
  turkeyBeak: '#f2a93b',
  farmerHat: '#5a4632',
  farmerShirt: '#4a6fa5',
  farmerApron: '#e8e0cc',
  farmerSkin: '#e8b98a',
  farmerBeard: '#d8d0c0',
  knifeBlade: '#dfe6ee',
  knifeHandle: '#7a4a26',
  corn: '#f2c94c',
  pumpkin: '#e8722a',
  flame: ['#ffd23c', '#ff8c2e', '#ff5a2a'],
};

export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';

/** Where the best score is kept between visits (this browser only). */
export const BEST_KEY = 'gobble-escape.best';
