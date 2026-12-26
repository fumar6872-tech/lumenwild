// Scatters the world's living detail with a seeded generator: pine and broadleaf trees,
// rocks, bushes, flowers, reeds, sunken logs. Keeps clear of roads, buildings, landmarks and the
// player's spawn, and exposes a fast spatial grid for collision and for culling the draw.
import { LANDMARKS, T, TILE, VEHICLES, WORLD } from './config.js';
import { MAP } from './mapdata.js';
import { createRandom } from './random.js';
import { BUILDINGS } from './world.js';

const CELL = 160;

export function createProps(world) {
  const random = createRandom(90210);
  const props = [];
  const grid = new Map();
  const cols = MAP.cols;
  const rows = MAP.rows;

  const tileCode = (tx, ty) => {
    if (tx < 0 || ty < 0 || tx >= cols || ty >= rows) return T.ROCK;
    return world.grid[ty * cols + tx];
  };

  function isClear(x, y, margin) {
    if (x < 30 || y < 30 || x > WORLD.width - 30 || y > WORLD.height - 30) return false;
    for (const b of BUILDINGS) {
      if (x > b.x - margin && x < b.x + b.w + margin && y > b.y - margin && y < b.y + b.h + margin) return false;
    }
    for (const l of LANDMARKS) {
      if (Math.hypot(x - l.x, y - l.y) < 120 + margin) return false;
    }
    for (const v of Object.values(VEHICLES)) {
      if (Math.hypot(x - v.x, y - v.y) < 110 + margin) return false;
    }
    // keep the plaza and spawn open
    if (x > 1620 && x < 2120 && y > 1270 && y < 1520) return false;
    if (Math.hypot(x - 1870, y - 1390) < 130) return false;
    return true;
  }

  function add(kind, x, y, extra = {}) {
    const prop = { kind, x, y, r: extra.r ?? 12, solid: extra.solid ?? false, scale: extra.scale ?? 0.85 + random() * 0.4, seed: random() * 100, phase: random() * 6.28, ...extra };
    // snap radius for solid props
    if (prop.solid) prop.r = { pine: 13, tree: 15, rock: 20, boulder: 24, stump: 12, palm: 12 }[kind] ?? 12;
    props.push(prop);
  }

  function inPlazaOrStructureArea(x, y) {
    for (const b of BUILDINGS) {
      if (x > b.x - 30 && x < b.x + b.w + 30 && y > b.y - 30 && y < b.y + b.h + 30) return true;
    }
    return x > 1640 && x < 2100 && y > 1290 && y < 1500;
  }

  /**
   * The roads must stay open for the cart and the villagers: no solid prop within `margin` of a
   * road, plaza or bridge tile, nor within 34 px of a building (so doorways are reachable).
   */
  function nearRoad(x, y, margin) {
    const r = Math.ceil(margin / TILE);
    const tx = Math.floor(x / TILE);
    const ty = Math.floor(y / TILE);
    for (let oy = -r; oy <= r; oy += 1) {
      for (let ox = -r; ox <= r; ox += 1) {
        const c = tileCode(tx + ox, ty + oy);
        if (c === T.ROAD || c === T.PLAZA || c === T.BRIDGE) return true;
      }
    }
    return false;
  }

  function nearBuilding(x, y, margin) {
    for (const b of BUILDINGS) {
      if (x > b.x - margin && x < b.x + b.w + margin && y > b.y - margin && y < b.y + b.h + margin) return true;
    }
    return false;
  }

  // Try to place one prop of a kind within a region, checking terrain suitability
  function tryPlace(kind, x, y) {
    const tx = Math.floor(x / TILE);
    const ty = Math.floor(y / TILE);
    const code = tileCode(tx, ty);
    if (code === T.WATER || code === T.ROAD || code === T.PLAZA || code === T.BRIDGE || code === T.FARM) return false;
    if (inPlazaOrStructureArea(x, y)) return false;
    // solid props keep off the roads, the plaza and every doorway
    const solidKind = kind === 'pine' || kind === 'tree' || kind === 'rock' || kind === 'boulder' || kind === 'stump';
    if (solidKind) {
      if (nearRoad(x, y, 46)) return false;
      if (nearBuilding(x, y, 52)) return false;
    }
    if (!isClear(x, y, kind === 'pine' || kind === 'tree' ? 70 : 26)) return false;
    // spacing against existing props
    const start = props.length - 1;
    for (let i = start; i >= 0 && i > start - 60; i -= 1) {
      const p = props[i];
      if (Math.hypot(p.x - x, p.y - y) < (p.kind === 'pine' || p.kind === 'tree' ? 34 : 18)) return false;
    }
    if (kind === 'pine' || kind === 'tree') {
      const wantForest = code === T.FOREST;
      const wantGrass = code === T.GRASS;
      if (kind === 'pine' && !wantForest && !(wantGrass && random() < 0.12)) return false;
      if (kind === 'tree' && !wantGrass && !(wantForest && random() < 0.3)) return false;
      add(kind, x, y, { solid: true });
      return true;
    }
    if (kind === 'rock') {
      if (code !== T.GRASS && code !== T.ROCK && code !== T.SAND) return false;
      add(kind, x, y, { solid: true });
      return true;
    }
    if (kind === 'boulder') {
      if (code !== T.ROCK && code !== T.GRASS) return false;
      add(kind, x, y, { solid: true });
      return true;
    }
    if (kind === 'stump') {
      if (code !== T.FOREST && code !== T.GRASS) return false;
      add(kind, x, y, { solid: true });
      return true;
    }
    if (kind === 'bush') {
      if (code !== T.GRASS && code !== T.FOREST) return false;
      add(kind, x, y, { solid: false });
      return true;
    }
    if (kind === 'flower') {
      if (code !== T.GRASS && code !== T.FIELD) return false;
      add(kind, x, y, { solid: false, color: ['#ffe066', '#ff8fab', '#ffffff', '#c77dff', '#ff9f43'][Math.floor(random() * 5)] });
      return true;
    }
    if (kind === 'reed') {
      if (code !== T.SAND) return false;
      // only next to water
      let nearWater = false;
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if (tileCode(tx + dx, ty + dy) === T.WATER) nearWater = true;
      if (!nearWater) return false;
      add(kind, x, y, { solid: false });
      return true;
    }
    if (kind === 'log') {
      if (code !== T.FOREST && code !== T.GRASS) return false;
      add(kind, x, y, { solid: false, angle: random() * Math.PI });
      return true;
    }
    return false;
  }

  // Trees: dense in the forest, scattered on grass
  const attempts = [
    ['pine', 14000], ['tree', 14000], ['rock', 2600], ['boulder', 900], ['stump', 1200],
    ['bush', 6000], ['flower', 9000], ['reed', 4000], ['log', 900],
  ];
  for (const [kind, tries] of attempts) {
    let placed = 0;
    for (let i = 0; i < tries; i += 1) {
      const x = 40 + random() * (WORLD.width - 80);
      const y = 40 + random() * (WORLD.height - 80);
      if (tryPlace(kind, x, y)) placed += 1;
    }
  }

  // spatial hash
  for (const p of props) {
    if (!p.solid) continue;
    const key = `${Math.floor(p.x / CELL)},${Math.floor(p.y / CELL)}`;
    if (!grid.has(key)) grid.set(key, []);
    grid.get(key).push(p);
  }

  /** True when the circle at (x,y) overlaps a solid prop. */
  function collides(x, y, radius) {
    const cx = Math.floor(x / CELL);
    const cy = Math.floor(y / CELL);
    for (let oy = -1; oy <= 1; oy += 1) {
      for (let ox = -1; ox <= 1; ox += 1) {
        const list = grid.get(`${cx + ox},${cy + oy}`);
        if (!list) continue;
        for (const p of list) {
          const rr = p.r + radius;
          if (Math.abs(p.x - x) > rr || Math.abs(p.y - y) > rr) continue;
          if (p.kind === 'rock' || p.kind === 'boulder') {
            if ((p.x - x) ** 2 + ((p.y - y) ** 2) < rr * rr) return true;
          } else if ((p.x - x) ** 2 + (p.y - y) ** 2 < rr * rr) return true;
        }
      }
    }
    return false;
  }

  /** Solid props within a rectangle (for drawing). */
  function near(x0, y0, x1, y1) {
    const out = [];
    for (const p of props) {
      if (p.x < x0 - 80 || p.x > x1 + 80 || p.y < y0 - 120 || p.y > y1 + 80) continue;
      out.push(p);
    }
    return out;
  }

  return { props, collides, near };
}
