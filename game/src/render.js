// Drawing only: the market's state and the current screen in, pixels out. The 1280x720
// playfield is scaled to fit the window and centred, the margin filled with the backdrop
// colour. Flat shapes and canvas text for the stall, the rack, the tray and the panels.
// Text that holds a number is rebuilt only when the number changes, so a frame allocates
// nothing. The same rects the renderer draws are the ones pointer clicks hit-test.

import {
  BUTTONS, FIELD, FONT, GOAL_COINS, MARKET_ROW, PALETTE, RACK_ROW, TILE,
  TRAY_ROW, HINT_Y, MESSAGE_Y,
} from './config.js';
import { demandText } from './world.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_OVER = 'over';

/** The panel's width; its height grows with its lines: room for the title, the lines and the prompt. */
const PANEL = { width: 780, top: 128, line: 32, bottom: 64 };

function cachedLabel(prefix) {
  let value = null;
  let text = '';
  return function label(next) {
    if (next !== value) {
      value = next;
      text = prefix + next;
    }
    return text;
  };
}

export function marketTileRect(index) {
  return {
    x: MARKET_ROW.x + index * (TILE.width + TILE.gap),
    y: MARKET_ROW.y,
    width: TILE.width,
    height: TILE.height,
  };
}

export function rackSlotRect(index) {
  return {
    x: RACK_ROW.x + index * (TILE.width + TILE.gap),
    y: RACK_ROW.y,
    width: TILE.width,
    height: TILE.height,
  };
}

export function traySlotRect(index) {
  return {
    x: TRAY_ROW.x + index * (TILE.width + TILE.gap),
    y: TRAY_ROW.y,
    width: TILE.width,
    height: TILE.height,
  };
}

export function buttonRects() {
  return {
    sellWord: { x: BUTTONS.sellWord.x, y: BUTTONS.y, width: BUTTONS.sellWord.width, height: BUTTONS.height },
    sellMode: { x: BUTTONS.sellMode.x, y: BUTTONS.y, width: BUTTONS.sellMode.width, height: BUTTONS.height },
    closeShop: { x: BUTTONS.closeShop.x, y: BUTTONS.y, width: BUTTONS.closeShop.width, height: BUTTONS.height },
  };
}

function inside(rect, x, y) {
  return x >= rect.x && x < rect.x + rect.width && y >= rect.y && y < rect.y + rect.height;
}

/** Which market tile, rack slot, tray slot or button a field point lands on, or null. */
export function hitAt(state, x, y) {
  const buttons = buttonRects();
  for (const name of Object.keys(buttons)) {
    if (inside(buttons[name], x, y)) return { kind: 'button', name };
  }
  for (let index = 0; index < state.market.length; index += 1) {
    if (inside(marketTileRect(index), x, y)) return { kind: 'market', index };
  }
  for (let index = 0; index < state.rack.length; index += 1) {
    if (inside(rackSlotRect(index), x, y)) return { kind: 'rack', index };
  }
  for (let index = 0; index < state.tray.length; index += 1) {
    if (inside(traySlotRect(index), x, y)) return { kind: 'tray', index };
  }
  return null;
}

export function createRenderer(canvas) {
  const context = canvas.getContext('2d');
  const view = { scale: 1, x: 0, y: 0 };
  const coinsLabel = cachedLabel('Coins ');
  const dayLabel = cachedLabel('Day ');
  const bestLabel = cachedLabel('Best ');
  const valueLabel = cachedLabel('Worth ');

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
  function text(value, x, y, size, color, align, bold) {
    const key = `${size}${bold ? 'b' : ''}`;
    if (!fonts.has(key)) fonts.set(key, `${bold ? '700 ' : ''}${size}px ${FONT}`);
    context.font = fonts.get(key);
    context.fillStyle = color;
    context.textAlign = align;
    context.fillText(value, x, y);
  }

  function roundRect(x, y, width, height, radius) {
    context.beginPath();
    context.moveTo(x + radius, y);
    context.arcTo(x + width, y, x + width, y + height, radius);
    context.arcTo(x + width, y + height, x, y + height, radius);
    context.arcTo(x, y + height, x, y, radius);
    context.arcTo(x, y, x + width, y, radius);
    context.closePath();
  }

  function drawAwning() {
    const stripe = 80;
    for (let x = 0; x < FIELD.width; x += stripe) {
      context.fillStyle = (x / stripe) % 2 === 0 ? PALETTE.wood : PALETTE.gold;
      context.fillRect(x, 0, stripe, 26);
    }
    context.fillStyle = PALETTE.woodDark;
    context.fillRect(0, 26, FIELD.width, 4);
  }

  function drawTopBar(state, best) {
    context.textBaseline = 'alphabetic';
    text('WORD MARKET', 24, 66, 30, PALETTE.text, 'left', true);
    text('Buy letters low. Sell words high.', 250, 64, 18, PALETTE.muted, 'left');
    text(dayLabel(`${state.day} / 10`), FIELD.width - 560, 66, 26, PALETTE.text, 'left', true);
    text(coinsLabel(state.coins), FIELD.width - 380, 66, 26, PALETTE.gold, 'left', true);
    text(`Goal ${GOAL_COINS}`, FIELD.width - 220, 66, 26, PALETTE.text, 'left', true);
    text(bestLabel(best), FIELD.width - 24, 66, 18, PALETTE.muted, 'right');
  }

  function drawDemand(state) {
    const label = `★ Golden letter ${state.golden} pays +50%  •  ${demandText(state.demand)}`;
    context.fillStyle = PALETTE.green;
    roundRect(70, 76, FIELD.width - 140, 36, 18);
    context.fill();
    text(label, FIELD.width / 2, 100, 19, PALETTE.buttonText, 'center', true);
  }

  function drawMarket(state) {
    text("TODAY'S STALL — click a letter to buy it", MARKET_ROW.x, MARKET_ROW.labelY, 18, PALETTE.muted, 'left', true);
    for (let index = 0; index < state.market.length; index += 1) {
      const tile = state.market[index];
      const rect = marketTileRect(index);
      const golden = tile.letter === state.golden;
      context.fillStyle = tile.sold ? PALETTE.slot : PALETTE.tile;
      roundRect(rect.x, rect.y, rect.width, rect.height, 10);
      context.fill();
      context.lineWidth = golden ? 4 : 2;
      context.strokeStyle = golden ? PALETTE.gold : PALETTE.tileEdge;
      context.stroke();
      if (tile.sold) {
        text('SOLD', rect.x + rect.width / 2, rect.y + 50, 16, PALETTE.muted, 'center', true);
        continue;
      }
      text(tile.letter, rect.x + rect.width / 2, rect.y + 48, 40, golden ? PALETTE.gold : PALETTE.text, 'center', true);
      text(`${tile.price}c`, rect.x + rect.width / 2, rect.y + 70, 16, PALETTE.muted, 'center');
      if (golden) text('★', rect.x + rect.width - 14, rect.y + 22, 18, PALETTE.gold, 'center');
    }
  }

  function drawRack(state, sellMode) {
    const label = sellMode
      ? 'YOUR RACK — SELL MODE: click a letter to sell it back'
      : 'YOUR RACK — click letters to spell, or just type';
    text(label, RACK_ROW.x, RACK_ROW.labelY, 18, sellMode ? PALETTE.red : PALETTE.muted, 'left', true);
    for (let index = 0; index < 9; index += 1) {
      const rect = rackSlotRect(index);
      context.fillStyle = PALETTE.slot;
      roundRect(rect.x, rect.y, rect.width, rect.height, 10);
      context.fill();
      context.lineWidth = 2;
      context.strokeStyle = PALETTE.slotEdge;
      context.stroke();
      const letter = state.rack[index];
      if (!letter) continue;
      text(letter, rect.x + rect.width / 2, rect.y + 48, 40, sellMode ? PALETTE.red : PALETTE.text, 'center', true);
    }
  }

  function drawTray(state, trayValue, problem) {
    text('YOUR WORD', TRAY_ROW.x, TRAY_ROW.labelY, 18, PALETTE.muted, 'left', true);
    for (let index = 0; index < 9; index += 1) {
      const rect = traySlotRect(index);
      context.fillStyle = PALETTE.tray;
      roundRect(rect.x, rect.y, rect.width, rect.height, 10);
      context.fill();
      context.lineWidth = 2;
      context.strokeStyle = PALETTE.trayEdge;
      context.stroke();
      const tile = state.tray[index];
      if (!tile) continue;
      const golden = tile.letter === state.golden;
      text(tile.letter, rect.x + rect.width / 2, rect.y + 52, 42, golden ? PALETTE.gold : PALETTE.green, 'center', true);
    }
    if (state.tray.length > 0) {
      if (problem) text(problem, FIELD.width / 2, TRAY_ROW.y + 108, 20, PALETTE.red, 'center', true);
      else text(`${valueLabel(trayValue)} coins`, FIELD.width / 2, TRAY_ROW.y + 108, 22, PALETTE.green, 'center', true);
    }
  }

  function drawButtons(sellMode) {
    const buttons = buttonRects();
    const drawButton = (rect, label, fill, fg) => {
      context.fillStyle = fill;
      roundRect(rect.x, rect.y, rect.width, rect.height, 10);
      context.fill();
      text(label, rect.x + rect.width / 2, rect.y + 34, 20, fg, 'center', true);
    };
    drawButton(buttons.sellWord, 'SELL WORD  (Enter)', PALETTE.button, PALETTE.buttonText);
    drawButton(
      buttons.sellMode,
      sellMode ? 'SELL LETTER: ON  (S)' : 'SELL LETTER  (S)',
      sellMode ? PALETTE.red : PALETTE.buttonGold,
      sellMode ? '#fff8e7' : PALETTE.text,
    );
    drawButton(buttons.closeShop, 'CLOSE SHOP  (N)', PALETTE.wood, PALETTE.buttonText);
  }

  function drawMessage(state) {
    if (!state.message) return;
    const color = state.messageKind === 'good' ? PALETTE.green : state.messageKind === 'bad' ? PALETTE.red : PALETTE.muted;
    text(state.message, FIELD.width / 2, MESSAGE_Y, 20, color, 'center', true);
  }

  function drawHint() {
    text('Click or type letters to spell  •  Enter sells the word  •  S toggles sell-back  •  N closes the shop  •  P pauses',
      FIELD.width / 2, HINT_Y, 16, PALETTE.muted, 'center');
  }

  function drawField(state, best, sellMode, trayValue, problem) {
    context.fillStyle = PALETTE.backdrop;
    context.fillRect(0, 0, FIELD.width, FIELD.height);
    drawAwning();
    drawTopBar(state, best);
    drawDemand(state);
    drawMarket(state);
    drawRack(state, sellMode);
    drawTray(state, trayValue, problem);
    drawButtons(sellMode);
    drawMessage(state);
    drawHint();
  }

  function drawPanel(title, lines, prompt, promptColor) {
    const height = PANEL.top + lines.length * PANEL.line + PANEL.bottom;
    const x = (FIELD.width - PANEL.width) / 2;
    const y = (FIELD.height - height) / 2;
    context.fillStyle = PALETTE.shadow;
    roundRect(x + 6, y + 8, PANEL.width, height, 16);
    context.fill();
    context.fillStyle = PALETTE.paper;
    roundRect(x, y, PANEL.width, height, 16);
    context.fill();
    context.lineWidth = 3;
    context.strokeStyle = PALETTE.wood;
    context.stroke();
    context.textBaseline = 'alphabetic';
    text(title, FIELD.width / 2, y + 74, 46, PALETTE.text, 'center', true);
    for (let index = 0; index < lines.length; index += 1) {
      text(lines[index], FIELD.width / 2, y + PANEL.top + index * PANEL.line, 21, PALETTE.muted, 'center');
    }
    text(prompt, FIELD.width / 2, y + height - 34, 22, promptColor, 'center', true);
  }

  const TITLE_LINES = [
    'Buy letters low. Sell words high.',
    '',
    'Each day the stall sells 12 letters at prices that move.',
    'Buy the letters you need, spell a real word from your rack,',
    'and sell it: longer words and rare letters pay much more.',
    'Words with the golden letter pay +50%; the daily RUSH pays double.',
    'Sell a letter back when its price is high. Reach 500 coins in 10 days.',
    '',
    'Click or type letters to spell  •  Enter sells the word',
    'S toggles sell-back  •  N closes the shop  •  P pauses',
  ];

  /** Paint one frame: the field, then a panel for the screen the game is on. */
  function draw(state, screen, best, sellMode, trayValue, problem) {
    context.setTransform(1, 0, 0, 1, 0, 0);
    context.fillStyle = PALETTE.backdrop;
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.setTransform(view.scale, 0, 0, view.scale, view.x, view.y);
    drawField(state, best, sellMode, trayValue, problem);
    if (screen === SCREEN_TITLE) {
      const lines = [...TITLE_LINES];
      if (best > 0) lines.push(`Best season so far: ${best} coins`);
      drawPanel('WORD MARKET', lines, 'Press Space or click to open the shop', PALETTE.green);
      return;
    }
    if (screen === SCREEN_PAUSED) {
      drawPanel('Paused', ['The stall will wait for you.'], 'Press P to keep trading', PALETTE.gold);
      return;
    }
    if (screen === SCREEN_OVER) {
      const won = state.won;
      const lines = [
        won ? 'You reached the goal — Market Master!' : `The season ends at ${state.coins} coins — ${GOAL_COINS} was the goal.`,
        '',
        `Words sold: ${state.wordsSold}   •   Coins earned: ${state.earned}   •   Coins spent: ${state.spent}`,
        state.bestWord ? `Best sale: "${state.bestWord.toUpperCase()}" for ${state.bestValue} coins` : 'No word sold this season.',
        '',
        `Best season: ${Math.max(best, state.coins)} coins`,
      ];
      drawPanel(won ? 'MARKET MASTER!' : 'SEASON OVER', lines, 'Press Space or click to play again', won ? PALETTE.green : PALETTE.red);
    }
  }

  /** A canvas-pixel point in FIELD coordinates, for hit-testing pointer clicks. */
  function fieldPoint(px, py) {
    return { x: (px - view.x) / view.scale, y: (py - view.y) / view.scale };
  }

  resize();
  window.addEventListener('resize', resize);
  return { draw, fieldPoint };
}
