// Scene rendering: dawn sky, misty hills, the lake, fish under the surface,
// the fisherman, his bending rod and the sagging line. Pure canvas, no assets.
import { W, H, SURFACE_Y, LEDGER_X, paletteAt, clamp, lerp } from './config.js';
import { WATER_RIGHT, BED_Y, sunPosition } from './world.js';
import { ROD_TIP, bobberDip, predictedLandX } from './cast.js';

function ridge(ctx, baseY, amp, seed, color, time) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(0, SURFACE_Y + 2);
  for (let x = 0; x <= W; x += 32) {
    const y = baseY - Math.abs(Math.sin(x * 0.004 + seed) * amp + Math.sin(x * 0.011 + seed * 2) * amp * 0.4);
    ctx.lineTo(x, y);
  }
  ctx.lineTo(W, SURFACE_Y + 2);
  ctx.closePath();
  ctx.fill();
}

function pine(ctx, x, y, h, color) {
  ctx.fillStyle = color;
  ctx.fillRect(x - 2, y - h * 0.22, 4, h * 0.22);
  for (let i = 0; i < 3; i++) {
    const wdt = h * (0.42 - i * 0.1);
    const yy = y - h * (0.18 + i * 0.26);
    ctx.beginPath();
    ctx.moveTo(x - wdt / 2, yy);
    ctx.lineTo(x + wdt / 2, yy);
    ctx.lineTo(x, yy - h * 0.34);
    ctx.closePath();
    ctx.fill();
  }
}

export function drawSkyAndHills(ctx, world) {
  const pal = paletteAt(world.dayT);
  const sky = ctx.createLinearGradient(0, 0, 0, SURFACE_Y);
  sky.addColorStop(0, pal.skyTop);
  sky.addColorStop(0.55, pal.skyMid);
  sky.addColorStop(1, pal.skyLow);
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, W, SURFACE_Y + 2);

  // Stars fading out at dawn, back at dusk.
  const starAlpha = clamp(Math.abs(world.dayT - 0.5) * 2 - 0.55, 0, 0.85);
  if (starAlpha > 0.02) {
    ctx.fillStyle = `rgba(255,250,230,${starAlpha})`;
    for (let i = 0; i < 70; i++) {
      const x = (i * 173.3) % W, y = (i * 97.7) % 210;
      ctx.fillRect(x, y, 2, 2);
    }
  }

  // Sun with a soft halo.
  const sun = sunPosition(world.dayT);
  const halo = ctx.createRadialGradient(sun.x, sun.y, 8, sun.x, sun.y, 150);
  halo.addColorStop(0, 'rgba(255,230,170,0.85)');
  halo.addColorStop(0.35, 'rgba(255,200,130,0.32)');
  halo.addColorStop(1, 'rgba(255,200,130,0)');
  ctx.fillStyle = halo;
  ctx.fillRect(sun.x - 160, sun.y - 160, 320, 320);
  ctx.fillStyle = pal.sun;
  ctx.beginPath(); ctx.arc(sun.x, sun.y, 34, 0, Math.PI * 2); ctx.fill();

  // Drifting dawn clouds.
  ctx.fillStyle = 'rgba(255,240,222,0.34)';
  for (let i = 0; i < 5; i++) {
    const cx = ((i * 311 + world.time * (4 + i)) % (W + 260)) - 130;
    const cy = 62 + i * 32;
    ctx.beginPath();
    ctx.ellipse(cx, cy, 78, 13, 0, 0, Math.PI * 2);
    ctx.ellipse(cx + 46, cy + 5, 54, 10, 0, 0, Math.PI * 2);
    ctx.ellipse(cx - 44, cy + 6, 46, 9, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  ridge(ctx, SURFACE_Y - 118, 86, 1.7, pal.hillFar, world.time);
  ridge(ctx, SURFACE_Y - 58, 58, 4.2, pal.hillNear, world.time);
  for (let i = 0; i < 26; i++) {
    const x = 18 + i * 50 + ((i * 37) % 23);
    pine(ctx, x, SURFACE_Y - 34 - ((i * 53) % 42), 52 + ((i * 29) % 40), pal.hillNear);
  }
  // Mist bands over the far shore.
  for (let i = 0; i < 3; i++) {
    const y = SURFACE_Y - 66 + i * 26;
    const mist = ctx.createLinearGradient(0, y - 16, 0, y + 16);
    mist.addColorStop(0, 'rgba(255,250,240,0)');
    mist.addColorStop(0.5, `rgba(255,250,240,${0.34 - i * 0.07})`);
    mist.addColorStop(1, 'rgba(255,250,240,0)');
    ctx.fillStyle = mist;
    ctx.fillRect(0, y - 16, W, 32);
  }
  return pal;
}

export function drawWater(ctx, world, pal) {
  const water = ctx.createLinearGradient(0, SURFACE_Y, 0, H);
  water.addColorStop(0, pal.waterTop);
  water.addColorStop(0.35, pal.waterDeep);
  water.addColorStop(1, '#0a2036');
  ctx.fillStyle = water;
  ctx.fillRect(0, SURFACE_Y, W, H - SURFACE_Y);

  // Sun reflection path: shimmering dashes under the sun.
  const sun = sunPosition(world.dayT);
  for (let i = 0; i < 52; i++) {
    const t = i / 52;
    const y = SURFACE_Y + 8 + t * 270;
    const spread = 90 + t * 260;
    const wob = Math.sin(world.time * 2.4 + i * 1.7) * 18;
    const len = 12 + ((i * 41) % 38) + t * 30;
    ctx.fillStyle = `rgba(255,214,140,${0.34 - t * 0.22})`;
    ctx.fillRect(sun.x - spread / 2 + wob + ((i * 97) % Math.max(8, spread)), y, len, 2.6);
  }

  // Light rays slanting into the depths.
  ctx.fillStyle = 'rgba(190,230,250,0.05)';
  for (let i = 0; i < 5; i++) {
    const x = 380 + i * 150 + Math.sin(world.time * 0.3 + i) * 12;
    ctx.beginPath();
    ctx.moveTo(x, SURFACE_Y);
    ctx.lineTo(x + 54, SURFACE_Y);
    ctx.lineTo(x + 150, BED_Y);
    ctx.lineTo(x + 40, BED_Y);
    ctx.closePath();
    ctx.fill();
  }

  // Lake bed, stones and weed.
  ctx.fillStyle = 'rgba(16,34,40,0.9)';
  ctx.beginPath();
  ctx.moveTo(0, H);
  for (let x = 0; x <= W; x += 40) ctx.lineTo(x, BED_Y + Math.sin(x * 0.02) * 7);
  ctx.lineTo(W, H);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = 'rgba(64,140,96,0.75)';
  ctx.lineWidth = 3;
  for (let i = 0; i < 34; i++) {
    const x = 70 + i * 36 + ((i * 43) % 19);
    const sway = Math.sin(world.time * 1.1 + i) * 7;
    ctx.beginPath();
    ctx.moveTo(x, BED_Y + 8);
    ctx.quadraticCurveTo(x + sway, BED_Y - 34, x + sway * 1.7, BED_Y - 58 - ((i * 31) % 34));
    ctx.stroke();
  }

  // Surface sparkle line.
  ctx.strokeStyle = 'rgba(255,246,220,0.75)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  for (let x = 0; x <= W; x += 16) {
    const y = SURFACE_Y + Math.sin(x * 0.05 + world.time * 2.6) * 1.6;
    if (x === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
  }
  ctx.stroke();

  // Ripples.
  for (const r of world.ripples) {
    const a = clamp(0.65 * (1 - r.age / 1.6), 0, 0.65);
    ctx.strokeStyle = `rgba(230,248,255,${a})`;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(r.x, r.y, r.r, r.r * 0.24, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(r.x, r.y, r.r * 0.62, r.r * 0.15, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
}

// One fish, drawn facing +x when dir=1. Species pattern decides markings.
export function drawFish(ctx, species, x, y, dir, scale, time, alpha = 1, thrash = 0) {
  const len = species.len * scale;
  const hgt = len * (species.id === 'catfish' ? 0.34 : species.id === 'pike' ? 0.26 : 0.38);
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(dir, 1);
  ctx.rotate(Math.sin(time * 6) * 0.05 + thrash);
  ctx.globalAlpha = alpha;
  const wag = Math.sin(time * 7 + x * 0.01) * len * 0.07;

  // Tail fin.
  ctx.fillStyle = species.fin;
  ctx.beginPath();
  ctx.moveTo(-len * 0.42, 0);
  ctx.lineTo(-len * 0.66, -hgt * 0.62 + wag);
  ctx.lineTo(-len * 0.6, wag * 0.4);
  ctx.lineTo(-len * 0.66, hgt * 0.62 + wag);
  ctx.closePath();
  ctx.fill();
  // Dorsal fin.
  ctx.beginPath();
  ctx.moveTo(-len * 0.18, -hgt * 0.42);
  ctx.quadraticCurveTo(len * 0.02, -hgt * 0.95, len * 0.2, -hgt * 0.4);
  ctx.closePath();
  ctx.fill();

  // Body.
  const bodyGrad = ctx.createLinearGradient(0, -hgt / 2, 0, hgt / 2);
  bodyGrad.addColorStop(0, species.body);
  bodyGrad.addColorStop(0.72, species.body);
  bodyGrad.addColorStop(1, species.belly);
  ctx.fillStyle = bodyGrad;
  ctx.beginPath();
  ctx.moveTo(len * 0.5, 0);
  ctx.quadraticCurveTo(len * 0.22, -hgt * 0.58, -len * 0.3, -hgt * 0.34);
  ctx.quadraticCurveTo(-len * 0.5, 0, -len * 0.3, hgt * 0.34);
  ctx.quadraticCurveTo(len * 0.22, hgt * 0.58, len * 0.5, 0);
  ctx.closePath();
  ctx.fill();
  ctx.clip();

  // Markings.
  if (species.pattern === 'bars') {
    ctx.fillStyle = 'rgba(28,58,30,0.55)';
    for (let i = 0; i < 5; i++) ctx.fillRect(-len * 0.3 + i * len * 0.15, -hgt / 2, len * 0.07, hgt);
  } else if (species.pattern === 'stripe') {
    ctx.fillStyle = 'rgba(255,240,200,0.8)';
    ctx.fillRect(-len * 0.5, -hgt * 0.09, len, hgt * 0.18);
  } else if (species.pattern === 'spots') {
    ctx.fillStyle = 'rgba(240,248,240,0.65)';
    for (let i = 0; i < 14; i++) {
      const sx = -len * 0.38 + ((i * 37) % 70) / 70 * len * 0.78;
      const sy = -hgt * 0.3 + ((i * 53) % 60) / 60 * hgt * 0.6;
      ctx.beginPath(); ctx.arc(sx, sy, len * 0.028, 0, Math.PI * 2); ctx.fill();
    }
  } else if (species.pattern === 'patches') {
    ctx.fillStyle = species.fin;
    for (let i = 0; i < 4; i++) {
      ctx.beginPath();
      ctx.ellipse(-len * 0.25 + i * len * 0.2, (i % 2 ? -1 : 1) * hgt * 0.16, len * 0.11, hgt * 0.26, 0.4, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (species.pattern === 'scales') {
    ctx.strokeStyle = 'rgba(160,96,10,0.65)';
    ctx.lineWidth = 2;
    for (let r = 0; r < 3; r++) {
      for (let i = 0; i < 7; i++) {
        ctx.beginPath();
        ctx.arc(-len * 0.36 + i * len * 0.12, -hgt * 0.24 + r * hgt * 0.24, len * 0.07, 0.2, Math.PI - 0.2);
        ctx.stroke();
      }
    }
    ctx.fillStyle = 'rgba(255,240,180,0.35)';
    ctx.fillRect(-len * 0.5, -hgt / 2, len, hgt * 0.3);
  }
  ctx.restore();

  // Eye, gill, pectoral fin, whiskers for the Mudwhisker.
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(dir, 1);
  ctx.globalAlpha = alpha;
  ctx.fillStyle = species.fin;
  ctx.beginPath();
  ctx.ellipse(len * 0.08, hgt * 0.22, len * 0.13, hgt * 0.2, 0.7 + Math.sin(time * 7) * 0.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(20,30,40,0.45)';
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.arc(len * 0.24, 0, hgt * 0.4, -1.1, 1.1);
  ctx.stroke();
  ctx.fillStyle = '#12202c';
  ctx.beginPath(); ctx.arc(len * 0.36, -hgt * 0.14, Math.max(2.4, len * 0.035), 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.9)';
  ctx.beginPath(); ctx.arc(len * 0.375, -hgt * 0.19, Math.max(1, len * 0.013), 0, Math.PI * 2); ctx.fill();
  if (species.id === 'catfish') {
    ctx.strokeStyle = 'rgba(230,220,200,0.85)';
    ctx.lineWidth = 2;
    for (const s of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(len * 0.48, s * hgt * 0.08);
      ctx.quadraticCurveTo(len * 0.66, s * hgt * 0.3, len * 0.78, s * hgt * 0.18 + Math.sin(time * 5) * 3);
      ctx.stroke();
    }
  }
  ctx.restore();
}

export function drawFishSchool(ctx, world) {
  // Deep fish are darker silhouettes; shallow ones show their colours.
  const sorted = [...world.fish].sort((a, b) => b.depth - a.depth);
  for (const fish of sorted) {
    if (fish.state === 'caught') continue;
    const alpha = fish.state === 'hooked' ? 1 : lerp(0.95, 0.5, fish.depth);
    const thrash = fish.state === 'hooked' ? Math.sin(world.time * 11) * 0.22 : 0;
    drawFish(ctx, fish.species, fish.x, fish.y, fish.dir, fish.scale, world.time + fish.wobblePhase, alpha, thrash);
    if (fish.species.rare && fish.state === 'cruise') {
      ctx.fillStyle = 'rgba(255,215,106,0.9)';
      ctx.font = 'bold 15px Georgia, serif';
      ctx.textAlign = 'center';
      ctx.fillText('✦', fish.x, fish.y - fish.species.len * fish.scale * 0.34);
    }
  }
}

export function drawSpotProps(ctx, world) {
  const spot = world.spotIndex;
  if (spot === 0) {
    // Reed bed on the right.
    ctx.strokeStyle = '#2c5a3c';
    ctx.lineWidth = 4;
    for (let i = 0; i < 22; i++) {
      const x = 700 + i * 13 + ((i * 29) % 9);
      const sway = Math.sin(world.time * 1.3 + i) * 6;
      ctx.beginPath();
      ctx.moveTo(x, SURFACE_Y + 90);
      ctx.quadraticCurveTo(x + sway, SURFACE_Y - 40, x + sway * 1.6, SURFACE_Y - 96 - ((i * 37) % 44));
      ctx.stroke();
      ctx.fillStyle = '#6e4a2a';
      ctx.fillRect(x + sway * 1.6 - 3, SURFACE_Y - 116 - ((i * 37) % 44), 6, 22);
    }
  } else if (spot === 2) {
    // Old pier pilings and planks on the right.
    ctx.fillStyle = '#4a3826';
    for (const x of [760, 850, 940]) ctx.fillRect(x, SURFACE_Y - 66, 16, 190);
    ctx.fillStyle = '#6e543a';
    ctx.fillRect(716, SURFACE_Y - 78, 252, 14);
    ctx.strokeStyle = 'rgba(30,20,12,0.6)';
    ctx.lineWidth = 2;
    for (let i = 0; i < 7; i++) { ctx.beginPath(); ctx.moveTo(730 + i * 36, SURFACE_Y - 78); ctx.lineTo(730 + i * 36, SURFACE_Y - 64); ctx.stroke(); }
    // Lantern on the pier.
    ctx.fillStyle = '#2c2c34';
    ctx.fillRect(946, SURFACE_Y - 128, 5, 52);
    const glow = ctx.createRadialGradient(948, SURFACE_Y - 138, 2, 948, SURFACE_Y - 138, 44);
    glow.addColorStop(0, 'rgba(255,214,140,0.95)');
    glow.addColorStop(1, 'rgba(255,214,140,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(904, SURFACE_Y - 182, 88, 88);
    ctx.fillStyle = '#ffd76a';
    ctx.fillRect(941, SURFACE_Y - 148, 14, 20);
  } else {
    // Deep hole: a darker bowl in the bed and a buoy marking it.
    ctx.fillStyle = 'rgba(6,22,38,0.55)';
    ctx.beginPath();
    ctx.ellipse(700, BED_Y + 16, 240, 34, 0, 0, Math.PI * 2);
    ctx.fill();
    const bobY = SURFACE_Y - 8 + Math.sin(world.time * 1.8) * 3;
    ctx.fillStyle = '#e8a33a';
    ctx.beginPath(); ctx.arc(858, bobY, 13, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#f2ede2';
    ctx.fillRect(845, bobY - 4, 26, 8);
  }
}

// Rod tip bends with charge power and fight tension.
export function rodTipFor(game) {
  const { cast, fight } = game;
  let bend = 0;
  if (cast.phase === 'charging') bend = cast.power / 100 * 34;
  if (fight.active) bend = 22 + (fight.tension / 100) * 44;
  if (cast.phase === 'bite') bend = 30;
  return { x: ROD_TIP.x + bend * 0.55, y: ROD_TIP.y + bend };
}

export function drawFishermanAndBoat(ctx, world, game) {
  const bob = Math.sin(world.time * 1.6) * 2.4;
  const boatY = SURFACE_Y + bob;
  // Reflection smudge.
  ctx.fillStyle = 'rgba(20,40,60,0.35)';
  ctx.beginPath(); ctx.ellipse(218, boatY + 30, 128, 13, 0, 0, Math.PI * 2); ctx.fill();
  // Hull.
  ctx.fillStyle = '#5e3d24';
  ctx.beginPath();
  ctx.moveTo(96, boatY - 16);
  ctx.lineTo(344, boatY - 16);
  ctx.quadraticCurveTo(322, boatY + 26, 262, boatY + 30);
  ctx.lineTo(158, boatY + 30);
  ctx.quadraticCurveTo(112, boatY + 22, 96, boatY - 16);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#7a5433';
  ctx.fillRect(96, boatY - 22, 248, 9);
  ctx.strokeStyle = 'rgba(40,24,12,0.55)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 3; i++) {
    ctx.beginPath();
    ctx.moveTo(112, boatY - 4 + i * 10);
    ctx.lineTo(330, boatY - 4 + i * 10);
    ctx.stroke();
  }
  // Crate and lantern in the boat.
  ctx.fillStyle = '#8a6a42';
  ctx.fillRect(128, boatY - 46, 40, 26);
  ctx.strokeStyle = 'rgba(60,40,20,0.7)';
  ctx.strokeRect(128, boatY - 46, 40, 26);
  const lampGlow = ctx.createRadialGradient(318, boatY - 40, 2, 318, boatY - 40, 40);
  lampGlow.addColorStop(0, 'rgba(255,214,140,0.9)');
  lampGlow.addColorStop(1, 'rgba(255,214,140,0)');
  ctx.fillStyle = lampGlow;
  ctx.fillRect(278, boatY - 80, 80, 80);
  ctx.fillStyle = '#ffd76a';
  ctx.fillRect(312, boatY - 50, 12, 18);

  // Fisherman silhouette: coat, hat, scarf, arm to the rod.
  const hipX = 228, hipY = boatY - 34;
  const shoulderX = 240, shoulderY = hipY - 62;
  ctx.strokeStyle = '#22303e';
  ctx.lineCap = 'round';
  ctx.lineWidth = 15;
  ctx.beginPath(); ctx.moveTo(hipX, hipY); ctx.lineTo(hipX + 34, hipY + 4); ctx.lineTo(hipX + 40, boatY - 14); ctx.stroke(); // legs
  ctx.lineWidth = 24;
  ctx.beginPath(); ctx.moveTo(hipX, hipY); ctx.lineTo(shoulderX, shoulderY); ctx.stroke(); // torso
  ctx.fillStyle = '#22303e';
  ctx.beginPath(); ctx.arc(shoulderX + 6, shoulderY - 24, 15, 0, Math.PI * 2); ctx.fill(); // head
  ctx.fillStyle = '#c8873a'; // hat
  ctx.beginPath(); ctx.ellipse(shoulderX + 6, shoulderY - 36, 26, 6, -0.08, 0, Math.PI * 2); ctx.fill();
  ctx.fillRect(shoulderX - 8, shoulderY - 52, 28, 17);
  ctx.strokeStyle = '#b84a3a'; // scarf
  ctx.lineWidth = 8;
  ctx.beginPath(); ctx.moveTo(shoulderX - 2, shoulderY - 8); ctx.quadraticCurveTo(shoulderX - 26, shoulderY + 6 + Math.sin(world.time * 2.2) * 4, shoulderX - 34, shoulderY + 26); ctx.stroke();

  // Rod: hand to bent tip, with guides.
  const tip = rodTipFor(game);
  const hand = { x: 272, y: shoulderY + 22 };
  ctx.strokeStyle = '#22303e';
  ctx.lineWidth = 12;
  ctx.beginPath(); ctx.moveTo(shoulderX, shoulderY + 8); ctx.lineTo(hand.x, hand.y); ctx.stroke(); // arm
  const butt = { x: hand.x - 34, y: hand.y + 20 };
  ctx.strokeStyle = '#3a2a1a';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(butt.x, butt.y);
  ctx.quadraticCurveTo((hand.x + tip.x) / 2 + 8, (hand.y + tip.y) / 2 - 16, tip.x, tip.y);
  ctx.stroke();
  ctx.fillStyle = '#c8ccd2';
  for (const t of [0.45, 0.7, 0.92]) {
    const gx = lerp(hand.x, tip.x, t), gy = lerp(hand.y, tip.y, t) - Math.sin(t * Math.PI) * 12;
    ctx.beginPath(); ctx.arc(gx, gy, 3.4, 0, Math.PI * 2); ctx.fill();
  }
  return tip;
}

export function drawLineAndBobber(ctx, world, game, tip) {
  const { cast, fight } = game;
  let end = null;
  let dangling = false;
  if (fight.active && fight.fish) end = { x: fight.fish.x + fight.fish.dir * 30, y: fight.fish.y - 4 };
  else if (['flying', 'waiting', 'nibble', 'bite'].includes(cast.phase)) {
    end = { x: cast.bobber.x, y: cast.bobber.y + bobberDip(cast, world.time) };
  } else {
    // Aiming/charging: the bobber dangles from the rod tip on a short line.
    dangling = true;
    const swing = Math.sin(world.time * 2.4) * 7 + (cast.phase === 'charging' ? cast.power * 0.12 : 0);
    end = { x: tip.x + 16 + swing, y: tip.y + 54 };
    cast.bobber.x = end.x;
    cast.bobber.y = end.y;
  }
  if (!end) return;
  const tension = fight.active ? fight.tension : cast.phase === 'bite' ? 70 : 16;
  const sag = lerp(86, 6, clamp(tension / 110, 0, 1));
  const midX = (tip.x + end.x) / 2;
  const midY = Math.max(tip.y, end.y) + sag * 0.55;
  ctx.strokeStyle = tension > 82 ? 'rgba(255,92,72,0.95)' : tension > 55 ? 'rgba(255,196,96,0.95)' : 'rgba(240,248,255,0.9)';
  ctx.lineWidth = fight.active ? 2.6 : 2;
  ctx.beginPath();
  ctx.moveTo(tip.x, tip.y);
  ctx.quadraticCurveTo(midX, midY, end.x, end.y);
  ctx.stroke();

  if (!fight.active && cast.phase !== 'flying' || dangling) {
    // Red-and-white bobber.
    const dip = bobberDip(cast, world.time);
    ctx.fillStyle = '#f2ede2';
    ctx.beginPath(); ctx.arc(cast.bobber.x, cast.bobber.y + dip, 9, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#d23c2a';
    ctx.beginPath(); ctx.arc(cast.bobber.x, cast.bobber.y + dip, 9, Math.PI, Math.PI * 2); ctx.fill();
    ctx.fillRect(cast.bobber.x - 1.6, cast.bobber.y + dip - 20, 3.2, 12);
    if (cast.phase === 'bite') {
      ctx.fillStyle = '#ffd76a';
      ctx.strokeStyle = 'rgba(90,40,10,0.9)';
      ctx.lineWidth = 6;
      ctx.font = '900 64px Georgia, serif';
      ctx.textAlign = 'center';
      const bounce = Math.abs(Math.sin(world.time * 9)) * 10;
      ctx.strokeText('!', cast.bobber.x, cast.bobber.y - 44 - bounce);
      ctx.fillText('!', cast.bobber.x, cast.bobber.y - 44 - bounce);
    } else if (cast.phase === 'nibble') {
      ctx.fillStyle = 'rgba(255,246,224,0.95)';
      ctx.font = 'bold 30px Georgia, serif';
      ctx.textAlign = 'center';
      ctx.fillText('…', cast.bobber.x, cast.bobber.y - 30);
    }
  }
}

export function drawAimGuide(ctx, world, game, rod) {
  const { cast } = game;
  if (cast.phase !== 'aim' && cast.phase !== 'charging') return;
  const power = cast.phase === 'charging' ? cast.power : 55;
  const landX = predictedLandX({ ...cast, power }, rod);
  // Dotted arc to the landing ring.
  ctx.fillStyle = 'rgba(255,246,224,0.85)';
  for (let i = 1; i < 16; i++) {
    const t = i / 16;
    const x = lerp(ROD_TIP.x, landX, t);
    const y = lerp(ROD_TIP.y, SURFACE_Y, t) - Math.sin(t * Math.PI) * (90 + power * 1.1);
    ctx.beginPath(); ctx.arc(x, y, 3.2, 0, Math.PI * 2); ctx.fill();
  }
  ctx.strokeStyle = 'rgba(255,215,106,0.95)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.ellipse(landX, SURFACE_Y + 4, 30 + Math.sin(world.time * 4) * 4, 8, 0, 0, Math.PI * 2);
  ctx.stroke();
  const zone = landX > 760 ? 'DEEP WATER' : landX > 560 ? 'MID WATER' : 'SHALLOWS';
  ctx.fillStyle = 'rgba(255,246,224,0.95)';
  ctx.font = 'bold 17px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText(zone, landX, SURFACE_Y + 34);
}

export function drawParticlesAndPopups(ctx, world) {
  for (const p of world.particles) {
    ctx.globalAlpha = clamp(1 - p.age / p.ttl, 0, 1);
    ctx.fillStyle = p.color;
    ctx.beginPath(); ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2); ctx.fill();
  }
  ctx.globalAlpha = 1;
  ctx.textAlign = 'center';
  for (const p of world.popups) {
    ctx.globalAlpha = clamp(1.4 - p.age / p.ttl, 0, 1);
    ctx.font = `900 ${p.size}px Georgia, serif`;
    ctx.strokeStyle = 'rgba(40,26,10,0.85)';
    ctx.lineWidth = 5;
    ctx.strokeText(p.text, p.x, p.y);
    ctx.fillStyle = p.color;
    ctx.fillText(p.text, p.x, p.y);
  }
  ctx.globalAlpha = 1;
}

export function drawScene(ctx, world, game, rod) {
  const pal = drawSkyAndHills(ctx, world);
  drawWater(ctx, world, pal);
  drawSpotProps(ctx, world);
  drawFishSchool(ctx, world);
  // Underwater tint so fish read as below the surface.
  const tint = ctx.createLinearGradient(0, SURFACE_Y, 0, H);
  tint.addColorStop(0, 'rgba(30,90,130,0.10)');
  tint.addColorStop(1, 'rgba(8,32,56,0.34)');
  ctx.fillStyle = tint;
  ctx.fillRect(0, SURFACE_Y, LEDGER_X, H - SURFACE_Y);
  drawAimGuide(ctx, world, game, rod);
  const tip = drawFishermanAndBoat(ctx, world, game);
  drawLineAndBobber(ctx, world, game, tip);
  drawParticlesAndPopups(ctx, world);
}
