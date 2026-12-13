// The fight: reel against runs, watch the tension meter, mind the slack.
// Hold to reel in; when the fish runs, holding cooks the line toward a snap.
import { SURFACE_Y, clamp } from './config.js';
import { addRipple, addSplash } from './world.js';
import { sfx } from './audio.js';

export function createFight() {
  return {
    active: false,
    fish: null,
    distance: 1,           // 1 = at the bobber, 0 = in the net
    tension: 18,           // 0..tensionCap; over the cap the line snaps
    slack: 0,              // seconds of slack accumulated toward escape
    runT: 0,               // time left in the current run / rest
    running: false,
    thrashPhase: 0,
    clickT: 0,
  };
}

export function startFight(fight, fish, world) {
  fight.active = true;
  fight.fish = fish;
  fight.distance = 1;
  fight.tension = 24;
  fight.slack = 0;
  fight.running = false;
  fight.runT = world.rng.range(0.9, 1.6);
  fish.state = 'hooked';
  fish.stateT = 0;
}

export function fishFightPosition(fight, rodTip, time) {
  // The hooked fish hangs on the line between bobber spot and boat, thrashing at the surface.
  const x = rodTip.x + 96 + fight.distance * 470;
  const y = SURFACE_Y + 34 + Math.sin(time * 7 + fight.thrashPhase) * 12 - (fight.running ? 10 : 0);
  return { x, y };
}

// Advance the fight. Returns 'caught' | 'snapped' | 'escaped' | null.
export function updateFight(fight, world, rod, line, reeling, dt) {
  const fish = fight.fish;
  const strength = fish.species.strength;
  fight.thrashPhase += dt * (fight.running ? 9 : 4.5);
  fight.runT -= dt;
  if (fight.runT <= 0) {
    fight.running = !fight.running;
    fight.runT = fight.running
      ? world.rng.range(0.7, 1.5) * (0.7 + strength * 0.6)
      : world.rng.range(0.8, 1.7);
    if (fight.running) addSplash(world, fish.x, SURFACE_Y, 14);
  }

  const cap = rod.tensionCap;
  if (reeling) {
    fight.clickT -= dt;
    if (fight.clickT <= 0) { sfx.reelClick(); fight.clickT = 0.09; }
    const pull = 0.16 * line.reelPower * (fight.running ? 0.25 : 1) / (0.55 + strength * 0.6);
    fight.distance -= pull * dt;
    fight.tension += (fight.running ? 52 * strength + 18 : 13) * dt;
    fight.slack = Math.max(0, fight.slack - dt * 2.4);
  } else {
    fight.tension -= 46 * dt;
    if (fight.running) {
      fight.distance += 0.055 * strength * dt;
      fight.slack = Math.max(0, fight.slack - dt);
    } else {
      fight.distance += 0.018 * dt;
      fight.slack += dt;
    }
  }
  fight.tension = clamp(fight.tension, 0, cap + 30);
  fight.distance = clamp(fight.distance, 0, 1.12);

  const pos = fishFightPosition(fight, { x: 318, y: 300 }, world.time);
  fish.x = pos.x;
  fish.y = pos.y;
  fish.dir = fight.running ? 1 : -1;
  if (world.rng() < dt * (fight.running ? 14 : 5)) addRipple(world, fish.x, 1.2);
  if (world.rng() < dt * (fight.running ? 10 : 3)) addSplash(world, fish.x, SURFACE_Y + 2, 5);

  if (fight.tension >= cap) { sfx.lineSnap(); return 'snapped'; }
  if (fight.slack >= line.slackGrace) return 'escaped';
  if (fight.distance <= 0.02) return 'caught';
  return null;
}

export function endFight(fight, outcome) {
  const fish = fight.fish;
  fight.active = false;
  fight.fish = null;
  if (!fish) return;
  if (outcome === 'caught') fish.state = 'caught';
  else { fish.state = 'flee'; fish.dir = 1; }
  fish.stateT = 0;
}

// Roll the landed weight; a perfect hook lands the fish clean and heavier in the book.
export function rollWeight(fish, rng) {
  const [lo, hi] = fish.species.weightKg;
  const t = Math.pow(rng(), 1.35);   // most fish modest, a few are trophies
  return lo + (hi - lo) * (0.15 + 0.85 * t) * fish.scale;
}
