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
      if (lines >= maxLines) { return lines; }
    } else {
      line = test;
    }
  }
  if (line) { ctx.fillText(line, x, y); lines += 1; }
  return lines;
}

/** How many lines wrapText would draw for this text, without drawing anything. */
function wrapLineCount(ctx, text, maxWidth, maxLines = 4) {
  const words = String(text).split(' ');
  let line = '';
  let lines = 0;
  for (let i = 0; i < words.length; i += 1) {
    const test = line ? `${line} ${words[i]}` : words[i];
    if (ctx.measureText(test).width > maxWidth && line) {
      lines += 1;
      line = words[i];
      if (lines >= maxLines) { return lines; }
    } else {
      line = test;
    }
  }
  if (line) { lines += 1; }
  return lines;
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
  const { time, terrainName, region, showHelp, dialogue, toasts, hideDialogue } = opts;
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
  const backdrop = world.minimapBackdrop;
  const mmap = world.minimap;
  if (backdrop && mmap) {
    ctx.drawImage(backdrop, mx, my, mw, mh);
  } else {
    panel(ctx, mx, my, mw, mh, 0.84);
  }
  ctx.save();
  roundRect(ctx, mx + 8, my + 8, mw - 16, mh - 16, 8);
  ctx.clip();
  const sx = (mw - 16) / WORLD.width;
  const sy = (mh - 16) / WORLD.height;
  if (mmap) {
    ctx.imageSmoothingEnabled = true;
    ctx.drawImage(mmap, mx + 8, my + 8, mw - 16, mh - 16);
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
  // route line from the player to the current objective: a clear dashed golden trail
  if (target) {
    const tx = mx + 8 + target.x * sx;
    const ty = my + 8 + target.y * sy;
    ctx.save();
    ctx.strokeStyle = 'rgba(20, 14, 6, 0.65)';
    ctx.lineWidth = 3.6;
    ctx.setLineDash([]);
    ctx.beginPath();
    ctx.moveTo(ppx, ppy);
    ctx.lineTo(tx, ty);
    ctx.stroke();
    ctx.strokeStyle = '#ffd166';
    ctx.lineWidth = 2;
    ctx.setLineDash([6, 4]);
    ctx.lineDashOffset = -time * 14;
    ctx.beginPath();
    ctx.moveTo(ppx, ppy);
    ctx.lineTo(tx, ty);
    ctx.stroke();
    ctx.setLineDash([]);
    // pulsing objective ring + dot
    const pulse = 0.5 + Math.sin(time * 4) * 0.5;
    ctx.strokeStyle = `rgba(255, 200, 90, ${0.45 + pulse * 0.5})`;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(tx, ty, 5 + pulse * 4, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = '#ffd166';
    ctx.beginPath();
    ctx.arc(tx, ty, 3.6, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#2a1a05';
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.restore();
  }
  // player arrow pointing where the player faces
  const dirAngle = state.player.facing === 'left' ? Math.PI : state.player.facing === 'up' ? -Math.PI / 2 : state.player.facing === 'right' ? 0 : Math.PI / 2;
  ctx.save();
  ctx.translate(ppx, ppy);
  ctx.rotate(dirAngle);
  ctx.fillStyle = '#4fd1c5';
  ctx.strokeStyle = '#0d2a2a';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(7, 0);
  ctx.lineTo(-4.5, -5);
  ctx.lineTo(-2.5, 0);
  ctx.lineTo(-4.5, 5);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.restore();
  ctx.restore();
  // (the "MAP OF LUMENWILD" strip is part of the prebuilt backdrop)

  // ---- bottom-centre: controls hint ----
  const hint = 'WASD / Arrows move   ·   Shift sprint   ·   E interact   ·   H help   ·   P pause';
  ctx.font = `500 12px ${FONT}`;
  ctx.textAlign = 'center';
  const hw = ctx.measureText(hint).width + 28;
  panel(ctx, w / 2 - hw / 2, h - 44, hw, 28, 0.72);
  ctx.fillStyle = PALETTE.dim;
  ctx.fillText(hint, w / 2, h - 26);
  ctx.textAlign = 'left';

  // ---- dialogue box: portrait + name plate, sized to its text ----
  if (dialogue && !hideDialogue && time - dialogue.time < 7) {
    const alpha = Math.min(1, (7 - (time - dialogue.time)) / 0.6);
    ctx.globalAlpha = alpha;
    const dw = Math.min(580, w - 40);
    const dx = w / 2 - dw / 2;
    const textX = dx + 72;
    const textW = dw - 90;
    ctx.font = `500 14px ${FONT}`;
    const lineCount = Math.max(1, wrapLineCount(ctx, `“${dialogue.text}”`, textW, 2));
    const dh = 40 + lineCount * 18 + 10;
    const dy = my - dh - 14;
    panel(ctx, dx, dy, dw, dh, 0.92);
    // portrait disc with the speaker's initial and a warm rim
    const pcx = dx + 36;
    const pcy = dy + 34;
    const pg = ctx.createRadialGradient(pcx, pcy, 4, pcx, pcy, 24);
    pg.addColorStop(0, 'rgba(255, 214, 130, 0.55)');
    pg.addColorStop(1, 'rgba(255, 214, 130, 0.08)');
    ctx.fillStyle = pg;
    ctx.beginPath();
    ctx.arc(pcx, pcy, 24, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = PALETTE.gold;
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.fillStyle = PALETTE.text;
    ctx.font = `800 18px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.fillText(dialogue.speaker.slice(0, 1), pcx, pcy + 6);
    ctx.textAlign = 'left';
    ctx.fillStyle = PALETTE.gold;
    ctx.font = `700 14px ${FONT}`;
    ctx.fillText(dialogue.speaker, textX, dy + 24);
    const nameW = ctx.measureText(dialogue.speaker).width;
    ctx.fillStyle = PALETTE.dim;
    ctx.font = `500 11px ${FONT}`;
    ctx.fillText(`· ${dialogue.role}`, textX + nameW + 6, dy + 24);
    ctx.fillStyle = PALETTE.text;
    ctx.font = `500 14px ${FONT}`;
    wrapText(ctx, `“${dialogue.text}”`, textX, dy + 46, textW, 18, 2);
    ctx.fillStyle = PALETTE.gold;
    ctx.font = `600 10.5px ${FONT}`;
    ctx.textAlign = 'right';
    ctx.fillText('E  continue', dx + dw - 14, dy + dh - 7);
    ctx.textAlign = 'left';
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
  ctx.fillStyle = 'rgba(10, 14, 28, 0.34)';
  ctx.fillRect(0, 0, w, h);
  // dawn: a warm band of light across the sky behind the panel
  const dawn = ctx.createLinearGradient(0, 0, 0, h * 0.55);
  dawn.addColorStop(0, 'rgba(255, 190, 120, 0.20)');
  dawn.addColorStop(1, 'rgba(255, 190, 120, 0)');
  ctx.fillStyle = dawn;
  ctx.fillRect(0, 0, w, h * 0.55);
  const pw = Math.min(560, w - 40);
  const ph = 220;
  const px = w / 2 - pw / 2;
  // sit the panel low so the burning beacon and dawn sky stay visible above it
  const py = h - ph - 48;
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

/** The three opening story cards: the Long Dark, the five dead beacons, and the keeper's task. */
export const INTRO_CARDS = [
  {
    title: 'The Long Dark',
    body: 'Five hundred years ago the five beacons of Lumenwild burned together, and the wilds glowed from the shrine to the sea. Then the lamps went out, one by one, and the long dark fell over the valleys, the lake and the ridge.',
  },
  {
    title: 'The Five Beacons',
    body: 'Emberfall Shrine. The Windmill of Tides. Sunmere Bridge. The Harbor Lighthouse. Skyspire Watch. Each keeper left a memory in their lamp - and each lamp waits for someone to light it again.',
  },
  {
    title: 'The Keeper\'s Apprentice',
    body: 'You are the last apprentice of the lantern-keeper. Light the beacons in their old order, walk or ride or sail where the roads do not go, and wake Lumenwild before the dark takes the village too.',
  },
];

/** One intro card. `index` is 0..2; drawn over the dark title world. */
export function drawIntroCard(ctx, w, h, index, time) {
  const card = INTRO_CARDS[Math.min(INTRO_CARDS.length - 1, index)];
  const fade = Math.min(1, time * 2);
  ctx.fillStyle = `rgba(8, 10, 20, ${0.86 * fade})`;
  ctx.fillRect(0, 0, w, h);
  const pw = Math.min(720, w - 60);
  const px = w / 2 - pw / 2;
  const py = h / 2 - 150;
  panel(ctx, px, py, pw, 300, 0.94);
  // a lantern glyph
  const cx = w / 2;
  const gy = py + 70;
  const glow = ctx.createRadialGradient(cx, gy, 4, cx, gy, 60);
  glow.addColorStop(0, 'rgba(255, 206, 110, 0.35)');
  glow.addColorStop(1, 'rgba(255, 206, 110, 0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(cx, gy, 60, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ffd166';
  ctx.beginPath();
  ctx.roundRect(cx - 14, gy - 16, 28, 36, 6);
  ctx.fill();
  ctx.fillStyle = '#ff8a3d';
  ctx.beginPath();
  ctx.ellipse(cx, gy + 2, 6, 10, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.textAlign = 'center';
  ctx.fillStyle = PALETTE.gold;
  ctx.font = `800 26px ${FONT}`;
  ctx.fillText(card.title, cx, py + 146);
  ctx.fillStyle = PALETTE.text;
  ctx.font = `500 15px ${FONT}`;
  ctx.textAlign = 'left';
  wrapText(ctx, card.body, px + 48, py + 182, pw - 96, 23, 5);
  // progress dots + skip
  ctx.textAlign = 'center';
  for (let i = 0; i < INTRO_CARDS.length; i += 1) {
    ctx.fillStyle = i === index ? PALETTE.gold : 'rgba(255,255,255,0.25)';
    ctx.beginPath();
    ctx.arc(cx - 20 + i * 20, py + 268, 4, 0, Math.PI * 2);
    ctx.fill();
  }
  const pulse = 0.6 + Math.sin(time * 3.2) * 0.4;
  ctx.fillStyle = `rgba(255, 246, 224, ${pulse})`;
  ctx.font = `700 14px ${FONT}`;
  ctx.fillText(index < INTRO_CARDS.length - 1 ? 'Press Space / click to continue' : 'Press Space / click to begin the quest', cx, py + 296);
  ctx.fillStyle = PALETTE.dim;
  ctx.font = `500 11px ${FONT}`;
  ctx.fillText('Space skips the story · the quest starts at Elder Marrow in Lumenleaf', cx, py + 318);
  ctx.textAlign = 'left';
}

/**
 * Quest journal drawn inside the pause menu: what has happened so far (one line per beacon),
 * where to go next, and the region lore each beacon unlocked.
 */
export function drawJournal(ctx, x, y, w, h, world) {
  const state = world.state;
  ctx.save();
  panel(ctx, x, y, w, h, 0.94);
  ctx.fillStyle = PALETTE.gold;
  ctx.font = `800 18px ${FONT}`;
  ctx.fillText('QUEST JOURNAL', x + 20, y + 30);
  ctx.fillStyle = PALETTE.text;
  ctx.font = `600 14px ${FONT}`;
  const target = world.currentTarget();
  ctx.fillText(
    state.quest.completed ? 'The Long Dark is ended. Keep exploring.' :
    !state.quest.started ? 'Speak to Elder Marrow in Lumenleaf Square.' :
    `Next: light ${target ? target.name : 'the beacons'}.`,
    x + 20, y + 54);
  let ly = y + 82;
  ctx.font = `500 13px ${FONT}`;
  const beats = state.storyBeats ?? [];
  ctx.fillStyle = PALETTE.dim;
  ctx.fillText(beats.length ? 'Story so far' : 'No beacons lit yet. The wild sleeps.', x + 20, ly);
  ly += 20;
  for (const b of beats) {
    ctx.fillStyle = PALETTE.text;
    wrapText(ctx, `· ${b}`, x + 24, ly, w - 48, 18, 3);
    ly += 18 * (Math.ceil(ctx.measureText(`· ${b}`).width / (w - 48)) || 1) + 4;
  }
  ctx.fillStyle = PALETTE.dim;
  ctx.font = `500 11px ${FONT}`;
  ctx.fillText('R or Esc to resume · H for controls', x + 20, y + h - 14);
  ctx.restore();
}
