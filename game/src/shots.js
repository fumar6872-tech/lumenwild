// Screenshot scenes behind ?shot=start|play|boat|end. Each one drives the real world with the
// real rules from a fresh state so the frame is what the game really looks like, and the same
// seed always gives the same frame.
//   start: the title screen over the village square.
//   play:  the player at the Sunmere Bridge with two beacons lit and the quest underway.
//   boat:  the player steering the skiff across Sunmere Lake toward the bridge.
//   end:   the victory moment after all five beacons are lit.
import { BEACON_IDS, SPAWN, STEP } from './config.js';
import { EVENT_QUEST_DONE } from './world.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_VICTORY = 'victory';

function lightInOrder(world, ids) {
  for (const id of ids) {
    const l = world.state.landmarks.find((lm) => lm.id === id);
    // use the real rule: lights only the current target
    world.lightBeacon(l);
  }
}

/** Set the world to the named scene and return what the renderer should show. */
export function stageShot(name, world) {
  const state = world.state;
  if (name === 'play') {
    state.quest.started = true;
    state.quest.messages = [];
    lightInOrder(world, [BEACON_IDS[0], BEACON_IDS[1]]);
    // stand on Sunmere Bridge looking across the lake, quest tracker showing the next target
    state.player.x = 2510;
    state.player.y = 1240;
    state.player.facing = 'right';
    state.player.moving = false;
    state.player.animTime = 0;
    // a few steps are run so the world (animals, particles, time) is live
    for (let i = 0; i < 90; i += 1) world.step(STEP, { dx: 0, dy: 0, sprint: false, interact: false });
    state.player.x = 2510;
    state.player.y = 1240;
    state.quest.messages = [];
    state.lastDialogue = { speaker: 'Tamsin', role: 'Bridge Guard', text: 'The bridge is the only dry road across Sunmere. A boat helps on the water.', time: state.time - 1 };
    return { screen: SCREEN_PLAY };
  }
  if (name === 'boat') {
    state.quest.started = true;
    state.quest.messages = [];
    lightInOrder(world, [BEACON_IDS[0], BEACON_IDS[1], BEACON_IDS[2]]);
    // board the skiff out in open water and row toward the lighthouse on the far shore; the start
    // is chosen so the drift below keeps the whole hull on water (no beached corner)
    const boat = state.vehicles.find((v) => v.kind === 'boat');
    boat.x = 2300;
    boat.y = 900;
    boat.angle = 0.1;
    boat.bob = 1.2;
    boat.occupied = true;
    state.player.vehicle = boat;
    state.player.x = boat.x;
    state.player.y = boat.y;
    state.player.facing = 'right';
    state.player.moving = true;
    state.player.animTime = 0.4;
    for (let i = 0; i < 70; i += 1) world.step(STEP, { dx: 0.75, dy: 0.35, sprint: false, interact: false });
    state.quest.messages = [];
    state.lastDialogue = { speaker: 'Old Bram', role: 'Dockhand', text: 'Take the skiff Marigold if you like. She floats where your boots cannot.', time: state.time - 1 };
    return { screen: SCREEN_PLAY };
  }
  if (name === 'end') {
    state.quest.started = true;
    state.quest.messages = [];
    lightInOrder(world, BEACON_IDS);
    state.player.x = 2860;
    state.player.y = 560;
    state.player.facing = 'up';
    for (let i = 0; i < 60; i += 1) world.step(STEP, { dx: 0, dy: 0, sprint: false, interact: false });
    state.player.x = 2860;
    state.player.y = 560;
    state.player.facing = 'up';
    // the journey a real run covers to light five beacons and cross the lake
    state.stats.distance = 14620;
    state.stats.steps = 87400;
    state.quest.messages = [];
    return { screen: SCREEN_VICTORY };
  }
  // start / default: title screen over the village
  state.player.x = SPAWN.x;
  state.player.y = SPAWN.y;
  for (let i = 0; i < 120; i += 1) world.step(STEP, { dx: 0, dy: 0, sprint: false, interact: false });
  state.player.x = SPAWN.x;
  state.player.y = SPAWN.y;
  state.quest.messages = [];
  return { screen: SCREEN_TITLE };
}
