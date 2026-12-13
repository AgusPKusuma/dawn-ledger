// Interface: title bar, the paper ledger, power and tension meters,
// shop, help, catch card and day summary. Big type that reads when shrunk.
import { W, H, LEDGER_X, SURFACE_Y, clockLabel, dayPhaseName, clamp } from './config.js';
import { currentSpot } from './world.js';
import { currentBait, shopRows } from './ledger.js';
import { drawFish } from './render.js';

export const SHOP_RECT = { x: 150, y: 118, w: 660, h: 560 };
export const SHOP_ROW_H = 64;

function panel(ctx, x, y, w, h, fill, stroke) {
  ctx.fillStyle = fill;
  ctx.strokeStyle = stroke;
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 14);
  ctx.fill();
  ctx.stroke();
}

export function drawTitleBar(ctx, world, ledger) {
  ctx.fillStyle = 'rgba(16,26,42,0.72)';
  ctx.fillRect(0, 0, LEDGER_X, 86);
  ctx.textAlign = 'left';
  ctx.fillStyle = '#ffd76a';
  ctx.font = '900 44px Georgia, serif';
  ctx.fillText('DAWN LEDGER', 26, 56);
  ctx.fillStyle = '#fff6e0';
  ctx.font = 'bold 21px Georgia, serif';
  ctx.fillText(`Day ${world.day} · ${clockLabel(world.dayT)} ${dayPhaseName(world.dayT)} · ${currentSpot(world).name}`, 392, 38);
  ctx.font = '19px Georgia, serif';
  ctx.fillStyle = '#cfe4f2';
  ctx.fillText(`Bait: ${currentBait(ledger).name}  (Q to change)`, 392, 66);
  // Coin purse + catch counter, top right of the scene.
  ctx.textAlign = 'right';
  ctx.fillStyle = '#ffd76a';
  ctx.font = '900 34px Georgia, serif';
  ctx.fillText(`🪙 ${ledger.coins}`, LEDGER_X - 22, 42);
  ctx.fillStyle = '#fff6e0';
  ctx.font = 'bold 21px Georgia, serif';
  ctx.fillText(`🐟 caught today: ${ledger.caughtToday}`, LEDGER_X - 22, 72);
  // Day progress ribbon.
  ctx.fillStyle = 'rgba(255,246,224,0.25)';
  ctx.fillRect(0, 86, LEDGER_X, 6);
  const grad = ctx.createLinearGradient(0, 0, LEDGER_X, 0);
  grad.addColorStop(0, '#f2a65a'); grad.addColorStop(0.5, '#ffe9a8'); grad.addColorStop(1, '#e07a4a');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 86, LEDGER_X * clamp(world.dayT, 0, 1), 6);
}

export function drawLedgerPanel(ctx, world, ledger) {
  const x = LEDGER_X, w = W - LEDGER_X;
  ctx.fillStyle = '#f4e8c8';
  ctx.fillRect(x, 0, w, H);
  ctx.strokeStyle = '#b89a5e';
  ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(x + 2, 0); ctx.lineTo(x + 2, H); ctx.stroke();
  // Ruled lines.
  ctx.strokeStyle = 'rgba(150,120,70,0.35)';
  ctx.lineWidth = 1;
  for (let y = 168; y < H - 120; y += 42) {
    ctx.beginPath(); ctx.moveTo(x + 16, y); ctx.lineTo(W - 16, y); ctx.stroke();
  }
  ctx.textAlign = 'center';
  ctx.fillStyle = '#5e3d1a';
  ctx.font = '900 34px Georgia, serif';
  ctx.fillText('DAY LEDGER', x + w / 2, 52);
  ctx.font = 'italic 19px Georgia, serif';
  ctx.fillStyle = '#8a6a3a';
  ctx.fillText(`Day ${world.day} — every fish, weighed & priced`, x + w / 2, 82);
  ctx.strokeStyle = '#b89a5e';
  ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(x + 20, 98); ctx.lineTo(W - 20, 98); ctx.stroke();

  const shown = ledger.entries.slice(-11);
  if (shown.length === 0) {
    ctx.fillStyle = '#8a6a3a';
    ctx.font = 'italic 21px Georgia, serif';
    ctx.fillText('No fish yet.', x + w / 2, 170);
    ctx.fillText('The lake is waiting…', x + w / 2, 202);
  }
  shown.forEach((entry, i) => {
    const y = 140 + i * 42;
    ctx.textAlign = 'left';
    ctx.fillStyle = entry.rare ? '#b87808' : '#3d2c14';
    ctx.font = `${entry.rare ? '900' : 'bold'} 20px Georgia, serif`;
    ctx.fillText(`${entry.rare ? '✦ ' : ''}${entry.name}`, x + 18, y);
    ctx.textAlign = 'right';
    ctx.font = '19px Georgia, serif';
    ctx.fillText(`${entry.kg.toFixed(2)} kg`, W - 92, y);
    ctx.fillStyle = '#8a5a08';
    ctx.font = '900 20px Georgia, serif';
    ctx.fillText(`${entry.coins}🪙`, W - 16, y);
  });

  // Totals block pinned to the bottom.
  ctx.fillStyle = '#e8d8ae';
  ctx.fillRect(x + 10, H - 118, w - 20, 106);
  ctx.strokeStyle = '#b89a5e';
  ctx.strokeRect(x + 10, H - 118, w - 20, 106);
  ctx.textAlign = 'left';
  ctx.fillStyle = '#5e3d1a';
  ctx.font = 'bold 21px Georgia, serif';
  ctx.fillText(`Fish today: ${ledger.caughtToday}`, x + 24, H - 82);
  ctx.font = '900 30px Georgia, serif';
  ctx.fillText(`Day worth: ${ledger.earnedToday} 🪙`, x + 24, H - 44);
  if (ledger.bestToday) {
    ctx.font = 'italic 17px Georgia, serif';
    ctx.fillStyle = '#8a6a3a';
    ctx.fillText(`Best: ${ledger.bestToday.name} · ${ledger.bestToday.coins}🪙`, x + 24, H - 20);
  }
}

export function drawPowerMeter(ctx, cast) {
  if (cast.phase !== 'charging' && cast.phase !== 'aim') return;
  const x = 356, y = 560, w = 430, h = 34;
  ctx.textAlign = 'left';
  ctx.fillStyle = '#fff6e0';
  ctx.font = '900 24px Georgia, serif';
  ctx.strokeStyle = 'rgba(20,30,44,0.8)';
  ctx.lineWidth = 4;
  const label = cast.phase === 'charging' ? 'CAST POWER — release to throw!' : 'Hold SPACE / mouse to charge your cast';
  ctx.strokeText(label, x, y - 14);
  ctx.fillText(label, x, y - 14);
  panel(ctx, x, y, w, h, 'rgba(16,26,42,0.78)', 'rgba(255,246,224,0.7)');
  const power = cast.phase === 'charging' ? cast.power : 0;
  const grad = ctx.createLinearGradient(x, 0, x + w, 0);
  grad.addColorStop(0, '#5ab86a'); grad.addColorStop(0.65, '#ffd76a'); grad.addColorStop(1, '#e05a3a');
  ctx.fillStyle = grad;
  if (power > 0) {
    ctx.beginPath();
    ctx.roundRect(x + 4, y + 4, (w - 8) * power / 100, h - 8, 8);
    ctx.fill();
  }
  ctx.fillStyle = 'rgba(255,246,224,0.9)';
  ctx.font = 'bold 16px Georgia, serif';
  ctx.fillText('shallows', x + 8, y + h + 22);
  ctx.textAlign = 'right';
  ctx.fillText('deep water →', x + w - 8, y + h + 22);
}

export function drawTensionMeter(ctx, fight, rod, line) {
  if (!fight.active) return;
  const x = 300, y = 648, w = 560, h = 40;
  const cap = rod.tensionCap;
  ctx.textAlign = 'left';
  ctx.font = '900 27px Georgia, serif';
  ctx.strokeStyle = 'rgba(20,30,44,0.85)';
  ctx.lineWidth = 5;
  const label = fight.running ? 'IT RUNS! Ease off or the line snaps!' : 'HOLD to reel — watch the tension!';
  ctx.fillStyle = fight.running ? '#ff9a7a' : '#fff6e0';
  ctx.strokeText(label, x, y - 16);
  ctx.fillText(label, x, y - 16);
  panel(ctx, x, y, w, h, 'rgba(16,26,42,0.82)', 'rgba(255,246,224,0.75)');
  // Zones: green safe, amber strain, red snap.
  const zone = (from, to, color) => {
    ctx.fillStyle = color;
    ctx.fillRect(x + 4 + (w - 8) * from, y + 4, (w - 8) * (to - from), h - 8);
  };
  zone(0, 0.55, 'rgba(90,184,106,0.55)');
  zone(0.55, 0.82, 'rgba(255,196,64,0.6)');
  zone(0.82, 1, 'rgba(224,60,40,0.75)');
  const frac = clamp(fight.tension / cap, 0, 1);
  ctx.fillStyle = '#fff6e0';
  ctx.fillRect(x + 4 + (w - 8) * frac - 4, y - 4, 8, h + 8);
  ctx.font = 'bold 17px Georgia, serif';
  ctx.fillStyle = '#fff6e0';
  ctx.fillText('TENSION', x + 10, y + h + 24);
  ctx.textAlign = 'right';
  ctx.fillText('SNAP!', x + w - 10, y + h + 24);
  // Distance + slack readouts.
  ctx.textAlign = 'left';
  ctx.font = 'bold 20px Georgia, serif';
  ctx.fillText(`Fish: ${Math.round(fight.distance * 28)} m out`, x, y - 48);
  if (fight.slack > 0.4) {
    ctx.fillStyle = '#ffb37a';
    ctx.fillText(`Slack! It will shake free in ${Math.max(0, line.slackGrace - fight.slack).toFixed(1)}s`, x + 210, y - 48);
  }
}

export function drawBanner(ctx, world) {
  const banner = world.banner;
  if (!banner) return;
  const a = clamp(Math.min(banner.age / 0.18, (banner.ttl - banner.age) / 0.3), 0, 1);
  ctx.globalAlpha = a;
  ctx.textAlign = 'center';
  ctx.font = '900 72px Georgia, serif';
  ctx.strokeStyle = 'rgba(24,20,14,0.9)';
  ctx.lineWidth = 10;
  ctx.strokeText(banner.text, LEDGER_X / 2, 218);
  ctx.fillStyle = banner.color;
  ctx.fillText(banner.text, LEDGER_X / 2, 218);
  if (banner.sub) {
    ctx.font = 'bold 28px Georgia, serif';
    ctx.lineWidth = 6;
    ctx.strokeText(banner.sub, LEDGER_X / 2, 260);
    ctx.fillStyle = '#fff6e0';
    ctx.fillText(banner.sub, LEDGER_X / 2, 260);
  }
  ctx.globalAlpha = 1;
}

export function drawPromptBar(ctx, text) {
  ctx.fillStyle = 'rgba(16,26,42,0.78)';
  ctx.fillRect(0, H - 52, LEDGER_X, 52);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#fff6e0';
  ctx.font = 'bold 22px Georgia, serif';
  ctx.fillText(text, LEDGER_X / 2, H - 18);
}

export function drawCatchCard(ctx, world, card) {
  if (!card) return;
  const { species, entry } = card;
  const w = 560, h = 330, x = (LEDGER_X - w) / 2, y = 196;
  panel(ctx, x, y, w, h, 'rgba(244,232,200,0.97)', '#b89a5e');
  ctx.textAlign = 'center';
  ctx.fillStyle = '#5e3d1a';
  ctx.font = '900 34px Georgia, serif';
  ctx.fillText(entry.rare ? '✦ A LEGEND OF THE LAKE ✦' : 'CAUGHT!', x + w / 2, y + 52);
  drawFish(ctx, species, x + w / 2, y + 140, 1, 2.1, world.time);
  ctx.fillStyle = '#3d2c14';
  ctx.font = '900 40px Georgia, serif';
  ctx.fillText(species.name, x + w / 2, y + 228);
  ctx.font = 'bold 28px Georgia, serif';
  ctx.fillText(`${entry.kg.toFixed(2)} kg   ·   +${entry.coins} 🪙${entry.perfect ? '   ·   perfect hook +25%' : ''}`, x + w / 2, y + 272);
  ctx.font = 'italic 20px Georgia, serif';
  ctx.fillStyle = '#8a6a3a';
  ctx.fillText('Written into the ledger. Press SPACE to fish on.', x + w / 2, y + 306);
}

export function drawShop(ctx, world, ledger) {
  const { x, y, w, h } = SHOP_RECT;
  ctx.fillStyle = 'rgba(10,18,30,0.55)';
  ctx.fillRect(0, 0, LEDGER_X, H);
  panel(ctx, x, y, w, h, 'rgba(244,232,200,0.98)', '#b89a5e');
  ctx.textAlign = 'left';
  ctx.fillStyle = '#5e3d1a';
  ctx.font = '900 40px Georgia, serif';
  ctx.fillText('🛶 BAIT & TACKLE', x + 30, y + 56);
  ctx.textAlign = 'right';
  ctx.fillStyle = '#8a5a08';
  ctx.font = '900 32px Georgia, serif';
  ctx.fillText(`🪙 ${ledger.coins}`, x + w - 30, y + 56);
  ctx.textAlign = 'left';
  ctx.font = 'italic 19px Georgia, serif';
  ctx.fillStyle = '#8a6a3a';
  ctx.fillText(`Day ${world.day} so far: ${ledger.caughtToday} fish · worth ${ledger.earnedToday} 🪙 — better gear, bigger fish.`, x + 30, y + 88);

  shopRows(ledger).forEach((row, i) => {
    const ry = y + 108 + i * SHOP_ROW_H;
    ctx.fillStyle = row.state === 'equipped' ? 'rgba(120,180,90,0.35)' : 'rgba(255,255,255,0.4)';
    ctx.beginPath(); ctx.roundRect(x + 20, ry, w - 40, SHOP_ROW_H - 8, 10); ctx.fill();
    ctx.fillStyle = '#3d2c14';
    ctx.font = '900 24px Georgia, serif';
    ctx.fillText(`${i + 1}. ${row.name}`, x + 38, ry + 30);
    ctx.font = '17px Georgia, serif';
    ctx.fillStyle = '#6e5636';
    ctx.fillText(row.blurb, x + 38, ry + 52);
    ctx.textAlign = 'right';
    ctx.font = '900 24px Georgia, serif';
    if (row.state === 'equipped') { ctx.fillStyle = '#3d7a2c'; ctx.fillText('IN USE ✓', x + w - 38, ry + 38); }
    else if (row.state === 'owned') { ctx.fillStyle = '#3d7a2c'; ctx.fillText('OWNED — equip', x + w - 38, ry + 38); }
    else if (row.state === 'maxed') { ctx.fillStyle = '#8a6a3a'; ctx.fillText('FINEST ✓', x + w - 38, ry + 38); }
    else { ctx.fillStyle = row.state === 'buyable' ? '#8a5a08' : '#b03a2a'; ctx.fillText(`${row.price} 🪙`, x + w - 38, ry + 38); }
    ctx.textAlign = 'left';
  });
  ctx.textAlign = 'center';
  ctx.fillStyle = '#5e3d1a';
  ctx.font = 'bold 21px Georgia, serif';
  ctx.fillText('Click a row or press its number · B / Esc to return to the lake', x + w / 2, y + h - 22);
}

export function drawHelp(ctx) {
  ctx.fillStyle = 'rgba(10,18,30,0.62)';
  ctx.fillRect(0, 0, LEDGER_X, H);
  const w = 680, h = 540, x = (LEDGER_X - w) / 2, y = 120;
  panel(ctx, x, y, w, h, 'rgba(244,232,200,0.98)', '#b89a5e');
  ctx.textAlign = 'center';
  ctx.fillStyle = '#5e3d1a';
  ctx.font = '900 40px Georgia, serif';
  ctx.fillText('HOW TO FISH THE LEDGER', x + w / 2, y + 58);
  const lines = [
    ['Aim', 'Mouse or ← → move the landing ring'],
    ['Cast', 'HOLD Space / mouse — release to throw'],
    ['Bite', 'Nibbles telegraph… then “!” — press Space FAST'],
    ['Fight', 'HOLD to reel; EASE OFF when it runs'],
    ['Tension', 'Red zone snaps the line; slack shakes it free'],
    ['Spots', '1 Reeds · 2 Deep Hole · 3 Old Pier'],
    ['Bait', 'Q changes bait · B opens the shop'],
    ['Day', 'Dawn→dusk: species feed at different hours'],
    ['Keys', 'P pause · M mute · R restart day · H help'],
  ];
  ctx.textAlign = 'left';
  lines.forEach(([k, v], i) => {
    const ly = y + 116 + i * 44;
    ctx.fillStyle = '#8a5a08';
    ctx.font = '900 24px Georgia, serif';
    ctx.fillText(k, x + 44, ly);
    ctx.fillStyle = '#3d2c14';
    ctx.font = '23px Georgia, serif';
    ctx.fillText(v, x + 168, ly);
  });
  ctx.textAlign = 'center';
  ctx.font = 'italic 20px Georgia, serif';
  ctx.fillStyle = '#8a6a3a';
  ctx.fillText('Every fish is weighed, priced and written in the ledger.', x + w / 2, y + h - 28);
}

export function drawDaySummary(ctx, world, ledger) {
  ctx.fillStyle = 'rgba(10,14,30,0.55)';
  ctx.fillRect(0, 0, LEDGER_X, H);
  const w = 620, h = 420, x = (LEDGER_X - w) / 2, y = 170;
  panel(ctx, x, y, w, h, 'rgba(244,232,200,0.98)', '#b89a5e');
  ctx.textAlign = 'center';
  ctx.fillStyle = '#5e3d1a';
  ctx.font = '900 46px Georgia, serif';
  ctx.fillText(`🌅 DAY ${world.day} — THE LEDGER CLOSES`, x + w / 2, y + 68);
  ctx.fillStyle = '#3d2c14';
  ctx.font = 'bold 30px Georgia, serif';
  ctx.fillText(`${ledger.caughtToday} fish caught`, x + w / 2, y + 138);
  ctx.font = '900 44px Georgia, serif';
  ctx.fillStyle = '#8a5a08';
  ctx.fillText(`Day worth: ${ledger.earnedToday} 🪙`, x + w / 2, y + 198);
  ctx.font = 'bold 26px Georgia, serif';
  ctx.fillStyle = '#3d2c14';
  ctx.fillText(ledger.bestToday
    ? `Best catch: ${ledger.bestToday.name} · ${ledger.bestToday.kg.toFixed(2)} kg · ${ledger.bestToday.coins} 🪙`
    : 'No fish today. The lake keeps its secrets.', x + w / 2, y + 252);
  ctx.fillText(`Purse: ${ledger.coins} 🪙 · Lifetime fish: ${ledger.lifetimeCaught}`, x + w / 2, y + 300);
  ctx.font = '900 28px Georgia, serif';
  ctx.fillStyle = '#3d7a2c';
  ctx.fillText('Press ENTER for tomorrow at dawn', x + w / 2, y + 366);
}

export function drawPaused(ctx) {
  ctx.fillStyle = 'rgba(10,18,30,0.5)';
  ctx.fillRect(0, 0, LEDGER_X, H);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#fff6e0';
  ctx.font = '900 64px Georgia, serif';
  ctx.fillText('⏸ PAUSED', LEDGER_X / 2, 380);
  ctx.font = 'bold 26px Georgia, serif';
  ctx.fillText('Press P to return to the water', LEDGER_X / 2, 428);
}

export { SURFACE_Y };
