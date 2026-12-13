// The lake's fish, spots, baits and gear — all original names and numbers.
// depth: 0 surface .. 1 lake bed. active: [dawn, midday, dusk] appetite weights.
export const SPECIES = [
  { id: 'minnow', name: 'Ember Minnow', body: '#e8873a', belly: '#f7d9a8', fin: '#c45f22', pattern: 'stripe',
    len: 46, depth: 0.12, weightKg: [0.08, 0.4], coinsPerKg: 26, strength: 0.25, speed: 46, active: [1.4, 1.0, 1.2] },
  { id: 'perch', name: 'Ledger Perch', body: '#5a9e4a', belly: '#dce8b0', fin: '#e8873a', pattern: 'bars',
    len: 72, depth: 0.32, weightKg: [0.3, 1.4], coinsPerKg: 30, strength: 0.45, speed: 38, active: [1.3, 0.8, 1.3] },
  { id: 'trout', name: 'Mist Trout', body: '#7a9ab8', belly: '#eef2f2', fin: '#4a6a8c', pattern: 'spots',
    len: 88, depth: 0.45, weightKg: [0.5, 2.6], coinsPerKg: 42, strength: 0.62, speed: 52, active: [1.6, 0.5, 1.5] },
  { id: 'catfish', name: 'Mudwhisker', body: '#5e5248', belly: '#b8a88e', fin: '#40382f', pattern: 'plain',
    len: 118, depth: 0.88, weightKg: [1.2, 6.5], coinsPerKg: 34, strength: 0.85, speed: 26, active: [0.7, 0.6, 1.7] },
  { id: 'pike', name: 'Reed Pike', body: '#3d7a52', belly: '#e8e4b8', fin: '#2c5a3c', pattern: 'spots',
    len: 126, depth: 0.4, weightKg: [1.0, 5.2], coinsPerKg: 48, strength: 0.95, speed: 64, active: [1.2, 0.9, 1.1] },
  { id: 'koi', name: 'Coin Koi', body: '#f2ede2', belly: '#ffffff', fin: '#e05a3a', pattern: 'patches',
    len: 96, depth: 0.55, weightKg: [0.8, 3.8], coinsPerKg: 72, strength: 0.7, speed: 40, active: [1.0, 1.3, 1.0] },
  { id: 'dawnfish', name: 'First-Light Arowana', body: '#f2b63a', belly: '#ffe9b0', fin: '#d98a1e', pattern: 'scales',
    len: 140, depth: 0.6, weightKg: [2.0, 7.5], coinsPerKg: 130, strength: 1.25, speed: 58, active: [2.2, 0.15, 1.8], rare: true },
];

// Fishing spots: keys 1/2/3. Each skews which species cruise past and how deep they sit.
export const SPOTS = [
  { id: 'reeds', name: 'The Reeds', key: '1', depthBias: -0.18, mix: { minnow: 2.2, perch: 1.8, pike: 1.6, trout: 0.6, catfish: 0.3, koi: 0.8, dawnfish: 0.5 },
    blurb: 'Shallow and busy — small fish, quick bites.' },
  { id: 'deep', name: 'The Deep Hole', key: '2', depthBias: 0.22, mix: { minnow: 0.4, perch: 0.7, pike: 0.8, trout: 1.4, catfish: 2.2, koi: 1.0, dawnfish: 1.2 },
    blurb: 'Cold and dark — heavy fish, slow and strong.' },
  { id: 'pier', name: 'The Old Pier', key: '3', depthBias: 0.0, mix: { minnow: 1.0, perch: 1.2, pike: 1.0, trout: 1.1, catfish: 0.8, koi: 1.9, dawnfish: 1.0 },
    blurb: 'Pilings and shade — coin koi gather here.' },
];

// Baits: owned once, then selected with Q. Better bait = faster bites, rarer fish.
export const BAITS = [
  { id: 'crumb', name: 'Bread Crumb', price: 0, biteSpeed: 1.0, rareBoost: 1.0, blurb: 'Free. The minnows approve.' },
  { id: 'worm', name: 'Night Worm', price: 40, biteSpeed: 1.35, rareBoost: 1.6, blurb: 'Bites come sooner; perch and trout notice.' },
  { id: 'spinner', name: 'Brass Spinner', price: 110, biteSpeed: 1.7, rareBoost: 2.6, blurb: 'Flashes like a coin. Pike and koi chase it.' },
  { id: 'dawnfly', name: 'Dawn Fly', price: 240, biteSpeed: 2.1, rareBoost: 4.5, blurb: 'Tied at first light. The golden one rises for it.' },
];

// Gear upgrades change the cast itself: reach, and how much tension the line survives.
export const GEAR = [
  { id: 'rod', name: 'Rod', levels: [
    { name: 'Hazel Stick', price: 0, reach: 0.78, tensionCap: 100 },
    { name: 'Split-Cane Rod', price: 90, reach: 0.92, tensionCap: 112 },
    { name: 'Ledger Carbon Rod', price: 220, reach: 1.06, tensionCap: 126 },
  ] },
  { id: 'line', name: 'Line', levels: [
    { name: 'Twine', price: 0, slackGrace: 2.2, reelPower: 1.0 },
    { name: 'Braided Line', price: 70, slackGrace: 3.2, reelPower: 1.18 },
    { name: 'Silk Leader', price: 180, slackGrace: 4.4, reelPower: 1.38 },
  ] },
];

export function speciesById(id) { return SPECIES.find((s) => s.id === id); }

// Appetite of a species at a day fraction, from its [dawn, midday, dusk] weights.
export function appetiteAt(species, dayT) {
  const [dawn, mid, dusk] = species.active;
  if (dayT < 0.5) return dawn + (mid - dawn) * (dayT / 0.5);
  return mid + (dusk - mid) * ((dayT - 0.5) / 0.5);
}
