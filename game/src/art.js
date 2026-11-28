// All art is drawn with canvas paths — original vector art, no image files. Every
// creature is drawn facing right (the turkey) or left (the farmer, chasing from behind),
// so the renderer only positions them; it never flips a sprite.

import { FIELD, PALETTE } from './config.js';

function ellipse(ctx, x, y, rx, ry) {
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  ctx.fill();
}

function circle(ctx, x, y, r) {
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
}

function poly(ctx, points) {
  ctx.beginPath();
  ctx.moveTo(points[0][0], points[0][1]);
  for (let i = 1; i < points.length; i += 1) ctx.lineTo(points[i][0], points[i][1]);
  ctx.closePath();
  ctx.fill();
}

/** The turkey, standing on `groundY` at (x, groundY). `phase` animates the run. */
export function drawTurkey(ctx, x, groundY, phase, opts = {}) {
  const { hidden = false, blink = false, dashing = false } = opts;
  if (blink && Math.floor(phase * 14) % 2 === 0) ctx.globalAlpha = 0.35;
  const bob = hidden ? 0 : Math.abs(Math.sin(phase * 9)) * 3;
  const bodyY = groundY - 30 - bob;
  const s = dashing ? 1.06 : 1;

  // Fanned tail, five autumn feathers behind the body.
  ctx.save();
  ctx.translate(x, bodyY);
  ctx.scale(s, s);
  const tailCols = PALETTE.turkeyTail;
  for (let i = 0; i < 5; i += 1) {
    const a = (-0.9 + i * 0.45) * (hidden ? 0.35 : 1);
    ctx.save();
    ctx.rotate(a);
    ctx.fillStyle = tailCols[i];
    ellipse(ctx, -34, -6, 26, 9);
    ctx.fillStyle = 'rgba(255, 220, 150, 0.85)';
    ellipse(ctx, -52, -6, 7, 4);
    ctx.restore();
  }
  // Body.
  ctx.fillStyle = PALETTE.turkeyBody;
  ellipse(ctx, 0, 0, 30, 24);
  // Wing.
  ctx.fillStyle = PALETTE.turkeyWing;
  ctx.beginPath();
  ctx.ellipse(-2, 2, 18, 12, -0.4, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(0,0,0,0.25)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(-14, -2);
  ctx.quadraticCurveTo(-2, 6, 12, 2);
  ctx.stroke();
  // Neck and head.
  ctx.fillStyle = PALETTE.turkeyBody;
  ctx.beginPath();
  ctx.ellipse(20, -22, 8, 16, 0.35, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = PALETTE.turkeyHead;
  circle(ctx, 28, -38, 12);
  // Beak.
  ctx.fillStyle = PALETTE.turkeyBeak;
  poly(ctx, [[38, -40], [50, -36], [38, -32]]);
  // Wattle.
  ctx.fillStyle = PALETTE.turkeyWattle;
  ellipse(ctx, 34, -28, 4, 7);
  // Eye.
  ctx.fillStyle = '#1c1410';
  circle(ctx, 31, -41, 2.4);
  ctx.fillStyle = '#fff';
  circle(ctx, 32, -42, 0.9);
  // Legs, alternating with the run.
  const swing = hidden ? 0 : Math.sin(phase * 9) * 9;
  ctx.strokeStyle = '#e8a33c';
  ctx.lineWidth = 4;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-6, 20);
  ctx.lineTo(-6 + swing, groundY - bodyY + 2);
  ctx.moveTo(6, 20);
  ctx.lineTo(6 - swing, groundY - bodyY + 2);
  ctx.stroke();
  ctx.restore();
  ctx.globalAlpha = 1;
}

/** The farmer, chasing from the left, standing on `groundY` at (x, groundY). */
export function drawFarmer(ctx, x, groundY, phase, opts = {}) {
  const { angry = false } = opts;
  const bob = Math.abs(Math.sin(phase * 8)) * 4;
  const bodyY = groundY - 52 - bob;
  ctx.save();
  ctx.translate(x, bodyY);
  const swing = Math.sin(phase * 8) * 12;
  // Legs (overalls).
  ctx.strokeStyle = '#3a4a6b';
  ctx.lineWidth = 9;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-8, 18);
  ctx.lineTo(-8 + swing, groundY - bodyY);
  ctx.moveTo(8, 18);
  ctx.lineTo(8 - swing, groundY - bodyY);
  ctx.stroke();
  // Boots.
  ctx.fillStyle = '#2e2118';
  ellipse(ctx, -8 + swing, groundY - bodyY - 2, 10, 5);
  ellipse(ctx, 8 - swing, groundY - bodyY - 2, 10, 5);
  // Apron over shirt.
  ctx.fillStyle = PALETTE.farmerShirt;
  ctx.fillRect(-18, -14, 36, 34);
  ctx.fillStyle = PALETTE.farmerApron;
  ctx.fillRect(-12, -6, 24, 26);
  // Arms reaching forward, one holding the pitchfork.
  ctx.strokeStyle = PALETTE.farmerSkin;
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.moveTo(10, -8);
  ctx.lineTo(34, 2);
  ctx.moveTo(-6, -8);
  ctx.lineTo(20, 8);
  ctx.stroke();
  // Pitchfork.
  ctx.strokeStyle = '#8a6a3b';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(34, -26);
  ctx.lineTo(30, 26);
  ctx.stroke();
  ctx.strokeStyle = '#c9ced6';
  ctx.lineWidth = 3;
  for (const dx of [-5, 0, 5]) {
    ctx.beginPath();
    ctx.moveTo(34 + dx, -26);
    ctx.lineTo(34 + dx, -38);
    ctx.stroke();
  }
  // Head, beard, nose.
  ctx.fillStyle = PALETTE.farmerSkin;
  circle(ctx, 0, -30, 14);
  ctx.fillStyle = PALETTE.farmerBeard;
  ellipse(ctx, -2, -20, 11, 8);
  ctx.fillStyle = PALETTE.farmerSkin;
  circle(ctx, 12, -30, 4);
  // Eyes: angry slits when chasing.
  ctx.fillStyle = '#1c1410';
  if (angry) {
    ctx.fillRect(4, -36, 6, 2);
    ctx.fillRect(12, -36, 6, 2);
  } else {
    circle(ctx, 7, -34, 1.8);
    circle(ctx, 14, -34, 1.8);
  }
  // Wide-brim hat.
  ctx.fillStyle = PALETTE.farmerHat;
  ellipse(ctx, 0, -42, 20, 5);
  ctx.beginPath();
  ctx.moveTo(-11, -42);
  ctx.quadraticCurveTo(-11, -58, 0, -58);
  ctx.quadraticCurveTo(11, -58, 11, -42);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

/** A wooden fence post-and-rail, `w` wide, standing on the ground. */
export function drawFence(ctx, x, groundY, w) {
  ctx.fillStyle = '#6b4423';
  ctx.fillRect(x, groundY - 64, 8, 64);
  ctx.fillRect(x + w - 8, groundY - 64, 8, 64);
  ctx.fillStyle = '#8a5a2b';
  ctx.fillRect(x - 4, groundY - 58, w + 8, 9);
  ctx.fillRect(x - 4, groundY - 34, w + 8, 9);
}

/** A hay bale (also the turkey's hiding place). */
export function drawHay(ctx, x, groundY, w, h) {
  ctx.fillStyle = '#d9a441';
  ctx.beginPath();
  ctx.ellipse(x + w / 2, groundY - h / 2, w / 2, h / 2, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#a87c22';
  ctx.lineWidth = 3;
  for (let i = -2; i <= 2; i += 1) {
    ctx.beginPath();
    ctx.ellipse(x + w / 2, groundY - h / 2, (w / 2) * (0.55 + Math.abs(i) * 0.14), (h / 2) * (0.6 + Math.abs(i) * 0.12), 0, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.fillStyle = '#f2c94c';
  ctx.beginPath();
  ctx.ellipse(x + w / 2 - 8, groundY - h / 2 - 8, 12, 5, -0.5, 0, Math.PI * 2);
  ctx.fill();
}

/** A pumpkin on the ground. */
export function drawPumpkin(ctx, x, groundY, r) {
  ctx.fillStyle = PALETTE.pumpkin;
  ellipse(ctx, x, groundY - r * 0.7, r, r * 0.78);
  ctx.strokeStyle = '#b34d12';
  ctx.lineWidth = 3;
  for (const dx of [-r * 0.5, 0, r * 0.5]) {
    ctx.beginPath();
    ctx.ellipse(x + dx * 0.5, groundY - r * 0.7, r * 0.32, r * 0.78, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.strokeStyle = '#5c6e2f';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(x, groundY - r * 1.4);
  ctx.quadraticCurveTo(x + 6, groundY - r * 1.7, x + 12, groundY - r * 1.55);
  ctx.stroke();
}

/** A corn cob pickup, bobbing. */
export function drawCorn(ctx, x, y) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(0.5);
  ctx.fillStyle = PALETTE.corn;
  ellipse(ctx, 0, 0, 8, 15);
  ctx.strokeStyle = '#c99a1e';
  ctx.lineWidth = 1.5;
  for (let i = -2; i <= 2; i += 1) {
    ctx.beginPath();
    ctx.moveTo(-7, i * 5);
    ctx.lineTo(7, i * 5);
    ctx.stroke();
  }
  ctx.fillStyle = '#7da23c';
  poly(ctx, [[-8, 12], [0, 22], [8, 12], [0, 8]]);
  ctx.restore();
}

/** A golden feather pickup. */
export function drawFeather(ctx, x, y, phase) {
  ctx.save();
  ctx.translate(x, y + Math.sin(phase * 3) * 3);
  ctx.rotate(Math.sin(phase * 2) * 0.3);
  ctx.fillStyle = PALETTE.gold;
  ctx.beginPath();
  ctx.ellipse(0, 0, 8, 18, 0.3, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#fff';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(-4, 14);
  ctx.lineTo(6, -16);
  ctx.stroke();
  ctx.restore();
}

/** A falling carving knife, blade first. */
export function drawKnife(ctx, x, y, angle) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.fillStyle = PALETTE.knifeBlade;
  poly(ctx, [[-6, -27], [6, -27], [3, 4], [-3, 4]]);
  ctx.beginPath();
  ctx.moveTo(0, -27);
  ctx.lineTo(0, 4);
  ctx.strokeStyle = 'rgba(255,255,255,0.7)';
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.fillStyle = PALETTE.knifeHandle;
  ctx.fillRect(-5, 4, 10, 18);
  ctx.fillStyle = '#5a3418';
  ctx.fillRect(-5, 9, 10, 2);
  ctx.fillRect(-5, 15, 10, 2);
  ctx.restore();
}

/** The kitchen oven: a big stove with a door; flames lick out when `flames` is 0..1.
 * `warn` pulses the door's glow when the flames are about to come back. */
export function drawOven(ctx, x, groundY, flames, warn = 0) {
  const w = 150;
  const h = 120;
  ctx.fillStyle = '#3a3236';
  ctx.fillRect(x, groundY - h, w, h);
  ctx.fillStyle = '#57504f';
  ctx.fillRect(x + 8, groundY - h + 8, w - 16, 26);
  ctx.fillStyle = '#1c1410';
  ctx.fillRect(x + 18, groundY - h + 48, w - 36, 56);
  ctx.strokeStyle = '#8a8078';
  ctx.lineWidth = 3;
  ctx.strokeRect(x + 18, groundY - h + 48, w - 36, 56);
  // Hot glow inside the door (pulsing warning just before the flames return).
  if (flames > 0.05) {
    ctx.fillStyle = `rgba(255, 120, 40, ${0.25 + flames * 0.55})`;
    ctx.fillRect(x + 22, groundY - h + 52, w - 44, 48);
  } else if (warn) {
    ctx.fillStyle = `rgba(255, 120, 40, ${0.25 + 0.2 * Math.sin(Date.now() / 90)})`;
    ctx.fillRect(x + 22, groundY - h + 52, w - 44, 48);
  }
  // Flame tongues above the stove top.
  for (let i = 0; i < 4; i += 1) {
    const fx = x + 22 + i * 34;
    const fh = (26 + ((i * 37) % 22)) * flames;
    if (fh < 3) continue;
    ctx.fillStyle = PALETTE.flame[i % 3];
    ctx.beginPath();
    ctx.moveTo(fx, groundY - h);
    ctx.quadraticCurveTo(fx + 8, groundY - h - fh, fx + 16, groundY - h);
    ctx.quadraticCurveTo(fx + 8, groundY - h - fh * 0.4, fx, groundY - h);
    ctx.fill();
  }
  // Knobs.
  ctx.fillStyle = '#d8d0c0';
  for (let i = 0; i < 3; i += 1) circle(ctx, x + 34 + i * 40, groundY - h + 21, 5);
}

/** A snare trap: a rope loop lying on the ground. */
export function drawSnare(ctx, x, groundY) {
  ctx.strokeStyle = '#c9a86a';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.ellipse(x, groundY - 4, 26, 8, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(x + 26, groundY - 4);
  ctx.lineTo(x + 44, groundY - 2);
  ctx.stroke();
}

/** A kitchen pot obstacle. */
export function drawPot(ctx, x, groundY) {
  ctx.fillStyle = '#4a4a55';
  ctx.beginPath();
  ctx.ellipse(x, groundY - 18, 30, 20, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#33333d';
  ctx.beginPath();
  ctx.ellipse(x, groundY - 34, 26, 8, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.25)';
  ctx.beginPath();
  ctx.ellipse(x - 10, groundY - 26, 8, 5, -0.4, 0, Math.PI * 2);
  ctx.fill();
}

/** The backdrop for a stage: sky gradient, sun or moon, clouds, far scenery, ground. */
export function drawBackdrop(ctx, stage, time, distance) {
  const { width, height, groundY } = FIELD;
  const grad = ctx.createLinearGradient(0, 0, 0, groundY);
  grad.addColorStop(0, stage.sky[0]);
  grad.addColorStop(0.6, stage.sky[1]);
  grad.addColorStop(1, stage.sky[2]);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, width, groundY + 4);

  // Sun (farmyard) or moon (barn, kitchen).
  const sunX = width - 180 - (distance * 0.02) % 60;
  if (stage.name === 'FARMYARD') {
    ctx.fillStyle = '#fff0b0';
    circle(ctx, sunX, 110, 46);
    ctx.fillStyle = 'rgba(255, 240, 176, 0.35)';
    circle(ctx, sunX, 110, 66);
  } else {
    ctx.fillStyle = '#f2e8c9';
    circle(ctx, sunX, 100, 34);
    ctx.fillStyle = stage.sky[1];
    circle(ctx, sunX + 14, 92, 30);
  }

  // Drifting clouds.
  ctx.fillStyle = 'rgba(255, 244, 220, 0.75)';
  for (let i = 0; i < 4; i += 1) {
    const cx = ((i * 340 + time * 12) % (width + 240)) - 120;
    const cy = 70 + i * 42;
    ellipse(ctx, cx, cy, 52, 16);
    ellipse(ctx, cx + 34, cy + 6, 38, 13);
  }

  // Far scenery, parallax by distance.
  const off = (distance * 30) % 260;
  ctx.fillStyle = stage.name === 'KITCHEN' ? '#241a20' : 'rgba(90, 60, 30, 0.55)';
  if (stage.name === 'FARMYARD') {
    // Farmhouse + silo on the horizon.
    ctx.fillRect(120 - off, groundY - 120, 150, 120);
    poly(ctx, [[105 - off, groundY - 120], [195 - off, groundY - 180], [285 - off, groundY - 120]]);
    ctx.fillStyle = '#8a8f96';
    ctx.fillRect(330 - off, groundY - 170, 60, 170);
    ctx.beginPath();
    ctx.ellipse(360 - off, groundY - 170, 30, 18, 0, Math.PI, 0);
    ctx.fill();
  } else if (stage.name === 'BARN') {
    ctx.fillStyle = 'rgba(40, 24, 14, 0.8)';
    for (let i = 0; i < 6; i += 1) ctx.fillRect(i * 220 - off, groundY - 150, 14, 150);
    ctx.fillRect(0, groundY - 160, width, 16);
  } else {
    // Kitchen: window with night sky + hanging pots.
    ctx.fillStyle = '#0e1420';
    ctx.fillRect(90, 90, 220, 170);
    ctx.fillStyle = '#f2e8c9';
    circle(ctx, 150, 140, 16);
    for (let i = 0; i < 3; i += 1) circle(ctx, 130 + i * 50, 210, 2);
    ctx.strokeStyle = '#2e2118';
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.moveTo(200, 90);
    ctx.lineTo(200, 260);
    ctx.moveTo(90, 175);
    ctx.lineTo(310, 175);
    ctx.stroke();
    ctx.fillStyle = '#3a3236';
    for (let i = 0; i < 4; i += 1) {
      const px = 480 + i * 170;
      ctx.beginPath();
      ctx.ellipse(px, 150, 34, 22, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillRect(px - 2, 96, 4, 34);
    }
  }

  // Ground.
  ctx.fillStyle = stage.ground;
  ctx.fillRect(0, groundY, width, height - groundY);
  ctx.fillStyle = stage.grass;
  ctx.fillRect(0, groundY, width, 10);
  // Ground texture: tufts and stones scrolling with distance.
  ctx.fillStyle = 'rgba(0,0,0,0.18)';
  for (let i = 0; i < 24; i += 1) {
    const gx = ((i * 97 + distance * 60) % (width + 80)) - 40;
    ctx.fillRect(gx, groundY + 26 + (i % 5) * 14, 26, 4);
  }
}
