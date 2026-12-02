// Every tuning number, colour and layout rect in one place. The playfield is a fixed
// 1280x720 logical area; the renderer scales it to the window, so no rule below depends
// on the screen size. Word Market: buy letters low, sell words high.

export const FIELD = { width: 1280, height: 720 };

/** The simulation's fixed step, in seconds: 60 updates a second whatever the display's rate. */
export const STEP = 1 / 60;

/** A season lasts this many market days; reach the goal by the end of day 10 to win. */
export const DAYS = 10;
export const START_COINS = 50;
export const GOAL_COINS = 500;

/** Free letters delivered to the rack each morning, room allowing: the stall never
 *  leaves a trader with an empty rack. */
export const DAILY_DRAW = 3;

/** Rack and market sizes. */
export const RACK_SIZE = 9;
export const MARKET_SIZE = 12;
export const START_RACK = 7;

/** A word must be at least this long, and the wordbook holds words up to this long. */
export const MIN_WORD = 3;
export const MAX_WORD = 7;

/** Letter base values: what a letter is worth inside a word, and what its price orbits. */
export const LETTER_VALUE = {
  A: 1, B: 3, C: 3, D: 2, E: 1, F: 4, G: 2, H: 4, I: 1, J: 8, K: 5, L: 1,
  M: 3, N: 1, O: 1, P: 3, Q: 10, R: 1, S: 1, T: 1, U: 1, V: 4, W: 4, X: 8,
  Y: 4, Z: 10,
};

/** How often each letter is drawn, by weight: common letters flood the market. */
export const LETTER_WEIGHT = {
  A: 9, B: 2, C: 2, D: 4, E: 12, F: 2, G: 3, H: 2, I: 9, J: 1, K: 1, L: 4,
  M: 2, N: 6, O: 8, P: 2, Q: 1, R: 6, S: 6, T: 9, U: 4, V: 2, W: 2, X: 1,
  Y: 2, Z: 1,
};

/** Word value = sum of letter values x length multiplier, rounded. */
export function lengthMultiplier(length) {
  if (length <= 3) return 2;
  if (length === 4) return 3;
  if (length === 5) return 4;
  if (length === 6) return 5;
  return 6;
}

/** Golden-letter bonus and demand bonus, as multipliers on the word's value. */
export const GOLDEN_MULTIPLIER = 1.5;
export const DEMAND_MULTIPLIER = 2;

/** Market prices: each letter's price is its base value times a daily factor that
 *  wanders between these bounds, so buying low and selling high is a real skill. */
export const PRICE_MIN_FACTOR = 0.4;
export const PRICE_MAX_FACTOR = 1.6;

/** Layout: every rect the renderer draws and the pointer code hit-tests, in FIELD units. */
export const TILE = { width: 84, height: 80, gap: 12 };
export const MARKET_ROW = {
  y: 148,
  x: 70,
  labelY: 126,
};
export const RACK_ROW = {
  y: 292,
  x: 214,
  labelY: 270,
};
export const TRAY_ROW = {
  y: 436,
  x: 214,
  labelY: 414,
};
export const BUTTONS = {
  y: 556,
  height: 52,
  sellWord: { x: 250, width: 240 },
  sellMode: { x: 520, width: 240 },
  closeShop: { x: 790, width: 240 },
};
export const MESSAGE_Y = 648;
export const HINT_Y = 692;

/** Where the best result is kept between visits (this browser only). */
export const BEST_KEY = 'word-market.best';

export const PALETTE = {
  backdrop: '#f7ead1',
  paper: '#fff8e7',
  wood: '#8b5a2b',
  woodDark: '#6b4423',
  stall: '#a06a35',
  text: '#2b2118',
  muted: '#7a6a55',
  gold: '#d9a441',
  goldBright: '#f2c94c',
  green: '#2e5d43',
  greenLight: '#e3efe4',
  red: '#b3402e',
  redLight: '#fbe9e5',
  tile: '#fffdf6',
  tileEdge: '#cbb593',
  slot: '#efe3c8',
  slotEdge: '#d8c49a',
  tray: '#eaf3e6',
  trayEdge: '#9db894',
  button: '#2e5d43',
  buttonText: '#fff8e7',
  buttonGold: '#d9a441',
  shadow: 'rgba(43, 33, 24, 0.25)',
};

export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';
