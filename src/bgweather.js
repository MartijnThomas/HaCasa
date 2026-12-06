// Live weather over the background photo of the home page: one photo, and HaCasa itself shows the sky outside. A soft
// tint follows the sun (rosy at dawn, blue-orange at dusk, deep blue at night; weaker while lights burn, so a lit photo
// stays warm) and over it the weather animation of the GlassHome "Weather Landscape" widget (<weather-bg> in overlay
// mode, ./weather-bg.ts): drifting clouds in two depth layers, rain in three, snow, hail, wind-blown leaves, lightning,
// stars at night, and on sunny days a sun glow, light rays and pollen; plus its hot-air balloon in fair weather by day
// and HaCasa's own drifting fog (the overlay mode draws none). Works with any photo, the lit one and the living-photo
// effects included. The layer sits next to .bg (not inside it), so rain does not swell with the Ken Burns zoom. Without
// motion (Animations off) the weather stands still; performance mode keeps only the tint.
import { html, svg, nothing } from "lit";
import "./weather-bg.ts";

/** dawn / day / dusk / night from sun.sun */
export function sunPhase(hass) {
  const sun = hass.states["sun.sun"]; if (!sun) return "day";
  const el = Number(sun.attributes.elevation);
  if (!Number.isFinite(el)) return sun.state === "below_horizon" ? "night" : "day";
  return el < -6 ? "night" : el < 8 ? (sun.attributes.rising ? "dawn" : "dusk") : "day";
}

/** the layer over the background; room: the room whose page is shown (null = home); home page only */
export function weatherLayer(p, room) {
  const mode = p.config.bgWeather;
  if (!mode || room) return nothing;   // the old "all" (every room too) now means the same as "home"
  const phase = sunPhase(p.hass), w = p.home.weather, cond = (w && w.state) || "sunny", night = phase === "night";
  const lit = p.home.lightsOn.length > 0;
  const still = !!p.config.noMotion || matchMedia("(prefers-reduced-motion: reduce)").matches;
  const balloon = !night && ["sunny", "partlycloudy", "windy"].includes(cond);
  return html`<div class="bgwx ${phase} ${lit ? "lit" : ""}" aria-hidden="true">
    <div class="tint"></div>
    ${p.config.perfMode ? nothing : html`
      <weather-bg overlay="true" condition=${cond} is-night=${String(night)} paused=${String(still)}>
        ${balloon ? [0, 1].map(layer => html`<svg slot="mid" class=${layer ? "wxb soft" : "wxb"} viewBox="0 0 1000 464" preserveAspectRatio="xMidYMin meet">
          ${balloonSvg(still)}</svg>`) : nothing}
      </weather-bg>
      ${cond === "fog" ? html`<div class="fog"><i></i><i></i></div>` : nothing}`}
  </div>`;
}

/* the hot-air balloon of the GlassHome scene widget (src/scene/scene-art.tsx), coral, drawn twice in sync by the caller: a
   sharp copy and a copy blurred by 0.55 px over it, which gives a soft edge without dissolving it */
const STRIPES = [[0, "l"], [16, "l"], [17.4, "d"], [32.6, "d"], [34, "l"], [49.3, "l"], [50.7, "d"], [66, "d"], [67.4, "l"], [82.6, "l"], [84, "d"], [100, "d"]];
function balloonSvg(still) {
  const light = "#ffcdb8", dark = "#df5f47", w = 26, hw = w / 2, He = w * 1.05, bw = w * 0.24, strY = He + w * 0.015, basY = He + w * 0.09;
  const tear = `M ${-hw} ${hw} A ${hw} ${hw} 0 0 1 ${hw} ${hw} C ${hw} ${He * 0.62}, ${hw * 0.34} ${He * 0.93}, 0 ${He} C ${-hw * 0.34} ${He * 0.93}, ${-hw} ${He * 0.62}, ${-hw} ${hw} Z`;
  return svg`<defs>
      <linearGradient id="wxb-stripes" x1="0" y1="0" x2="0" y2="1">${STRIPES.map(([o, c]) => svg`<stop offset="${o}%" stop-color=${c === "l" ? light : dark}></stop>`)}</linearGradient>
      <linearGradient id="wxb-shade" x1="0" y1="0" x2="1" y2="0"><stop offset="0%" stop-color="rgba(40,25,10,0.34)"></stop><stop offset="24%" stop-color="rgba(40,25,10,0)"></stop>
        <stop offset="76%" stop-color="rgba(40,25,10,0)"></stop><stop offset="100%" stop-color="rgba(40,25,10,0.34)"></stop></linearGradient></defs>
    <g transform="translate(0 125)"><g class=${still ? "wxbd still" : "wxbd"}>
      <path d="M ${-bw * 0.5} ${He - w * 0.16} L ${bw * 0.5} ${He - w * 0.16} L ${bw * 0.32} ${strY} L ${-bw * 0.32} ${strY} Z" fill="#5a3a1c"></path>
      <path d=${tear} fill="url(#wxb-stripes)"></path><path d=${tear} fill="url(#wxb-shade)"></path>
      <ellipse cx=${-hw * 0.34} cy=${hw * 0.7} rx=${hw * 0.18} ry=${He * 0.26} fill="rgba(255,255,255,0.18)"></ellipse>
      <line x1=${-bw * 0.3} y1=${strY} x2=${-bw * 0.24} y2=${basY} stroke="#6b4a2e" stroke-width=${w * 0.02}></line>
      <line x1=${bw * 0.3} y1=${strY} x2=${bw * 0.24} y2=${basY} stroke="#6b4a2e" stroke-width=${w * 0.02}></line>
      <path d="M ${-bw * 0.3} ${basY} L ${bw * 0.3} ${basY} L ${bw * 0.22} ${basY + w * 0.1} Q 0 ${basY + w * 0.14} ${-bw * 0.22} ${basY + w * 0.1} Z" fill="#8a5a2c"></path>
    </g></g>`;
}

export const weatherStyles = `
  .bgwx{position:absolute;inset:0;pointer-events:none;overflow:hidden}   /* no z-index: a stacking context would cut the tint off from the photo it blends with */
  .bgwx>div,.bgwx>weather-bg{position:absolute;inset:0}
  /* time of day: a tint in soft light over the photo and its wash */
  .bgwx .tint{transition:opacity 4s ease,background 4s ease;opacity:0}
  .bgwx.dawn .tint{opacity:1;background:linear-gradient(to bottom,rgba(255,140,175,.42),rgba(255,180,130,.30) 60%,rgba(255,205,160,.18));mix-blend-mode:soft-light}
  .bgwx.dusk .tint{opacity:1;background:linear-gradient(to bottom,rgba(30,55,150,.55),rgba(110,80,150,.30) 55%,rgba(255,130,50,.32));mix-blend-mode:soft-light}
  .bgwx.night .tint{opacity:1;background:linear-gradient(to bottom,rgb(40,62,140),rgb(70,90,160) 70%,rgb(90,105,170));mix-blend-mode:multiply}
  .bgwx.night.lit .tint{opacity:.7}
  .bgwx.dusk.lit .tint,.bgwx.dawn.lit .tint{opacity:.75}
  /* fog: two wide bands of mist drifting at different speeds */
  .bgwx .fog i{position:absolute;inset:-10% -50%;background:radial-gradient(50% 40% at 30% 60%,rgba(235,238,242,.38),transparent 70%),radial-gradient(45% 35% at 75% 40%,rgba(235,238,242,.30),transparent 70%);filter:blur(18px);animation:wxDrift 70s ease-in-out infinite alternate}
  .bgwx .fog i+i{inset:10% -50% -10%;opacity:.8;animation-duration:110s;animation-direction:alternate-reverse}
  @keyframes wxDrift{from{transform:translateX(-6%)}to{transform:translateX(6%)}}
  /* the balloon: far away in the sky band, about four minutes across */
  .bgwx .wxb{position:absolute;left:0;top:0;width:100%;height:100%;overflow:visible;opacity:.92;pointer-events:none}
  .bgwx .wxb.soft{filter:blur(.55px)}
  .bgwx .wxbd{animation:wxBalloon 230s linear -70s infinite}
  .bgwx .wxbd.still{animation-play-state:paused}
  @keyframes wxBalloon{0%{transform:translate(-90px,0) rotate(0deg)}25%{transform:translate(260px,-7px) rotate(2deg)}50%{transform:translate(560px,3px) rotate(-2deg)}75%{transform:translate(830px,-6px) rotate(2deg)}100%{transform:translate(1100px,0) rotate(0deg)}}
  /* Animations off: weather stands still (<weather-bg> holds its own particles through paused="true") */
  :host(.still) .bgwx .fog i{animation:none!important}
`;
