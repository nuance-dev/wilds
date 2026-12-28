// The sun, the sky, the haze, the open sea and the film they are seen on. Plain text and numbers, no libraries:
// sea-worker.js draws its sea with these before the engine is here, and the engine goes on with the very same ones.
export const SUN = [-0.84, 0.38, 0.04], SUNCOL = [10.2, 6.0, 2.85], EXPOSURE = 1.42, FOV = 24, AIR = [[1, 1, 1], [1, 1, 1], [1, 1, 1]], EDGE = [1750, 4000], CLEAR = 0x9fb4b8;
export const tanAt = () => Math.tan((FOV * Math.PI) / 360);
/** how the air thickens, for an eye that is d away from what it looks at */
export const air = (d) => { const k = Math.max(0, Math.min(1, (d - 20) / 60)); return [30 + (d * .84 - 30) * k, .0068 + (Math.min(.0040, .56 / d) - .0068) * k]; };
export const SKY = /* glsl */`
vec3 skyCol(vec3 d){ float y=max(d.y,0.); float s=max(dot(d,uSunDir),0.); vec3 c=mix(vec3(1.02,.90,.74),vec3(.30,.50,.80),pow(y,.42)); c+=vec3(1.0,.62,.30)*pow(s,6.)*.55+vec3(1.,.8,.5)*pow(s,60.)*1.6; return c*1.0; }`;
// clouds nobody sees but by their shadow: how much of the sun reaches this point of the sea.
// When the god answers they close, and open again only over what it means: uPool holds those places, uGod.y how far, uGod.x how heavy the sky is, uGod.z how far the shade has come (god.js)
export const CLOUD = /* glsl */`uniform highp vec4 uPool[12]; uniform highp vec4 uGod;
float shut(float z){ return uGod.y*smoothstep(uGod.z+16.,uGod.z-16.,z); } // the shade comes over the water from where it sleeps
float ch(vec2 p){ vec3 q=fract(vec3(p.xyx)*.1031); q+=dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z); } float cn(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(ch(i),ch(i+vec2(1,0)),f.x),mix(ch(i+vec2(0,1)),ch(i+vec2(1,1)),f.x),f.y); }
float pool(vec2 p){ float b=0.; for(int i=0;i<12;i++){ vec4 q=uPool[i]; if(q.w>0.) b=max(b,q.w*smoothstep(1.45,.72,length(p-q.xy)/q.z)); } return b; }
float cloud(vec2 w){ vec2 p=vec2(w.x*.90+w.y*.42,w.y*1.15-w.x*.40)*.0155-uTime*vec2(.0052,.0016); float n=cn(p)*.58+cn(p*2.3+7.)*.27+cn(p*5.1+3.)*.15; float c=mix(1.,.30,smoothstep(.53,.68,n)); if(uGod.y>0.) c=mix(c,mix(.07,1.35,pool(w)),shut(w.y)); return c; }`;
export const HAZE = /* glsl */`vec3 fog(vec3 c,vec3 wp){ vec3 v=wp-uCam; float d=length(v); v/=d; float f=1.-exp(-pow(max(d-uHaze.x,0.)*uHaze.y,1.3)); f*=.96; float s=max(dot(v,uSunDir),0.); float w=v.x*uSunDir.x+v.z*uSunDir.z; return mix(c,mix(vec3(.62,.72,.78),vec3(1.60,1.08,.66),smoothstep(-.50,.80,w))+vec3(1.,.62,.30)*pow(s,3.)*.75,f)*mix(vec3(1.),vec3(.40,.47,.56)+vec3(.30,.20,.08)*smoothstep(-.3,1.,w),uGod.x*f); }
// under the closed clouds everything is dim, but not where the sun still falls
vec3 haze(vec3 c,vec3 wp){ return fog(uGod.y>0.?c*mix(1.,mix(.42,1.0,pool(wp.xz)),shut(wp.z)):c,wp); }`;
export const HEAVEN = /* glsl */`vec3 heaven(vec3 v){ float sy=max(v.y,0.); float ss=max(dot(v,uSunDir),0.); vec3 c=mix(vec3(1.10,1.02,.86),vec3(.26,.52,.84),pow(sy,.55))*1.15+vec3(1.,.62,.3)*pow(ss,5.)*.6; vec2 p=v.xz/(max(v.y,0.)+.16); float a=fbm(vec3(p*vec2(.9,2.6)+uTime*.004,1.))*.7+fbm(vec3(p*vec2(2.7,7.)+5.,uTime*.01))*.3; float k=smoothstep(.46,.78,a)*smoothstep(.02,.16,v.y); c=mix(c,vec3(1.35,1.18,1.0)+vec3(1.2,.7,.35)*pow(ss,6.),k*.55); vec3 h=haze(vec3(0),uCam+vec3(v.x,0.,v.z)*3000.); c=mix(h,c,smoothstep(-.01,.10,v.y)); if(uGod.x>0.){ vec2 q=vec2(atan(v.x,-v.z)*3.4,v.y*8.); float n=fbm(vec3(q+vec2(uTime*.008,0.),uTime*.012)),m=fbm(vec3(q+vec2(-.42+uTime*.008,.30),uTime*.012)); vec3 g=h*(.80+.9*(n-.4))+vec3(1.,.66,.36)*max(0.,n-m)*1.1; c=mix(c,mix(h,g,smoothstep(.0,.10,v.y)),uGod.x); } return c; }`;
export const SLOPE = /* glsl */`
vec2 wslope(vec2 p,float t,float fine){ vec2 s=vec2(0); float a=.030,f=1.1; vec2 d=vec2(.86,.5); for(int i=0;i<5;i++){ float ph=dot(p,d)*f+t*sqrt(f)*1.55+float(i)*1.7; s+=d*a*f*cos(ph+.8*sin(dot(p.yx,d)*f*.43+t*.3)); a*=.60; f*=1.73; d=mat2(.52,.854,-.854,.52)*d; } 
  if(fine>0.) s+=(texture(tNoise,p*.22+t*vec2(.021,.013)).rg+texture(tNoise,p.yx*.37-t*vec2(.017,.023)).gb-1.)*.34*fine; return s; }`;
// light gathering in the open sea where land is about to rise: tLight says where, uLight how much. c is what the bottom sends up
export const GATHER = /* glsl */ `uniform sampler2D tLight; uniform highp vec4 uLand; uniform float uLight;
vec3 gather(vec3 c,vec2 p){ if(uLight<=0.) return c; vec2 q=(p-uLand.xy)*uLand.zw; vec2 e=min(q,1.-q); if(min(e.x,e.y)<=0.) return c; float m=texture(tLight,q).r*smoothstep(0.,.06,min(e.x,e.y));
  vec3 n=texture(tNoise,p*.017+uTime*vec2(.0021,.0013)).rgb,n2=texture(tNoise,p.yx*.075-uTime*vec2(.0040,.0031)).rgb; float a=smoothstep(1.-uLight,1.55-uLight*.75,m*.8+(n.r-.5)*.55+(n2.g-.5)*.30+.12); a*=.80+.40*n2.r; return mix(c,vec3(.040,.52,.47),a*.85*smoothstep(0.,.5,m)); }`;
export const DEEPS = /* glsl */`const vec3 ABS=vec3(.62,.140,.085); const vec3 DEEP=vec3(.008,.046,.066);`;
export const AGX = /* glsl */`vec3 agx(vec3 c){ const mat3 A=mat3(.842479062253094,.0423282422610123,.0423756549057051,.0784335999999992,.878468636469772,.0784336,.0792237451477643,.0791661274605434,.879142973793104); const mat3 B=mat3(1.19687900512017,-.0528968517574562,-.0529716355144438,-.0980208811401368,1.15190312990417,-.0980434501171241,-.0990297440797205,-.0989611768448433,1.15107367264116); c=A*c; c=clamp(log2(max(c,1e-10)),-12.47393,4.026069); c=(c+12.47393)/16.5; vec3 x=c*c,y=x*x; c=15.5*y*x-40.14*y*c+31.96*y-6.868*x*c+.4298*x+.1191*c-.00232;
        float l=dot(c,vec3(.2126,.7152,.0722)); c=pow(max(c,0.),vec3(1.36,1.36,1.37)); l=dot(c,vec3(.2126,.7152,.0722)); c=l+(c-l)*1.24; return B*c; }`;
