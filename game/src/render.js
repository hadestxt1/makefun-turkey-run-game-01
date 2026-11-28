// Every pixel of Tom's Thanksgiving Breakout, drawn by hand on canvas.
// No images, no fonts, no assets are loaded: the whole look is procedural,
// so the game runs offline from its own files. Animation phases read the
// run tick, never the wall clock, so a screenshot is reproducible.
import { VIEW_W, VIEW_H, GROUND_Y, GOAL_X, zoneAt } from './config.js';
import { turkeyBox, turkeyDistanceM } from './turkey.js';
import { ovenFlameOn, ovenWarningOn } from './world.js';
import { farmerGap } from './farmer.js';

export const TITLE_START_BTN = { x: 490, y: 516, w: 300, h: 64 };
export const END_RESTART_BTN = { x: 490, y: 536, w: 300, h: 64 };

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function ellipse(ctx, x, y, rx, ry) {
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  ctx.fill();
}

function drawSky(ctx, zone, camX, clouds) {
  const g = ctx.createLinearGradient(0, 0, 0, VIEW_H);
  g.addColorStop(0, zone.skyTop);
  g.addColorStop(0.62, zone.skyBot);
  g.addColorStop(0.621, zone.ground);
  g.addColorStop(1, zone.dirt);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  // A low autumn sun, fixed in the sky.
  ctx.fillStyle = '#fff3b0';
  ellipse(ctx, 1080, 96, 46, 46);
  ctx.fillStyle = 'rgba(255, 243, 176, 0.35)';
  ellipse(ctx, 1080, 96, 72, 72);
  // Clouds drift with the camera at half speed (parallax, still deterministic).
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  for (const c of clouds) {
    const sx = ((c.x * 0.5 - camX * 0.5) % (VIEW_W + 320) + VIEW_W + 320) % (VIEW_W + 320) - 160;
    ellipse(ctx, sx, c.y, 52 * c.s, 20 * c.s);
    ellipse(ctx, sx + 34 * c.s, c.y + 6, 38 * c.s, 16 * c.s);
    ellipse(ctx, sx - 36 * c.s, c.y + 8, 34 * c.s, 14 * c.s);
  }
}

function drawScenery(ctx, state, camX) {
  const { world } = state;
  // Distant trees.
  for (const t of world.trees) {
    const sx = t.x - camX * 0.85;
    if (sx < -80 || sx > VIEW_W + 80) continue;
    const base = GROUND_Y + 6;
    ctx.fillStyle = '#5d3a1e';
    ctx.fillRect(sx - 5 * t.s, base - 60 * t.s, 10 * t.s, 60 * t.s);
    if (t.kind === 'pine') {
      ctx.fillStyle = '#2f6b2f';
      for (let i = 0; i < 3; i++) {
        ctx.beginPath();
        ctx.moveTo(sx - (44 - i * 10) * t.s, base - (52 + i * 34) * t.s);
        ctx.lineTo(sx, base - (104 + i * 34) * t.s);
        ctx.lineTo(sx + (44 - i * 10) * t.s, base - (52 + i * 34) * t.s);
        ctx.closePath();
        ctx.fill();
      }
    } else {
      ctx.fillStyle = '#c96a1e';
      ellipse(ctx, sx, base - 84 * t.s, 46 * t.s, 34 * t.s);
      ellipse(ctx, sx - 28 * t.s, base - 66 * t.s, 28 * t.s, 22 * t.s);
      ellipse(ctx, sx + 28 * t.s, base - 66 * t.s, 28 * t.s, 22 * t.s);
    }
  }
  // Barns standing in the middle distance.
  for (const b of world.barns) {
    const sx = b.x - camX;
    if (sx < -500 || sx > VIEW_W + 100) continue;
    ctx.fillStyle = '#a33327';
    ctx.fillRect(sx, GROUND_Y - b.h, b.w, b.h);
    ctx.fillStyle = '#7c241b';
    ctx.beginPath();
    ctx.moveTo(sx - 20, GROUND_Y - b.h);
    ctx.lineTo(sx + b.w / 2, GROUND_Y - b.h - 90);
    ctx.lineTo(sx + b.w + 20, GROUND_Y - b.h);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#f3e2c7';
    ctx.fillRect(sx + b.w / 2 - 34, GROUND_Y - 120, 68, 120);
    ctx.strokeStyle = '#7c241b';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(sx + b.w / 2 - 34, GROUND_Y - 120);
    ctx.lineTo(sx + b.w / 2 + 34, GROUND_Y);
    ctx.moveTo(sx + b.w / 2 + 34, GROUND_Y - 120);
    ctx.lineTo(sx + b.w / 2 - 34, GROUND_Y);
    ctx.stroke();
  }
  // The forest gate: the finish line Tom is running to.
  const gx = GOAL_X - camX;
  if (gx > -200 && gx < VIEW_W + 200) {
    ctx.fillStyle = '#4a2f16';
    ctx.fillRect(gx - 8, GROUND_Y - 190, 16, 190);
    ctx.fillRect(gx + 92, GROUND_Y - 190, 16, 190);
    ctx.fillStyle = '#2f6b2f';
    ctx.beginPath();
    ctx.moveTo(gx - 30, GROUND_Y - 190);
    ctx.quadraticCurveTo(gx + 50, GROUND_Y - 260, gx + 130, GROUND_Y - 190);
    ctx.lineTo(gx + 130, GROUND_Y - 168);
    ctx.quadraticCurveTo(gx + 50, GROUND_Y - 224, gx - 30, GROUND_Y - 168);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 26px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText('FOREST GATE', gx + 50, GROUND_Y - 196);
  }
  // Ground line and tufts of grass.
  ctx.fillStyle = 'rgba(0,0,0,0.18)';
  ctx.fillRect(0, GROUND_Y, VIEW_W, 6);
}

function drawCorn(ctx, c, camX) {
  const sx = c.x - camX;
  if (sx < -40 || sx > VIEW_W + 40) return;
  ctx.save();
  ctx.translate(sx, c.y);
  ctx.rotate(-0.5);
  ctx.fillStyle = c.golden ? '#ffd94a' : '#f2c230';
  ellipse(ctx, 0, 0, 10, 18);
  ctx.fillStyle = '#7fae56';
  ctx.beginPath();
  ctx.moveTo(-8, 12);
  ctx.lineTo(-16, 26);
  ctx.lineTo(-2, 18);
  ctx.closePath();
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(8, 12);
  ctx.lineTo(16, 26);
  ctx.lineTo(2, 18);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function drawFence(ctx, o, camX) {
  const sx = o.x - camX;
  ctx.fillStyle = '#8a5a2b';
  ctx.fillRect(sx - 4, GROUND_Y - o.h, 8, o.h);
  ctx.fillRect(sx + o.w - 4, GROUND_Y - o.h, 8, o.h);
  ctx.fillRect(sx - 10, GROUND_Y - o.h + 8, o.w + 20, 8);
  ctx.fillRect(sx - 10, GROUND_Y - o.h + 34, o.w + 20, 8);
}

function drawPumpkin(ctx, o, camX) {
  const sx = o.x - camX;
  ctx.fillStyle = '#e07b1f';
  ellipse(ctx, sx + o.w / 2, GROUND_Y - o.h / 2, o.w / 2, o.h / 2);
  ctx.fillStyle = '#c85f10';
  ellipse(ctx, sx + o.w / 2 - 10, GROUND_Y - o.h / 2, 5, o.h / 2 - 4);
  ellipse(ctx, sx + o.w / 2 + 10, GROUND_Y - o.h / 2, 5, o.h / 2 - 4);
  ctx.fillStyle = '#3f7a2a';
  ctx.fillRect(sx + o.w / 2 - 3, GROUND_Y - o.h - 8, 6, 12);
}

function drawCrate(ctx, o, camX) {
  const sx = o.x - camX;
  ctx.fillStyle = '#b98a4e';
  ctx.fillRect(sx, GROUND_Y - o.h, o.w, o.h);
  ctx.strokeStyle = '#7a5a2e';
  ctx.lineWidth = 3;
  ctx.strokeRect(sx + 2, GROUND_Y - o.h + 2, o.w - 4, o.h - 4);
  ctx.beginPath();
  ctx.moveTo(sx, GROUND_Y - o.h);
  ctx.lineTo(sx + o.w, GROUND_Y);
  ctx.moveTo(sx + o.w, GROUND_Y - o.h);
  ctx.lineTo(sx, GROUND_Y);
  ctx.stroke();
}

function drawHaystack(ctx, o, camX, highlight) {
  const sx = o.x - camX;
  ctx.fillStyle = highlight ? '#e8c25a' : '#d9a83c';
  ctx.beginPath();
  ctx.moveTo(sx, GROUND_Y);
  ctx.quadraticCurveTo(sx + o.w / 2, GROUND_Y - o.h - 34, sx + o.w, GROUND_Y);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#a67c22';
  ctx.lineWidth = 2;
  for (let i = 1; i <= 4; i++) {
    ctx.beginPath();
    ctx.moveTo(sx + (o.w * i) / 5, GROUND_Y - 6);
    ctx.quadraticCurveTo(sx + (o.w * i) / 5 + 8, GROUND_Y - o.h / 2, sx + o.w / 2, GROUND_Y - o.h - 20);
    ctx.stroke();
  }
  if (highlight) {
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 20px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText('HIDE!  ↓', sx + o.w / 2, GROUND_Y - o.h - 44);
  }
}

function drawOven(ctx, o, camX, time, tick) {
  const sx = o.x - camX;
  const flame = ovenFlameOn(o, time);
  const warn = ovenWarningOn(o, time);
  ctx.fillStyle = '#3c3c46';
  rr(ctx, sx, GROUND_Y - o.h, o.w, o.h, 8);
  ctx.fill();
  ctx.fillStyle = '#23232b';
  rr(ctx, sx + 12, GROUND_Y - o.h + 14, o.w - 24, 44, 6);
  ctx.fill();
  // The oven mouth glows while the flame is about to burst.
  if (warn || flame) {
    ctx.fillStyle = warn ? '#ff9a3c' : '#ff5a1e';
    ellipse(ctx, sx + o.w / 2, GROUND_Y - 8, 26, flame ? 22 : 12);
  }
  ctx.fillStyle = '#c8c8d0';
  ctx.font = 'bold 15px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText('OVEN', sx + o.w / 2, GROUND_Y - o.h - 12);
  if (flame) {
    const flick = Math.sin(tick * 0.7) * 6;
    ctx.fillStyle = '#ff7a1e';
    ctx.beginPath();
    ctx.moveTo(sx - 14, GROUND_Y - o.h);
    ctx.quadraticCurveTo(sx + o.w / 2 + flick, GROUND_Y - o.h - 96, sx + o.w + 14, GROUND_Y - o.h);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#ffd94a';
    ctx.beginPath();
    ctx.moveTo(sx + 6, GROUND_Y - o.h);
    ctx.quadraticCurveTo(sx + o.w / 2 - flick, GROUND_Y - o.h - 58, sx + o.w - 6, GROUND_Y - o.h);
    ctx.closePath();
    ctx.fill();
  } else if (warn) {
    ctx.fillStyle = '#ff9a3c';
    ctx.font = 'bold 22px Georgia, serif';
    ctx.fillText('!', sx + o.w / 2, GROUND_Y - o.h - 34);
  }
}

function drawKnife(ctx, k, camX) {
  const sx = k.x - camX;
  ctx.save();
  ctx.translate(sx, k.y);
  ctx.rotate(k.spin);
  ctx.fillStyle = '#dfe6ee';
  ctx.beginPath();
  ctx.moveTo(16, -4);
  ctx.lineTo(-14, -4);
  ctx.lineTo(-22, 0);
  ctx.lineTo(-14, 4);
  ctx.lineTo(16, 4);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#5a3a1e';
  ctx.fillRect(-26, -5, 10, 10);
  ctx.restore();
}

// Tom himself: a plump brown turkey with a fanned tail, mid-waddle.
export function drawTurkey(ctx, tom, camX, tick) {
  if (tom.hiding) return; // tucked behind the haystack
  const sx = tom.x - camX;
  const box = turkeyBox(tom);
  const cx = sx;
  const feetY = tom.y;
  const duck = tom.ducking;
  const blink = tom.invuln > 0 && Math.floor(tick / 4) % 2 === 0;
  if (blink) ctx.globalAlpha = 0.35;
  const legSwing = tom.onGround ? Math.sin(tom.runCycle * 2.4) * 10 : 6;
  // Tail feathers, fanned behind.
  ctx.fillStyle = '#8a5a2b';
  for (let i = -2; i <= 2; i++) {
    ctx.save();
    ctx.translate(cx - 16, feetY - (duck ? 26 : 44));
    ctx.rotate(i * 0.42 - 0.5);
    ellipse(ctx, -16, 0, 7, 24);
    ctx.restore();
  }
  ctx.fillStyle = '#c98a3c';
  for (let i = -2; i <= 2; i++) {
    ctx.save();
    ctx.translate(cx - 16, feetY - (duck ? 26 : 44));
    ctx.rotate(i * 0.42 - 0.5);
    ellipse(ctx, -16, -8, 4, 14);
    ctx.restore();
  }
  // Legs.
  ctx.strokeStyle = '#e07b1f';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(cx - 6, feetY - 14);
  ctx.lineTo(cx - 6 + legSwing, feetY);
  ctx.moveTo(cx + 8, feetY - 14);
  ctx.lineTo(cx + 8 - legSwing, feetY);
  ctx.stroke();
  // Body.
  ctx.fillStyle = '#7a4a22';
  ellipse(ctx, cx, feetY - (duck ? 22 : 34), 30, duck ? 18 : 26);
  // Wing.
  ctx.fillStyle = '#5d3616';
  ellipse(ctx, cx - 4, feetY - (duck ? 22 : 32), 16, 10);
  // Neck and head.
  ctx.fillStyle = '#7a4a22';
  ctx.fillRect(cx + 16, feetY - (duck ? 44 : 62), 10, duck ? 22 : 30);
  ctx.fillStyle = '#a8622c';
  ellipse(ctx, cx + 24, feetY - (duck ? 48 : 68), 13, 12);
  // Beak, wattle and eye.
  ctx.fillStyle = '#f2a81d';
  ctx.beginPath();
  ctx.moveTo(cx + 34, feetY - (duck ? 50 : 70));
  ctx.lineTo(cx + 48, feetY - (duck ? 46 : 66));
  ctx.lineTo(cx + 34, feetY - (duck ? 44 : 62));
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#d93636';
  ellipse(ctx, cx + 30, feetY - (duck ? 40 : 58), 4, 7);
  ctx.fillStyle = '#1a1a1a';
  ellipse(ctx, cx + 28, feetY - (duck ? 50 : 70), 2.5, 2.5);
  ctx.globalAlpha = 1;
}

export function drawFarmer(ctx, f, camX, tick) {
  const sx = f.x - camX;
  if (sx < -120 || sx > VIEW_W + 120) return;
  const feetY = f.y;
  const legSwing = Math.sin(f.runCycle * 2.2) * 12;
  const windup = f.windup > 0;
  // Legs in blue overalls.
  ctx.strokeStyle = '#2e4a7a';
  ctx.lineWidth = 8;
  ctx.beginPath();
  ctx.moveTo(sx - 6, feetY - 34);
  ctx.lineTo(sx - 6 + legSwing, feetY);
  ctx.moveTo(sx + 8, feetY - 34);
  ctx.lineTo(sx + 8 - legSwing, feetY);
  ctx.stroke();
  // Body: red shirt, overalls.
  ctx.fillStyle = '#b03a2e';
  rr(ctx, sx - 18, feetY - 78, 38, 46, 8);
  ctx.fill();
  ctx.fillStyle = '#2e4a7a';
  ctx.fillRect(sx - 16, feetY - 44, 34, 14);
  // Head with straw hat.
  ctx.fillStyle = '#e8b88a';
  ellipse(ctx, sx + 2, feetY - 90, 14, 13);
  ctx.fillStyle = '#d9a83c';
  ellipse(ctx, sx + 2, feetY - 100, 24, 6);
  ctx.fillRect(sx - 8, feetY - 116, 20, 16);
  // Beard.
  ctx.fillStyle = '#e8e0d0';
  ellipse(ctx, sx + 4, feetY - 80, 9, 6);
  // Arm + pitchfork, raised while winding up a throw.
  const armAngle = windup ? -1.9 : -0.5;
  ctx.strokeStyle = '#e8b88a';
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.moveTo(sx + 14, feetY - 66);
  ctx.lineTo(sx + 14 + Math.cos(armAngle) * 26, feetY - 66 + Math.sin(armAngle) * 26);
  ctx.stroke();
  ctx.strokeStyle = '#8a8a8a';
  ctx.lineWidth = 4;
  const px = sx + 30;
  ctx.beginPath();
  ctx.moveTo(px, feetY - 20);
  ctx.lineTo(px + (windup ? -14 : 6), feetY - 96);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(px + (windup ? -14 : 6) - 8, feetY - 96);
  ctx.lineTo(px + (windup ? -14 : 6), feetY - 110);
  ctx.lineTo(px + (windup ? -14 : 6) + 8, feetY - 96);
  ctx.stroke();
  // A "!" when he is about to throw.
  if (windup) {
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 26px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText('!', sx + 2, feetY - 128);
  }
}

function drawHud(ctx, state) {
  const { tom, farmer } = state;
  const distM = turkeyDistanceM(tom);
  const zone = zoneAt(distM);
  ctx.fillStyle = 'rgba(20, 16, 10, 0.55)';
  rr(ctx, 16, 14, 620, 56, 12);
  ctx.fill();
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 24px Georgia, serif';
  ctx.textAlign = 'left';
  ctx.fillText(`SCORE ${tom.score}`, 32, 50);
  ctx.fillText(`${distM} m / 1000 m`, 220, 50);
  ctx.fillText(`🌽 ${tom.corn}`, 452, 50);
  // Hearts.
  for (let i = 0; i < 3; i++) {
    ctx.fillStyle = i < tom.hearts ? '#e03636' : 'rgba(255,255,255,0.3)';
    const hx = 560 + i * 30;
    ctx.beginPath();
    ctx.moveTo(hx, 44);
    ctx.bezierCurveTo(hx - 12, 30, hx - 22, 40, hx, 54);
    ctx.bezierCurveTo(hx + 22, 40, hx + 12, 30, hx, 44);
    ctx.fill();
  }
  // Farmer proximity: the closer he is, the redder the bar.
  const gap = Math.max(0, farmerGap(farmer, tom.x));
  const danger = 1 - Math.min(1, gap / 400);
  ctx.fillStyle = 'rgba(20, 16, 10, 0.55)';
  rr(ctx, VIEW_W - 316, 14, 300, 56, 12);
  ctx.fill();
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 18px Georgia, serif';
  ctx.textAlign = 'left';
  ctx.fillText('FARMER', VIEW_W - 300, 38);
  ctx.fillStyle = danger > 0.66 ? '#e03636' : danger > 0.33 ? '#f2a81d' : '#7fae56';
  rr(ctx, VIEW_W - 300, 46, 268 * danger, 12, 6);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.6)';
  ctx.lineWidth = 2;
  rr(ctx, VIEW_W - 300, 46, 268, 12, 6);
  ctx.stroke();
  // Zone banner, below the HUD row so it never covers the hearts.
  ctx.fillStyle = 'rgba(20, 16, 10, 0.55)';
  const zw = 200;
  rr(ctx, (VIEW_W - zw) / 2, 84, zw, 40, 12);
  ctx.fill();
  ctx.fillStyle = '#ffe9b0';
  ctx.font = 'bold 20px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText(zone.name.toUpperCase(), VIEW_W / 2, 112);
  // Controls hint.
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  ctx.font = '15px Georgia, serif';
  ctx.textAlign = 'right';
  ctx.fillText('↑ / Space jump · ↓ hide · → sprint · M mute', VIEW_W - 16, VIEW_H - 14);
}

function drawButton(ctx, btn, label, hover) {
  ctx.fillStyle = hover ? '#f2a81d' : '#e07b1f';
  rr(ctx, btn.x, btn.y, btn.w, btn.h, 12);
  ctx.fill();
  ctx.strokeStyle = '#7a4a12';
  ctx.lineWidth = 3;
  rr(ctx, btn.x, btn.y, btn.w, btn.h, 12);
  ctx.stroke();
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 28px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText(label, btn.x + btn.w / 2, btn.y + 41);
}

function drawTitle(ctx, state) {
  const { mouse } = state.input;
  ctx.fillStyle = 'rgba(20, 12, 6, 0.45)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.fillStyle = '#ffe9b0';
  ctx.font = 'bold 72px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText("TOM'S", VIEW_W / 2, 150);
  ctx.fillText('THANKSGIVING', VIEW_W / 2, 228);
  ctx.fillText('BREAKOUT', VIEW_W / 2, 306);
  ctx.fillStyle = '#fff';
  ctx.font = 'italic 26px Georgia, serif';
  ctx.fillText('One turkey. One farmer. One dinner to escape.', VIEW_W / 2, 356);
  ctx.font = '20px Georgia, serif';
  ctx.fillText('Run 1000 m from the farmyard to the forest gate.', VIEW_W / 2, 396);
  ctx.fillText('Jump fences, hide in haystacks, dodge carving knives', VIEW_W / 2, 426);
  ctx.fillText('and oven flames — and do not let Farmer Jed catch you.', VIEW_W / 2, 456);
  const hover = mouse.x >= TITLE_START_BTN.x && mouse.x <= TITLE_START_BTN.x + TITLE_START_BTN.w &&
    mouse.y >= TITLE_START_BTN.y && mouse.y <= TITLE_START_BTN.y + TITLE_START_BTN.h;
  drawButton(ctx, TITLE_START_BTN, '▶  START THE RUN', hover);
  ctx.fillStyle = 'rgba(255,255,255,0.8)';
  ctx.font = '17px Georgia, serif';
  ctx.fillText('Keyboard: ↑ / Space jump · ↓ hide · → sprint · R restart · M mute', VIEW_W / 2, 622);
  ctx.fillText('Mouse: click Start, or click the canvas to jump.', VIEW_W / 2, 648);
}

function drawEnd(ctx, state, escaped) {
  const { tom } = state;
  const { mouse } = state.input;
  ctx.fillStyle = escaped ? 'rgba(18, 60, 20, 0.55)' : 'rgba(60, 12, 8, 0.55)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.fillStyle = '#ffe9b0';
  ctx.font = 'bold 76px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText(escaped ? 'ESCAPED!' : 'CAUGHT!', VIEW_W / 2, 190);
  ctx.fillStyle = '#fff';
  ctx.font = 'italic 26px Georgia, serif';
  ctx.fillText(
    escaped
      ? 'Tom slips through the forest gate — no Thanksgiving dinner today.'
      : 'Farmer Jed serves Tom for Thanksgiving dinner. The farm wins this time.',
    VIEW_W / 2, 244,
  );
  ctx.font = 'bold 30px Georgia, serif';
  ctx.fillText(`SCORE ${tom.score}`, VIEW_W / 2, 330);
  ctx.font = '22px Georgia, serif';
  ctx.fillText(
    `Distance ${turkeyDistanceM(tom)} m  ·  Corn ${tom.corn}  ·  Hides ${tom.hides}  ·  Hearts left ${Math.max(0, tom.hearts)}`,
    VIEW_W / 2, 372,
  );
  if (escaped) ctx.fillText(`Escape bonus +${500} included.`, VIEW_W / 2, 404);
  const hover = mouse.x >= END_RESTART_BTN.x && mouse.x <= END_RESTART_BTN.x + END_RESTART_BTN.w &&
    mouse.y >= END_RESTART_BTN.y && mouse.y <= END_RESTART_BTN.y + END_RESTART_BTN.h;
  drawButton(ctx, END_RESTART_BTN, '↻  RUN AGAIN', hover);
  ctx.fillStyle = 'rgba(255,255,255,0.8)';
  ctx.font = '17px Georgia, serif';
  ctx.fillText('Press R or click Run Again to play again.', VIEW_W / 2, 648);
}

export function render(ctx, state) {
  const { tom, farmer, world, knives, screen } = state;
  const camX = Math.max(0, tom.x - 320);
  const zone = zoneAt(turkeyDistanceM(tom));
  const distM = turkeyDistanceM(tom);

  ctx.clearRect(0, 0, VIEW_W, VIEW_H);
  drawSky(ctx, zone, camX, world.clouds);
  drawScenery(ctx, state, camX);

  // Corn and obstacles in view.
  for (const c of world.corns) drawCorn(ctx, c, camX);
  const near = state.world.obstacles.filter((o) => o.x + o.w > camX - 200 && o.x < camX + VIEW_W + 200);
  const hideTarget = tom.hiding ? tom.hideSpot : null;
  for (const o of near) {
    if (o.kind === 'fence') drawFence(ctx, o, camX);
    else if (o.kind === 'pumpkin') drawPumpkin(ctx, o, camX);
    else if (o.kind === 'crate') drawCrate(ctx, o, camX);
    else if (o.kind === 'oven') drawOven(ctx, o, camX, state.time, state.tick);
    else if (o.kind === 'haystack') {
      const nearHay = !tom.hiding && tom.onGround && Math.abs(tom.x - (o.x + o.w / 2)) < 120;
      drawHaystack(ctx, o, camX, nearHay);
    }
  }

  // Tom, then the haystack he hides behind, then the farmer and knives.
  drawTurkey(ctx, tom, camX, state.tick);
  if (hideTarget) drawHaystack(ctx, hideTarget, camX, false);
  drawFarmer(ctx, farmer, camX, state.tick);
  for (const k of knives) drawKnife(ctx, k, camX);

  // A stumble flashes a warning; hiding shows the farmer's search.
  if (tom.stumble > 0 && screen === 'play') {
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 24px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText('TRIPPED! The farmer gains on you!', VIEW_W / 2, 170);
  }
  if (tom.hiding) {
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 24px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText(farmer.state === 'search' ? 'Shhh… he is sniffing around the haystack.' : 'Hidden! Hold still…', VIEW_W / 2, 170);
  }

  if (screen === 'play' || screen === 'paused') drawHud(ctx, state);
  if (screen === 'title') drawTitle(ctx, state);
  if (screen === 'caught') drawEnd(ctx, state, false);
  if (screen === 'escaped') drawEnd(ctx, state, true);
  if (screen === 'paused') {
    ctx.fillStyle = 'rgba(20, 12, 6, 0.5)';
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 64px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText('PAUSED', VIEW_W / 2, 340);
    ctx.font = '22px Georgia, serif';
    ctx.fillText('Press P or Esc to keep running.', VIEW_W / 2, 392);
  }
}
