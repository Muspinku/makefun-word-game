// Keyboard and pointer input. One-shot presses (start, sell, close shop, pause) are
// queued as bit flags and taken once by the loop, so a press between two frames is
// never lost and never counted twice. Letter keys and Backspace are queued the same
// way, in order. Pointer clicks arrive with their canvas coordinates.
//
// Enter sets both CONFIRM and SELL: the loop reads the flags once and decides by the
// screen — on the title screen it starts the game, in play it sells the word — so one
// press never does both.

export const ACTION_CONFIRM = 1;
export const ACTION_PAUSE = 2;
export const ACTION_SELL = 4;
export const ACTION_CLOSE = 8;
export const ACTION_SELL_MODE = 16;

const PAUSE = new Set(['KeyP', 'Escape']);
const CLOSE = new Set(['KeyN']);
const SELL_MODE = new Set(['KeyS']);

export function createInput(canvas) {
  let actions = 0;
  const typed = [];
  const clicks = [];

  window.addEventListener('keydown', (event) => {
    if (event.repeat) return;
    if (event.code === 'Space') actions |= ACTION_CONFIRM;
    else if (event.code === 'Enter') actions |= ACTION_CONFIRM | ACTION_SELL;
    else if (PAUSE.has(event.code)) actions |= ACTION_PAUSE;
    else if (CLOSE.has(event.code)) actions |= ACTION_CLOSE;
    else if (SELL_MODE.has(event.code)) actions |= ACTION_SELL_MODE;
    else if (event.code === 'Backspace') typed.push('\b');
    else if (event.code.startsWith('Key') && event.code.length === 4) {
      typed.push(event.code[3].toLowerCase());
    } else return;
    event.preventDefault();
  });
  canvas.addEventListener('pointerdown', (event) => {
    const rect = canvas.getBoundingClientRect();
    clicks.push({
      x: (event.clientX - rect.left) * (canvas.width / rect.width),
      y: (event.clientY - rect.top) * (canvas.height / rect.height),
    });
  });

  return {
    /** The one-shot presses since the last call, as ACTION_* flags. */
    takeActions() {
      const taken = actions;
      actions = 0;
      return taken;
    },
    /** The letters typed since the last call, in order ('\b' is Backspace). */
    takeTyped() {
      const taken = typed.splice(0, typed.length);
      return taken;
    },
    /** The pointer clicks since the last call, in canvas pixels. */
    takeClicks() {
      return clicks.splice(0, clicks.length);
    },
  };
}
