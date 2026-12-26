// All screen-space interface drawn over the world in CSS pixels: the title screen, the in-game
// HUD (quest tracker, terrain name, beacon pips, minimap, dialogue, toasts, controls), the
// pause and help overlays, and the victory screen. Text is readable, high contrast and warm.
import { BEACON_IDS, FONT, PALETTE, WORLD } from './config.js';

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
}

function panel(ctx, x, y, w, h, alpha = 0.86) {
  roundRect(ctx, x, y, w, h, 12);
  ctx.fillStyle = `rgba(18, 22, 34, ${alpha})`;
  ctx.fill();
  ctx.strokeStyle = 'rgba(255, 236, 190, 0.28)';
  ctx.lineWidth = 1.5;
  ctx.stroke();
}

function wrapText(ctx, text, x, y, maxWidth, lineHeight, maxLines = 4) {
  const words = String(text).split(' ');
  let line = '';
  let lines = 0;
  for (let i = 0; i < words.length; i += 1) {
    const test = line ? `${line} ${words[i]}` : words[i];
    if (ctx.measureText(test).width > maxWidth && line) {
      ctx.fillText(line, x, y);
      y += lineHeight;
      line = words[i];
      lines += 1;
      if (lines >= maxLines) { return y; }
    } else {
      line = test;
    }
  }
  if (line) { ctx.fillText(line, x, y); y += lineHeight; }
  return y;
}

const REGION_NAMES = [
  { name: 'Lumenleaf Village', x: 1870, y: 1395, r: 330 },
  { name: 'Mosswood Shrine', x: 520, y: 430, r: 320 },
  { name: 'Golden Fields', x: 1200, y: 420, r: 380 },
  { name: 'Sunmere Crossing', x: 2520, y: 1240, r: 300 },
  { name: 'Sunmere Lake', x: 2520, y: 920, r: 420 },
  { name: 'Harbor Coast', x: 3060, y: 1780, r: 340 },
  { name: 'Cragfoot Ridge', x: 2860, y: 420, r: 360 },
  { name: 'Whisperwood', x: 300, y: 1100, r: 320 },
];

export function regionNameAt(x, y) {
  for (const r of REGION_NAMES) if (Math.hypot(x - r.x, y - r.y) < r.r) return r.name;
  return null;
}

export function drawHud(ctx, w, h, world, opts) {
  const state = world.state;
  const { time, terrainName, region, showHelp, dialogue, toasts } = opts;
  ctx.save();
  ctx.textBaseline = 'alphabetic';

  // ---- top-left: title + terrain + region ----
  panel(ctx, 16, 16, 300, 92, 0.80);
  ctx.fillStyle = PALETTE.gold;
  ctx.font = `700 17px ${FONT}`;
  ctx.textAlign = 'left';
  ctx.fillText('LUMENWILD', 30, 42);
  ctx.fillStyle = PALETTE.dim;
  ctx.font = `500 11px ${FONT}`;
  ctx.fillText('An open world in the Lumen Wilds', 30, 58);
  ctx.fillStyle = PALETTE.text;
  ctx.font = `600 13px ${FONT}`;
  ctx.fillText(`${region ? region + '  ·  ' : ''}${terrainName}`, 30, 78);
  ctx.fillStyle = PALETTE.dim;
  ctx.font = `500 11px ${FONT}`;
  const pos = `X ${Math.round(state.player.x)}   Y ${Math.round(state.player.y)}   ${state.player.vehicle ? 'Riding ' + state.player.vehicle.name : 'On foot'}`;
  ctx.fillText(pos, 30, 95);

  // ---- top-right: quest tracker ----
  const qw = 292;
  const qx = w - qw - 16;
  panel(ctx, qx, 16, qw, 16 + 44 + BEACON_IDS.length * 24 + 14, 0.82);
  ctx.fillStyle = PALETTE.gold;
  ctx.font = `700 14px ${FONT}`;
  ctx.fillText(state.quest.completed ? 'QUEST COMPLETE' : 'QUEST: The Long Dark', qx + 16, 40);
  ctx.fillStyle = PALETTE.dim;
  ctx.font = `500 11px ${FONT}`;
  const target = world.currentTarget();
  ctx.fillText(
    state.quest.completed ? 'Lumenwild breathes again' :
    !state.quest.started ? 'Talk to Elder Marrow in Lumenleaf' :
    `Light the beacon: ${target ? target.name : '-'}`,
    qx + 16, 58);
  // progress bar
  const barX = qx + 16, barY = 68, barW = qw - 32;
  ctx.fillStyle = 'rgba(255,255,255,0.12)';
  roundRect(ctx, barX, barY, barW, 6, 3);
  ctx.fill();
  ctx.fillStyle = PALETTE.ember;
  roundRect(ctx, barX, barY, barW * (state.quest.litCount / BEACON_IDS.length), 6, 3);
  ctx.fill();
  // beacon list
  let by = 96;
  for (const id of BEACON_IDS) {
    const l = state.landmarks.find((lm) => lm.id === id);
    const isNext = target && target.id === id;
    ctx.fillStyle = l.lit ? PALETTE.good : isNext ? PALETTE.gold : PALETTE.dim;
    ctx.font = `${isNext ? 700 : 500} 12px ${FONT}`;
    const mark = l.lit ? '●' : isNext ? '▶' : '○';
    ctx.fillText(`${mark}  ${l.name}`, qx + 16, by);
    if (l.lit) {
      ctx.fillStyle = 'rgba(126, 224, 129, 0.18)';
      roundRect(ctx, qx + 10, by - 14, qw - 20, 20, 6);
      ctx.fill();
    }
    by += 24;
  }

  // ---- bottom-left: minimap ----
  const mw = 196, mh = 132;
  const mx = 16, my = h - mh - 16;
  panel(ctx, mx, my, mw, mh, 0.84);
  ctx.save();
  roundRect(ctx, mx + 8, my + 8, mw - 16, mh - 16, 8);
  ctx.clip();
  // terrain backdrop
  ctx.fillStyle = '#26301f';
  ctx.fillRect(mx + 8, my + 8, mw - 16, mh - 16);
  const sx = (mw - 16) / WORLD.width;
  const sy = (mh - 16) / WORLD.height;
  const map = world.minimap;
  if (map) {
    ctx.imageSmoothingEnabled = true;
    ctx.drawImage(map, mx + 8, my + 8, mw - 16, mh - 16);
  }
  // landmarks
  for (const l of state.landmarks) {
    const px = mx + 8 + l.x * sx;
    const py = my + 8 + l.y * sy;
    ctx.fillStyle = l.lit ? '#ffd166' : (target && target.id === l.id ? '#ff8a3d' : '#8f97a8');
    ctx.beginPath();
    ctx.arc(px, py, l.lit || (target && target.id === l.id) ? 3.2 : 2.2, 0, Math.PI * 2);
    ctx.fill();
  }
  // player marker
  const ppx = mx + 8 + state.player.x * sx;
  const ppy = my + 8 + state.player.y * sy;
  // route line from the player to the current objective
  if (target) {
    const tx = mx + 8 + target.x * sx;
    const ty = my + 8 + target.y * sy;
    ctx.save();
    ctx.strokeStyle = 'rgba(255, 209, 102, 0.9)';
    ctx.lineWidth = 1.6;
    ctx.setLineDash([4, 3]);
    ctx.beginPath();
    ctx.moveTo(ppx, ppy);
    ctx.lineTo(tx, ty);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = '#ffd166';
    ctx.beginPath();
    ctx.arc(tx, ty, 4.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#2a1a05';
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.restore();
  }
  ctx.fillStyle = '#4fd1c5';
  ctx.beginPath();
  ctx.arc(ppx, ppy, 3.6, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 1.4;
  ctx.stroke();
  // view rectangle
  ctx.strokeStyle = 'rgba(255,255,255,0.35)';
  ctx.lineWidth = 1;
  const vw = 640 * sx, vh = 380 * sy;
  ctx.strokeRect(ppx - vw, ppy - vh, vw * 2, vh * 2);
  ctx.restore();
  ctx.fillStyle = PALETTE.dim;
  ctx.font = `600 10px ${FONT}`;
  ctx.textAlign = 'left';
  ctx.fillText('MAP OF LUMENWILD', mx + 12, my + mh - 8);

  // ---- bottom-centre: controls hint ----
  const hint = 'WASD / Arrows move   ·   Shift sprint   ·   E interact   ·   H help   ·   P pause';
  ctx.font = `500 12px ${FONT}`;
  ctx.textAlign = 'center';
  const hw = ctx.measureText(hint).width + 28;
  panel(ctx, w / 2 - hw / 2, h - 44, hw, 28, 0.72);
  ctx.fillStyle = PALETTE.dim;
  ctx.fillText(hint, w / 2, h - 26);
  ctx.textAlign = 'left';

  // ---- dialogue bubble ----
  if (dialogue && time - dialogue.time < 7) {
    const alpha = Math.min(1, (7 - (time - dialogue.time)) / 0.6);
    ctx.globalAlpha = alpha;
    const dw = Math.min(560, w - 40);
    const dx = w / 2 - dw / 2;
    const dy = my - 104;
    panel(ctx, dx, dy, dw, 90, 0.92);
    ctx.fillStyle = PALETTE.gold;
    ctx.font = `700 14px ${FONT}`;
    ctx.fillText(dialogue.speaker, dx + 18, dy + 26);
    ctx.fillStyle = PALETTE.dim;
    ctx.font = `500 11px ${FONT}`;
    ctx.fillText(dialogue.role, dx + 18 + ctx.measureText(dialogue.speaker).width + 42, dy + 26);
    ctx.fillStyle = PALETTE.text;
    ctx.font = `500 14px ${FONT}`;
    wrapText(ctx, `“${dialogue.text}”`, dx + 18, dy + 50, dw - 36, 18, 2);
    ctx.globalAlpha = 1;
  }

  // ---- toasts (quest messages) ----
  let ty = 16 + 96 + 16;
  for (let i = state.quest.messages.length - 1; i >= 0; i -= 1) {
    const m = state.quest.messages[i];
    const age = time - m.time;
    if (age > 6) continue;
    const alpha = Math.min(1, (6 - age) / 0.8);
    ctx.globalAlpha = alpha;
    ctx.font = `600 13px ${FONT}`;
    const tw = Math.min(w - 360, ctx.measureText(m.text).width + 28);
    panel(ctx, qx + qw - tw, ty - 4, tw, 28, 0.88);
    ctx.fillStyle = m.kind === 'quest' ? PALETTE.gold : PALETTE.text;
    ctx.fillText(m.text, qx + qw - tw + 14, ty + 15);
    ctx.globalAlpha = 1;
    ty += 34;
  }

  // ---- help overlay ----
  if (showHelp) drawHelp(ctx, w, h);

  ctx.restore();
}

function drawHelp(ctx, w, h) {
  const pw = Math.min(560, w - 40);
  const ph = 330;
  const px = w / 2 - pw / 2;
  const py = h / 2 - ph / 2;
  ctx.fillStyle = 'rgba(8, 10, 18, 0.55)';
  ctx.fillRect(0, 0, w, h);
  panel(ctx, px, py, pw, ph, 0.96);
  ctx.fillStyle = PALETTE.gold;
  ctx.font = `700 20px ${FONT}`;
  ctx.fillText('How to explore Lumenwild', px + 24, py + 38);
  const lines = [
    ['Move', 'W A S D  or  Arrow keys'],
    ['Sprint', 'Hold Shift'],
    ['Interact / Light beacon / Board / Talk', 'E  (or F, or right-click)'],
    ['Pause', 'P  or  Esc'],
    ['Toggle this help', 'H'],
    ['Leave a vehicle', 'E'],
  ];
  let y = py + 76;
  for (const [a, b] of lines) {
    ctx.fillStyle = PALETTE.text;
    ctx.font = `600 14px ${FONT}`;
    ctx.fillText(a, px + 24, y);
    ctx.fillStyle = PALETTE.dim;
    ctx.font = `500 14px ${FONT}`;
    ctx.textAlign = 'right';
    ctx.fillText(b, px + pw - 24, y);
    ctx.textAlign = 'left';
    y += 30;
  }
  ctx.fillStyle = PALETTE.dim;
  ctx.font = `500 13px ${FONT}`;
  const tip = 'Light the five beacons in order: Emberfall Shrine, Windmill of Tides, Sunmere Bridge, Harbor Lighthouse, Skyspire Watch. Talk to Elder Marrow to begin. The boat floats on water; the cart rolls on land.';
  wrapText(ctx, tip, px + 24, y + 12, pw - 48, 19, 4);
  ctx.fillStyle = PALETTE.gold;
  ctx.font = `600 12px ${FONT}`;
  ctx.textAlign = 'center';
  ctx.fillText('Press H to close', px + pw / 2, py + ph - 18);
  ctx.textAlign = 'left';
}

export function drawTitle(ctx, w, h, time) {
  // dark veil
  const g = ctx.createLinearGradient(0, 0, 0, h);
  g.addColorStop(0, 'rgba(10, 14, 28, 0.78)');
  g.addColorStop(0.5, 'rgba(10, 14, 28, 0.55)');
  g.addColorStop(1, 'rgba(10, 14, 28, 0.86)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);

  // emblem: a lantern with a flame
  const cx = w / 2;
  const cy = h * 0.34;
  const glow = 0.75 + Math.sin(time * 2.4) * 0.15;
  const grad = ctx.createRadialGradient(cx, cy, 10, cx, cy, 150);
  grad.addColorStop(0, `rgba(255, 200, 100, ${0.34 * glow})`);
  grad.addColorStop(1, 'rgba(255, 200, 100, 0)');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(cx, cy, 150, 0, Math.PI * 2);
  ctx.fill();

  // lantern shape
  ctx.strokeStyle = '#ffd166';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(cx, cy - 58, 16, Math.PI * 1.1, Math.PI * 1.9);
  ctx.stroke();
  ctx.fillStyle = '#2a2f3e';
  ctx.beginPath();
  ctx.roundRect(cx - 26, cy - 42, 52, 14, 6);
  ctx.fill();
  ctx.fillStyle = '#ffd166';
  ctx.beginPath();
  ctx.roundRect(cx - 22, cy - 30, 44, 58, 8);
  ctx.fill();
  ctx.fillStyle = '#fff6d8';
  ctx.beginPath();
  ctx.ellipse(cx, cy - 2, 12, 17, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ff8a3d';
  ctx.beginPath();
  ctx.ellipse(cx, cy + 1, 7, 11, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#2a2f3e';
  ctx.beginPath();
  ctx.roundRect(cx - 30, cy + 26, 60, 14, 6);
  ctx.fill();
  // embers
  for (let i = 0; i < 8; i += 1) {
    const t = (time * 0.5 + i / 8) % 1;
    ctx.fillStyle = `rgba(255, 210, 120, ${0.9 * (1 - t)})`;
    ctx.beginPath();
    ctx.arc(cx + Math.sin(t * 10 + i * 2) * (24 + t * 46), cy - 20 - t * 110, 2.4 * (1 - t * 0.6), 0, Math.PI * 2);
    ctx.fill();
  }

  // Title
  ctx.textAlign = 'center';
  ctx.font = `800 ${Math.min(84, w * 0.11)}px ${FONT}`;
  ctx.fillStyle = '#fff6e0';
  ctx.shadowColor = 'rgba(255, 180, 60, 0.55)';
  ctx.shadowBlur = 24;
  ctx.fillText('LUMENWILD', cx, h * 0.56);
  ctx.shadowBlur = 0;
  ctx.font = `600 ${Math.min(22, w * 0.028)}px ${FONT}`;
  ctx.fillStyle = '#ffd166';
  ctx.fillText('Light the five beacons and wake the wild', cx, h * 0.56 + 40);

  // press start
  const pulse = 0.65 + Math.sin(time * 3.2) * 0.35;
  ctx.font = `700 ${Math.min(24, w * 0.03)}px ${FONT}`;
  ctx.fillStyle = `rgba(255, 246, 224, ${pulse})`;
  ctx.fillText('Press Space or click to begin', cx, h * 0.72);

  ctx.font = `500 14px ${FONT}`;
  ctx.fillStyle = 'rgba(200, 210, 228, 0.85)';
  ctx.fillText('WASD / Arrows move   ·   Shift sprint   ·   E interact   ·   H help   ·   P pause', cx, h * 0.78);

  // footer
  ctx.font = `500 12px ${FONT}`;
  ctx.fillStyle = 'rgba(160, 172, 195, 0.8)';
  ctx.fillText('Five regions  ·  Five beacons  ·  One long dark to end', cx, h - 26);
  ctx.textAlign = 'left';
}

export function drawPause(ctx, w, h) {
  ctx.fillStyle = 'rgba(8, 10, 18, 0.62)';
  ctx.fillRect(0, 0, w, h);
  panel(ctx, w / 2 - 220, h / 2 - 96, 440, 192, 0.94);
  ctx.textAlign = 'center';
  ctx.fillStyle = PALETTE.gold;
  ctx.font = `800 34px ${FONT}`;
  ctx.fillText('PAUSED', w / 2, h / 2 - 30);
  ctx.fillStyle = PALETTE.text;
  ctx.font = `500 15px ${FONT}`;
  ctx.fillText('Press P or Esc to resume', w / 2, h / 2 + 12);
  ctx.fillStyle = PALETTE.dim;
  ctx.font = `500 13px ${FONT}`;
  ctx.fillText('WASD / Arrows move · Shift sprint · E interact · H help', w / 2, h / 2 + 40);
  ctx.fillStyle = PALETTE.dim;
  ctx.fillText('Progress is kept while paused; reloading starts a new journey', w / 2, h / 2 + 64);
  ctx.textAlign = 'left';
}

export function drawVictory(ctx, w, h, state, time) {
  ctx.fillStyle = 'rgba(10, 14, 28, 0.55)';
  ctx.fillRect(0, 0, w, h);
  const pw = Math.min(560, w - 40);
  const ph = 220;
  const px = w / 2 - pw / 2;
  const py = h / 2 - ph / 2;
  panel(ctx, px, py, pw, ph, 0.94);
  ctx.textAlign = 'center';
  ctx.fillStyle = PALETTE.gold;
  ctx.font = `800 30px ${FONT}`;
  ctx.fillText('LUMENWILD AWAKENS', w / 2, py + 52);
  ctx.fillStyle = PALETTE.text;
  ctx.font = `600 16px ${FONT}`;
  ctx.fillText('All five beacons are burning.', w / 2, py + 86);
  ctx.fillStyle = PALETTE.dim;
  ctx.font = `500 14px ${FONT}`;
  const dist = Math.round(state.stats.distance);
  ctx.fillText(`Distance travelled: ${dist} m   ·   Steps: ${state.stats.steps}`, w / 2, py + 116);
  const pulse = 0.65 + Math.sin(time * 3.2) * 0.35;
  ctx.fillStyle = `rgba(255, 246, 224, ${pulse})`;
  ctx.font = `700 15px ${FONT}`;
  ctx.fillText('Keep exploring, or press R to start a new journey', w / 2, py + 160);
  ctx.fillStyle = PALETTE.dim;
  ctx.font = `500 12px ${FONT}`;
  ctx.fillText('WASD / Arrows move · Shift sprint · E interact · H help', w / 2, py + 188);
  ctx.textAlign = 'left';
}
