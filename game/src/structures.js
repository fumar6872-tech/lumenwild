// Drawing of the built world: village houses, the town hall, the stall and well, and the five
// landmarks (shrine, windmill, bridge, lighthouse, tower) whose beacons glow when lit.
// Everything is drawn in top-down 3/4 view with a consistent warm palette.
import { PALETTE } from './config.js';
import { drawShadow } from './entities.js';

function roof(ctx, x, y, w, h, color, ridge) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(x, y + h);
  ctx.lineTo(x + w * 0.5, y);
  ctx.lineTo(x + w, y + h);
  ctx.closePath();
  ctx.fill();
  if (ridge) {
    ctx.strokeStyle = ridge;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(x + 3, y + h - 1);
    ctx.lineTo(x + w * 0.5, y + 2);
    ctx.lineTo(x + w - 3, y + h - 1);
    ctx.stroke();
  }
}

function windowPane(ctx, x, y, w, h, lit, time, phase) {
  const glow = lit ? 0.85 + Math.sin(time * 2 + phase) * 0.12 : 0.0;
  ctx.fillStyle = lit ? `rgba(255, 205, 100, ${glow})` : '#4a5a6a';
  ctx.fillRect(x, y, w, h);
  ctx.strokeStyle = '#5a3a22';
  ctx.lineWidth = 1.5;
  ctx.strokeRect(x, y, w, h);
  if (lit) {
    ctx.fillStyle = 'rgba(255,220,130,0.18)';
    ctx.beginPath();
    ctx.arc(x + w / 2, y + h / 2, 14, 0, Math.PI * 2);
    ctx.fill();
  }
}

function house(ctx, b, time, lit = true) {
  const { x, y, w, h } = b;
  drawShadow(ctx, x + w / 2, y + h + 4, w * 0.55, 9, 0.24);
  // walls
  ctx.fillStyle = '#e9dcc0';
  ctx.fillRect(x + 4, y + h * 0.42, w - 8, h * 0.58);
  ctx.fillStyle = 'rgba(120,90,60,0.18)';
  ctx.fillRect(x + 4, y + h * 0.42, w - 8, 6);
  // timber beams
  ctx.fillStyle = '#7a5636';
  ctx.fillRect(x + 4, y + h * 0.42, 4, h * 0.58);
  ctx.fillRect(x + w - 8, y + h * 0.42, 4, h * 0.58);
  // roof
  roof(ctx, x - 2, y - 4, w + 4, h * 0.56, b.roof ?? '#b5533c', 'rgba(0,0,0,0.25)');
  // door
  ctx.fillStyle = '#6a4424';
  ctx.beginPath();
  ctx.roundRect(x + w / 2 - 6, y + h - 18, 12, 18, [5, 5, 0, 0]);
  ctx.fill();
  ctx.fillStyle = '#ffd166';
  ctx.beginPath();
  ctx.arc(x + w / 2 + 3, y + h - 9, 1.2, 0, Math.PI * 2);
  ctx.fill();
  // windows
  windowPane(ctx, x + 10, y + h * 0.58, 10, 10, lit, time, b.x);
  windowPane(ctx, x + w - 20, y + h * 0.58, 10, 10, lit, time, b.y);
  // chimney
  ctx.fillStyle = '#6a4a3a';
  ctx.fillRect(x + w * 0.72, y + 2, 8, 12);
  // smoke
  if (lit) {
    for (let i = 0; i < 3; i += 1) {
      const t = (time * 0.4 + i * 0.33) % 1;
      ctx.fillStyle = `rgba(240,240,240,${0.32 * (1 - t)})`;
      ctx.beginPath();
      ctx.arc(x + w * 0.72 + 4 + Math.sin(t * 6 + b.x) * 5, y + 2 - t * 26, 3 + t * 5, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

function townHall(ctx, b, time) {
  const { x, y, w, h } = b;
  drawShadow(ctx, x + w / 2, y + h + 5, w * 0.55, 10, 0.26);
  ctx.fillStyle = '#efe3c8';
  ctx.fillRect(x + 4, y + h * 0.45, w - 8, h * 0.55);
  ctx.fillStyle = '#7a5636';
  ctx.fillRect(x + 4, y + h * 0.45, 4, h * 0.55);
  ctx.fillRect(x + w - 8, y + h * 0.45, 4, h * 0.55);
  roof(ctx, x - 4, y - 6, w + 8, h * 0.58, '#8a3b2e', 'rgba(0,0,0,0.25)');
  // columns
  ctx.fillStyle = '#d8c9a8';
  for (let i = 0; i < 4; i += 1) ctx.fillRect(x + 16 + i * ((w - 40) / 3), y + h * 0.55, 5, h * 0.42);
  // door
  ctx.fillStyle = '#5a3a1c';
  ctx.beginPath();
  ctx.roundRect(x + w / 2 - 10, y + h - 30, 20, 30, [10, 10, 0, 0]);
  ctx.fill();
  // clock tower
  ctx.fillStyle = '#e9dcc0';
  ctx.fillRect(x + w / 2 - 14, y - 22, 28, 28);
  ctx.fillStyle = '#8a3b2e';
  ctx.beginPath();
  ctx.moveTo(x + w / 2 - 18, y - 20);
  ctx.lineTo(x + w / 2, y - 44);
  ctx.lineTo(x + w / 2 + 18, y - 20);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#fff7e0';
  ctx.beginPath();
  ctx.arc(x + w / 2, y - 8, 9, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#3a2a1c';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(x + w / 2, y - 8);
  ctx.lineTo(x + w / 2 + 4, y - 13);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(x + w / 2, y - 8);
  ctx.lineTo(x + w / 2, y - 2);
  ctx.stroke();
  // windows
  windowPane(ctx, x + 18, y + h * 0.55, 10, 12, true, time, b.x);
  windowPane(ctx, x + w - 28, y + h * 0.55, 10, 12, true, time, b.y);
  // banner
  ctx.fillStyle = '#ffd166';
  ctx.fillRect(x + w / 2 - 14, y + h * 0.52, 28, 5);
}

function stall(ctx, b, time) {
  const { x, y, w, h } = b;
  drawShadow(ctx, x + w / 2, y + h + 3, w * 0.55, 6, 0.22);
  ctx.fillStyle = '#7a5636';
  ctx.fillRect(x + 4, y + h * 0.3, 4, h * 0.7);
  ctx.fillRect(x + w - 8, y + h * 0.3, 4, h * 0.7);
  // striped awning
  for (let i = 0; i < 7; i += 1) {
    ctx.fillStyle = i % 2 === 0 ? '#e8553d' : '#fff1d6';
    ctx.fillRect(x + i * (w / 7), y, w / 7, h * 0.45);
  }
  // goods
  ctx.fillStyle = '#ff9f43'; ctx.beginPath(); ctx.arc(x + 18, y + h * 0.7, 5, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#7ee081'; ctx.beginPath(); ctx.arc(x + 34, y + h * 0.7, 5, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#ff5c7a'; ctx.beginPath(); ctx.arc(x + 50, y + h * 0.7, 5, 0, Math.PI * 2); ctx.fill();
  // lantern
  ctx.fillStyle = `rgba(255,205,110,${0.8 + Math.sin(time * 5) * 0.1})`;
  ctx.beginPath(); ctx.arc(x + w - 6, y + 2, 3, 0, Math.PI * 2); ctx.fill();
}

function well(ctx, b) {
  const cx = b.x + b.w / 2;
  const cy = b.y + b.h / 2;
  ctx.fillStyle = 'rgba(60,60,60,0.25)';
  ctx.beginPath();
  ctx.ellipse(cx, cy + 4, 20, 12, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#9a9384';
  ctx.beginPath();
  ctx.ellipse(cx, cy, 17, 13, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#3a7ea8';
  ctx.beginPath();
  ctx.ellipse(cx, cy, 10, 7, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#7a5636';
  ctx.fillRect(cx - 14, cy - 20, 3, 20);
  ctx.fillRect(cx + 11, cy - 20, 3, 20);
  ctx.fillStyle = '#b5533c';
  ctx.beginPath();
  ctx.moveTo(cx - 18, cy - 18);
  ctx.lineTo(cx, cy - 30);
  ctx.lineTo(cx + 18, cy - 18);
  ctx.closePath();
  ctx.fill();
}

function barn(ctx, b, time) {
  const { x, y, w, h } = b;
  drawShadow(ctx, x + w / 2, y + h + 4, w * 0.55, 9, 0.24);
  ctx.fillStyle = '#a3413a';
  ctx.fillRect(x + 4, y + h * 0.4, w - 8, h * 0.6);
  roof(ctx, x - 2, y - 4, w + 4, h * 0.56, b.roof ?? '#8a2f2a', 'rgba(0,0,0,0.25)');
  // big doors
  ctx.fillStyle = '#f0e2c6';
  ctx.fillRect(x + w / 2 - 13, y + h - 26, 26, 26);
  ctx.strokeStyle = '#7a2a24';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(x + w / 2 - 13, y + h - 26); ctx.lineTo(x + w / 2 + 13, y + h); ctx.moveTo(x + w / 2 + 13, y + h - 26); ctx.lineTo(x + w / 2 - 13, y + h);
  ctx.stroke();
  // hay bale
  ctx.fillStyle = '#e8c85a';
  ctx.fillRect(x + 8, y + h - 14, 14, 12);
  ctx.fillStyle = '#c8a83a';
  ctx.fillRect(x + 8, y + h - 9, 14, 2);
}

function shrine(ctx, b, lit, time) {
  const cx = b.x + b.w / 2;
  const cy = b.y + b.h / 2;
  drawShadow(ctx, cx, cy + 28, 46, 16, 0.28);
  // stone platform steps
  ctx.fillStyle = '#8f8778';
  ctx.beginPath();
  ctx.ellipse(cx, cy + 18, 48, 22, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#a39a89';
  ctx.beginPath();
  ctx.ellipse(cx, cy + 10, 38, 17, 0, 0, Math.PI * 2);
  ctx.fill();
  // pillars
  ctx.fillStyle = '#cfc6b2';
  for (const dx of [-26, 26]) ctx.fillRect(cx + dx - 4, cy - 22, 8, 34);
  // roof (pagoda-like)
  ctx.fillStyle = '#5d4a3a';
  ctx.beginPath();
  ctx.moveTo(cx - 42, cy - 18);
  ctx.quadraticCurveTo(cx - 20, cy - 44, cx, cy - 50);
  ctx.quadraticCurveTo(cx + 20, cy - 44, cx + 42, cy - 18);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#7a6248';
  ctx.beginPath();
  ctx.moveTo(cx - 34, cy - 22);
  ctx.quadraticCurveTo(cx, cy - 46, cx + 34, cy - 22);
  ctx.closePath();
  ctx.fill();
  // brazier / beacon bowl
  ctx.fillStyle = '#3a2a1c';
  ctx.beginPath();
  ctx.ellipse(cx, cy - 4, 14, 7, 0, 0, Math.PI * 2);
  ctx.fill();
  drawBeaconFlame(ctx, cx, cy - 8, lit, time, 1.0);
}

function windmill(ctx, b, lit, time) {
  const cx = b.x + b.w / 2;
  const cy = b.y + b.h / 2;
  drawShadow(ctx, cx, cy + 34, 32, 12, 0.28);
  // tower body
  ctx.fillStyle = '#e8dcc0';
  ctx.beginPath();
  ctx.moveTo(cx - 20, cy + 34);
  ctx.lineTo(cx - 14, cy - 20);
  ctx.lineTo(cx + 14, cy - 20);
  ctx.lineTo(cx + 20, cy + 34);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = 'rgba(120,90,60,0.2)';
  ctx.fillRect(cx + 6, cy - 20, 8, 54);
  // cap
  ctx.fillStyle = '#8a3b2e';
  ctx.beginPath();
  ctx.moveTo(cx - 20, cy - 18);
  ctx.lineTo(cx, cy - 42);
  ctx.lineTo(cx + 20, cy - 18);
  ctx.closePath();
  ctx.fill();
  // door & window
  ctx.fillStyle = '#6a4424';
  ctx.beginPath();
  ctx.roundRect(cx - 7, cy + 14, 14, 20, [7, 7, 0, 0]);
  ctx.fill();
  windowPane(ctx, cx - 5, cy - 6, 10, 10, true, time, b.x);
  // sails (rotate)
  const angle = time * (lit ? 1.2 : 0.25);
  ctx.save();
  ctx.translate(cx, cy - 20);
  ctx.rotate(angle);
  const sailColor = lit ? '#fff6e0' : '#b9b0a0';
  for (let i = 0; i < 4; i += 1) {
    ctx.rotate(Math.PI / 2);
    ctx.fillStyle = '#5a3a22';
    ctx.fillRect(-2, 0, 4, 46);
    ctx.fillStyle = sailColor;
    ctx.fillRect(2, 8, 14, 34);
    ctx.strokeStyle = 'rgba(120,90,60,0.6)';
    ctx.lineWidth = 1;
    for (let k = 0; k < 4; k += 1) {
      ctx.beginPath();
      ctx.moveTo(2, 10 + k * 8);
      ctx.lineTo(16, 10 + k * 8);
      ctx.stroke();
    }
  }
  ctx.restore();
  // hub
  ctx.fillStyle = '#ffd166';
  ctx.beginPath();
  ctx.arc(cx, cy - 20, 5, 0, Math.PI * 2);
  ctx.fill();
}

function lighthouse(ctx, b, lit, time) {
  const cx = b.x + b.w / 2;
  const cy = b.y + b.h / 2;
  drawShadow(ctx, cx, cy + 32, 40, 14, 0.28);
  // rock base
  ctx.fillStyle = '#6f675c';
  ctx.beginPath();
  ctx.ellipse(cx, cy + 24, 40, 16, 0, 0, Math.PI * 2);
  ctx.fill();
  // tower
  ctx.fillStyle = '#f4efe4';
  ctx.beginPath();
  ctx.moveTo(cx - 22, cy + 24);
  ctx.lineTo(cx - 15, cy - 30);
  ctx.lineTo(cx + 15, cy - 30);
  ctx.lineTo(cx + 22, cy + 24);
  ctx.closePath();
  ctx.fill();
  // red stripes
  ctx.fillStyle = '#c0392b';
  ctx.beginPath();
  ctx.moveTo(cx - 20, cy + 10);
  ctx.lineTo(cx - 18, cy - 4);
  ctx.lineTo(cx + 18, cy - 4);
  ctx.lineTo(cx + 20, cy + 10);
  ctx.closePath();
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(cx - 16, cy - 18);
  ctx.lineTo(cx - 15, cy - 26);
  ctx.lineTo(cx + 15, cy - 26);
  ctx.lineTo(cx + 16, cy - 18);
  ctx.closePath();
  ctx.fill();
  // gallery
  ctx.fillStyle = '#3a3a3a';
  ctx.fillRect(cx - 20, cy - 36, 40, 5);
  // lantern room
  ctx.fillStyle = lit ? '#ffe08a' : '#6a7a8a';
  ctx.fillRect(cx - 12, cy - 50, 24, 14);
  ctx.fillStyle = '#2f3a44';
  ctx.beginPath();
  ctx.moveTo(cx - 15, cy - 50);
  ctx.lineTo(cx, cy - 66);
  ctx.lineTo(cx + 15, cy - 50);
  ctx.closePath();
  ctx.fill();
  // beam of light when lit
  if (lit) {
    const sweep = Math.sin(time * 1.4) * 1.5;
    ctx.save();
    ctx.translate(cx, cy - 44);
    ctx.rotate(sweep);
    const grad = ctx.createLinearGradient(0, 0, 320, 0);
    grad.addColorStop(0, 'rgba(255,235,150,0.55)');
    grad.addColorStop(1, 'rgba(255,235,150,0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(0, -6);
    ctx.lineTo(320, -60);
    ctx.lineTo(320, 60);
    ctx.lineTo(0, 6);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }
  // door
  ctx.fillStyle = '#5a3a1c';
  ctx.beginPath();
  ctx.roundRect(cx - 6, cy + 10, 12, 16, [6, 6, 0, 0]);
  ctx.fill();
  drawBeaconOrb(ctx, cx, cy - 44, lit, time);
}

function tower(ctx, b, lit, time) {
  const cx = b.x + b.w / 2;
  const cy = b.y + b.h / 2;
  drawShadow(ctx, cx, cy + 36, 40, 14, 0.30);
  // stone base
  ctx.fillStyle = '#8a8276';
  ctx.beginPath();
  ctx.moveTo(cx - 36, cy + 34);
  ctx.lineTo(cx - 28, cy - 10);
  ctx.lineTo(cx + 28, cy - 10);
  ctx.lineTo(cx + 36, cy + 34);
  ctx.closePath();
  ctx.fill();
  // stone blocks
  ctx.strokeStyle = 'rgba(60,55,50,0.45)';
  ctx.lineWidth = 1.5;
  for (let i = 0; i < 5; i += 1) {
    ctx.beginPath();
    ctx.moveTo(cx - 32 + i, cy + 2 + i * 8);
    ctx.lineTo(cx + 32 - i, cy + 2 + i * 8);
    ctx.stroke();
  }
  // upper tower
  ctx.fillStyle = '#a39a89';
  ctx.beginPath();
  ctx.moveTo(cx - 24, cy - 8);
  ctx.lineTo(cx - 20, cy - 46);
  ctx.lineTo(cx + 20, cy - 46);
  ctx.lineTo(cx + 24, cy - 8);
  ctx.closePath();
  ctx.fill();
  // battlements
  ctx.fillStyle = '#7f776b';
  for (let i = 0; i < 5; i += 1) ctx.fillRect(cx - 24 + i * 10.5, cy - 52, 6, 8);
  // roof
  ctx.fillStyle = '#4a5a7a';
  ctx.beginPath();
  ctx.moveTo(cx - 22, cy - 46);
  ctx.lineTo(cx, cy - 78);
  ctx.lineTo(cx + 22, cy - 46);
  ctx.closePath();
  ctx.fill();
  // windows
  windowPane(ctx, cx - 5, cy - 38, 10, 12, true, time, b.x);
  windowPane(ctx, cx - 5, cy + 6, 10, 14, lit, time, b.y);
  drawBeaconOrb(ctx, cx, cy - 82, lit, time);
  // flag
  ctx.strokeStyle = '#3a2a1c';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(cx, cy - 78);
  ctx.lineTo(cx, cy - 98);
  ctx.stroke();
  ctx.fillStyle = lit ? '#ffd166' : '#8a8a8a';
  ctx.beginPath();
  ctx.moveTo(cx, cy - 98);
  ctx.lineTo(cx + 18 + Math.sin(time * 4) * 2, cy - 93);
  ctx.lineTo(cx, cy - 88);
  ctx.closePath();
  ctx.fill();
}

function drawBeaconOrb(ctx, cx, cy, lit, time) {
  if (lit) {
    const pulse = 0.7 + Math.sin(time * 3) * 0.3;
    ctx.fillStyle = `rgba(255, 190, 80, ${0.18 * pulse})`;
    ctx.beginPath();
    ctx.arc(cx, cy, 30 * pulse + 8, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = `rgba(255, 220, 120, ${0.30 * pulse})`;
    ctx.beginPath();
    ctx.arc(cx, cy, 18 * pulse + 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffe08a';
    ctx.beginPath();
    ctx.arc(cx, cy, 8, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fff8dc';
    ctx.beginPath();
    ctx.arc(cx - 2, cy - 2, 3.5, 0, Math.PI * 2);
    ctx.fill();
  } else {
    ctx.fillStyle = '#4a4a52';
    ctx.beginPath();
    ctx.arc(cx, cy, 8, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#6a6a72';
    ctx.beginPath();
    ctx.arc(cx - 2, cy - 2, 3, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawBeaconFlame(ctx, cx, cy, lit, time, scale) {
  if (!lit) {
    ctx.fillStyle = '#5a4a3a';
    ctx.beginPath();
    ctx.ellipse(cx, cy, 9 * scale, 5 * scale, 0, 0, Math.PI * 2);
    ctx.fill();
    return;
  }
  const flicker = Math.sin(time * 9) * 2;
  ctx.fillStyle = 'rgba(255, 150, 50, 0.28)';
  ctx.beginPath();
  ctx.arc(cx, cy - 4, 26 * scale + flicker, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ff8a3d';
  ctx.beginPath();
  ctx.moveTo(cx - 10 * scale, cy);
  ctx.quadraticCurveTo(cx - 6 * scale, cy - 18 * scale - flicker, cx, cy - 26 * scale - flicker);
  ctx.quadraticCurveTo(cx + 8 * scale, cy - 14 * scale, cx + 10 * scale, cy);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#ffd166';
  ctx.beginPath();
  ctx.moveTo(cx - 5 * scale, cy);
  ctx.quadraticCurveTo(cx - 2 * scale, cy - 12 * scale, cx + 1 * scale, cy - 16 * scale - flicker);
  ctx.quadraticCurveTo(cx + 4 * scale, cy - 8 * scale, cx + 5 * scale, cy);
  ctx.closePath();
  ctx.fill();
  // sparks
  for (let i = 0; i < 4; i += 1) {
    const t = (time * 1.3 + i * 0.25) % 1;
    ctx.fillStyle = `rgba(255, 210, 110, ${0.8 * (1 - t)})`;
    ctx.beginPath();
    ctx.arc(cx + Math.sin(t * 8 + i * 2) * 8, cy - 10 - t * 36, 2 * (1 - t * 0.5), 0, Math.PI * 2);
    ctx.fill();
  }
}

/** Draw one building from BUILDINGS. */
export function drawBuilding(ctx, b, time, litMap) {
  switch (b.kind) {
    case 'house': house(ctx, b, time); break;
    case 'townhall': townHall(ctx, b, time); break;
    case 'stall': stall(ctx, b, time); break;
    case 'well': well(ctx, b); break;
    case 'barn': barn(ctx, b, time); break;
    case 'shrinebase': shrine(ctx, b, litMap?.shrine ?? false, time); break;
    case 'windmillbase': windmill(ctx, b, litMap?.windmill ?? false, time); break;
    case 'lighthousebase': lighthouse(ctx, b, litMap?.lighthouse ?? false, time); break;
    case 'towerbase': tower(ctx, b, litMap?.tower ?? false, time); break;
    default: house(ctx, b, time);
  }
}

/** The glowing beacon pillar at each lit landmark, visible from far away; brighter on the target.
 *  The active objective also gets a pale gold "calling" pillar and rising motes while unlit. */
export function drawBeaconBeam(ctx, landmark, time, isTarget = false) {
  const x = landmark.x;
  const y = landmark.y;
  if (!landmark.lit) {
    if (!isTarget) return;
    // unlit but calling: a thin rising gold beam with a slow pulse, so the goal is obvious in-world
    const pulse = 0.55 + Math.sin(time * 2.4) * 0.45;
    ctx.save();
    const grad = ctx.createLinearGradient(0, y - 300, 0, y);
    grad.addColorStop(0, 'rgba(255, 230, 150, 0)');
    grad.addColorStop(0.7, `rgba(255, 220, 130, ${0.10 + pulse * 0.08})`);
    grad.addColorStop(1, `rgba(255, 210, 110, ${0.22 + pulse * 0.12})`);
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(x - 18, y);
    ctx.lineTo(x - 5, y - 300);
    ctx.lineTo(x + 5, y - 300);
    ctx.lineTo(x + 18, y);
    ctx.closePath();
    ctx.fill();
    for (let i = 0; i < 6; i += 1) {
      const t = (time * 0.22 + i / 6) % 1;
      ctx.fillStyle = `rgba(255, 240, 180, ${0.7 * (1 - t) * pulse})`;
      ctx.beginPath();
      ctx.arc(x + Math.sin(t * 7 + i * 2.1) * (10 + t * 10), y - t * 180, 2 * (1 - t * 0.5), 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
    return;
  }
  const boost = isTarget ? 1.5 : 1;
  ctx.save();
  const grad = ctx.createLinearGradient(0, y - 360, 0, y);
  grad.addColorStop(0, 'rgba(255, 220, 120, 0)');
  grad.addColorStop(0.5, `rgba(255, 210, 110, ${0.16 * boost})`);
  grad.addColorStop(1, `rgba(255, 190, 80, ${Math.min(0.6, 0.42 * boost)})`);
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.moveTo(x - 26 - Math.sin(time * 2) * 6, y);
  ctx.lineTo(x - 8, y - 360);
  ctx.lineTo(x + 8, y - 360);
  ctx.lineTo(x + 26 + Math.sin(time * 2) * 6, y);
  ctx.closePath();
  ctx.fill();
  // sparkles rising
  for (let i = 0; i < 8; i += 1) {
    const t = (time * 0.35 + i / 8) % 1;
    ctx.fillStyle = `rgba(255, 230, 150, ${0.85 * (1 - t)})`;
    ctx.beginPath();
    ctx.arc(x + Math.sin(t * 9 + i * 3) * (14 + t * 12), y - 30 - t * 220, 2.5 * (1 - t * 0.5), 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

/** A floating name plate above a landmark, clamped into the viewport so it never clips. */
export function drawLandmarkLabel(ctx, landmark, isTarget, time, view) {
  ctx.save();
  ctx.font = `600 13px ${PALETTE ? 'system-ui, sans-serif' : 'sans-serif'}`;
  ctx.textAlign = 'center';
  const text = landmark.name;
  const w = ctx.measureText(text).width + 18;
  const y = landmark.y - 96 - (isTarget ? Math.sin(time * 3) * 3 : 0);
  let x = landmark.x;
  let alpha = 1;
  if (view) {
    // fade when far off-centre, clamp when near the edge of the screen
    const margin = w / 2 + 12;
    const x0 = view.camX + margin;
    const x1 = view.camX + view.cw - margin;
    x = Math.max(x0, Math.min(x1, x));
    const off = Math.abs(landmark.x - (view.camX + view.cw / 2)) / (view.cw / 2);
    alpha = off > 0.92 ? Math.max(0, (1 - off) / 0.08) : 1;
    if (alpha <= 0.02) { ctx.restore(); return; }
  }
  ctx.globalAlpha = alpha;
  ctx.fillStyle = isTarget ? 'rgba(255, 180, 60, 0.94)' : 'rgba(18, 22, 34, 0.78)';
  ctx.beginPath();
  ctx.roundRect(x - w / 2, y - 16, w, 22, 8);
  ctx.fill();
  ctx.fillStyle = isTarget ? '#1a1208' : '#f7f3e8';
  ctx.fillText(text, x, y);
  ctx.restore();
}
