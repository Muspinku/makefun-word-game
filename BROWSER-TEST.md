# Browser test — Word Market

Tested 2026-12-03 (WIB) in headless Chromium (`chrome-headless-shell`, 1280x720)
against the game served locally with `node serve.ts`, driven over CDP with real key
and pointer events. No console errors and no exceptions in any run. Screenshots are
staged through the game's own `?shot=<name>&seed=7` hook: the same real game, played
forward by its own rules, never a mockup.

## Play checks (all pass)

- Space starts the game from the title screen; N closes the shop and opens Day 2
  with new prices, a new golden letter and a new RUSH demand
- Typing BOAT from the live rack sells it for 18 coins (B3+O1+A1+T1 = 6, x3 for
  4 letters); the sale message and the coin count update
- Clicking a stall tile with a full rack is refused with "Rack full — sell a word
  or sell a letter back first."; buying with too few coins is refused the same way
- An unspellable tray ("XZQ") is refused as "not in the wordbook" and costs nothing;
  a word already sold this season is refused as "already sold"
- P pauses and unpauses; the stall waits while paused
- A full season ends at Day 10 (or at 500 coins, "MARKET MASTER!") with words sold,
  coins earned/spent and the best sale; Space or click starts a new season
- Best season is saved in localStorage and shown in the top bar

## Balance (Node harness, same rules)

- A greedy autopilot (always sell the best word, buy the cheapest letter that unlocks
  one) wins 20 of 40 seeded seasons — median 500 coins, 37 words sold. Winnable,
  never free.

## Screenshots (all real renders, 1280x720, each under 256 KiB)

| file | shows |
| --- | --- |
| `screenshots/1-cover.jpg` | Title screen with the rules, controls and the twist |
| `screenshots/2-play.jpg` | Day 1 trading: stall with prices, rack, ROYAL spelled in the tray, "Worth 32 coins" |
| `screenshots/3-rush.jpg` | Day 3 bonus sale: "AGE" sold for 24 coins — Golden letter + RUSH bonus |
| `screenshots/4-end.jpg` | MARKET MASTER! — 526 coins on Day 9, 43 words sold, best sale "HEAL" for 64 coins |

## Audit fixes (2026-12-03)

1. The economy was unwinnable at first (autopilot 0/40, median 86 coins): word
   values were too low and the rack starved after each sale. Fixed by raising the
   length multipliers (3 letters x2 up to 7 letters x6), narrowing the price factors
   (0.4–1.6), and delivering 3 free letters each morning. Autopilot now wins 20/40.
2. The rush scene bought letters until the rack filled and showed no sale. Fixed by
   steering the scene's buys toward bonus-paying words and hunting across days until
   a golden/RUSH sale lands; it now shows "AGE" for 24 coins with both bonuses.
3. The end scene re-rolled the market (a second reset) so its seed did not match the
   tested season. Fixed by staging from the constructor's fresh market; seed 7 now
   ends as MARKET MASTER with 526 coins, matching the Node harness.
4. Removed a dead export (`SELLBACK_FALLBACK`) from `config.js`.
5. The wordbook was missing everyday words players try first (apple, banana, house,
   friend, mother, ...): 38 common words plus ~190 more were added; 2,387 words now.

## Dossier reproducibility

`MAKEFUN_OUTPUT_DIR=out node main.ts` run twice on the final tree produces
byte-identical `dossier.json` (491,913 bytes, sha256
`263f05d46853d41a79d0c693871953f9ee4d04823083681fb1170b4807183541`): 4 screenshots,
`game/` 88 KB, no `http` / fetch / eval references.
