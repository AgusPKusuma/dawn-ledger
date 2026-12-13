// Deterministic screenshot scenes (?shot=cover|fight|catch|shop&seed=n).
// Each stages a reachable game state through the game's own systems —
// real catches written by recordCatch, a real hooked fish, the real shop.
import { SURFACE_Y, clockLabel } from './config.js';
import { addRipple, addSplash, addSparkles, addPopup, showBanner, ensureFishPopulation } from './world.js';
import { recordCatch, currentBait } from './ledger.js';
import { speciesById } from './species.js';
import { startFight } from './fight.js';

function seedLedger(game, catches) {
  for (const [id, kg, at] of catches) {
    recordCatch(game.ledger, speciesById(id), kg, clockLabel(at), false);
  }
}

function placeSchool(game, placements) {
  ensureFishPopulation(game.world, currentBait(game.ledger), placements.length);
  placements.forEach(([id, x, depth, dir, scale], i) => {
    const fish = game.world.fish[i];
    fish.species = speciesById(id);
    fish.x = x; fish.depth = depth; fish.dir = dir; fish.scale = scale;
    fish.y = SURFACE_Y + 26 + depth * 286;
    fish.state = 'cruise';
  });
  game.world.fish = game.world.fish.slice(0, placements.length);
}

export function stageShot(game, name) {
  const { world, cast, fight, ledger } = game;
  world.time = 12.4;
  if (name === 'cover') {
    world.dayT = 0.05;
    world.spotIndex = 1;
    seedLedger(game, [['perch', 0.82, 0.03], ['trout', 1.64, 0.045], ['minnow', 0.21, 0.05]]);
    placeSchool(game, [
      ['trout', 690, 0.42, -1, 1.15], ['pike', 520, 0.34, 1, 1.05], ['perch', 820, 0.3, -1, 1.1],
      ['catfish', 640, 0.86, 1, 1.1], ['koi', 420, 0.52, 1, 1.0], ['minnow', 760, 0.14, -1, 1.2],
      ['dawnfish', 798, 0.62, -1, 1.0], ['perch', 330, 0.55, 1, 0.95],
    ]);
    cast.phase = 'charging';
    cast.power = 68;
    addRipple(world, 700, 1);
    addRipple(world, 520, 0.7);
    game.promptOverride = 'Hold SPACE to charge · release to cast into the deep water';
  } else if (name === 'fight') {
    world.dayT = 0.22;
    world.spotIndex = 0;
    seedLedger(game, [['minnow', 0.3, 0.1], ['perch', 1.1, 0.16], ['trout', 2.05, 0.2]]);
    placeSchool(game, [
      ['perch', 760, 0.3, -1, 1.0], ['minnow', 560, 0.16, 1, 1.15], ['pike', 860, 0.4, -1, 1.0],
      ['catfish', 680, 0.88, 1, 1.05], ['koi', 440, 0.5, 1, 0.95],
    ]);
    const pike = { species: speciesById('pike'), x: 700, y: SURFACE_Y + 30, dir: 1, scale: 1.25,
      depth: 0.2, speed: 60, wobblePhase: 1.2, state: 'cruise', stateT: 0, targetX: 0, targetY: 0 };
    world.fish.push(pike);
    cast.phase = 'waiting';
    cast.bobber.x = 700; cast.bobber.y = SURFACE_Y;
    startFight(fight, pike, world);
    fight.distance = 0.64;
    fight.tension = 74;
    fight.running = true;
    pike.x = 318 + 96 + 0.64 * 470;
    pike.y = SURFACE_Y + 26;
    addSplash(world, pike.x, SURFACE_Y, 26);
    addRipple(world, pike.x, 2);
    addRipple(world, pike.x - 60, 1.2);
    showBanner(world, 'HOOKED!', 'Reed Pike — ease off when it runs!', '#ffd76a', 99);
    world.banner.age = 0.4;
  } else if (name === 'catch') {
    world.dayT = 0.46;
    world.spotIndex = 2;
    seedLedger(game, [
      ['perch', 0.94, 0.12], ['trout', 1.88, 0.2], ['pike', 2.74, 0.3],
      ['catfish', 3.9, 0.38], ['koi', 2.36, 0.45],
    ]);
    placeSchool(game, [
      ['koi', 780, 0.5, -1, 1.1], ['trout', 580, 0.44, 1, 1.0], ['perch', 860, 0.3, -1, 1.0],
      ['minnow', 470, 0.15, 1, 1.2], ['catfish', 700, 0.88, 1, 1.0],
    ]);
    const entry = ledger.entries[ledger.entries.length - 1];
    game.catchCard = { species: speciesById('koi'), entry };
    addSparkles(world, 486, 330, 30);
    addPopup(world, 486, 150, `+${entry.coins} 🪙`, '#ffd76a', 44);
    world.popups[0].age = 0.25;
    cast.phase = 'aim';
  } else if (name === 'shop') {
    world.dayT = 0.93;
    world.spotIndex = 2;
    ledger.coins = 318;
    ledger.ownedBaits.add('worm');
    ledger.baitIndex = 1;
    seedLedger(game, [
      ['trout', 2.2, 0.55], ['pike', 3.4, 0.66], ['koi', 2.9, 0.78],
      ['catfish', 5.1, 0.86], ['perch', 1.3, 0.9],
    ]);
    ledger.coins = 318;
    placeSchool(game, [
      ['catfish', 720, 0.86, 1, 1.15], ['koi', 540, 0.52, -1, 1.05], ['trout', 840, 0.44, -1, 1.0],
      ['dawnfish', 660, 0.62, 1, 1.05],
    ]);
    game.shopOpen = true;
    cast.phase = 'aim';
  }
  game.frozen = true;
}
