// Every tuning number and colour in one place for MIRROR LEXICON. The playfield is a fixed
// 1280x720 logical area; the renderer scales it to the window, so no rule below depends on the
// screen size. A mirror hall: deep teal glass, silver mirror lines, gold for a true mirror word.

export const FIELD = { width: 1280, height: 720 };

/** The simulation's fixed step, in seconds: 60 updates a second whatever the display's rate. */
export const STEP = 1 / 60;

/** Seconds on the clock for each chamber (round). */
export const ROUND_TIME = 45;

/** Shards a run starts with: a wrong word or a timed-out chamber breaks one. */
export const SHARDS = 3;

/** Chambers (rounds) in one run. */
export const ROUNDS_PER_RUN = 5;

/** Letters on the rack each round. */
export const RACK_SIZE = 9;

/** Mirror charge: a flip costs this much; a solved word refunds this much. */
export const FLIP_COST = 25;
export const SOLVE_REFUND = 25;

/** Points: a solved word, each second left on the clock, each streak step, a mirror pair. */
export const POINTS = { word: 100, perSecond: 5, streak: 25, pair: 150 };

export const PALETTE = {
  backdrop: '#0c1220',
  hall: '#101a2c',
  floor: '#0a0f1c',
  panel: '#16233a',
  panelEdge: '#2b3d5c',
  mirror: '#c8d4e0',
  mirrorDim: '#5f7089',
  gold: '#f2c94c',
  teal: '#4fd1c5',
  tealDim: '#2a7f78',
  rose: '#e5534b',
  violet: '#b48ce8',
  text: '#eef1f5',
  muted: '#93a0b5',
  tile: '#223350',
  tileEdge: '#3d5478',
  rack: '#1b2c47',
};

export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';

/** Where the best score is kept between visits (this browser only). */
export const BEST_KEY = 'mirror-lexicon.best';
export const RUNS_KEY = 'mirror-lexicon.runs';
