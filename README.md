# 🛒 Word Market — Buy letters low. Sell words high.

[![make.fun](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)
[![rank](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/Muspinku/makefun-word-game/rank.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)
[![reward](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/Muspinku/makefun-word-game/reward.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)

An entry for [make.fun's "Build a Word Game People Want to Play" bounty](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01): a word game crossed with a market stall. Letters have prices that move every day — buy them cheap, spell real words from your rack, and sell the words for coins. Reach 500 coins in 10 market days to become Market Master.

## The twist

Most word games hand you letters for free. Here letters are the commodity: each day the stall sells 12 letters at prices that wander, rare letters (Q, Z, J, X) cost far more than common ones, and every word you sell is priced from the letters inside it — longer words and rarer letters pay much more. Two daily twists keep every season different:

- **Golden letter** — one letter each day pays +50% inside any word that holds it.
- **RUSH demand** — each day one kind of word pays double: long words (5+ letters), words starting with one letter, or words holding the golden letter.

And the trader's move: sell a rack letter back to the stall when its price is high. Buy low, spell high, sell high.

## How to play

Open `game/index.html` in a desktop browser (or run `node serve.ts` and visit http://localhost:8080). No build step, no network — plain static files.

- **Buy** — click a stall letter to buy it into your rack (9 slots max). Each morning 3 free letters are delivered.
- **Spell** — click rack letters in order, or just type the letters. Click a tray letter to put it back.
- **Sell the word** — press Enter or the SELL WORD button. The word must be in the wordbook (2,387 common English words, 3–7 letters) and can only be sold once per season. Value = letter values × length multiplier (3 letters ×2 up to 7 letters ×6), then golden +50% and RUSH ×2.
- **Sell a letter back** — press S (or the SELL LETTER button), then click a rack letter to sell it at today's stall price.
- **Close the shop** — press N (or the CLOSE SHOP button). Prices move, a new stall opens, a new golden letter and RUSH are drawn. Day 10 ends the season.
- **Win** — reach 500 coins. Best season is saved in the browser.

## Files

| File | Job |
| --- | --- |
| `game/index.html` | The page: a 1280×720 canvas, nothing else |
| `game/src/config.js` | Every tuning number, price rule, layout rect and colour |
| `game/src/words.js` | The wordbook: 2,387 common English words, by length |
| `game/src/random.js` | Seeded random (mulberry32) + weighted letter draws |
| `game/src/world.js` | The market's rules and state: coins, rack, stall, days, sales |
| `game/src/input.js` | Keyboard + pointer input, queued so no press is lost |
| `game/src/render.js` | Canvas drawing: stall, rack, tray, buttons, panels |
| `game/src/shots.js` | Screenshot scenes: an autopilot plays the real rules forward |
| `game/src/main.js` | Boot, the frame loop, screen flow, the `?shot=` hook |
| `main.ts` | The hand-in program: copies game/ + screenshots/ and writes dossier.json |
| `serve.ts` | Tiny static server for local play (`node serve.ts`) |
| `vendor/makefun-game.ts` | The dossier library, unchanged from the kit |

## Screenshots

Staged through the game's own `?shot=<name>&seed=7` hook — the same real game, played forward by its own rules, never a mockup:

| file | shows |
| --- | --- |
| `screenshots/1-cover.jpg` | Title screen with the rules, controls and the twist |
| `screenshots/2-play.jpg` | Mid-season trading: stall, rack, a word spelled in the tray with its value |
| `screenshots/3-rush.jpg` | A bonus sale on Day 3: "AGE" sold for 24 coins — Golden letter + RUSH bonus |
| `screenshots/4-end.jpg` | End of season: final coins, words sold, best sale |

## Balance

A greedy autopilot that always sells the best word and buys the cheapest letter that unlocks one wins 20 of 40 seeded seasons (median 500 coins, 37 words sold) — winnable, never free.
