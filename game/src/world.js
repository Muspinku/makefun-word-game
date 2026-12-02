// The market's rules and state, with no drawing and no browser in it: the coins, the
// rack, the stall, the day, the golden letter, the demand, and every sale. A pure
// module, so the same code can be driven by the game loop, by the screenshot scenes,
// and by a Node test harness. Nothing here allocates after createMarket returns.

import {
  DAILY_DRAW, DAYS, DEMAND_MULTIPLIER, GOLDEN_MULTIPLIER, GOAL_COINS, LETTER_VALUE,
  LETTER_WEIGHT, MARKET_SIZE, MAX_WORD, MIN_WORD, PRICE_MAX_FACTOR,
  PRICE_MIN_FACTOR, RACK_SIZE, START_COINS, START_RACK, lengthMultiplier,
} from './config.js';
import { createRandom, weightedPick } from './random.js';
import { isWord } from './words.js';

export const EVENT_SOLD = 1;
export const EVENT_BOUGHT = 2;
export const EVENT_DAY = 4;
export const EVENT_OVER = 8;

export const DEMAND_LONG = 'long';
export const DEMAND_START = 'start';
export const DEMAND_GOLDEN = 'golden';

/** A demand: what it pays double for, and the words the banner shows for it. */
export function demandText(demand) {
  if (demand.kind === DEMAND_LONG) return `RUSH: words of ${demand.need}+ letters pay DOUBLE today`;
  if (demand.kind === DEMAND_START) return `RUSH: words starting with ${demand.need} pay DOUBLE today`;
  return `RUSH: words with the golden ${demand.need} pay DOUBLE today`;
}

/** Does `word` meet this day's demand? */
export function meetsDemand(word, demand) {
  if (demand.kind === DEMAND_LONG) return word.length >= demand.need;
  if (demand.kind === DEMAND_START) return word[0] === demand.need.toLowerCase();
  return word.includes(demand.need.toLowerCase());
}

/** The price of one letter today: base value times the stall's factor, at least 1. */
export function letterPrice(letter, factor) {
  return Math.max(1, Math.round(LETTER_VALUE[letter] * factor));
}

export function createMarket(seed) {
  const random = createRandom(seed);
  const state = {
    day: 1,
    coins: START_COINS,
    rack: [],
    market: [],
    golden: 'E',
    demand: { kind: DEMAND_LONG, need: 5 },
    tray: [],
    soldWords: [],
    wordsSold: 0,
    bestWord: '',
    bestValue: 0,
    earned: 0,
    spent: 0,
    over: false,
    won: false,
    message: '',
    messageKind: '',
  };

  function drawLetter() {
    return weightedPick(random, LETTER_WEIGHT);
  }

  /** Roll one day's stall: fresh letters, fresh prices, a new golden letter and demand,
   *  plus the morning delivery of free letters into the rack, room allowing. */
  function openDay() {
    state.market = [];
    for (let index = 0; index < MARKET_SIZE; index += 1) {
      const letter = drawLetter();
      const factor = PRICE_MIN_FACTOR + random() * (PRICE_MAX_FACTOR - PRICE_MIN_FACTOR);
      state.market.push({ letter, factor, price: letterPrice(letter, factor), sold: false });
    }
    for (let index = 0; index < DAILY_DRAW && state.rack.length < RACK_SIZE; index += 1) {
      state.rack.push(drawLetter());
    }
    const letters = Object.keys(LETTER_VALUE);
    state.golden = letters[Math.floor(random() * letters.length)];
    const roll = random();
    if (roll < 0.4) state.demand = { kind: DEMAND_LONG, need: 5 };
    else if (roll < 0.75) state.demand = { kind: DEMAND_START, need: letters[Math.floor(random() * letters.length)] };
    else state.demand = { kind: DEMAND_GOLDEN, need: state.golden };
    state.message = `Day ${state.day}: the stall is open. ${demandText(state.demand)}`;
    state.messageKind = 'info';
  }

  function reset() {
    state.day = 1;
    state.coins = START_COINS;
    state.rack = [];
    for (let index = 0; index < START_RACK; index += 1) state.rack.push(drawLetter());
    state.tray = [];
    state.soldWords = [];
    state.wordsSold = 0;
    state.bestWord = '';
    state.bestValue = 0;
    state.earned = 0;
    state.spent = 0;
    state.over = false;
    state.won = false;
    openDay();
  }

  /** The letters in the tray, as one lowercase word. */
  function trayWord() {
    return state.tray.map((tile) => tile.letter.toLowerCase()).join('');
  }

  /** What the tray's word would sell for right now, before any bonus is applied. */
  function trayBaseValue() {
    let sum = 0;
    for (const tile of state.tray) sum += LETTER_VALUE[tile.letter];
    return Math.round(sum * lengthMultiplier(state.tray.length));
  }

  /** The full sale price of the tray's word, bonuses included, or 0 when it cannot sell. */
  function trayValue() {
    const word = trayWord();
    if (word.length < MIN_WORD || !isWord(word)) return 0;
    if (state.soldWords.includes(word)) return 0;
    let value = trayBaseValue();
    if (word.includes(state.golden.toLowerCase())) value = Math.round(value * GOLDEN_MULTIPLIER);
    if (meetsDemand(word, state.demand)) value = Math.round(value * DEMAND_MULTIPLIER);
    return value;
  }

  /** Why the tray's word cannot sell, in the player's own words, or '' when it can. */
  function trayProblem() {
    const word = trayWord();
    if (word.length < MIN_WORD) return `Too short — words need ${MIN_WORD} letters at least.`;
    if (!isWord(word)) return `"${word.toUpperCase()}" is not in the wordbook.`;
    if (state.soldWords.includes(word)) return `"${word.toUpperCase()}" already sold this season.`;
    return '';
  }

  /** Buy the stall tile at `index` into the rack. Returns an event flag. */
  function buy(index) {
    if (state.over) return 0;
    const tile = state.market[index];
    if (!tile || tile.sold) return 0;
    if (state.rack.length >= RACK_SIZE) {
      state.message = 'Rack full — sell a word or sell a letter back first.';
      state.messageKind = 'bad';
      return 0;
    }
    if (state.coins < tile.price) {
      state.message = `Not enough coins — ${tile.letter} costs ${tile.price}.`;
      state.messageKind = 'bad';
      return 0;
    }
    state.coins -= tile.price;
    state.spent += tile.price;
    tile.sold = true;
    state.rack.push(tile.letter);
    state.message = `Bought ${tile.letter} for ${tile.price} coins.`;
    state.messageKind = 'info';
    return EVENT_BOUGHT;
  }

  /** Sell the rack letter at `index` back to the stall at today's price. */
  function sellBack(index) {
    if (state.over) return 0;
    const letter = state.rack[index];
    if (!letter) return 0;
    const stall = state.market.find((tile) => !tile.sold && tile.letter === letter);
    const price = stall ? stall.price : LETTER_VALUE[letter];
    state.rack.splice(index, 1);
    state.coins += price;
    state.message = `Sold ${letter} back for ${price} coins.`;
    state.messageKind = 'info';
    return EVENT_BOUGHT;
  }

  /** Move the rack letter at `index` into the word tray. */
  function pickLetter(index) {
    if (state.over) return 0;
    if (state.tray.length >= MAX_WORD) {
      state.message = `The tray holds ${MAX_WORD} letters at most.`;
      state.messageKind = 'bad';
      return 0;
    }
    const letter = state.rack[index];
    if (!letter) return 0;
    state.rack.splice(index, 1);
    state.tray.push({ letter });
    return 0;
  }

  /** Move the tray letter at `index` back to the rack. */
  function unpickLetter(index) {
    const tile = state.tray[index];
    if (!tile) return 0;
    state.tray.splice(index, 1);
    state.rack.push(tile.letter);
    return 0;
  }

  /** Take the last tray letter back to the rack. */
  function backspace() {
    if (state.tray.length === 0) return 0;
    return unpickLetter(state.tray.length - 1);
  }

  /** Type a letter: if it sits in the rack, move its first copy to the tray. */
  function typeLetter(letter) {
    const upper = letter.toUpperCase();
    const index = state.rack.indexOf(upper);
    if (index === -1) return 0;
    return pickLetter(index);
  }

  /** Sell the tray's word. Returns an event flag. */
  function sellWord() {
    if (state.over) return 0;
    const problem = trayProblem();
    if (problem !== '') {
      state.message = problem;
      state.messageKind = 'bad';
      return 0;
    }
    const word = trayWord();
    const value = trayValue();
    state.coins += value;
    state.earned += value;
    state.wordsSold += 1;
    state.soldWords.push(word);
    if (value > state.bestValue) {
      state.bestValue = value;
      state.bestWord = word;
    }
    const golden = word.includes(state.golden.toLowerCase()) ? ' Golden letter!' : '';
    const rush = meetsDemand(word, state.demand) ? ' RUSH bonus!' : '';
    state.message = `Sold "${word.toUpperCase()}" for ${value} coins!${golden}${rush}`;
    state.messageKind = 'good';
    state.tray = [];
    if (state.coins >= GOAL_COINS) {
      state.over = true;
      state.won = true;
      return EVENT_SOLD | EVENT_OVER;
    }
    return EVENT_SOLD;
  }

  /** Close the shop: the day ends, prices move, a new stall opens — or the season ends. */
  function closeShop() {
    if (state.over) return 0;
    // Unspent tray letters go back to the rack before the day turns.
    while (state.tray.length > 0) unpickLetter(state.tray.length - 1);
    if (state.day >= DAYS) {
      state.over = true;
      state.won = state.coins >= GOAL_COINS;
      state.message = state.won ? 'Season complete — you made it!' : 'Season over — the stall closes.';
      state.messageKind = state.won ? 'good' : 'bad';
      return EVENT_DAY | EVENT_OVER;
    }
    state.day += 1;
    openDay();
    return EVENT_DAY;
  }

  reset();

  return {
    state,
    reset,
    buy,
    sellBack,
    pickLetter,
    unpickLetter,
    backspace,
    typeLetter,
    sellWord,
    closeShop,
    trayWord,
    trayValue,
    trayBaseValue,
    trayProblem,
    demandText: () => demandText(state.demand),
  };
}
