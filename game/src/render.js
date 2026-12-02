// Drawing only: the game's state and the current screen in, pixels out. The 1280x720 playfield
// is scaled to fit the window and centred, the margin filled with the backdrop colour. Canvas
// rectangles, mirror lines and text for the HUD and the panels. The renderer also records the
// clickable zones of the frame it just drew, so the loop can answer clicks.

import { FIELD, FONT, PALETTE, POINTS, RACK_SIZE, ROUNDS_PER_RUN } from './config.js';
import { shadowWord } from './state.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_OVER = 'over';

const TILE = 64;
const TILE_GAP = 10;
const RACK_TILE = 52;

export function createRenderer(canvas) {
  const context = canvas.getContext('2d');
  const view = { scale: 1, x: 0, y: 0 };
  let zones = [];

  function resize() {
    const ratio = window.devicePixelRatio || 1;
    const width = Math.round(window.innerWidth * ratio);
    const height = Math.round(window.innerHeight * ratio);
    canvas.width = width;
    canvas.height = height;
    view.scale = Math.min(width / FIELD.width, height / FIELD.height);
    view.x = (width - FIELD.width * view.scale) / 2;
    view.y = (height - FIELD.height * view.scale) / 2;
  }

  const fonts = new Map();
  function font(size, bold) {
    const key = `${bold ? '700 ' : ''}${size}`;
    if (!fonts.has(key)) fonts.set(key, `${bold ? '700 ' : ''}${size}px ${FONT}`);
    return fonts.get(key);
  }
  function text(value, x, y, size, color, align, bold) {
    context.font = font(size, bold);
    context.fillStyle = color;
    context.textAlign = align ?? 'left';
    context.textBaseline = 'alphabetic';
    context.fillText(value, x, y);
  }
  function box(x, y, w, h, fill, edge) {
    context.fillStyle = fill;
    context.fillRect(x, y, w, h);
    if (edge) {
      context.strokeStyle = edge;
      context.lineWidth = 2;
      context.strokeRect(x + 1, y + 1, w - 2, h - 2);
    }
  }
  /** Wrap `value` to lines of at most `width` pixels at `size`, drawn from (x, y) downwards. */
  function wrap(value, x, y, width, size, color, lineHeight) {
    const words = value.split(' ');
    let line = '';
    let cursor = y;
    for (const word of words) {
      const trial = line === '' ? word : `${line} ${word}`;
      context.font = font(size, false);
      if (context.measureText(trial).width > width && line !== '') {
        text(line, x, cursor, size, color, 'left');
        line = word;
        cursor += lineHeight;
      } else line = trial;
    }
    if (line !== '') text(line, x, cursor, size, color, 'left');
    return cursor;
  }
  function bar(x, y, w, h, fraction, fill, edge) {
    box(x, y, w, h, '#0a0f1c', edge);
    context.fillStyle = fill;
    context.fillRect(x + 2, y + 2, Math.max(0, (w - 4) * Math.min(1, Math.max(0, fraction))), h - 4);
  }
  function zone(x, y, w, h, action, arg) {
    zones.push({ x, y, w, h, action, arg });
  }

  // ---- shared pieces ----

  function drawTopBar(game) {
    box(0, 0, FIELD.width, 64, PALETTE.panel, PALETTE.panelEdge);
    text('MIRROR LEXICON', 24, 40, 30, PALETTE.mirror, 'left', true);
    text('5 chambers · 18 palindromes · 18 mirror pairs · 1 cracked mirror', 300, 40, 18, PALETTE.muted, 'left');
    const run = game.run;
    text(`SCORE ${run ? run.score : 0}`, 880, 40, 24, PALETTE.gold, 'left', true);
    text(`STREAK ×${run ? run.streak : 0}`, 1050, 40, 20, PALETTE.teal, 'left', true);
    text(`BEST ${game.best}`, 1170, 40, 20, PALETTE.muted, 'left');
  }

  function drawBottomBar(lines) {
    box(0, FIELD.height - 44, FIELD.width, 44, PALETTE.panel, PALETTE.panelEdge);
    text(lines, 24, FIELD.height - 15, 17, PALETTE.muted, 'left');
  }

  function drawChamberList(game) {
    const run = game.run;
    box(24, 84, 272, 280, PALETTE.panel, PALETTE.panelEdge);
    text('CHAMBERS', 40, 112, 18, PALETTE.teal, 'left', true);
    for (let i = 0; i < ROUNDS_PER_RUN; i += 1) {
      const chamber = run.chambers[i];
      const y = 140 + i * 36;
      const active = i === run.chamberIndex;
      const mark = chamber.solved ? '✓' : active ? '▶' : i < run.chamberIndex ? '✗' : '·';
      const color = chamber.solved ? PALETTE.gold : active ? PALETTE.teal : i < run.chamberIndex ? PALETTE.rose : PALETTE.muted;
      text(mark, 40, y, 20, color, 'left', true);
      const label = chamber.kind === 'palindrome'
        ? `PALINDROME · ${chamber.entry.word.length} letters`
        : `MIRROR PAIR · ${chamber.entry.word.length} letters`;
      text(label, 66, y, 16, active ? PALETTE.text : PALETTE.muted, 'left');
      if (chamber.cracked.length > 0) text('CRACKED', 66, y + 15, 12, PALETTE.rose, 'left');
    }
    // Shards: three mirror shards, filled while they survive.
    text('SHARDS', 40, 334, 18, PALETTE.teal, 'left', true);
    for (let i = 0; i < 3; i += 1) {
      context.fillStyle = i < run.shards ? PALETTE.mirror : '#26344e';
      context.beginPath();
      context.moveTo(44 + i * 34, 352);
      context.lineTo(58 + i * 34, 340);
      context.lineTo(72 + i * 34, 352);
      context.lineTo(58 + i * 34, 364);
      context.closePath();
      context.fill();
    }
    text(run.shards === 3 ? 'mirror whole' : run.shards === 2 ? 'one crack' : run.shards === 1 ? 'nearly broken' : 'shattered', 150, 358, 15, PALETTE.muted, 'left');
  }

  function drawClue(game) {
    const round = game.round;
    const chamber = round.chamber;
    box(24, 384, 272, 150, PALETTE.panel, PALETTE.panelEdge);
    text('THE CLUE', 40, 412, 18, PALETTE.teal, 'left', true);
    wrap(`“${chamber.entry.clue}”`, 40, 440, 240, 19, PALETTE.text, 26);
    if (chamber.kind === 'pair') {
      text('SHADOW CLUE', 40, 508, 14, PALETTE.violet, 'left', true);
      wrap(`“${chamber.entry.shadowClue}”`, 40, 528, 240, 16, PALETTE.muted, 22);
    } else {
      text('Reads the same backwards.', 40, 508, 16, PALETTE.muted, 'left');
      text('Write half — the mirror writes the rest.', 40, 530, 16, PALETTE.muted, 'left');
    }
  }

  function drawMirrorMeter(game) {
    const run = game.run;
    box(24, 554, 272, 102, PALETTE.panel, PALETTE.panelEdge);
    text('MIRROR CHARGE', 40, 582, 18, PALETTE.teal, 'left', true);
    bar(40, 594, 240, 18, run.mirror / 100, PALETTE.teal, PALETTE.panelEdge);
    text(`${run.mirror} / 100`, 40, 640, 16, PALETTE.muted, 'left');
    text('Flip costs 25 · solve refunds 25', 150, 640, 14, PALETTE.muted, 'left');
  }

  function drawFieldNotes(game) {
    box(984, 84, 272, 344, PALETTE.panel, PALETTE.panelEdge);
    text('FIELD NOTES', 1000, 112, 18, PALETTE.teal, 'left', true);
    const notes = [
      ['◐ MIRROR SLOT', 'Filling the left fills the right — for free.'],
      ['✦ CRACKED SLOT', 'A letter fixed in place. Build around it.'],
      ['⇄ MIRROR FLIP (M)', 'Fresh rack letters. Costs 25 charge.'],
      ['◑ SHADOW WORD', 'Your word read backwards, in silver.'],
      ['✦ MIRROR PAIR', 'Word + shadow both real: +150 bonus.'],
    ];
    let y = 140;
    for (const [head, body] of notes) {
      text(head, 1000, y, 16, PALETTE.gold, 'left', true);
      wrap(body, 1000, y + 22, 240, 15, PALETTE.muted, 20);
      y += 56;
    }
    // The clock, big and live.
    box(984, 440, 272, 114, PALETTE.panel, PALETTE.panelEdge);
    const seconds = Math.ceil(game.round.timeLeft);
    text('CLOCK', 1000, 468, 18, PALETTE.teal, 'left', true);
    text(`0:${String(seconds).padStart(2, '0')}`, 1000, 520, 44, seconds <= 10 ? PALETTE.rose : PALETTE.text, 'left', true);
    text(`chamber ${game.run.chamberIndex + 1} of ${ROUNDS_PER_RUN}`, 1140, 516, 15, PALETTE.muted, 'left');
    text(game.round.chamber.kind === 'palindrome' ? 'PALINDROME' : 'MIRROR PAIR', 1000, 542, 15, PALETTE.violet, 'left');
  }

  function drawBoard(game) {
    const round = game.round;
    const word = round.chamber.entry.word;
    const n = word.length;
    const total = n * TILE + (n - 1) * TILE_GAP;
    const startX = 640 - total / 2;
    const y = 150;
    // Moment banner: a strip above the slots, so the word and its shadow stay fully visible.
    if (game.moment) {
      context.fillStyle = 'rgba(12, 18, 32, 0.85)';
      context.fillRect(320, 78, 640, 68);
      context.strokeStyle = PALETTE.gold;
      context.lineWidth = 2;
      context.strokeRect(321, 79, 638, 66);
      text(game.moment.text, 640, 114, 34, PALETTE.gold, 'center', true);
      text(game.moment.sub, 640, 138, 15, PALETTE.text, 'center');
    }
    // The word slots.
    for (let i = 0; i < n; i += 1) {
      const x = startX + i * (TILE + TILE_GAP);
      const cracked = round.chamber.cracked.includes(i) || (round.chamber.kind === 'palindrome' && round.chamber.cracked.includes(n - 1 - i));
      const isCursor = round.cursor === i;
      box(x, y, TILE, TILE, cracked ? '#3a2a2e' : PALETTE.tile, isCursor ? PALETTE.gold : cracked ? PALETTE.rose : PALETTE.tileEdge);
      if (round.slots[i] !== '') {
        text(round.slots[i], x + TILE / 2, y + 46, 36, cracked ? PALETTE.rose : PALETTE.text, 'center', true);
      }
      if (cracked) text('✕', x + TILE - 10, y + 16, 14, PALETTE.rose, 'center', true);
      if (round.fillable.includes(i)) zone(x, y, TILE, TILE, 'slot', i);
    }
    // The mirror line: a dashed silver line with a mirror glyph, between word and shadow.
    context.strokeStyle = PALETTE.mirrorDim;
    context.lineWidth = 2;
    context.setLineDash([8, 8]);
    context.beginPath();
    context.moveTo(startX - 20, y + TILE + 34);
    context.lineTo(startX + total + 20, y + TILE + 34);
    context.stroke();
    context.setLineDash([]);
    text('◐  M I R R O R', 640, y + TILE + 28, 15, PALETTE.mirrorDim, 'center', true);
    // The shadow row: the word backwards, in silver.
    const shadow = shadowWord(game);
    for (let i = 0; i < n; i += 1) {
      const x = startX + i * (TILE + TILE_GAP);
      const letter = shadow[i];
      if (letter && letter !== '·') text(letter, x + TILE / 2, y + TILE + 92, 30, PALETTE.mirrorDim, 'center');
      else text('·', x + TILE / 2, y + TILE + 92, 30, '#33415c', 'center');
    }
    text('SHADOW — your word read backwards', 640, y + TILE + 122, 15, PALETTE.muted, 'center');
    // Feedback message under the board.
    text(game.message, 640, y + TILE + 156, 18, PALETTE.gold, 'center');
    // The rack.
    const rackY = 470;
    const rackTotal = RACK_SIZE * RACK_TILE + (RACK_SIZE - 1) * 8;
    const rackX = 640 - rackTotal / 2;
    text('YOUR LETTERS — click a tile or type it', 640, rackY - 14, 15, PALETTE.muted, 'center');
    for (let i = 0; i < round.rack.length; i += 1) {
      const tile = round.rack[i];
      const x = rackX + i * (RACK_TILE + 8);
      box(x, rackY, RACK_TILE, RACK_TILE, tile.used ? '#141d2e' : PALETTE.rack, tile.used ? '#26344e' : PALETTE.tileEdge);
      if (!tile.used) {
        text(tile.letter, x + RACK_TILE / 2, rackY + 36, 26, PALETTE.text, 'center', true);
        zone(x, rackY, RACK_TILE, RACK_TILE, 'rack', tile.letter);
      }
    }
    // Buttons: mirror flip and submit.
    const btnY = 552;
    box(430, btnY, 180, 52, PALETTE.tealDim, PALETTE.teal);
    text('⇄ MIRROR  (M)', 520, btnY + 34, 20, PALETTE.text, 'center', true);
    zone(430, btnY, 180, 52, 'flip');
    const ready = !round.slots.includes('');
    box(670, btnY, 180, 52, ready ? PALETTE.gold : '#3a3320', ready ? PALETTE.gold : PALETTE.panelEdge);
    text('SUBMIT  (Enter)', 760, btnY + 34, 20, ready ? '#1a1405' : PALETTE.muted, 'center', true);
    zone(670, btnY, 180, 52, 'submit');
  }

  function drawTitle(game) {
    box(0, 0, FIELD.width, FIELD.height, PALETTE.hall, null);
    // A decorative mirror wall: two rows of silver tiles behind the title.
    for (let i = 0; i < 9; i += 1) {
      box(60 + i * 132, 26, 110, 54, i % 2 === 0 ? '#16233a' : '#1b2c47', '#2b3d5c');
      text('LEVEL RADAR KAYAK'.split(' ')[i % 3], 60 + i * 132 + 55, 62, 20, PALETTE.mirrorDim, 'center', true);
    }
    text('MIRROR LEXICON', 640, 190, 72, PALETTE.mirror, 'center', true);
    text('5 chambers · 18 palindromes · 18 mirror pairs · 1 cracked mirror', 640, 232, 22, PALETTE.gold, 'center');
    text('Build the word. The mirror builds the other half.', 640, 264, 20, PALETTE.muted, 'center');
    // How to play, left.
    box(120, 300, 500, 260, PALETTE.panel, PALETTE.panelEdge);
    text('HOW TO PLAY', 144, 336, 22, PALETTE.teal, 'left', true);
    const lines = [
      '1 · Read the clue, then type or click letters',
      '    into the slots. A palindrome fills its',
      '    mirror twin for free — write half the word.',
      '2 · The SHADOW below is your word backwards.',
      '    In a PAIR chamber it is a second real word:',
      '    solve both at once for +150.',
      '3 · A CRACKED slot is fixed — build around it.',
      '    M flips the rack for fresh letters (25 charge).',
      '4 · Wrong word or empty clock breaks a shard.',
      '    Three shards, five chambers, one run.',
    ];
    lines.forEach((line, i) => text(line, 144, 372 + i * 20, 17, PALETTE.text, 'left'));
    // Records, right.
    box(660, 300, 500, 260, PALETTE.panel, PALETTE.panelEdge);
    text('RECORDS', 684, 336, 22, PALETTE.teal, 'left', true);
    text(`BEST SCORE  ${game.best}`, 684, 384, 22, PALETTE.gold, 'left', true);
    text(`RUNS  ${game.runs}      ·      FULL MIRRORS  ${game.escapes}`, 684, 420, 18, PALETTE.text, 'left');
    text('CONTROLS', 684, 466, 18, PALETTE.teal, 'left', true);
    text('Type A–Z · Backspace erase · Enter submit', 684, 496, 17, PALETTE.text, 'left');
    text('M mirror flip · P pause · click tiles & buttons', 684, 524, 17, PALETTE.text, 'left');
    // Start button.
    box(490, 592, 300, 56, PALETTE.gold, PALETTE.gold);
    text('START RUN  (Enter)', 640, 629, 24, '#1a1405', 'center', true);
    zone(490, 592, 300, 56, 'start');
  }

  function drawOver(game) {
    const s = game.endSummary;
    box(0, 0, FIELD.width, FIELD.height, PALETTE.hall, null);
    text(s.solved === 5 ? 'THE MIRROR IS WHOLE!' : 'THE MIRROR CRACKS', 640, 96, 48, PALETTE.gold, 'center', true);
    text(`Run over — ${s.solved} of ${ROUNDS_PER_RUN} chambers solved · best streak ×${s.bestStreak} · ${s.shardsLeft} shard${s.shardsLeft === 1 ? '' : 's'} left`, 640, 132, 20, PALETTE.muted, 'center');
    // The tally: one line per chamber.
    box(180, 160, 500, 300, PALETTE.panel, PALETTE.panelEdge);
    text('THE TALLY', 204, 196, 22, PALETTE.teal, 'left', true);
    game.results.forEach((result, i) => {
      const y = 232 + i * 34;
      const mark = result.solved ? '✓' : '✗';
      const color = result.solved ? PALETTE.gold : PALETTE.rose;
      text(mark, 204, y, 20, color, 'left', true);
      text(`${result.kind === 'palindrome' ? 'PALINDROME' : 'MIRROR PAIR'}  “${result.word}”`, 232, y, 18, PALETTE.text, 'left');
      text(result.solved ? `+${result.points}` : '0', 640, y, 18, color, 'right', true);
    });
    const y = 232 + game.results.length * 34 + 8;
    context.strokeStyle = PALETTE.panelEdge;
    context.beginPath();
    context.moveTo(204, y - 12);
    context.lineTo(656, y - 12);
    context.stroke();
    text('TOTAL', 204, y + 16, 20, PALETTE.text, 'left', true);
    text(`${s.score}`, 640, y + 16, 24, PALETTE.gold, 'right', true);
    text(`GRADE ${s.grade}`, 204, y + 48, 20, PALETTE.teal, 'left', true);
    text(s.score >= game.best && s.score > 0 ? '★ NEW BEST!' : `BEST ${game.best}`, 640, y + 48, 20, PALETTE.gold, 'right', true);
    // Favour cards for the next run.
    box(720, 160, 380, 300, PALETTE.panel, PALETTE.panelEdge);
    text('CHOOSE A FAVOUR FOR YOUR NEXT RUN', 744, 196, 17, PALETTE.teal, 'left', true);
    game.favours.forEach((favour, i) => {
      const cardY = 216 + i * 76;
      box(744, cardY, 332, 68, '#1b2c47', PALETTE.tileEdge);
      text(favour.name, 760, cardY + 26, 17, PALETTE.gold, 'left', true);
      wrap(favour.text, 760, cardY + 48, 300, 13, PALETTE.muted, 17);
      zone(744, cardY, 332, 68, 'favour', i);
    });
    text('Press Space or click START for a new run', 640, 500, 20, PALETTE.muted, 'center');
    box(490, 528, 300, 56, PALETTE.gold, PALETTE.gold);
    text('NEW RUN  (Enter)', 640, 565, 24, '#1a1405', 'center', true);
    zone(490, 528, 300, 56, 'start');
  }

  /** Paint one frame and remember its clickable zones. */
  function draw(game) {
    zones = [];
    context.setTransform(1, 0, 0, 1, 0, 0);
    context.fillStyle = PALETTE.backdrop;
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.setTransform(view.scale, 0, 0, view.scale, view.x, view.y);
    if (game.screen === SCREEN_TITLE) {
      drawTitle(game);
    } else if (game.screen === SCREEN_OVER) {
      drawOver(game);
    } else {
      context.fillStyle = PALETTE.hall;
      context.fillRect(0, 0, FIELD.width, FIELD.height);
      drawTopBar(game);
      drawChamberList(game);
      drawClue(game);
      drawMirrorMeter(game);
      drawFieldNotes(game);
      drawBoard(game);
      drawBottomBar('Type A–Z to place a letter · Backspace erase · Enter submit · M mirror flip · P pause · click tiles, slots & buttons');
    }
  }

  resize();
  window.addEventListener('resize', resize);
  return {
    draw,
    /** The clickable zones of the last drawn frame, in field coordinates. */
    zones() {
      return zones;
    },
    /** Convert a point relative to the canvas element to field coordinates. */
    toField(relX, relY) {
      const rect = canvas.getBoundingClientRect();
      return { x: (relX * FIELD.width) / rect.width, y: (relY * FIELD.height) / rect.height };
    },
    /** The x of the play cursor, for the playtest hook. */
    cursorX(game) {
      if (!game.round) return 640;
      const word = game.round.chamber.entry.word;
      const n = word.length;
      const total = n * TILE + (n - 1) * TILE_GAP;
      const startX = 640 - total / 2;
      return startX + game.round.cursor * (TILE + TILE_GAP) + TILE / 2;
    },
  };
}
