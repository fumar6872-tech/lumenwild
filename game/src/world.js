// The simulation of Lumenwild with no drawing and no browser in it: the decoded tile grid,
// walkability, landmarks, vehicles, NPCs, animals, and the beacon quest chain.
// step(dt) advances one fixed step and returns the events of that step as bit flags.
import { ANIMALS, BEACON_IDS, LANDMARKS, NPC_DEFS, PLAYER, SPAWN, T, TERRAIN_INFO, TILE, VEHICLES, WORLD } from './config.js';
import { MAP } from './mapdata.js';
import { createRandom } from './random.js';
import { createLife } from './life.js';

/**
 * Each villager's daily round: the points they walk between. The first stop is home; they
 * linger, then move on. These are hand-placed on walkable ground near their landmarks.
 */
const NPC_ROUTES = {
  elder: [{ x: 1800, y: 1425 }, { x: 1866, y: 1470 }, { x: 1930, y: 1430 }, { x: 1830, y: 1520 }],
  fox: [{ x: 2252, y: 1328 }, { x: 2340, y: 1290 }, { x: 2420, y: 1330 }, { x: 2300, y: 1380 }],
  fisher: [{ x: 2110, y: 1240 }, { x: 2160, y: 1180 }, { x: 2090, y: 1160 }, { x: 2040, y: 1220 }],
  smith: [{ x: 1950, y: 1430 }, { x: 2020, y: 1400 }, { x: 1960, y: 1500 }, { x: 1880, y: 1480 }],
  keeper: [{ x: 2985, y: 1760 }, { x: 3040, y: 1700 }, { x: 3100, y: 1760 }, { x: 3020, y: 1820 }],
  scout: [{ x: 2800, y: 640 }, { x: 2860, y: 600 }, { x: 2900, y: 680 }, { x: 2840, y: 720 }],
};

/**
 * Dialogue arcs: what each villager says before the quest, while it runs, and once all the
 * beacons burn. Keyed by npc id and quest stage (0 = not started, 1..4 = beacons lit, 5 = done).
 */
const NPC_LINES = {
  elder: [
    'The Long Dark fell on Lumenwild. Light the five beacons and the wild will breathe again.',
    'One lamp burns. The windmill turns - follow the road east, keeper.',
    'Two lamps. Sunmere Bridge is next, where the lake narrows.',
    'Three lamps. The harbor waits beyond the water. Take the skiff if the road is long.',
    'Four lamps. Only Skyspire Watch is dark. Climb the ridge and finish it.',
    'All five burn. Look - the village is waking. You did this, keeper.',
  ],
  fox: [
    'The bridge is the only dry road across Sunmere. A boat helps on the water.',
    'A lamp lit at the shrine? I felt the ground warm under my boots.',
    'This bridge was a beacon once. The old keepers hung lanterns from the rails.',
    'Two lamps and a bridge to go. The harbor lighthouse will guide the boats home.',
    'Only the watchtower left. Roan knows the ridge paths better than I do.',
    'The bridge lamps are lit again. Every cart on the road can see its way now.',
  ],
  fisher: [
    'Take the skiff Marigold if you like. She floats where your boots cannot.',
    'Marigold sits by the pier north of the square. Mind the reeds.',
    'With the windmill turning, the lake fish come up to the surface again.',
    'I saw the bridge lamps from the water this morning. Strange, lovely light.',
    'The lighthouse beam crosses the lake at night now. Sailors will find us again.',
    'Ducks on the lake, gulls over the pier. The harbor is alive.',
  ],
  smith: [
    'Old Bellow waits by the square. She is quick on the road.',
    'The cart runs best on the stoned road. Off-road she is heavy as a wet sack.',
    'Hauling timber for the shrine - the beacon fires need good dry wood.',
    'The bridge is passable, but the cart will not cross the lake. Take the boat.',
    'One more beacon and I can put the forge out for the night.',
    'The forge is cold, the village is warm. Best trade I ever made.',
  ],
  keeper: [
    'Mind the tide line, the sand is softer than it looks.',
    'A lamp on the shrine? I can see the glow from my tower window.',
    'The windmill sails catch the light now. It is like a second sun.',
    'The bridge lamps are burning - boats will follow the shore again.',
    'I have trimmed the wick. Come up the stairs and light it with me.',
    'The beam sweeps the whole coast. Every ship will find the harbor.',
  ],
  scout: [
    'The tower is up the ridge. Follow the stone steps north.',
    'The shrine glow reaches even up here. The ridge folk are talking about it.',
    'I watched the windmill turn from the ridge all morning. Good sign.',
    'The bridge is lit. Half the world is warm again.',
    'The lighthouse beam crosses the lake - one last climb, keeper.',
    'The flag flies over Skyspire again, and the birds have come back.',
  ],
};

/** A short story beat shown when each beacon is lit: who kept it, and what returns. */
const BEACON_STORIES = {
  shrine: { keeper: 'Sister Wren of the Shrine', beat: 'Emberfall burns again. The Mosswood shrine flowers open in the night.' },
  windmill: { keeper: 'Miller Halda\'s grandmother', beat: 'The Windmill of Tides turns. Grain dust drifts over Golden Fields.' },
  bridge: { keeper: 'Tamsin, Bridge Guard', beat: 'Lanterns relight along Sunmere Bridge. Boats follow the rails home.' },
  lighthouse: { keeper: 'Old Bram, Dockhand', beat: 'The Harbor Lighthouse beam sweeps the coast. Ships find Lumenleaf again.' },
  tower: { keeper: 'Roan, Ridge Scout', beat: 'The Skyspire flag rises. Birds return to the ridge in great flocks.' },
};

/** The world visibly wakes as each beacon lights: lanterns along the paths come on. */
const PATH_LANTERNS = [
  { x: 1900, y: 1360, litAt: 1 }, { x: 2060, y: 1300, litAt: 1 }, { x: 2200, y: 1270, litAt: 2 },
  { x: 2400, y: 1240, litAt: 3 }, { x: 2600, y: 1240, litAt: 3 }, { x: 2800, y: 1600, litAt: 4 },
  { x: 2960, y: 1700, litAt: 4 }, { x: 2820, y: 800, litAt: 5 }, { x: 2860, y: 600, litAt: 5 },
];

export const EVENT_BEACON = 1;
export const EVENT_ENTER_VEHICLE = 2;
export const EVENT_EXIT_VEHICLE = 4;
export const EVENT_TALK = 8;
export const EVENT_QUEST_DONE = 16;
export const EVENT_QUEST_START = 32;
export const EVENT_NOTE = 64;
export const EVENT_BLOCKED = 128;

/** Terrain codes the player can walk on. Water is only for the boat; rock never. */
const WALKABLE = new Set([T.GRASS, T.FOREST, T.SAND, T.FIELD, T.ROAD, T.PLAZA, T.BRIDGE, T.FARM]);

/** Buildings placed by hand in Lumenleaf and around the landmarks: drawn, collided with, never walked through. */
export const BUILDINGS = [
  // Lumenleaf square (plaza x 1640..2100, y 1290..1500)
  { id: 'townhall', kind: 'townhall', x: 1800, y: 1310, w: 120, h: 92, label: 'Town Hall' },
  { id: 'house1', kind: 'house', x: 1672, y: 1345, w: 80, h: 68, roof: '#b5533c', label: 'Mosswood Cottage' },
  { id: 'house2', kind: 'house', x: 1672, y: 1440, w: 80, h: 64, roof: '#3d6e8f', label: 'Kiln House' },
  { id: 'house3', kind: 'house', x: 2012, y: 1345, w: 80, h: 68, roof: '#8a4f7d', label: 'Baker\'s Rest' },
  { id: 'house4', kind: 'house', x: 2012, y: 1440, w: 80, h: 64, roof: '#4f7a4a', label: 'Tanner\'s End' },
  { id: 'market', kind: 'stall', x: 1900, y: 1462, w: 70, h: 40, roof: '#d08b2c', label: 'Square Market' },
  { id: 'well', kind: 'well', x: 1818, y: 1490, w: 34, h: 34, label: 'Village Well' },
  // Harbor huts (beach, south-east)
  { id: 'harbor1', kind: 'house', x: 2900, y: 1830, w: 76, h: 60, roof: '#c26b3a', label: 'Net Loft' },
  { id: 'harbor2', kind: 'house', x: 3220, y: 1740, w: 76, h: 60, roof: '#7a5a3c', label: 'Tidewatch Hut' },
  // Fields / farm
  { id: 'barn', kind: 'barn', x: 1040, y: 470, w: 84, h: 66, roof: '#a3413a', label: 'Windmill Barn' },
  { id: 'farmhouse', kind: 'house', x: 1290, y: 470, w: 76, h: 62, roof: '#b0793c', label: 'Mill House' },
  // Forest
  { id: 'cabin', kind: 'house', x: 430, y: 545, w: 72, h: 58, roof: '#5a6e4a', label: 'Woodcutter\'s Cabin' },
  // Ridge
  { id: 'towerbase', kind: 'towerbase', x: 2860, y: 440, w: 96, h: 96, label: 'Skyspire Watch' },
  // Lighthouse base
  { id: 'lighthousebase', kind: 'lighthousebase', x: 3060, y: 1800, w: 110, h: 96, label: 'Harbor Lighthouse' },
  // Shrine base
  { id: 'shrinebase', kind: 'shrinebase', x: 520, y: 440, w: 100, h: 90, label: 'Emberfall Shrine' },
  // Windmill base
  { id: 'windmillbase', kind: 'windmillbase', x: 1180, y: 560, w: 88, h: 88, label: 'Windmill of Tides' },
];

export function decodeMap() {
  const grid = new Uint8Array(MAP.cols * MAP.rows);
  for (let y = 0; y < MAP.rows; y += 1) {
    let x = 0;
    for (const run of MAP.data[y].split(',')) {
      const sep = run.indexOf(':');
      const code = Number(run.slice(0, sep));
      const count = Number(run.slice(sep + 1));
      for (let i = 0; i < count && x < MAP.cols; i += 1) grid[y * MAP.cols + x + i] = code;
      x += count;
    }
  }
  return grid;
}

export function createWorld(seed) {
  const random = createRandom(seed);
  const grid = decodeMap();
  const cols = MAP.cols;
  const rows = MAP.rows;

  const state = {
    time: 0,
    terrainVersion: 0,
    player: {
      x: SPAWN.x, y: SPAWN.y, vx: 0, vy: 0, facing: 'down', moving: false, sprinting: false,
      animTime: 0, speed: 0, vehicle: null, talkTarget: null, bump: 0,
      vehicleCooldown: 0,
    },
    landmarks: LANDMARKS.map((l) => ({ ...l, lit: false })),
    quest: {
      started: false, completed: false, litCount: 0, currentIndex: 0,
      order: BEACON_IDS.slice(), messages: [], lastMessageTime: -99,
    },
    vehicles: [
      { id: 'boat', kind: 'boat', name: VEHICLES.boat.name, x: VEHICLES.boat.x, y: VEHICLES.boat.y, angle: -0.3, occupied: false, bob: 0, vx: 0, vy: 0 },
      { id: 'cart', kind: 'cart', name: VEHICLES.cart.name, x: VEHICLES.cart.x, y: VEHICLES.cart.y, angle: 0, occupied: false, bob: 0, vx: 0, vy: 0 },
    ],
    npcs: NPC_DEFS.map((n) => ({ ...n, homeX: n.x, homeY: n.y, phase: random() * Math.PI * 2, facing: 'down', said: false, route: NPC_ROUTES[n.id] ?? null, routeIndex: 0, linger: 1 + random() * 3, walkPhase: 0, walking: false })),
    animals: [],
    particles: [],
    events: 0,
    stats: { steps: 0, distance: 0, beaconsLit: 0 },
    lanterns: PATH_LANTERNS.map((l) => ({ ...l, lit: false })),
    storyBeats: [],
    // a dusk storm rolls over after the third beacon (stakes), then clears
    storm: 0, stormTriggered: false,
  };
  let life = null;

  // ---- animals -------------------------------------------------------------
  function spawnAnimals() {
    const kinds = [];
    for (const a of ANIMALS) for (let i = 0; i < a.count; i += 1) kinds.push(a.kind);
    for (const kind of kinds) {
      // pick a random walkable spot, retry a few times
      for (let attempt = 0; attempt < 60; attempt += 1) {
        const x = 80 + random() * (WORLD.width - 160);
        const y = 80 + random() * (WORLD.height - 160);
        const code = terrainAt(x, y);
        const ok = kind === 'gull' ? (code === T.SAND || code === T.WATER || code === T.GRASS) : WALKABLE.has(code) && code !== T.PLAZA && code !== T.ROAD;
        if (!ok) continue;
        state.animals.push({
          kind, x, y, angle: random() * Math.PI * 2, speed: kind === 'gull' ? 60 : kind === 'deer' ? 55 : 40,
          timer: random() * 3, state: 'idle', facing: 1, phase: random() * 10, homeX: x, homeY: y,
        });
        break;
      }
    }
  }

  // ---- terrain ---------------------------------------------------------------
  function tileAt(x, y) {
    const tx = Math.floor(x / TILE);
    const ty = Math.floor(y / TILE);
    if (tx < 0 || ty < 0 || tx >= cols || ty >= rows) return T.ROCK;
    return grid[ty * cols + tx];
  }
  function terrainAt(x, y) { return tileAt(x, y); }
  function terrainName(x, y) { return (TERRAIN_INFO[terrainAt(x, y)] || TERRAIN_INFO[T.GRASS]).name; }
  function isWalkable(x, y, mode) {
    const code = tileAt(x, y);
    if (mode === 'boat') return code === T.WATER;
    return WALKABLE.has(code);
  }
  let obstacleCheck = null;
  function setObstacleCheck(fn) { obstacleCheck = fn; }
  function blockedByObstacle(x, y, radius) {
    return obstacleCheck !== null && obstacleCheck(x, y, radius);
  }
  function hitsBuilding(x, y, radius) {
    if (blockedByObstacle(x, y, radius)) return true;
    for (const b of BUILDINGS) {
      const cx = b.x + b.w / 2;
      const cy = b.y + b.h / 2;
      const hw = b.w / 2;
      const hh = b.h / 2;
      const dx = x - cx;
      const dy = y - cy;
      if (Math.abs(dx) < hw + radius && Math.abs(dy) < hh + radius) {
        // for round-ish bases use a tighter box on the footprint
        if (b.kind === 'well') return Math.hypot(dx, dy) < 15 + radius;
        return true;
      }
    }
    return false;
  }

  // ---- movement ------------------------------------------------------------------
  /**
   * Move an entity toward (dx, dy) with swept, per-axis sliding collision: the step is split so
   * no single move is longer than 6 px (no tunnelling at sprint or cart speed), and each axis is
   * tried separately so the mover slides along a wall instead of sticking. Returns the distance
   * actually travelled.
   */
  function moveEntity(entity, dx, dy, radius, mode) {
    const steps = Math.max(1, Math.ceil(Math.hypot(dx, dy) / 6));
    const sx = dx / steps;
    const sy = dy / steps;
    let moved = 0;
    for (let i = 0; i < steps; i += 1) {
      if (canOccupy(entity.x + sx, entity.y, mode, radius)) { entity.x += sx; moved += Math.abs(sx); }
      if (canOccupy(entity.x, entity.y + sy, mode, radius)) { entity.y += sy; moved += Math.abs(sy); }
    }
    return moved;
  }

  function canOccupy(x, y, mode, radius) {
    if (x < radius || y < radius || x > WORLD.width - radius || y > WORLD.height - radius) return false;
    if (!isWalkable(x, y, mode)) return false;
    if (mode === 'boat') {
      // a boat floats only on open water: no land, no bridge deck, no rocks breaking the surface
      const code = tileAt(x, y);
      if (code !== T.WATER) return false;
      // keep a hull's width off the bank so the bow never beaches itself on the tile grid
      for (const [ox, oy] of [[radius, 0], [-radius, 0], [0, radius], [0, -radius]]) {
        if (tileAt(x + ox, y + oy) !== T.WATER) return false;
      }
      return !blockedByObstacle(x, y, radius * 0.6);
    }
    if (hitsBuilding(x, y, radius)) return false;
    return true;
  }

  // ---- quest ----------------------------------------------------------------------
  function currentTarget() {
    if (state.quest.completed) return null;
    const id = state.quest.order[state.quest.currentIndex];
    return id ? state.landmarks.find((l) => l.id === id) : null;
  }

  function message(text, kind = 'info') {
    state.quest.messages.push({ text, kind, time: state.time });
    if (state.quest.messages.length > 5) state.quest.messages.shift();
    state.quest.lastMessageTime = state.time;
  }

  function startQuest() {
    if (state.quest.started) return 0;
    state.quest.started = true;
    message('Quest accepted: The Long Dark - light the 5 beacons of Lumenwild.', 'quest');
    return EVENT_QUEST_START;
  }

  /** Victory: villagers gather at the lit shrine and the sky turns to dawn. */
  function dawnGathering() {
    const shrine = state.landmarks.find((l) => l.id === 'shrine');
    if (!shrine) return;
    const spots = [[-80, 60], [-30, 90], [40, 84], [86, 50], [10, 120]];
    spots.forEach(([dx, dy], i) => {
      const x = shrine.x + dx;
      const y = shrine.y + dy;
      if (!isWalkable(x, y, 'foot')) return;
      state.npcs.push({
        id: `dawn${i}`, name: ['Mira', 'Joss', 'Pell', 'Anwyl', 'Rook'][i], role: 'Villager',
        x, y, homeX: x, homeY: y, phase: i * 1.7, facing: 'up', said: true, color: ['#c0392b', '#2e86c1', '#7f6a3a', '#16a085', '#8e44ad'][i],
        route: null, routeIndex: 0, linger: 999, walkPhase: 0, walking: false, dawn: true,
      });
    });
    state.dawn = true;
  }

  function lightBeacon(landmark) {
    if (!landmark || landmark.lit) return 0;
    // Beacons must be lit in order; the target is the next one.
    const target = currentTarget();
    if (landmark.id !== target?.id) {
      message(`${landmark.name} waits - light ${target ? target.name : 'the beacons'} first.`, 'info');
      return EVENT_NOTE;
    }
    landmark.lit = true;
    state.quest.litCount += 1;
    state.quest.currentIndex += 1;
    state.stats.beaconsLit += 1;
    const story = BEACON_STORIES[landmark.id];
    if (story) {
      state.lastDialogue = { speaker: story.keeper, role: 'Keeper\'s Memory', text: story.beat, time: state.time };
      state.storyBeats = state.storyBeats ?? [];
      state.storyBeats.push(story.beat);
    }
    // the village wakes: path lanterns come on one region at a time
    for (const l of state.lanterns) if (!l.lit && state.quest.litCount >= l.litAt) l.lit = true;
    if (life) life.setNight(1 - state.quest.litCount / BEACON_IDS.length);
    let events = EVENT_BEACON;
    if (state.quest.litCount >= BEACON_IDS.length) {
      state.quest.completed = true;
      events |= EVENT_QUEST_DONE;
      message('All five beacons burn! Lumenwild is awake again.', 'quest');
      dawnGathering();
    } else {
      const next = currentTarget();
      message(`Beacon lit: ${landmark.name}. (${state.quest.litCount}/5) Next: ${next.name}.`, 'quest');
    }
    return events;
  }

  /** Interact with the nearest thing: beacon, vehicle, NPC. */
  function interact() {
    const p = state.player;
    let events = 0;
    // vehicle first if very close
    if (p.vehicle) {
      const v = p.vehicle;
      // step off only onto dry, open ground beside the vehicle (never into water, trees or walls)
      const spot = findExitSpot(v);
      if (spot) {
        p.x = spot.x; p.y = spot.y;
        p.vehicle = null;
        v.occupied = false;
        v.vx = 0; v.vy = 0;
        p.vehicleCooldown = 0.4;
        events |= EVENT_EXIT_VEHICLE;
        message(`Left ${v.name}.`, 'info');
      } else {
        message(v.kind === 'boat' ? 'No shore close enough to step onto.' : 'No clear ground beside the cart here.', 'info');
        events |= EVENT_NOTE;
      }
      return events;
    }
    // nearest vehicle within reach
    let bestVehicle = null;
    let bestDist = PLAYER.interactRadius + 14;
    for (const v of state.vehicles) {
      const d = Math.hypot(v.x - p.x, v.y - p.y);
      if (d < bestDist) { bestDist = d; bestVehicle = v; }
    }
    // nearest landmark within reach
    let bestLandmark = null;
    let bestLandmarkDist = 130;
    for (const l of state.landmarks) {
      if (!l.beacon) continue;
      const d = Math.hypot(l.x - p.x, l.y - p.y);
      if (d < bestLandmarkDist) { bestLandmarkDist = d; bestLandmark = l; }
    }
    // nearest NPC
    let bestNpc = null;
    let bestNpcDist = PLAYER.interactRadius + 10;
    for (const n of state.npcs) {
      const d = Math.hypot(n.x - p.x, n.y - p.y);
      if (d < bestNpcDist) { bestNpcDist = d; bestNpc = n; }
    }
    // Priority: landmark beacon (if within 130) > NPC > vehicle
    if (bestLandmark && !bestLandmark.lit) {
      return lightBeacon(bestLandmark);
    }
    if (bestNpc) {
      p.talkTarget = bestNpc;
      bestNpc.said = true;
      const lines = NPC_LINES[bestNpc.id] ?? [bestNpc.line];
      const stage = Math.min(lines.length - 1, state.quest.completed ? 5 : state.quest.litCount);
      const line = lines[stage] ?? bestNpc.line;
      state.lastDialogue = { speaker: bestNpc.name, role: bestNpc.role, text: line, time: state.time };
      events |= EVENT_TALK;
      if (bestNpc.id === 'elder') events |= startQuest();
      if (bestNpc.id === 'fisher') message('The skiff "Marigold" floats at the pier north of the square.', 'info');
      if (bestNpc.id === 'smith') message('The cart "Old Bellow" is parked on the road east of the square.', 'info');
      return events;
    }
    if (bestVehicle) {
      const v = bestVehicle;
      // board only from arm's reach, and only if the vehicle sits where it belongs
      if (Math.hypot(v.x - p.x, v.y - p.y) > PLAYER.interactRadius + 14) return events;
      if (v.kind === 'boat' && tileAt(v.x, v.y) !== T.WATER) {
        message('The skiff is beached - push it to open water first.', 'info');
        return EVENT_NOTE;
      }
      if (v.kind === 'cart' && !isWalkable(v.x, v.y, 'cart')) {
        message('The cart is stuck off the road.', 'info');
        return EVENT_NOTE;
      }
      p.vehicle = v;
      v.occupied = true;
      v.vx = 0; v.vy = 0;
      p.x = v.x; p.y = v.y;
      p.vehicleCooldown = 0.3;
      events |= EVENT_ENTER_VEHICLE;
      message(`Boarded ${v.name}. Steer with WASD, press E to step off.`, 'quest');
      return events;
    }
    return events;
  }

  /** A walkable tile next to a vehicle (for stepping off the boat or cart). */
  function findExitSpot(v) {
    for (let r = 34; r <= 90; r += 10) {
      for (let a = 0; a < 8; a += 1) {
        const ang = (a / 8) * Math.PI * 2;
        const x = v.x + Math.cos(ang) * r;
        const y = v.y + Math.sin(ang) * r;
        if (canOccupy(x, y, 'foot', PLAYER.radius)) return { x, y };
      }
    }
    return null;
  }

  function step(dt, input) {
    // input: { dx, dy, sprint, interact, primary }
    state.time += dt;
    state.stats.steps += 1;
    let events = 0;
    const p = state.player;
    if (p.vehicleCooldown > 0) p.vehicleCooldown = Math.max(0, p.vehicleCooldown - dt);

    if (input?.interact && p.vehicleCooldown <= 0) {
      events |= interact();
    }

    // movement
    let dx = input?.dx ?? 0;
    let dy = input?.dy ?? 0;
    const len = Math.hypot(dx, dy);
    if (len > 0) { dx /= len; dy /= len; }

    if (p.vehicle) {
      const v = p.vehicle;
      const isBoat = v.kind === 'boat';
      const radius = isBoat ? 24 : 26;
      const prevX = v.x, prevY = v.y;
      if (isBoat) {
        // the skiff: direct steering, slower near the bank, blocked by land, rocks and the bridge
        const nearShore = tileAt(v.x + Math.cos(v.angle) * 60, v.y + Math.sin(v.angle) * 60) !== T.WATER;
        const speed = PLAYER.boatSpeed * (nearShore ? 0.55 : 1);
        moveEntity(v, dx * speed * dt, dy * speed * dt, radius, 'boat');
        if (len > 0) { v.angle = Math.atan2(dy, dx); v.bob += dt * 3; }
        p.speed = len > 0 ? speed : 0;
      } else {
        // the cart: it has weight. It accelerates toward the wanted direction, brakes when
        // released, carries momentum, and runs faster on roads than on grass or sand.
        const here = tileAt(v.x, v.y);
        const onRoad = here === T.ROAD || here === T.PLAZA || here === T.BRIDGE;
        const top = PLAYER.cartSpeed * (onRoad ? 1 : here === T.SAND ? 0.62 : 0.78);
        if (len > 0) {
          v.vx += (dx * top - v.vx) * Math.min(1, dt * 2.6);
          v.vy += (dy * top - v.vy) * Math.min(1, dt * 2.6);
        } else {
          v.vx *= Math.max(0, 1 - dt * 3.2);
          v.vy *= Math.max(0, 1 - dt * 3.2);
        }
        const cartSpeed = Math.hypot(v.vx, v.vy);
        moveEntity(v, v.vx * dt, v.vy * dt, radius, 'cart');
        if (cartSpeed > 4) v.angle = Math.atan2(v.vy, v.vx);
        p.speed = cartSpeed;
      }
      const travelled = Math.hypot(v.x - prevX, v.y - prevY);
      p.x = v.x; p.y = v.y;
      p.moving = travelled > 0.05;
      p.animTime += dt;
      state.stats.distance += travelled;
      // bump feedback: wanted to move but could not, so the wheels/bow stop hard
      const wanted = Math.hypot(dx, dy) * dt * (isBoat ? PLAYER.boatSpeed : PLAYER.cartSpeed);
      if (len > 0 && travelled < wanted * 0.35) {
        if (v.kind === 'cart') { v.vx *= 0.2; v.vy *= 0.2; }
        p.bump = 1;
        events |= EVENT_BLOCKED;
      } else if (p.bump) p.bump = Math.max(0, p.bump - dt * 4);
      if (len > 0) {
        if (Math.abs(dx) > Math.abs(dy)) p.facing = dx > 0 ? ('right') : ('left');
        else p.facing = dy > 0 ? 'down' : 'up';
      }
    } else {
      const sprinting = Boolean(input?.sprint) && len > 0;
      const speed = sprinting ? PLAYER.sprint : PLAYER.speed;
      const prevX = p.x, prevY = p.y;
      if (len > 0) {
        const moved = moveEntity(p, dx * speed * dt, dy * speed * dt, PLAYER.radius, 'foot');
        state.stats.distance += moved;
        if (Math.abs(dx) > Math.abs(dy)) p.facing = dx > 0 ? 'right' : 'left';
        else if (Math.abs(dy) > 0) p.facing = dy > 0 ? 'down' : 'up';
        p.moving = true;
        p.animTime += dt * (sprinting ? 1.5 : 1);
        p.speed = speed;
        p.sprinting = sprinting;
        // walked into a wall/tree/house: a small bump, no sliding stutter
        const wanted = speed * dt;
        if (moved < wanted * 0.3) { p.bump = 1; events |= EVENT_BLOCKED; }
        else if (p.bump) p.bump = Math.max(0, p.bump - dt * 4);
      } else {
        p.moving = false;
        p.speed = 0;
        p.animTime = 0;
      }
      if (Math.hypot(p.x - prevX, p.y - prevY) < 0.01 && len > 0) p.moving = false;
    }

    // NPCs are solid to the player (soft push), and turn to face someone nearby
    for (const n of state.npcs) {
      const d = Math.hypot(n.x - p.x, n.y - p.y);
      const minD = PLAYER.radius + 12;
      if (d < minD && d > 0.001) {
        const push = (minD - d);
        const nx = p.x + ((p.x - n.x) / d) * push;
        const ny = p.y + ((p.y - n.y) / d) * push;
        if (canOccupy(nx, ny, p.vehicle ? 'boat' : 'foot', PLAYER.radius)) { p.x = nx; p.y = ny; if (p.vehicle) { p.vehicle.x = nx; p.vehicle.y = ny; } }
      }
      n.near = d < 160;
      // daily routine: linger at a stop, then walk to the next one
      n.walking = false;
      if (n.route && !n.near) {
        const target = n.route[n.routeIndex % n.route.length];
        const dist = Math.hypot(target.x - n.x, target.y - n.y);
        if (n.linger > 0) {
          n.linger -= dt;
        } else if (dist > 6) {
          const step = Math.min(dist, n.walkSpeed * dt);
          const nx = n.x + ((target.x - n.x) / dist) * step;
          const ny = n.y + ((target.y - n.y) / dist) * step;
          if (canOccupy(nx, ny, 'foot', 10) && Math.abs(nx - p.x) + Math.abs(ny - p.y) > 20) {
            n.x = nx; n.y = ny;
            n.walking = true;
            n.walkPhase += dt * 7;
            if (Math.abs(target.x - n.x) > Math.abs(target.y - n.y)) n.facing = target.x > n.x ? 'right' : 'left';
            else n.facing = target.y > n.y ? 'down' : 'up';
          } else {
            n.linger = 0.5;
          }
        } else {
          n.routeIndex += 1;
          n.linger = 2.5 + random() * 4;
        }
      }
      if (d < 160 && !n.walking) {
        if (Math.abs(p.x - n.x) > Math.abs(p.y - n.y)) n.facing = p.x > n.x ? 'right' : 'left';
        else n.facing = p.y > n.y ? 'down' : 'up';
      }
    }

    // Animals wander
    for (const a of state.animals) {
      a.phase += dt;
      const d = Math.hypot(a.x - p.x, a.y - p.y);
      if (d < 90 && a.kind !== 'gull') {
        // shy: turn away
        a.angle = Math.atan2(a.y - p.y, a.x - p.x);
        a.speed = a.kind === 'deer' ? 110 : 85;
      } else if (a.timer <= 0) {
        a.timer = 1.5 + random() * 3.5;
        a.angle += (random() - 0.5) * 2.4;
        a.speed = random() < 0.25 ? 0 : (a.kind === 'gull' ? 55 : a.kind === 'deer' ? 50 : 38);
      } else {
        a.timer -= dt;
        if (a.speed > 50) a.speed = Math.max(a.speed - dt * 60, 45);
      }
      if (a.speed > 0) {
        const nx = a.x + Math.cos(a.angle) * a.speed * dt;
        const ny = a.y + Math.sin(a.angle) * a.speed * dt;
        const code = tileAt(nx, ny);
        const ok = a.kind === 'gull' ? (code === T.SAND || code === T.WATER || code === T.GRASS) :
          WALKABLE.has(code) && code !== T.PLAZA && !hitsBuilding(nx, ny, 10);
        if (Math.hypot(nx - a.homeX, ny - a.homeY) > 320 || !ok) {
          a.angle += Math.PI * 0.7;
        } else {
          a.x = nx; a.y = ny;
        }
        a.facing = Math.cos(a.angle) >= 0 ? 1 : -1;
      }
    }

    // Ambient particles (fireflies, pollen, embers) seeded deterministically
    updateParticles(dt);
    // Living world: birds, butterflies, ducks, fish, sky tint
    if (life) life.update(dt, p.x, p.y);

    // The storm after the third beacon: darkens and rains for a while, then clears.
    if (state.quest.litCount >= 3 && !state.stormTriggered) {
      state.stormTriggered = true;
      state.storm = 0.01;
      message('A cold wind rises. The dark pushes back - keep going, keeper.', 'info');
    }
    if (state.storm > 0) {
      if (state.storm < 1 && state.quest.litCount < 5) state.storm = Math.min(1, state.storm + dt * 0.12);
      else state.storm = Math.max(0, state.storm - dt * 0.22);
    }

    state.events = events;
    return events;
  }

  // ---- particles --------------------------------------------------------------
  function updateParticles(dt) {
    // keep a fixed pool of ambient motes; re-seed ones far from the camera
    const p = state.player;
    if (state.particles.length === 0) {
      for (let i = 0; i < 70; i += 1) {
        state.particles.push({
          x: random() * WORLD.width, y: random() * WORLD.height,
          vx: (random() - 0.5) * 12, vy: -8 - random() * 14,
          life: random() * 6, max: 4 + random() * 5, kind: random() < 0.35 ? 'firefly' : 'pollen', size: 1 + random() * 2,
          phase: random() * 6.28,
        });
      }
    }
    for (const q of state.particles) {
      q.life += dt;
      q.phase += dt * 2;
      q.x += (q.vx + Math.sin(q.phase) * 8) * dt;
      q.y += q.vy * dt;
      if (q.life > q.max || Math.hypot(q.x - p.x, q.y - p.y) > 1400) {
        // respawn around the player, deterministic through the seeded random
        q.x = p.x + (random() - 0.5) * 1300;
        q.y = p.y + (random() - 0.5) * 900;
        q.life = 0;
        q.max = 4 + random() * 5;
        q.kind = random() < 0.35 ? 'firefly' : 'pollen';
      }
    }
  }

  spawnAnimals();
  life = createLife(state, tileAt, random);

  return {
    state, grid, cols, rows, random, life,
    tileAt, terrainAt, terrainName, isWalkable, hitsBuilding, canOccupy, setObstacleCheck,
    step, interact, lightBeacon, startQuest, currentTarget, message, moveEntity, findExitSpot,
  };
}
