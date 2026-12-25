// Automatically active for 3 days: Dec 25, 26, and 27, 2026.
// Automatically reverts to the original Fit365 theme on Dec 28, 2026.
const CHRISTMAS_START_MS = new Date(2026, 11, 25, 0, 0, 0).getTime(); // Dec 25, 2026 00:00
const CHRISTMAS_END_MS = new Date(2026, 11, 28, 0, 0, 0).getTime();   // Dec 28, 2026 00:00

export function isChristmasThemeActive(now = new Date()) {
  const ts = now.getTime();
  return ts >= CHRISTMAS_START_MS && ts < CHRISTMAS_END_MS;
}
