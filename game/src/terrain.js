// Terrain drawing: turns the tile grid into one seamless painted canvas for the whole world,
// with grass, forest floor, sand, rock, fields, roads, plaza cobbles, the wooden bridge and
// water. Built once; drawn as a single blit each frame.
//
// No tile outline is ever drawn. Ground detail is painted on a half-resolution canvas, seams
// between land types are softened with blobs, and the shoreline is smoothed: a distance field
// (multi-source BFS) gives every water pixel its depth, so the lake fades from pale shallows to
// deep blue, the bank gets a soft sand rim, and a curved foam line sits on the bank itself.
import { T, TERRAIN_INFO, TILE, WORLD } from './config.js';
import { MAP } from './mapdata.js';
import { createRandom } from './random.js';

/** Paint the whole world's base terrain into an offscreen canvas. */
export function buildTerrainCanvas(grid) {
  const canvas = document.createElement('canvas');
  canvas.width = WORLD.width;
  canvas.height = WORLD.height;
  const ctx = canvas.getContext('2d');
  const random = createRandom(20261227);
  const cols = MAP.cols;
  const rows = MAP.rows;

  // 1. Base fills per tile, painted on a half-resolution detail canvas (4x fewer path fills)
  const detail = document.createElement('canvas');
  detail.width = Math.ceil(WORLD.width / 2);
  detail.height = Math.ceil(WORLD.height / 2);
  const dctx = detail.getContext('2d');
  dctx.scale(0.5, 0.5);
  for (let ty = 0; ty < rows; ty += 1) {
    for (let tx = 0; tx < cols; tx += 1) {
      const code = grid[ty * cols + tx];
      const x = tx * TILE;
      const y = ty * TILE;
      dctx.fillStyle = TERRAIN_INFO[code]?.color ?? '#6aa84f';
      dctx.fillRect(x, y, TILE, TILE);
      drawTileDetail(dctx, code, x, y, random);
    }
  }
  // 2. Organic blotches and grass tufts soften every tile seam
  drawOrganicDetails(dctx, grid, random);
  ctx.drawImage(detail, 0, 0, WORLD.width, WORLD.height);

  // 3. Soft blend between neighbouring land colours so no straight seam shows
  drawSeams(ctx, grid, cols, rows, random);

  // 4. Shoreline: depth gradient, sand bank, foam line
  drawShoreline(ctx, grid, cols, rows, random);

  return canvas;
}

function drawTileDetail(ctx, code, x, y, random) {
  switch (code) {
    case T.GRASS: {
      // a couple of blade marks
      for (let i = 0; i < 3; i += 1) {
        const gx = x + 6 + random() * 28;
        const gy = y + 8 + random() * 28;
        ctx.strokeStyle = random() < 0.5 ? 'rgba(120,190,90,0.55)' : 'rgba(70,130,60,0.45)';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(gx, gy);
        ctx.lineTo(gx + (random() - 0.5) * 4, gy - 5);
        ctx.stroke();
      }
      break;
    }
    case T.FOREST: {
      ctx.fillStyle = 'rgba(30,70,35,0.35)';
      ctx.beginPath();
      ctx.ellipse(x + 10 + random() * 20, y + 10 + random() * 20, 12, 8, random() * 3, 0, Math.PI * 2);
      ctx.fill();
      break;
    }
    case T.WATER: {
      ctx.fillStyle = 'rgba(255,255,255,0.08)';
      const wx = x + 4 + random() * 12;
      const wy = y + 8 + random() * 24;
      ctx.beginPath();
      ctx.ellipse(wx, wy, 8 + random() * 8, 2, 0, 0, Math.PI * 2);
      ctx.fill();
      break;
    }
    case T.SAND: {
      ctx.fillStyle = 'rgba(255,245,210,0.35)';
      for (let i = 0; i < 4; i += 1) {
        ctx.beginPath();
        ctx.arc(x + random() * TILE, y + random() * TILE, 1.2 + random(), 0, Math.PI * 2);
        ctx.fill();
      }
      break;
    }
    case T.ROCK: {
      ctx.fillStyle = 'rgba(40,36,34,0.28)';
      ctx.beginPath();
      ctx.moveTo(x + 4 + random() * 10, y + 30);
      ctx.lineTo(x + 16 + random() * 10, y + 4 + random() * 8);
      ctx.lineTo(x + 34, y + 32);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = 'rgba(200,190,180,0.18)';
      ctx.beginPath();
      ctx.moveTo(x + 8, y + 12);
      ctx.lineTo(x + 20, y + 6);
      ctx.lineTo(x + 26, y + 18);
      ctx.closePath();
      ctx.fill();
      break;
    }
    case T.FIELD: {
      // crop rows
      for (let i = 0; i < 4; i += 1) {
        ctx.fillStyle = i % 2 === 0 ? 'rgba(160,130,40,0.35)' : 'rgba(230,205,90,0.35)';
        ctx.fillRect(x + 2, y + 4 + i * 9, TILE - 4, 4);
      }
      break;
    }
    case T.FARM: {
      // tilled soil rows
      ctx.fillStyle = 'rgba(90,64,30,0.45)';
      for (let i = 0; i < 4; i += 1) ctx.fillRect(x, y + 5 + i * 10, TILE, 4);
      ctx.fillStyle = 'rgba(120,180,70,0.7)';
      for (let i = 0; i < 4; i += 1) {
        ctx.beginPath();
        ctx.arc(x + 8 + random() * 24, y + 7 + i * 10, 2.2, 0, Math.PI * 2);
        ctx.fill();
      }
      break;
    }
    case T.ROAD: {
      ctx.fillStyle = 'rgba(140,115,80,0.55)';
      for (let i = 0; i < 5; i += 1) {
        ctx.beginPath();
        ctx.arc(x + random() * TILE, y + random() * TILE, 1.5 + random() * 2, 0, Math.PI * 2);
        ctx.fill();
      }
      break;
    }
    case T.PLAZA: {
      // cobblestones
      ctx.strokeStyle = 'rgba(120,100,80,0.35)';
      ctx.lineWidth = 1.2;
      for (let i = 0; i < 2; i += 1) {
        ctx.strokeRect(x + 2 + i * 20, y + 2, 18, 18);
        ctx.strokeRect(x + 2 + i * 20, y + 22, 18, 16);
      }
      ctx.fillStyle = 'rgba(255,245,225,0.20)';
      ctx.beginPath();
      ctx.arc(x + random() * TILE, y + random() * TILE, 2 + random() * 2, 0, Math.PI * 2);
      ctx.fill();
      break;
    }
    case T.BRIDGE: {
      // planks
      ctx.fillStyle = 'rgba(70,45,25,0.5)';
      for (let i = 0; i < 4; i += 1) ctx.fillRect(x + i * 10, y, 2, TILE);
      ctx.fillStyle = 'rgba(180,140,95,0.35)';
      for (let i = 0; i < 2; i += 1) ctx.fillRect(x, y + 6 + i * 18, TILE, 6);
      break;
    }
  }
}

function drawOrganicDetails(ctx, grid, random) {
  const cols = MAP.cols;
  const cell = (tx, ty) => grid[ty * cols + tx];
  // Grass tufts and wildflowers on grass / field / forest edges
  for (let i = 0; i < 5200; i += 1) {
    const x = random() * WORLD.width;
    const y = random() * WORLD.height;
    const tx = Math.floor(x / TILE);
    const ty = Math.floor(y / TILE);
    if (tx < 0 || ty < 0 || tx >= cols || ty >= MAP.rows) continue;
    const code = cell(tx, ty);
    if (code === T.GRASS || code === T.FOREST) {
      if (random() < 0.7) {
        ctx.strokeStyle = code === T.FOREST ? 'rgba(60,120,60,0.6)' : 'rgba(130,200,100,0.6)';
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(x + (random() - 0.5) * 5, y - 6 - random() * 4);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(x + 2, y);
        ctx.lineTo(x + 4 + (random() - 0.5) * 4, y - 5 - random() * 3);
        ctx.stroke();
      } else if (code === T.GRASS) {
        const colors = ['#ffe066', '#ff8fab', '#ffffff', '#ff9f43', '#c77dff'];
        ctx.fillStyle = colors[Math.floor(random() * colors.length)];
        ctx.beginPath();
        ctx.arc(x, y, 2.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#ffd166';
        ctx.beginPath();
        ctx.arc(x, y, 0.9, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (code === T.ROAD) {
      // ruts
      if (random() < 0.25) {
        ctx.strokeStyle = 'rgba(120,95,62,0.30)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.ellipse(x, y, 10, 3, random() * 3, 0, Math.PI * 2);
        ctx.stroke();
      }
    } else if (code === T.SAND) {
      if (random() < 0.5) {
        ctx.strokeStyle = 'rgba(210,180,120,0.35)';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(x - 8, y);
        ctx.quadraticCurveTo(x, y - 4, x + 8, y);
        ctx.stroke();
      }
    }
  }
}

/**
 * Blend every land-to-land terrain boundary with irregular blobs straddling the seam. Water
 * boundaries are handled by the shoreline pass below, which paints its own soft bank.
 */
function drawSeams(ctx, grid, cols, rows, random) {
  const edges = [];
  for (let ty = 0; ty < rows; ty += 1) {
    for (let tx = 0; tx < cols; tx += 1) {
      const a = grid[ty * cols + tx];
      if (a === T.WATER) continue;
      // only the east and south edge of each tile, so each boundary is seen once
      if (tx + 1 < cols) {
        const b = grid[ty * cols + tx + 1];
        if (b !== a && b !== T.WATER) edges.push({ x: (tx + 1) * TILE, y0: ty * TILE, horizontal: false, ca: a, cb: b });
      }
      if (ty + 1 < rows) {
        const b = grid[(ty + 1) * cols + tx];
        if (b !== a && b !== T.WATER) edges.push({ x: tx * TILE, y0: (ty + 1) * TILE, horizontal: true, ca: a, cb: b });
      }
    }
  }
  ctx.globalAlpha = 0.45;
  for (const e of edges) {
    for (let i = 0; i < 5; i += 1) {
      const t = (i + random() * 0.8) / 5;
      const px = e.horizontal ? e.x + t * TILE : e.x;
      const py = e.horizontal ? e.y0 : e.y0 + t * TILE;
      ctx.fillStyle = TERRAIN_INFO[i % 2 === 0 ? e.ca : e.cb]?.color ?? '#6aa84f';
      ctx.beginPath();
      ctx.ellipse(px + (random() - 0.5) * 10, py + (random() - 0.5) * 10, 10 + random() * 9, 7 + random() * 6, random() * Math.PI, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.globalAlpha = 1;
}

/**
 * The shoreline. A multi-source BFS from every land pixel (10 px steps) gives each water pixel
 * its distance from the bank. Water is painted by depth band as soft overlapping blobs so the
 * edge curves rather than corners; land gets a sandy rim; a bright foam line follows the
 * zero-distance contour with a broken second ring just outside it.
 */
function drawShoreline(ctx, grid, cols, rows, random) {
  const RES = 10;
  const fw = Math.ceil(WORLD.width / RES);
  const fh = Math.ceil(WORLD.height / RES);
  const dist = new Uint16Array(fw * fh).fill(9999);
  const queue = new Int32Array(fw * fh);
  const codeAt = (fx, fy) => {
    const tx = Math.min(cols - 1, Math.max(0, Math.floor((fx * RES) / TILE)));
    const ty = Math.min(rows - 1, Math.max(0, Math.floor((fy * RES) / TILE)));
    return grid[ty * cols + tx];
  };
  let head = 0;
  let tail = 0;
  for (let fy = 0; fy < fh; fy += 1) {
    for (let fx = 0; fx < fw; fx += 1) {
      if (codeAt(fx, fy) !== T.WATER) {
        dist[fy * fw + fx] = 0;
        queue[tail++] = fy * fw + fx;
      }
    }
  }
  while (head < tail) {
    const idx = queue[head++];
    const x = idx % fw;
    const y = (idx / fw) | 0;
    const d = dist[idx];
    if (d > 80) continue;
    if (x > 0 && dist[idx - 1] > d + 1) { dist[idx - 1] = d + 1; queue[tail++] = idx - 1; }
    if (x < fw - 1 && dist[idx + 1] > d + 1) { dist[idx + 1] = d + 1; queue[tail++] = idx + 1; }
    if (y > 0 && dist[idx - fw] > d + 1) { dist[idx - fw] = d + 1; queue[tail++] = idx - fw; }
    if (y < fh - 1 && dist[idx + fw] > d + 1) { dist[idx + fw] = d + 1; queue[tail++] = idx + fw; }
  }

  // water depth bands (pale shallows -> deep lake)
  const bands = [
    { max: 2, color: 'rgba(150, 222, 236, 0.55)' },
    { max: 4, color: 'rgba(98, 192, 224, 0.34)' },
    { max: 7, color: 'rgba(56, 152, 202, 0.22)' },
    { max: 12, color: 'rgba(26, 100, 160, 0.16)' },
    { max: 24, color: 'rgba(14, 62, 122, 0.18)' },
  ];
  for (const band of bands) {
    ctx.fillStyle = band.color;
    for (let fy = 0; fy < fh; fy += 1) {
      for (let fx = 0; fx < fw; fx += 1) {
        const d = dist[fy * fw + fx];
        if (d === 0 || d > band.max) continue;
        ctx.beginPath();
        ctx.arc(fx * RES + RES / 2 + (random() - 0.5) * 4, fy * RES + RES / 2 + (random() - 0.5) * 4, RES * 0.8, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  // land side: a sandy rim fading into the grass, skipped on rock and built ground
  const rim = [
    { max: 2, color: 'rgba(226, 201, 140, 0.50)' },
    { max: 5, color: 'rgba(214, 190, 130, 0.30)' },
    { max: 9, color: 'rgba(202, 180, 122, 0.15)' },
  ];
  for (const band of rim) {
    ctx.fillStyle = band.color;
    for (let fy = 0; fy < fh; fy += 1) {
      for (let fx = 0; fx < fw; fx += 1) {
        const d = dist[fy * fw + fx];
        if (d === 0 || d > band.max) continue;
        const code = codeAt(fx, fy);
        if (code === T.ROCK || code === T.BRIDGE || code === T.PLAZA || code === T.ROAD) continue;
        ctx.beginPath();
        ctx.arc(fx * RES + RES / 2, fy * RES + RES / 2, RES * 0.9, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  // foam: a soft halo and a bright line on the water side of the bank
  ctx.fillStyle = 'rgba(236, 250, 255, 0.20)';
  for (let fy = 0; fy < fh; fy += 1) {
    for (let fx = 0; fx < fw; fx += 1) {
      if (dist[fy * fw + fx] !== 1) continue;
      ctx.beginPath();
      ctx.arc(fx * RES + RES / 2, fy * RES + RES / 2, RES * 0.95, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.fillStyle = 'rgba(255, 255, 255, 0.42)';
  for (let fy = 0; fy < fh; fy += 1) {
    for (let fx = 0; fx < fw; fx += 1) {
      if (dist[fy * fw + fx] !== 1) continue;
      ctx.beginPath();
      ctx.arc(fx * RES + RES / 2, fy * RES + RES / 2, RES * 0.55, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  // a second, broken ring one step out, so the edge reads as lapping water
  ctx.fillStyle = 'rgba(255, 255, 255, 0.28)';
  for (let fy = 0; fy < fh; fy += 1) {
    for (let fx = 0; fx < fw; fx += 1) {
      if (dist[fy * fw + fx] !== 2) continue;
      if (random() < 0.45) continue;
      ctx.beginPath();
      ctx.arc(fx * RES + RES / 2, fy * RES + RES / 2, RES * 0.4, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}
