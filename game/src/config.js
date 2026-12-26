// The shape of Lumenwild: world size, terrain types, landmarks, quest chain and every tuning
// number. The terrain itself is handcrafted in tools/mapgen.mjs and baked into mapdata.js so
// every run sees the same world.

export const WORLD = { width: 3600, height: 2400 };

export const STEP = 1 / 60;

/** Terrain codes stored per tile in the world grid. */
export const T = {
  GRASS: 0,
  FOREST: 1,
  WATER: 2,
  SAND: 3,
  ROCK: 4,
  FIELD: 5,
  ROAD: 6,
  PLAZA: 7,
  BRIDGE: 8,
  FARM: 9,
};

export const TILE = 40;

export const TERRAIN_INFO = {
  [T.GRASS]: { name: 'Meadow', walk: true, color: '#6aa84f' },
  [T.FOREST]: { name: 'Whisperwood', walk: true, color: '#3f7a3c' },
  [T.WATER]: { name: 'Sunmere Lake', walk: false, color: '#2a7fb8' },
  [T.SAND]: { name: 'Harbor Beach', walk: true, color: '#e2c98c' },
  [T.ROCK]: { name: 'Cragfoot Ridge', walk: false, color: '#7a7068' },
  [T.FIELD]: { name: 'Golden Fields', walk: true, color: '#c9b14a' },
  [T.ROAD]: { name: 'Stonepath Road', walk: true, color: '#b89d72' },
  [T.PLAZA]: { name: 'Lumenleaf Square', walk: true, color: '#c4b294' },
  [T.BRIDGE]: { name: 'Sunmere Bridge', walk: true, color: '#8f6a44' },
  [T.FARM]: { name: 'Windmill Farm', walk: true, color: '#a8b65a' },
};

export const PLAYER = {
  radius: 13,
  speed: 215,
  sprint: 335,
  interactRadius: 78,
  boatSpeed: 300,
  cartSpeed: 420,
};

export const SPAWN = { x: 1870, y: 1435 };

/** Every landmark: where it stands, its name, the region it belongs to and what it gives. */
export const LANDMARKS = [
  { id: 'shrine', name: 'Emberfall Shrine', region: 'Mosswood Shrine', x: 520, y: 440, beacon: true, kind: 'shrine' },
  { id: 'windmill', name: 'Windmill of Tides', region: 'Golden Fields', x: 1180, y: 560, beacon: true, kind: 'windmill' },
  { id: 'bridge', name: 'Sunmere Bridge', region: 'Sunmere Crossing', x: 2530, y: 1240, beacon: true, kind: 'bridge' },
  { id: 'lighthouse', name: 'Harbor Lighthouse', region: 'Harbor Coast', x: 3060, y: 1810, beacon: true, kind: 'lighthouse' },
  { id: 'tower', name: 'Skyspire Watch', region: 'Cragfoot Ridge', x: 2860, y: 440, beacon: true, kind: 'tower' },
  { id: 'village', name: 'Lumenleaf Village', region: 'Lumenleaf', x: 1870, y: 1395, beacon: false, kind: 'village' },
];

export const VEHICLES = {
  // the skiff floats at the pier north of the village square, on the lake edge
  boat: { x: 2160, y: 1120, name: 'Skiff "Marigold"' },
  cart: { x: 2120, y: 1385, name: 'Cart "Old Bellow"' },
};

/** The quest chain: light the five beacons, in this order. */
export const BEACON_IDS = ['shrine', 'windmill', 'bridge', 'lighthouse', 'tower'];

export const NPC_DEFS = [
  { id: 'elder', name: 'Elder Marrow', role: 'Keeper of the Lamps', x: 1800, y: 1425, color: '#8e44ad', line: 'The dark has grown long. Light the five beacons and Lumenwild will breathe again.' },
  { id: 'fox', name: 'Tamsin', role: 'Bridge Guard', x: 2252, y: 1328, color: '#c0392b', line: 'The bridge is the only dry road across Sunmere. A boat helps on the water.' },
  { id: 'fisher', name: 'Old Bram', role: 'Dockhand', x: 2110, y: 1240, color: '#2e86c1', line: 'Take the skiff Marigold if you like. She floats where your boots cannot.' },
  { id: 'smith', name: 'Halda', role: 'Cartwright', x: 1950, y: 1430, color: '#7f6a3a', line: 'Old Bellow waits by the square. She is quick on the road.' },
  { id: 'keeper', name: 'Sister Wren', role: 'Lighthouse Keeper', x: 2985, y: 1760, color: '#16a085', line: 'Mind the tide line, the sand is softer than it looks.' },
  { id: 'scout', name: 'Roan', role: 'Ridge Scout', x: 2800, y: 640, color: '#d35400', line: 'The tower is up the ridge. Follow the stone steps north.' },
];

export const ANIMALS = [
  { kind: 'deer', count: 10 },
  { kind: 'fox', count: 6 },
  { kind: 'gull', count: 8 },
  { kind: 'sheep', count: 8 },
];

export const PALETTE = {
  uiBg: 'rgba(18, 22, 34, 0.86)',
  uiPanel: 'rgba(18, 22, 34, 0.80)',
  uiBorder: 'rgba(255, 236, 190, 0.30)',
  text: '#f7f3e8',
  gold: '#ffd166',
  ember: '#ff8a3d',
  teal: '#4fd1c5',
  dim: '#a9b4c7',
  good: '#7ee081',
};

export const FONT = 'system-ui, "Segoe UI", Roboto, Helvetica, Arial, sans-serif';
