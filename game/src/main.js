// Boot and the one loop: input is read every frame and the renderer paints what is
// there. The market is turn-based, so the loop has no simulation step: it dispatches
// key presses and pointer clicks to the market's rules and redraws. The game moves
// between four screens: title, play, paused and game over.
//
// ?seed=N fixes the market's letters and prices. ?shot=cover|play|rush|end (with
// &seed=N) stages that scene instead of running the loop, paints it twice and sets
// window.__shotReady for a screenshot.
import { BEST_KEY } from './config.js';
import { createMarket, EVENT_OVER } from './world.js';
import {
  ACTION_CLOSE, ACTION_CONFIRM, ACTION_PAUSE, ACTION_SELL, ACTION_SELL_MODE,
  createInput,
} from './input.js';
import { createRenderer, hitAt, SCREEN_OVER, SCREEN_PAUSED, SCREEN_PLAY, SCREEN_TITLE } from './render.js';
import { stageShot } from './shots.js';

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const market = createMarket(seed);
const renderer = createRenderer(canvas);
const input = createInput(canvas);

let screen = SCREEN_TITLE;
let sellMode = false;
let best = readBest();
let lastMessage = '';

function readBest() {
  try {
    return Number.parseInt(window.localStorage.getItem(BEST_KEY) ?? '0', 10) || 0;
  } catch {
    return 0;
  }
}

function saveBest(value) {
  try {
    window.localStorage.setItem(BEST_KEY, String(value));
  } catch {
    // Storage can be off (private windows): the best score then lasts this visit only.
  }
}

function startGame() {
  market.reset();
  sellMode = false;
  screen = SCREEN_PLAY;
}

function endGame() {
  screen = SCREEN_OVER;
  if (market.state.coins > best) {
    best = market.state.coins;
    saveBest(best);
  }
}

function handleClick(field) {
  if (screen === SCREEN_TITLE || screen === SCREEN_OVER) {
    startGame();
    return;
  }
  if (screen !== SCREEN_PLAY) return;
  const hit = hitAt(market.state, field.x, field.y);
  if (hit === null) return;
  if (hit.kind === 'button') {
    if (hit.name === 'sellWord') {
      if (market.sellWord() & EVENT_OVER) endGame();
    } else if (hit.name === 'sellMode') {
      sellMode = !sellMode;
    } else if (hit.name === 'closeShop') {
      if (market.closeShop() & EVENT_OVER) endGame();
    }
    return;
  }
  if (hit.kind === 'market') {
    market.buy(hit.index);
    return;
  }
  if (hit.kind === 'rack') {
    if (sellMode) market.sellBack(hit.index);
    else market.pickLetter(hit.index);
    return;
  }
  if (hit.kind === 'tray') market.unpickLetter(hit.index);
}

function step() {
  const actions = input.takeActions();
  if (actions & ACTION_PAUSE) {
    if (screen === SCREEN_PLAY) screen = SCREEN_PAUSED;
    else if (screen === SCREEN_PAUSED) screen = SCREEN_PLAY;
  }
  if (screen === SCREEN_TITLE || screen === SCREEN_OVER) {
    if (actions & ACTION_CONFIRM) startGame();
  } else if (screen === SCREEN_PLAY) {
    if (actions & ACTION_SELL) {
      if (market.sellWord() & EVENT_OVER) endGame();
    }
    if (actions & ACTION_CLOSE) {
      if (market.closeShop() & EVENT_OVER) endGame();
    }
    if (actions & ACTION_SELL_MODE) sellMode = !sellMode;
    for (const key of input.takeTyped()) {
      if (key === '\b') market.backspace();
      else market.typeLetter(key);
    }
  }
  for (const click of input.takeClicks()) {
    const field = renderer.fieldPoint(click.x, click.y);
    handleClick(field);
  }
}

function announce() {
  if (market.state.message !== lastMessage) {
    lastMessage = market.state.message;
    status.textContent = lastMessage;
  }
}

function frame() {
  step();
  announce();
  renderer.draw(market.state, screen, best, sellMode, market.trayValue(), market.trayProblem());
  requestAnimationFrame(frame);
}

function runShot(name) {
  const scene = stageShot(name, market);
  screen = scene.screen;
  best = scene.best;
  let painted = 0;
  function paint() {
    renderer.draw(market.state, screen, best, false, market.trayValue(), market.trayProblem());
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

if (shot) runShot(shot);
else {
  status.textContent = 'Word Market: buy letters low, sell words high. Press Space to open the shop.';
  requestAnimationFrame(frame);
}
