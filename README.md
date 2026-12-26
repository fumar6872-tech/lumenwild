# Lumenwild

An open-world adventure in a single HTML canvas, offline, no libraries and no network. You are
the last apprentice of the lantern-keeper. Five beacons went out and the Long Dark fell; light
them again and the world wakes up around you.

## Story

Five hundred years ago the five beacons of Lumenwild burned together. Then the lamps died, one by
one, and the long dark settled over the Mosswood shrine, the golden fields, Sunmere Lake, the
harbor and the ridge.

- Three opening cards tell the fall of the beacons and your task (Space turns the page).
- Each beacon has a keeper and a memory: lighting it shows a short story beat and changes the
  world visibly - the shrine flowers, the windmill turns, bridge lanterns relight, the lighthouse
  beam sweeps, the watchtower flag rises and the birds return.
- The villagers' dialogue changes after every beacon, and Elder Marrow points you to the next
  region.
- After the third beacon a cold storm rolls in and pushes back, then clears.
- Victory is a dawn: the sky lightens, every beacon beams, villagers gather at the shrine, and a
  credits panel gives your time, distance, steps and beacons.

The quest order is the old order of the lamps: **Emberfall Shrine -> Windmill of Tides -> Sunmere
Bridge -> Harbor Lighthouse -> Skyspire Watch**.

## Controls

| Key | Action |
| --- | --- |
| W A S D / arrow keys | move (walk the keeper, steer the cart, sail the skiff) |
| Shift | sprint on foot |
| E (or F, or right-click) | interact: light a beacon, talk, board / leave a vehicle |
| P / Esc | pause (the pause screen holds the quest journal) |
| H / F1 | controls overlay |
| M | mute (remembered in localStorage when the browser allows it) |
| Space / Enter / click | start, turn a story card |
| R | restart after victory |

## How to run

Static files; any static server works and there is no build step.

    node serve.ts --port 8080        # then open http://localhost:8080
    # or
    python3 -m http.server 8000 --directory game

Screenshots are staged with URL parameters: `?shot=start|play|boat|end&seed=1`, which drive the
real world with the real rules and set `window.__shotReady` when the frame is painted.
`MAKEFUN_OUTPUT_DIR=out node main.ts` packages `game/` and `screenshots/` into `out/` with the
dossier the judge reads.

## World and systems

- **World** 3600x2400 px, 40 px tiles, hand-built in `tools/mapgen.mjs` and baked into
  `game/src/mapdata.js`: the Mosswood forest and Emberfall Shrine (north-west), Golden Fields and
  the Windmill (north), Lumenleaf Village (centre), Sunmere Lake with the bridge and pier (east),
  Harbor Coast and lighthouse (south-east), Cragfoot Ridge and Skyspire Watch (north-east).
- **Beacons** light only in the old order; each one is a named keeper's memory.
- **Vehicles**: the skiff *Marigold* floats only on water and stops at the shore; the cart *Old
  Bellow* has weight, accelerates and brakes, runs faster on roads than on grass or sand, and is
  blocked by water, trees, rocks, houses and fences.
- **Living world**: villagers walk daily rounds between home, market, dock and bridge; birds,
  butterflies, ducks and jumping fish; drifting cloud shadows, fireflies near lit beacons, path
  lanterns that come on as each beacon lights; a storm after the third beacon.

## Architecture

    game/index.html          the page: one canvas, one module script
    game/src/main.js         boot, the fixed-step loop, the UI canvas, the minimap
    game/src/world.js        simulation with no drawing: terrain grid, collision, vehicles,
                             NPC routines, quest chain, story beats, the storm
    game/src/life.js         birds, butterflies, ducks, fish, sky tint
    game/src/terrain.js      paints the whole world once: seamless terrain, distance-field shoreline
    game/src/props.js        seeded scatter of trees, rocks, flowers, reeds; spatial collision grid
    game/src/props_render.js draws those props, y-sorted
    game/src/structures.js   houses, town hall, market, well, the five landmarks and their beacons
    game/src/entities.js     the player, villagers, animals, boat, cart, birds, ducks, lanterns
    game/src/scene.js        the renderer: terrain blit, y-sorted world, lighting, vignette
    game/src/hud.js          title, story cards, HUD, minimap route, dialogue, pause journal, victory
    game/src/shots.js        the four screenshot scenes
    game/src/audio.js        synthesised ambience, footsteps, chimes (Web Audio, no files)
    game/src/config.js       every tuning number, terrain codes, landmarks, NPC definitions
    game/src/input.js        keyboard / mouse actions
    game/src/mapdata.js      the baked tile grid
    tools/mapgen.mjs         the generator that produced mapdata.js

## Screenshots

`screenshots/1-start.jpg` cover (title over the village at dusk), `2-play.jpg` the quest on
Sunmere Bridge with the route, landmarks and dialogue, `3-boat.jpg` crossing the lake toward the
lighthouse, `4-end.jpg` the dawn victory with all beacons lit.
