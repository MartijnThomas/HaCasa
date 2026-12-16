// The weather in depth over the home photo series that follows weather and time (config.bgWeather "scene"): one WebGL
// canvas draws the photo and the weather together, so the two belong to each other. The photo's own clouds drift, rain and
// snow fall in layers from far to near, hail bounces off the ground and take on the light around them, drops make rings on the wet street, fog lies
// behind the house, lightning lights up the scene, trees move in the wind. The places in the picture (horizon, street,
// house, trees) are those of the house series; for any other photo bgweather.js shows its simple layer.
// Costs: at most 30 frames a second, none while the page is hidden or the screensaver runs, one single frame with Animations
// off. A device that cannot keep up gets a smaller picture in steps, and the plain photo when that is not enough.

/** per photo: [bottom edge of the sky (0-1 from the top), how much its clouds may drift (0: clear sky, sun or moon)] */
const META = {
  "dawn-cloudy":[.24,1],
  "dawn-fog":[.22,0],
  "dawn-rain":[.235,1],
  "dawn-snow":[.15,.8],
  "dawn":[.15,0],
  "day-clear":[.14,0],
  "day-cloudy":[.24,1],
  "day-fog":[.16,0],
  "day-rain":[.14,1],
  "day-snow":[.16,.4],
  "dusk-cloudy":[.20,1],
  "dusk-fog":[.19,0],
  "dusk-rain":[.20,1],
  "dusk-snow":[.15,1],
  "dusk":[.18,0],
  "night-clear":[.15,0],
  "night-cloudy":[.27,1],
  "night-fog":[.27,0],
  "night-rain":[.21,1],
  "night-snow":[.15,1]
};
const AMB = { dawn: .6, day: 1, dusk: .3, night: .12 };   // how bright the air itself is
/** per weather of Home Assistant: rain, snow, fog, wind, clouds, shade (cloud shadows, by day), storm, hail */
const WX = {
  sunny: [0, 0, 0, .15, .3, .15, 0], "clear-night": [0, 0, 0, .15, .3, 0, 0], partlycloudy: [0, 0, 0, .3, .4, .75, 0], cloudy: [0, 0, 0, .25, .5, 0, 0],
  windy: [0, 0, 0, .9, 1, 0, 0], "windy-variant": [0, 0, 0, .9, 1, 0, 0], fog: [0, 0, .8, .12, .2, 0, 0],
  rainy: [.55, 0, .15, .3, .5, 0, 0], pouring: [1, 0, .3, .55, .8, 0, 0], lightning: [.15, 0, .1, .5, .9, 0, 1], "lightning-rainy": [.9, 0, .15, .6, 1, 0, 1],
  hail: [.4, 0, .1, .4, .8, 0, 0, .85], snowy: [0, .55, .1, .2, .3, 0, 0], "snowy-rainy": [.3, .3, .15, .3, .5, 0, 0], exceptional: [0, 0, 0, .3, .5, 0, 0],
};
const KEYS = ["rain", "snow", "fog", "wind", "cloud", "shade", "storm", "hail"];
const KMH = { "km/h": 1, "m/s": 3.6, mph: 1.609, kn: 1.852, "ft/s": 1.097 };

/** the name of a photo of the house series in an address ("day-rain"), or "" */
export const sceneName = url => { const n = (url || "").replace(/\?.*$/, "").split("/").pop().replace(/\.\w+$/, ""); return Object.hasOwn(META, n) ? n : ""; };
/** what to draw for a weather; the wind follows the weather entity's own wind speed when it has one */
export function sceneWeather(cond, phase, attrs) {
  const w = Object.fromEntries(KEYS.map((k, i) => [k, (WX[cond] || WX.cloudy)[i] || 0]));
  const v = Number(attrs?.wind_speed) * (KMH[attrs?.wind_speed_unit] || 1);
  if (attrs?.wind_speed != null && Number.isFinite(v)) w.wind = Math.min(1, Math.max(w.wind > .8 ? .6 : .08, v / 55));
  if (phase === "dusk" || phase === "night") w.shade = 0;
  return w;
}

const VS = `#version 300 es
out vec2 s;void main(){vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2);s=vec2(p.x,1.-p.y);gl_Position=vec4(p*2.-1.,0,1);}`;
const FS = `#version 300 es
precision highp float;
uniform sampler2D A,B;uniform float mixT,t,asp,imgA,imgB,resY,horA,horB,flowA,flowB;
uniform float hail,rain,snow,fog,wind,shade,flash,flashX,amb,stars,travel,py;
in vec2 s;out vec4 o;
/* smoothstep with its edges swapped is undefined in GLSL, hence our own */
float ss(float a,float b,float x){x=clamp((x-a)/(b-a),0.,1.);return x*x*(3.-2.*x);}
float h1(float n){return fract(sin(n*127.1)*43758.5453);}
float h(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float n2(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+1.),f.x),f.y);}
float fbm(vec2 p){float a=.5,r=0.;for(int i=0;i<4;i++){r+=a*n2(p);p=p*2.03+17.;a*=.5;}return r;}
float blob(vec2 u,vec2 c,vec2 r){return ss(1.,.35,length((u-c)/r));}
vec2 cover(float ia){return asp>ia?vec2(s.x,(s.y-py)*ia/asp+py):vec2((s.x-.5)*asp/ia+.5,s.y);}
/* the street: below the V of the hedge, without the houses in front on the left and right */
float street(vec2 u){float v=u.x<.46?mix(.62,.87,u.x/.46):mix(.87,.60,(u.x-.46)/.40);
 return ss(v,v+.04,u.y)*ss(.14,.2,u.x)*ss(.93,.87,u.x);}
vec3 scene(sampler2D T,vec2 u,float hor,float flow){
 vec2 gx=dFdx(u),gy=dFdy(u);
 float tree=max(blob(u,vec2(.275,.5),vec2(.075,.15)),blob(u,vec2(.725,.49),vec2(.07,.14)));
 tree=max(tree,.6*max(blob(u,vec2(.265,.33),vec2(.05,.11)),blob(u,vec2(.815,.5),vec2(.04,.1))));
 float g=.4+.6*n2(vec2(t*.55-u.x*2.,3.));
 u.x+=tree*wind*g*.0022*(sin(t*2.3+u.y*22.)+.6*sin(t*3.7+u.x*60.));
 u.y+=tree*wind*g*.0010*sin(t*3.1+u.x*45.);
 float st=street(u)*rain;
 u+=st*.0016*vec2(sin(u.y*190.+t*3.),cos(u.x*120.+t*2.3));
 float sk=ss(hor,hor-.11,u.y)*flow;
 if(sk<.001)return textureGrad(T,u,gx,gy).rgb;
 /* the sky of the photo itself drifts: two phases half a cycle apart, faded into each other */
 float p1=fract(travel),p2=fract(travel+.5),w=abs(p1*2.-1.);
 vec2 d=vec2(-.085,.004)*(.55+.45*n2(u*vec2(5,9)))*sk;
 return mix(textureGrad(T,u+d*(p1-.5),gx,gy).rgb,textureGrad(T,u+d*(p2-.5),gx,gy).rgb,w);}
float drops(vec2 q,float sc,float len,float sp,float w,float dens,float sl){
 q.x-=q.y*sl;vec2 g=vec2(q.x*sc,q.y/len);float c=floor(g.x),k=h1(c+sc);
 g.y+=k*19.-t*sp/len*(.85+.3*k);vec2 id=vec2(c,floor(g.y));float r=h(id+sc);
 if(r>dens)return 0.;vec2 f=vec2(fract(g.x),fract(g.y));float px=sc/resY;float ww=max(w*sc,px);
 float x=abs(f.x-.25-.5*h(id+7.));
 return ss(ww,ww*.15,x)*ss(.05,.75,f.y)*ss(1.,.93,f.y)*(.45+.55*h(id+3.))*min(1.,w*sc/px);}
float flakes(vec2 q,float sc,float sp,float rad,float soft,float i,float dens){
 q.x-=t*wind*.10*(.5+sp*4.);q.x+=.012*sin(t*.5+q.y*5.+i*2.);
 vec2 g=q*sc;float c=floor(g.x);g.y+=h1(c+i*13.)*31.-t*sp*sc;vec2 id=vec2(c,floor(g.y));float r=h(id+i*9.7);
 if(r>dens)return 0.;vec2 f=fract(g)-.5;float a=h(id+2.)*6.28;
 vec2 ce=vec2(.17*sin(t*(.6+r)+a)+.1*(h(id+5.)-.5),.34*(h(id+8.)-.5));
 float R=rad*(.55+.6*h(id+4.));return ss(R,R*soft,length(f-ce))*(.5+.5*h(id+6.));}
float rings(vec2 u){float z=1./(u.y+.18);vec2 g=vec2((u.x-.5)*asp*z,z*1.7)*19.;float r=0.;
 for(int k=0;k<2;k++){vec2 gg=g+float(k)*7.3;vec2 id=floor(gg),f=fract(gg)-.5;float a=h(id+float(k));float p=t*(1.1+.5*a)+a*9.;float cy=floor(p);p=fract(p);
 if(h(id+cy*3.1)<rain*.75){vec2 c=.3*(vec2(h(id+cy),h(id+cy+4.))-.5);float d=length(f-c);r+=ss(.045,.0,abs(d-p*.33))*(1.-p)*(1.-p);}}
 return r;}
/* hailstones: small, hard and fast, drawn out a little by their speed */
float stones(vec2 q,float sc,float sp,float rad,float dens,float sl){
 q.x-=q.y*sl;vec2 g=q*vec2(sc,sc*.42);float c=floor(g.x),k=h1(c+sc*3.);
 g.y+=k*23.-t*sp*sc*.42*(.9+.2*k);vec2 id=vec2(c,floor(g.y));if(h(id+sc)>dens)return 0.;
 vec2 f=fract(g)-.5-.5*(vec2(h(id+5.),h(id+8.))-.5);f.y/=2.3;   /* five times as long as wide */
 float R=max(rad*(.6+.7*h(id+4.)),.8*sc/resY);return ss(R,R*.45,length(f))*(.6+.4*h(id+6.));}
/* where they land they bounce: a short hop up and sideways, then gone */
float hops(vec2 u,float sc){vec2 g=u*vec2(asp,1.)*sc;vec2 id=floor(g),f=fract(g)-.5;float a=h(id+1.);
 float p=t*(1.7+.8*a)+a*9.,cy=floor(p);p=fract(p);if(h(id+cy*2.7)>.62*hail)return 0.;
 float d=h(id+cy+3.)-.5;vec2 ce=vec2(d*.35+d*.5*p,.26-1.9*p*(1.-p)*(.5+.5*h(id+cy+6.)));
 float R=max(.055*(.5+u.y*.8),.9*sc/resY);return ss(R,R*.5,length(f-ce))*ss(1.,.6,p);}
void main(){
 vec2 ua=cover(imgA),ub=cover(imgB);
 vec3 c=scene(A,ua,horA,flowA),bl=textureLod(A,ua,6.).rgb;
 if(mixT>0.){c=mix(c,scene(B,ub,horB,flowB),mixT);bl=mix(bl,textureLod(B,ub,6.).rgb,mixT);}
 vec2 u=mix(ua,ub,mixT);float hor=mix(horA,horB,mixT);vec2 q=vec2(s.x*asp,s.y);
 float sky=ss(hor,hor-.06,u.y),gnd=1.-sky;
 /* cloud shadows over the ground, in perspective */
 if(shade>0.){float z=1./(u.y+.22);float f=fbm(vec2((u.x-.5)*z*1.5-t*.035*(.4+wind),z*1.5+t*.012));
  c*=1.-shade*gnd*.42*ss(.42,.66,f)*vec3(1.,.95,.86);}
 if(stars>0.){vec2 g=u*vec2(asp,1.)*46.;vec2 id=floor(g);float r=h(id+3.);if(r>.9){vec2 f=fract(g)-.5-.5*(vec2(h(id),h(id+1.))-.5);
  c+=stars*sky*ss(.07,0.,length(f))*(.35+.4*sin(t*(1.+3.*h(id+9.))+r*90.))*vec3(.8,.88,1.);}}
 /* lightning: lights up the clouds and the scene */
 if(flash>0.){float d=length((u-vec2(flashX,.06))*vec2(1.2,2.6));float cl=.45+.9*fbm(u*vec2(7,14)+flashX*9.);
  c+=flash*vec3(.62,.70,.95)*sky*cl*exp(-d*2.6);
  c+=flash*c*vec3(.75,.85,1.15)*gnd*.9+flash*vec3(.02,.025,.04);
  float bx=flashX+.030*(n2(vec2(u.y*26.,flashX*70.))-.5)+.012*(n2(vec2(u.y*90.,flashX*40.))-.5);float bd=abs(u.x-bx)*asp;
  c+=sky*ss(.55,1.,flash)*(ss(.0022,.0004,bd)+.28*exp(-bd*70.))*vec3(.85,.9,1.);}
 /* fog: dense in the distance, thin in front, behind the house */
 float house=blob(u,vec2(.51,.47),vec2(.25,.36));
 float depth=ss(1.02,hor,u.y)*(1.-.62*house);
 if(fog>0.){float f1=fbm(vec2(u.x*2.6-t*.022*(1.+wind*2.),u.y*5.+t*.006)),f2=fbm(vec2(u.x*4.2-t*.04*(1.+wind*2.)+9.,u.y*8.-t*.01));
  float a=fog*clamp(depth*.55+.10,0.,1.)*ss(.22,.78,f1*.65+f2*.35)*1.45;
  vec3 fc=mix(bl,vec3(dot(bl,vec3(.33)))*vec3(.98,1.,1.04),.5)*1.12+.07*amb;c=mix(c,fc,clamp(a,0.,.86));}
 vec3 lit=bl*1.25+vec3(.20,.23,.27)*amb+vec3(.035,.042,.055)+flash*vec3(.4,.45,.55);
 if(rain>0.){float sl=.05+wind*.30;
  /* veils of rain in the distance */
  float veil=fbm(vec2((q.x-q.y*sl)*3.-t*.12,q.y*.7-t*.55));c=mix(c,bl*.94+.03*amb,rain*depth*.34*ss(.3,.75,veil));
  float r=drops(q,120.,.10,.95,.0006,.38*rain+.05,sl)*.42*(.35+depth)
   +drops(q+3.1,62.,.17,1.45,.0009,.34*rain,sl*1.03)*.55
   +drops(q+7.7,30.,.28,2.1,.0013,.26*rain,sl*1.06)*.50
   +drops(q+1.9,11.,.46,3.0,.0026,.16*rain*rain,sl*1.1)*.26;
  c=mix(c,lit*1.18+.05,clamp(r,0.,.8));
  c+=rings(u)*street(u)*(lit*.42);}
 if(hail>0.){float sl=.04+wind*.16;vec3 ice=min(lit*1.5+.22*amb+.10,vec3(1.));
  float roof=blob(u,vec2(.57,.35),vec2(.15,.15)),land=max(ss(.60,.68,u.y),.8*roof);
  /* stones that stay: a thin scatter on the ground, denser on the grass and along the kerb */
  vec2 lg=u*vec2(asp,1.5)*150.;vec2 li=floor(lg);float heap=n2(u*vec2(11.,24.));float lie=step(1.-.17*hail*heap*heap,h(li))*ss(.30,.14,length(fract(lg)-.5-.4*(vec2(h(li+7.),h(li+11.))-.5)));
  c=mix(c,ice*.92,lie*ss(.60,.72,u.y)*.7);
  float b=hops(u,34.)+hops(u+.37,23.);c=mix(c,ice,clamp(b,0.,1.)*land*.9);
  float a=stones(q,82.,1.9,.085,.34*hail,sl)*.55+stones(q+2.3,50.,2.5,.075,.30*hail,sl)*.75+stones(q+5.1,29.,3.2,.065,.22*hail,sl*1.05)*.85+stones(q+8.7,14.,4.2,.050,.10*hail,sl*1.1)*.6;
  c=mix(c,ice,clamp(a,0.,.95));}
 if(snow>0.){float a=0.;float dn=.25+.6*snow;
  a+=flakes(q,64.,.045,.15,.1,1.,dn)*.5*(.3+depth);a+=flakes(q,42.,.062,.16,.1,2.,dn)*.62;a+=flakes(q,27.,.085,.17,.15,3.,dn*.85)*.72;
  a+=flakes(q,16.,.12,.17,.15,4.,dn*.6)*.75;a+=flakes(q,8.5,.18,.16,.05,5.,dn*.34)*.5;a+=flakes(q,4.2,.27,.15,.0,6.,dn*.2)*.26;
  c=mix(c,min(lit*1.35+.16*amb+.06,vec3(1.)),clamp(a*min(1.,snow*2.),0.,.92));}
 c+=(h(gl_FragCoord.xy+fract(t))-.5)/255.;o=vec4(c,1);}`;
const SCALES = [1, .8, .62, .5];

class BgScene extends HTMLElement {
  constructor() { super(); this._cur = {}; this._t = 0; this._travel = 0; this._q = 0; this._frame = this._frame.bind(this); this._wake = () => this._kick(); }
  /** { url, name, wx, still, paused, pos }: set on every render of the panel, so only differences cost anything */
  set scene(v) {
    const o = this._s; this._s = v;
    if (this.isConnected && (!o || o.url !== v.url)) this._load();
    if (!o || JSON.stringify(o) !== JSON.stringify(v)) { this._once = true; this._kick(); }
  }
  connectedCallback() {
    if (this._dead) return;
    if (!this._cv) { this._cv = document.createElement("canvas"); this.append(this._cv); }
    document.addEventListener("visibilitychange", this._wake);
    this._ro = new ResizeObserver(() => { this._once = true; this._kick(); }); this._ro.observe(this);
    if (!this._init()) return this._giveUp();
    if (this._s) this._load();
  }
  disconnectedCallback() {
    document.removeEventListener("visibilitychange", this._wake); this._ro?.disconnect(); cancelAnimationFrame(this._raf); this._raf = 0;
    // browsers allow a handful of WebGL contexts per page: hand this one back right away
    this._gl?.getExtension("WEBGL_lose_context")?.loseContext(); this._gl = this._A = this._B = null; this._want = ""; this._cv?.remove(); this._cv = null; this.classList.remove("on");
  }
  /** no WebGL, a lost context or a device that is too slow: the plain photo below stays */
  _giveUp() { this._dead = true; this.classList.remove("on"); cancelAnimationFrame(this._raf); this._raf = 0; }
  _init() {
    const gl = this._gl = this._cv.getContext("webgl2", { antialias: false, alpha: false, powerPreference: "low-power" }); if (!gl) return false;
    const cv = this._cv; cv.addEventListener("webglcontextlost", () => { if (this._cv === cv) this._giveUp(); });
    const P = gl.createProgram();
    for (const [k, src] of [[gl.VERTEX_SHADER, VS], [gl.FRAGMENT_SHADER, FS]]) { const x = gl.createShader(k); gl.shaderSource(x, src); gl.compileShader(x); gl.attachShader(P, x); }
    gl.linkProgram(P);
    if (!gl.getProgramParameter(P, gl.LINK_STATUS)) { console.warn("[hacasa-nova] weather scene:", gl.getProgramInfoLog(P)); return false; }
    gl.useProgram(P); const loc = {}; this._u = (k, v) => gl.uniform1f(loc[k] ??= gl.getUniformLocation(P, k), v);
    gl.uniform1i(gl.getUniformLocation(P, "A"), 0); gl.uniform1i(gl.getUniformLocation(P, "B"), 1);
    return true;
  }
  async _load() {
    const { url, name } = this._s, gl = this._gl; if (!gl || this._dead || this._want === url) return; this._want = url;
    const im = new Image(); im.src = url;
    try { await im.decode(); } catch { if (this._want === url) { this._want = ""; if (!this._A) this.classList.remove("on"); } return; }
    if (this._want !== url || this._gl !== gl) return;
    const x = gl.createTexture(); gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, x);
    try { gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, im); } catch { return this._giveUp(); }   // a photo of another server may not be drawn here
    gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    for (const w of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, w, gl.CLAMP_TO_EDGE);
    const p = { x, a: im.width / im.height, m: META[name], ph: name.split("-")[0], star: name === "night-clear" ? 1 : 0 };
    if (!this._A) { this._A = p; for (const k of KEYS) this._cur[k] = this._s.wx[k]; this._amb = AMB[p.ph]; this._star = p.star; }   // opening: the weather is simply there
    else { if (this._B) { const keep = this._mix > .5 ? this._B : this._A, drop = keep === this._A ? this._B : this._A; gl.deleteTexture(drop.x); this._A = keep; } this._B = p; this._mix = 0; }
    this._once = true; this._kick();
  }
  _kick() { if (!this._raf && !this._dead && this._A && this.isConnected && !document.hidden && (this._once || this._runs)) { this._last = 0; this._slow = this._n = 0; this._raf = requestAnimationFrame(this._frame); } }
  get _runs() { return !!this._s && !this._s.still && !this._s.paused; }
  _frame(now) {
    this._raf = 0; if (this._dead || !this._A || document.hidden) return;
    const runs = this._runs, gap = this._last ? now - this._last : 33;
    if (runs) this._raf = requestAnimationFrame(this._frame);
    if (runs && this._last && gap < 31) return;
    this._last = now; this._once = false;
    if (runs && !this._pace(gap)) return;
    const dt = runs ? Math.min(gap / 1000, .1) : 0, s = this._s, w = s.wx, c = this._cur, gl = this._gl, u = this._u;
    this._t = (this._t + dt) % 3600;   // small numbers: phones count in few digits
    const e = runs ? 1 - Math.exp(-dt / .9) : 1, last = this._B || this._A;
    for (const k of KEYS) { c[k] += (w[k] - c[k]) * e; if (!w[k] && c[k] < .004) c[k] = 0; }
    this._amb += (AMB[last.ph] - this._amb) * e; this._star += (last.star - this._star) * e; this._travel = (this._travel + dt * (.008 + .035 * c.cloud)) % 1;
    if (this._B) { this._mix += runs ? dt / 2.5 : 1; if (this._mix >= 1) { gl.deleteTexture(this._A.x); this._A = this._B; this._B = null; } }
    this._storm(dt, c.storm);
    const r = this.getBoundingClientRect(), k = Math.min(devicePixelRatio || 1, 1600 / Math.max(r.width, r.height, 1)) * SCALES[this._q], W = Math.round(r.width * k), H = Math.round(r.height * k);
    if (!W || !H) return;
    if (this._cv.width !== W || this._cv.height !== H) { this._cv.width = W; this._cv.height = H; }
    const A = this._A, B = this._B || A, m = this._mix;
    gl.viewport(0, 0, W, H); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, A.x); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, B.x);
    u("t", this._t); u("mixT", this._B ? m * m * (3 - 2 * m) : 0); u("asp", W / H); u("resY", H); u("py", s.pos === "top" ? 0 : s.pos === "bottom" ? 1 : .5);
    u("imgA", A.a); u("imgB", B.a); u("horA", A.m[0]); u("horB", B.m[0]); u("flowA", A.m[1]); u("flowB", B.m[1]); u("travel", this._travel);
    for (const x of ["rain", "snow", "hail", "fog", "wind", "shade"]) u(x, c[x]);
    u("stars", this._star); u("amb", this._amb); u("flash", this._fl > .01 ? this._fl * c.storm : 0); u("flashX", this._fx || .3);
    gl.drawArrays(gl.TRIANGLES, 0, 3); this.classList.add("on");
  }
  /** a flash now and then: a first stroke, a short dip, a second one, sometimes an afterglow */
  _storm(dt, on) {
    this._fl = (this._fl || 0) * Math.exp(-dt * 9);
    if (on > .05 && dt) { this._next = (this._next ?? 3) - dt; if (this._next < 0) { this._next = 4 + Math.random() * 14 / on; this._fx = .12 + Math.random() * .76; this._seq = [[0, 1], [.09, .15], [.16, .8], [.24, .1], ...(Math.random() > .5 ? [[.42, .55]] : [])]; this._st = 0; } }
    if (this._seq?.length) { this._st += dt; while (this._seq.length && this._seq[0][0] <= this._st) this._fl = Math.max(this._fl, this._seq.shift()[1]); }
  }
  /** every 45 frames: too slow (under about 20 a second) = a smaller picture; still under 12 at the smallest = the plain photo */
  _pace(gap) {
    if (gap > 1000) return true;   // the tab or the computer was asleep
    this._slow += gap; if (++this._n < 45) return true;
    const avg = this._slow / this._n; this._slow = this._n = 0; this.dataset.fps = Math.round(1000 / avg);
    this._bad = avg > 50 ? (this._bad || 0) + 1 : 0;
    if (this._bad < 2) return true;   // once can be the page opening
    this._bad = 0; if (this._q < SCALES.length - 1) { this._q++; return true; }
    if (avg > 83) { this._giveUp(); return false; }
    return true;
  }
}
customElements.get("hcn-bg-scene") || customElements.define("hcn-bg-scene", BgScene);

export const sceneStyles = `
  .bgscene{position:absolute;inset:0;overflow:hidden;pointer-events:none;opacity:0;transition:opacity .8s ease;filter:var(--bgf,none)}
  .bgscene.on{opacity:1}
  .bgscene canvas{position:absolute;inset:0;width:100%;height:100%;display:block;filter:var(--bgfxf,none)}
  .bgscene::after{content:"";position:absolute;inset:0;background:var(--hc-wash)}   /* the same wash as .bg::after, which lies under this layer */
  :host(.classic.lightbg) .bgscene::after{display:none}
  :host(.scene) .bg:not(.out){animation:fadeIn .5s ease-out both}   /* no slow zoom of the photo underneath */
`;
