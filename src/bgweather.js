// Live weather over the background photo of the home page: one photo, and HaCasa itself shows the sky outside. A soft
// tint follows the sun (rosy at dawn, blue-orange at dusk, deep blue at night; weaker while lights burn, so a lit photo
// stays warm) and over it the weather animation of the GlassHome "Weather Landscape" widget (<weather-bg> in overlay
// mode, ./weather-bg.ts): drifting clouds in two depth layers, rain in three, snow, hail, wind-blown leaves, lightning,
// stars at night, and on sunny days a sun glow, light rays and pollen; plus a far-off hot-air balloon in fair weather,
// and HaCasa's own drifting fog (the overlay mode draws none). Works with any photo, the lit one and the living-photo
// effects included. The layer sits next to .bg (not inside it), so rain does not swell with the Ken Burns zoom. Without
// motion (Animations off) the weather stands still; performance mode keeps only the tint.
import { html, svg, nothing } from "lit";
import "./weather-bg.ts";
import { sceneName, sceneStyles, sceneWeather } from "./bgscene.js";

/** dawn / day / dusk / night from sun.sun */
export function sunPhase(hass) {
  const sun = hass.states["sun.sun"]; if (!sun) return "day";
  const el = Number(sun.attributes.elevation);
  if (!Number.isFinite(el)) return sun.state === "below_horizon" ? "night" : "day";
  return el < -6 ? "night" : el < 8 ? (sun.attributes.rising ? "dawn" : "dusk") : "day";
}

/** the chosen weather over the photo; the preview shows what is picked in the settings, also before it is saved */
const modeOf = p => p.moodPreview && "mode" in p.moodPreview ? p.moodPreview.mode : p.config.bgWeather;
/** the name of the series photo the weather is drawn into (bgscene.js), or "": another photo, performance mode, or not chosen */
export function sceneOn(p, room) {
  if (room || modeOf(p) !== "scene" || p.config.perfMode) return "";
  const url = p.bgUrl(null); return p.moodImages().some(u => url.startsWith(u.replace(/\.jpg$/, "."))) ? sceneName(url) : "";
}
/** the layer over the background; room: the room whose page is shown (null = home); home page only */
export function weatherLayer(p, room, look = "") {
  const mode = modeOf(p);
  if (!mode || room) return nothing;   // the old "all" (every room too) now means the same as "home"
  // the preview from the settings picks a time of day and a weather by hand
  const pv = p.moodPreview, phase = pv ? pv.ph : sunPhase(p.hass), night = phase === "night";
  const raw = pv ? pv.cond : (p.home.weather && p.home.weather.state) || "sunny", cond = pv && night && raw === "sunny" ? "clear-night" : raw;
  const still = !!p.config.noMotion || matchMedia("(prefers-reduced-motion: reduce)").matches;
  const name = sceneOn(p, room);
  if (name) return html`<hcn-bg-scene class="bgscene" aria-hidden="true" style=${look.replace(/^;/, "")} .scene=${{ url: p.bgUrl(null), name, wx: sceneWeather(cond, name.split("-")[0], pv ? null : p.home.weather?.attributes), still, paused: !!p.idle, pos: look.match(/--bgpos:center (\w+)/)?.[1] || "" }}></hcn-bg-scene>`;
  const lit = p.home.lightsOn.length > 0;
  const balloon = !night && (cond === "sunny" || cond === "partlycloudy");   // not in wind: balloons stay on the ground then
  // the time-of-day tint: off by setting, and left out when the photo on screen is already the dawn, dusk or night photo of
  // the home photo series (it shows that light itself; a tint on top made an evening photo twice as dark and blue)
  const shown = (p.bgUrl(null) || "").replace(/\?.*$/, "").split("/").pop() || "";
  const tint = p.config.bgTint !== false && !(phase !== "day" && shown.startsWith(phase));
  return html`<div class="bgwx ${phase} ${lit ? "lit" : ""}" aria-hidden="true">
    ${!night && phase === "day" && (cond === "sunny" || cond === "partlycloudy") ? html`<div class="sky"></div>` : nothing}
    ${p.config.perfMode ? nothing : html`
      <hcn-weather-bg overlay="true" condition=${cond} is-night=${String(night)} low-sun=${String(phase === "dawn" || phase === "dusk")} paused=${String(still)}>
        ${balloon ? [0, 1].map(layer => html`<svg slot="mid" class=${layer ? "wxb soft" : "wxb"} viewBox="0 0 1000 60" preserveAspectRatio="xMinYMin meet">
          ${balloonSvg(still)}</svg>`) : nothing}
      </hcn-weather-bg>
      ${cond === "fog" ? html`<div class="fog"><i></i><i></i></div>` : nothing}`}
    ${tint ? html`<div class="tint"></div>` : nothing}
  </div>`;
}

/* the hot-air balloon of the GlassHome scene widget (src/scene/scene-art.tsx), drawn twice in sync by the caller: a sharp
   copy and a blurred one over it. HaCasa: far away in the sky above the roofs (its own strip at the top of the screen, sized
   by the screen width), in muted, hazy colours instead of the widget's bright coral, and softer, as something seen through
   the air a long way off; it takes on the time-of-day tint like the clouds */
const STRIPES = [[0, "l"], [16, "l"], [17.4, "d"], [32.6, "d"], [34, "l"], [49.3, "l"], [50.7, "d"], [66, "d"], [67.4, "l"], [82.6, "l"], [84, "d"], [100, "d"]];
function balloonSvg(still) {
  const light = "#e8d8cc", dark = "#b98a7c", w = 19, hw = w / 2, He = w * 1.05, bw = w * 0.24, strY = He + w * 0.015, basY = He + w * 0.09;
  const tear = `M ${-hw} ${hw} A ${hw} ${hw} 0 0 1 ${hw} ${hw} C ${hw} ${He * 0.62}, ${hw * 0.34} ${He * 0.93}, 0 ${He} C ${-hw * 0.34} ${He * 0.93}, ${-hw} ${He * 0.62}, ${-hw} ${hw} Z`;
  return svg`<defs>
      <linearGradient id="wxb-stripes" x1="0" y1="0" x2="0" y2="1">${STRIPES.map(([o, c]) => svg`<stop offset="${o}%" stop-color=${c === "l" ? light : dark}></stop>`)}</linearGradient>
      <linearGradient id="wxb-shade" x1="0" y1="0" x2="1" y2="0"><stop offset="0%" stop-color="rgba(60,50,45,0.28)"></stop><stop offset="26%" stop-color="rgba(60,50,45,0)"></stop>
        <stop offset="74%" stop-color="rgba(60,50,45,0)"></stop><stop offset="100%" stop-color="rgba(60,50,45,0.28)"></stop></linearGradient></defs>
    <g transform="translate(0 6)"><g class=${still ? "wxbd still" : "wxbd"}>
      <path d="M ${-bw * 0.5} ${He - w * 0.16} L ${bw * 0.5} ${He - w * 0.16} L ${bw * 0.32} ${strY} L ${-bw * 0.32} ${strY} Z" fill="#6e5a48"></path>
      <path d=${tear} fill="url(#wxb-stripes)"></path><path d=${tear} fill="url(#wxb-shade)"></path>
      <ellipse cx=${-hw * 0.34} cy=${hw * 0.7} rx=${hw * 0.18} ry=${He * 0.26} fill="rgba(255,255,255,0.12)"></ellipse>
      <line x1=${-bw * 0.3} y1=${strY} x2=${-bw * 0.24} y2=${basY} stroke="#7a6654" stroke-width=${w * 0.02}></line>
      <line x1=${bw * 0.3} y1=${strY} x2=${bw * 0.24} y2=${basY} stroke="#7a6654" stroke-width=${w * 0.02}></line>
      <path d="M ${-bw * 0.3} ${basY} L ${bw * 0.3} ${basY} L ${bw * 0.22} ${basY + w * 0.1} Q 0 ${basY + w * 0.14} ${-bw * 0.22} ${basY + w * 0.1} Z" fill="#8a7058"></path>
    </g></g>`;
}

export const weatherStyles = sceneStyles + `
  .bgwx{position:absolute;inset:0;pointer-events:none;overflow:hidden}   /* no z-index: a stacking context would cut the tint off from the photo it blends with */
  .bgwx>div,.bgwx>hcn-weather-bg{position:absolute;inset:0}
  /* time of day: a tint in soft light over the photo and its wash */
  .bgwx .tint{transition:opacity 4s ease,background 4s ease;opacity:0}
  .bgwx.dawn .tint{opacity:1;background:linear-gradient(to bottom,rgba(255,140,175,.42),rgba(255,180,130,.30) 60%,rgba(255,205,160,.18));mix-blend-mode:soft-light}
  .bgwx.dusk .tint{opacity:1;background:linear-gradient(to bottom,rgba(30,55,150,.55),rgba(110,80,150,.30) 55%,rgba(255,130,50,.32));mix-blend-mode:soft-light}
  .bgwx.night .tint{opacity:1;background:linear-gradient(to bottom,rgb(40,62,140),rgb(70,90,160) 70%,rgb(90,105,170));mix-blend-mode:multiply}
  .bgwx.night.lit .tint{opacity:.7}
  .bgwx.dusk.lit .tint,.bgwx.dawn.lit .tint{opacity:.75}
  /* sunny and partly cloudy by day: a blue sky in the upper band, the photo's own pale sky goes grey under the panel's wash */
  .bgwx .sky{background:linear-gradient(to bottom,rgba(60,140,225,.55) 0,rgba(70,148,225,.38) 7%,rgba(80,155,225,.16) 14%,rgba(80,155,225,.05) 19%,rgba(80,155,225,0) 24%);mix-blend-mode:color}
  /* the tint lies over the weather too (it comes last), so clouds, rain and snow take on the light of the hour; at dawn and
     dusk they are also dimmed, a daylight-grey cloud on a dark evening photo looks pasted on */
  .bgwx>hcn-weather-bg{transition:filter 4s ease}
  .bgwx.dawn>hcn-weather-bg{filter:brightness(.9)}
  .bgwx.dusk>hcn-weather-bg{filter:brightness(.8) saturate(.85)}
  /* fog: two wide bands of mist drifting at different speeds */
  .bgwx .fog i{position:absolute;inset:-10% -50%;background:radial-gradient(50% 40% at 30% 60%,rgba(235,238,242,.38),transparent 70%),radial-gradient(45% 35% at 75% 40%,rgba(235,238,242,.30),transparent 70%);filter:blur(18px);animation:wxDrift 70s ease-in-out infinite alternate}
  .bgwx .fog i+i{inset:10% -50% -10%;opacity:.8;animation-duration:110s;animation-direction:alternate-reverse}
  @keyframes wxDrift{from{transform:translateX(-6%)}to{transform:translateX(6%)}}
  /* the balloon: in a strip from 9 % of the screen height (above the roofs of a house photo), hazy and soft as seen from far;
     the blur grows with the screen like the balloon itself, so it is as out of focus as the distant hills of the photo */
  .bgwx .wxb{position:absolute;left:0;top:9%;width:100%;height:auto;overflow:visible;opacity:.8;pointer-events:none;filter:blur(.11vw) saturate(.8) contrast(.88)}
  .bgwx .wxb.soft{opacity:.6;filter:blur(.3vw) saturate(.8)}
  .bgwx .wxbd{animation:wxBalloon 300s linear -90s infinite}
  .bgwx .wxbd.still{animation-play-state:paused}
  @keyframes wxBalloon{0%{transform:translate(-40px,0) rotate(0deg)}25%{transform:translate(260px,-3px) rotate(1.5deg)}50%{transform:translate(540px,2px) rotate(-1.5deg)}75%{transform:translate(800px,-2px) rotate(1.5deg)}100%{transform:translate(1060px,0) rotate(0deg)}}
  /* Animations off: weather stands still (<hcn-weather-bg> holds its own particles through paused="true") */
  :host(.still) .bgwx .fog i{animation:none!important}
`;
