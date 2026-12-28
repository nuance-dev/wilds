// The one light of the place, shared by everything that stands in it.
import * as THREE from 'three';
import { SUN, SUNCOL, HAZE, CLOUD } from './sky.js';
export { SKY } from './sky.js';
export const V3 = THREE.Vector3;
export const COLS = 12;                       // texels of state for each body
export const U = {                            // uniforms shared by reference
  tChar: { value: null }, uTime: { value: 0 }, uWind: { value: new THREE.Vector4(0.86, 0, 0.5, 0.6) },
  uSunDir: { value: new V3(...SUN).normalize() }, uSunCol: { value: new V3(...SUNCOL) },
  uSH: { value: Array.from({ length: 9 }, () => new V3()) },
  tShC: { value: null }, tShL: { value: null }, uShC: { value: new THREE.Matrix4() }, uShL: { value: new THREE.Matrix4() }, uShInfo: { value: new THREE.Vector4(1 / 2048, 10, 30, 0) },
  uCam: { value: new V3() }, uPix: { value: 0.001 }, uBias: { value: 0 }, tWood: { value: null }, tRock: { value: null }, tEnv: { value: null }, uHaze: { value: new THREE.Vector4(26, .0125, 1, 0) }, uShL2: { value: new THREE.Vector4(.06, .02, 0, 0) },
  tSink: { value: null }, tRise: { value: null }, uSink: { value: new THREE.Vector4(0, 0, 0, 0) }, tLight: { value: null }, uLand: { value: new THREE.Vector4() }, uPool: { value: Array.from({ length: 12 }, () => new THREE.Vector4()) }, uGod: { value: new THREE.Vector4() }, uLight: { value: 0 }, uStage: { value: new THREE.Vector4() }, tAwake: { value: null }, uAwake: { value: new THREE.Vector4() }, uHot: { value: new V3() }, // how far each island is still under the sea (opening.js)
};
// r: metres under. g: still wet, 0 to 1. b: rising, 0 to 1. Everything on an island keeps its own place and light; only where it is drawn goes down.
export const SINK = /* glsl */`uniform highp sampler2D tSink,tRise; uniform highp vec4 uSink; vec3 sunk(highp vec2 p){ if(uSink.z==0.) return vec3(0.); highp vec2 k=textureLod(tSink,(p-uSink.xy)*uSink.zw,0.).rg; return texelFetch(tRise,ivec2(int(k.x*255.+k.y*65280.+.5),0),0).rgb; }`;
export const sinks = (vs) => vs.replace(/gl_Position=projectionMatrix\*viewMatrix\*vec4\((\w+),1\.\)/, 'gl_Position=projectionMatrix*viewMatrix*vec4($1-vec3(0.,sunk($1.xz).r,0.),1.)').replace('void main()', SINK + ' void main()');
export const NOISE = /* glsl */`
float h11(float p){ p=fract(p*.1031); p*=p+33.33; p*=p+p; return fract(p); }
float h21(vec2 p){ vec3 q=fract(vec3(p.xyx)*.1031); q+=dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z); }
float h31(vec3 p){ p=fract(p*.1031); p+=dot(p,p.zyx+31.32); return fract((p.x+p.y)*p.z); }
float vn(vec3 x){ vec3 i=floor(x),f=fract(x); f=f*f*(3.-2.*f); return mix(mix(mix(h31(i),h31(i+vec3(1,0,0)),f.x),mix(h31(i+vec3(0,1,0)),h31(i+vec3(1,1,0)),f.x),f.y),mix(mix(h31(i+vec3(0,0,1)),h31(i+vec3(1,0,1)),f.x),mix(h31(i+vec3(0,1,1)),h31(i+vec3(1,1,1)),f.x),f.y),f.z); }
float fbm(vec3 p){ return vn(p)*.5+vn(p*2.03+7.1)*.27+vn(p*4.1+3.7)*.15+vn(p*8.3)*.08; }`;
export const LIGHT = /* glsl */`
uniform vec3 uSunDir,uSunCol,uCam; uniform float uBias; uniform vec3 uSH[9]; uniform highp sampler2D tShC,tShL; uniform mat4 uShC,uShL; uniform vec4 uShInfo,uShL2,uHaze; uniform float uTime;
vec3 irr(vec3 n){ return uHaze.z*max(n.z,0.)*vec3(.62,.74,.92)+max(vec3(0),uSH[0]+uSH[1]*n.y+uSH[2]*n.z+uSH[3]*n.x+uSH[4]*(n.x*n.y)+uSH[5]*(n.y*n.z)+uSH[6]*(3.*n.z*n.z-1.)+uSH[7]*(n.x*n.z)+uSH[8]*(n.x*n.x-n.y*n.y)); }
const vec2 VG[12]=vec2[12](vec2(.204,0),vec2(-.26,.239),vec2(.0427,-.4545),vec2(.333,.4247),vec2(-.6028,-.1067),vec2(.5712,-.3633),vec2(-.1903,.7118),vec2(-.3816,-.6924),vec2(.8159,.2478),vec2(-.8379,.3533),vec2(.3752,-.8707),vec2(.4043,.8923));
float ign(vec2 p){ return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715)))); }
// round the one you came to see no mountain takes the sun away
uniform vec4 uStage; float stage(vec2 p){ return uStage.w<=0.?0.:uStage.w*smoothstep(uStage.z*1.7,uStage.z*.7,length(p-uStage.xy)); }
// how much sun is left at wp behind the bodies: a contact-hardening penumbra; soft>0 lets some light seep through a coat
float shBodies(vec3 wp,float bias,float soft){
  vec3 q=(uShC*vec4(wp,1)).xyz*.5+.5; if(any(lessThan(q.xy,vec2(.002)))||any(greaterThan(q.xy,vec2(.998)))) return 1.;
  float a=ign(gl_FragCoord.xy)*6.283; mat2 R=mat2(cos(a),sin(a),-sin(a),cos(a)); float D=uShInfo.z,W=uShInfo.y; float z=min(q.z,1.)*D-bias; float bs=0.,bn=0.;
  for(int i=0;i<6;i++){ float d=texture(tShC,q.xy+R*VG[i*2]*(.095/W)).r*D; if(d<z){ bs+=d; bn+=1.; } }
  if(bn<.5) return 1.; float fill=.38*stage(wp.xz); float gap=z-bs/bn; float r=clamp(gap*.060+.006,.006,.20)/W; float s=0.;
  for(int i=0;i<8;i++){ float d=z-texture(tShC,q.xy+R*VG[i]*r).r*D; s+=soft>0.?exp(-max(d,0.)*soft):step(d,0.); } return mix(s/8.,1.,fill); }
${CLOUD}
float shLand(vec3 wp,float bias){ float on=stage(wp.xz); if(on>.99) return 1.; vec3 q=(uShL*vec4(wp,1)).xyz*.5+.5; if(any(lessThan(q.xy,vec2(.002)))||any(greaterThan(q.xy,vec2(.998)))) return mix(cloud(wp.xz),1.,on);
  float a=ign(gl_FragCoord.yx+3.)*6.283; mat2 R=mat2(cos(a),sin(a),-sin(a),cos(a)); float s=0.; for(int i=0;i<6;i++) s+=step((min(q.z,1.)-texture(tShL,q.xy+R*VG[i*2]*uShL2.x*1.4*uShL2.y).r)*uShInfo.w,bias+uShL2.x*1.3); return mix(s/6.*cloud(wp.xz),1.,on); }
${HAZE}`;
// how a body bends, sits, twists, sheds. p is in the body's own space
export const DEFORM = /* glsl */`
uniform highp sampler2D tChar; uniform vec4 uWind;
#define ST(k) texelFetch(tChar,ivec2(k,ci),0)
mat2 rot(float a){ float c=cos(a),s=sin(a); return mat2(c,s,-s,c); }
vec3 bodyDef(vec3 p,int ci){ vec4 a=ST(0),b=ST(1),c=ST(2),t=ST(9); float h=clamp(p.y/b.x,0.,1.3); float k=1.-h*.55; p.xz*=mix(1.,b.z,k); p.y*=b.y;
  p.xz=rot(t.x*h*h+c.z*sin(c.w-h*2.6)*(.25+h))*p.xz; vec2 L=c.xy*h; p.y-=dot(L,L)*p.y*.33+dot(L,p.xz)*.75; p.xz+=L*p.y*.62; p.xz=rot(-a.w)*p.xz; return p+a.xyz; }
vec3 bodyDir(vec3 d,int ci){ vec4 a=ST(0); d.xz=rot(-a.w)*d.xz; return d; }`;
export const COMMON_U = ['uSunDir', 'uSunCol', 'uCam', 'uSH', 'tShC', 'tShL', 'uShC', 'uShL', 'uShInfo', 'uTime', 'tChar', 'uWind', 'uPix', 'uBias', 'tWood', 'tRock', 'tEnv', 'uShL2', 'uHaze', 'tSink', 'tRise', 'uSink', 'tLight', 'uLand', 'uPool', 'uGod', 'uLight', 'uStage', 'tAwake', 'uAwake', 'uHot'];
export const pickU = (extra = {}) => { const o = {}; for (const k of COMMON_U) o[k] = U[k]; return Object.assign(o, extra); };

export function setAmbient(fn, bounce) { // project a radiance function on nine cosine-convolved harmonics
  const c = Array.from({ length: 9 }, () => [0, 0, 0]), n = 4000, g = Math.PI * (3 - Math.sqrt(5)), d = new V3();
  for (let i = 0; i < n; i++) { const y = 1 - 2 * (i + 0.5) / n, r = Math.sqrt(1 - y * y); d.set(Math.cos(i * g) * r, y, Math.sin(i * g) * r); const L = fn(d); const b = [1, d.y, d.z, d.x, d.x * d.y, d.y * d.z, 3 * d.z * d.z - 1, d.x * d.z, d.x * d.x - d.y * d.y]; for (let k = 0; k < 9; k++) for (let j = 0; j < 3; j++) c[k][j] += L[j] * b[k]; }
  const w = 4 * Math.PI / n, N = [0.282095 ** 2, ...Array(3).fill(0.488603 ** 2), 1.092548 ** 2, 1.092548 ** 2, 0.315392 ** 2, 1.092548 ** 2, 0.546274 ** 2], A = [1, 2 / 3, 2 / 3, 2 / 3, .25, .25, .25, .25, .25];
  c.forEach((v, k) => U.uSH.value[k].set(...v.map((x) => x * w * N[k] * A[k]))); // irradiance over pi
}
export function skyJS(d) { const y = Math.max(d.y, 0), s = Math.max(d.dot(U.uSunDir.value), 0), k = y ** 0.42, p6 = s ** 6 * 0.55, m = (a, b) => a + (b - a) * k; return [m(1.02, .30) + p6, m(.90, .50) + p6 * .62, m(.74, .80) + p6 * .30]; }

export class Shadow { // one sun depth map, fitted round what is looked at
  constructor(size, uni, mat) { this.size = size; this.rt = new THREE.WebGLRenderTarget(size, size, { depthBuffer: true, format: THREE.RedFormat, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter }); const dt = new THREE.DepthTexture(size, size, THREE.UnsignedIntType); dt.minFilter = dt.magFilter = THREE.NearestFilter; this.rt.depthTexture = dt; uni.value = dt; this.mat = mat; this.cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1); }
  // only the depth is kept: the colour is never read, so it need not leave the chip
  draw(r, scene) { const g = r.getContext(); r.setRenderTarget(this.rt); r.clear(); r.render(scene, this.cam); g.invalidateFramebuffer(g.FRAMEBUFFER, [g.COLOR_ATTACHMENT0]); }
  fit(c, w, depth) { const s = U.uSunDir.value, cam = this.cam; cam.left = cam.bottom = -w / 2; cam.right = cam.top = w / 2; cam.near = 0; cam.far = depth; cam.up.set(0, 1, 0); cam.position.set(0, 0, 0); cam.lookAt(-s.x, -s.y, -s.z); cam.updateMatrixWorld();
    const p = c.clone().applyMatrix4(cam.matrixWorld.clone().invert()), t = w / this.size; p.x = Math.round(p.x / t) * t; p.y = Math.round(p.y / t) * t; p.applyMatrix4(cam.matrixWorld); cam.position.copy(p).addScaledVector(s, depth / 2); cam.updateMatrixWorld(); cam.updateProjectionMatrix(); this.mat.value.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse); }
}
export const srgb = (hex) => { const c = new THREE.Color(hex); return [c.r, c.g, c.b]; };

// Shaders that will be needed whatever the world turns out to hold: [when, vertex, fragment, how]. ready.js asks for them at the very start, the lowest number first
export const KINDS = [], soon = (...k) => KINDS.push(k);
