// Keyboard, mouse and pointer input. Held keys give a movement vector and sprint; one-shot
// presses (interact, pause, confirm, help, mute) are queued as bit flags and taken once by the
// loop, so a press between two frames is never lost and never counted twice.

export const ACTION_CONFIRM = 1;
export const ACTION_PAUSE = 2;
export const ACTION_INTERACT = 4;
export const ACTION_HELP = 8;
export const ACTION_MUTE = 16;
export const ACTION_RESTART = 32;

const UP = new Set(['ArrowUp', 'KeyW']);
const DOWN = new Set(['ArrowDown', 'KeyS']);
const LEFT = new Set(['ArrowLeft', 'KeyA']);
const RIGHT = new Set(['ArrowRight', 'KeyD']);
const SPRINT = new Set(['ShiftLeft', 'ShiftRight']);
const CONFIRM = new Set(['Space', 'Enter']);
const PAUSE = new Set(['KeyP', 'Escape']);
const INTERACT = new Set(['KeyE', 'KeyF']);
const HELP = new Set(['KeyH', 'Slash', 'F1']);
const MUTE = new Set(['KeyM']);
const RESTART = new Set(['KeyR']);

export function createInput(target) {
  const held = new Set();
  let actions = 0;
  const pointer = { x: 0, y: 0, inside: false, clicked: false };

  window.addEventListener('keydown', (event) => {
    held.add(event.code);
    if (!event.repeat) {
      if (CONFIRM.has(event.code)) actions |= ACTION_CONFIRM;
      else if (PAUSE.has(event.code)) actions |= ACTION_PAUSE;
      else if (INTERACT.has(event.code)) actions |= ACTION_INTERACT;
      else if (HELP.has(event.code)) actions |= ACTION_HELP;
      else if (MUTE.has(event.code)) actions |= ACTION_MUTE;
      else if (RESTART.has(event.code)) actions |= ACTION_RESTART;
    }
    // stop arrows/space from scrolling the page
    if (UP.has(event.code) || DOWN.has(event.code) || LEFT.has(event.code) || RIGHT.has(event.code) || CONFIRM.has(event.code)) event.preventDefault();
  });
  window.addEventListener('keyup', (event) => {
    held.delete(event.code);
  });
  window.addEventListener('blur', () => {
    held.clear();
  });
  target.addEventListener('pointermove', (event) => {
    const rect = target.getBoundingClientRect();
    pointer.x = event.clientX - rect.left;
    pointer.y = event.clientY - rect.top;
    pointer.inside = true;
  });
  target.addEventListener('pointerleave', () => {
    pointer.inside = false;
  });
  target.addEventListener('pointerdown', (event) => {
    const rect = target.getBoundingClientRect();
    pointer.x = event.clientX - rect.left;
    pointer.y = event.clientY - rect.top;
    pointer.clicked = true;
    actions |= ACTION_CONFIRM;
    if (event.button === 2) actions |= ACTION_INTERACT;
  });
  target.addEventListener('contextmenu', (event) => event.preventDefault());

  return {
    pointer,
    /** Movement vector from held keys, normalised later by the world. */
    direction() {
      const dx = (held.has('ArrowRight') || held.has('KeyD') ? 1 : 0) - (held.has('ArrowLeft') || held.has('KeyA') ? 1 : 0);
      const dy = (held.has('ArrowDown') || held.has('KeyS') ? 1 : 0) - (held.has('ArrowUp') || held.has('KeyW') ? 1 : 0);
      return { dx, dy };
    },
    sprinting() {
      return held.has('ShiftLeft') || held.has('ShiftRight');
    },
    /** The one-shot presses since the last call, as ACTION_* flags. */
    takeActions() {
      const taken = actions;
      actions = 0;
      return taken;
    },
    takeClick() {
      const c = pointer.clicked;
      pointer.clicked = false;
      return c;
    },
    consume(v) {
      const has = (actions & v) !== 0;
      actions &= ~v;
      return has;
    },
  };
}
