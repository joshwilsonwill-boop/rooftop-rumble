// Keyboard and mouse input for both players on one keyboard, plus the
// on-screen buttons. Player 1 uses WASD plus F, G, H to strike and E to dash;
// Player 2 uses the arrow keys plus comma, period and slash to strike and
// right Shift to dash. Every pressed key is tracked by code, so both players
// can hold keys at once without ghosting each other.
export const P1_KEYS = {
  left: 'KeyA',
  right: 'KeyD',
  jump: 'KeyW',
  block: 'KeyS',
  jab: 'KeyF',
  kick: 'KeyG',
  heavy: 'KeyH',
  dash: 'KeyE',
};

export const P2_KEYS = {
  left: 'ArrowLeft',
  right: 'ArrowRight',
  jump: 'ArrowUp',
  block: 'ArrowDown',
  jab: 'Comma',
  kick: 'Period',
  heavy: 'Slash',
  dash: 'ShiftRight',
};

/** Keys that start the game or rematch from any screen. */
export const CONFIRM_KEYS = ['Enter', 'Space'];
export const REMATCH_KEYS = ['KeyR', 'Enter', 'Space'];
export const PAUSE_KEYS = ['KeyP', 'Escape'];

/** The clickable buttons, in field coordinates, drawn by the renderer. */
export const BUTTONS = {
  start: { x: 490, y: 560, w: 300, h: 64, label: 'START FIGHT' },
  rematch: { x: 490, y: 560, w: 300, h: 64, label: 'REMATCH' },
};

/**
 * Creates the input state. `pressed` holds codes tapped this frame (edge
 * triggered, for attacks and jumps); `held` holds codes down right now (for
 * movement and block). Both are drained by the game loop each step.
 */
export function createInput(canvas) {
  const held = new Set();
  const pressed = new Set();
  const clicks = [];
  let anyKey = false;

  function onKeyDown(event) {
    if (event.repeat) return;
    held.add(event.code);
    pressed.add(event.code);
    anyKey = true;
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(event.code)) {
      event.preventDefault();
    }
  }

  function onKeyUp(event) {
    held.delete(event.code);
  }

  function onMouseDown(event) {
    const rect = canvas.getBoundingClientRect();
    const scaleX = 1280 / rect.width;
    const scaleY = 720 / rect.height;
    clicks.push({
      x: (event.clientX - rect.left) * scaleX,
      y: (event.clientY - rect.top) * scaleY,
    });
    anyKey = true;
  }

  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  canvas.addEventListener('mousedown', onMouseDown);

  return {
    /** True while the key is held down. */
    isHeld(code) {
      return held.has(code);
    },
    /** True only on the frame the key went down. */
    wasPressed(code) {
      return pressed.has(code);
    },
    /** True when any confirm key was tapped this frame. */
    confirmPressed() {
      return CONFIRM_KEYS.some((code) => pressed.has(code));
    },
    /** True when any rematch key was tapped this frame. */
    rematchPressed() {
      return REMATCH_KEYS.some((code) => pressed.has(code));
    },
    /** True when any pause key was tapped this frame. */
    pausePressed() {
      return PAUSE_KEYS.some((code) => pressed.has(code));
    },
    /** True when any key or mouse button was used this frame. */
    anyPressed() {
      return anyKey;
    },
    /** The mouse clicks this frame, in field coordinates. */
    takeClicks() {
      const out = clicks.splice(0, clicks.length);
      return out;
    },
    /** Call at the end of each step: edge presses last one step only. */
    endStep() {
      pressed.clear();
      anyKey = false;
    },
  };
}
