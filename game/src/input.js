// Keyboard and pointer input. Pointer clicks are queued with their field
// coordinates and taken once by the loop, so a click between two frames is never
// lost and never counted twice. Number keys pick satchel slots, Escape puts an
// item back, and Space or Enter confirms (begin, or keep the watch after a win).

import { FIELD } from './config.js';

export const ACTION_CONFIRM = 1;
export const ACTION_DESELECT = 2;

const CONFIRM = new Set(['Space', 'Enter']);
const SLOT_KEYS = new Set(['Digit1', 'Digit2', 'Digit3', 'Digit4']);

export function createInput(canvas) {
  let clicks = [];
  let hover = null;
  let actions = 0;
  let slotPick = -1;

  /** A client point turned into field pixels, through the renderer's fit. */
  function toField(clientX, clientY) {
    const rect = canvas.getBoundingClientRect();
    const scale = Math.min(rect.width / FIELD.width, rect.height / FIELD.height);
    const offsetX = (rect.width - FIELD.width * scale) / 2;
    const offsetY = (rect.height - FIELD.height * scale) / 2;
    return {
      x: (clientX - rect.left - offsetX) / scale,
      y: (clientY - rect.top - offsetY) / scale,
    };
  }

  canvas.addEventListener('pointermove', (event) => {
    hover = toField(event.clientX, event.clientY);
  });
  canvas.addEventListener('pointerleave', () => {
    hover = null;
  });
  canvas.addEventListener('pointerdown', (event) => {
    clicks.push(toField(event.clientX, event.clientY));
  });

  window.addEventListener('keydown', (event) => {
    if (CONFIRM.has(event.code)) {
      if (!event.repeat) actions |= ACTION_CONFIRM;
    } else if (event.code === 'Escape') {
      actions |= ACTION_DESELECT;
    } else if (SLOT_KEYS.has(event.code)) {
      slotPick = Number(event.code.slice(-1)) - 1;
    } else return;
    event.preventDefault();
  });
  // A key released while the tab is hidden never sends keyup: nothing here is held,
  // so there is nothing to let go of on blur.

  return {
    /** The pointer's field position, or null when it has left the canvas. */
    hover() {
      return hover;
    },
    /** The clicks since the last call, in field pixels. */
    takeClicks() {
      const taken = clicks;
      clicks = [];
      return taken;
    },
    /** The one-shot presses since the last call, as ACTION_* flags. */
    takeActions() {
      const taken = actions;
      actions = 0;
      return taken;
    },
    /** The satchel slot a number key picked since the last call, or -1. */
    takeSlotPick() {
      const taken = slotPick;
      slotPick = -1;
      return taken;
    },
  };
}
