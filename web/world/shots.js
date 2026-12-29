// Any shot, drawn on a canvas: a picture, a frame of film, or words set as a screen. This is the only door between the world and demo/.
import { clamp, fit, hash } from './util.js';

const INK = '#e9e2d3',
  DIM = '#a39a88',
  SLATE = '#1d2322',
  SANS = '"Host Grotesk", system-ui, sans-serif',
  MONO = 'ui-monospace, "SF Mono", Menlo, Consolas, monospace';
let demo = null,
  turns = () => true, // which of the demo's pictures change by themselves
  whole = false,
  works = null,
  near = 1; // how close a photograph is looked at
// works: also the pieces that can be opened. They need the page itself
export async function openShots(pieces = true) {
  const get = (f) => import(f).catch(() => null);
  const [a, b] = await Promise.all([get('../demo/shots.js'), pieces && get('../demo/works/index.js')]);
  demo = a?.paint;
  works = b?.works || null;
  near = b?.NEAR || 1;
  if (demo) {
    whole = true;
    turns = a.moving || turns;
    return;
  }
  const [s, p] = await Promise.all([get('../demo/screens.js'), get('../demo/projects.js')]);
  if (s?.drawScreen && p?.PROJECTS)
    demo = (g, w, h, shot, t) => {
      const P = p.PROJECTS.find((q) => q.kind === shot.demo) || p.PROJECTS[hash(String(shot.demo)) % p.PROJECTS.length];
      s.drawScreen(g, w, h, P, hash(shot.id) % P.screens.length, t);
    };
}
export const workOf = (shot) => (shot?.work && works?.[shot.work]) || null;
// a short film for the giant one looks at: { src, near, at }. near 0: the whole picture. at: where its still was taken
export const filmOf = (shot) => {
  const src = workOf(shot)?.film;
  if (src) return { src, near, at: 0 };
  const m = shot?.kind === 'video' && kept.get(shot.src);
  return m?.ok && m.light ? { src: shot.src, near: 0, at: m.at } : null;
};

// Pictures are fetched once and kept while someone looks at them. Of a film a stone shows one good frame, and then lets go of it:
// a film that runs costs more than everything else here together, so only the giant one looks at runs its own (reel.js)
const kept = new Map(),
  refused = new Set(), // what the worker could not read
  line = [], // films that wait for their still
  WIDE = 1536,
  SMALL = 320;
let busy = 0;
export const refuse = (src) => refused.add(src);
const canvas = (w, h, how) => {
  const c = typeof document === 'undefined' ? new OffscreenCanvas(w, h) : Object.assign(document.createElement('canvas'), { width: w, height: h });
  return c.getContext('2d', { alpha: false, ...how });
};
// what is large is kept for a few, the small ones for everyone: from afar nobody needs more
function keep(src, m) {
  kept.set(src, m);
  const old = [...kept].filter(([, q]) => q.ok || q.bad);
  for (const [, q] of old.filter(([, q]) => q.pic && q.small).slice(0, -24)) q.pic = q.pic.close?.();
  for (const [k, q] of old.slice(0, -(typeof document === 'undefined' ? 40 : 400))) q.pic?.close?.(), kept.delete(k);
}
// need: how much somebody wants to see it. w: how wide
function media(shot, need = 0, w = 0) {
  let m = kept.get(shot.src);
  const again = m && ((m.bad && performance.now() - m.since > 60e3) || (m.ok && !m.pic && w > SMALL));
  if (m && !again) {
    m.need = Math.max(m.need || 0, need);
    if (m.ok) kept.delete(shot.src), kept.set(shot.src, m); // whoever was asked for last goes last
    return m;
  }
  if (m) Object.assign(m, { since: performance.now(), bad: false, need });
  else keep(shot.src, (m = { since: performance.now(), ok: false, bad: false, pic: null, need }));
  if (shot.kind === 'video') {
    if (!m.queued) line.push([shot.src, m]);
    m.queued = true;
    next();
    return m;
  }
  const el = (m.pic = document.createElement('img'));
  el.decoding = 'async';
  if (/^https?:/.test(shot.src) && new URL(shot.src).origin !== location.origin) el.crossOrigin = 'anonymous'; // or the chip would refuse it
  el.addEventListener('load', () => (m.ok = el.naturalWidth > 0) || (m.bad = true), { once: true });
  el.addEventListener('error', () => (m.bad = true), { once: true });
  el.src = shot.src;
  return m;
}
// one film after another: its first frame, or a later one if that is only black or white
function next() {
  if (busy > 1 || !line.length) return;
  busy++;
  line.sort((a, b) => b[1].need - a[1].need);
  for (const [, q] of line) q.need *= 0.5;
  const [src, m] = line.shift(),
    el = Object.assign(document.createElement('video'), { muted: true, playsInline: true, preload: 'auto' }),
    later = [0.04, 0.12, 0.3, 0.6];
  let over = false;
  const end = () => {
    if (over) return;
    over = true;
    busy--;
    m.queued = false;
    m.pic ||= m.small; // it was there once, and is not any more
    m.ok = !!m.pic;
    m.bad = !m.ok;
    if (m.pic && m.pic !== m.small) {
      const k = Math.min(1, SMALL / m.pic.width),
        g = canvas(Math.max(1, Math.round(m.pic.width * k)), Math.max(1, Math.round(m.pic.height * k)), { willReadFrequently: true });
      g.imageSmoothingQuality = 'high';
      g.drawImage(m.pic, 0, 0, g.canvas.width, g.canvas.height);
      m.small = g.canvas;
    }
    clearTimeout(late);
    el.pause();
    el.removeAttribute('src');
    el.load();
    next();
  };
  const late = setTimeout(end, 12e3);
  const look = () => {
    if (over) return;
    el.pause();
    const W = el.videoWidth,
      H = el.videoHeight;
    if (!W || !H) return end();
    try {
      const k = Math.min(1, WIDE / W),
        g = canvas(Math.max(1, Math.round(W * k)), Math.max(1, Math.round(H * k)), { willReadFrequently: true });
      g.imageSmoothingQuality = 'high';
      g.drawImage(el, 0, 0, g.canvas.width, g.canvas.height);
      const t = canvas(16, 9, { willReadFrequently: true });
      t.drawImage(g.canvas, 0, 0, 16, 9);
      const d = t.getImageData(0, 0, 16, 9).data;
      let lo = 255,
        hi = 0;
      for (let i = 0; i < d.length; i++)
        if (i % 4 < 3) {
          lo = Math.min(lo, d[i]);
          hi = Math.max(hi, d[i]);
        }
      const plain = hi - lo < 40;
      if (!m.pic || !plain) Object.assign(m, { pic: g.canvas, at: el.currentTime, light: W * H < 2.4e6 });
      if (plain && later.length && Number.isFinite(el.duration)) return void (el.currentTime = el.duration * later.shift());
    } catch {}
    end();
  };
  el.addEventListener('loadeddata', look, { once: true });
  el.addEventListener('seeked', look);
  el.addEventListener('error', end, { once: true });
  el.src = src;
  el.play().catch(() => {});
}
/** the same for the worker, where there is no page: small enough for a stone, and made ready beside the world */
export async function fetched(shot) {
  if (!shot?.src || shot.kind === 'text' || kept.has(shot.src)) return;
  const reply = await fetch(shot.src);
  if (!reply.ok) throw 0;
  const all = await createImageBitmap(await reply.blob()),
    W = all.width,
    top = Math.round(begins(all)),
    H = Math.min(all.height - top, Math.ceil(W * 1.2)), // of a long one only the top is shown
    k = Math.min(1, WIDE / W);
  let pic = all;
  if (k < 1 || H < all.height) {
    pic = await createImageBitmap(all, 0, top, W, H, { resizeWidth: Math.round(W * k), resizeHeight: Math.max(1, Math.round(H * k)), resizeQuality: 'high' });
    all.close();
  }
  keep(shot.src, { ok: true, pic, since: performance.now() });
}
// a long page may begin with nothing at all: where does it start to say something? In pixels from its top
function begins(all) {
  const { width: W, height: H } = all;
  if (H / W <= 1.1) return 0;
  const w = 48,
    h = Math.min(480, Math.round((H * w) / W)),
    g = canvas(w, h, { willReadFrequently: true });
  g.drawImage(all, 0, 0, w, h);
  const d = g.getImageData(0, 0, w, h).data,
    other = (i) => Math.abs(d[i] - d[0]) + Math.abs(d[i + 1] - d[1]) + Math.abs(d[i + 2] - d[2]) > 40;
  let y = 0;
  for (; y < h; y++) {
    let n = 0;
    for (let x = 0; x < w; x++) if (other((y * w + x) * 4)) n++;
    if (n > 1) break;
  }
  const at = (y / h) * H;
  // little room above it is how pages are made. A page without anything on it stays as it is
  return y === h || at < W * 0.25 ? 0 : Math.max(0, Math.min(at - W * 0.08, H - W * 0.6));
}
/** can it be shown? 1: yes, 0: it is still on its way, -1: no */
export function ready(shot, need = 1e6) {
  if (!shot?.src || shot.kind === 'text' || shot.demo || workOf(shot) || portable(shot)) return 1;
  const m = media(shot, need);
  return m.ok ? 1 : m.bad ? -1 : 0;
}
// a film is a still here: see above
const moves = (shot) => !!shot && (workOf(shot) ? workOf(shot).moves !== false : shot.demo ? turns(shot) : !!shot.work);
export { moves };
// can a worker paint it, without the page?
export const portable = (shot) =>
  !shot || (!workOf(shot) && (shot.demo ? whole && shot.demo !== 'look' : !shot.src || shot.kind === 'text' || (shot.kind !== 'video' && !refused.has(shot.src) && typeof createImageBitmap === 'function')));

const cut = (g, s, w) => {
  if (g.measureText(s).width <= w) return s;
  while (s.length > 1 && g.measureText(s + '…').width > w) s = s.slice(0, -1);
  return s.trimEnd() + '…';
};
export function wrap(g, s, w, most) {
  const out = [];
  for (const para of s.split('\n')) {
    let line = '';
    for (const word of para.split(/\s+/)) {
      const next = line ? line + ' ' + word : word;
      if (g.measureText(next).width <= w) line = next;
      else {
        if (line) out.push(line);
        line = cut(g, word, w);
      }
      if (out.length >= most) return out;
    }
    out.push(line);
  }
  return out.slice(0, most);
}
const WORDS =
  /(\/\/.*|#\s.*)|('[^']*'|"[^"]*"|`[^`]*`)|\b(const|let|var|function|return|import|export|from|class|if|else|for|while|await|async|new|def|self|pub|fn|use|struct|type|interface)\b|\b(\d[\d.]*)\b/g;
const HUES = ['#8d8673', '#a8c181', '#e0a45c', '#83b7c4'];
function codeLine(g, s, x, y) {
  let at = 0;
  const put = (t, c) => {
    g.fillStyle = c;
    g.fillText(t, x, y);
    x += g.measureText(t).width;
  };
  for (const m of s.matchAll(WORDS)) {
    if (m.index > at) put(s.slice(at, m.index), INK);
    put(m[0], HUES[m[1] ? 0 : m[2] ? 1 : m[3] ? 2 : 3]);
    at = m.index + m[0].length;
  }
  put(s.slice(at), INK);
}
function words(g, w, h, shot) {
  const text = String(shot.text || shot.alt || ''),
    kind = shot.kind,
    lines = text.replace(/\t/g, '  ').split('\n');
  g.textBaseline = 'middle';
  if (kind === 'code' || kind === 'diff') {
    g.fillStyle = '#171c1c';
    g.fillRect(0, 0, w, h);
    const n = clamp(lines.length, 7, 16),
      f = h / (n + 1.2);
    g.font = `500 ${f * 0.72}px ${MONO}`;
    lines.slice(0, n).forEach((s, i) => {
      const y = f * (i + 1.1);
      if (kind === 'diff' && /^[+-]/.test(s)) {
        g.fillStyle = s[0] === '+' ? '#29452f' : '#532a22';
        g.fillRect(0, y - f / 2, w, f + 1);
      }
      codeLine(g, s, w * 0.035, y);
    });
  } else if (kind === 'table') {
    const rows = lines.filter((s) => s.trim() && !/^[\s|:-]+$/.test(s)).map((s) => s.replace(/^\||\|$/g, '').split(/\||\t|,(?=\S)/)),
      n = clamp(rows.length, 5, 11),
      c = clamp(Math.max(...rows.map((r) => r.length)), 1, 6),
      f = h / n;
    g.fillStyle = '#f3efe4';
    g.fillRect(0, 0, w, h);
    rows.slice(0, n).forEach((r, i) => {
      g.fillStyle = i ? (i % 2 ? '#f3efe4' : '#e8e2d3') : '#2f4a3c';
      g.fillRect(0, i * f, w, f);
      g.font = `${i ? 500 : 650} ${f * 0.46}px ${SANS}`;
      g.fillStyle = i ? '#26241f' : '#f3efe4';
      r.slice(0, c).forEach((s, k) => g.fillText(cut(g, s.trim(), w / c - w * 0.03), (k + 0.12) * (w / c), (i + 0.54) * f));
    });
  } else {
    if (kind === 'page') {
      g.fillStyle = '#f5f1e7';
      g.fillRect(0, 0, w, h);
    } else stone(g, w, h);
    let f = h * clamp(1.9 / Math.sqrt(text.length + 12), 0.066, 0.17);
    const fits = () => ((g.font = `550 ${f}px ${SANS}`), wrap(g, text, w * 0.88, 99).length * f * 1.25 <= h * 0.9);
    while (!fits() && f > h * 0.05) f *= 0.95;
    const L = wrap(g, text, w * 0.88, Math.floor((h * 0.9) / (f * 1.25)));
    L.forEach((s, i) => chisel(g, s, w * 0.06, h / 2 + (i - (L.length - 1) / 2) * f * 1.25, f));
  }
}
// someone with nothing to show yet: what they are on, and the last lines they said, cut into pale stone
// A stone without a picture says one thing, cut into its face: the last thing that was said here, or what it is about.
function stone(g, w, h) {
  const G = g.createLinearGradient(0, 0, w * 0.25, h);
  G.addColorStop(0, '#cfc2a8');
  G.addColorStop(1, '#a5977b');
  g.fillStyle = G;
  g.fillRect(0, 0, w, h);
}
// letters cut with a chisel: the upper edge in shadow, the lower one catching the light
function chisel(g, s, x, y, f, ink = '#2b2219') {
  g.fillStyle = 'rgba(255,246,222,.55)';
  g.fillText(s, x, y + f * 0.035);
  g.fillStyle = ink;
  g.fillText(s, x, y);
}
const plain = (s) => (s || '').replace(/[*_`#>]+/g, '').replace(/\s+/g, ' ').trim();
export function saying(agent) {
  const line = plain(agent.line || agent.log?.at(-1)?.say),
    task = plain(agent.task);
  if (!line || line === task) return [task || line];
  return task ? [task, line] : [line];
}
function carved(g, w, h, agent) {
  stone(g, w, h);
  g.textBaseline = 'middle';
  const [big, small] = saying(agent);
  if (!big) {
    // nothing said yet: a sun, cut in
    const R = h * 0.2;
    for (const [d, c] of [[h * 0.008, 'rgba(255,246,222,.5)'], [0, '#6d5f49']]) {
      g.strokeStyle = c;
      g.lineWidth = h * 0.022;
      g.lineCap = 'round';
      g.beginPath();
      g.arc(w / 2, h / 2 + d, R * 0.55, 0, 7);
      for (let i = 0; i < 12; i++) {
        const a = (i / 12) * Math.PI * 2,
          x = Math.cos(a),
          y = Math.sin(a);
        g.moveTo(w / 2 + x * R * 0.85, h / 2 + d + y * R * 0.85);
        g.lineTo(w / 2 + x * R * (i % 2 ? 1.15 : 1.4), h / 2 + d + y * R * (i % 2 ? 1.15 : 1.4));
      }
      g.stroke();
    }
    return;
  }
  const most = small ? 2 : 4;
  let f = h * 0.18,
    L;
  for (; ; f *= 0.92) {
    g.font = `640 ${f}px ${SANS}`;
    L = wrap(g, big, w * 0.88, most + 1);
    if (L.length <= most || f < h * 0.115) break;
  }
  if (L.length > most) {
    L = L.slice(0, most);
    L[most - 1] = cut(g, L[most - 1] + '…', w * 0.88);
  }
  const f2 = h * 0.088;
  let S = [];
  if (small) {
    g.font = `540 ${f2}px ${SANS}`;
    S = wrap(g, small, w * 0.88, 3);
    if (S.length > 2) S = [S[0], cut(g, S[1] + '…', w * 0.88)];
  }
  const tall = L.length * f * 1.12 + (S.length ? h * 0.05 + S.length * f2 * 1.28 : 0);
  let y = (h - tall) / 2 + f * 0.56;
  g.font = `640 ${f}px ${SANS}`;
  for (const s of L) {
    chisel(g, s, w * 0.06, y, f);
    y += f * 1.12;
  }
  y += h * 0.05 - f * 0.56 + f2 * 0.64;
  g.font = `540 ${f2}px ${SANS}`;
  for (const s of S) {
    chisel(g, s, w * 0.06, y, f2, '#5c4e3a');
    y += f2 * 1.28;
  }
}
export function paintShot(g, w, h, shot, agent, t) {
  g.save();
  try {
    if (!shot) carved(g, w, h, agent);
    else if (workOf(shot)?.still) {
      if (workOf(shot).still(g, w, h, t) === false) return false;
    } else if (shot.demo && demo) demo(g, w, h, shot, t);
    else if (shot.src && shot.kind !== 'text') {
      const m = media(shot, 1e6, w),
        pic = w > SMALL ? m.pic : m.small || m.pic;
      if (m.bad) carved(g, w, h, agent);
      else if (!m.ok || !pic) return false;
      else fit(g, pic, w, h);
    } else words(g, w, h, shot);
  } catch {
    g.fillStyle = SLATE;
    g.fillRect(0, 0, w, h);
  } finally {
    g.restore();
  }
  return true;
}
// the newest line of the log, along the foot of the stone. white where the light gets in: the stone does the rest
export function paintLine(g, y, w, h, agent) {
  // a stone without a picture has said it already; one held out already says that it is finished, and one that asks has its answers there
  const l = agent.state === 'claims' || agent.state === 'ask' || !agent.shots?.length ? null : agent.line ? { say: agent.line } : agent.log[agent.log.length - 1];
  g.save();
  g.fillStyle = l ? '#000' : '#0f0'; // green: no line, only stone
  g.fillRect(0, y, w, h);
  if (l) {
    g.fillStyle = '#fff';
    g.textBaseline = 'middle';
    let f = h * 0.6;
    g.font = `600 ${f}px ${SANS}`;
    const k = (w * 0.95) / g.measureText(l.say).width;
    if (k < 1) g.font = `600 ${(f *= Math.max(k, 0.7))}px ${SANS}`;
    g.fillText(cut(g, l.say, w * 0.95), w * 0.025, y + h * 0.54);
  }
  g.restore();
}
export { SANS };
