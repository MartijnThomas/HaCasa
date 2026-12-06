// Live weather over the background photo of the home page: one photo, and HaCasa itself shows the sky outside. A soft
// tint follows the sun (rosy at dawn, blue-orange at dusk, deep blue at night; weaker while lights burn, so a lit photo
// stays warm) and over it the weather animation of the GlassHome "Weather Landscape" widget (<weather-bg> in overlay
// mode, ./weather-bg.ts): drifting clouds in two depth layers, rain in three, snow, hail, wind-blown leaves, lightning,
// stars at night, and on sunny days a sun glow, light rays and pollen,
// and HaCasa's own drifting fog (the overlay mode draws none). Works with any photo, the lit one and the living-photo
// effects included. The layer sits next to .bg (not inside it), so rain does not swell with the Ken Burns zoom. Without
// motion (Animations off) the weather stands still; performance mode keeps only the tint.
import { html, nothing } from "lit";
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
  // the preview from the settings picks a time of day and a weather by hand
  const pv = p.moodPreview, phase = pv ? pv.ph : sunPhase(p.hass), night = phase === "night";
  const raw = pv ? pv.cond : (p.home.weather && p.home.weather.state) || "sunny", cond = pv && night && raw === "sunny" ? "clear-night" : raw;
  const lit = p.home.lightsOn.length > 0;
  const still = !!p.config.noMotion || matchMedia("(prefers-reduced-motion: reduce)").matches;
  return html`<div class="bgwx ${phase} ${lit ? "lit" : ""}" aria-hidden="true">
    ${!night && phase === "day" && (cond === "sunny" || cond === "partlycloudy") ? html`<div class="sky"></div>` : nothing}
    ${p.config.perfMode ? nothing : html`
      <hcn-weather-bg overlay="true" condition=${cond} is-night=${String(night)} low-sun=${String(phase === "dawn" || phase === "dusk")} paused=${String(still)}>
      </hcn-weather-bg>
      ${cond === "fog" ? html`<div class="fog"><i></i><i></i></div>` : nothing}`}
    <div class="tint"></div>
  </div>`;
}

export const weatherStyles = `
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
  /* Animations off: weather stands still (<hcn-weather-bg> holds its own particles through paused="true") */
  :host(.still) .bgwx .fog i{animation:none!important}
`;
