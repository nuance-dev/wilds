// Every stone of an island, in front of you at once: they lift from where they stand and gather into one wall,
// those who need you first, then each tribe with its own. Let go and they sink back to their owners.
// These are the same stones, so each picture is as sharp and as alive as its size on the glass deserves.
import * as THREE from 'three';
import { STONE } from './stones.js';

const V3 = THREE.Vector3,
  clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x)),
  mix = (a, b, t) => a + (b - a) * t,
  wrap = (a) => a - Math.PI * 2 * Math.round(a / (Math.PI * 2)),
  ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - (2 - 2 * t) ** 3 / 2),
  FIRST = { ask: 0, claims: 1, work: 2, proven: 3, rest: 4, quiet: 5 },
  el = (tag, cls) => Object.assign(document.createElement(tag), { className: cls });

export class Gather {
  /** world: { S, w, stones, stages, shown, actors, eye, view, cam, canvas, tan, groups, size() } */
  constructor(world) {
    Object.assign(this, world);
    this.items = [];
    this.on = false;
    this.show = 0;
    this.y = this.to = this.v = 0;
    this.zoom = this.zoomTo = 1;
    this.tops = el('div', 'gathered');
    this.name = el('div', 'gathered-who');
    this.name.append(el('b', ''), el('span', ''));
    this.tops.append(this.name);
    document.body.append(this.tops);
    this.off = [];
    this.hands();
  }
  get busy() {
    return this.on || this.items.length > 0;
  }

  // ---------- who comes, and in what order
  open(key, now = 0) {
    const g = this.groups.find((q) => q.key === key);
    if (!g || this.on) return;
    let root = g;
    while (root.parent >= 0) root = this.groups[root.parent];
    if (this.items.length) {
      // still sinking: the same ones turn round where they are, others wait until these are home
      if (root !== this.root) return void (this.next = key);
      this.on = true;
      for (const q of this.items) q.wait = 0;
      this.tops.classList.add('on');
      return;
    }
    const top = (id) => {
        let k = this.groups[id];
        while (k && k.parent >= 0 && k.parent !== root.id) k = this.groups[k.parent];
        return k;
      },
      inside = (id) => {
        for (let k = id; k >= 0; k = this.groups[k].parent) if (k === root.id) return true;
        return false;
      },
      e = this.stages.L.find((q) => q.I.root === root.id),
      order = (a) => FIRST[a.act] ?? 2,
      live = (a) => this.w.agent(a.agent.key),
      people = this.actors.filter((a) => !a.gone && a.stone && inside(a.agent.group)).sort((a, b) => order(a) - order(b) || (live(b)?.updated ?? 0) - (live(a)?.updated ?? 0)),
      soon = people.filter((a) => order(a) < 2).slice(0, 60),
      tribes = new Map();
    for (const a of people) {
      if (soon.includes(a)) continue;
      const t = top(a.agent.group);
      if (!tribes.has(t)) tribes.set(t, []);
      tribes.get(t).push(a);
    }
    for (const id of root.kids) if (!tribes.has(this.groups[id])) tribes.set(this.groups[id], []);
    const head = (q, from) => this.head(q, from),
      row = [{ name: '', big: head(root, e), all: soon }];
    const T = [...tribes].filter(([t]) => t !== root).sort((a, b) => b[0].size - a[0].size);
    if (tribes.get(root)?.length) row[0].all = [...soon, ...tribes.get(root)];
    for (const [t, L] of T) row.push({ name: this.w.project(t.key)?.name ?? t.name, big: head(t, e?.young.find((q) => q.g === t.id)), all: L });
    this.rows = row.filter((r) => r.big || r.all.length);
    this.root = root;
    this.items = [];
    for (const r of this.rows) {
      if (r.big) this.items.push((r.head = { s: r.big, ref: { project: r.big.key }, big: 1, k: 0 }));
      r.items = r.all.map((a) => ({ s: a.stone, a, ref: { agent: a.agent.key }, k: 0 }));
      this.items.push(...r.items);
      r.tag = el('i', '');
      r.tag.textContent = r.name;
      this.tops.append(r.tag);
    }
    this.items.forEach((q, i) => {
      q.s.air = 0.1;
      q.at = { x: q.s.x, y: q.s.y, z: q.s.z, yaw: q.s.yaw, tilt: q.s.tilt, size: q.s.size };
      q.wait = Math.min(0.55, i * 0.012);
      q.cut = 1;
    });
    this.on = true;
    this.since = now;
    this.y = this.to = this.v = 0;
    this.zoom = this.zoomTo = 1;
    this.fit = null;
    this.tops.classList.add('on');
    this.canvas.style.cursor = '';
  }
  // the giant's picture and each tribe's own come too, as a large stone that rises out of the carved one
  head(g, from) {
    const shot = () => this.shown.shows(g.key)[0] || null,
      p = from ? { x: from.x, y: from.y - from.h * 0.6, z: from.z, yaw: from.a, size: (from.w / STONE.w) * 0.9 } : null;
    if (!p) return null;
    const s = this.stones.add({ ...p, tilt: 0, seed: (g.id * 0.37) % 1 }, { name: g.name, task: g.name, log: this.shown.says(g.key).log }, shot, [0.2, 0.2, 0.2], true);
    s.key = g.key;
    s.guest = 1;
    s.rise = 0;
    return s;
  }
  close() {
    this.next = null;
    if (!this.on) return;
    this.on = false;
    this.over(null);
    this.tops.classList.remove('on');
    this.items.forEach((q, i) => {
      q.wait = Math.min(0.3, i * 0.006);
      q.from = q.k;
    });
  }
  land() {
    for (const { s } of this.items) {
      s.air = 0;
      s.lit = 0;
      if (s.guest) this.stones.drop(s);
      else Object.assign(s, s.home);
    }
    this.items = [];
    for (const t of this.tops.querySelectorAll('i')) t.remove();
    const k = this.next;
    this.next = null;
    if (k) this.open(k);
  }

  // ---------- where each one hangs, in CSS pixels
  lay(W, H) {
    const small = Math.min(W, H) < 560,
      side = small ? 10 : Math.max(28, W * 0.045),
      full = W - 2 * side,
      head = small ? 58 : 64,
      foot = small ? 28 : 40,
      gap = small ? 26 : 32,
      tall = (T) => T * 0.655,
      put = (cols, real) => {
        const T = full / cols,
          h = tall(T);
        let y = head;
        this.rows.forEach((r, i) => {
          if (i) y += gap;
          const y0 = y,
            b = r.head ? Math.min(2, cols) : 0;
          let n = 0,
            line = 0;
          if (real) r.y = y0;
          if (b && real) Object.assign(r.head, { tx: side + (b * T) / 2, ty: y0 + (b * h) / 2, tw: T * b, row: b - 1 });
          for (const q of r.items) {
            const from = line < b ? b : 0;
            if (from + n >= cols) {
              line++;
              n = 0;
            }
            const c = (line < b ? b : 0) + n++;
            if (real) Object.assign(q, { tx: side + (c + 0.5) * T, ty: y0 + (line + 0.5) * h, tw: T, row: line });
          }
          y += Math.max(b, r.items.length ? line + 1 : 0) * h;
        });
        return y + foot;
      };
    // as large as they can be with everyone in view, but never too small to read
    const least = small ? 3 : Math.max(4, Math.floor(full / 128));
    let c = small ? 2 : 4;
    while (c < least && put(c) > H) c++;
    if (c < (small ? 3 : 6) && this.items.length < 9) c = small ? 2 : 5;
    c = Math.round(clamp(c / this.zoomTo, small ? 1 : 2, small ? 7 : Math.max(least, Math.floor(full / 54))));
    this.cols = c;
    const all = put(c, true),
      down = Math.max(0, (H - all) / 2) * 0.8; // a few hang in the middle, not under the ceiling
    if (down)
      for (const r of this.rows) {
        r.y += down;
        if (r.head) r.head.ty += down;
        for (const q of r.items) q.ty += down;
      }
    this.tall = Math.max(0, all - H);
    this.to = clamp(this.to, 0, this.tall);
    this.fit = `${W} ${H} ${this.zoomTo}`;
  }
  step(dt) {
    if (!this.items.length) return void (this.show = 0);
    const { view, eye, cam, tan } = this,
      [W, H] = this.size();
    if (this.fit !== `${W} ${H} ${this.zoomTo}`) this.lay(W, H);
    if (!this.finger) {
      if (Math.abs(this.v) > 4) {
        this.to = clamp(this.to + this.v * dt, 0, this.tall);
        this.v *= Math.exp(-dt * 3.4);
      }
      this.y += (this.to - this.y) * (1 - Math.exp(-dt * 16));
    }
    this.show += ((this.on ? 1 : 0) - this.show) * (1 - Math.exp(-dt * 5));
    const D = Math.max(view.d * 0.2, cam.near * 1.7),
      m = (2 * tan * D) / H,
      X = (this.X ||= new V3()).setFromMatrixColumn(cam.matrixWorld, 0),
      Y = (this.Y ||= new V3()).setFromMatrixColumn(cam.matrixWorld, 1),
      Z = (this.Z ||= new V3()).setFromMatrixColumn(cam.matrixWorld, 2),
      P = (this.P ||= new V3());
    this.D = D;
    let moving = false;
    for (const q of this.items) {
      const s = q.s;
      if (q.wait > 0) q.wait -= dt;
      else if (this.on && s.guest && !s.shown && (q.late = (q.late || 0) + dt) < 2) moving = true; // it comes with its picture, not before
      else q.k = clamp(q.k + (this.on ? dt / 0.95 : -dt / 0.75));
      if (this.on ? q.k < 1 : q.k > 0) moving = true;
      q.hx = (q.hx ?? 0) + ((this.under === q ? 1 : 0) - (q.hx ?? 0)) * (1 - Math.exp(-dt * 12));
      for (const [k, t] of [['sx', q.tx], ['sy', q.ty], ['sw', q.tw]]) q[k] = q[k] === undefined || q.k < 0.02 ? t : q[k] + (t - q[k]) * (1 - Math.exp(-dt * 11));
      const e = ease(q.k),
        need = q.a?.act === 'ask',
        near = 1 - 0.1 * q.hx,
        // the one you point at steps in front of its neighbours, large enough to read, with its foot below the picture
        wide = mix(q.sw * (q.big ? 0.94 : need ? 0.98 : 0.9), Math.max(q.sw * 1.02, Math.min(270, W * 0.6)), q.hx),
        size = (wide / STONE.w) * m * near,
        tall = (wide / STONE.w) * STONE.h * 0.5,
        cx = mix(q.sx, clamp(q.sx, wide / 2 + 10, W - wide / 2 - 10), q.hx),
        cy = mix(q.sy - this.y, clamp(q.sy - this.y, tall + 6, H - tall - 10), q.hx),
        sx = cx - W / 2,
        sy = H / 2 - cy;
      P.copy(eye)
        .addScaledVector(Z, -D * near)
        .addScaledVector(X, sx * m * near)
        .addScaledVector(Y, sy * m * near - size * (0.95 - 0.09 * (1 - q.cut)));
      const a = q.at,
        up = Math.sin(e * Math.PI) * 0.06 * view.d * (1 - e);
      s.x = mix(a.x, P.x, e);
      s.y = mix(a.y, P.y, e) + up;
      s.z = mix(a.z, P.z, e);
      s.size = a.size * (size / a.size) ** e;
      q.cut = (q.sw > 330 ? 0 : 1) * (1 - q.hx); // a large one keeps the line of the log on its foot
      s.air = Math.max(0.1, e * (0.3 + (q.sw > 330 ? 0.25 : 0.7) * (1 - q.hx)));
      if (this.under === q) this.foot = [cx, cy + (wide / STONE.w) * (0.95 - 0.09 * (1 - q.cut) - STONE.foot), wide];
      s.yaw = a.yaw + wrap(view.yaw - a.yaw) * e;
      s.tilt = mix(a.tilt, view.pitch, e);
      if (s.guest) s.rise = Math.max(0.02, clamp(q.k * 6));
      else s.rise = Math.max(s.rise, e);
      s.lit = this.under === q ? 1 : q.a?.act === 'claims' ? 0.45 * e : 0;
    }
    if (!this.on && !moving) return this.land();
    const u = this.under,
      [nx, ny, wide] = u ? this.foot : [0, 0, 0];
    if (!u) this.name.style.opacity = 0;
    else {
      this.name.style.opacity = clamp(u.hx * 2.5 - 1.2);
      this.name.style.width = `${Math.round(wide * 0.86)}px`;
      this.name.style.transform = `translate(${Math.round(nx)}px,${Math.round(ny)}px) translate(-50%,-50%)`;
    }
    const left = Math.round(Math.min(W, H) < 560 ? 14 : Math.max(28, W * 0.045) + 6);
    for (const r of this.rows) {
      const first = r.head ?? r.items[0], // a name comes and goes with its stones, and makes way for the one you point at
        y = Math.round(r.y - this.y - 25),
        meet = u && nx - wide / 2 < left + 90 && y > ny - wide * 0.75 && y < ny + 34;
      r.tag.style.opacity = meet ? 0 : first ? clamp((first.k - 0.75) * 4) : 1;
      r.tag.style.transform = `translate(${left}px,${y}px)`;
    }
  }

  // ---------- hands: scroll, pinch, tap one, tap nothing
  at(x, y) {
    if (!this.on) return null;
    let b = null;
    for (const q of this.items) if (q.k > 0.12 && Math.abs(q.sx - x) < q.sw * 0.46 && Math.abs(q.sy - this.y - y) < q.sw * 0.31) b = q;
    return b;
  }
  over(q) {
    if (q === this.under) return;
    this.under = q;
    this.canvas.style.cursor = q ? 'pointer' : '';
    const a = q?.a && this.w.agent(q.a.agent.key),
      [n, s] = this.name.children;
    if (!q) return;
    n.textContent = a ? a.name : (this.w.project(q.ref.project)?.name ?? '');
    s.textContent = a?.state === 'ask' ? (a.ask?.q ?? '') : '';
  }
  scale(f, y) {
    const z = clamp(this.zoomTo * f, 0.3, 5),
      c = this.cols;
    this.zoomTo = z;
    const [W, H] = this.size(),
      at = (this.to + y) / Math.max(1, this.tall + H);
    this.lay(W, H);
    if (c !== this.cols) this.to = clamp(at * (this.tall + H) - y, 0, this.tall);
  }
  // Enter raises the work of the place you are in. Held down, it lasts as long as you hold it
  keys(e) {
    const k = e.key,
      busy = document.querySelector('.wk:not([hidden],.tag-say)') || /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName) || e.target.isContentEditable;
    if (busy || e.metaKey || e.ctrlKey || e.altKey) return;
    const G = k === 'Enter';
    if (e.type === 'keyup') {
      if (G && this.held && performance.now() - this.held > 380) this.close();
      if (G) this.held = 0;
      return;
    }
    if (!this.on) {
      if (!G || e.repeat || this.S.opened() != null || e.target.closest?.('button,a')) return;
      const id = this.here();
      if (!id) return;
      this.held = performance.now();
      this.S.gather(id);
    } else if (G || k === 'Escape' || k === 'Backspace') e.repeat || this.close();
    else {
      const [, H] = this.size(),
        by = { ArrowDown: 130, ArrowUp: -130, PageDown: H * 0.85, PageUp: -H * 0.85, Home: -1e6, End: 1e6 }[k];
      if (by) this.to = clamp(this.to + by, 0, this.tall);
      else if (k !== ' ') return;
    }
    e.preventDefault();
    e.stopImmediatePropagation();
  }
  hands() {
    const key = (e) => this.keys(e);
    for (const t of ['keydown', 'keyup']) {
      addEventListener(t, key, true);
      this.off.push(() => removeEventListener(t, key, true));
    }
    const P = new Map(),
      on = (t, f, o = {}) => {
        const g = (e) => {
          if (!this.on || e.target !== this.canvas) return;
          e.stopImmediatePropagation();
          f(e);
        };
        addEventListener(t, g, { capture: true, ...o });
        this.off.push(() => removeEventListener(t, g, { capture: true }));
      };
    let moved = 0,
      last = 0,
      wide = 0;
    on('pointerdown', (e) => {
      P.set(e.pointerId, [e.clientX, e.clientY]);
      if (P.size === 1) moved = 0;
      wide = 0;
      this.v = 0;
      this.to = this.y;
      last = e.timeStamp;
    });
    on('pointermove', (e) => {
      const p = P.get(e.pointerId);
      if (e.pointerType !== 'touch' && !P.size) this.over(this.at(e.clientX, e.clientY));
      if (!p) return;
      const dy = e.clientY - p[1],
        dt = Math.max(4, e.timeStamp - last) / 1000;
      moved += Math.abs(dy) + Math.abs(e.clientX - p[0]);
      p[0] = e.clientX;
      p[1] = e.clientY;
      last = e.timeStamp;
      if (P.size === 2) {
        const [a, b] = [...P.values()],
          d = Math.hypot(a[0] - b[0], a[1] - b[1]);
        if (wide) this.scale(d / wide, (a[1] + b[1]) / 2);
        wide = d;
        moved = 99;
      } else if (moved > 8) {
        this.finger = true;
        const t = this.y - dy;
        this.y = this.to = t < 0 || t > this.tall ? this.y - dy * 0.35 : t;
        this.v = mix(this.v, -dy / dt, Math.min(1, dt * 24));
      }
    });
    const up = (e) => {
      if (!P.delete(e.pointerId)) return;
      const pull = this.finger && this.y < -70;
      this.finger = false;
      if (e.type === 'pointerup' && pull) return this.close();
      this.to = clamp(this.y, 0, this.tall);
      if (e.type !== 'pointerup' || moved > 8 || P.size || e.button > 0) return;
      const q = this.at(e.clientX, e.clientY);
      if (!q) return this.close();
      this.over(null);
      this.S.onWork?.(q.ref);
    };
    on('pointerup', up);
    on('pointercancel', up);
    on('dblclick', () => {});
    on('contextmenu', (e) => e.preventDefault());
    on(
      'wheel',
      (e) => {
        e.preventDefault();
        if (e.ctrlKey) return this.scale(Math.exp(-clamp(e.deltaY, -60, 60) * 0.01), e.clientY);
        const d = e.deltaY * (e.deltaMode === 1 ? 18 : 1);
        this.v = 0;
        this.to = clamp(this.to + d, 0, this.tall);
        this.over(null);
      },
      { passive: false },
    );
  }
  /** the corners of a stone that hangs here, so that its work opens out of it */
  face({ project, agent }) {
    return this.items.find((q) => (agent != null ? q.ref.agent === agent : q.ref.project === project))?.s;
  }
  dispose() {
    this.off.forEach((f) => f());
    this.tops.remove();
  }
}
