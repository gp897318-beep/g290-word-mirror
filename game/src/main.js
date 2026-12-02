// Boot and the one loop: input is read every frame, the game advances in fixed 1/60 s steps
// (several in a slow frame, none in a fast one), and the renderer paints what is there. The
// game moves between three screens: title, play and run over, plus a pause that freezes the
// clock. Clicks land on the zones the renderer drew (slots, rack tiles, buttons, favour cards).
//
// ?seed=N fixes the dealt chambers. ?shot=start|play|play2|end (with &seed=N) stages that
// scene instead of running the loop, paints it twice and sets window.__shotReady for a
// screenshot. window.__game exposes the screen, the play cursor and the score for a playtest.
import { BEST_KEY, RUNS_KEY, STEP } from './config.js';
import { createRandom } from './random.js';
import { ACTION_CONFIRM, ACTION_ERASE, ACTION_FLIP, ACTION_PAUSE, createInput } from './input.js';
import { createGame, endRun, eraseLetter, flipMirror, moveCursor, pickFavour, placeLetter, startRun, submitWord, tick } from './state.js';
import { createRenderer, SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';
import { stageShot } from './shots.js';

/** The longest frame the loop catches up on; a longer stall (a hidden tab) is dropped. */
const MAX_FRAME = 0.25;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const game = createGame(createRandom(seed));
const renderer = createRenderer(canvas);

function readNumber(key) {
  try {
    return Number.parseInt(window.localStorage.getItem(key) ?? '0', 10) || 0;
  } catch {
    return 0;
  }
}
function saveNumber(key, value) {
  try {
    window.localStorage.setItem(key, String(value));
  } catch {
    // Storage can be off (private windows): records then last this visit only.
  }
}
game.best = readNumber(BEST_KEY);
game.runs = readNumber(RUNS_KEY);

function runShot(name) {
  const scene = stageShot(name, game);
  let painted = 0;
  function paint() {
    renderer.draw(game);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function beginRun() {
  startRun(game);
  game.runSaved = false;
}

/** Answer one click on the zones of the frame just drawn. */
function handleClick(point) {
  const zones = renderer.zones();
  for (const zone of zones) {
    if (point.x < zone.x || point.x > zone.x + zone.w || point.y < zone.y || point.y > zone.y + zone.h) continue;
    if (zone.action === 'start') {
      if (game.screen === SCREEN_TITLE || game.screen === SCREEN_OVER) beginRun();
    } else if (zone.action === 'slot') {
      moveCursor(game, zone.arg);
    } else if (zone.action === 'rack') {
      placeLetter(game, zone.arg);
    } else if (zone.action === 'flip') {
      flipMirror(game);
    } else if (zone.action === 'submit') {
      submitWord(game);
    } else if (zone.action === 'favour') {
      pickFavour(game, zone.arg);
    }
    return;
  }
}

function runGame() {
  const input = createInput(canvas, (x, y, w, h) => renderer.toField(x, y, w, h));
  let paused = false;
  let accumulator = 0;
  let last = performance.now();

  // Screen readers (and anyone watching the page's text) hear the screen changes.
  function announce(message) {
    status.textContent = message;
  }

  function handleActions() {
    const actions = input.takeActions();
    const letters = input.takeLetters();
    for (const click of input.takeClicks()) handleClick(click);
    if (game.screen === SCREEN_PLAY && !paused) {
      for (const letter of letters) placeLetter(game, letter);
      if (actions & ACTION_ERASE) eraseLetter(game);
      if (actions & ACTION_FLIP) flipMirror(game);
      if (actions & ACTION_CONFIRM) submitWord(game);
    } else if ((game.screen === SCREEN_TITLE || game.screen === SCREEN_OVER) && (actions & ACTION_CONFIRM)) {
      beginRun();
    }
    if (actions & ACTION_PAUSE) {
      if (game.screen === SCREEN_PLAY) {
        paused = !paused;
        announce(paused ? 'Paused. The clock waits.' : 'Playing.');
      }
    }
  }

  function frame(now) {
    requestAnimationFrame(frame);
    accumulator += Math.min((now - last) / 1000, MAX_FRAME);
    last = now;
    handleActions();
    if (game.screen === SCREEN_PLAY && !paused) {
      while (accumulator >= STEP) {
        tick(game, STEP);
        accumulator -= STEP;
      }
    } else {
      accumulator = 0;
    }
    if (game.screen === SCREEN_OVER && !game.runSaved) {
      saveNumber(BEST_KEY, game.best);
      saveNumber(RUNS_KEY, game.runs);
      game.runSaved = true;
    }
    renderer.draw(game);
  }

  // Leaving the tab pauses a running game rather than letting the clock run unseen.
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && game.screen === SCREEN_PLAY) {
      paused = true;
      announce('Paused. The clock waits.');
    }
  });

  announce('Mirror Lexicon. Press Enter or click Start Run to play.');
  requestAnimationFrame(frame);
}

// The playtest hook the screenshot tool reads: the screen, the play cursor and the score.
window.__game = {
  get state() {
    return game.screen;
  },
  get player() {
    return { x: renderer.cursorX(game) };
  },
  get score() {
    return game.run ? game.run.score : 0;
  },
  debugEnd() {
    if (game.screen === SCREEN_PLAY) endRun(game);
  },
};

if (shot) runShot(shot);
else runGame();
