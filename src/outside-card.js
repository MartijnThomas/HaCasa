// fork: "Outside", the weather card for when the background photo already shows the weather and the block next to the
// greeting says how it feels (config.wxAnim = "outside"). It holds what is worth knowing and shown nowhere else, the most
// pressing first: an official warning, pollen while they fly, UV from 3, the air when it is poor; then today's high / low,
// the wind and sunrise / sunset. The sources and the warning / pollen / UV / air parts are the original's (weather-info.js).
import { html, nothing } from "lit";
import { t, locale, timeOpts } from "./i18n.js";
import { num, unavailable } from "./util.js";
import { pressDir, wxDays, condText, wxExpect, PRECIP as WET } from "./cards.js";
import { wxIcon, nightAt, nightCond } from "./sky.js";
import { outsideSources, warnings, pollenToday, kleenexPollen, untilText, POLLEN_WORD, UV_WORD, AQI_WORD } from "./weather-info.js";

const hm = d => d.toLocaleTimeString(locale(), timeOpts());
const st = (p, id) => (id && p.hass.states[id]) || null;
const ok = s => s && !unavailable(s) && s.state !== "unknown";

/** a thin gauge: a fill from `from` to `to` (0-1) in colour `c`, with a dot at `dot` */
const clamp = v => Math.min(1, Math.max(0, v)), pc = v => `${(clamp(v) * 100).toFixed(1)}%`;
const bar = (from, to, c, dot = null, cls = "") => html`<i class=${"g " + cls} aria-hidden="true"><i style=${`left:${pc(from)};right:${pc(1 - to)};background:${c}`}></i>${dot != null ? html`<u style=${`left:${pc(dot)}`}></u>` : nothing}</i>`;
const OK = "var(--hc-ok)", WARN = "var(--hc-warn)", ALERT = "var(--hc-alert)", level = (v, a, b) => v >= b ? ALERT : v >= a ? WARN : OK;
/** hours and minutes until then: "40 min", "3 u 10 min" */
const span = ms => { const m = Math.max(1, Math.round(ms / 60000)), h = Math.floor(m / 60); return h ? m % 60 ? t("{h} u {m} min", { h, m: m % 60 }) : t("{h} uur", { h }) : t("{m} min", { m }); };

/** the facts, most pressing first: { k, label, value, gauge, hot }; wind has a compass (`dir`, where it blows to) and a `note` in place of the gauge */
function facts(p, w, src) {
  const out = [], hass = p.hass, a = w?.attributes || {};
  // pollen: the strongest kind flying today
  const pol = [...pollenToday(p, src), ...kleenexPollen(p, src).flatMap(card => [card, ...card.details])].filter(row => row.today != null).sort((left, right) => right.today - left.today)[0];
  if (pol && pol.today > 0) out.push({ k: "pollen", label: t("Pollen"), value: `${pol.name} · ${POLLEN_WORD(pol.today)}`, hot: pol.today >= 1.5, gauge: bar(0, pol.today / 3, level(pol.today, 1.5, 2.5)) });
  const uvs = st(p, src.uv), uv = ok(uvs) ? num(uvs.state) : num(a.uv_index);
  if (uv != null && uv >= 3) out.push({ k: "uv", label: "UV", value: `${Math.round(uv)} · ${UV_WORD(uv)}`, hot: uv >= 6, gauge: bar(0, uv / 11, level(uv, 3, 6)) });
  const aqs = st(p, src.aqi), aqi = ok(aqs) ? num(aqs.state) : null, air = aqi != null && { k: "aqi", label: t("Luchtkwaliteit"), value: `${AQI_WORD(aqi)} · ${Math.round(aqi)}`, hot: aqi > 100, gauge: bar(0, aqi / 150, level(aqi, 51, 101)) };
  if (air && aqi > 50) out.push(air);
  // today on the scale of the whole week, a dot for the temperature right now
  const { today } = wxDays(p), hi = num(today?.temperature), lo = num(today?.templow), days = p.wx?.daily || [], now = num(a.temperature);
  if (hi != null) {
    const all = [...days.flatMap(f => [num(f.temperature), num(f.templow)]), now].filter(v => v != null), min = Math.min(...all), r = Math.max(1, Math.max(...all) - min), at = v => (v - min) / r;
    out.push({ k: "today", label: t("Vandaag"), value: `${Math.round(hi)}°${lo != null ? ` / ${Math.round(lo)}°` : ""}`, gauge: lo != null && days.length > 1 ? bar(at(lo), at(hi), "linear-gradient(90deg,var(--hc-open),var(--hc-warn))", now != null ? at(now) : null, "temp") : nothing });
  }
  const ws = num(a.wind_speed), wg = num(a.wind_gust_speed), wu = a.wind_speed_unit || t("km/u"), from = num(a.wind_bearing), gust = wg != null && wg > ws + 4;
  if (ws != null) out.push({ k: "wind", label: t("Wind"), value: `${Math.round(ws)} ${wu}`, dir: from != null ? from + 180 : null, note: gust ? t("vlagen {n}", { n: Math.round(wg) }) : "", gauge: gust ? null : bar(0, ws / (wu === "m/s" ? 21 : wu === "mph" ? 47 : wu === "kn" ? 41 : 75), "var(--hc-open)") });
  // how long it stays light, at night when the sun comes up; the bar is how far the day or night has gone
  const sun = hass.states["sun.sun"], rise = sun && new Date(sun.attributes.next_rising), set = sun && new Date(sun.attributes.next_setting), DAY = 864e5;
  if (sun && !isNaN(rise) && !isNaN(set)) {
    const day = set < rise, end = day ? set : rise, start = (day ? rise : set) - DAY, f = (Date.now() - start) / (end - start);
    out.push({ k: "sun", label: day ? t("Zon ↓ {t}", { t: hm(end) }) : t("Zon ↑ {t}", { t: hm(end) }), value: day ? t("nog {t}", { t: span(end - Date.now()) }) : t("over {t}", { t: span(end - Date.now()) }), gauge: bar(0, f, day ? WARN : "var(--hc-open)", f) });
  }
  if (air && aqi <= 50) out.push(air);
  return out;
}

/** the line under the condition: how long the rain (snow, fog …) lasts, else what is coming */
function outlook(p, w) {
  if (!WET[w?.state]) return wxExpect(p, true);
  const next = (p.wx?.hourly || []).filter(f => new Date(f.datetime) > new Date()), dry = next.find(f => !WET[f.condition]);
  return !next.length ? "" : dry && new Date(dry.datetime) - Date.now() < 12 * 3600000 ? t("tot ongeveer {t}", { t: hm(new Date(dry.datetime)) }) : t("houdt nog aan");
}

/** where in the weather popup each fact of the card is shown in full */
const FOCUS = { pollen: "pollen", uv: "kpi-uv", aqi: "kpi-aqi", today: "week", wind: "kpi-wind", sun: "kpi-rise" };

/** the active warnings as a line under the greeting: names and until when; a tap opens them in the weather popup */
export function outsideCard(p, w) {
  const src = outsideSources(p), warn = warnings(st(p, src.warn)), list = facts(p, w, src).slice(0, 4);
  const top = warn[0], until = warn.map(x => x.end).filter(Boolean).sort((x, y) => y - x)[0];
  return html`<div class="card wxout" ${pressDir(p, { tap: () => p.openPopup({ type: "weather" }), hold: src.warn && warn.length ? () => p.moreInfo(src.warn) : null })}>
    <div class="i">${wxIcon(nightCond(w?.state || "", nightAt(p.hass)), 38)}<div class="ohead"><b>${w ? condText(w.state) : ""}</b><small>${outlook(p, w)}</small></div></div>
    <div class="c">${t("Weerinfo")}</div>
    ${top ? html`<button class="owarn" style=${`--wc:${top.color}`} @click=${() => p.openPopup({ type: "weather", focus: "warn" })}><ha-icon icon="mdi:alert-outline"></ha-icon><span>${warn.map(x => x.name).join(` ${t("en")} `)}${until ? html`<em> · ${t("tot {t}", { t: untilText(until) })}</em>` : nothing}</span></button>` : nothing}
    <div class="ofacts">${list.map(f => html`<button class=${`f-${f.k}${f.hot ? " hot" : ""}`} @click=${() => p.openPopup({ type: "weather", focus: FOCUS[f.k] })}>${f.dir != null ? html`<svg class="cmp" viewBox="0 0 36 36" aria-hidden="true"><circle cx="18" cy="18" r="16.5"/><path d="M18 4.5v3M18 28.5v3M4.5 18h3M28.5 18h3"/><g style=${`transform:rotate(${f.dir}deg)`}><path class="a" d="M18 8l5 8.5h-3.4V28h-3.2V16.5H13z"/></g></svg>` : nothing}<span><small>${f.label}</small><b>${f.value}</b>${f.note ? html`<em>${f.note}</em>` : f.gauge || nothing}</span></button>`)}</div>
  </div>`;
}

/** the warnings at the top of the weather popup: one strip each, with its time and the DWD text; a tap opens the sensor */
export const outsideStyles = `
  .card.wxout{grid-template-columns:minmax(0,1fr) max-content;column-gap:10px;grid-template-rows:max-content 1fr max-content max-content;grid-template-areas:"i c" ". ." "w w" "f f"}
  .card.wxout .i{display:flex;align-items:center;justify-content:flex-start;gap:10px;width:100%;min-width:0}   /* the same drawn weather icons as next to the greeting */
  .card.wxout .ohead{min-width:0}
  .card.wxout .ohead b{display:block;font-size:15px;font-weight:600;color:var(--fg);line-height:1.25;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
  .card.wxout .ohead small{display:block;font-size:12px;font-weight:500;color:var(--fg-2);line-height:1.3;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
  .card.wxout:has(.owarn){grid-template-rows:max-content 0 max-content max-content}
  .card.wxout:has(.owarn) .owarn{margin:5px 0 6px;padding-block:6px}
  .card.wxout:has(.owarn) .ofacts{row-gap:2px}
  .card.wxout:has(.owarn) :is(.g,.cmp,.ofacts em){display:none}   /* a warning takes the room of the gauges */
  .card.wxout .owarn{grid-area:w;display:flex;align-items:center;gap:8px;margin-bottom:10px;padding:7px 10px;border-radius:10px;font-size:13px;font-weight:600;
    color:color-mix(in srgb,var(--wc) 50%,var(--fg));background:color-mix(in srgb,var(--wc) 16%,transparent);border:1px solid color-mix(in srgb,var(--wc) 30%,transparent);min-width:0}
  .card.wxout .owarn ha-icon{--mdc-icon-size:18px;flex:none}
  .card.wxout .owarn span{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
  .card.wxout .owarn em{font-style:normal;font-weight:500;opacity:.85}
  .card.wxout .ofacts{grid-area:f;display:grid;grid-template-columns:1fr 1fr;gap:10px 16px;min-width:0}
  .card.wxout .ofacts>button{display:flex;align-items:center;gap:9px;min-width:0;text-align:left;font:inherit;color:inherit;background:none;border:0;padding:0;margin:0;cursor:pointer;border-radius:6px}
  .card.wxout .ofacts>button:active{background:var(--hc-fill-2)}
  .card.wxout button.owarn{font:inherit;font-size:13px;font-weight:600;cursor:pointer;width:100%;text-align:left}
  .popup [data-sec].secflash{animation:secFlash 1.6s ease}
  @keyframes secFlash{0%,100%{box-shadow:none}20%,60%{box-shadow:0 0 0 2px rgba(255,210,122,.7)}}
  .card.wxout .ofacts small{display:block;font-size:11px;font-weight:600;letter-spacing:1.2px;text-transform:uppercase;color:var(--fg-3);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
  .card.wxout .ofacts b{display:block;font-size:14px;font-weight:600;color:var(--fg);margin-top:2px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
  .card.wxout .ofacts .hot b{color:color-mix(in srgb,var(--hc-warn) 60%,var(--fg))}
  .card.wxout .ofacts span{flex:1;min-width:0}
  .card.wxout .ofacts em{display:block;font-style:normal;font-size:11px;font-weight:500;line-height:1;margin-top:3px;color:var(--fg-2);white-space:nowrap}
  .card.wxout .g{display:block;position:relative;height:4px;margin:6px 0 1px;border-radius:99px;background:var(--hc-fill-5)}
  .card.wxout .g.temp::before{content:'';position:absolute;inset:0;border-radius:99px;background:linear-gradient(90deg,var(--hc-open),var(--hc-warn));opacity:.35}
  .card.wxout .g>i{position:absolute;top:0;bottom:0;border-radius:99px;min-width:4px}
  .card.wxout .g>u{position:absolute;top:50%;width:8px;height:8px;margin:-4px 0 0 -4px;border-radius:50%;background:var(--fg);box-shadow:0 0 0 2px var(--hc-ink-inverse)}
  .card.wxout .cmp{flex:none;width:36px;height:36px;fill:none;stroke:var(--fg-3);stroke-width:1.2;stroke-linecap:round}
  .card.wxout .cmp g{transform-origin:18px 18px;transition:transform .6s ease}
  .card.wxout .cmp .a{fill:var(--hc-open);stroke:none}
  @media (max-width:900px){   /* the small phone card: one column, fewer facts */
    .card.wxout{grid-template-columns:minmax(0,1fr);grid-template-areas:"i" "." "w" "f"}
    .card.wxout :is(.c,.cmp,.ofacts em){display:none}
    .card.wxout .i{gap:8px}
    .card.wxout .i .wxi{--s:28px!important}
    .card.wxout .ohead b{font-size:13px}
    .card.wxout .ohead small{font-size:11px}
    .card.wxout .g{margin:4px 0 2px}
    .card.wxout .owarn{font-size:12px;padding:5px 8px;gap:6px;margin-bottom:6px}
    .card.wxout .owarn em{display:none}
    .card.wxout .ofacts{grid-template-columns:1fr;gap:4px}
    .card.wxout .ofacts>*:nth-child(n+3),.card.wxout .owarn~.ofacts>*:nth-child(n+2){display:none}
    .card.wxout .ofacts small{font-size:9px;letter-spacing:1px}
    .card.wxout .ofacts b{font-size:12px}
  }
`;
