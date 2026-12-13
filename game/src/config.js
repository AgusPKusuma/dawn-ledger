// Dawn Ledger — shared constants: canvas size, water line, day length, palette stops.
export const W = 1280;
export const H = 800;
export const SURFACE_Y = 428;          // water surface
export const LEDGER_X = 972;           // right-hand ledger panel
export const DAY_SECONDS = 360;        // one dawn-to-dusk day of real time
export const DAY_START_MIN = 5 * 60 + 30;   // 05:30
export const DAY_END_MIN = 19 * 60 + 30;    // 19:30

// Palette keyframes across the day: [dayT, skyTop, skyMid, skyLow, sun, waterTop, waterDeep, hillFar, hillNear]
export const PALETTE_STOPS = [
  [0.00, '#2b3a67', '#7a5a8c', '#f2a65a', '#ffd9a0', '#3d6e8f', '#16324a', '#4a4a72', '#2c2c4a'],
  [0.18, '#4a7ab5', '#9fc3e0', '#f7d9a8', '#fff0c0', '#4a90b8', '#1d4a66', '#5a7a8c', '#35505e'],
  [0.50, '#3f8fd2', '#a8d8f0', '#e8f4f8', '#fffbe8', '#3fa8c8', '#14506e', '#6a9a8a', '#3d6655'],
  [0.80, '#5a6ab0', '#c88a7a', '#f7b267', '#ffd9a0', '#4a7a9e', '#1a3a56', '#5e5570', '#38304e'],
  [1.00, '#232347', '#6e4468', '#e07a4a', '#ffb37a', '#2e5678', '#10243c', '#3c3658', '#232038'],
];

export function clamp(v, lo, hi) { return v < lo ? lo : v > hi ? hi : v; }
export function lerp(a, b, t) { return a + (b - a) * t; }

function hexRgb(hex) {
  return [parseInt(hex.slice(1, 3), 16), parseInt(hex.slice(3, 5), 16), parseInt(hex.slice(5, 7), 16)];
}

// Interpolated palette for a day fraction 0..1 (dawn to dusk).
export function paletteAt(dayT) {
  const t = clamp(dayT, 0, 1);
  let a = PALETTE_STOPS[0], b = PALETTE_STOPS[PALETTE_STOPS.length - 1];
  for (let i = 0; i < PALETTE_STOPS.length - 1; i++) {
    if (t >= PALETTE_STOPS[i][0] && t <= PALETTE_STOPS[i + 1][0]) { a = PALETTE_STOPS[i]; b = PALETTE_STOPS[i + 1]; break; }
  }
  const span = (b[0] - a[0]) || 1;
  const f = clamp((t - a[0]) / span, 0, 1);
  const mix = (ca, cb) => {
    const A = hexRgb(ca), B = hexRgb(cb);
    return `rgb(${Math.round(lerp(A[0], B[0], f))},${Math.round(lerp(A[1], B[1], f))},${Math.round(lerp(A[2], B[2], f))})`;
  };
  return {
    skyTop: mix(a[1], b[1]), skyMid: mix(a[2], b[2]), skyLow: mix(a[3], b[3]),
    sun: mix(a[4], b[4]), waterTop: mix(a[5], b[5]), waterDeep: mix(a[6], b[6]),
    hillFar: mix(a[7], b[7]), hillNear: mix(a[8], b[8]),
  };
}

export function clockLabel(dayT) {
  const mins = Math.round(lerp(DAY_START_MIN, DAY_END_MIN, clamp(dayT, 0, 1)));
  const hh = String(Math.floor(mins / 60)).padStart(2, '0');
  const mm = String(mins % 60).padStart(2, '0');
  return `${hh}:${mm}`;
}

export function dayPhaseName(dayT) {
  if (dayT < 0.16) return 'Dawn';
  if (dayT < 0.42) return 'Morning';
  if (dayT < 0.62) return 'Midday';
  if (dayT < 0.84) return 'Afternoon';
  return 'Dusk';
}
