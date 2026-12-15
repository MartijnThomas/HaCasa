// fork: weather icons drawn for this fork (config.wxSet "glasshome", "Alternative" in the settings), for every place that shows
// a condition (wxIcon in sky.js). A few plain shapes on a 48 px grid. As images: every file brings gradients with the same ids.
const at = (x, y, s, body) => `<g transform="translate(${x} ${y}) scale(${s})">${body}</g>`;
const cloud = (x, y, s = 1) => at(x, y, s, '<path fill="url(#c)" d="M17 36A12 12 0 1 1 28.5 18.5 9.3 9.3 0 1 1 33 36z"/>');
const sun = (x, y, r) => `<circle cx="${x}" cy="${y}" r="${r}" fill="url(#s)"/>`;
const moon = (x, y, s) => at(x, y, s, '<path fill="url(#m)" d="M27.5 7.5A17 17 0 1 0 41 29.2 14.2 14.2 0 0 1 27.5 7.5z"/>');
const drops = (...l) => `<path fill="#4aa8fa" d="${l.map(([x, y]) => `M${x} ${y}c2.1 2.9 3.7 5 3.7 7.2a3.7 3.7 0 0 1-7.4 0c0-2.2 1.6-4.3 3.7-7.2z`).join("")}"/>`;   // x, y: the tip
const flake = (x, y, r) => `<path d="${[90, 30, 150].map(a => { const c = Math.cos(a * Math.PI / 180) * r, s = Math.sin(a * Math.PI / 180) * r; return `M${(x - c).toFixed(1)} ${(y - s).toFixed(1)}l${(2 * c).toFixed(1)} ${(2 * s).toFixed(1)}`; }).join("")}" stroke="#4aa8fa" stroke-width="2.6" stroke-linecap="round"/>`;
const ball = (x, y) => `<circle cx="${x}" cy="${y}" r="3" fill="#4aa8fa"/>`;
const bolt = (x, y, s) => at(x, y, s, '<path d="M5 0h8L9.8 7H15L4 21l2.2-10H1z" fill="url(#s)" stroke="url(#s)" stroke-width="2.4" stroke-linejoin="round"/>');
const line = (d, c) => `<path d="${d}" stroke="${c}" stroke-width="3.8" stroke-linecap="round"/>`;
const UP = cloud(1, -8);   // a cloud with something falling out of it
const ART = {
  sunny: () => sun(24, 24.5, 15),
  "clear-night": () => moon(-1, 0, 1),
  partlycloudy: () => sun(31.5, 17.5, 11.5) + cloud(-2.5, 7.5, .95),
  "partlycloudy-night": () => moon(13, 1, .78) + cloud(-2.5, 7.5, .95),
  cloudy: () => cloud(-1.5, -1.5, 1.08),
  fog: () => UP + line("M10 35.5h28M16 43h16", "#a9b9d6"),
  rainy: () => UP + drops([18.5, 32.5], [29.5, 32.5]),
  pouring: () => UP + drops([13.5, 31.5], [24, 35], [34.5, 31.5]),
  lightning: () => UP + bolt(16, 23, 1),
  "lightning-rainy": () => UP + drops([35, 32.5]) + bolt(13.5, 23, 1),
  snowy: () => UP + flake(24, 38.5, 5.4),
  "snowy-rainy": () => UP + drops([16.5, 32.5]) + flake(31, 38.4, 5),
  hail: () => UP + ball(18, 37.5) + ball(30, 37.5),
  windy: () => line("M6 20h23a6 6 0 1 0-5.4-8.6", "url(#w)") + line("M6 30h30a6 6 0 1 1-5.4 8.6", "url(#w)"),
  "windy-variant": () => UP + line("M8 36h24a3.8 3.8 0 1 1-3.4 5.5", "url(#w)"),
};
const grad = (id, y1, y2, a, b) => `<linearGradient id="${id}" x1="0" y1="${y1}" x2="0" y2="${y2}" gradientUnits="userSpaceOnUse"><stop stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient>`;
const box = (id, a, b) => `<linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"><stop stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient>`;
// cloud, sun and bolt, moon, wind
const DEFS = { c: grad("c", 12, 36, "#f4f7fc", "#cfd9ec"), s: box("s", "#ffd957", "#ffb02e"), m: box("m", "#ffefb5", "#f7cd68"), w: grad("w", 8, 44, "#a9c3ec", "#7f9fd6") };
const URL_ = new Map();
/** the icon for a condition (as nightCond gives it) as an image address */
export function heroIcon(c) {
  const k = ART[c] ? c : "cloudy";
  if (!URL_.has(k)) { const body = ART[k](); URL_.set(k, "data:image/svg+xml," + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="48" height="48" fill="none" viewBox="1.5 2 45 45"><defs>${Object.keys(DEFS).filter(id => body.includes(`url(#${id})`)).map(id => DEFS[id]).join("")}</defs>${body}</svg>`)); }
  return URL_.get(k);
}
