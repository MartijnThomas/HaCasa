// fork: "Outside", the weather card for when the background photo already shows the weather and the block next to the
// greeting says how it feels (config.wxAnim = "outside"). It holds what is worth knowing and shown nowhere else, the most
// pressing first: an official warning, pollen while they fly, UV from 3, the air when it is poor; then today's high / low,
// the wind and sunrise / sunset. The sources and the warning / pollen / UV / air parts are the original's (weather-info.js).
import { html, nothing } from "lit";
import { live } from "lit/directives/live.js";
import { t, locale, timeOpts } from "./i18n.js";
import { num, unavailable } from "./util.js";
import { pressDir, wxDays, condText, wxExpect, PRECIP as WET } from "./cards.js";
import { wxIcon, nightAt, nightCond, feelsLike, precipUnit, precipText } from "./sky.js";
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

/** where the wind comes from, in sixteen points: "WSW" (built from the translated N, E, S and W) */
const compass = b => [...["N", "NNO", "NO", "ONO", "O", "OZO", "ZO", "ZZO", "Z", "ZZW", "ZW", "WZW", "W", "WNW", "NW", "NNW"][Math.round(((b % 360) + 360) % 360 / 22.5) % 16]].map(x => t(x)).join("");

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
  // today like a day of the weather popup's week: the low and high at the ends, a dot for right now
  const { today } = wxDays(p), hi = num(today?.temperature), lo = num(today?.templow), now = num(a.temperature), deg = v => `${Math.round(v)}°`;
  if (hi != null) out.push({ k: "today", label: now != null && lo != null ? html`${t("Vandaag")}<span class="onow"> · ${t("nu {v}", { v: deg(now) })}</span>` : t("Vandaag"),
    value: lo == null ? deg(hi) : html`<span class="tr">${deg(lo)}${bar(0, 1, "linear-gradient(90deg,var(--hc-open),var(--hc-warn))", now != null ? (now - lo) / Math.max(.5, hi - lo) : null, "temp")}${deg(hi)}</span>` });
  const ws = num(a.wind_speed), wg = num(a.wind_gust_speed), wu = a.wind_speed_unit || t("km/u"), from = num(a.wind_bearing), gust = wg != null && wg > ws + 4;
  if (ws != null) out.push({ k: "wind", label: from != null ? t("Wind uit {d}", { d: compass(from) }) : t("Wind"), value: `${Math.round(ws)} ${wu}`, dir: from != null ? from + 180 : null, note: gust ? t("vlagen {n}", { n: Math.round(wg) }) : "", gauge: gust ? null : bar(0, ws / (wu === "m/s" ? 21 : wu === "mph" ? 47 : wu === "kn" ? 41 : 75), "var(--hc-open)") });
  // how long until sunset, at night until sunrise; the bar runs like a song in the player, with the start and the end under it
  const sun = hass.states["sun.sun"], rise = sun && new Date(sun.attributes.next_rising), set = sun && new Date(sun.attributes.next_setting), DAY = 864e5;
  if (sun && !isNaN(rise) && !isNaN(set)) {
    const day = set < rise, end = day ? set : rise, start = (day ? rise : set) - DAY, f = (Date.now() - start) / (end - start);
    out.push({ k: "sun", label: day ? t("Zonsondergang") : t("Zonsopkomst"), value: t("over {t}", { t: span(end - Date.now()) }), gauge: bar(0, f, day ? WARN : "var(--hc-open)", f), ends: [hm(new Date(start)), hm(end)] });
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

/** the corner next to the condition, taking turns on the beat of the title ticker (panel.js nextTickerLine): the temperature and how it
    feels, then, when it rains or is going to, today's amount and the next eight hours as bars */
const HOURS = 8;
function corner(p, w) {
  const a = w?.attributes || {}, now = num(a.temperature), feels = feelsLike(a), unit = precipUnit(a), inch = unit === "in", rows = [];
  if (now != null) rows.push(html`<b>${Math.round(now)}°</b>${feels != null ? html`<small>${t("voelt als {v}", { v: `${Math.round(feels)}°` })}</small>` : nothing}`);
  const { today } = wxDays(p), sum = num(today?.precipitation);
  if (sum != null && sum >= (inch ? .005 : .05)) rows.push(html`<b>${precipText(sum, unit)}</b><small>${/^snowy/.test(today.condition) ? t("Sneeuw vandaag") : t("Regen vandaag")}</small>`);
  const next = (p.wx?.hourly || []).filter(f => new Date(f.datetime) > Date.now() - 36e5).slice(0, HOURS), mm = next.map(f => num(f.precipitation) || 0), full = Math.max(inch ? .04 : 1, ...mm);
  // the root makes drizzle visible next to a shower
  if (next.length === HOURS && mm.some(v => v >= (inch ? .004 : .1))) rows.push(html`<span class="obars" aria-hidden="true">${mm.map(v => html`<i class=${v ? "" : "dry"} style=${`height:${v ? Math.max(18, Math.sqrt(v / full) * 100).toFixed(0) : 8}%`}></i>`)}</span><span class="ends"><i>${t("nu")}</i><i>${hm(new Date(+new Date(next[HOURS - 1].datetime) + 36e5))}</i></span>`);
  const at = rows.length ? (p.tick >> 1) % rows.length : 0;
  return html`<div class="c oturn">${rows.map((r, i) => html`<div class=${live(i === at ? "show" : "")}>${r}</div>`)}</div>`;
}

/** where in the weather popup each fact of the card is shown in full */
const FOCUS = { pollen: "pollen", uv: "kpi-uv", aqi: "kpi-aqi", today: "week", wind: "kpi-wind", sun: "kpi-rise" };

/** the active warnings as a line under the greeting: names and until when; a tap opens them in the weather popup */
export function outsideCard(p, w) {
  const src = outsideSources(p), warn = warnings(st(p, src.warn)), list = facts(p, w, src).slice(0, 4);
  const top = warn[0], until = warn.map(x => x.end).filter(Boolean).sort((x, y) => y - x)[0];
  return html`<div class="card wxout" ${pressDir(p, { tap: () => p.openPopup({ type: "weather" }), hold: src.warn && warn.length ? () => p.moreInfo(src.warn) : null })}>
    <div class="i">${wxIcon(nightCond(w?.state || "", nightAt(p.hass)), 38)}<div class="ohead"><b>${w ? condText(w.state) : ""}</b><small>${outlook(p, w)}</small></div></div>
    ${corner(p, w)}
    ${top ? html`<button class="owarn" style=${`--wc:${top.color}`} @click=${() => p.openPopup({ type: "weather", focus: "warn" })}><ha-icon icon="mdi:alert-outline"></ha-icon><span>${warn.map(x => x.name).join(` ${t("en")} `)}${until ? html`<em> · ${t("tot {t}", { t: untilText(until) })}</em>` : nothing}</span></button>` : nothing}
    <div class="ofacts">${list.map(f => html`<button class=${`f-${f.k}${f.hot ? " hot" : ""}`} @click=${() => p.openPopup({ type: "weather", focus: FOCUS[f.k] })}><small>${f.label}</small>${f.dir != null ? html`<span class="wi"><svg class="cmp" viewBox="0 0 36 36" aria-hidden="true"><circle cx="18" cy="18" r="16.5"/><text x="18" y="9.5">${t("N")}</text><path d="M18 30v3M3 18h3M30 18h3"/><g style=${`transform:rotate(${f.dir}deg)`}><path class="a" d="M18 10.5l4.4 7.5h-3V27h-2.8v-9h-3z"/></g></svg><span><b>${f.value}</b>${f.note ? html`<em>${f.note}</em>` : nothing}</span></span>` : html`<b>${f.value}</b>${f.note ? html`<em>${f.note}</em>` : f.gauge || nothing}${f.ends ? html`<span class="ends"><i>${f.ends[0]}</i><i>${f.ends[1]}</i></span>` : nothing}`}</button>`)}</div>
  </div>`;
}

/** the warnings at the top of the weather popup: one strip each, with its time and the DWD text; a tap opens the sensor */
export const outsideStyles = `
  .card.wxout{grid-template-columns:minmax(0,1fr) max-content;column-gap:10px;grid-template-rows:max-content 1fr max-content max-content;grid-template-areas:"i c" ". ." "w w" "f f"}
  .card.wxout .i{display:flex;align-items:center;justify-content:flex-start;gap:10px;width:100%;min-width:0}   /* the same drawn weather icons as next to the greeting */
  .card.wxout .ohead{min-width:0}
  .card.wxout .ohead b{display:block;font-size:15px;font-weight:600;color:var(--fg);line-height:1.25;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
  .card.wxout .ohead small{display:block;font-size:12px;font-weight:500;color:var(--fg-2);line-height:1.3;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
  .card.wxout .oturn{display:grid;align-self:center;text-align:right;text-transform:none;letter-spacing:0}
  .card.wxout .oturn>div{grid-area:1/1;align-self:center;min-width:76px;opacity:0;transition:opacity .5s ease}
  .card.wxout .oturn>.show{opacity:1}
  .card.wxout .oturn b{display:block;font-size:15px;font-weight:600;color:var(--fg);line-height:1.25;white-space:nowrap}
  .card.wxout .oturn small{display:block;font-size:12px;font-weight:500;color:var(--fg-2);line-height:1.3;white-space:nowrap}
  .card.wxout .obars{display:flex;align-items:flex-end;gap:3px;height:21px}
  .card.wxout .obars i{flex:1;border-radius:2px;background:var(--hc-open)}
  .card.wxout .obars .dry{opacity:.4}
  .card.wxout .oturn .ends{margin-top:4px}
  .card.wxout .ofacts .onow{display:none}   /* the corner has it */
  .card.wxout:has(.owarn){grid-template-rows:max-content 0 max-content max-content}
  .card.wxout:has(.owarn) .owarn{margin:5px 0 6px;padding-block:6px}
  .card.wxout:has(.owarn) .ofacts{row-gap:2px}
  .card.wxout:has(.owarn) :is(.g:not(.temp),.cmp,.ofacts .ends,.ofacts em){display:none}   /* a warning takes the room of the gauges */
  .card.wxout .owarn{grid-area:w;display:flex;align-items:center;gap:8px;margin-bottom:10px;padding:7px 10px;border-radius:10px;font-size:13px;font-weight:600;
    color:color-mix(in srgb,var(--wc) 50%,var(--fg));background:color-mix(in srgb,var(--wc) 16%,transparent);border:1px solid color-mix(in srgb,var(--wc) 30%,transparent);min-width:0}
  .card.wxout .owarn ha-icon{--mdc-icon-size:18px;flex:none}
  .card.wxout .owarn span{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
  .card.wxout .owarn em{font-style:normal;font-weight:500;opacity:.85}
  .card.wxout .ofacts{grid-area:f;display:grid;grid-template-columns:1fr 1fr;gap:10px 16px;min-width:0}
  .card.wxout .ofacts>button{display:block;align-self:start;min-width:0;text-align:left;font:inherit;color:inherit;background:none;border:0;padding:0;margin:0;cursor:pointer;border-radius:6px}
  .card.wxout .ofacts>button:active{background:var(--hc-fill-2)}
  .card.wxout button.owarn{font:inherit;font-size:13px;font-weight:600;cursor:pointer;width:100%;text-align:left}
  .popup [data-sec].secflash{animation:secFlash 1.6s ease}
  @keyframes secFlash{0%,100%{box-shadow:none}20%,60%{box-shadow:0 0 0 2px rgba(255,210,122,.7)}}
  .card.wxout .ofacts small{display:block;font-size:11px;font-weight:600;letter-spacing:1.2px;text-transform:uppercase;color:var(--fg-3);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
  .card.wxout .ofacts b{display:block;font-size:14px;font-weight:600;color:var(--fg);margin-top:2px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
  .card.wxout .ofacts .hot b{color:color-mix(in srgb,var(--hc-warn) 60%,var(--fg))}
  .card.wxout .wi{display:flex;align-items:center;gap:8px;margin-top:2px}
  .card.wxout .wi>span{min-width:0}
  .card.wxout .wi b{margin:0;line-height:1.2}
  .card.wxout .tr{display:flex;align-items:center;gap:8px}
  .card.wxout .tr .g{flex:1;margin:0}
  .card.wxout:has(.f-sun):not(:has(.owarn)){padding-bottom:11px}   /* the times under the sun's bar need a line more */
  .card.wxout:has(.f-sun) .ofacts{row-gap:7px}
  .card.wxout .ends{display:flex;justify-content:space-between;margin-top:5px;font-size:10px;font-weight:500;line-height:1;color:var(--fg-3);font-variant-numeric:tabular-nums}
  .card.wxout .ends i{font-style:normal}
  .card.wxout .f-sun small{letter-spacing:.5px}
  .card.wxout .ofacts em{display:block;font-style:normal;font-size:11px;font-weight:500;line-height:1;margin-top:3px;color:var(--fg-2);white-space:nowrap}
  .card.wxout .g{display:block;position:relative;height:4px;margin:6px 0 1px;border-radius:99px;background:var(--hc-fill-5)}
  .card.wxout .g>i{position:absolute;top:0;bottom:0;border-radius:99px;min-width:4px}
  .card.wxout .g>u{position:absolute;top:50%;width:8px;height:8px;margin:-4px 0 0 -4px;border-radius:50%;background:var(--fg);box-shadow:0 0 0 2px var(--hc-ink-inverse)}
  .card.wxout .cmp{flex:none;width:32px;height:32px;fill:none;stroke:var(--fg-3);stroke-width:1.2;stroke-linecap:round}
  .card.wxout .cmp text{fill:var(--fg-2);stroke:none;font-size:7.5px;font-weight:700;text-anchor:middle}
  .card.wxout .cmp g{transform-origin:18px 18px;transition:transform .6s ease}
  .card.wxout .cmp .a{fill:var(--hc-open);stroke:none}
  @media (max-width:900px){   /* the small phone card: one column, fewer facts */
    .card.wxout{grid-template-columns:minmax(0,1fr);grid-template-areas:"i" "." "w" "f"}
    .card.wxout :is(.c,.cmp,.ofacts em){display:none}
    .card.wxout .ofacts .onow{display:inline}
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
