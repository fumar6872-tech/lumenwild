// Drawing of everything that moves: the player (with directional walk animation and a cloak),
// the villagers, the wandering animals, and the boat and cart. All art is procedural canvas
// shapes; directions are 'down', 'up', 'left', 'right'.
import { PALETTE } from './config.js';

const SKIN = '#f0c9a0';
const SKIN_DARK = '#d9a878';

/** Soft elliptical shadow under a character. */
export function drawShadow(ctx, x, y, rx, ry, alpha = 0.28) {
  ctx.save();
  ctx.fillStyle = `rgba(10, 20, 20, ${alpha})`;
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

/** The player: a ranger in a teal cloak and wide hat, walk cycle from animTime. */
export function drawPlayer(ctx, p, time) {
  const x = p.x;
  const y = p.y;
  const bob = p.moving ? Math.abs(Math.sin(p.animTime * 10)) * 3 : Math.sin(time * 2 + p.x) * 0.6;
  const stride = p.moving ? Math.sin(p.animTime * 10) : 0;
  const facing = p.facing;
  const cloak = '#2b8a7e';
  const cloakDark = '#1e6a61';
  const trim = '#ffd166';

  drawShadow(ctx, x, y + 9, p.vehicle ? 22 : 16, p.vehicle ? 9 : 7, p.vehicle ? 0.22 : 0.34);

  // warm lantern halo behind the figure so the keeper reads from a distance
  const halo = 0.16 + Math.sin(time * 3.2) * 0.04;
  const hg = ctx.createRadialGradient(x, y - 4, 2, x, y - 4, 46);
  hg.addColorStop(0, `rgba(255, 206, 110, ${halo})`);
  hg.addColorStop(1, 'rgba(255, 206, 110, 0)');
  ctx.fillStyle = hg;
  ctx.beginPath();
  ctx.arc(x, y - 4, 46, 0, Math.PI * 2);
  ctx.fill();

  ctx.save();
  ctx.translate(x, y - bob);
  // slightly larger figure with a soft dark outline for readability
  ctx.scale(1.25, 1.25);
  ctx.shadowColor = 'rgba(10, 16, 24, 0.75)';
  ctx.shadowBlur = 5;

  // legs
  const legSpread = 4;
  const legOffset = stride * 4;
  ctx.fillStyle = '#3b2f2a';
  if (facing === 'left' || facing === 'right') {
    ctx.fillRect(-4 + legOffset, 2, 4, 8);
    ctx.fillRect(-4 - legOffset, 2, 4, 8);
  } else {
    ctx.fillRect(-legSpread + legOffset, 2, 4, 8);
    ctx.fillRect(legSpread - 4 - legOffset, 2, 4, 8);
  }
  // boots
  ctx.fillStyle = '#2a1f1b';
  if (facing === 'left' || facing === 'right') {
    ctx.fillRect(-5 + legOffset, 9, 5, 3);
    ctx.fillRect(-5 - legOffset, 9, 5, 3);
  } else {
    ctx.fillRect(-legSpread - 1 + legOffset, 9, 5, 3);
    ctx.fillRect(legSpread - 5 - legOffset, 9, 5, 3);
  }

  // cloak / body
  ctx.fillStyle = cloak;
  ctx.beginPath();
  if (facing === 'left' || facing === 'right') {
    ctx.moveTo(-7, -6);
    ctx.quadraticCurveTo(-11, 4, -5, 6);
    ctx.lineTo(6, 6);
    ctx.quadraticCurveTo(9, -2, 6, -7);
    ctx.closePath();
  } else {
    ctx.moveTo(-9, -6);
    ctx.quadraticCurveTo(-12, 4, -7, 7);
    ctx.lineTo(7, 7);
    ctx.quadraticCurveTo(12, 4, 9, -6);
    ctx.closePath();
  }
  ctx.fill();
  // cloak fold
  ctx.fillStyle = cloakDark;
  ctx.beginPath();
  ctx.ellipse(facing === 'left' ? -3 : facing === 'right' ? 3 : 0, 1, 4, 5, 0, 0, Math.PI * 2);
  ctx.fill();
  // belt
  ctx.fillStyle = '#7a5a34';
  ctx.fillRect(-8, 2, 16, 2.5);
  ctx.fillStyle = trim;
  ctx.fillRect(-1.5, 1.5, 3, 3.5);

  // arms
  ctx.fillStyle = cloakDark;
  const armSwing = stride * 3;
  if (facing === 'left' || facing === 'right') {
    ctx.beginPath();
    ctx.arc(facing === 'left' ? -2 : 2, 0 + armSwing, 3, 0, Math.PI * 2);
    ctx.fill();
  } else {
    ctx.beginPath();
    ctx.arc(-10, 0 + armSwing, 3, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(10, 0 - armSwing, 3, 0, Math.PI * 2);
    ctx.fill();
  }

  // head
  ctx.fillStyle = SKIN;
  ctx.beginPath();
  ctx.arc(0, -11, 6, 0, Math.PI * 2);
  ctx.fill();
  if (facing === 'down') {
    ctx.fillStyle = '#2b211c';
    ctx.beginPath();
    ctx.arc(-2.2, -11, 1, 0, Math.PI * 2);
    ctx.arc(2.2, -11, 1, 0, Math.PI * 2);
    ctx.fill();
  } else if (facing === 'left') {
    ctx.fillStyle = '#2b211c';
    ctx.beginPath();
    ctx.arc(-3.5, -11, 1, 0, Math.PI * 2);
    ctx.fill();
  } else if (facing === 'right') {
    ctx.fillStyle = '#2b211c';
    ctx.beginPath();
    ctx.arc(3.5, -11, 1, 0, Math.PI * 2);
    ctx.fill();
  }

  // wide hat
  ctx.fillStyle = '#1f6e66';
  ctx.beginPath();
  ctx.ellipse(0, -15, 12, 4, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#2b8a7e';
  ctx.beginPath();
  ctx.ellipse(0, -17, 7, 4.5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = trim;
  ctx.fillRect(-7, -15, 14, 1.8);
  // feather
  ctx.strokeStyle = '#ffd166';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(4, -18);
  ctx.quadraticCurveTo(10, -24, 8, -28);
  ctx.stroke();

  // lantern held in front when not in a vehicle
  if (!p.vehicle) {
    const lx = facing === 'left' ? -12 : facing === 'right' ? 12 : 11;
    const ly = facing === 'up' ? -2 : 4;
    ctx.fillStyle = '#3a2a1c';
    ctx.fillRect(lx - 2, ly - 3, 4, 5);
    ctx.fillStyle = p.lanternOn === false ? '#777' : `rgba(255, 200, 90, ${0.85 + Math.sin(time * 6) * 0.1})`;
    ctx.beginPath();
    ctx.arc(lx, ly, 3.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255, 210, 120, 0.25)';
    ctx.beginPath();
    ctx.arc(lx, ly, 9 + Math.sin(time * 5) * 1.5, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
}

/** A villager NPC with their own colours and a name-tag bubble when near. */
export function drawNpc(ctx, n, time) {
  const x = n.x;
  const y = n.y;
  const bob = n.walking ? Math.abs(Math.sin(n.walkPhase)) * 2.2 : Math.sin(time * 1.7 + n.phase) * 1.2;
  const swing = n.walking ? Math.sin(n.walkPhase) * 3 : 0;
  drawShadow(ctx, x, y + 8, 11, 5, 0.28);
  ctx.save();
  ctx.translate(x, y - bob);
  // legs
  ctx.fillStyle = '#3b2f2a';
  ctx.fillRect(-5 + swing, 2, 4, 8);
  ctx.fillRect(1 - swing, 2, 4, 8);
  // robe
  ctx.fillStyle = n.color;
  ctx.beginPath();
  ctx.moveTo(-9, -8);
  ctx.quadraticCurveTo(-11, 4, -7, 7);
  ctx.lineTo(7, 7);
  ctx.quadraticCurveTo(11, 4, 9, -8);
  ctx.closePath();
  ctx.fill();
  // robe shading
  ctx.fillStyle = 'rgba(0,0,0,0.18)';
  ctx.beginPath();
  ctx.ellipse(0, 3, 6, 4, 0, 0, Math.PI * 2);
  ctx.fill();
  // belt / apron
  ctx.fillStyle = '#f4e7c5';
  ctx.fillRect(-8, 1, 16, 3);
  // arms
  ctx.fillStyle = n.color;
  ctx.beginPath();
  ctx.arc(-10, 0, 3, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(10, 0, 3, 0, Math.PI * 2);
  ctx.fill();
  // head
  ctx.fillStyle = SKIN_DARK;
  ctx.beginPath();
  ctx.arc(0, -12, 6, 0, Math.PI * 2);
  ctx.fill();
  // hair / hat depending on id
  ctx.fillStyle = n.id === 'elder' ? '#e8e2d6' : n.id === 'keeper' ? '#7a4a2b' : '#3b2a20';
  ctx.beginPath();
  ctx.arc(0, -15, 6.2, Math.PI, Math.PI * 2);
  ctx.fill();
  if (n.id === 'elder') {
    ctx.fillStyle = '#e8e2d6';
    ctx.beginPath();
    ctx.moveTo(-4, -8);
    ctx.lineTo(4, -8);
    ctx.lineTo(0, 2);
    ctx.closePath();
    ctx.fill();
  } else if (n.id === 'keeper') {
    ctx.fillStyle = '#f2d16b';
    ctx.beginPath();
    ctx.ellipse(0, -17, 10, 3, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  // eyes
  ctx.fillStyle = '#2b211c';
  ctx.beginPath();
  ctx.arc(-2.2, -12, 1, 0, Math.PI * 2);
  ctx.arc(2.2, -12, 1, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

/** Wandering animals: deer, fox, gull, sheep. */
export function drawAnimal(ctx, a, time) {
  const x = a.x;
  const y = a.y;
  const bob = Math.sin(a.phase * 3) * 1.5;
  const dir = a.facing >= 0 ? 1 : -1;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(dir, 1);
  ctx.translate(0, -bob);
  if (a.kind === 'deer') {
    drawShadow(ctx, 0, 6, 14, 5, 0.22);
    ctx.fillStyle = '#a9774a';
    ctx.beginPath();
    ctx.ellipse(0, 0, 13, 7, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#c99a63';
    ctx.beginPath();
    ctx.ellipse(-3, -2, 8, 4, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#a9774a';
    ctx.fillRect(-9, 4, 3, 7);
    ctx.fillRect(6, 4, 3, 7);
    ctx.beginPath();
    ctx.ellipse(12, -6, 4.5, 5, 0.3, 0, Math.PI * 2);
    ctx.fill();
    // antlers
    ctx.strokeStyle = '#e6d3a3';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(12, -10);
    ctx.lineTo(13, -17);
    ctx.moveTo(13, -14);
    ctx.lineTo(17, -16);
    ctx.moveTo(12, -10);
    ctx.lineTo(9, -16);
    ctx.stroke();
    // spots
    ctx.fillStyle = 'rgba(255,240,210,0.7)';
    for (const [sx, sy] of [[-4, 0], [1, -1], [4, 2]]) { ctx.beginPath(); ctx.arc(sx, sy, 1.3, 0, Math.PI * 2); ctx.fill(); }
  } else if (a.kind === 'fox') {
    drawShadow(ctx, 0, 5, 10, 4, 0.22);
    ctx.fillStyle = '#d1682f';
    ctx.beginPath();
    ctx.ellipse(0, 0, 10, 5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(8, -4, 4.2, 4, 0.2, 0, Math.PI * 2);
    ctx.fill();
    // ears
    ctx.beginPath();
    ctx.moveTo(7, -8); ctx.lineTo(8, -13); ctx.lineTo(10, -8);
    ctx.closePath();
    ctx.fill();
    // tail
    ctx.fillStyle = '#e8874a';
    ctx.beginPath();
    ctx.ellipse(-12, -2 + Math.sin(time * 4 + a.phase) * 2, 6, 3, 0.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fff3e0';
    ctx.beginPath();
    ctx.ellipse(-16, -3 + Math.sin(time * 4 + a.phase) * 2, 2.4, 2, 0.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#2b211c';
    ctx.beginPath();
    ctx.arc(9, -5, 1, 0, Math.PI * 2);
    ctx.fill();
  } else if (a.kind === 'gull') {
    drawShadow(ctx, 0, 10, 8, 3, 0.16);
    ctx.translate(0, -6 + Math.sin(time * 3 + a.phase) * 3);
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.ellipse(0, 0, 7, 4, 0, 0, Math.PI * 2);
    ctx.fill();
    const flap = Math.sin(time * 12 + a.phase) * 3;
    ctx.beginPath();
    ctx.moveTo(-2, -1); ctx.lineTo(-10, -5 - flap); ctx.lineTo(0, 1);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(2, -1); ctx.lineTo(10, -5 - flap); ctx.lineTo(0, 1);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#c8ccd2';
    ctx.beginPath();
    ctx.ellipse(4, 0, 2.5, 2, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#f2a93b';
    ctx.beginPath();
    ctx.moveTo(7, 0); ctx.lineTo(11, 1); ctx.lineTo(7, 2);
    ctx.closePath();
    ctx.fill();
  } else if (a.kind === 'sheep') {
    drawShadow(ctx, 0, 6, 11, 4, 0.22);
    ctx.fillStyle = '#f4f0e4';
    ctx.beginPath();
    ctx.ellipse(0, 0, 11, 7, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#e2dccb';
    for (const [sx, sy] of [[-5, -2], [0, 3], [5, -2], [-2, -5]]) { ctx.beginPath(); ctx.arc(sx, sy, 4, 0, Math.PI * 2); ctx.fill(); }
    ctx.fillStyle = '#3a302a';
    ctx.beginPath();
    ctx.ellipse(10, -3, 4, 4, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#3a302a';
    ctx.fillRect(-7, 4, 2.5, 5);
    ctx.fillRect(4, 4, 2.5, 5);
  }
  ctx.restore();
}

/** The boat: a wooden skiff with a striped sail, bobbing on the water. */
export function drawBoat(ctx, v, time) {
  const bob = Math.sin(time * 2.6 + v.bob) * 1.6;
  const tilt = Math.sin(time * 2.1 + v.bob) * 0.04;
  drawShadow(ctx, v.x, v.y + 12, 30, 9, 0.25);
  ctx.save();
  ctx.translate(v.x, v.y + bob);
  ctx.rotate(v.angle * 0.25 + tilt);
  // hull
  ctx.fillStyle = '#7a4a26';
  ctx.beginPath();
  ctx.moveTo(-34, 0);
  ctx.quadraticCurveTo(-20, -14, 22, -10);
  ctx.quadraticCurveTo(38, -6, 36, 0);
  ctx.quadraticCurveTo(38, 8, 24, 10);
  ctx.quadraticCurveTo(-20, 14, -34, 0);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#9a6236';
  ctx.beginPath();
  ctx.moveTo(-28, -2);
  ctx.quadraticCurveTo(-16, -10, 18, -7);
  ctx.quadraticCurveTo(30, -4, 30, 0);
  ctx.quadraticCurveTo(12, 3, -28, 0);
  ctx.closePath();
  ctx.fill();
  // rim
  ctx.strokeStyle = '#5a3418';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(-32, 0);
  ctx.quadraticCurveTo(-18, -13, 22, -9);
  ctx.quadraticCurveTo(36, -5, 35, 0);
  ctx.stroke();
  // mast
  ctx.fillStyle = '#4a2e18';
  ctx.fillRect(-2, -52, 4, 52);
  // sail
  ctx.fillStyle = '#fff1d6';
  ctx.beginPath();
  ctx.moveTo(2, -50);
  ctx.quadraticCurveTo(26, -32, 14, -8);
  ctx.lineTo(2, -8);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#e8553d';
  ctx.beginPath();
  ctx.moveTo(2, -38);
  ctx.quadraticCurveTo(16, -30, 18, -22);
  ctx.lineTo(2, -22);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#2b8a7e';
  ctx.beginPath();
  ctx.moveTo(2, -22);
  ctx.lineTo(18, -22);
  ctx.quadraticCurveTo(12, -14, 2, -14);
  ctx.closePath();
  ctx.fill();
  // mast top pennant
  ctx.fillStyle = '#ffd166';
  ctx.beginPath();
  ctx.moveTo(0, -54);
  ctx.lineTo(-12, -50 - Math.sin(time * 6) * 2);
  ctx.lineTo(0, -47);
  ctx.closePath();
  ctx.fill();
  // wake
  ctx.strokeStyle = 'rgba(255,255,255,0.5)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.ellipse(-30, 2, 12 + Math.sin(time * 3) * 2, 5, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();
}

/** The cart: a four-wheeled wooden wagon with a striped canvas cover and a lantern. */
export function drawCart(ctx, v, time) {
  drawShadow(ctx, v.x, v.y + 12, 30, 9, 0.28);
  ctx.save();
  ctx.translate(v.x, v.y);
  // wheels (top-down shown as two side wheels each)
  ctx.fillStyle = '#3a2a1c';
  for (const [wx, wy] of [[-20, -10], [20, -10], [-20, 10], [20, 10]]) {
    ctx.beginPath();
    ctx.ellipse(wx, wy, 5, 8, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  // wagon bed
  ctx.fillStyle = '#8a5a30';
  ctx.fillRect(-24, -13, 48, 26);
  ctx.fillStyle = '#a06c3a';
  ctx.fillRect(-21, -10, 42, 20);
  // canvas cover
  ctx.fillStyle = '#efe3c8';
  ctx.beginPath();
  ctx.roundRect(-18, -8, 36, 16, 6);
  ctx.fill();
  ctx.fillStyle = '#c0392b';
  ctx.beginPath();
  ctx.roundRect(-18, -8, 9, 16, [6, 0, 0, 6]);
  ctx.fill();
  ctx.fillStyle = '#2b8a7e';
  ctx.beginPath();
  ctx.roundRect(-4.5, -8, 9, 16, 0);
  ctx.fill();
  // shafts + lantern at the front (east)
  ctx.strokeStyle = '#5a3a1c';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(24, -6);
  ctx.lineTo(36, -4);
  ctx.moveTo(24, 6);
  ctx.lineTo(36, 4);
  ctx.stroke();
  ctx.fillStyle = '#ffcf6b';
  ctx.beginPath();
  ctx.arc(36, 0, 3.5 + Math.sin(time * 6) * 0.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,210,120,0.28)';
  ctx.beginPath();
  ctx.arc(36, 0, 11 + Math.sin(time * 4) * 2, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

/** A bird seen from above: flapping wings, and its shadow on the ground below. */
export function drawBird(ctx, b) {
  const flap = Math.sin(b.phase) * 0.7;
  // shadow on the ground
  ctx.fillStyle = 'rgba(10, 20, 24, 0.16)';
  ctx.beginPath();
  ctx.ellipse(b.x + 10, b.y + b.alt, 7, 2.6, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.save();
  ctx.translate(b.x, b.y);
  ctx.fillStyle = b.kind === 'crow' ? '#2a2a30' : '#f2f2f0';
  ctx.beginPath();
  ctx.ellipse(0, 0, 5, 2.4, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(-1, 0);
  ctx.lineTo(-10, -6 * flap - 1);
  ctx.lineTo(-3, 1);
  ctx.closePath();
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(1, 0);
  ctx.lineTo(10, -6 * flap - 1);
  ctx.lineTo(3, 1);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

/** A butterfly: two fluttering wings around a moving body. */
export function drawButterfly(ctx, f, time) {
  const open = Math.abs(Math.sin(f.phase)) * 0.8 + 0.2;
  ctx.save();
  ctx.translate(f.x, f.y - 6 - Math.sin(time * 2 + f.phase) * 3);
  ctx.fillStyle = f.color;
  ctx.globalAlpha = 0.9;
  ctx.beginPath();
  ctx.ellipse(-3 * open, 0, 3.4 * open + 0.6, 2.4, -0.4, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(3 * open, 0, 3.4 * open + 0.6, 2.4, 0.4, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#3a2a1c';
  ctx.fillRect(-0.7, -2.4, 1.4, 5);
  ctx.restore();
}

/** A duck paddling, with a V of ripples behind it. */
export function drawDuck(ctx, d, time) {
  const bob = Math.sin(time * 2.2 + d.phase) * 1.2;
  ctx.save();
  ctx.translate(d.x, d.y + bob);
  ctx.strokeStyle = 'rgba(255,255,255,0.28)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(-8, 4);
  ctx.quadraticCurveTo(-18, 10, -24, 12);
  ctx.moveTo(-8, -4);
  ctx.quadraticCurveTo(-18, -10, -24, -12);
  ctx.stroke();
  ctx.rotate(d.angle * 0.15);
  ctx.fillStyle = '#efe8d6';
  ctx.beginPath();
  ctx.ellipse(0, 0, 8, 5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#3a302a';
  ctx.beginPath();
  ctx.arc(6, -2, 3, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#e8a33a';
  ctx.beginPath();
  ctx.moveTo(8, -2);
  ctx.lineTo(12, -1);
  ctx.lineTo(8, 0);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

/** A fish breaking the surface: a small arc of body and a splash ring. */
export function drawFish(ctx, f, time) {
  if (f.splash <= 0) return;
  const t = 1 - f.splash;
  const h = Math.sin(t * Math.PI) * 10;
  ctx.save();
  ctx.strokeStyle = `rgba(255,255,255,${0.5 * f.splash})`;
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.ellipse(f.x, f.y, 6 + (1 - f.splash) * 14, 2.6 + (1 - f.splash) * 6, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = '#c9d6dd';
  ctx.beginPath();
  ctx.ellipse(f.x, f.y - h, 5, 2.2, -0.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

/** A lit path lantern: a small warm pool of light with a flicker. */
export function drawLantern(ctx, l, time) {
  const flick = 0.8 + Math.sin(time * 5 + l.x) * 0.15;
  ctx.save();
  ctx.fillStyle = 'rgba(60, 40, 24, 0.85)';
  ctx.fillRect(l.x - 1.5, l.y - 14, 3, 14);
  const g = ctx.createRadialGradient(l.x, l.y - 16, 1, l.x, l.y - 16, 34);
  g.addColorStop(0, `rgba(255, 214, 120, ${0.42 * flick})`);
  g.addColorStop(1, 'rgba(255, 214, 120, 0)');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(l.x, l.y - 16, 34, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = `rgba(255, 230, 150, ${flick})`;
  ctx.beginPath();
  ctx.arc(l.x, l.y - 16, 2.6, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}
