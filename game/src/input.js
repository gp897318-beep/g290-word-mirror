// Keyboard and pointer input for MIRROR LEXICON. Letters type into the word, Backspace erases,
// Enter submits, M flips the mirror, P pauses. One-shot presses are queued as actions and
// taken once by the loop, so a press between two frames is never lost and never counted twice.
// Clicks are queued with their position in the 1280x720 field, converted by the caller.

export const ACTION_CONFIRM = 1;
export const ACTION_PAUSE = 2;
export const ACTION_FLIP = 4;
export const ACTION_ERASE = 8;

const CONFIRM = new Set(['Space', 'Enter']);
const PAUSE = new Set(['KeyP', 'Escape']);
const FLIP = new Set(['KeyM']);
const ERASE = new Set(['Backspace']);

export function createInput(canvas, toField) {
  let actions = 0;
  let letters = '';
  const clicks = [];

  window.addEventListener('keydown', (event) => {
    if (event.metaKey || event.ctrlKey || event.altKey) return;
    if (/^Key[A-Z]$/.test(event.code)) {
      letters += event.code.slice(3);
      event.preventDefault();
      return;
    }
    if (CONFIRM.has(event.code)) {
      if (!event.repeat) actions |= ACTION_CONFIRM;
    } else if (PAUSE.has(event.code)) {
      if (!event.repeat) actions |= ACTION_PAUSE;
    } else if (FLIP.has(event.code)) {
      if (!event.repeat) actions |= ACTION_FLIP;
    } else if (ERASE.has(event.code)) {
      if (!event.repeat) actions |= ACTION_ERASE;
    } else return;
    event.preventDefault();
  });
  canvas.addEventListener('pointerdown', (event) => {
    const rect = canvas.getBoundingClientRect();
    const point = toField(event.clientX - rect.left, event.clientY - rect.top, rect.width, rect.height);
    clicks.push(point);
  });

  return {
    /** Letters typed since the last call, in order. */
    takeLetters() {
      const taken = letters;
      letters = '';
      return taken;
    },
    /** The one-shot presses since the last call, as ACTION_* flags. */
    takeActions() {
      const taken = actions;
      actions = 0;
      return taken;
    },
    /** Clicks since the last call, in field coordinates. */
    takeClicks() {
      return clicks.splice(0, clicks.length);
    },
  };
}
