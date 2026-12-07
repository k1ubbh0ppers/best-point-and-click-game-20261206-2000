// Boot and the one loop: clicks are read every frame, the world advances in fixed
// 1/60 s steps, and the renderer paints what is there. The game moves between
// three screens: title, play, and the dawn after the lamp is lit.
//
// ?seed=N fixes the rain's pattern. ?shot=start|play|end (with &seed=N) stages
// that scene instead of running the loop, paints it twice and sets
// window.__shotReady for a screenshot.
import { BEST_KEY, STEP } from './config.js';
import { createRandom } from './random.js';
import { createWorld } from './world.js';
import { ACTION_CONFIRM, ACTION_DESELECT, createInput } from './input.js';
import { createRenderer, SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';
import { stageShot } from './shots.js';

/** The longest frame the loop catches up on; a longer stall is dropped, not replayed. */
const MAX_FRAME = 0.25;
/** How long after the win a click is ignored, so the winning click never restarts. */
const WIN_GUARD = 0.8;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const world = createWorld(createRandom(seed));
const renderer = createRenderer(canvas);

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
    // Storage can be off (private windows): the best watch then lasts this visit only.
  }
}

function runShot(name) {
  const scene = stageShot(name, world);
  const best = name === 'end' ? (readBest() || null) : 0;
  let painted = 0;
  function paint() {
    renderer.draw(world.state, scene.screen, null, best, scene.time);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  const input = createInput(canvas);
  let screen = SCREEN_TITLE;
  let best = readBest();
  let wonAt = -1;
  let accumulator = 0;
  let last = performance.now();

  // Screen readers (and anyone watching the page's text) hear the screen changes.
  function announce(message) {
    status.textContent = message;
  }

  function startGame() {
    world.reset();
    world.start();
    screen = SCREEN_PLAY;
    announce('Playing. Relight the lamp before dawn.');
  }

  function endGame() {
    screen = SCREEN_OVER;
    wonAt = performance.now() / 1000;
    if (best === 0 || world.state.clicks < best) {
      best = world.state.clicks;
      saveBest(best);
    }
    announce(`The light is back. The lamp is lit in ${world.state.clicks} clicks.`);
  }

  /** One click in the room: a satchel slot, the cat, or a hotspot. */
  function handleClick(point) {
    if (screen === SCREEN_TITLE) {
      startGame();
      return;
    }
    if (screen === SCREEN_OVER) {
      if (performance.now() / 1000 - wonAt > WIN_GUARD) startGame();
      return;
    }
    const hit = world.hitAt(point.x, point.y);
    if (hit === null) return;
    if (hit.kind === 'item') world.selectItem(hit.id);
    else world.clickHotspot(hit.id);
    if (world.state.won) endGame();
  }

  function handleKeys() {
    const actions = input.takeActions();
    if (actions & ACTION_DESELECT) world.state.selected = null;
    if (actions & ACTION_CONFIRM) {
      if (screen === SCREEN_TITLE) startGame();
      else if (screen === SCREEN_OVER && performance.now() / 1000 - wonAt > WIN_GUARD) startGame();
    }
    const slot = input.takeSlotPick();
    if (slot >= 0 && screen === SCREEN_PLAY && slot < world.state.inventory.length) {
      world.selectItem(world.state.inventory[slot].id);
    }
  }

  function frame(now) {
    requestAnimationFrame(frame);
    accumulator += Math.min((now - last) / 1000, MAX_FRAME);
    last = now;
    handleKeys();
    for (const point of input.takeClicks()) handleClick(point);
    while (accumulator >= STEP) {
      world.step(STEP);
      accumulator -= STEP;
    }
    // The cursor says what answers back: a hand over anything usable.
    const hover = input.hover();
    const hoverHit = hover === null ? null : world.hitAt(hover.x, hover.y);
    canvas.style.cursor = hoverHit === null ? 'default' : 'pointer';
    renderer.draw(world.state, screen, hoverHit, best, world.state.rainTime);
  }

  // Leaving the tab does not pause a point and click game: the night waits.
  announce('The Keeper’s Last Night. Click anywhere to begin the watch.');
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();
