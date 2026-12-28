// What everyone here has made, on the stones of the world. Always their own work: without any, the stone tells what they are doing.
import { Sheet } from './sheet.js';
import { openShots, paintShot, moves, filmOf } from './shots.js';
import { Reel } from './reel.js';
import { away, order } from './painter.js';

const LIVE = 1 / 15;
export const COLS = 8; // the sheet of the agents, eight by eight. Picture 0 is an empty stone
export class Pictures {
  constructor(renderer, team, map, phone) {
    this.w = team.w;
    this.map = map;
    this.team = team;
    const k = phone ? 0.6 : 1,
      many = map.isles.length,
      tribes = map.cells.reduce((n, c) => n + (c.stone ? 1 : 0), 0);
    // the more there are, the smaller each one is on the sheet: a great many are only ever seen from far away
    const all = many + tribes,
      fine = all <= (phone ? 128 : 176) ? 1 : all <= 704 ? 2 : 4,
      cols = 8 * fine;
    this.isles = new Sheet(renderer, { cols, rows: Math.max(3, Math.min(22 * fine, Math.ceil(all / cols))), w: (320 * k) / fine, h: (184 * k) / fine });
    this.agents = new Sheet(renderer, { cols: COLS, rows: COLS, w: 320 * k, h: 200 * k });
    this.big = new Sheet(renderer, { cols: 1, rows: 1, w: phone ? 960 : 1280, h: phone ? 544 : 720, live: true });
    this.agents.put(0, (g, w, h) => {
      g.fillStyle = '#1d2322';
      g.fillRect(0, 0, w, h);
    });
    this.at = new Map(); // agent key → { i, id, t }
    this.free = Array.from({ length: COLS * COLS - 1 }, (_, i) => COLS * COLS - 1 - i);
    this.todo = new Set();
    this.news = [];
    this.first = Date.now();
    let n = many;
    this.L = map.isles.map((I, i) => {
      const e = { I, i, id: I.id, small: [], shot: null, t: -9, was: -1e9 };
      // the stone of each tribe holds what that tribe made last
      for (const c of I.cells) if (c.stone && n < this.isles.n) e.small.push({ i: n++, id: team.groups[c.g].key, shot: null });
      return e;
    });
    this.held = null; // the island whose picture is large and alive
  }
  async open(breath) {
    await openShots();
    for (const e of this.L) {
      this.isle(e, 0);
      await breath?.();
    }
  }
  // what a project has to show, best first: what is new, then what stands for it, then the last things its people made
  shows(id) {
    const p = this.w.project(id);
    if (!p) return [];
    const fresh = (p.works || []).filter((s) => s.t > this.first && s.kind !== 'file'),
      had = new Set(),
      out = [],
      all = [...fresh, p.preview, ...(p.works || [])];
    if (!p.works?.length) all.push(...this.people(id).map((a) => a.shots.at(-1)));
    for (const s of all) {
      const k = s && (s.src || s.id);
      if (!s || had.has(k) || s.kind === 'file' || s.kind === 'sound') continue;
      had.add(k);
      out.push(s);
      if (out.length > 6) break;
    }
    return out;
  }
  inside(at, id) {
    for (let p = this.w.project(at); p; p = this.w.project(p.parent)) if (p.id === id) return true;
    return false;
  }
  people(id) {
    return this.w.world.agents
      .filter((a) => a.shots.length && a.project && this.inside(a.project, id))
      .sort((a, b) => b.shots.at(-1).t - a.shots.at(-1).t)
      .slice(0, 12);
  }
  // an island with nothing to show says what is going on there
  says(id) {
    const p = this.w.project(id);
    // whoever moved last speaks for the island. The name is in the sea already
    const a = this.w.world.agents
      .filter((q) => q.project && this.inside(q.project, id) && (q.line || q.task))
      .reduce((b, q) => (!b || (q.updated || 0) > (b.updated || 0) ? q : b), null);
    return { name: p?.name || '', task: a?.line || a?.task || '', line: '', log: [] };
  }
  isle(e, time) {
    const L = this.shows(e.id),
      key = (s) => (s ? s.id + ' ' + s.t + ' ' + (s.src || '') : 'none');
    const ok = this.isles.put(e.i, (g, w, h) => paintShot(g, w, h, L[0], L[0] ? {} : this.says(e.id), time));
    if (ok === false) {
      this.todo.add(e.id);
      // until the picture has come, it says what is going on: never an empty black face
      if (!e.key) this.isles.put(e.i, (g, w, h) => paintShot(g, w, h, null, this.says(e.id), time));
    }
    e.shot = L[0] || null;
    e.key = key(L[0]);
    const had = new Set(L[0] ? [L[0].src || L[0].id] : []);
    for (const q of e.small) {
      const S = this.shows(q.id),
        s = S.find((x) => !had.has(x.src || x.id)) || S[0] || null,
        k = s ? key(s) : 'none';
      if (s) had.add(s.src || s.id);
      q.shot = s;
      if (q.key === k && s) continue;
      if (this.isles.put(q.i, (g, w, h) => paintShot(g, w, h, s, s ? {} : this.says(q.id), time)) === false) {
        this.todo.add(e.id);
        if (!q.key) this.isles.put(q.i, (g, w, h) => paintShot(g, w, h, null, this.says(q.id), time));
      }
      else q.key = k;
      q.ok = true;
    }
    if (this.stages) this.lay(e);
    if (this.held === e) this.hold(e, time);
  }
  lay(e) {
    const S = this.stages.get(e.id);
    if (!S) return;
    S.young.forEach((q, i) => {
      const c = e.small[i];
      q.show = c?.ok ? 1 : 0;
      if (c) q.cell = this.isles.at(c.i);
    });
    this.stages.show();
  }
  set(stages) {
    this.stages = stages;
    for (const e of this.L) this.lay(e);
  }
  hold(e, time) {
    this.held = e;
    this.when = time;
    if (this.stages?.get(e.id)?.t >= 0) return; // it is changing: the small one is shown until the light has gone through
    if (away(e.shot)) {
      if (this.coming) return void (this.wait = this.coming !== e);
      this.coming = e;
      const { w, h } = this.big,
        to = { sheet: this.big, i: 0, w, h, line: 0, levels: 1, ok: () => this.held === e };
      return order([to], e.shot, e.shot ? {} : this.says(e.id), time, (ok) => {
        this.coming = null;
        if (ok && this.held === e) this.stages?.big(e.id);
        else if (this.held) this.wait = 1;
      });
    }
    if (this.big.put(0, (g, w, h) => paintShot(g, w, h, e.shot, e.shot ? {} : this.says(e.id), time)) !== false) this.stages?.big(e.id);
    else this.wait = 1;
  }
  // look closely at an island, or at none
  near(id, time) {
    const e = this.L.find((q) => q.id === id) || null;
    if (e === this.held) return;
    this.held = null;
    this.stages?.big(null);
    if (e) this.hold(e, time);
  }
  // something changed there. from(agentKey): where its maker stands
  changed(ids, from) {
    for (const id of ids) {
      const e = this.L.find((q) => q.id === id);
      if (!e) continue;
      const s = this.shows(e.id)[0],
        key = s ? s.id + ' ' + s.t + ' ' + (s.src || '') : 'none';
      if (key === e.key) {
        if (!s) this.todo.add(id);
        continue;
      }
      if (this.news.some((n) => n.e === e)) continue;
      this.news.push({ e, by: s?.by, from });
    }
  }
  cell(key) {
    const a = this.at.get(key);
    return a?.ok ? a.i : 0;
  }
  lumOf(key) {
    return this.agents.lum[this.cell(key)];
  }
  // want: the agents in view, nearest first
  step(time, frame, want) {
    // a finished piece is carried to the giant, one at a time and never in a hurry
    const n = this.news[0];
    if (n && time - (this.gave ?? -9) > 7 && time - n.e.was > 25) {
      this.news.shift();
      this.gave = n.e.was = time;
      const p = n.by && n.from?.(n.by),
        swap = () => this.isle(n.e, time);
      if (p) this.stages.bring(n.e.id, p, swap);
      else this.stages.wake(n.e.id, swap);
    } else if (n && time - n.e.was <= 25) this.news.push(this.news.shift());
    if (this.todo.size && frame % (this.hush ? 8 : 4) === 0) {
      const [id] = this.todo;
      this.todo.delete(id);
      const e = this.L.find((q) => q.id === id);
      if (e) this.isle(e, time);
    }
    if (this.hush || (frame % 3 && this.at.size > 0)) return;
    const L = want.slice(0, COLS * COLS - 1);
    for (const a of L) {
      let c = this.at.get(a.key);
      if (!c) {
        let i = this.free.pop();
        if (i === undefined) {
          let old = null;
          for (const [k, q] of this.at) if (!old || q.seen < old[1].seen) old = [k, q];
          if (old[1].seen >= time - 0.5) break;
          this.at.delete(old[0]);
          i = old[1].i;
        }
        this.at.set(a.key, (c = { i, t: -9, seen: time, ok: false }));
      }
      c.seen = time;
    }
    // one picture at a time: those without one first, then what has changed, then whatever moves by itself
    let best = null,
      score = 0;
    const all = this.team.still || this.at.size < 2;
    for (const [k, a] of L.entries()) {
      const c = this.at.get(a.key);
      if (!c) continue;
      const q = this.w.agent(a.key),
        s = q?.shots.at(-1),
        id = q ? (s ? s.id + s.t : 'log' + q.log.length) : c.id,
        v = !c.ok ? 1e4 - k : c.id !== id ? 5e3 - k : moves(s) && k < 10 ? time - c.t : 0;
      if (v && q && all) this.paint(c, q, s, id, time);
      else if (q && v > score && v > 0.12) [best, score] = [[c, q, s, id], v];
    }
    if (best) this.paint(...best, time);
  }
  // before a frame is drawn: the large picture lives
  look(time, calm) {
    const h = this.held;
    this.roll(h, calm);
    if (!h || !(this.wait || (moves(h.shot) && time - this.when > LIVE))) return;
    this.wait = 0;
    this.hold(h, time);
  }
  // calm: nothing is moving. Only then does the film on the stone run
  roll(h, calm) {
    const film = h && filmOf(h.shot),
      shows = film && !this.wait && this.stages?.get(h.id)?.big;
    if (this.reel && (!shows || this.reel.src !== film.src)) this.reel = this.reel.close();
    if (shows && calm) this.reel ||= new Reel(film.src);
    const el = this.reel?.next(calm);
    if (el) this.big.film(el, film.near);
  }
  paint(c, q, s, id, time) {
    c.t = time;
    if (away(s)) {
      if (c.job) return;
      c.job = true;
      const { w, h, levels } = this.agents,
        i = c.i,
        to = { sheet: this.agents, i, w, h, line: 0, levels, ok: () => this.at.get(q.id) === c && c.i === i };
      return order([to], s, q, time, (ok) => {
        c.job = false;
        if (ok) Object.assign(c, { ok: true, id });
      });
    }
    if (this.agents.put(c.i, (g, w, h) => paintShot(g, w, h, s, q, time)) === false) return;
    c.ok = true;
    c.id = id;
  }
  dispose() {
    this.reel?.close();
    this.isles.dispose();
    this.agents.dispose();
    this.big.dispose();
  }
}
