// The rules of MIRROR LEXICON, and nothing else: no drawing, no input, no browser.
// A run is 5 chambers. Each chamber shows a clue and a rack of 9 letters; the player builds
// the word in the slots. In a PALINDROME chamber the word reads the same backwards, so filling
// a slot on the left fills its mirror twin on the right for free — the player only writes half
// the word. In a PAIR chamber the word is written whole and its shadow (the reverse) is shown
// below: when the shadow is a different real word, the pair pays a bonus. Some chambers have a
// CRACKED slot: a letter fixed in place that the word must be built around. The MIRROR button
// flips the rack, swapping in fresh letters, and costs mirror charge.

import { FLIP_COST, POINTS, RACK_SIZE, ROUND_TIME, ROUNDS_PER_RUN, SHARDS, SOLVE_REFUND } from './config.js';
import { DECOYS, FAVOURS, PAIRS, PALINDROMES } from './words.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_OVER = 'over';

/** Chamber kinds. */
export const KIND_PALINDROME = 'palindrome';
export const KIND_PAIR = 'pair';

/** A fresh game: on the title screen, no run yet. */
export function createGame(random) {
  return {
    random,
    screen: SCREEN_TITLE,
    run: null,
    best: 0,
    runs: 0,
    escapes: 0,
    // The last run's per-chamber results, for the end screen.
    results: [],
    favours: [],
    // A big moment banner, e.g. "MIRROR PAIR! +300", with a countdown in seconds.
    moment: null,
    message: '',
  };
}

/** Deal the 5 chambers of a run from the word lists, shuffled by the seeded random. */
function dealChambers(random) {
  const pals = random.shuffle(PALINDROMES).slice(0, 3);
  const pairs = random.shuffle(PAIRS).slice(0, 2);
  const picked = random.shuffle([
    ...pals.map((p) => ({ kind: KIND_PALINDROME, entry: p })),
    ...pairs.map((p) => ({ kind: KIND_PAIR, entry: p })),
  ]);
  return picked.map((chamber, index) => {
    const word = chamber.entry.word;
    const cracked = [];
    // Chambers 2 and 4 carry a crack: one fillable slot is fixed to the word's own letter.
    if (index === 1 || index === 3) {
      const fillable = chamber.kind === KIND_PALINDROME ? Math.ceil(word.length / 2) : word.length;
      cracked.push(random.int(fillable));
    }
    return { ...chamber, index, cracked, solved: false, points: 0 };
  });
}

/** Build the rack for a chamber: the word's letters plus decoys, shuffled. */
function buildRack(random, word) {
  const letters = word.split('');
  const pool = DECOYS.split('').filter((letter) => !letters.includes(letter));
  while (letters.length < RACK_SIZE) letters.push(pool[random.int(pool.length)]);
  return random.shuffle(letters).map((letter) => ({ letter, used: false }));
}

/** Start a new run: fresh chambers, score, shards and mirror charge. */
export function startRun(game) {
  const chambers = dealChambers(game.random);
  game.run = {
    chambers,
    chamberIndex: 0,
    score: 0,
    streak: 0,
    bestStreak: 0,
    shards: SHARDS,
    mirror: 100,
    favour: null,
  };
  game.results = [];
  game.moment = null;
  game.advancePending = false;
  game.screen = SCREEN_PLAY;
  openChamber(game);
  return game.run;
}

/** Open the current chamber: empty slots, a fresh rack, a full clock. */
export function openChamber(game) {
  const run = game.run;
  // The index only moves when the next chamber actually opens, so the chamber list and
  // the clock never point at a chamber whose round is not on screen yet.
  if (game.advancePending) {
    run.chamberIndex += 1;
    game.advancePending = false;
  }
  const chamber = run.chambers[run.chamberIndex];
  const word = chamber.entry.word;
  const slots = word.split('').map(() => '');
  const half = Math.ceil(word.length / 2);
  const fillable = chamber.kind === KIND_PALINDROME
    ? Array.from({ length: half }, (_, i) => i)
    : word.split('').map((_, i) => i);
  // Cracked slots come pre-filled with the word's own letter and cannot be changed.
  for (const slot of chamber.cracked) slots[slot] = word[slot];
  // The mirror twin of a cracked left slot is fixed too.
  if (chamber.kind === KIND_PALINDROME) {
    for (const slot of chamber.cracked) slots[word.length - 1 - slot] = word[slot];
  }
  game.round = {
    chamber,
    slots,
    fillable,
    cursor: fillable.find((slot) => slots[slot] === '') ?? fillable[0],
    rack: buildRack(game.random, word),
    timeLeft: ROUND_TIME,
    submitted: false,
    pairFound: false,
    flips: 0,
  };
  game.message = chamber.kind === KIND_PALINDROME
    ? 'PALINDROME — write half the word, the mirror writes the rest'
    : 'MIRROR PAIR — the word and its shadow are BOTH real words';
}

/** The word as the player has built it so far (empty slots read as ·). */
export function shownWord(game) {
  return game.round.slots.map((letter) => letter || '·').join('');
}

/** The shadow: the built word read backwards. */
export function shadowWord(game) {
  return game.round.slots.slice().reverse().map((letter) => letter || '·').join('');
}

/** The next empty fillable slot, or -1 when the word is full. */
function nextEmpty(game) {
  const round = game.round;
  for (const slot of round.fillable) if (round.slots[slot] === '') return slot;
  return -1;
}

/** Place a letter from the rack into the cursor slot (and its mirror twin). */
export function placeLetter(game, letter) {
  const round = game.round;
  if (!round || round.submitted || game.screen !== SCREEN_PLAY) return false;
  const tile = round.rack.find((entry) => entry.letter === letter && !entry.used);
  if (!tile) return false;
  const slot = round.cursor;
  if (round.slots[slot] !== '') return false;
  tile.used = true;
  round.slots[slot] = letter;
  if (round.chamber.kind === KIND_PALINDROME) {
    round.slots[round.chamber.entry.word.length - 1 - slot] = letter;
  }
  const next = nextEmpty(game);
  round.cursor = next === -1 ? slot : next;
  return true;
}

/** Erase the last filled fillable slot (and its mirror twin). */
export function eraseLetter(game) {
  const round = game.round;
  if (!round || round.submitted) return false;
  const filled = round.fillable.filter((slot) => round.slots[slot] !== '' && !round.chamber.cracked.includes(slot));
  if (filled.length === 0) return false;
  const slot = filled[filled.length - 1];
  const letter = round.slots[slot];
  const tile = round.rack.find((entry) => entry.letter === letter && entry.used);
  if (tile) tile.used = false;
  round.slots[slot] = '';
  if (round.chamber.kind === KIND_PALINDROME) round.slots[round.chamber.entry.word.length - 1 - slot] = '';
  round.cursor = slot;
  return true;
}

/** Move the cursor to a fillable slot the player clicked. */
export function moveCursor(game, slot) {
  const round = game.round;
  if (!round || !round.fillable.includes(slot)) return false;
  round.cursor = slot;
  return true;
}

/** Flip the mirror: swap the unused rack letters for fresh ones, at a charge cost. */
export function flipMirror(game) {
  const run = game.run;
  const round = game.round;
  if (!round || round.submitted || run.mirror < FLIP_COST) return false;
  run.mirror -= FLIP_COST;
  round.flips += 1;
  const word = round.chamber.entry.word;
  // The fresh rack must still hold every letter the word still needs: the letters of the
  // empty fillable slots, topped up with decoys, then shuffled onto the unused tiles.
  const needed = [];
  for (const slot of round.fillable) {
    if (round.slots[slot] === '') needed.push(word[slot]);
  }
  const pool = DECOYS.split('').filter((letter) => !word.includes(letter));
  const fresh = needed.slice();
  while (fresh.length < RACK_SIZE) fresh.push(pool[game.random.int(pool.length)]);
  const shuffled = game.random.shuffle(fresh);
  let index = 0;
  for (const tile of round.rack) {
    if (!tile.used) {
      tile.letter = shuffled[index];
      index += 1;
    }
  }
  game.message = 'The mirror flips — fresh letters, same word to find';
  return true;
}

/** Submit the built word: score it, or break a shard when it is wrong or unfinished. */
export function submitWord(game) {
  const round = game.round;
  const run = game.run;
  if (!round || round.submitted) return null;
  const word = round.chamber.entry.word;
  const built = round.slots.join('');
  if (round.slots.includes('')) {
    game.message = 'The word is not finished yet — fill every slot';
    return null;
  }
  round.submitted = true;
  if (built !== word) {
    run.shards -= 1;
    run.streak = 0;
    game.message = `Not the word — “${built}” is not it. A shard breaks.`;
    finishChamber(game, false, 0);
    return { correct: false, points: 0 };
  }
  let points = POINTS.word + Math.round(round.timeLeft) * POINTS.perSecond + run.streak * POINTS.streak;
  let pair = false;
  if (round.chamber.kind === KIND_PAIR) {
    const shadow = round.chamber.entry.shadow;
    if (shadowWord(game) === shadow) {
      pair = true;
      points += POINTS.pair;
    }
  }
  round.pairFound = pair;
  run.score += points;
  run.streak += 1;
  run.bestStreak = Math.max(run.bestStreak, run.streak);
  run.mirror = Math.min(100, run.mirror + SOLVE_REFUND);
  game.moment = {
    text: pair ? 'MIRROR PAIR!' : (run.streak >= 2 ? `STREAK ×${run.streak}!` : 'MIRROR MATCH!'),
    sub: pair ? `“${word}” + “${round.chamber.entry.shadow}” — both real words · +${points}` : `“${word}” solved · +${points}`,
    timer: 2.2,
  };
  game.message = pair ? 'Both the word and its shadow are real — the mirror pays double' : 'The mirror agrees with you';
  finishChamber(game, true, points);
  return { correct: true, points, pair };
}

/** Record a chamber's result and move on, or end the run. */
function finishChamber(game, solved, points) {
  const run = game.run;
  const round = game.round;
  game.results.push({
    index: run.chamberIndex,
    kind: round.chamber.kind,
    word: round.chamber.entry.word,
    solved,
    points,
    timeLeft: Math.round(round.timeLeft),
  });
  run.chambers[run.chamberIndex].solved = solved;
  run.chambers[run.chamberIndex].points = points;
  if (run.chamberIndex + 1 >= ROUNDS_PER_RUN || run.shards <= 0) {
    endRun(game);
    return;
  }
  // A short beat before the next chamber opens, so the moment banner can be read.
  game.nextChamberAt = 1.6;
  game.advancePending = true;
}

/** One fixed step of clock: the chamber clock and the moment banner count down. */
export function tick(game, dt) {
  if (game.moment) {
    game.moment.timer -= dt;
    if (game.moment.timer <= 0) game.moment = null;
  }
  if (game.screen !== SCREEN_PLAY || !game.round) return;
  // Between chambers the submitted round waits out its beat, then the next one opens.
  if (game.nextChamberAt !== undefined) {
    game.nextChamberAt -= dt;
    if (game.nextChamberAt <= 0) {
      game.nextChamberAt = undefined;
      openChamber(game);
    }
    return;
  }
  if (game.round.submitted) return;
  game.round.timeLeft -= dt;
  if (game.round.timeLeft <= 0) {
    game.round.timeLeft = 0;
    game.run.shards -= 1;
    game.run.streak = 0;
    game.message = 'Out of time — the mirror goes dark on this chamber';
    finishChamber(game, false, 0);
  }
}

/** End the run: tally the grade and deal three favour cards for the next run. */
export function endRun(game) {
  const run = game.run;
  const solved = game.results.filter((r) => r.solved).length;
  const grade = solved === 5 ? 'S' : solved === 4 ? 'A' : solved === 3 ? 'B' : solved === 2 ? 'C' : 'D';
  game.screen = SCREEN_OVER;
  game.favours = game.random.shuffle(FAVOURS).slice(0, 3);
  game.endSummary = {
    score: run.score,
    solved,
    bestStreak: run.bestStreak,
    shardsLeft: run.shards,
    grade,
  };
  game.best = Math.max(game.best, run.score);
  game.runs += 1;
  if (solved === 5) game.escapes += 1;
}

/** Pick a favour card for the next run (recorded; it shapes the next run's rules). */
export function pickFavour(game, index) {
  if (game.screen !== SCREEN_OVER || !game.favours[index]) return null;
  game.run.favour = game.favours[index].name;
  return game.favours[index];
}
