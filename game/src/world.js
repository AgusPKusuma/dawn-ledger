// World state: the day clock, the fish cruising under the surface, ripples and particles.
import { SURFACE_Y, LEDGER_X, DAY_SECONDS, clamp, lerp } from './config.js';
import { SPECIES, SPOTS, appetiteAt } from './species.js';

export const WATER_LEFT = 60;
export const WATER_RIGHT = LEDGER_X - 24;
export const BED_Y = 772;

export function depthToY(depth) { return SURFACE_Y + 26 + clamp(depth, 0, 1) * (BED_Y - SURFACE_Y - 60); }

export function createWorld(rng) {
  return {
    rng,
    time: 0,               // seconds since load (animation clock)
    day: 1,
    dayT: 0.04,            // fraction of the fishing day, dawn..dusk
    spotIndex: 1,          // start at the Deep Hole: big silhouettes read well
    fish: [],
    ripples: [],
    particles: [],
    popups: [],            // floating text {x,y,text,color,age}
    banner: null,          // {text, sub, age, ttl, color}
    bannerQueue: [],
  };
}

export function currentSpot(world) { return SPOTS[world.spotIndex]; }

// Weight of a species showing up now: spot mix × time-of-day appetite × bait rare boost.
export function speciesWeight(world, species, bait) {
  const spot = currentSpot(world);
  let w = (spot.mix[species.id] ?? 1) * appetiteAt(species, world.dayT);
  if (species.rare) w *= 0.16 * (bait ? bait.rareBoost : 1);
  else if (bait && bait.rareBoost > 1 && species.coinsPerKg >= 48) w *= 1 + (bait.rareBoost - 1) * 0.45;
  return w;
}

export function spawnFish(world, bait, anywhere = false) {
  const rng = world.rng;
  const species = rng.weighted(SPECIES, (s) => speciesWeight(world, s, bait));
  const spot = currentSpot(world);
  const depth = clamp(species.depth + spot.depthBias + rng.range(-0.09, 0.09), 0.04, 0.97);
  const dir = rng() < 0.5 ? 1 : -1;
  const fish = {
    species, depth,
    x: anywhere ? rng.range(WATER_LEFT + 80, WATER_RIGHT - 40) : (dir > 0 ? WATER_LEFT - 90 : WATER_RIGHT + 90),
    y: depthToY(depth),
    dir, speed: species.speed * rng.range(0.8, 1.2),
    scale: rng.range(0.82, 1.18),
    wobblePhase: rng.range(0, Math.PI * 2),
    state: 'cruise',       // cruise | approach | nibble | bite | hooked | flee
    stateT: 0,
    targetX: 0, targetY: 0,
  };
  world.fish.push(fish);
  return fish;
}

export function ensureFishPopulation(world, bait, count = 9) {
  let guard = 0;
  while (world.fish.length < count && guard++ < 40) spawnFish(world, bait, world.fish.length < 6);
}

export function addRipple(world, x, strength = 1) {
  world.ripples.push({ x, y: SURFACE_Y + 4, r: 6, strength, age: 0 });
  if (world.ripples.length > 40) world.ripples.shift();
}

export function addSplash(world, x, y, count, color = '#dff2fa') {
  for (let i = 0; i < count; i++) {
    const a = world.rng.range(-Math.PI * 0.85, -Math.PI * 0.15);
    const v = world.rng.range(60, 240);
    world.particles.push({
      x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v,
      age: 0, ttl: world.rng.range(0.35, 0.8), size: world.rng.range(1.6, 3.6), color, gravity: 520,
    });
  }
}

export function addSparkles(world, x, y, count, color = '#ffd76a') {
  for (let i = 0; i < count; i++) {
    const a = world.rng.range(0, Math.PI * 2);
    const v = world.rng.range(18, 90);
    world.particles.push({
      x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 26,
      age: 0, ttl: world.rng.range(0.5, 1.1), size: world.rng.range(1.8, 3.4), color, gravity: -30,
    });
  }
}

export function addPopup(world, x, y, text, color = '#ffd76a', size = 30) {
  world.popups.push({ x, y, text, color, size, age: 0, ttl: 1.9 });
}

export function showBanner(world, text, sub = '', color = '#fff6e0', ttl = 1.7) {
  world.banner = { text, sub, color, age: 0, ttl };
}

// Advance clock, cruising fish, ripples, particles, popups, banner. Fishing logic lives elsewhere.
export function updateWorld(world, dt, bait) {
  world.time += dt;
  world.dayT = clamp(world.dayT + dt / DAY_SECONDS, 0, 1);
  ensureFishPopulation(world, bait);
  for (const fish of world.fish) {
    fish.stateT += dt;
    if (fish.state === 'cruise' || fish.state === 'flee') {
      const boost = fish.state === 'flee' ? 3.1 : 1;
      fish.x += fish.dir * fish.speed * boost * dt;
      fish.y = depthToY(fish.depth) + Math.sin(world.time * 1.4 + fish.wobblePhase) * 5;
    }
  }
  world.fish = world.fish.filter((f) =>
    f.state === 'hooked' || (f.x > WATER_LEFT - 220 && f.x < WATER_RIGHT + 220));
  for (const r of world.ripples) { r.age += dt; r.r += dt * 46 * r.strength; }
  world.ripples = world.ripples.filter((r) => r.age < 1.6);
  for (const p of world.particles) {
    p.age += dt;
    p.vy += (p.gravity ?? 0) * dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
  }
  world.particles = world.particles.filter((p) => p.age < p.ttl);
  for (const p of world.popups) { p.age += dt; p.y -= dt * 42; }
  world.popups = world.popups.filter((p) => p.age < p.ttl);
  if (world.banner) {
    world.banner.age += dt;
    if (world.banner.age > world.banner.ttl) world.banner = null;
  }
  // Ambient surface life: a rising fish here and there.
  if (world.rng() < dt * 0.5) addRipple(world, world.rng.range(320, WATER_RIGHT - 60), 0.55);
}

export function sunPosition(dayT) {
  // Sun arcs from left horizon at dawn to right horizon at dusk.
  const x = lerp(240, 860, dayT);
  const y = SURFACE_Y - 26 - Math.sin(Math.PI * clamp(dayT, 0, 1)) * 268;
  return { x, y };
}
