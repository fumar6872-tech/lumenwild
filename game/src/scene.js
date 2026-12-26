// The scene renderer: takes the world state and the prebuilt terrain canvas and paints one
// frame — terrain, y-sorted props and structures, entities, ambient particles, then the
// "long dark" lighting pass (dusk tint + lantern glow around the player + beacon glows).
import { LANDMARKS, PALETTE, PLAYER, WORLD } from './config.js';
import { BUILDINGS } from './world.js';
import { drawAnimal, drawBird, drawBoat, drawButterfly, drawCart, drawDuck, drawFish, drawLantern, drawNpc, drawPlayer } from './entities.js';
import { drawBuilding, drawBeaconBeam, drawLandmarkLabel } from './structures.js';
import { drawProp } from './props_render.js';

export function createRenderer(canvas, terrainCanvas, world, props) {
  const ctx = canvas.getContext('2d');
  const view = { w: canvas.width, h: canvas.height, scale: 1 };
  let camera = { x: 1870, y: 1390 };
  let shake = 0;

  function resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = Math.max(320, Math.floor(window.innerWidth * dpr));
    const h = Math.max(240, Math.floor(window.innerHeight * dpr));
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w;
      canvas.height = h;
    }
    view.w = canvas.width;
    view.h = canvas.height;
    view.dpr = dpr;
    // scale so the world shows a comfortable amount on any screen
    view.scale = Math.max(1, Math.min(view.w / 1280, view.h / 760));
  }

  function updateCamera(playerX, playerY, dt = 1) {
    // smooth follow with a little lookahead in the direction of travel
    const k = Math.min(1, 0.12 * dt);
    camera.x += (playerX - camera.x) * k;
    camera.y += (playerY - camera.y) * k;
    // keep camera inside the world
    const halfW = view.w / (2 * view.scale);
    const halfH = view.h / (2 * view.scale);
    camera.x = Math.max(Math.min(halfW, WORLD.width / 2), Math.min(WORLD.width - halfW, camera.x));
    camera.y = Math.max(Math.min(halfH, WORLD.height / 2), Math.min(WORLD.height - halfH, camera.y));
    // bump shake: a decaying wobble after a collision (screen-space, applied at draw time)
    shake = Math.max(0, shake - dt * 3.2);
    if (shake > 0) {
      camera.x += Math.sin(shake * 60) * shake * 4;
      camera.y += Math.cos(shake * 47) * shake * 3;
    }
  }

  function draw(time, opts = {}) {
    const state = world.state;
    const scale = view.scale;
    const cw = view.w / scale;
    const ch = view.h / scale;
    const camX = camera.x - cw / 2;
    const camY = camera.y - ch / 2;

    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, view.w, view.h);
    ctx.save();
    ctx.scale(scale, scale);
    ctx.translate(-camX, -camY);

    // 1. terrain (clipped blit of the pre-rendered world)
    const sx = Math.max(0, Math.floor(camX) - 4);
    const sy = Math.max(0, Math.floor(camY) - 4);
    const sw = Math.min(WORLD.width - sx, Math.ceil(cw) + 8);
    const sh = Math.min(WORLD.height - sy, Math.ceil(ch) + 8);
    if (sw > 0 && sh > 0) {
      ctx.drawImage(terrainCanvas, sx, sy, sw, sh, sx, sy, sw, sh);
    }

    // 2. ambient water shimmer (animated streaks over water tiles visible on screen)
    drawWaterShimmer(ctx, world, camX, camY, cw, ch, time);

    // 3. gather drawables for y-sorting (props, buildings, npcs, animals, vehicles, player)
    const items = [];
    const nearProps = props.near(camX, camY, camX + cw, camY + ch);
    for (const p of nearProps) items.push({ y: p.y + (p.kind === 'flower' || p.kind === 'reed' ? 2 : 8), draw: () => drawProp(ctx, p, time) });
    for (const b of BUILDINGS) {
      if (b.x + b.w < camX - 80 || b.x > camX + cw + 80 || b.y + b.h < camY - 140 || b.y > camY + ch + 120) continue;
      items.push({ y: b.y + b.h, draw: () => drawBuilding(ctx, b, time, litMap(state)) });
    }
    for (const n of state.npcs) {
      if (n.x < camX - 80 || n.x > camX + cw + 80 || n.y < camY - 80 || n.y > camY + ch + 80) continue;
      items.push({ y: n.y + 8, draw: () => drawNpc(ctx, n, time) });
    }
    for (const a of state.animals) {
      if (a.x < camX - 80 || a.x > camX + cw + 80 || a.y < camY - 80 || a.y > camY + ch + 80) continue;
      items.push({ y: a.y + 8, draw: () => drawAnimal(ctx, a, time) });
    }
    for (const v of state.vehicles) {
      if (v.x < camX - 120 || v.x > camX + cw + 120 || v.y < camY - 120 || v.y > camY + ch + 120) continue;
      items.push({ y: v.y + 12, draw: () => (v.kind === 'boat' ? drawBoat(ctx, v, time) : drawCart(ctx, v, time)) });
      if (v.kind === 'boat') drawWake(ctx, v, time);
    }
    if (!opts.hidePlayer) {
      items.push({ y: state.player.y + 8, draw: () => drawPlayer(ctx, state.player, time) });
    }
    items.sort((a, b) => a.y - b.y);
    for (const it of items) it.draw();

    // 4. landmarks: glowing beacons, labels, and target ring
    const target = world.currentTarget();
    const viewBox = { camX, cw, ch };
    for (const l of state.landmarks) {
      if (l.x < camX - 200 || l.x > camX + cw + 200 || l.y < camY - 400 || l.y > camY + ch + 200) continue;
      drawBeaconBeam(ctx, l, time, target && target.id === l.id);
      if (l.beacon) drawLandmarkLabel(ctx, l, target && target.id === l.id, time, viewBox);
    }

    // 5. target compass ring on the ground
    if (target) {
      const pulse = 0.6 + Math.sin(time * 3) * 0.4;
      ctx.strokeStyle = `rgba(255, 200, 90, ${0.35 + pulse * 0.35})`;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(target.x, target.y, 70 + pulse * 12, 0, Math.PI * 2);
      ctx.stroke();
    }

    // 6. ambient particles: fireflies and pollen
    drawParticles(ctx, state.particles, camX, camY, cw, ch, time);

    // 6b. living world: ducks, jumping fish, butterflies, birds and lit path lanterns
    if (world.life) {
      const life = world.life;
      for (const l of state.lanterns) {
        if (!l.lit) continue;
        if (l.x < camX - 60 || l.x > camX + cw + 60 || l.y < camY - 60 || l.y > camY + ch + 60) continue;
        drawLantern(ctx, l, time);
      }
      for (const d of life.ducks) {
        if (!d.placed || d.x < camX - 40 || d.x > camX + cw + 40 || d.y < camY - 40 || d.y > camY + ch + 40) continue;
        drawDuck(ctx, d, time);
      }
      for (const f of life.fish) {
        if (f.splash <= 0 || f.x < camX - 40 || f.x > camX + cw + 40 || f.y < camY - 40 || f.y > camY + ch + 40) continue;
        drawFish(ctx, f, time);
      }
      for (const f of life.butterflies) {
        if (f.x < camX - 20 || f.x > camX + cw + 20 || f.y < camY - 20 || f.y > camY + ch + 20) continue;
        drawButterfly(ctx, f, time);
      }
      for (const b of life.birds) {
        if (b.x < camX - 40 || b.x > camX + cw + 40 || b.y < camY - 80 || b.y > camY + ch + 80) continue;
        drawBird(ctx, b);
      }
    }

    // 7. lighting / dusk tint + lantern glow (screen-space composite)
    drawLighting(ctx, state, camX, camY, cw, ch, time);

    // 7b. screen-space vignette + warm grade over the whole view
    const vg = ctx.createRadialGradient(camX + cw / 2, camY + ch / 2, Math.min(cw, ch) * 0.34, camX + cw / 2, camY + ch / 2, Math.max(cw, ch) * 0.74);
    vg.addColorStop(0, 'rgba(0,0,0,0)');
    vg.addColorStop(1, 'rgba(10, 8, 18, 0.26)');
    ctx.fillStyle = vg;
    ctx.fillRect(camX, camY, cw, ch);
    ctx.globalCompositeOperation = 'overlay';
    ctx.fillStyle = 'rgba(255, 190, 110, 0.06)';
    ctx.fillRect(camX, camY, cw, ch);
    ctx.globalCompositeOperation = 'source-over';

    // 8. interaction prompt above the nearest interactable (never under the title / story cards)
    if (!opts.hidePrompt) drawPrompt(ctx, world, time);

    ctx.restore();
  }

  function litMap(state) {
    const m = {};
    for (const l of state.landmarks) m[l.id] = l.lit;
    return m;
  }

  /** A spreading wake behind a moving boat: two arcs trailing the hull. */
  function drawWake(ctx, v, time) {
    if (!v.occupied && v.speed === 0) return;
    ctx.save();
    ctx.translate(v.x, v.y);
    ctx.rotate(v.angle);
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.38)';
    ctx.lineWidth = 1.6;
    for (let i = 0; i < 4; i += 1) {
      const t = (time * 0.7 + i / 4) % 1;
      const spread = 8 + t * 26;
      ctx.globalAlpha = (1 - t) * 0.8;
      ctx.beginPath();
      ctx.moveTo(-24 - t * 22, -spread * 0.4);
      ctx.quadraticCurveTo(-30 - t * 26, 0, -24 - t * 22, spread * 0.4);
      ctx.stroke();
    }
    ctx.restore();
  }

  function drawWaterShimmer(ctx, world, camX, camY, cw, ch, time) {
    const TILE = 40;
    const x0 = Math.max(0, Math.floor(camX / TILE));
    const y0 = Math.max(0, Math.floor(camY / TILE));
    const x1 = Math.min(world.cols - 1, Math.ceil((camX + cw) / TILE));
    const y1 = Math.min(world.rows - 1, Math.ceil((camY + ch) / TILE));
    for (let ty = y0; ty <= y1; ty += 1) {
      for (let tx = x0; tx <= x1; tx += 1) {
        if (world.grid[ty * world.cols + tx] !== 2) continue;
        const phase = (tx * 0.7 + ty * 1.3);
        const t = (time * 0.6 + phase) % 3;
        if (t > 1.2) continue;
        const alpha = Math.sin((t / 1.2) * Math.PI) * 0.22;
        ctx.fillStyle = `rgba(230, 250, 255, ${alpha})`;
        ctx.beginPath();
        ctx.ellipse(tx * TILE + 20 + Math.sin(phase) * 6, ty * TILE + 20, 12, 2.4, 0, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  function drawParticles(ctx, particles, camX, camY, cw, ch, time) {
    for (const q of particles) {
      if (q.x < camX - 20 || q.x > camX + cw + 20 || q.y < camY - 20 || q.y > camY + ch + 20) continue;
      const fade = Math.sin(Math.min(1, q.life / q.max) * Math.PI);
      if (q.kind === 'firefly') {
        const glow = 0.5 + Math.sin(time * 6 + q.phase) * 0.4;
        ctx.fillStyle = `rgba(220, 255, 120, ${0.85 * fade * glow})`;
        ctx.beginPath();
        ctx.arc(q.x, q.y, q.size, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = `rgba(220, 255, 120, ${0.18 * fade})`;
        ctx.beginPath();
        ctx.arc(q.x, q.y, q.size * 4, 0, Math.PI * 2);
        ctx.fill();
      } else {
        ctx.fillStyle = `rgba(255, 250, 220, ${0.5 * fade})`;
        ctx.beginPath();
        ctx.arc(q.x, q.y, q.size * 0.8, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  function drawLighting(ctx, state, camX, camY, cw, ch, time) {
    // Drifting cloud shadows: a few soft dark ellipses moving slowly across the land
    ctx.save();
    for (let i = 0; i < 4; i += 1) {
      const speed = 14 + i * 5;
      const cx = ((time * speed + i * 900) % (WORLD.width + 1200)) - 600;
      const cy = ((i * 730 + time * 4) % WORLD.height);
      const g3 = ctx.createRadialGradient(cx, cy, 40, cx, cy, 260 + i * 40);
      g3.addColorStop(0, 'rgba(12, 20, 34, 0.16)');
      g3.addColorStop(1, 'rgba(12, 20, 34, 0)');
      ctx.fillStyle = g3;
      ctx.beginPath();
      ctx.ellipse(cx, cy, 280 + i * 30, 170 + i * 20, 0.3, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();

    // Sky tint: the world is dark before the beacons and warms as each one lights. A mid-quest
    // storm (after the third beacon) rolls over for a while, then clears.
    const lit = state.quest.litCount;
    const storm = state.storm > 0 ? Math.min(1, state.storm) : 0;
    const dark = state.quest.started ? Math.max(0, 0.34 - lit * 0.055) + storm * 0.22 : 0;
    if (dark > 0.005) {
      ctx.fillStyle = `rgba(16, 22, 48, ${dark})`;
      ctx.fillRect(camX, camY, cw, ch);
    }
    if (storm > 0.01) {
      // rain: slanted streaks over the view
      ctx.strokeStyle = `rgba(190, 210, 235, ${0.18 * storm})`;
      ctx.lineWidth = 1;
      const t = state.time;
      for (let i = 0; i < 90; i += 1) {
        const rx = camX + ((i * 137 + t * 260) % cw);
        const ry = camY + ((i * 91 + t * 520) % ch);
        ctx.beginPath();
        ctx.moveTo(rx, ry);
        ctx.lineTo(rx - 4, ry + 14);
        ctx.stroke();
      }
    }

    // A soft dusk vignette: dark at screen corners, warm around the player and lit beacons.
    ctx.save();
    const px = state.player.x;
    const py = state.player.y;
    const grad = ctx.createRadialGradient(px, py, 120, px, py, Math.max(cw, ch) * 0.72);
    grad.addColorStop(0, 'rgba(20, 26, 48, 0)');
    grad.addColorStop(0.55, 'rgba(20, 26, 48, 0.10)');
    grad.addColorStop(1, 'rgba(14, 18, 38, 0.42)');
    ctx.fillStyle = grad;
    ctx.fillRect(camX, camY, cw, ch);

    // warm lantern pool
    const lx = state.player.vehicle ? px : px + (state.player.facing === 'left' ? -12 : state.player.facing === 'right' ? 12 : 0);
    const ly = py + (state.player.facing === 'up' ? -6 : 4);
    const glow = ctx.createRadialGradient(lx, ly, 4, lx, ly, 190);
    glow.addColorStop(0, 'rgba(255, 214, 120, 0.24)');
    glow.addColorStop(0.4, 'rgba(255, 190, 90, 0.10)');
    glow.addColorStop(1, 'rgba(255, 190, 90, 0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(lx, ly, 190, 0, Math.PI * 2);
    ctx.fill();

    // warm glow around each lit beacon near the camera
    for (const l of state.landmarks) {
      if (!l.lit) continue;
      if (l.x < camX - 260 || l.x > camX + cw + 260 || l.y < camY - 260 || l.y > camY + ch + 260) continue;
      const g2 = ctx.createRadialGradient(l.x, l.y, 10, l.x, l.y, 240);
      g2.addColorStop(0, 'rgba(255, 190, 90, 0.30)');
      g2.addColorStop(1, 'rgba(255, 190, 90, 0)');
      ctx.fillStyle = g2;
      ctx.beginPath();
      ctx.arc(l.x, l.y, 240, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  function drawPrompt(ctx, world, time) {
    const p = world.state.player;
    let label = null;
    if (p.vehicle) {
      label = 'E  Leave ' + p.vehicle.name;
    } else {
      // nearest beacon
      const target = world.currentTarget();
      if (target && Math.hypot(target.x - p.x, target.y - p.y) < 130) label = 'E  Light the beacon';
      else {
        for (const n of world.state.npcs) {
          if (Math.hypot(n.x - p.x, n.y - p.y) < PLAYER.interactRadius + 10) { label = 'E  Talk to ' + n.name; break; }
        }
        if (!label) {
          for (const v of world.state.vehicles) {
            if (Math.hypot(v.x - p.x, v.y - p.y) < PLAYER.interactRadius + 14) { label = 'E  Ride ' + v.name; break; }
          }
        }
      }
    }
    if (!label) return;
    ctx.save();
    ctx.font = '600 13px system-ui, sans-serif';
    ctx.textAlign = 'center';
    const w = ctx.measureText(label).width + 20;
    const y = p.y - 42 + Math.sin(time * 4) * 2;
    ctx.fillStyle = 'rgba(18, 22, 34, 0.88)';
    ctx.beginPath();
    ctx.roundRect(p.x - w / 2, y - 15, w, 24, 8);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255, 220, 150, 0.6)';
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.fillStyle = '#ffd166';
    ctx.fillText(label, p.x, y + 2);
    ctx.restore();
  }

  return { resize, updateCamera, draw, view, get camera() { return camera; }, bump() { shake = 1; } };
}
