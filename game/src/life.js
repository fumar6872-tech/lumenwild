// Life in the world: the small creatures and routines that make Lumenwild feel inhabited.
//   - birds crossing the sky with shadows below them
//   - butterflies drifting around flower patches
//   - ducks paddling on the lake
//   - fish jumping in the shallows, with a splash ring
//   - villagers walking their daily rounds between home, market, dock and bridge
// Everything is plain data updated in world.step and drawn by the renderer; the pools are fixed
// at start so there is no per-frame allocation in the hot loop.
import { T } from './config.js';

const BIRD_COUNT = 10;
const BUTTERFLY_COUNT = 26;
const DUCK_COUNT = 8;
const FISH_COUNT = 6;

/**
 * Build the life pools. `tileAt(x, y)` returns a terrain code; `random()` is the world's seeded
 * generator so the same seed always gives the same creatures.
 */
export function createLife(state, tileAt, random) {
  const birds = [];
  for (let i = 0; i < BIRD_COUNT; i += 1) {
    birds.push({
      x: random() * 3600, y: random() * 2400, vx: 40 + random() * 40, vy: (random() - 0.5) * 18,
      alt: 26 + random() * 26, phase: random() * 6.28, kind: i % 3 === 0 ? 'crow' : 'gull',
    });
  }
  const butterflies = [];
  for (let i = 0; i < BUTTERFLY_COUNT; i += 1) {
    const x = 300 + random() * 3000;
    const y = 200 + random() * 2000;
    butterflies.push({
      x, y, homeX: x, homeY: y, angle: random() * 6.28, speed: 14 + random() * 12,
      phase: random() * 6.28, color: ['#ffe066', '#ff8fab', '#ffffff', '#9ad1ff', '#c9a7ff'][Math.floor(random() * 5)],
      timer: random() * 3,
    });
  }
  const ducks = [];
  for (let i = 0; i < DUCK_COUNT; i += 1) {
    ducks.push({ x: 0, y: 0, angle: random() * 6.28, phase: random() * 6.28, speed: 10 + random() * 8, timer: random() * 4, placed: false });
  }
  const fish = [];
  for (let i = 0; i < FISH_COUNT; i += 1) {
    fish.push({ x: 0, y: 0, t: random() * 4, wait: random() * 3, splash: 0 });
  }
  // villagers' routine stops: where each NPC walks and how long they linger
  for (const n of state.npcs) {
    n.route = n.route ?? null;
    n.routeIndex = 0;
    n.linger = 0;
    n.walkSpeed = 34;
  }
  // the sky tint follows the beacons lit, so the world visibly wakes up
  const life = { birds, butterflies, ducks, fish, night: 1 };

  function placeDucks() {
    // ducks live on open water near the middle of the lake
    for (const d of ducks) {
      for (let tries = 0; tries < 200; tries += 1) {
        const x = 1700 + random() * 1200;
        const y = 560 + random() * 640;
        if (tileAt(x, y) === T.WATER && tileAt(x + 40, y) === T.WATER && tileAt(x, y + 40) === T.WATER && tileAt(x - 40, y) === T.WATER) {
          d.x = x; d.y = y; d.placed = true; break;
        }
      }
    }
    for (const f of fish) {
      for (let tries = 0; tries < 200; tries += 1) {
        const x = 2000 + random() * 600;
        const y = 700 + random() * 500;
        if (tileAt(x, y) === T.WATER) { f.x = x; f.y = y; break; }
      }
    }
  }
  placeDucks();

  /** Advance the life pools by dt. Called from world.step with the player position. */
  function update(dt, playerX, playerY) {
    // ---- birds: glide across the map, wrap round the edges ----
    for (const b of birds) {
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      b.phase += dt * 8;
      if (b.x > 3800) { b.x = -200; b.y = random() * 2400; }
      if (b.x < -300) b.x = 3800;
      if (b.y < 0) b.vy = Math.abs(b.vy);
      if (b.y > 2400) b.vy = -Math.abs(b.vy);
    }
    // ---- butterflies: wander around a flower patch, drift back when they stray ----
    for (const f of butterflies) {
      f.phase += dt * 14;
      f.timer -= dt;
      if (f.timer <= 0) {
        f.timer = 0.6 + random() * 2.2;
        f.angle += (random() - 0.5) * 2.6;
      }
      const dx = Math.cos(f.angle) * f.speed * dt;
      const dy = Math.sin(f.angle) * f.speed * dt;
      if (tileAt(f.x + dx, f.y + dy) !== T.WATER) { f.x += dx; f.y += dy; }
      const home = Math.hypot(f.x - f.homeX, f.y - f.homeY);
      if (home > 140) f.angle = Math.atan2(f.homeY - f.y, f.homeX - f.x);
      // a player running through scatters them
      if (Math.hypot(f.x - playerX, f.y - playerY) < 60) f.angle = Math.atan2(f.y - playerY, f.x - playerX);
    }
    // ---- ducks: paddle on open water, never onto land ----
    for (const d of ducks) {
      if (!d.placed) continue;
      d.phase += dt * 3;
      d.timer -= dt;
      if (d.timer <= 0) {
        d.timer = 2 + random() * 5;
        d.angle += (random() - 0.5) * 2.2;
        d.speed = random() < 0.3 ? 0 : 9 + random() * 10;
      }
      const dx = Math.cos(d.angle) * d.speed * dt;
      const dy = Math.sin(d.angle) * d.speed * dt;
      if (tileAt(d.x + dx, d.y + dy) === T.WATER) { d.x += dx; d.y += dy; } else d.angle += Math.PI * 0.6;
      if (Math.hypot(d.x - playerX, d.y - playerY) < 90) {
        // startle: swim away
        d.angle = Math.atan2(d.y - playerY, d.x - playerX);
        d.speed = 22;
        d.timer = 1.6;
      }
    }
    // ---- fish: a jump every few seconds in the shallows ----
    for (const f of fish) {
      if (f.splash > 0) f.splash = Math.max(0, f.splash - dt);
      f.wait -= dt;
      if (f.wait <= 0) {
        f.wait = 2.5 + random() * 6;
        f.t = 0;
        f.splash = 1;
        // hop to another water spot nearby
        for (let tries = 0; tries < 20; tries += 1) {
          const nx = f.x + (random() - 0.5) * 120;
          const ny = f.y + (random() - 0.5) * 120;
          if (tileAt(nx, ny) === T.WATER) { f.x = nx; f.y = ny; break; }
        }
      }
      f.t = Math.min(1, f.t + dt * 1.6);
    }
  }

  /** 0 = full dark, 1 = fully lit; drives the sky tint and window glow. */
  function setNight(v) { life.night = Math.max(0, Math.min(1, v)); }

  return { birds, butterflies, ducks, fish, update, setNight, get night() { return life.night; } };
}
