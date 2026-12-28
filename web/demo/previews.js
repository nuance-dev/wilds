// Live pictures for the big stone of a project: one small shader each.
// They share one hidden WebGL canvas and are copied from it, so a picture costs one draw and no memory of its own.
const HEAD = /* glsl */ `
precision highp float; varying vec2 q; uniform float t; uniform float asp;
float h1(float n){return fract(sin(n*127.1)*43758.5453);} float h2(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){float a=.5,s=0.;for(int i=0;i<5;i++){s+=a*ns(p);p=mat2(1.6,1.2,-1.2,1.6)*p;a*=.5;}return s;}
mat2 rot(float a){float c=cos(a),s=sin(a);return mat2(c,-s,s,c);} float smin(float a,float b,float k){float h=max(k-abs(a-b),0.)/k;return min(a,b)-h*h*k*.25;}
vec3 hx(float r,float g,float b){return pow(vec3(r,g,b)/255.,vec3(2.2));}
float box(vec3 p,vec3 b){vec3 d=abs(p)-b;return length(max(d,0.))+min(max(d.x,max(d.y,d.z)),0.);}
`;
// A tiny ray marcher shared by the solid scenes: they define map(p) and shade(p, n, rd).
const MARCH = /* glsl */ `
vec3 nor(vec3 p){vec2 e=vec2(.002,0);return normalize(vec3(map(p+e.xyy)-map(p-e.xyy),map(p+e.yxy)-map(p-e.yxy),map(p+e.yyx)-map(p-e.yyx)));}
float shd(vec3 p,vec3 l){float r=1.,d=.04;for(int i=0;i<18;i++){float h=map(p+l*d);r=min(r,10.*h/d);d+=clamp(h,.03,.25);if(h<.001||d>4.)break;}return clamp(r,0.,1.);}
float ao(vec3 p,vec3 n){float o=0.,s=1.;for(int i=1;i<5;i++){float d=float(i)*.07;o+=(d-map(p+n*d))*s;s*=.6;}return clamp(1.-2.2*o,0.,1.);}
vec4 march(vec3 ro,vec3 rd,float far){float d=.02;for(int i=0;i<76;i++){float h=map(ro+rd*d);if(h<.0015*d||d>far)break;d+=h*.9;}return vec4(ro+rd*d,d);}
`;
const LOOKS = {
  map: /* glsl */ `
    vec3 scene(vec2 u){vec2 p=u*1.25+vec2(t*.012,3.);float g=fbm(p*1.1);float ry=.26*sin(p.x*2.1)+.1*sin(p.x*5.3)+3.;float rv=abs(p.y-ry);float h=g*.9+smoothstep(0.,.9,rv)*.55;float lvl=.42+.1*sin(t*.35);float e=.006;float hx2=fbm((p+vec2(e,0))*1.1)*.9-g*.9;float sh=clamp(.9-hx2*34.,.55,1.25);
      vec3 c=mix(hx(206.,216.,176.),hx(236.,226.,196.),smoothstep(.5,1.,h));c=mix(c,hx(250.,247.,238.),smoothstep(.95,1.3,h));c*=sh;float k=abs(fract(h*16.)-.5);c*=.88+.12*smoothstep(.0,.1,k);
      vec2 st=p*rot(.3);float rd=min(abs(fract(st.x*1.1)-.5),abs(fract(st.y*1.4)-.5));c=mix(c,vec3(1),smoothstep(.016,.01,rd));vec2 bl=floor(st*vec2(11.,14.));if(h2(bl)>.62&&rd>.05&&h<.86){vec2 f=fract(st*vec2(11.,14.));float b=step(.16,f.x)*step(.16,f.y)*step(f.x,.84)*step(f.y,.84);c=mix(c,hx(120.,112.,108.),b*.75);}
      float w=smoothstep(lvl+.004,lvl-.004,h);c=mix(c,mix(hx(120.,182.,214.),hx(24.,96.,150.),smoothstep(lvl,lvl-.24,h))*(1.+.08*sin(h*220.-t*2.)),w*.92);c=mix(c,hx(232.,69.,44.),smoothstep(.007,.003,abs(h-lvl)));return c;}`,
  shop:
    /* glsl */ `
    float map(vec3 p){float y=p.y;p.xz*=rot(t*.35);float r=length(p.xz);float sh=max(abs(length(vec2(r,0.))-(.72-.42*smoothstep(-.1,.85,y))-.0)-.012,abs(y-.4)-.42);sh=max(sh,-1.);float st=max(r-.022,abs(y+.45)-.55);float bs=length(vec2(max(r-.32,0.),max(abs(y+.96)-.02,0.)))-.02;float bl=length(p-vec3(0,.3,0))-.13;return min(min(min(sh*.7,st),bs),bl);}` +
    MARCH +
    /* glsl */ `
    vec3 scene(vec2 u){vec3 ro=vec3(0,.25,4.6),rd=normalize(vec3(u-vec2(0,.02),-3.4));vec4 h=march(ro,rd,11.);vec3 bg=hx(238.,200.,186.);bool fl=h.w>11.||map(h.xyz)>.02;if(fl){if(rd.y>-.01)return bg;float tp=(-1.-ro.y)/rd.y;h=vec4(ro+rd*tp,tp);}vec3 p=h.xyz,n=fl?vec3(0,1,0):nor(p),l=normalize(vec3(-.7,1.1,.8));float r=length(p.xz);vec3 a=bg;if(p.y>-.99){a=hx(205.,62.,42.);if(r<.06)a=hx(210.,212.,210.);if(length(p-vec3(0,.3,0))<.15)return hx(255.,240.,205.)*1.4;if(p.y<-.85)a=hx(48.,48.,52.);}
      float L=.5+.5*shd(p,l)*max(dot(n,l),0.);vec3 c=a*(max(dot(n,l),0.)*shd(p,l)*.75+.42*ao(p,n));if(p.y<=-.985){c=mix(a*(.62+.38*shd(p,l))*mix(.6,1.,ao(p,n)),bg,smoothstep(2.,7.,h.w-2.));c+=hx(255.,220.,160.)*.35*exp(-r*r*2.);}else if(p.y<.85&&r<.8)c+=hx(255.,170.,90.)*.18;return c+pow(max(dot(reflect(rd,n),l),0.),50.)*.2*step(-.98,p.y);}`,
  sky: /* glsl */ `
    vec3 scene(vec2 u){vec3 c=hx(5.,7.,16.);vec2 p=u*rot(.5);p.y*=2.1;p*=rot(-t*.05);float r=length(p),a=atan(p.y,p.x);float arm=.5+.5*cos(2.*a+7.*log(r+.05));float n=fbm(p*3.+4.);float d=exp(-r*2.3);c+=hx(150.,170.,255.)*arm*d*n*2.6;c+=hx(255.,190.,130.)*exp(-r*7.)*1.6;c+=hx(230.,90.,110.)*pow(arm,4.)*d*smoothstep(.5,.8,fbm(p*6.))*1.2;c*=1.-.6*smoothstep(.45,.75,fbm(p*4.-3.))*d*2.*step(.1,r);
      for(int k=0;k<3;k++){vec2 g=u*(14.+float(k)*11.);vec2 i=floor(g),f=fract(g)-.5;float s=h2(i+float(k)*7.);vec2 o=(vec2(h2(i+3.),h2(i+9.))-.5)*.7;float st=step(.78,s)*smoothstep(.09*(s-.7)*3.,0.,length(f-o));c+=mix(hx(255.,220.,180.),hx(190.,210.,255.),h2(i+1.))*st*(.6+.4*sin(t*2.+s*60.));}
      vec2 m=vec2(-.9+mod(t*.05,1.8),.55-mod(t*.05,1.8)*.2);float b=max(abs(u.x-m.x),abs(u.y-m.y));c=mix(c,hx(255.,170.,70.),smoothstep(.006,.002,abs(b-.07))*step(.03,min(abs(u.x-m.x),abs(u.y-m.y))));c+=smoothstep(.012,0.,length(u-m));return c;}`,
  fields: /* glsl */ `
    vec3 scene(vec2 u){vec3 ro=vec3(t*.25,1.7,0),rd=normalize(vec3(u.x,u.y-.75,-1.7));vec3 sk=mix(hx(248.,226.,176.),hx(120.,170.,200.),smoothstep(0.,.5,rd.y));if(rd.y>-.02)return mix(sk,vec3(1),smoothstep(.5,.8,fbm(rd.xz/(rd.y+.15)*.8+t*.02))*.6);
      float d=-ro.y/rd.y;vec3 p=ro+rd*d;vec2 g=p.xz*rot(.35)*.55;vec2 i=floor(g),f=fract(g);float k=h2(i);vec3 c=k<.35?hx(226.,184.,74.):k<.6?hx(132.,154.,74.):k<.8?hx(206.,150.,58.):hx(92.,128.,70.);float w=sin((k<.5?f.x:f.y)*70.);c*=1.+.13*w*exp(-d*.25);c*=.86+.3*fbm(p.xz*7.);float gust=fbm(p.xz*.9+vec2(-t*.35,0));c*=.8+.45*gust;float ed=min(min(f.x,1.-f.x),min(f.y,1.-f.y));c=mix(hx(108.,96.,60.),c,smoothstep(.0,.035,ed));c*=mix(.55,1.,smoothstep(.42,.55,fbm(p.xz*.35+vec2(t*.07,2.))));return mix(c,sk,1.-exp(-d*.045));}`,
  music: /* glsl */ `
    vec3 scene(vec2 u){vec3 c=hx(120.,24.,42.);float r=length(u);for(int i=0;i<13;i++){float f=float(i);float R=.12+f*.085;float a=atan(u.y,u.x);float w=.028*sin(a*(3.+mod(f,4.))+t*(1.+.2*f)+f)*sin(t*1.7+f*.6);float d=abs(r-R-w)-.022;vec3 k=mod(f,3.)<.5?hx(246.,222.,196.):mod(f,3.)<1.5?hx(226.,96.,64.):hx(52.,14.,26.);float sh=smoothstep(.05,0.,abs(r-R-w-.012)-.022);c=mix(c,c*.6,sh*.6);c=mix(c,k*(.9+.25*sin(a+2.)),smoothstep(.005,0.,d));}return c;}`,
  blocks: /* glsl */ `
    vec3 scene(vec2 u){vec3 c=hx(236.,234.,226.);float lane=floor((u.y+1.)*4.5);float y=fract((u.y+1.)*4.5)-.5;float sp=.12+.2*h1(lane+3.);float x=u.x+t*sp+lane*3.;float w=.0;float i=floor(x*2.2);float f=fract(x*2.2);float L=.35+.55*h2(vec2(i,lane));float done=smoothstep(.0,.05,.35-u.x+.4*sin(lane*2.));vec3 k=h2(vec2(i,lane+9.))>.86?hx(217.,120.,58.):h2(vec2(i,lane+5.))>.5?hx(52.,55.,61.):hx(126.,140.,146.);k=mix(hx(198.,198.,190.),k,done);vec2 d=abs(vec2((f-L*.5)/2.2,y/4.5))-vec2(L*.5/2.2-.03,.062);float b=length(max(d,0.))-.018;c=mix(c,hx(206.,203.,192.),smoothstep(.03,0.,b-.004)*.5);c=mix(c,k,smoothstep(.004,0.,b));float s=.35+.4*sin(lane*2.);c=mix(c,hx(217.,84.,48.),smoothstep(.006,.003,abs(u.x-s))*step(abs(y),.46));return c;}`,
  fruit:
    /* glsl */ `
    vec3 C(int i){return i==0?vec3(-.42,.16,.1):i==1?vec3(.3,.2,.28):i==2?vec3(.02,.15,-.42):i==3?vec3(-.08,.62,.02):vec3(.52,.16,-.24);}
    float map(vec3 p){p.xz*=rot(t*.12);float d=1e3;for(int i=0;i<5;i++){vec3 k=p-C(i);float a=float(i)*2.1;k.xz*=rot(a);k.xy*=rot(.5*sin(a*3.));d=min(d,length(k*vec3(.8,1.,1.))-.33-.05*smoothstep(.28,.44,abs(k.x)));}float r=length(p.xz);float b=abs(length(vec3(p.x,p.y-1.05,p.z))-1.32)-.02;b=max(b,p.y-.16);return min(d*.85,b);}` +
    MARCH +
    /* glsl */ `
    vec3 scene(vec2 u){vec3 ro=vec3(0,2.1,4.2),f=normalize(vec3(0,.18,0)-ro),r=vec3(1,0,0),v=cross(r,f);vec3 rd=normalize(f*3.+r*u.x+v*u.y);vec4 h=march(ro,rd,12.);bool fl=map(h.xyz)>.02||h.w>12.;if(fl)h=vec4(ro+rd*((-.28-ro.y)/rd.y),1.);vec3 p=h.xyz,n=fl?vec3(0,1,0):nor(p),l=normalize(vec3(-.8,.9,.35));vec3 q2=p;q2.xz*=rot(t*.12);vec3 a=hx(36.,92.,104.);float g=.0;float m=1e3;for(int i=0;i<5;i++)m=min(m,length(q2-C(i)));if(p.y<-.27)a=hx(36.,92.,104.);else if(abs(length(p-vec3(0,1.05,0))-1.32)>.035||p.y>.17){a=hx(247.,196.,38.)*(.92+.16*ns(p.xy*60.));g=.35;}else{a=hx(244.,240.,230.);g=.2;}
      float s=shd(p,l);vec3 c=a*(max(dot(n,l),0.)*s*1.2*hx(255.,240.,214.)+.38*ao(p,n)*hx(200.,220.,240.));return c+g*pow(max(dot(reflect(rd,n),l),0.),26.)*s;}`,
  pages: /* glsl */ `
    vec3 scene(vec2 u){vec3 c=mix(hx(92.,74.,60.),hx(128.,104.,84.),q.y);for(int i=0;i<7;i++){float f=float(i);float k=fract(t*.09+f/7.);float z=k;vec2 p=u-vec2((f-3.)*.16+.3*sin(f*2.),mix(1.9,-.05+.03*f,smoothstep(0.,.45,z)));p*=rot((h1(f)-.5)*.3+(1.-smoothstep(0.,.5,z))*.4);float o=1.-smoothstep(.94,1.,z);vec2 d=abs(p)-vec2(.52,.7);float b=max(d.x,d.y);c=mix(c,c*.45,smoothstep(.09,0.,max(abs(p.x-.03)-.52,abs(p.y+.04)-.7))*.6*o);if(b<0.){vec3 w=hx(250.,248.,240.);float y=(p.y+.62)*17.;float ln=floor(y);float L=.42*(h1(ln+f*9.)*.35+.65);if(ln>0.&&ln<19.&&abs(fract(y)-.5)<.2&&p.x>-.42&&p.x<-.42+2.*L)w=hx(150.,146.,140.);if(ln>19.&&ln<21.&&p.x>-.42&&p.x<.1)w=hx(40.,40.,42.);if((ln==9.||ln==8.)&&p.x>-.44&&p.x<-.44+.9*smoothstep(.4,.8,z))w*=hx(255.,226.,90.);c=mix(c,w,o);}}return c;}`,
  // sheets running over rollers, printed as they pass
  press: /* glsl */ `
    float ink(vec2 p){vec2 c=floor(p*vec2(1.,1.));p=fract(p);float k=0.;if(p.y>.86&&p.y<.93&&p.x>.12&&p.x<.88)k=.9*step(.3,ns(vec2(p.x*34.,c.y)));
      if(p.y>.52&&p.y<.82&&p.x>.1&&p.x<.6)k=.35+.5*fbm(p*9.+c*7.);float col=floor(p.x*3.3);if(p.y<.48||(p.x>.63&&p.y<.82)){float l=fract(p.y*26.);k=.5*step(.35,l)*step(.06,fract(p.x*3.3))*step(fract(p.x*3.3),.7+.28*h2(vec2(floor(p.y*26.),col)));}
      return k*step(.06,p.x)*step(p.x,.94)*step(.05,p.y);}
    vec3 scene(vec2 u){vec3 c=mix(hx(22.,27.,30.),hx(52.,60.,62.),smoothstep(-1.,1.,u.y+u.x*.3));
      for(int i=0;i<4;i++){float f=float(i),y0=1.05-f*.62;float bend=.16*sin(u.x*1.7+f*2.1);float y=u.y-y0-bend;float w=.25;float s=smoothstep(.006,0.,abs(y)-w);c=mix(c,c*.45,smoothstep(.12,0.,abs(y+.05)-w)*.7);
        float v=(y+w)/(2.*w);float x=u.x*(mod(f,2.)<.5?1.:-1.)*1.45+t*.55+f*.7;vec3 p=hx(247.,242.,228.)*(.62+.45*sin(v*2.6+.25)+.07*cos(u.x*1.7+f*2.1));p=mix(p,hx(30.,28.,28.),ink(vec2(x,v)));if(f==1.)p=mix(p,p*hx(255.,190.,170.),.25);c=mix(c,p,s);}
      for(int i=0;i<3;i++){float x=float(i)*1.5-1.5+.2;float d=abs(u.x-x)-.075;float r=(u.x-x)/.075;c=mix(c,c*.4,smoothstep(.06,0.,abs(u.x-x-.05)-.075)*.6);c=mix(c,hx(168.,176.,178.)*(.35+.75*pow(max(1.-abs(r+.35),0.),2.))+.05,smoothstep(.004,0.,d));}
      return c;}`,
  // a loaf turning in the light of the oven
  bread:
    /* glsl */ `
    float map(vec3 p){p.y-=.12;p.xz*=rot(t*.16);vec3 q=p/vec3(1.18,.62,.78);float d=(length(q)-1.)*.6;d=max(d,-p.y-.42);float cut=1e3;for(int i=0;i<4;i++){float f=float(i)-1.5;vec3 e=p-vec3(f*.42,.62-abs(f)*.06,0.);e.xz*=rot(.55);cut=min(cut,length(e*vec3(1.,1.15,.2))-.075);}d=max(d,-cut);return d-.012*fbm(p.xz*7.+p.y*5.);}` +
    MARCH +
    /* glsl */ `
    vec3 scene(vec2 u){vec3 ro=vec3(0,1.35,4.4),f=normalize(vec3(0,.02,0)-ro),r=vec3(1,0,0),v=cross(r,f);vec3 rd=normalize(f*3.+r*u.x+v*u.y);vec4 h=march(ro,rd,9.);bool fl=map(h.xyz)>.02||h.w>9.;if(fl)h=vec4(ro+rd*((-.3-ro.y)/rd.y),1.);vec3 p=h.xyz,n=fl?vec3(0,1,0):nor(p),l=normalize(vec3(-.9,.75,.25));vec3 a;
      vec3 k=p;k.xz*=rot(t*.16);if(fl){a=hx(196.,64.,40.);a=mix(a,hx(250.,236.,214.),smoothstep(.62,.9,fbm(p.xz*5.+3.))*.55*smoothstep(2.4,.9,length(p.xz)));}else{float top=smoothstep(-.3,.75,k.y);a=mix(hx(226.,160.,88.),hx(142.,66.,24.),top*(.55+.6*fbm(k.xz*4.)));a=mix(a,hx(252.,232.,200.),smoothstep(.55,.8,fbm(k.xz*vec2(3.,11.)+9.))*top*.8);float c=1e3;for(int i=0;i<4;i++){float q=float(i)-1.5;vec3 e=k-vec3(q*.42,.74-abs(q)*.06,0.);e.xz*=rot(.55);c=min(c,length(e*vec3(1.,1.15,.2))-.1);}a=mix(a,hx(248.,214.,150.),smoothstep(.05,-.02,c));}
      float s=shd(p,l);vec3 c=a*(max(dot(n,l),0.)*s*1.35*hx(255.,226.,186.)+.36*ao(p,n)*hx(255.,190.,170.));return c;}`,
};

let gl = null,
  cv = null;
const ready = {};
function open() {
  if (gl !== null) return gl;
  cv = document.createElement('canvas');
  gl = cv.getContext('webgl', { antialias: false, alpha: false, preserveDrawingBuffer: true, powerPreference: 'low-power' }) || false;
  if (!gl) return gl;
  gl.getExtension('KHR_parallel_shader_compile');
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  return gl;
}
// a program is asked for once and picked up when the driver has it, so that nothing ever waits
function program(name) {
  const P = (ready[name] ||= (() => {
    const p = gl.createProgram();
    for (const [type, src] of [
      [gl.VERTEX_SHADER, 'attribute vec2 at; varying vec2 q; void main(){q=at*.5+.5;gl_Position=vec4(at,0.,1.);}'],
      [
        gl.FRAGMENT_SHADER,
        HEAD + LOOKS[name] + '\nvoid main(){vec2 u=(q*2.-1.)*vec2(asp,1.);gl_FragColor=vec4(pow(clamp(scene(u),0.,1.),vec3(1./2.2)),1.);}',
      ],
    ]) {
      const s = gl.createShader(type);
      gl.shaderSource(s, src);
      gl.compileShader(s);
      gl.attachShader(p, s);
    }
    gl.bindAttribLocation(p, 0, 'at');
    gl.linkProgram(p);
    return { p, asked: performance.now(), ok: false };
  })());
  if (P.ok || P.bad) return P;
  const done = 0x91b1; // COMPLETION_STATUS_KHR
  if (gl.getExtension('KHR_parallel_shader_compile') && !gl.getProgramParameter(P.p, done)) return P;
  P.ok = gl.getProgramParameter(P.p, gl.LINK_STATUS);
  P.bad = !P.ok;
  P.t = gl.getUniformLocation(P.p, 't');
  P.asp = gl.getUniformLocation(P.p, 'asp');
  return P;
}
// the canvas with the picture on it, or null while it is not ready (or never will be)
export function look(name, w, h, t) {
  if (!LOOKS[name] || typeof document === 'undefined' || !open() || gl.isContextLost()) return null;
  const P = program(name);
  if (!P.ok) return null;
  const k = Math.min(1, 720 / w),
    W = Math.max(1, Math.round(w * k)),
    H = Math.max(1, Math.round(h * k));
  if (cv.width !== W || cv.height !== H) Object.assign(cv, { width: W, height: H });
  gl.viewport(0, 0, W, H);
  gl.useProgram(P.p);
  gl.uniform1f(P.t, t % 3600);
  gl.uniform1f(P.asp, W / H);
  gl.drawArrays(gl.TRIANGLES, 0, 3);
  return cv;
}
