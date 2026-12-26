// Drawing of the scattered props: pine and broadleaf trees, rocks, boulders, stumps, bushes,
// flowers, reeds and logs. Each tree sways gently; drawn in sorted order for depth.
export function drawProp(ctx, p, time) {
  const s = p.scale;
  switch (p.kind) {
    case 'pine': drawPine(ctx, p.x, p.y, s, time, p.phase); break;
    case 'tree': drawTree(ctx, p.x, p.y, s, time, p.phase); break;
    case 'rock': drawRock(ctx, p.x, p.y, p.r * 0.85, '#8a8276'); break;
    case 'boulder': drawRock(ctx, p.x, p.y, p.r * 0.9, '#7a7266'); break;
    case 'stump': drawStump(ctx, p.x, p.y, s); break;
    case 'bush': drawBush(ctx, p.x, p.y, s); break;
    case 'flower': drawFlower(ctx, p.x, p.y, p.color, time, p.phase); break;
    case 'reed': drawReed(ctx, p.x, p.y, s, time, p.phase); break;
    case 'log': drawLog(ctx, p.x, p.y, s, p.angle); break;
    default: break;
  }
}

function drawPine(ctx, x, y, s, time, phase) {
  const sway = Math.sin(time * 1.4 + phase) * 1.6;
  // shadow
  ctx.fillStyle = 'rgba(10, 25, 15, 0.28)';
  ctx.beginPath();
  ctx.ellipse(x, y + 3, 14 * s, 6 * s, 0, 0, Math.PI * 2);
  ctx.fill();
  // trunk
  ctx.fillStyle = '#5a3a22';
  ctx.fillRect(x - 3 * s, y - 8 * s, 6 * s, 12 * s);
  // layered boughs
  const layers = [[0, 0, 17, 15, '#2f6b3a'], [-2, -13, 14, 14, '#357a42'], [-4, -25, 11, 13, '#3d8a4a'], [-5, -36, 8, 11, '#46994f']];
  for (const [dx, dy, w, h, color] of layers) {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(x + dx * s + sway * (1 - dy / -40 || 0), y + (dy - h) * s);
    ctx.lineTo(x + (dx - w) * s + sway * 0.5, y + dy * s);
    ctx.lineTo(x + (dx + w) * s + sway * 0.5, y + dy * s);
    ctx.closePath();
    ctx.fill();
  }
  // highlight
  ctx.fillStyle = 'rgba(160, 220, 150, 0.25)';
  ctx.beginPath();
  ctx.ellipse(x - 3 * s, y - 28 * s, 4 * s, 7 * s, 0.3, 0, Math.PI * 2);
  ctx.fill();
}

function drawTree(ctx, x, y, s, time, phase) {
  const sway = Math.sin(time * 1.2 + phase) * 2;
  ctx.fillStyle = 'rgba(10, 25, 15, 0.30)';
  ctx.beginPath();
  ctx.ellipse(x, y + 3, 16 * s, 7 * s, 0, 0, Math.PI * 2);
  ctx.fill();
  // trunk
  ctx.fillStyle = '#6b4526';
  ctx.beginPath();
  ctx.moveTo(x - 4 * s, y + 2);
  ctx.lineTo(x - 3 * s, y - 16 * s);
  ctx.lineTo(x + 3 * s, y - 16 * s);
  ctx.lineTo(x + 4 * s, y + 2);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = 'rgba(40, 25, 10, 0.25)';
  ctx.fillRect(x + 1 * s, y - 14 * s, 2 * s, 15 * s);
  // canopy: three overlapping blobs
  const blobs = [[-9, -24, 12, '#3b7d3c'], [9, -26, 13, '#448a44'], [0, -34, 14, '#4f9a4e'], [-3, -20, 11, '#3f8440']];
  for (const [dx, dy, r, color] of blobs) {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(x + dx * s + sway * (Math.abs(dy) / 34), y + dy * s, r * s, 0, Math.PI * 2);
    ctx.fill();
  }
  // leaf highlights
  ctx.fillStyle = 'rgba(190, 235, 150, 0.30)';
  ctx.beginPath();
  ctx.ellipse(x - 5 * s + sway, y - 38 * s, 6 * s, 4 * s, -0.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(x + 7 * s + sway, y - 30 * s, 4 * s, 3 * s, 0.4, 0, Math.PI * 2);
  ctx.fill();
}

function drawRock(ctx, x, y, r, color) {
  ctx.fillStyle = 'rgba(10, 20, 20, 0.25)';
  ctx.beginPath();
  ctx.ellipse(x, y + r * 0.4, r * 1.05, r * 0.55, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(x - r, y + r * 0.35);
  ctx.lineTo(x - r * 0.6, y - r * 0.5);
  ctx.lineTo(x + r * 0.1, y - r * 0.85);
  ctx.lineTo(x + r * 0.8, y - r * 0.3);
  ctx.lineTo(x + r, y + r * 0.35);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.18)';
  ctx.beginPath();
  ctx.moveTo(x - r * 0.55, y - r * 0.45);
  ctx.lineTo(x + r * 0.1, y - r * 0.8);
  ctx.lineTo(x + r * 0.3, y - r * 0.35);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = 'rgba(40,36,32,0.30)';
  ctx.beginPath();
  ctx.moveTo(x + r * 0.3, y - r * 0.35);
  ctx.lineTo(x + r * 0.8, y - r * 0.3);
  ctx.lineTo(x + r, y + r * 0.35);
  ctx.lineTo(x + r * 0.2, y + r * 0.35);
  ctx.closePath();
  ctx.fill();
}

function drawStump(ctx, x, y, s) {
  ctx.fillStyle = 'rgba(10, 20, 20, 0.25)';
  ctx.beginPath();
  ctx.ellipse(x, y + 2, 11 * s, 5 * s, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#6b4526';
  ctx.beginPath();
  ctx.ellipse(x, y - 2, 10 * s, 6 * s, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#c99a63';
  ctx.beginPath();
  ctx.ellipse(x, y - 5, 9 * s, 5 * s, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#a97a4a';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.ellipse(x, y - 5, 5 * s, 2.8 * s, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.ellipse(x, y - 5, 2 * s, 1.2 * s, 0, 0, Math.PI * 2);
  ctx.stroke();
}

function drawBush(ctx, x, y, s) {
  ctx.fillStyle = 'rgba(10, 25, 15, 0.22)';
  ctx.beginPath();
  ctx.ellipse(x, y + 3, 11 * s, 5 * s, 0, 0, Math.PI * 2);
  ctx.fill();
  const blobs = [[-6, -3, 7, '#3f8440'], [5, -4, 7, '#4a9448'], [0, -8, 8, '#55a352'], [-1, 0, 7, '#3a7a3c']];
  for (const [dx, dy, r, color] of blobs) {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(x + dx * s, y + dy * s, r * s, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = 'rgba(200, 240, 160, 0.28)';
  ctx.beginPath();
  ctx.ellipse(x - 2 * s, y - 10 * s, 4 * s, 2.5 * s, -0.3, 0, Math.PI * 2);
  ctx.fill();
}

function drawFlower(ctx, x, y, color, time, phase) {
  const sway = Math.sin(time * 2 + phase) * 1.2;
  ctx.strokeStyle = '#4a8a3c';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(x, y + 2);
  ctx.quadraticCurveTo(x + sway * 0.5, y - 3, x + sway, y - 7);
  ctx.stroke();
  ctx.fillStyle = color;
  for (let i = 0; i < 5; i += 1) {
    const a = (i / 5) * Math.PI * 2 + phase;
    ctx.beginPath();
    ctx.arc(x + sway + Math.cos(a) * 2.6, y - 8 + Math.sin(a) * 2.6, 1.8, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = '#ffe066';
  ctx.beginPath();
  ctx.arc(x + sway, y - 8, 1.5, 0, Math.PI * 2);
  ctx.fill();
}

function drawReed(ctx, x, y, s, time, phase) {
  const sway = Math.sin(time * 2.2 + phase) * 2.5;
  ctx.strokeStyle = '#6a8a3a';
  ctx.lineWidth = 1.8;
  for (let i = -1; i <= 1; i += 1) {
    ctx.beginPath();
    ctx.moveTo(x + i * 4, y + 2);
    ctx.quadraticCurveTo(x + i * 4 + sway * 0.4, y - 9, x + i * 4 + sway, y - 18 - Math.abs(i) * 3);
    ctx.stroke();
  }
  ctx.fillStyle = '#8a5a2a';
  ctx.beginPath();
  ctx.ellipse(x + sway, y - 18, 2.2, 5, 0, 0, Math.PI * 2);
  ctx.fill();
}

function drawLog(ctx, x, y, s, angle) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.fillStyle = 'rgba(10, 20, 20, 0.25)';
  ctx.beginPath();
  ctx.ellipse(0, 3, 20 * s, 6 * s, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#6b4526';
  ctx.beginPath();
  ctx.roundRect(-20 * s, -6 * s, 40 * s, 11 * s, 5);
  ctx.fill();
  ctx.fillStyle = '#c99a63';
  ctx.beginPath();
  ctx.ellipse(20 * s, -0.5 * s, 4 * s, 5.5 * s, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#a97a4a';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.ellipse(20 * s, -0.5 * s, 2 * s, 2.8 * s, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = 'rgba(90, 140, 70, 0.55)';
  ctx.beginPath();
  ctx.ellipse(-6 * s, -5 * s, 6 * s, 2 * s, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}
