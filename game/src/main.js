// Boot and the one loop. Input is read every frame, the world advances in fixed 1/60 s steps,
// the renderer paints the world and the HUD draws the interface on top.
//
// URL parameters: ?seed=N fixes the world's random detail.
// ?shot=start|play|boat|end stages that scene instead of running the loop, paints it twice and sets
// window.__shotReady for a screenshot.
import { SPAWN, STEP } from './config.js';
import { createWorld, EVENT_BEACON, EVENT_BLOCKED, EVENT_ENTER_VEHICLE, EVENT_EXIT_VEHICLE, EVENT_NOTE, EVENT_QUEST_DONE, EVENT_QUEST_START, EVENT_TALK } from './world.js';
import { ACTION_CONFIRM, ACTION_HELP, ACTION_INTERACT, ACTION_MUTE, ACTION_PAUSE, ACTION_RESTART, createInput } from './input.js';
import { createRenderer } from './scene.js';
import { buildTerrainCanvas } from './terrain.js';
import { createProps } from './props.js';
import { drawHud, drawIntroCard, drawJournal, drawPause, drawTitle, drawVictory, regionNameAt } from './hud.js';
import { createAudio } from './audio.js';
import { SCREEN_PAUSED, SCREEN_PLAY, SCREEN_TITLE, SCREEN_VICTORY, stageShot } from './shots.js';

const MAX_FRAME = 0.25;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : 20261227;

const canvas = document.getElementById('game');
const status = document.getElementById('status');

const world = createWorld(seed);
// Debug handle for automated checks in a browser console.
window.__lumenwild = { world, seed };
window.__lumenwild.renderer = () => renderer;
const props = createProps(world);
world.setObstacleCheck((x, y, r) => props.collides(x, y, r));

let terrainCanvas = null;
let renderer = null;
let uiCtx = null;
let uiCanvas = null;

function setup() {
  terrainCanvas = buildTerrainCanvas(world.grid);
  renderer = createRenderer(canvas, terrainCanvas, world, props);
  renderer.resize();
  // a small offscreen canvas holding the minimap image of the world
  world.minimap = buildMinimap(world);
  window.addEventListener('resize', () => renderer.resize());
}

function buildMinimap(w) {
  // terrain pixels, 4 per tile so the low-res map keeps soft curved shores
  const S = 4;
  const c = document.createElement('canvas');
  c.width = Math.ceil(w.cols * S);
  c.height = Math.ceil(w.rows * S);
  const ctx = c.getContext('2d');
  const colors = ['#5f9a48', '#356b36', '#2a6fa8', '#d9c084', '#6f675c', '#b8a23f', '#b0956a', '#bfae8e', '#7a5a3a', '#97a64a'];
  for (let y = 0; y < w.rows; y += 1) {
    for (let x = 0; x < w.cols; x += 1) {
      ctx.fillStyle = colors[w.grid[y * w.cols + x]] ?? '#5f9a48';
      ctx.fillRect(x * S, y * S, S, S);
    }
  }
  // depth shading on water so the lake reads as water
  ctx.globalAlpha = 0.5;
  ctx.fillStyle = '#1c5c93';
  for (let y = 1; y < w.rows - 1; y += 1) {
    for (let x = 1; x < w.cols - 1; x += 1) {
      if (w.grid[y * w.cols + x] !== 2) continue;
      if (w.grid[(y - 1) * w.cols + x] !== 2 || w.grid[(y + 1) * w.cols + x] !== 2 || w.grid[y * w.cols + x - 1] !== 2 || w.grid[y * w.cols + x + 1] !== 2) continue;
      ctx.fillRect(x * S + 1, y * S + 1, S - 2, S - 2);
    }
  }
  ctx.globalAlpha = 1;
  // a prebuilt backdrop: dark panel, border and a label strip, drawn once instead of per frame
  const b = document.createElement('canvas');
  b.width = 196 * 2;
  b.height = 132 * 2;
  const bctx = b.getContext('2d');
  bctx.scale(2, 2);
  bctx.beginPath();
  bctx.roundRect(0, 0, 196, 132, 12);
  bctx.fillStyle = 'rgba(18, 22, 34, 0.84)';
  bctx.fill();
  bctx.strokeStyle = 'rgba(255, 236, 190, 0.28)';
  bctx.lineWidth = 1.5;
  bctx.stroke();
  bctx.fillStyle = 'rgba(18, 22, 34, 0.94)';
  bctx.beginPath();
  bctx.roundRect(6, 132 - 19, 184, 15, [0, 0, 9, 9]);
  bctx.fill();
  bctx.fillStyle = '#ffd166';
  bctx.font = '700 9.5px system-ui, "Segoe UI", Roboto, Helvetica, Arial, sans-serif';
  bctx.textAlign = 'center';
  bctx.fillText('MAP OF LUMENWILD', 98, 132 - 8);
  w.minimapBackdrop = b;
  return c;
}

/** Composite the world canvas and the UI canvas (in CSS pixels) on screen. */
function drawUi(screen, time, opts) {
  if (!uiCanvas) {
    uiCanvas = document.createElement('canvas');
    uiCanvas.id = 'ui';
    uiCanvas.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;pointer-events:none;';
    document.body.appendChild(uiCanvas);
    uiCtx = uiCanvas.getContext('2d');
  }
  const dpr = renderer.view.dpr;
  const cw = Math.floor(window.innerWidth);
  const ch = Math.floor(window.innerHeight);
  if (uiCanvas.width !== Math.floor(cw * dpr) || uiCanvas.height !== Math.floor(ch * dpr)) {
    uiCanvas.width = Math.floor(cw * dpr);
    uiCanvas.height = Math.floor(ch * dpr);
  }
  uiCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
  uiCtx.clearRect(0, 0, cw, ch);
  if (screen === SCREEN_TITLE) {
    drawTitle(uiCtx, cw, ch, time);
    return;
  }
  if (opts.intro !== null && opts.intro !== undefined) {
    drawIntroCard(uiCtx, cw, ch, opts.intro, opts.introTime ?? 0);
    return;
  }
  const state = world.state;
  drawHud(uiCtx, cw, ch, world, {
    time,
    terrainName: world.terrainName(state.player.x, state.player.y),
    region: regionNameAt(state.player.x, state.player.y),
    showHelp: opts.showHelp,
    dialogue: state.lastDialogue,
    toasts: state.quest.messages,
    // the victory panel owns the screen: no dialogue box bleeding around its edges
    hideDialogue: screen === SCREEN_VICTORY,
  });
  if (screen === SCREEN_PAUSED) {
    drawPause(uiCtx, cw, ch);
    drawJournal(uiCtx, 20, ch - 260, 400, 240, world);
  }
  if (screen === SCREEN_VICTORY) drawVictory(uiCtx, cw, ch, state, time);
}

function runShot(name) {
  setup();
  const scene = stageShot(name, world);
  renderer.updateCamera(world.state.player.x, world.state.player.y, 100);
  renderer.updateCamera(world.state.player.x, world.state.player.y, 100);
  // the title shot has no prompt: nothing to interact with behind the title veil
  const hidePrompt = scene.screen === SCREEN_TITLE;
  let painted = 0;
  function paint() {
    renderer.draw(world.state.time, { hidePrompt });
    drawUi(scene.screen, world.state.time, { showHelp: false });
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  setup();
  const input = createInput(canvas);
  window.__lumenwild.input = input;
  window.__lumenwild.getScreen = () => screen;
  const audio = createAudio();
  audio.loadMuted();
  let screen = SCREEN_TITLE;
  let showHelp = false;
  // the opening story cards: -1 when not showing, else the card index
  let intro = -1;
  let introTime = 0;
  let accumulator = 0;
  let last = performance.now();
  let stepPhase = 0;
  let clickTimer = 0;

  function announce(message) {
    status.textContent = message;
  }

  function startGame() {
    // show the three opening cards once per run, then the quest
    intro = 0;
    introTime = 0;
    screen = SCREEN_PLAY;
    accumulator = 0;
    audio.start();
    announce('The Long Dark. Press Space to turn the page.');
  }

  function advanceIntro() {
    intro += 1;
    introTime = 0;
    if (intro >= 3) {
      intro = -1;
      announce('Lumenwild. Talk to Elder Marrow in Lumenleaf to begin the quest.');
    }
  }

  function restart() {
    window.location.reload();
  }

  function handleActions(actions) {
    if (actions & ACTION_MUTE) {
      const muted = audio.toggleMute();
      announce(muted ? 'Sound muted.' : 'Sound on.');
    }
    if (actions & ACTION_HELP) {
      showHelp = !showHelp;
    }
    if (screen === SCREEN_TITLE) {
      if (actions & ACTION_CONFIRM) startGame();
      return;
    }
    if (screen === SCREEN_PLAY) {
      if (intro >= 0) {
        if (actions & ACTION_CONFIRM) advanceIntro();
        return;
      }
      if (actions & ACTION_PAUSE) {
        screen = SCREEN_PAUSED;
        announce('Paused.');
      } else if (actions & ACTION_INTERACT && world.state.player.vehicleCooldown <= 0) {
        handleEvents(world.interact());
      } else if (actions & ACTION_RESTART && world.state.quest.completed) {
        announce('All beacons are lit! Keep exploring.');
      }
    } else if (screen === SCREEN_PAUSED) {
      if (actions & (ACTION_PAUSE | ACTION_CONFIRM)) {
        screen = SCREEN_PLAY;
        announce('Playing.');
      }
    } else if (screen === SCREEN_VICTORY) {
      if (actions & ACTION_INTERACT && world.state.player.vehicleCooldown <= 0) {
        handleEvents(world.interact());
      }
      if (actions & ACTION_RESTART) restart();
      if (actions & ACTION_PAUSE) {
        screen = SCREEN_PAUSED;
        announce('Paused.');
      }
    }
  }

  function handleEvents(events) {
    if (events & EVENT_QUEST_START) {
      audio.talk();
      announce('Quest accepted: The Long Dark.');
    }
    if (events & EVENT_TALK) audio.talk();
    if (events & EVENT_BEACON) {
      audio.beacon(Boolean(events & EVENT_QUEST_DONE));
      announce('Beacon lit.');
    }
    if (events & EVENT_QUEST_DONE) {
      screen = SCREEN_VICTORY;
      announce('All five beacons are lit. Lumenwild awakens!');
    }
    if (events & EVENT_ENTER_VEHICLE) audio.enterVehicle(world.state.player.vehicle?.kind === 'boat' ? 'boat' : 'cart');
    if (events & EVENT_EXIT_VEHICLE) audio.step(false);
    if (events & EVENT_NOTE) audio.denied();
    if (events & EVENT_BLOCKED) { audio.bump(); renderer.bump(); }
  }

  function frame(now) {
    requestAnimationFrame(frame);
    const dt = Math.min((now - last) / 1000, MAX_FRAME);
    last = now;
    handleActions(input.takeActions());

    if (screen === SCREEN_PLAY || screen === SCREEN_VICTORY) {
      if (intro >= 0) {
        // the world keeps living behind the story cards, but the player waits
        introTime += dt;
        world.step(STEP, { dx: 0, dy: 0, sprint: false, interact: false });
        accumulator = 0;
      } else {
        accumulator += dt;
        let steps = 0;
        while (accumulator >= STEP && steps < 5) {
          const dir = input.direction();
          const events = world.step(STEP, { dx: dir.dx, dy: dir.dy, sprint: input.sprinting(), interact: false });
          handleEvents(events);
          // footsteps every few steps while moving
          if (world.state.player.moving) {
            stepPhase += STEP;
            const interval = world.state.player.sprinting ? 0.26 : 0.36;
            if (stepPhase >= interval) {
              stepPhase = 0;
              audio.step(world.tileAt(world.state.player.x, world.state.player.y) === 2);
            }
          }
          accumulator -= STEP;
          steps += 1;
        }
        if (steps >= 5) accumulator = 0;
      }
    } else {
      accumulator = 0;
      // keep the title screen's world alive (animals, particles)
      world.step(STEP, { dx: 0, dy: 0, sprint: false, interact: false });
      clickTimer += dt;
    }

    const p = world.state.player;
    renderer.updateCamera(p.x, p.y, dt * 60);
    // the title screen and the opening story cards hide the world-space interact prompt
    const hidePrompt = screen === SCREEN_TITLE || intro >= 0;
    renderer.draw(world.state.time, { hidePrompt });
    drawUi(screen, world.state.time, { showHelp, intro: intro >= 0 ? intro : null, introTime });
  }

  document.addEventListener('visibilitychange', () => {
    if (document.hidden && screen === SCREEN_PLAY) {
      screen = SCREEN_PAUSED;
      announce('Paused.');
    }
  });

  announce('Lumenwild. Press Space or click to begin.');
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();
