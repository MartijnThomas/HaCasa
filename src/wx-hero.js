// fork: weather icons drawn for this fork (config.wxSet "glasshome", "Alternative" in the settings), for every place that shows
// a condition (wxIcon in sky.js). Built from a few shapes on a 48 px grid. As images: every file brings gradients with the same ids.
const CLOUD = "M15 35a8 8 0 0 1-1.2-15.9A11.5 11.5 0 0 1 35.6 18.2 8.5 8.5 0 0 1 34.5 35z";
const at = (x, y, s, body) => `<g transform="translate(${x} ${y}) scale(${s})">${body}</g>`;
const cloud = (x, y, s, fill = "c") => at(x, y, s, `<path fill="url(#${fill})" d="${CLOUD}"/><path d="M17.6 18.6a8 8 0 0 1 7.6-4.6" fill="none" stroke="#fff" stroke-width="2.2" stroke-linecap="round" opacity=".75"/>`);
const sun = (x, y, r) => `<g stroke="#ffb52e" stroke-width="${(r * .32).toFixed(1)}" stroke-linecap="round">${[0, 45, 90, 135, 180, 225, 270, 315].map(a => { const c = Math.cos(a * Math.PI / 180), s = Math.sin(a * Math.PI / 180), p = k => `${(x + c * r * k).toFixed(1)} ${(y + s * r * k).toFixed(1)}`; return `<path d="M${p(1.45)}L${p(1.82)}"/>`; }).join("")}</g><circle cx="${x}" cy="${y}" r="${r}" fill="url(#s)"/>`;
const moon = (x, y, s) => at(x, y, s, '<path fill="url(#m)" d="M27.5 7.5A17 17 0 1 0 41 29.2 14.2 14.2 0 0 1 27.5 7.5z"/>');
const dot = (x, y, r, c) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${c}"/>`;
const rain = (...l) => `<g stroke="#3b9df5" stroke-width="3.2" stroke-linecap="round">${l.map(([x, y, h]) => `<path d="M${x} ${y}l${(-h * .36).toFixed(1)} ${h}"/>`).join("")}</g>`;
const flake = (x, y, r) => `<path d="${[90, 30, 150].map(a => { const c = (Math.cos(a * Math.PI / 180) * r).toFixed(1), s = (Math.sin(a * Math.PI / 180) * r).toFixed(1); return `M${(x - c).toFixed(1)} ${(y - s).toFixed(1)}l${(2 * c).toFixed(1)} ${(2 * s).toFixed(1)}`; }).join("")}" stroke="#5aaef2" stroke-width="2.2" stroke-linecap="round"/>`;
const bolt = (x, y, s) => at(x, y, s, '<path d="M4 0h8L8.6 7H14L3 21l2.6-10H0z" fill="url(#b)" stroke="url(#b)" stroke-width="2" stroke-linejoin="round"/>');
const gust = (d, o = 1) => `<path d="${d}" fill="none" stroke="url(#w)" stroke-width="3.4" stroke-linecap="round" opacity="${o}"/>`;
const TOP = [0, -5, 1];   // a cloud with something falling out of it
const ART = {
  sunny: () => sun(24, 24, 10.5),
  "clear-night": () => moon(0, 0, 1) + dot(35, 11, 1.9, "#ffe9ad") + dot(41.5, 18.5, 1.3, "#ffe9ad"),
  partlycloudy: () => sun(30.6, 18.8, 8.2) + cloud(-3.5, 6.5, .95),
  "partlycloudy-night": () => moon(14.5, 0, .72) + cloud(-3.5, 6.5, .95),
  cloudy: () => cloud(16, -.5, .68, "d") + cloud(-3.5, 5.5, .98),
  fog: () => cloud(...TOP) + '<g stroke="#8fa4c6" stroke-width="3.2" stroke-linecap="round"><path d="M10 36h22M38 36h1M16 42.5h1M23 42.5h16"/></g>',
  rainy: () => cloud(...TOP, "d") + rain([17, 35, 6.5], [26, 35, 6.5], [35, 35, 6.5]),
  pouring: () => cloud(...TOP, "e") + rain([14.5, 34.5, 10], [22, 34.5, 10], [29.5, 34.5, 10], [37, 34.5, 10]),
  lightning: () => cloud(...TOP, "e") + bolt(17.5, 25, 1),
  "lightning-rainy": () => cloud(...TOP, "e") + rain([14, 35, 6.5], [38, 35, 6.5]) + bolt(18, 25, 1),
  snowy: () => cloud(...TOP) + flake(14.5, 38, 3.8) + flake(25, 41, 3.8) + flake(35.5, 38, 3.8),
  "snowy-rainy": () => cloud(...TOP, "d") + rain([16, 35, 6.5], [37, 35, 6.5]) + flake(25.5, 39.5, 4.2),
  hail: () => cloud(...TOP, "e") + dot(15, 37, 2.7, "#6ab5f4") + dot(24.5, 41.5, 2.7, "#6ab5f4") + dot(34, 37, 2.7, "#6ab5f4"),
  windy: () => gust("M6 18h22a5.2 5.2 0 1 0-4.6-7.6") + gust("M10 26h27a5 5 0 1 1-4.4 7.4") + gust("M6 34h15a4.4 4.4 0 1 1-3.9 6.4", .7),
  "windy-variant": () => cloud(2, -5.5, .92) + gust("M6 35.5h26a4 4 0 1 1-3.6 5.8") + gust("M10 42.5h11", .7),
  exceptional: () => cloud(0, 1, 1, "e") + '<path d="M24 19.5v7" stroke="#ffc02e" stroke-width="3.4" stroke-linecap="round"/>' + dot(24, 32, 1.9, "#ffc02e"),
};
const grad = (id, y1, y2, a, b) => `<linearGradient id="${id}" x1="0" y1="${y1}" x2="0" y2="${y2}" gradientUnits="userSpaceOnUse"><stop stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient>`;
const box = (id, a, b) => `<linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"><stop stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient>`;
// c, d, e: a white, a grey and a dark cloud; sun, moon, bolt, wind
const DEFS = { c: grad("c", 11, 35, "#ffffff", "#c9d5ea"), d: grad("d", 11, 35, "#e3eaf5", "#a3b4d0"), e: grad("e", 11, 35, "#c3cfe2", "#7f93b5"), s: box("s", "#ffdc5e", "#ff9d2a"), m: box("m", "#fff0bd", "#f4c45c"), b: grad("b", 0, 21, "#ffdf57", "#ffab1f"), w: grad("w", 6, 44, "#a9bfe3", "#7594c9") };
const URL_ = new Map();
/** the icon for a condition (as nightCond gives it) as an image address */
export function heroIcon(c) {
  const k = ART[c] ? c : "cloudy";
  if (!URL_.has(k)) { const body = ART[k](); URL_.set(k, "data:image/svg+xml," + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="48" height="48" fill="none" viewBox="1.5 2 45 45"><defs>${Object.keys(DEFS).filter(id => body.includes(`url(#${id})`)).map(id => DEFS[id]).join("")}</defs>${body}</svg>`)); }
  return URL_.get(k);
}
