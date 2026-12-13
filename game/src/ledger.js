// The ledger: coins, the day's catch log, bait ownership, gear levels, and the shop.
import { BAITS, GEAR } from './species.js';

export function createLedger() {
  return {
    coins: 25,
    entries: [],           // {name, kg, coins, timeLabel, rare}
    caughtToday: 0,
    earnedToday: 0,
    bestToday: null,       // entry with the highest coin value
    ownedBaits: new Set(['crumb']),
    baitIndex: 0,
    gearLevels: { rod: 0, line: 0 },
    lifetimeCaught: 0,
  };
}

export function currentBait(ledger) { return BAITS[ledger.baitIndex]; }
export function rodStats(ledger) { return GEAR[0].levels[ledger.gearLevels.rod]; }
export function lineStats(ledger) { return GEAR[1].levels[ledger.gearLevels.line]; }

// Weigh a caught fish and write it into the day's ledger. Returns the entry.
export function recordCatch(ledger, species, kg, timeLabel, perfectHook) {
  const bonus = perfectHook ? 1.25 : 1;
  const coins = Math.max(2, Math.round(kg * species.coinsPerKg * bonus));
  const entry = { name: species.name, kg, coins, timeLabel, rare: !!species.rare, perfect: !!perfectHook };
  ledger.entries.push(entry);
  ledger.caughtToday += 1;
  ledger.lifetimeCaught += 1;
  ledger.earnedToday += coins;
  ledger.coins += coins;
  if (!ledger.bestToday || coins > ledger.bestToday.coins) ledger.bestToday = entry;
  return entry;
}

export function startNextDay(ledger) {
  ledger.entries = [];
  ledger.caughtToday = 0;
  ledger.earnedToday = 0;
  ledger.bestToday = null;
}

// Shop rows in display order: baits first, then gear upgrades. Each row knows its state.
export function shopRows(ledger) {
  const rows = [];
  BAITS.forEach((bait, i) => {
    const owned = ledger.ownedBaits.has(bait.id);
    rows.push({
      kind: 'bait', index: i, name: bait.name, blurb: bait.blurb, price: bait.price,
      state: owned ? (ledger.baitIndex === i ? 'equipped' : 'owned') : (ledger.coins >= bait.price ? 'buyable' : 'dear'),
    });
  });
  GEAR.forEach((gear) => {
    const level = ledger.gearLevels[gear.id];
    const next = gear.levels[level + 1];
    rows.push({
      kind: 'gear', id: gear.id, name: next ? `${gear.name}: ${next.name}` : `${gear.name}: ${gear.levels[level].name}`,
      blurb: next ? gearBlurb(gear.id, next) : 'Best in the shop. Nothing finer.',
      price: next ? next.price : null,
      state: !next ? 'maxed' : (ledger.coins >= next.price ? 'buyable' : 'dear'),
    });
  });
  return rows;
}

function gearBlurb(id, level) {
  if (id === 'rod') return `Casts farther, holds ${level.tensionCap} tension before snapping.`;
  return `Reels ${Math.round((level.reelPower - 1) * 100)}% stronger, slack forgiven longer.`;
}

// Attempt to buy/equip a shop row. Returns 'bought' | 'equipped' | 'denied'.
export function buyRow(ledger, row) {
  if (row.kind === 'bait') {
    const bait = BAITS[row.index];
    if (ledger.ownedBaits.has(bait.id)) { ledger.baitIndex = row.index; return 'equipped'; }
    if (ledger.coins < bait.price) return 'denied';
    ledger.coins -= bait.price;
    ledger.ownedBaits.add(bait.id);
    ledger.baitIndex = row.index;
    return 'bought';
  }
  const gear = GEAR.find((g) => g.id === row.id);
  const next = gear.levels[ledger.gearLevels[gear.id] + 1];
  if (!next || ledger.coins < next.price) return 'denied';
  ledger.coins -= next.price;
  ledger.gearLevels[gear.id] += 1;
  return 'bought';
}

export function cycleBait(ledger) {
  const owned = BAITS.map((b, i) => (ledger.ownedBaits.has(b.id) ? i : -1)).filter((i) => i >= 0);
  const pos = owned.indexOf(ledger.baitIndex);
  ledger.baitIndex = owned[(pos + 1) % owned.length];
  return currentBait(ledger);
}
