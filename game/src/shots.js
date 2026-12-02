// The screenshot scenes behind ?shot=start|play|play2|end. Each one plays the real rules
// forward from a fresh game with the seeded random, driving the same functions a player uses
// (startRun, placeLetter, submitWord, flipMirror), so the frame is what a short game really
// looks like and the same seed always gives the same frame.
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';
import { flipMirror, openChamber, placeLetter, startRun, submitWord } from './state.js';

/** Play the letters of the current chamber's word, in order, through the real rules. */
function solveChamber(game) {
  // Place the word's own letter into each empty fillable slot, following the cursor: a
  // cracked slot is already filled and is skipped, so the letter must match the cursor.
  let guard = 0;
  while (game.round && !game.round.submitted && guard < 12) {
    const slot = game.round.cursor;
    if (game.round.slots[slot] !== '') break;
    if (!placeLetter(game, game.round.chamber.entry.word[slot])) break;
    guard += 1;
  }
  return submitWord(game);
}

/** Open the next chamber at once (the live game waits out a beat; a shot does not). */
function advance(game) {
  if (game.screen !== SCREEN_PLAY || game.nextChamberAt === undefined) return false;
  game.nextChamberAt = undefined;
  game.moment = null;
  openChamber(game);
  return true;
}

/** Fill only the first `count` letters of the current word, leaving the rest open. */
function fillSome(game, count) {
  const word = game.round.chamber.entry.word;
  let placed = 0;
  while (placed < count) {
    const slot = game.round.cursor;
    if (game.round.slots[slot] !== '') break;
    if (!placeLetter(game, word[slot])) break;
    placed += 1;
  }
}

/**
 * Set `game` to the named scene (start, play, play2 or end; any other name is start) and
 * return the screen to draw over it and the best score to show.
 */
export function stageShot(name, game) {
  if (name !== 'play' && name !== 'play2' && name !== 'end') {
    return { screen: SCREEN_TITLE, best: 0 };
  }
  startRun(game);
  if (name === 'play') {
    // Chamber 1 solved, chamber 2 (a cracked one) half-built, clock running.
    solveChamber(game);
    advance(game);
    game.round.timeLeft = 31;
    fillSome(game, 2);
    return { screen: SCREEN_PLAY, best: game.best };
  }
  if (name === 'play2') {
    // Two chambers have two pair chambers among the five, so at least one pair sits before
    // the last chamber: solve up to it, then solve the pair for the MIRROR PAIR! banner.
    const pairIndex = game.run.chambers.findIndex((chamber, index) => chamber.kind === 'pair' && index <= 3);
    for (let i = 0; i < pairIndex; i += 1) {
      solveChamber(game);
      advance(game);
    }
    solveChamber(game);
    game.round.timeLeft = 38;
    return { screen: SCREEN_PLAY, best: game.best };
  }
  // end: play the whole run through the real rules, then show the tally and the favours.
  let guard = 0;
  while (game.screen === SCREEN_PLAY && guard < 12) {
    if (game.round && !game.round.submitted) {
      if (guard % 4 === 3) flipMirror(game);
      solveChamber(game);
    }
    advance(game);
    guard += 1;
  }
  return { screen: SCREEN_OVER, best: game.best };
}
