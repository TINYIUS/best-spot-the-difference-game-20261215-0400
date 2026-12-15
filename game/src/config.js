// Double Take — every layout and tuning number in one place.
// The playfield is a fixed 1280x720 logical area; the renderer scales it to
// the window, so no rule depends on the screen size. Each picture is drawn
// in its own 560x440 scene space and placed, unscaled, in a framed panel.

export const FIELD = { width: 1280, height: 720 };
export const SCENE = { width: 560, height: 440 };

/** The two picture frames (outer) and where the scene itself sits inside. */
export const PANELS = [
  { frameX: 16, frameY: 104, x: 28, y: 116 },
  { frameX: 680, frameY: 104, x: 692, y: 116 },
];
export const FRAME = { width: 584, height: 464 };

export const SCORE = {
  find: 100,          // per difference found
  swiftBonus: 50,     // extra when found within swiftWindow of the last find
  swiftWindow: 12,    // seconds
  wrong: -25,         // per wrong click
  wrongTime: 5,       // seconds added to the clock per wrong click
  hint: -50,          // per hint used
  hintsPerLevel: 3,
  levelBonus: 250,    // finishing a picture
  flawlessBonus: 300 // finishing with no mistakes and no hints
};

export const PALETTE = {
  backdrop: '#101a33',
  backdrop2: '#24365f',
  panel: '#fdf6e9',
  ink: '#22304d',
  muted: '#a7b8d8',
  accent: '#ffb703',
  accent2: '#fb7185',
  good: '#22c55e',
  goodDark: '#15803d',
  bad: '#ef4444',
  chip: '#2b3d66',
  chipEdge: '#55709f',
  gold: '#e8b13c',
  teal: '#2dd4bf',
};

export const FONT = '"Avenir Next", "Trebuchet MS", system-ui, -apple-system, "Segoe UI", sans-serif';

/** Where the best total score is kept between visits (this browser only). */
export const BEST_KEY = 'double-take.best';
export const UNLOCK_KEY = 'double-take.unlocked';
