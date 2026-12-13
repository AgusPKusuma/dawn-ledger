// Dawn Ledger — a dawn fisherman, a misty lake, and a ledger that prices the day.
// Cast with a power meter, read the nibbles, set the hook on the bite, then fight
// the tension: hold to reel, ease off on the run. Spots, bait, gear and the hour
// all change what rises. One day, dawn to dusk, written into the ledger.
import { W, H, SURFACE_Y, clamp, clockLabel } from './config.js';
import { makeRng, seedFromQuery } from './random.js';
import { createWorld, updateWorld, addRipple, addSplash, addSparkles, addPopup, showBanner, currentSpot } from './world.js';
import { createCast, startCharge, updateCharge, releaseCast, updateFlight, updateWaiting, setHook, resetCast } from './cast.js';
import { createFight, startFight, updateFight, endFight, rollWeight } from './fight.js';
import { createLedger, recordCatch, startNextDay, currentBait, rodStats, lineStats, shopRows, buyRow, cycleBait } from './ledger.js';
import { drawScene } from './render.js';
import { drawTitleBar, drawLedgerPanel, drawPowerMeter, drawTensionMeter, drawBanner,
  drawPromptBar, drawCatchCard, drawShop, drawHelp, drawDaySummary, drawPaused, SHOP_RECT, SHOP_ROW_H } from './hud.js';
import { createInput, consumeFrame } from './input.js';
import { stageShot } from './shots.js';
import { sfx, setMuted, isMuted } from './audio.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const statusEl = document.getElementById('status');

function fitCanvas() {
  const scale = Math.min(window.innerWidth / W, window.innerHeight / H);
  canvas.width = W;
  canvas.height = H;
  canvas.style.width = `${Math.floor(W * scale)}px`;
  canvas.style.height = `${Math.floor(H * scale)}px`;
}
window.addEventListener('resize', fitCanvas);
fitCanvas();

function toLogical(e) {
  const rect = canvas.getBoundingClientRect();
  return { x: (e.clientX - rect.left) / rect.width * W, y: (e.clientY - rect.top) / rect.height * H };
}

const rng = makeRng(seedFromQuery(window.location.search));
const game = {
  world: createWorld(rng),
  cast: createCast(),
  fight: createFight(),
  ledger: createLedger(),
  shopOpen: false,
  helpOpen: false,
  paused: false,
  catchCard: null,
  dayOver: false,
  frozen: false,
  promptOverride: null,
};
const input = createInput(canvas, toLogical);
window.__dawnLedger = game;   // handy for playtesting and curious anglers

function announce(text) { if (statusEl) statusEl.textContent = text; }

function promptText() {
  if (game.promptOverride) return game.promptOverride;
  if (game.dayOver) return 'The day is written. ENTER — tomorrow at dawn';
  if (game.shopOpen) return 'Bait & Tackle — click a row, or B to return';
  if (game.helpOpen) return 'H — back to the lake';
  if (game.catchCard) return 'SPACE — cast again · B — shop · 1/2/3 — change spot';
  if (game.fight.active) return game.fight.running ? 'IT RUNS — release to save the line!' : 'HOLD Space / mouse to reel it in';
  switch (game.cast.phase) {
    case 'aim': return 'HOLD Space / mouse to charge · 1 Reeds · 2 Deep Hole · 3 Old Pier · B shop · H help';
    case 'charging': return 'Release to cast — farther is deeper, deeper is heavier';
    case 'flying': return '…';
    case 'waiting': return 'Watch the bobber. Fish are circling under it…';
    case 'nibble': return 'A nibble… wait for the real bite!';
    case 'bite': return 'NOW! Press SPACE to set the hook!';
    default: return '';
  }
}

function landCatch() {
  const fish = game.fight.fish;
  const kg = rollWeight(fish, game.world.rng);
  const entry = recordCatch(game.ledger, fish.species, kg, clockLabel(game.world.dayT), game.cast.hookQuality === 'perfect');
  endFight(game.fight, 'caught');
  game.world.fish = game.world.fish.filter((f) => f !== fish);
  game.catchCard = { species: fish.species, entry };
  addSplash(game.world, 380, SURFACE_Y, 30);
  addSparkles(game.world, 486, 300, 26, entry.rare ? '#ffd76a' : '#bfe8ff');
  addPopup(game.world, 486, 168, `+${entry.coins} 🪙`, '#ffd76a', 42);
  sfx.catchChime();
  sfx.coin();
  announce(`Caught a ${fish.species.name}, ${kg.toFixed(2)} kilograms, worth ${entry.coins} coins.`);
  resetCast(game.cast);
}

function loseFish(outcome) {
  const fish = game.fight.fish;
  endFight(game.fight, outcome);
  if (outcome === 'snapped') {
    showBanner(game.world, 'LINE SNAPPED!', `The ${fish.species.name} takes your hook with it.`, '#ff9a7a');
    announce('The line snapped.');
  } else {
    showBanner(game.world, 'IT SHOOK FREE', 'Too much slack — keep gentle pressure on.', '#ffb37a');
    announce('The fish shook free.');
  }
  resetCast(game.cast);
}

function handleDiscreteKeys() {
  const keys = input.keys;
  if (keys.has('KeyM')) { setMuted(!isMuted()); showBanner(game.world, isMuted() ? 'SOUND OFF' : 'SOUND ON', '', '#fff6e0', 0.9); }
  if (keys.has('KeyH')) game.helpOpen = !game.helpOpen;
  if (keys.has('KeyP') || keys.has('Escape')) {
    if (game.shopOpen) game.shopOpen = false;
    else if (game.helpOpen) game.helpOpen = false;
    else game.paused = !game.paused;
  }
  if (game.dayOver && keys.has('Enter')) {
    game.world.day += 1;
    game.world.dayT = 0.02;
    game.dayOver = false;
    startNextDay(game.ledger);
    resetCast(game.cast);
    showBanner(game.world, `DAY ${game.world.day}`, 'First light. The ledger is blank and waiting.', '#ffd76a', 2.2);
    sfx.dayBell();
    return;
  }
  if (keys.has('KeyR') && !game.fight.active) {
    game.world.dayT = 0.02;
    game.dayOver = false;
    startNextDay(game.ledger);
    resetCast(game.cast);
    showBanner(game.world, 'A NEW DAWN', 'Same day, fresh page.', '#ffd76a', 1.6);
  }
  if (keys.has('KeyB') && !game.fight.active && game.cast.phase === 'aim') game.shopOpen = !game.shopOpen;
  if (keys.has('KeyQ') && !game.shopOpen) {
    const bait = cycleBait(game.ledger);
    showBanner(game.world, bait.name.toUpperCase(), bait.blurb, '#fff6e0', 1.3);
  }
  for (const [code, idx] of [['Digit1', 0], ['Digit2', 1], ['Digit3', 2]]) {
    if (keys.has(code) && !game.shopOpen && !game.fight.active && game.cast.phase === 'aim') {
      game.world.spotIndex = idx;
      const spot = currentSpot(game.world);
      showBanner(game.world, spot.name.toUpperCase(), spot.blurb, '#fff6e0', 1.8);
      addRipple(game.world, 640, 1.4);
    }
  }
  if (game.shopOpen) {
    const rows = shopRows(game.ledger);
    rows.forEach((row, i) => {
      if (keys.has(`Digit${i + 1}`)) applyShopRow(row);
    });
    if (input.click) {
      const { x, y } = input.click;
      const rowIndex = Math.floor((y - (SHOP_RECT.y + 108)) / SHOP_ROW_H);
      if (x > SHOP_RECT.x + 20 && x < SHOP_RECT.x + SHOP_RECT.w - 20 && rowIndex >= 0 && rowIndex < rows.length) {
        applyShopRow(rows[rowIndex]);
      }
    }
  }
}

function applyShopRow(row) {
  const result = buyRow(game.ledger, row);
  if (result === 'denied') { sfx.denied(); showBanner(game.world, 'NOT ENOUGH COINS', 'The ledger must earn it first.', '#ff9a7a', 1.2); }
  else { sfx.buy(); showBanner(game.world, row.name.toUpperCase(), result === 'equipped' ? 'On the hook now.' : 'Yours. Fish accordingly.', '#bfe8a8', 1.4); }
}

function update(dt) {
  handleDiscreteKeys();
  if (game.paused || game.helpOpen) return;
  const { world, cast, fight, ledger } = game;
  const bait = currentBait(ledger);
  const rod = rodStats(ledger);
  const line = lineStats(ledger);

  if (!game.shopOpen && !game.dayOver) updateWorld(world, dt, bait);
  else { world.time += dt; }

  if (world.dayT >= 1 && !game.dayOver && !fight.active) {
    game.dayOver = true;
    game.catchCard = null;
    resetCast(cast);
    sfx.dayBell();
    announce(`Day ${world.day} over. ${ledger.caughtToday} fish, worth ${ledger.earnedToday} coins.`);
  }
  if (game.shopOpen || game.dayOver) return;

  if (game.catchCard) {
    if (input.pressed) game.catchCard = null;
    return;
  }

  // Aim follows the mouse horizontally; arrows nudge the landing ring.
  if (cast.phase === 'aim' || cast.phase === 'charging') {
    cast.aimAngle = clamp(-0.62 + (input.mouseX - 640) / 2600, -0.85, -0.4);
  }

  if (fight.active) {
    const outcome = updateFight(fight, world, rod, line, input.held, dt);
    if (outcome === 'caught') landCatch();
    else if (outcome) loseFish(outcome);
    return;
  }

  switch (cast.phase) {
    case 'aim':
      if (input.pressed) startCharge(cast);
      break;
    case 'charging':
      updateCharge(cast, dt);
      if (input.released) releaseCast(cast, rod);
      break;
    case 'flying':
      updateFlight(cast, world, dt);
      break;
    case 'waiting':
    case 'nibble': {
      const event = updateWaiting(cast, world, bait, dt);
      if (input.pressed) {
        // Struck at a nibble: the visitor spooks.
        if (cast.visitor) { cast.visitor.state = 'flee'; cast.visitor = null; }
        showBanner(world, 'TOO SOON!', 'That was only a nibble. Wait for the plunge.', '#ffb37a', 1.4);
        resetCast(cast);
      } else if (event === 'bite') {
        announce('Bite! Press space to set the hook.');
      }
      break;
    }
    case 'bite': {
      const event = updateWaiting(cast, world, bait, dt);
      if (input.pressed && cast.visitor) {
        const quality = setHook(cast);
        startFight(fight, cast.visitor, world);
        addSplash(world, cast.bobber.x, SURFACE_Y, 30);
        showBanner(world, quality === 'perfect' ? 'PERFECT HOOK!' : 'HOOKED!',
          `${cast.visitor.species.name} — ${quality === 'perfect' ? 'clean strike, +25% value' : 'now fight the tension'}`,
          quality === 'perfect' ? '#ffd76a' : '#fff6e0', 1.6);
        cast.visitor = null;
      } else if (event === 'escaped') {
        if (cast.visitor) { cast.visitor.state = 'flee'; cast.visitor = null; }
        showBanner(world, 'IT GOT AWAY…', 'The bobber plunged and you blinked.', '#ffb37a', 1.5);
        resetCast(cast);
      }
      break;
    }
  }
}

function draw() {
  const rod = rodStats(game.ledger);
  const line = lineStats(game.ledger);
  drawScene(ctx, game.world, game, rod);
  drawTitleBar(ctx, game.world, game.ledger);
  drawLedgerPanel(ctx, game.world, game.ledger);
  if (!game.catchCard && !game.shopOpen && !game.dayOver && !game.helpOpen) drawPowerMeter(ctx, game.cast);
  drawTensionMeter(ctx, game.fight, rod, line);
  drawBanner(ctx, game.world);
  drawCatchCard(ctx, game.world, game.catchCard);
  if (game.shopOpen) drawShop(ctx, game.world, game.ledger);
  if (game.helpOpen) drawHelp(ctx);
  if (game.dayOver) drawDaySummary(ctx, game.world, game.ledger);
  if (game.paused) drawPaused(ctx);
  drawPromptBar(ctx, promptText());
}

// Screenshot staging: ?shot=cover|fight|catch|shop renders one frozen real state.
const shotName = new URLSearchParams(window.location.search).get('shot');
if (shotName) {
  stageShot(game, shotName);
  draw();
  window.__shotReady = true;
} else {
  showBanner(game.world, 'DAWN LEDGER', 'Hold SPACE to charge your first cast', '#ffd76a', 2.6);
  let last = performance.now();
  const frame = (now) => {
    const dt = clamp((now - last) / 1000, 0, 0.05);
    last = now;
    update(dt);
    draw();
    consumeFrame(input);
    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
}
