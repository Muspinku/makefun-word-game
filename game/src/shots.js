// The screenshot scenes behind ?shot=cover|play|rush|end. Each one plays the real rules
// forward from a fresh market for a fixed script, steered by a simple autopilot (find the
// best word the rack can spell, sell it; otherwise buy the cheapest letter that unlocks
// a word), so the frame is what a short season really looks like and the same seed
// always gives the same frame. No state is ever set by hand.

import { LETTER_VALUE, lengthMultiplier } from './config.js';
import { meetsDemand } from './world.js';
import { WORD_SET } from './words.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';

/** What `word` would sell for today, bonuses included. */
export function valueWord(word, state) {
  let sum = 0;
  for (const letter of word.toUpperCase()) sum += LETTER_VALUE[letter];
  let value = Math.round(sum * lengthMultiplier(word.length));
  if (word.includes(state.golden.toLowerCase())) value = Math.round(value * 1.5);
  if (meetsDemand(word, state.demand)) value = Math.round(value * 2);
  return value;
}

/** Can `word` be spelled from these rack letters, each used once? */
export function formable(word, rack) {
  const left = [...rack];
  for (const letter of word.toUpperCase()) {
    const index = left.indexOf(letter);
    if (index === -1) return false;
    left.splice(index, 1);
  }
  return true;
}

/** The best-paying word the rack can spell right now, or null. */
export function findBestWord(rack, state) {
  let best = null;
  let bestValue = 0;
  for (const word of WORD_SET) {
    if (state.soldWords.includes(word)) continue;
    if (!formable(word, rack)) continue;
    const value = valueWord(word, state);
    if (value > bestValue) {
      bestValue = value;
      best = word;
    }
  }
  return best;
}

/** Spell `word` from the rack into the tray, letter by letter, through the real rules. */
export function spellWord(market, word) {
  for (const letter of word.toUpperCase()) {
    const index = market.state.rack.indexOf(letter);
    if (index === -1) return false;
    market.pickLetter(index);
  }
  return true;
}

/** The cheapest stall tile whose letter unlocks a word from the rack, or -1. */
function findEnablingBuy(market) {
  const state = market.state;
  let bestIndex = -1;
  let bestPrice = Infinity;
  for (let index = 0; index < state.market.length; index += 1) {
    const tile = state.market[index];
    if (tile.sold || tile.price >= bestPrice || tile.price > state.coins) continue;
    const rack = [...state.rack, tile.letter];
    if (findBestWord(rack, state) !== null) {
      bestIndex = index;
      bestPrice = tile.price;
    }
  }
  return bestIndex;
}

/** How many of `word`'s letters the rack already covers, each used once. */
function coverage(rack, word) {
  const left = [...rack];
  let covered = 0;
  for (const letter of word.toUpperCase()) {
    const index = left.indexOf(letter);
    if (index === -1) continue;
    left.splice(index, 1);
    covered += 1;
  }
  return covered;
}

/** The best-paying word the rack can spell that also pays a bonus (golden letter or
 *  the day's RUSH demand), or null. */
export function findBestBonusWord(rack, state) {
  let best = null;
  let bestValue = 0;
  for (const word of WORD_SET) {
    if (state.soldWords.includes(word)) continue;
    if (!word.includes(state.golden.toLowerCase()) && !meetsDemand(word, state.demand)) continue;
    if (!formable(word, rack)) continue;
    const value = valueWord(word, state);
    if (value > bestValue) {
      bestValue = value;
      best = word;
    }
  }
  return best;
}

/** The stall tile whose letter gets the rack closest to a bonus-paying word, cheapest
 *  on a tie — for steering the rush scene toward a sale that shows the bonus. Returns
 *  -1 when no stall letter gets the rack any closer to a bonus word. */
function findBonusBuy(market) {
  const state = market.state;
  let bestIndex = -1;
  let bestShare = 0;
  let bestPrice = Infinity;
  for (let index = 0; index < state.market.length; index += 1) {
    const tile = state.market[index];
    if (tile.sold || tile.price > state.coins) continue;
    const rack = [...state.rack, tile.letter];
    let share = 0;
    for (const word of WORD_SET) {
      if (state.soldWords.includes(word)) continue;
      if (!word.includes(state.golden.toLowerCase()) && !meetsDemand(word, state.demand)) continue;
      share = Math.max(share, coverage(rack, word) / word.length);
    }
    if (share > bestShare || (share === bestShare && tile.price < bestPrice)) {
      bestShare = share;
      bestPrice = tile.price;
      bestIndex = index;
    }
  }
  return bestIndex;
}
function findProgressBuy(market) {
  const state = market.state;
  let bestIndex = -1;
  let bestShare = -1;
  let bestPrice = Infinity;
  for (let index = 0; index < state.market.length; index += 1) {
    const tile = state.market[index];
    if (tile.sold || tile.price > state.coins) continue;
    const rack = [...state.rack, tile.letter];
    let share = 0;
    for (const word of WORD_SET) {
      if (state.soldWords.includes(word)) continue;
      share = Math.max(share, coverage(rack, word) / word.length);
    }
    if (share > bestShare || (share === bestShare && tile.price < bestPrice)) {
      bestShare = share;
      bestPrice = tile.price;
      bestIndex = index;
    }
  }
  return bestIndex;
}

/** Play one day the way a sensible trader would: sell the best word, else buy the
 *  cheapest letter that unlocks one, else buy the letter that gets closest to a word,
 *  then close the shop. */
export function playDay(market) {
  for (let step = 0; step < 60 && !market.state.over; step += 1) {
    const word = findBestWord(market.state.rack, market.state);
    if (word !== null) {
      spellWord(market, word);
      market.sellWord();
      continue;
    }
    const buyIndex = findEnablingBuy(market);
    if (buyIndex !== -1) {
      market.buy(buyIndex);
      continue;
    }
    const progressIndex = findProgressBuy(market);
    if (progressIndex === -1) break;
    market.buy(progressIndex);
  }
  if (!market.state.over) market.closeShop();
}

/** Play a whole season, day by day, until the season ends. */
export function playSeason(market) {
  while (!market.state.over) playDay(market);
}

/**
 * Set `market` to the named scene (cover, play, rush or end) and return the screen to
 * draw over it and the best score to show. The market is already fresh from its
 * constructor: no reset here, so a staged season matches the one the Node harness
 * plays from the same seed.
 */
export function stageShot(name, market) {
  if (name === 'rush') {
    // Hunt for a bonus-paying sale: each day, buy letters toward a golden or RUSH word
    // until one is spellable, then sell it so the message shows the bonus. A day with
    // no bonus word in reach is played out normally and the hunt moves to the next day.
    for (let day = 0; day < 10 && !market.state.over; day += 1) {
      for (let step = 0; step < 12; step += 1) {
        const bonus = findBestBonusWord(market.state.rack, market.state);
        if (bonus !== null) {
          spellWord(market, bonus);
          market.sellWord();
          return { screen: SCREEN_PLAY, best: 0 };
        }
        if (market.state.rack.length >= 9) break;
        const buyIndex = findBonusBuy(market);
        if (buyIndex === -1) break;
        market.buy(buyIndex);
      }
      playDay(market);
    }
    return { screen: market.state.over ? SCREEN_OVER : SCREEN_PLAY, best: market.state.coins };
  }
  if (name === 'play') {
    // Buy letters until a word is spellable, then spell it into the tray and leave it
    // there with its value showing.
    for (let step = 0; step < 12; step += 1) {
      const word = findBestWord(market.state.rack, market.state);
      if (word !== null) {
        spellWord(market, word);
        return { screen: SCREEN_PLAY, best: 0 };
      }
      const buyIndex = findEnablingBuy(market);
      if (buyIndex === -1) return { screen: SCREEN_PLAY, best: 0 };
      market.buy(buyIndex);
    }
    return { screen: SCREEN_PLAY, best: 0 };
  }
  if (name === 'end') {
    playSeason(market);
    return { screen: SCREEN_OVER, best: market.state.coins };
  }
  return { screen: SCREEN_TITLE, best: 0 };
}
