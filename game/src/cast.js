// Casting: aim, the power meter, bobber flight, and the bite telegraph.
// A cast is read, not mashed: where the bobber lands decides which fish can find it.
import { SURFACE_Y, clamp, lerp } from './config.js';
import { WATER_RIGHT, addRipple, addSplash, depthToY } from './world.js';
import { appetiteAt } from './species.js';
import { sfx } from './audio.js';

export const ROD_TIP = { x: 318, y: 300 };   // where the line leaves the rod at rest

export function createCast() {
  return {
    phase: 'aim',          // aim | charging | flying | waiting | nibble | bite
    aimAngle: -0.62,       // radians from horizontal, negative = up
    power: 0,              // 0..100 while charging, ping-pongs
    powerDir: 1,
    bobber: { x: ROD_TIP.x, y: ROD_TIP.y, vx: 0, vy: 0 },
    landX: 0,
    waitT: 0,
    biteTimer: 0,          // seconds until the next telegraph event
    nibblesLeft: 0,
    biteWindow: 0,         // seconds left to set the hook
    visitor: null,         // fish investigating the bobber
    hookQuality: null,     // 'perfect' | 'good'
  };
}

export function castRange(power, rod) {
  // Landing distance from the rod tip; better rods reach the deep water.
  return lerp(150, 620 * rod.reach, clamp(power, 0, 100) / 100);
}

export function predictedLandX(cast, rod) {
  return clamp(ROD_TIP.x + castRange(cast.power, rod) * Math.cos(cast.aimAngle + 0.62), ROD_TIP.x + 90, WATER_RIGHT - 16);
}

export function startCharge(cast) {
  if (cast.phase !== 'aim') return;
  cast.phase = 'charging';
  cast.power = 0;
  cast.powerDir = 1;
}

export function updateCharge(cast, dt) {
  cast.power += cast.powerDir * dt * 115;
  if (cast.power >= 100) { cast.power = 100; cast.powerDir = -1; }
  if (cast.power <= 0) { cast.power = 0; cast.powerDir = 1; }
}

export function releaseCast(cast, rod) {
  cast.landX = predictedLandX(cast, rod);
  const flight = 0.85 + cast.power / 220;
  cast.bobber.x = ROD_TIP.x;
  cast.bobber.y = ROD_TIP.y;
  cast.bobber.vx = (cast.landX - ROD_TIP.x) / flight;
  cast.bobber.vy = (SURFACE_Y - ROD_TIP.y) / flight - 0.5 * 620 * flight;
  cast.phase = 'flying';
  sfx.castWhoosh();
}

// Returns 'landed' on the frame the bobber hits the water.
export function updateFlight(cast, world, dt) {
  const b = cast.bobber;
  b.vy += 620 * dt;
  b.x += b.vx * dt;
  b.y += b.vy * dt;
  if (b.y >= SURFACE_Y && b.vy > 0) {
    b.y = SURFACE_Y;
    cast.phase = 'waiting';
    cast.waitT = 0;
    cast.biteTimer = world.rng.range(1.6, 3.4);
    cast.nibblesLeft = world.rng.int(1, 3);
    addRipple(world, b.x, 1.5);
    addSplash(world, b.x, SURFACE_Y, 16);
    sfx.splash();
    attractVisitor(cast, world);
    return 'landed';
  }
  return null;
}

// The nearest hungry fish within reach swims over to inspect the bait.
export function attractVisitor(cast, world) {
  let best = null, bestScore = -Infinity;
  for (const fish of world.fish) {
    if (fish.state !== 'cruise') continue;
    const dist = Math.abs(fish.x - cast.bobber.x);
    const score = appetiteAt(fish.species, world.dayT) * 300 - dist + (fish.species.rare ? 60 : 0);
    if (score > bestScore) { bestScore = score; best = fish; }
  }
  if (best) {
    best.state = 'approach';
    best.stateT = 0;
    cast.visitor = best;
  }
  return best;
}

// Waiting / nibble / bite progression. Returns 'bite' when the real bite lands,
// 'escaped' when the hook window closes unused.
export function updateWaiting(cast, world, bait, dt) {
  cast.waitT += dt;
  const visitor = cast.visitor;
  if (visitor && (cast.phase === 'waiting' || cast.phase === 'nibble')) {
    // Visitor circles in under the bobber, rising as it commits.
    const tx = cast.bobber.x + Math.sin(world.time * 0.9 + visitor.wobblePhase) * 34;
    const ty = depthToY(Math.max(0.05, visitor.species.depth - 0.22));
    visitor.x += clamp(tx - visitor.x, -1, 1) * Math.min(Math.abs(tx - visitor.x), visitor.speed * 1.5 * dt);
    visitor.y += clamp(ty - visitor.y, -1, 1) * Math.min(Math.abs(ty - visitor.y), 44 * dt);
    visitor.dir = tx >= visitor.x ? 1 : -1;
  }
  if (cast.phase === 'waiting' || cast.phase === 'nibble') {
    cast.biteTimer -= dt * (bait ? bait.biteSpeed : 1);
    if (cast.biteTimer <= 0) {
      if (cast.nibblesLeft > 0) {
        cast.nibblesLeft -= 1;
        cast.phase = 'nibble';
        cast.biteTimer = world.rng.range(0.55, 1.15);
        addRipple(world, cast.bobber.x, 0.8);
        sfx.nibble();
        return 'nibble';
      }
      cast.phase = 'bite';
      cast.biteWindow = 0.95;
      addRipple(world, cast.bobber.x, 2.1);
      addSplash(world, cast.bobber.x, SURFACE_Y, 22);
      sfx.bitePlip();
      return 'bite';
    }
  }
  if (cast.phase === 'bite') {
    cast.biteWindow -= dt;
    if (cast.biteWindow <= 0) return 'escaped';
  }
  return null;
}

// Player pressed hook during the bite window. Perfect = first third of the window.
export function setHook(cast) {
  cast.hookQuality = cast.biteWindow > 0.62 ? 'perfect' : 'good';
  sfx.hookSet();
  return cast.hookQuality;
}

export function resetCast(cast) {
  cast.phase = 'aim';
  cast.power = 0;
  cast.visitor = null;
  cast.hookQuality = null;
  cast.bobber.x = ROD_TIP.x;
  cast.bobber.y = ROD_TIP.y;
}

// Bobber vertical offset for rendering: nibbles dip it, the bite plunges it.
export function bobberDip(cast, time) {
  if (cast.phase === 'nibble') return 5 + Math.sin(time * 26) * 3;
  if (cast.phase === 'bite') return 15;
  if (cast.phase === 'waiting') return Math.sin(time * 2.2) * 2.2;
  return 0;
}
