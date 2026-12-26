// Terrain drawing: turns the tile grid into one seamless painted canvas for the whole world,
// with grass, forest floor, sand, rock, fields, roads, plaza cobbles, the wooden bridge and
// animated-looking water. Built once; drawn as a single blit each frame with a warm filter.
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

  // 1. Base fills per tile (slightly varied per-tile shade for a hand-painted feel)
  for (let ty = 0; ty < rows; ty += 1) {
    for (let tx = 0; tx < cols; tx += 1) {
      const code = grid[ty * cols + tx];
      const x = tx * TILE;
      const y = ty * TILE;
      const base = TERRAIN_INFO[code]?.color ?? '#6aa84f';
      ctx.fillStyle = base;
      ctx.fillRect(x, y, TILE, TILE);
      drawTileDetail(ctx, code, x, y, random, tx, ty);
    }
  }

  // 2. Soften tile seams with organic blotches and grass tufts
  drawOrganicDetails(ctx, grid, random);

  // 3. Edges: shoreline, road wear, field furrows
  drawEdges(ctx, grid, cols, rows);

  return canvas;
}

function hexToRgb(hex) {
  const n = parseInt(hex.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}
function shade(hex, amount) {
  const [r, g, b] = hexToRgb(hex);
  const f = (v) => Math.max(0, Math.min(255, Math.round(v + amount)));
  return `rgb(${f(r)},${f(g)},${f(b)})`;
}

function drawTileDetail(ctx, code, x, y, random, tx, ty) {
  const center = TILE / 2;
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
    default:
      break;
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

function drawEdges(ctx, grid, cols, rows) {
  // Shoreline foam where water meets land (drawn over water), and darker rock bases
  for (let ty = 0; ty < rows; ty += 1) {
    for (let tx = 0; tx < cols; tx += 1) {
      const code = grid[ty * cols + tx];
      const x = tx * TILE;
      const y = ty * TILE;
      if (code === T.WATER) {
        let shore = false;
        for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
          const nx = tx + dx;
          const ny = ty + dy;
          if (nx < 0 || ny < 0 || nx >= cols || ny >= rows) continue;
          const c = grid[ny * cols + nx];
          if (c !== T.WATER && c !== T.BRIDGE) shore = true;
        }
        if (shore) {
          ctx.strokeStyle = 'rgba(230,250,255,0.55)';
          ctx.lineWidth = 3;
          ctx.strokeRect(x + 2, y + 2, TILE - 4, TILE - 4);
          ctx.fillStyle = 'rgba(200,240,255,0.18)';
          ctx.fillRect(x, y, TILE, TILE);
        }
      } else if (code === T.ROCK) {
        let edge = false;
        for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
          const nx = tx + dx;
          const ny = ty + dy;
          if (nx < 0 || ny < 0 || nx >= cols || ny >= rows) continue;
          if (grid[ny * cols + nx] !== T.ROCK) edge = true;
        }
        if (edge) {
          ctx.fillStyle = 'rgba(40,36,34,0.35)';
          ctx.fillRect(x, y, TILE, TILE);
        }
      }
    }
  }
}
