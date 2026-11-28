// Keyboard and mouse input. Keys are read every frame; actions (jump, dash, confirm,
// pause) are edge-triggered and consumed by `takeActions()`. Mouse: click the on-screen
// buttons, click to jump, hold the left/right side of the field to steer.

export const ACTION_CONFIRM = 1;
export const ACTION_PAUSE = 2;
export const ACTION_JUMP = 4;
export const ACTION_DASH = 8;
export const ACTION_MUTE = 16;

/** Attach listeners to `element` (the canvas) and the window; returns the input state. */
export function createInput(element) {
  const keys = new Set();
  let actions = 0;
  let mouseMove = 0; // -1 hold left side, 0 none, 1 hold right side
  let mouseDown = false;
  let mouseJump = false;

  function keyDown(event) {
    if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(event.code)) {
      event.preventDefault();
    }
    if (event.repeat) return;
    keys.add(event.code);
    if (event.code === 'Space' || event.code === 'Enter' || event.code === 'KeyW' || event.code === 'ArrowUp') {
      actions |= ACTION_JUMP;
      if (event.code === 'Enter' || event.code === 'Space') actions |= ACTION_CONFIRM;
    }
    if (event.code === 'KeyP' || event.code === 'Escape') actions |= ACTION_PAUSE;
    if (event.code === 'ShiftLeft' || event.code === 'ShiftRight') actions |= ACTION_DASH;
    if (event.code === 'KeyM') actions |= ACTION_MUTE;
  }

  function keyUp(event) {
    keys.delete(event.code);
  }

  function pointerDown(event) {
    mouseDown = true;
    const rect = element.getBoundingClientRect();
    const x = (event.clientX - rect.left) / rect.width;
    if (x < 0.33) mouseMove = -1;
    else if (x > 0.66) mouseMove = 1;
    else mouseJump = true;
  }

  function pointerUp() {
    mouseDown = false;
    mouseMove = 0;
  }

  function blur() {
    keys.clear();
    mouseDown = false;
    mouseMove = 0;
  }

  window.addEventListener('keydown', keyDown);
  window.addEventListener('keyup', keyUp);
  window.addEventListener('blur', blur);
  element.addEventListener('pointerdown', pointerDown);
  window.addEventListener('pointerup', pointerUp);
  element.addEventListener('pointerleave', pointerUp);

  return {
    /** -1 (left) / 0 / 1 (right) from keys, or the held mouse side. */
    direction() {
      const left = keys.has('ArrowLeft') || keys.has('KeyA');
      const right = keys.has('ArrowRight') || keys.has('KeyD');
      if (left && !right) return -1;
      if (right && !left) return 1;
      if (mouseDown && mouseMove !== 0) return mouseMove;
      return 0;
    },
    /** True while the hide key (Down/S) is held. */
    hiding() {
      return keys.has('ArrowDown') || keys.has('KeyS');
    },
    /** Consume and return the pending edge-triggered actions. */
    takeActions() {
      const out = actions;
      if (mouseJump) {
        mouseJump = false;
        return out | ACTION_JUMP | ACTION_CONFIRM;
      }
      actions = 0;
      return out;
    },
    detach() {
      window.removeEventListener('keydown', keyDown);
      window.removeEventListener('keyup', keyUp);
      window.removeEventListener('blur', blur);
      element.removeEventListener('pointerdown', pointerDown);
      window.removeEventListener('pointerup', pointerUp);
      element.removeEventListener('pointerleave', pointerUp);
    },
  };
}
