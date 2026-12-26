// Build-time helper (not shipped to the browser): draws the handcrafted terrain of Lumenwild
// into a tile grid, checks that every landmark is reachable on foot, and writes
// game/src/mapdata.js as run-length encoded rows.
// Run: node tools/mapgen.mjs
import { writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const W = 3600, H = 2400, TS = 40;
const GW = W / TS, GH = H / TS;
const T = { GRASS: 0, FOREST: 1, WATER: 2, SAND: 3, ROCK: 4, FIELD: 5, ROAD: 6, PLAZA: 7, BRIDGE: 8, FARM: 9 };
const g = new Uint8Array(GW * GH).fill(T.GRASS);
const idx = (x, y) => y * GW + x;
const tile = (px, py) => {
  const tx = Math.floor(px / TS), ty = Math.floor(py / TS);
  if (tx < 0 || ty < 0 || tx >= GW || ty >= GH) return -1;
  return g[idx(tx, ty)];
};
function setWorld(px, py, code) {
  const tx = Math.floor(px / TS), ty = Math.floor(py / TS);
  if (tx < 0 || ty < 0 || tx >= GW || ty >= GH) return;
  g[idx(tx, ty)] = code;
}
function rect(x0, y0, x1, y1, code) {
  for (let y = Math.floor(y0 / TS); y <= Math.floor(y1 / TS); y++)
    for (let x = Math.floor(x0 / TS); x <= Math.floor(x1 / TS); x++) {
      if (x < 0 || y < 0 || x >= GW || y >= GH) continue;
      g[idx(x, y)] = code;
    }
}

function hash(x, y, s = 0) {
  let h = Math.imul(x | 0, 374761393) ^ Math.imul(y | 0, 668265263) ^ Math.imul(s | 0, 2147483647);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

// ---------- regions ----------
function blob(cx, cy, rx, ry, code, seed, jitter = 0.18) {
  for (let ty = 0; ty < GH; ty++) for (let tx = 0; tx < GW; tx++) {
    const wx = tx * TS + 20, wy = ty * TS + 20;
    const ex = (wx - cx) / rx, ey = (wy - cy) / ry;
    const n = (hash(Math.floor(wx / 100), Math.floor(wy / 100), seed) - 0.5) * jitter;
    if (ex * ex + ey * ey + n < 1) g[idx(tx, ty)] = code;
  }
}
function blobMask(cx, cy, rx, ry, seed, jitter, wx, wy) {
  const ex = (wx - cx) / rx, ey = (wy - cy) / ry;
  const n = (hash(Math.floor(wx / 100), Math.floor(wy / 100), seed) - 0.5) * jitter;
  return ex * ex + ey * ey + n;
}

// Forest: Whisperwood (north-west), pine belt (north-east, below the ridge), south-west groves
blob(520, 460, 380, 330, T.FOREST, 11);
blob(3300, 300, 360, 260, T.FOREST, 12);
blob(560, 1950, 320, 260, T.FOREST, 13);
blob(1300, 2080, 260, 190, T.FOREST, 14);
blob(250, 1500, 220, 320, T.FOREST, 15);

// Golden Fields (north-centre) with the windmill farm
rect(900, 300, 1500, 800, T.FIELD);
rect(1020, 430, 1380, 650, T.FARM);
// South-east fields
rect(1250, 1620, 1650, 1850, T.FIELD);

// Cragfoot Ridge (mountains, north-east)
blob(3320, 340, 470, 350, T.ROCK, 21, 0.10);
blob(3130, 120, 240, 180, T.ROCK, 22, 0.10);
blob(2400, 2250, 230, 140, T.ROCK, 23, 0.10);

// Sunmere Lake (centre-east) with a sandy shore
const LAKE = { cx: 2520, cy: 920, rx: 460, ry: 350 };
for (let ty = 0; ty < GH; ty++) for (let tx = 0; tx < GW; tx++) {
  const wx = tx * TS + 20, wy = ty * TS + 20;
  if (blobMask(LAKE.cx, LAKE.cy, LAKE.rx, LAKE.ry, 31, 0.12, wx, wy) < 1) g[idx(tx, ty)] = T.WATER;
}
for (let ty = 0; ty < GH; ty++) for (let tx = 0; tx < GW; tx++) {
  const wx = tx * TS + 20, wy = ty * TS + 20;
  if (g[idx(tx, ty)] !== T.WATER && blobMask(LAKE.cx, LAKE.cy, LAKE.rx + 60, LAKE.ry + 60, 31, 0.12, wx, wy) < 1) g[idx(tx, ty)] = T.SAND;
}

// Harbor bay (south-east) with beach
const BAY = { cx: 3450, cy: 2080, rx: 520, ry: 480 };
for (let ty = 0; ty < GH; ty++) for (let tx = 0; tx < GW; tx++) {
  const wx = tx * TS + 20, wy = ty * TS + 20;
  if (blobMask(BAY.cx, BAY.cy, BAY.rx, BAY.ry, 41, 0.10, wx, wy) < 1) g[idx(tx, ty)] = T.WATER;
}
for (let ty = 0; ty < GH; ty++) for (let tx = 0; tx < GW; tx++) {
  const wx = tx * TS + 20, wy = ty * TS + 20;
  if (g[idx(tx, ty)] !== T.WATER && blobMask(BAY.cx, BAY.cy, BAY.rx + 70, BAY.ry + 70, 41, 0.10, wx, wy) < 1) g[idx(tx, ty)] = T.SAND;
}
rect(2600, 1750, 3600, 1860, T.SAND);

// ---------- roads & plaza ----------
function road(x0, y0, x1, y1) {
  const steps = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0)) / 8;
  for (let i = 0; i <= steps; i++) {
    const t = i / Math.max(1, steps);
    const x = x0 + (x1 - x0) * t, y = y0 + (y1 - y0) * t;
    for (let oy = -1; oy <= 1; oy++) for (let ox = -1; ox <= 1; ox++) setWorld(x + ox * 14, y + oy * 14, T.ROAD);
  }
}
// Village plaza
rect(1640, 1290, 2100, 1500, T.PLAZA);
// Bridge across Sunmere's southern narrows (x 2280..2800 at y 1230)
rect(2260, 1190, 2800, 1270, T.WATER);
rect(2280, 1210, 2780, 1270, T.BRIDGE);
// Village -> bridge -> east junction
road(2100, 1400, 2290, 1240);
road(2770, 1240, 2900, 1240);
// East junction -> lighthouse
road(2900, 1240, 3040, 1520);
road(3040, 1520, 3060, 1760);
// East junction -> tower (up the ridge)
road(2900, 1240, 2860, 900);
road(2860, 900, 2840, 660);
road(2840, 660, 2860, 540);
// East junction -> harbour east
road(2900, 1240, 3300, 1240);
road(3300, 1240, 3300, 1620);
road(3300, 1620, 3060, 1760);
// Village -> north -> windmill -> shrine
road(1800, 1290, 1800, 640);
road(1900, 640, 1400, 640);
road(1400, 640, 1180, 580);
road(1180, 580, 900, 580);
road(900, 580, 640, 500);
road(640, 500, 520, 450);
// North path from fields east to the ridge approach
road(1400, 640, 1900, 480);
road(1900, 480, 2400, 420);
road(2400, 420, 2860, 500);
// Village -> south-west
road(1640, 1440, 1300, 1600);
road(1300, 1600, 900, 1800);
road(900, 1800, 640, 1930);
// Village -> south
road(1880, 1500, 1920, 1640);
road(1920, 1640, 2020, 1900);
// Village -> south-east
road(2100, 1460, 2380, 1520);
road(2380, 1520, 2620, 1660);
road(2620, 1660, 2800, 1760);
// Clearings at the landmarks
for (const [cx, cy, rx, ry] of [[520, 430, 100, 100], [1180, 560, 100, 100], [3060, 1820, 130, 100], [2860, 420, 100, 100]]) {
  for (let ty = 0; ty < GH; ty++) for (let tx = 0; tx < GW; tx++) {
    const wx = tx * TS + 20, wy = ty * TS + 20;
    if (Math.abs(wx - cx) <= rx && Math.abs(wy - cy) <= ry) g[idx(tx, ty)] = T.PLAZA;
  }
}
// The bridge keeps its bridge tiles on top of anything near y 1230
for (let tx = Math.floor(2300 / TS); tx <= Math.floor(2760 / TS); tx++) {
  for (let ty = Math.floor(1215 / TS); ty <= Math.floor(1265 / TS); ty++) if (g[idx(tx, ty)] === T.WATER) g[idx(tx, ty)] = T.BRIDGE;
}

// ---------- checks ----------
const walk = (c) => c !== T.WATER && c !== T.ROCK && c >= 0;
const start = [Math.floor(1900 / TS), Math.floor(1300 / TS)];
const seen = new Uint8Array(GW * GH);
const q = [start];
seen[idx(start[0], start[1])] = 1;
while (q.length) {
  const [x, y] = q.shift();
  for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
    const nx = x + dx, ny = y + dy;
    if (nx < 0 || ny < 0 || nx >= GW || ny >= GH) continue;
    if (seen[idx(nx, ny)]) continue;
    if (!walk(g[idx(nx, ny)])) continue;
    seen[idx(nx, ny)] = 1;
    q.push([nx, ny]);
  }
}
const checks = [
  ['spawn', 1870, 1390], ['shrine', 520, 430], ['windmill', 1180, 560], ['bridge', 2520, 1240],
  ['lighthouse', 3060, 1820], ['tower', 2860, 420], ['boat', 2160, 1080], ['cart', 2140, 1360],
  ['fox', 2260, 1300], ['fisher', 2170, 1180], ['smith', 2000, 1420], ['keeper', 3020, 1780], ['scout', 2800, 560],
];
let bad = 0;
for (const [name, x, y] of checks) {
  const c = tile(x, y);
  const tx = Math.floor(x / TS), ty = Math.floor(y / TS);
  const reach = seen[idx(tx, ty)] === 1;
  const ok = (name === 'boat') ? (c === T.WATER) : (walk(c) && reach);
  if (!ok) bad++;
  console.log(`${ok ? 'OK  ' : 'FAIL'} ${name.padEnd(11)} (${x},${y}) terrain=${c} reachable=${reach}`);
}
// Encode rows as RLE
const rows = [];
for (let y = 0; y < GH; y++) {
  let runs = [], cur = g[idx(0, y)], n = 1;
  for (let x = 1; x < GW; x++) {
    const v = g[idx(x, y)];
    if (v === cur) n++; else { runs.push(cur + ':' + n); cur = v; n = 1; }
  }
  runs.push(cur + ':' + n);
  rows.push(runs.join(','));
}
const out = [
  '// Generated by tools/mapgen.mjs: handcrafted terrain of Lumenwild, run-length encoded per row.',
  '// Each row is "code:count,code:count,..." over TILE-sized cells.',
  `export const MAP = { width: ${W}, height: ${H}, tile: ${TS}, cols: ${GW}, rows: ${GH}, data: [` ,
  ...rows.map((r) => '  ' + JSON.stringify(r) + ','),
  ']};',
  '',
].join('\n');
writeFileSync(fileURLToPath(new URL('../game/src/mapdata.js', import.meta.url)), out);
const ch = { 0: '.', 1: 'T', 2: '~', 3: ':', 4: '^', 5: '"', 6: '=', 7: '#', 8: 'B', 9: 'f' };
for (let y = 0; y < GH; y += 2) {
  let s = '';
  for (let x = 0; x < GW; x++) s += ch[g[idx(x, y)]];
  console.log(s);
}
console.log('wrote mapdata.js', GW, 'x', GH, bad ? `(${bad} failed checks)` : '(all checks OK)');
if (bad) process.exit(1);
