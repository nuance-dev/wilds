// A short silent film for the stone of the island one looks at. If it cannot be played, the photograph stays.
export class Reel {
  constructor(src, at = 0) {
    this.src = src;
    const el = (this.el = Object.assign(document.createElement('video'), { muted: true, loop: true, playsInline: true, preload: 'auto', src }));
    if (at) el.addEventListener('loadedmetadata', () => (el.currentTime = at), { once: true });
    this.fresh = false;
    const tick = () => {
      this.fresh = true;
      this.ask = el.requestVideoFrameCallback?.(tick);
    };
    tick();
  }
  // the film, whenever it has a new picture to show
  next(go) {
    const { el } = this;
    if (el.paused === go) {
      if (go) this.off || el.play().catch((e) => (this.off = e.name !== 'AbortError'));
      else el.pause();
    }
    if (!go || el.readyState < 3) return null;
    if (!el.requestVideoFrameCallback) this.fresh = el.currentTime !== this.at;
    if (!this.fresh) return null;
    this.fresh = false;
    this.at = el.currentTime;
    return el;
  }
  close() {
    if (this.ask) this.el.cancelVideoFrameCallback(this.ask);
    this.el.pause();
    this.el.removeAttribute('src');
    this.el.load();
    return null;
  }
}
