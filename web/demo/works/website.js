// Noon: the page of a lamp that follows the sun. One room, one day; scrolling is time.
import { stage, fonts, shader, stillShader, stillReady, clamp, mix, ease, type } from './kit.js';

// hour, word on the wall, daylight (colour, strength, slant), lamp (kelvin colour, strength), camera x y z, aim x y
const DAY = [
  {
    h: 7,
    word: 'Noon',
    day: [0.98, 0.93, 0.86],
    sun: 0.95,
    slant: -0.75,
    lamp: [1.0, 0.86, 0.66],
    glow: 0.55,
    eye: [0.0, 1.12, 5.4],
    aim: [0, 1.12],
  },
  { h: 8, word: 'Morning', day: [0.8, 0.92, 1.0], sun: 1.0, slant: -0.35, lamp: [0.9, 0.95, 1.0], glow: 0.7, eye: [-1.0, 1.2, 4.7], aim: [0.6, 1.1] },
  {
    h: 13,
    word: 'Midday',
    day: [1.0, 0.99, 0.95],
    sun: 1.15,
    slant: 0.2,
    lamp: [1.0, 0.98, 0.93],
    glow: 0.85,
    eye: [1.15, 0.86, 4.4],
    aim: [-0.55, 1.12],
  },
  {
    h: 19,
    word: 'Dinner',
    day: [1.0, 0.55, 0.32],
    sun: 0.42,
    slant: 1.0,
    lamp: [1.0, 0.72, 0.4],
    glow: 1.05,
    eye: [-0.8, 0.62, 4.0],
    aim: [0.55, 1.1],
  },
  { h: 23, word: 'Late', day: [0.16, 0.24, 0.42], sun: 0.1, slant: 1.3, lamp: [1.0, 0.5, 0.2], glow: 0.62, eye: [0.7, 1.5, 4.6], aim: [-0.45, 1.05] },
  { h: 24, word: '', day: [0.75, 0.86, 1.0], sun: 0.34, slant: -0.5, lamp: [1.0, 0.82, 0.58], glow: 1.0, eye: [-0.3, 1.02, 5.0], aim: [-0.95, 0.98] },
];
const GLASS = [
  ['Opal', [0.96, 0.94, 0.9]],
  ['Amber', [1.0, 0.4, 0.04]],
  ['Poppy', [0.95, 0.16, 0.08]],
  ['Sea', [0.1, 0.55, 0.62]],
];

const FRAG = /* glsl */ `uniform sampler2D A1,A2;uniform vec3 eye,day,lamp,glass;uniform vec2 aim;uniform float sun,slant,glow,turn,shift;
const vec3 BULB=vec3(0,1.14,0);
float dome(vec3 p){vec3 q=p-vec3(0,1.02,0);q.y*=1.12;float r=length(q);float s=abs(r-.62)-.013;s=max(s,-q.y-.002);
  float rim=length(vec2(length(q.xz)-.62,q.y))-.021;return min(s*.88,rim);}
float body(vec3 p){float r=length(p.xz);float st=max(r-.021,abs(p.y-.6)-.5);float b=length(max(vec2(r-.3,abs(p.y-.045)-.022),0.))-.022;b=max(b,-1.);
  float neck=length(max(vec2(r-.045,abs(p.y-1.02)-.05),0.))-.012;float cap=length(max(vec2(r-.035,abs(p.y-1.6)-.018),0.))-.012;
  float dial=length(max(vec2(length(p.xz-vec2(0,.2))-.045,abs(p.y-.095)-.012),0.))-.007;return min(min(st,b),min(min(neck,cap),dial));}
float mapd(vec3 p){return min(dome(p),body(p));}
vec3 nor(vec3 p){vec2 e=vec2(.0012,0);return normalize(vec3(mapd(p+e.xyy)-mapd(p-e.xyy),mapd(p+e.yxy)-mapd(p-e.yxy),mapd(p+e.yyx)-mapd(p-e.yyx)));}
float ray(vec3 ro,vec3 rd,float far){vec3 o=ro-vec3(0,.82,0);float b=dot(o,rd),c=dot(o,o)-1.0;float h=b*b-c;if(h<0.)return -1.;h=sqrt(h);
  float d=max(0.,-b-h),e=min(far,-b+h);for(int i=0;i<64;i++){float s=mapd(ro+rd*d);if(s<.0007+.0002*d)return d;d+=s;if(d>e)return -1.;}return -1.;}
float shade(vec3 p,vec3 l){float d=.03,r=1.;for(int i=0;i<30;i++){float s=mapd(p+l*d);r=min(r,12.*s/d);d+=clamp(s,.012,.16);if(r<.003||d>2.8)break;}
  return smoothstep(0.,1.,r);}
// the bulb shines out under the rim only; the edge of its light is worked out, not marched
float under(vec3 p){float h=BULB.y-p.y;return smoothstep(.7,.53,length(p.xz)*.12/max(h,.001))*step(.12,h);}
// daylight through a tall window with a tree outside, falling on whatever is there
float window(vec3 p){vec3 l=normalize(vec3(-.9,.62,.9));vec2 q=vec2(p.x+(p.z)*1.0,p.y+(p.z)*-.55)-vec2(slant*2.2-.5,.2);q.x-=q.y*slant*.55;
  vec2 g=abs(q-vec2(0,1.2))-vec2(1.15,1.35);float w=smoothstep(.05,-.05,max(g.x,g.y));float br=min(abs(fract(q.x*.87+.5)-.5)/.87,
  abs(fract((q.y-1.2)*.74+.5)-.5)/.74);w*=smoothstep(.012,.05,br);
  float lv=0.;vec2 s=q*2.3+vec2(.06*sin(t*.5),.04*sin(t*.7));for(int i=0;i<3;i++){lv+=smoothstep(.56,.72,
    ns(s*(1.5+float(i)*1.3)+float(i)*7.+vec2(.1*sin(t*.6+float(i)),0.)));}return w*(1.-.62*min(1.,lv*.6)*smoothstep(-.4,1.2,q.x+q.y*.4));}
vec3 room(vec3 p,vec3 n){vec3 c=day*sun*(.31+.1*n.y);vec3 l=normalize(vec3(-.9,.62,.9));float w=window(p);if(w>.01)c+=day*sun*w*max(dot(n,l),
  0.)*mix(.3,1.,shade(p+n*.004,l))*1.6;
  vec3 b=BULB-p;float q=dot(b,b);float down=under(p);c+=lamp*glow*max(dot(n,normalize(b)),0.)*down*1.25/(q+.12);
  float soft=mix(1.,smoothstep(.2,.62,length(p.xz)),.6*step(p.y,.02));c+=lamp*mix(vec3(1),glass,.75)*glow*(max(dot(n,normalize(b)),
    0.)*.7+.3)*soft*.62/(q*.8+.35);return c;}
vec3 wall(vec3 p){float k=smoothstep(.45,1.,R.x/R.y),z=mix(.5,1.,k);vec2 q=vec2(p.x/(6.*z)+.5,1.-(p.y-mix(1.3,.25,k))/(3.*z));
  float ink=mix(texture(A1,q).a,texture(A2,q).a,turn);if(q.x<0.||q.x>1.||q.y<0.||q.y>1.)ink=0.;float g=fbm(p.xy*7.)*.5+fbm(p.xy*38.)*.5;
  vec3 n=normalize(vec3((ns(p.xy*31.)-.5)*.09,(ns(p.xy*29.+5.)-.5)*.09,1.));vec3 a=mix(vec3(.74,.76,.73),vec3(.80,.81,.78),g);a=mix(a,vec3(.045,.085,
  .075)*(1.+.5*g),ink*(.9+.1*g));return a*room(p,n);}
vec3 table(vec3 p,vec3 rd){float gr=fbm(vec2(p.x*1.2,p.z*16.));vec3 a=mix(vec3(.29,.15,.085),vec3(.42,.235,.13),gr);vec3 n=vec3(0,1,0);
  vec3 c=a*room(p,n);vec3 r=reflect(rd,normalize(n+vec3((ns(p.xz*vec2(20.,60.))-.5)*.02,0,(ns(p.xz*vec2(24.,50.)+9.)-.5)*.05)));
  float f=.04+.5*pow(1.-max(-rd.y,0.),5.);float d=ray(p+vec3(0,.003,0),r,6.);vec3 k;if(d>0.){vec3 q=p+r*d;vec3 m=nor(q);
  k=dome(q)<body(q)?glass*lamp*glow*1.3+glass*day*sun*.3:vec3(.1)*room(q,m);}else{float w=(-1.5-p.z)/r.z;k=wall(p+r*w)*.9;}return mix(c,k,f);}
vec3 glassy(vec3 p,vec3 rd){vec3 n=nor(p);if(dot(n,rd)>0.)n=-n;bool in_=dot(n,p-vec3(0,1.,0))<0.;float up=clamp((p.y-1.)/.6,0.,1.);
  float cd=pow(max(dot(rd,normalize(BULB-eye)),0.),260.);
  vec3 c=glass*(day*sun*(.32+.25*max(n.y,0.))+day*sun*window(p)*max(dot(n,normalize(vec3(-.9,.62,.9))),0.)*.9);
  float th=mix(1.,.42,up);c+=lamp*glow*pow(glass,vec3(mix(.65,1.35,up)))*(in_?1.5:(.55*th+.8*cd+.34*pow(max(-dot(n,rd),0.),1.5)));
  float f=.04+.75*pow(1.-max(-dot(n,rd),0.),5.);vec3 r=reflect(rd,n);float box=smoothstep(.16,.1,abs(r.x+.55))*smoothstep(.62,.5,
    abs(r.y-.42))*step(0.,r.z)*smoothstep(.02,.035,abs(r.x+.55));c=mix(c,day*sun*(.35+1.8*box),f);c+=day*sun*box*.42;return c;}
vec3 metal(vec3 p,vec3 rd){vec3 n=nor(p),r=reflect(rd,n);vec3 a=vec3(.86,.72,.5);float box=smoothstep(.25,.1,abs(r.x+.5))*smoothstep(.7,.4,
  abs(r.y-.3));vec3 k=day*sun*(.12+.9*box*step(0.,r.z)+.25*max(r.y,0.));vec3 b=normalize(BULB-p);k+=lamp*glow*(pow(max(dot(r,b),0.),
  18.)*2.+.28*max(dot(n,b),0.)+.08)*(p.y<1.02?1.:.3);k+=glass*lamp*glow*.12*max(r.y,0.);return a*k;}
void main(){vec2 u=(uv-.5)*2.;float as=R.x/R.y;u.x=u.x*as-shift*as;float lens=as<1.?mix(2.7,2.1,smoothstep(.45,1.,as)):2.35;vec3 at=vec3(aim.x*min(1.,
  as),aim.y+(as<1.?-.06:0.),0.);vec3 f=normalize(at-eye),r=normalize(cross(f,vec3(0,1,0))),v=cross(r,f);vec3 rd=normalize(f*lens+r*u.x+v*u.y),ro=eye;
  if(as<1.)ro-=f*mix(2.6,0.,smoothstep(.45,1.,as));
  float tw=(-1.5-ro.z)/rd.z,tt=rd.y<0.?-ro.y/rd.y:1e3,far=min(tw,tt);float d=ray(ro,rd,far);vec3 c;
  if(d>0.){vec3 p=ro+rd*d;c=dome(p)<body(p)?glassy(p,rd):metal(p,rd);}else{vec3 p=ro+rd*far;c=tt<tw?table(p,rd):wall(p);if(tt<tw)c*=smoothstep(-1.52,
    -1.3,p.z)*.4+.6;else c*=smoothstep(-.02,.22,p.y)*.35+.65;}
  // the bulb itself, seen under the rim, and its bloom
  float bd=length(cross(BULB-ro,rd));bool open_=d<0.||(ro+rd*d).y<1.;vec3 bp=ro+rd*dot(BULB-ro,rd);if(open_&&bd<.1&&bp.y>1.)c=lamp*glow*3.2;
    c+=lamp*glow*(.018/(bd*bd+.05)+.035*exp(-bd*2.));
  c*=1.12;c=(c*(2.51*c+.03))/(c*(2.43*c+.59)+.14);c=pow(clamp(c,0.,1.),vec3(1./2.2));vec2 q=uv-.5;c*=1.-dot(q,q)*.38;
    c+=(h2(gl_FragCoord.xy+fract(t)*50.)-.5)*.014;o=vec4(c,1.);}`;

const WORDS = {};
// the word is painted on the wall, so that the lamp lights it
function word(s) {
  if (WORDS[s]) return WORDS[s];
  const c = document.createElement('canvas'),
    g = c.getContext('2d');
  c.width = 1536;
  c.height = 768;
  let f = 640;
  type(g, f, 500, 'Jost');
  g.letterSpacing = '-0.035em';
  f *= Math.min(1, 1090 / (g.measureText(s).width || 1));
  type(g, f, 500, 'Jost');
  g.letterSpacing = -0.035 * f + 'px';
  g.textAlign = 'center';
  g.fillText(s, 768, 250 + f * 0.36);
  return (WORDS[s] = c);
}
const LIST = ['day', 'lamp', 'eye', 'aim'],
  NUM = ['sun', 'slant', 'glow', 'h'];
function moment(x) {
  const i = clamp(Math.floor(x), 0, DAY.length - 2),
    k = ease(clamp(x - i)),
    a = DAY[i],
    b = DAY[i + 1],
    o = { i, turn: ease((clamp(x - i) - 0.36) / 0.28) };
  for (const n of LIST) o[n] = a[n].map((v, j) => mix(v, b[n][j], k));
  for (const n of NUM) o[n] = mix(a[n], b[n], k);
  return o;
}
const send = (m, extra) => ({
  eye: m.eye,
  day: m.day,
  lamp: m.lamp,
  aim: m.aim,
  sun: m.sun,
  slant: m.slant,
  glow: m.glow,
  turn: m.turn,
  shift: 0,
  ...extra,
});

export const ready = () => fonts('Jost');
export const warm = () => stillReady('site', FRAG);
export function still(ctx, w, h, t) {
  const x = 2.95 + 0.75 * Math.sin(t * 0.11 - 0.6),
    m = moment(x);
  stillShader(ctx, w, h, t, 'site', FRAG, () => ({ t, ...send(m, { glass: GLASS[1][1] }) }), {
    most: 620,
    every: 0.14,
    pictures: { A1: word(DAY[m.i].word), A2: word(DAY[m.i + 1].word) },
  });
}

const CSS = `.app{background:#111;color:#fff;font:400 20px/1.35 "W Jost",sans-serif;overflow-y:auto}.view{position:sticky;top:0;height:100cqh;
  width:100%;overflow:hidden}.view canvas{width:100%;height:100%}
main{position:relative;margin-top:-100cqh;pointer-events:none}section{min-height:150cqh;
  padding:0 clamp(22px,5cqw,84px) clamp(28px,7cqh,72px);display:flex;flex-direction:column;justify-content:flex-end;--c:#fff6e6;
  color:var(--c)}section:first-child{min-height:100cqh}
h1,h2{font-weight:400;font-size:clamp(34px,4.7cqw,74px);line-height:1.02;letter-spacing:-.03em;max-width:9.5em;text-wrap:balance}.r{
  align-items:flex-end;text-align:right}p{max-width:27em;margin-top:14px;font-size:clamp(19px,1.5cqw,23px)}.hour{
  font-size:clamp(19px,1.5cqw,23px);margin:0 0 10px;font-weight:500}
section>*{transition:opacity .5s,transform .7s cubic-bezier(.2,.8,.2,1)}section:not(.in)>*{opacity:0;transform:translateY(26px)}
.top{position:sticky;top:0;z-index:3;height:0}.top div{display:flex;justify-content:space-between;align-items:center;
  padding:0 clamp(22px,5cqw,84px);height:76px;color:var(--t,#12211d);transition:color .5s;font-weight:500}.top button{height:44px;
  font-weight:500}.top b{font-weight:600;font-size:26px;letter-spacing:-.03em}
.buy{min-height:130cqh;justify-content:center;padding-top:80px;padding-bottom:40px}.buy>*{pointer-events:auto;width:min(410px,42cqw)}
  .buy h2{font-size:clamp(34px,3.8cqw,58px)}.glass{display:flex;gap:20px;margin-top:26px}.glass button{display:grid;gap:9px;
  justify-items:start;font-size:18px;color:var(--c)}.glass i{width:58px;height:33px;border-radius:33px 33px 3px 3px;
  background:var(--g);box-shadow:inset -8px -4px 12px #0004,inset 6px 5px 9px #fff7;
  transition:transform .3s cubic-bezier(.2,.8,.2,1)}.glass .on i{transform:translateY(-5px)}.glass .on{text-decoration:underline;
  text-underline-offset:5px}
label{display:block;margin-top:24px}input{appearance:none;-webkit-appearance:none;display:block;width:100%;height:44px;
  cursor:ew-resize}input::-webkit-slider-runnable-track{height:2px;background:var(--c)}input::-webkit-slider-thumb{
  -webkit-appearance:none;width:28px;height:28px;border-radius:50%;margin-top:-13px;background:#d9b57c;
  box-shadow:inset -3px -3px 6px #0005,0 2px 5px #0006}input::-moz-range-track{height:2px;background:var(--c)}
  input::-moz-range-thumb{width:28px;height:28px;border:0;border-radius:50%;background:#d9b57c}
.order{margin-top:18px;height:60px;background:#12211d;color:#fff3dd;font-size:21px;font-weight:500;display:flex;
  justify-content:space-between;align-items:center;padding:0 24px;transition:background .2s}.order:hover{background:#d4431f}
.end{background:#12211d;color:#fff3dd;position:relative;pointer-events:auto;
  padding:clamp(60px,12cqh,130px) clamp(22px,5cqw,84px) 60px}.end h2{max-width:13em}.fix{margin-top:60px;display:grid;
  grid-template-columns:repeat(4,1fr);gap:26px 34px}.fix div{border-top:1px solid #fff3dd;padding-top:12px}.fix b{display:block;
  font-weight:500;font-size:24px;letter-spacing:-.015em}.fix span{font-size:18px;opacity:.8}.small{margin-top:70px;font-size:17px;
  opacity:.75;max-width:none}
@container app (max-width:760px){section{min-height:135cqh}.fix{grid-template-columns:1fr 1fr}
  .buy{justify-content:flex-end;padding-bottom:max(24px,env(safe-area-inset-bottom))}.buy>*{width:100%}.buy .glass,.buy label{
  margin-top:16px}.buy p{margin-top:6px}.r{align-items:flex-start;text-align:left}}`;

export function open(el) {
  fonts('Jost');
  const st = stage(
    el,
    CSS,
    `<div class="top"><div><b>Noon</b><button class="bag">Order</button></div></div><div class="view"><canvas aria-label="A glass lamp on a table. Tap it to switch it."></canvas></div><main>
    <section class="in"><h1>A lamp that follows the sun.</h1><p>Scroll through one day with it.</p></section>
    <section class="r"><p class="hour">7:40</p><h2>It wakes up cool and clear, like a window.</h2></section>
    <section><p class="hour">13:00</p><h2>At midday you forget that it is on.</h2></section>
    <section class="r"><p class="hour">19:15</p><h2>By dinner it is the colour of butter. Nobody touched a switch.</h2></section>
    <section ><p class="hour">23:50</p><h2>Late, it leaves you just enough to find the water.</h2></section>
    <section class="buy"><h2>Blown by hand, one a day.</h2><div class="glass">${GLASS.map(([n, c], i) => `<button data-g="${i}" style="--g:rgb(${c.map((v) => Math.round(Math.sqrt(v) * 255))})"><i></i>${n}</button>`).join('')}</div>
      <label>One dial, and no app<input type="range" min="0.05" max="1.5" step="0.01" value="1" aria-label="Brightness"></label><button class="order"><span>Order Noon in <span class="n"></span></span><span>240</span></button></section>
    <div class="end"><h2>If it breaks, you can mend it at the kitchen table.</h2><div class="fix"><div><b>Shade</b><span>62, lifts off</span></div><div><b>Bulb</b><span>9, lasts 15 years</span></div><div><b>Dial</b><span>14, two screws</span></div><div><b>Cable</b><span>11, any colour</span></div></div><p class="small">Three people, one kiln. We write back within a day.</p></div></main>`,
  );
  const { $, $$ } = st,
    cv = $('canvas'),
    gl = shader(cv, FRAG),
    app = st.app,
    parts = $$('section');
  let W = 1,
    H = 1,
    D = 1,
    q = 0.85,
    at = 0,
    tint = GLASS[1][1].slice(),
    pick = 1,
    on = 1,
    onGoal = 1,
    dial = 1,
    slow = 0,
    shown = -1,
    orders = 0;
  st.undo(() => gl?.dispose());
  if (gl) st.sleep(gl.ready);
  const fit = () => {
    const k = Math.min(1, 1500 / (Math.max(W, H) * D)) * D * q;
    cv.width = W * k;
    cv.height = H * k;
  };
  st.size($('.view'), (w, h, d) => {
    W = w;
    H = h;
    D = d;
    fit();
  });
  const glass = (i) => {
    pick = i;
    $$('[data-g]').forEach((b, j) => b.classList.toggle('on', i === j));
    $('.n').textContent = GLASS[i][0].toLowerCase();
  };
  $$('[data-g]').forEach((b, i) => st.on(b, 'click', () => glass(i)));
  glass(1);
  st.on($('.view'), 'click', (e) => {
    const b = cv.getBoundingClientRect();
    if (Math.abs((e.clientX - b.left) / b.width - 0.5) < 0.3) onGoal = onGoal ? 0 : 1;
  });
  st.on($('input'), 'input', (e) => {
    dial = +e.target.value;
    onGoal = 1;
  });
  st.on($('.bag'), 'click', () => $('.buy').scrollIntoView({ behavior: 'smooth', block: 'end' }));
  st.on($('.order'), 'click', (e) => {
    orders++;
    e.currentTarget.firstChild.textContent = orders > 1 ? `${orders} are yours. The kiln is warm.` : 'It is yours. We start blowing on Monday.';
    $('.bag').textContent = `Order (${orders})`;
  });
  st.loop((dt, time) => {
    const y = app.scrollTop;
    let x = 0;
    parts.forEach((s, i) => {
      const a = i ? parts[i - 1].offsetTop + parts[i - 1].offsetHeight : H,
        b = s.offsetTop + s.offsetHeight,
        e = y + H;
      if (i && e > a) x = i - 1 + clamp((e - a) / Math.max(1, b - a) / 0.8);
      s.classList.toggle('in', e > b - H * 0.3 && y < b - 60);
    });
    at = mix(at, x, 1 - Math.exp(-dt * 7));
    tint = tint.map((v, i) => mix(v, GLASS[pick][1][i], 1 - Math.exp(-dt * 6)));
    on = mix(on, onGoal, 1 - Math.exp(-dt * 11));
    app.style.setProperty('--t', at > 2.55 ? '#fff3dd' : '#12211d');
    if (y > $('.end').offsetTop) return;
    slow = mix(slow, dt, 0.05);
    if (slow > 0.026 && q > 0.45) ((q *= 0.85), (slow = 0.016), fit());
    const m = moment(at);
    if (m.i !== shown) {
      shown = m.i;
      gl?.picture('A1', word(DAY[m.i].word));
      gl?.picture('A2', word(DAY[m.i + 1].word));
    }
    m.glow *= on * mix(1, dial, ease(at - 4));
    if (W < 760) m.aim[1] -= 0.62 * ease(at - 4); // the order form needs the lower half
    gl?.draw({ t: time, ...send(m, { glass: tint, shift: 0 }) });
  });
  return st;
}
