// The lens and the film: a shallow focus up close, a little glare, a soft shoulder.
// The world is drawn at whatever sharpness the machine can bear, and the film is laid over it at the full sharpness of the glass.
// While the eye rests, every frame is drawn a fraction of a pixel aside and they add up, so a resting picture is always sharp.
//
//   post.size(W, H, q)   the glass, and how much of its sharpness the world gets
//   post.world(scene, cam, way)   draws the world, way being how far the picture moved since the last frame
//   post.run(time)       and the film over it
import * as THREE from 'three';
import { AGX, EXPOSURE } from './sky.js';

const VS = `out vec2 v; void main(){ v=uv; gl_Position=vec4(position.xy,0.,1.); }`,
  GRAIN = `float gr=fract(sin(dot(gl_FragCoord.xy+seed,vec2(12.9898,78.233)))*43758.5453)-.5; a+=gr*.016*(1.-a*.6);`;
const DOWN = `uniform sampler2D t; uniform vec2 px; uniform float thr; void main(){ vec4 s=vec4(0); float w=0.; for(int i=0;i<4;i++){ vec2 q=vec2(i&1,i>>1)*2.-1.; vec4 c=texture(t,v+q*px); if(!(c.r+c.g+c.b<1e5)) c=vec4(0); c.rgb=clamp(c.rgb,0.,24.); float k=1./(1.+max(c.r,max(c.g,c.b))*thr); s+=c*k; w+=k; } o=s/w; }`,
  BLUR = `uniform sampler2D t; uniform vec2 d; void main(){ vec4 c=texture(t,v)*.227; c+=(texture(t,v+d*1.385)+texture(t,v-d*1.385))*.316; c+=(texture(t,v+d*3.23)+texture(t,v-d*3.23))*.0703; o=c; }`,
  GLARE = `uniform sampler2D b0,b1,b2,b3; void main(){ o=vec4(texture(b0,v).rgb*.35+texture(b1,v).rgb*.3+texture(b2,v).rgb*.2+texture(b3,v).rgb*.15,1.); }`,
  FILM = `uniform sampler2D t,h,b0; uniform vec2 px; uniform vec4 fo; uniform float seed,exposure,wall;
      float coc(float z){ return clamp(max(abs(z-fo.x)-fo.w,0.)/max(z,.1)*fo.y,0.,1.); }
      ${AGX}
      void main(){ vec4 c=texture(t,v); if(!(c.r+c.g+c.b<1e5)){ c=vec4(0,0,0,fo.x); float n=0.; vec3 s=vec3(0); for(int i=0;i<4;i++){ vec4 g=texture(t,v+px*1.0*vec2(i<2?float(i*2-1):0.,i<2?0.:float(i*2-5))); if(g.r+g.g+g.b<1e5){ s+=g.rgb; c.a=g.a; n+=1.; } } if(n>0.) c.rgb=s/n; } float k=coc(c.a); vec3 col=c.rgb; if(fo.y>0.){ float R=k*fo.z; vec4 s=vec4(0); float w=0.; float an=fract(52.98*fract(dot(gl_FragCoord.xy,vec2(.0671,.00584))))*6.283; 
          for(int i=0;i<20;i++){ float f=sqrt((float(i)+.5)/20.); float a=float(i)*2.39996+an; vec2 q=vec2(cos(a),sin(a))*f*fo.z; vec4 g=texture(h,v+q*px); float kk=coc(g.a); float ok=smoothstep(f-.25,f+.05,g.a>c.a?min(kk,k):kk); s+=vec4(min(g.rgb,vec3(12.)),1.)*ok; w+=ok; } if(w>0.) { float m=clamp(w/20.*3.,0.,1.); m=max(m*smoothstep(.02,.12,w/20.),smoothstep(.05,.2,k)); col=mix(col,s.rgb/w,m*step(.5,w)); } }
        col=mix(col,texture(b0,v).rgb,.075*(1.-wall*.9)); vec2 q=v-.5; col*=(1.-dot(q,q)*.38*(1.-wall))*mix(1.,.50,wall*smoothstep(.1,.6,k)); col*=exposure; vec3 a=agx(col); GRAIN o=vec4(a,1.); }`,
  // from the world's pixels to those of the glass: a cubic that keeps edges, held between the darkest and lightest around it
  LIFT = `uniform highp sampler2D t,was; uniform vec2 lo,aside,slip; uniform float mixin,seed;
      vec3 cubic(vec3 x){ x=abs(x); return mix(((1.5*x-2.5)*x)*x+1.,((-.5*x+2.5)*x-4.)*x+2.,step(1.,x)); }
      void main(){ vec2 p=v*lo+aside,c=floor(p),f=p-c-.5; ivec2 i=ivec2(c),top=ivec2(lo)-1; vec3 wx=cubic(vec3(-1.,0.,1.)-f.x),wy=cubic(vec3(-1.,0.,1.)-f.y),s=vec3(0),l=vec3(9),h=vec3(-9);
        for(int y=0;y<3;y++) for(int x=0;x<3;x++){ vec3 q=texelFetch(t,clamp(i+ivec2(x,y)-1,ivec2(0),top),0).rgb; s+=q*wx[x]*wy[y]; l=min(l,q); h=max(h,q); }
        vec3 a=clamp(s/((wx.x+wx.y+wx.z)*(wy.x+wy.y+wy.z)),l,h);`,
  // the picture so far, moved along with the glass, and today's frame on top. What no longer fits between its neighbours is forgotten
  STAY = `vec2 b=v-slip,size=vec2(textureSize(was,0)); vec3 old;
        if(dot(abs(slip)*size,vec2(1))<.01) old=texelFetch(was,ivec2(gl_FragCoord.xy),0).rgb;
        else { vec2 g=b*size,tc=floor(g-.5)+.5,q=g-tc,w0=q*(-.5+q*(1.-.5*q)),w1=1.+q*q*(-2.5+1.5*q),w2=q*(.5+q*(2.-1.5*q)),w3=q*q*(-.5+.5*q),w12=w1+w2,p0=(tc-1.)/size,p3=(tc+2.)/size,p12=(tc+w2/w12)/size;
          old=texture(was,p12).rgb*w12.x*w12.y+texture(was,vec2(p0.x,p12.y)).rgb*w0.x*w12.y+texture(was,vec2(p3.x,p12.y)).rgb*w3.x*w12.y+texture(was,vec2(p12.x,p0.y)).rgb*w12.x*w0.y+texture(was,vec2(p12.x,p3.y)).rgb*w12.x*w3.y;
          old/=w12.x*w12.y+w0.x*w12.y+w3.x*w12.y+w12.x*w0.y+w12.x*w3.y; }
        vec3 e=(h-l)*.12+.004,z=abs(a-old)/(h-l+.03); old=clamp(old,l-e,h+e); bool off=any(lessThan(b,vec2(0)))||any(greaterThan(b,vec2(1))); float k=mixin>=1.||off?1.:clamp(mixin*mix(.25,1.7,exp(-5.*dot(f,f))),0.,1.); k=max(k,.65*smoothstep(.22,.7,max(z.r,max(z.g,z.b)))); // whoever moves is drawn as they are now
        a=mix(old,a,k)+(fract(sin(dot(gl_FragCoord.xy+seed,vec2(12.9898,78.233)))*43758.5453)-.5)/1023.; o=vec4(a,1.); }`,
  OVER = `uniform highp sampler2D t; uniform float seed,edge; void main(){ ivec2 i=ivec2(gl_FragCoord.xy),m=textureSize(t,0)-1; vec3 a=texelFetch(t,i,0).rgb,n=texelFetch(t,min(i+ivec2(0,1),m),0).rgb,s=texelFetch(t,max(i-ivec2(0,1),0),0).rgb,e=texelFetch(t,min(i+ivec2(1,0),m),0).rgb,w=texelFetch(t,max(i-ivec2(1,0),0),0).rgb;
      a=clamp(a+(a-(n+s+e+w)*.25)*edge,min(a,min(min(n,s),min(e,w))),max(a,max(max(n,s),max(e,w)))); ${GRAIN} o=vec4(a,1.); }`;
// two numbers that never fall on a line: where in the pixel a frame is drawn
const spot = (i, b) => {
  let f = 1,
    r = 0;
  for (; i > 0; i = Math.floor(i / b)) r += (i % b) * (f /= b);
  return r - 0.5;
};
const LIGHT = { type: THREE.HalfFloatType, format: THREE.RGBFormat, internalFormat: 'R11F_G11F_B10F' }, // four bytes instead of eight, for light alone
  FINE = { type: 'UNSIGNED_INT_2_10_10_10_REV', internalFormat: 'RGB10_A2', depthBuffer: false };

export class Post {
  // samples: of an edge, in every frame. Two are enough where pixels are small, since a resting picture adds up
  constructor(r, samples = 4) {
    this.r = r;
    this.gl = r.getContext();
    const T = { type: THREE.HalfFloatType, depthBuffer: false },
      L = { ...LIGHT, depthBuffer: false },
      make = (o) => new THREE.WebGLRenderTarget(4, 4, o),
      world = (o) => make({ ...o, samples, resolveDepthBuffer: false });
    // how far away things are travels beside their light, and only the lens needs it: from further up there is no lens
    const fits = [...(this.gl.getInternalformatParameter(this.gl.RENDERBUFFER, this.gl.R11F_G11F_B10F, this.gl.SAMPLES) || [])].includes(samples);
    this.worlds = { near: world({ type: THREE.HalfFloatType }), far: world(fits ? LIGHT : { type: THREE.HalfFloatType }) };
    this.targets = [this.worlds.near, this.worlds.far];
    this.hdr = this.worlds.far;
    this.half = make(T);
    this.b = [0, 1, 2, 3].map(() => [make(L), make(L)]);
    this.tone = make(FINE);
    this.kept = [make(FINE), make(FINE)];
    this.tone.texture.minFilter = this.tone.texture.magFilter = THREE.NearestFilter;
    this.n = 0; // frames that have added up
    this.idle = 0;
    this.aside = new THREE.Vector2();
    this.W = this.H = this.w = this.h = 4;
    this.q = 1;
    this.scene = new THREE.Scene();
    this.cam = new THREE.Camera();
    this.quad = new THREE.Mesh(new THREE.BufferGeometry());
    // one triangle over everything: no seam down the middle
    this.quad.geometry.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3));
    this.quad.geometry.setAttribute('uv', new THREE.BufferAttribute(new Float32Array([0, 0, 2, 0, 0, 2]), 2));
    this.quad.frustumCulled = false;
    this.scene.add(this.quad);
    const M = (f, u) => {
      const uniforms = {};
      for (const k of u.split(' ')) uniforms[k] = { value: null };
      return new THREE.ShaderMaterial({
        glslVersion: THREE.GLSL3,
        vertexShader: VS,
        fragmentShader: 'in vec2 v; layout(location=0) out vec4 o; ' + f,
        uniforms,
        depthTest: false,
        depthWrite: false,
      });
    };
    this.focus = { value: new THREE.Vector4(10, 0, 0, 0) }; // distance, strength, 1/f
    this.down = M(DOWN, 't px thr');
    this.blur = M(BLUR, 't d');
    this.glare = M(GLARE, 'b0 b1 b2 b3');
    this.film = M(FILM.replace('GRAIN', GRAIN), 't h b0 px seed exposure wall');
    this.fine = M(FILM.replace('GRAIN', ''), 't h b0 px seed exposure wall');
    this.wall = { value: 0 };
    this.lift = M(LIFT + GRAIN + 'o=vec4(a,1.); }', 't lo aside seed');
    this.stay = M(LIFT + STAY, 't was lo aside slip mixin seed');
    this.over = M(OVER, 't seed edge');
    for (const m of [this.film, this.fine])
      Object.assign(m.uniforms, { wall: this.wall, fo: this.focus, px: { value: new THREE.Vector2() }, exposure: { value: EXPOSURE } });
    for (const m of [this.lift, this.stay])
      Object.assign(m.uniforms, { slip: { value: new THREE.Vector2() }, lo: { value: new THREE.Vector2() }, aside: { value: this.aside } });
    this.none = new THREE.ShaderMaterial({
      vertexShader: 'void main(){ gl_Position=vec4(2.,2.,2.,1.); }',
      fragmentShader: 'void main(){ gl_FragColor=vec4(0.); }',
      transparent: true,
      depthTest: false,
      depthWrite: false,
    });
    this.down.uniforms.px.value = new THREE.Vector2();
    this.blur.uniforms.d.value = new THREE.Vector2();
  }
  size(W, H, q = 1) {
    const w = Math.max(4, Math.round(W * q)),
      h = Math.max(4, Math.round(H * q));
    if (W !== this.W || H !== this.H) this.n = 0;
    Object.assign(this, { W, H, w, h, soft: w < W || h < H });
    this.hdr.setSize(w, h);
    this.half.setSize(w >> 1, h >> 1);
    let a = w >> 1,
      c = h >> 1;
    for (const p of this.b) {
      a = Math.max(2, a >> 1);
      c = Math.max(2, c >> 1);
      p.forEach((x) => x.setSize(a, c));
    }
  }
  open() {
    const { near, far } = this.worlds,
      to = this.focus.value.y > 0 ? near : far,
      other = to === near ? far : near;
    // the one that is not wanted gives its memory back after a while
    if (to !== this.hdr) this.idle = 0;
    else if (++this.idle === 300) other.dispose();
    this.hdr = to;
    to.setSize(this.w, this.h);
    return to;
  }
  moved({ px, x, y }) {
    this.speed = px;
    this.stay.uniforms.slip.value.set(x, y);
    if (!(px < 0.6)) this.n = 0;
    const a = this.n > 0 ? Math.max(0, 1 - px * 1.5) : 0,
      i = (this.n % 16) + 1;
    this.aside.set(spot(i, 2) * a, spot(i, 3) * a);
  }
  // way: how far the picture moved since the last frame: x and y of the glass, and px that differ from that. null: a picture taken on its own
  world(scene, cam, way) {
    const { r, gl } = this,
      e = cam.projectionMatrix.elements,
      [x, y] = [e[8], e[9]],
      draw = (to) => {
        r.setRenderTarget(to);
        r.setClearColor(0x9fb4b8, 1);
        r.clear();
        r.render(scene, cam);
        // the samples have become a picture: they need not be written out
        r.state.bindFramebuffer(gl.DRAW_FRAMEBUFFER, r.properties.get(to).__webglMultisampledFramebuffer);
        gl.invalidateFramebuffer(gl.DRAW_FRAMEBUFFER, [gl.COLOR_ATTACHMENT0]);
      };
    this.moved(way || { px: 9, x: 0, y: 0 });
    const to = this.open();
    e[8] -= (2 * this.aside.x) / this.w;
    e[9] -= (2 * this.aside.y) / this.h;
    draw(to);
    e[8] = x;
    e[9] = y;
  }
  // something that is drawn last and shows nothing. by then depth has done its work, and a tiled chip need not write it out
  last(scene) {
    const { gl } = this,
      end = new THREE.Mesh(this.quad.geometry, this.none);
    end.userData.ord = 99;
    end.frustumCulled = false;
    end.onAfterRender = () => gl.invalidateFramebuffer(gl.DRAW_FRAMEBUFFER, [gl.DEPTH_ATTACHMENT]);
    scene.add(end);
  }
  pass(m, to, u) {
    for (const k in u) m.uniforms[k].value = u[k];
    this.quad.material = m;
    this.r.setRenderTarget(to);
    this.r.render(this.scene, this.cam);
  }
  run(t) {
    const { b, down, blur, half } = this,
      seed = ((t * 60) | 0) % 97,
      shrink = (from, w, h, to, thr) => {
        down.uniforms.px.value.set(0.5 / w, 0.5 / h);
        this.pass(down, to, { t: from.texture, thr });
      };
    shrink(this.hdr, this.w, this.h, half, 0.1);
    let src = half;
    for (const [a, c] of b) {
      shrink(src, src.width, src.height, a, 0.5);
      blur.uniforms.d.value.set(1 / a.width, 0);
      this.pass(blur, c, { t: a.texture });
      blur.uniforms.d.value.set(0, 1 / a.height);
      this.pass(blur, a, { t: c.texture });
      src = a;
    }
    this.pass(this.glare, b[0][1], { b0: b[0][0].texture, b1: b[1][0].texture, b2: b[2][0].texture, b3: b[3][0].texture });
    const rest = this.speed < 0.6,
      film = this.soft || rest ? this.fine : this.film;
    film.uniforms.px.value.set(1 / this.w, 1 / this.h);
    if (film === this.fine) this.tone.setSize(this.w, this.h);
    this.pass(film, film === this.fine ? this.tone : null, { t: this.hdr.texture, h: half.texture, b0: b[0][1].texture, seed });
    if (film === this.film) return;
    const from = { t: this.tone.texture, seed };
    for (const m of [this.lift, this.stay]) m.uniforms.lo.value.set(this.w, this.h);
    if (!rest) return this.pass(this.lift, null, from);
    const [old, now] = this.kept,
      mixin = this.n ? Math.min(1, Math.max(1 / (this.n + 1), 0.1, this.speed * 1.2)) : 1;
    this.kept.forEach((k) => k.setSize(this.W, this.H));
    this.pass(this.stay, now, { ...from, was: old.texture, mixin });
    this.pass(this.over, null, { t: now.texture, seed, edge: (this.soft ? 0.9 : 0.5) * (1 - 1 / (this.n + 1)) });
    this.kept.reverse();
    this.n++;
  }
  dispose() {
    [this.worlds.near, this.worlds.far, this.half, this.tone, ...this.kept, ...this.b.flat()].forEach((x) => x.dispose());
  }
}
