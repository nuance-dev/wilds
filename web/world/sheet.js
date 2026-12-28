// Pictures for the world, many on one sheet, each replaced on its own without sending the others again.
import * as THREE from 'three';

// A frame of a film, looked at a little closer, or whole (near 0): what is free beside it keeps what was painted there.
// It stays on the card: nothing is painted or copied on the page. f: what is kept from frame to frame. up: whether the picture's top is up
export function film(r, f, el, near, w, h, up, attach) {
  const gl = r.getContext(),
    had = r.getRenderTarget(),
    W = el.videoWidth,
    H = el.videoHeight,
    tall = !near && H / W > 1.1, // as fit() in util.js does it
    k = (near ? Math.min(W / w, H / h) / near : tall ? W / w : Math.max(W / w, H / h)) / 2,
    y = !tall ? H / 2 : up ? H - h * k : h * k;
  if (!f.id) Object.assign(f, { id: gl.createTexture(), from: gl.createFramebuffer(), to: gl.createFramebuffer() });
  r.state.activeTexture(gl.TEXTURE0 + 15);
  r.state.bindTexture(gl.TEXTURE_2D, f.id);
  gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, up);
  gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
  gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, el);
  r.state.bindFramebuffer(gl.READ_FRAMEBUFFER, f.from);
  if (!f.ok) gl.framebufferTexture2D(gl.READ_FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, f.id, 0);
  r.state.bindFramebuffer(gl.DRAW_FRAMEBUFFER, f.to);
  if (!f.ok) attach();
  f.ok = true;
  r.state.disable(gl.SCISSOR_TEST);
  gl.blitFramebuffer(W / 2 - w * k, y - h * k, W / 2 + w * k, y + h * k, 0, 0, w, h, gl.COLOR_BUFFER_BIT, gl.LINEAR);
  r.state.bindFramebuffer(gl.READ_FRAMEBUFFER, null);
  r.state.bindFramebuffer(gl.DRAW_FRAMEBUFFER, null);
  r.setRenderTarget(had);
}
export function unfilm(gl, f) {
  if (f?.id) gl.deleteTexture(f.id), gl.deleteFramebuffer(f.from), gl.deleteFramebuffer(f.to);
}

export class Sheet {
  constructor(renderer, { cols, rows, w, h, levels = 4, live = false }) {
    // every smaller copy has to come out whole, or the rows slide and a stone shows its neighbour's picture
    const whole = 1 << (levels - 1),
      H = whole * Math.max(1, Math.round(h / whole));
    w = whole * Math.max(1, Math.round((w * H) / h / whole));
    h = H;
    Object.assign(this, { r: renderer, cols, rows, w, h, levels, live, n: cols * rows, lum: new Float32Array(cols * rows) });
    const gl = (this.gl = renderer.getContext());
    this.id = gl.createTexture();
    this.texture = new THREE.Texture();
    Object.assign(renderer.properties.get(this.texture), { __webglTexture: this.id, __webglInit: true });
    this.bind();
    gl.texStorage2D(gl.TEXTURE_2D, levels, gl.RGBA8, cols * w, rows * h);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    const an = gl.getExtension('EXT_texture_filter_anisotropic');
    if (an) gl.texParameteri(gl.TEXTURE_2D, an.TEXTURE_MAX_ANISOTROPY_EXT, 4);
    this.c = Array.from({ length: live ? 1 : levels }, (_, l) =>
      Object.assign(document.createElement('canvas'), { width: w >> l, height: h >> l }).getContext('2d', { alpha: false, willReadFrequently: !live }),
    );
    this.g = this.c[0];
  }
  bind() {
    this.r.state.activeTexture(this.gl.TEXTURE0 + 15);
    this.r.state.bindTexture(this.gl.TEXTURE_2D, this.id);
  }
  // paint(g, w, h) draws one picture; false means it is still on its way
  put(i, paint) {
    const { gl, c, w, h } = this;
    if (paint(this.g, w, h) === false) return false;
    this.bind();
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
    gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE);
    if (this.live) {
      // one picture that keeps changing: the card makes the smaller copies
      gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, gl.RGBA, gl.UNSIGNED_BYTE, c[0].canvas);
      gl.generateMipmap(gl.TEXTURE_2D);
      return true;
    }
    for (let l = 0; l < this.levels; l++) {
      const { width: W, height: H } = c[l].canvas;
      if (l) {
        c[l].imageSmoothingQuality = 'high';
        c[l].drawImage(c[l - 1].canvas, 0, 0, W, H);
      }
      gl.texSubImage2D(gl.TEXTURE_2D, l, (i % this.cols) * W, (this.rows - 1 - Math.floor(i / this.cols)) * H, gl.RGBA, gl.UNSIGNED_BYTE, c[l].canvas);
    }
    const s = c[this.levels - 1].canvas;
    this.weigh(i, c[this.levels - 1].getImageData(0, 0, s.width, s.height).data);
    return true;
  }
  film(el, near) {
    const { gl, w, h } = this;
    film(this.r, (this.frame ||= {}), el, near, w, h, true, () => gl.framebufferTexture2D(gl.DRAW_FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, this.id, 0));
    this.bind();
    gl.generateMipmap(gl.TEXTURE_2D);
  }
  // a picture that was painted elsewhere, in pieces: see painter.js
  land(i, l, y, w, rows, h, px) {
    const { gl } = this;
    this.bind();
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
    gl.texSubImage2D(gl.TEXTURE_2D, l, (i % this.cols) * w, (this.rows - 1 - Math.floor(i / this.cols)) * h + h - y - rows, w, rows, gl.RGBA, gl.UNSIGNED_BYTE, px);
  }
  landed(i, d) {
    if (this.live) {
      this.bind();
      return this.gl.generateMipmap(this.gl.TEXTURE_2D);
    }
    this.weigh(i, d);
  }
  // how bright it is: a bright picture lights whoever stands before it
  weigh(i, d) {
    let bright = 0;
    for (let k = 0; k < d.length; k += 16) bright += Math.max(d[k], d[k + 1], d[k + 2]) > 150 ? 1 : 0;
    this.lum[i] = bright / (d.length / 16);
  }
  // where picture i lies: x, y, width, height from the lower left corner
  at(i) {
    return [(i % this.cols) / this.cols, 1 - (Math.floor(i / this.cols) + 1) / this.rows, 1 / this.cols, 1 / this.rows];
  }
  dispose() {
    this.gl.deleteTexture(this.id);
    unfilm(this.gl, this.frame);
  }
}
