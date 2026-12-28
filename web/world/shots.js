// Any shot, drawn on a canvas: a picture, a frame of film, or words set as a screen. This is the only door between the world and demo/.
import { clamp, hash } from './util.js';

const INK = '#e9e2d3',
  DIM = '#a39a88',
  SLATE = '#1d2322',
  SANS = '"Host Grotesk", system-ui, sans-serif',
  MONO = 'ui-monospace, "SF Mono", Menlo, Consolas, monospace';
let demo = null,
  works = null;
export async function openShots() {
  const get = (f) => import(f).catch(() => null);
  const [a, b] = await Promise.all([get('../demo/shots.js'), get('../demo/works/index.js')]);
  demo = a?.paint;
  works = b?.works || null;
  if (demo) return;
  const [s, p] = await Promise.all([get('../demo/screens.js'), get('../demo/projects.js')]);
  if (s?.drawScreen && p?.PROJECTS)
    demo = (g, w, h, shot, t) => {
      const P = p.PROJECTS.find((q) => q.kind === shot.demo) || p.PROJECTS[hash(String(shot.demo)) % p.PROJECTS.length];
      s.drawScreen(g, w, h, P, hash(shot.id) % P.screens.length, t);
    };
}
export const workOf = (shot) => (shot?.work && works?.[shot.work]) || null;

// pictures and films are fetched once and kept while someone looks at them
const kept = new Map();
function media(shot) {
  let m = kept.get(shot.src);
  if (!m) {
    const film = shot.kind === 'video';
    m = { el: document.createElement(film ? 'video' : 'img'), ok: false, film };
    kept.set(shot.src, m);
    const done = () => (m.ok = true);
    if (film) {
      Object.assign(m.el, { muted: true, loop: true, playsInline: true, preload: 'auto' });
      m.el.addEventListener('loadeddata', done, { once: true });
      m.el.play?.().catch(() => {});
    } else m.el.decoding = 'async';
    m.el.addEventListener('load', done, { once: true });
    m.el.addEventListener('error', () => (m.bad = true), { once: true });
    m.el.src = shot.src;
    if (kept.size > 80) {
      const [k, old] = kept.entries().next().value;
      old.el.removeAttribute('src');
      kept.delete(k);
    }
  }
  return m;
}
const moves = (shot) => !!shot && (!!shot.demo || !!shot.work || shot.kind === 'video');
export { moves };

function cover(g, el, w, h) {
  const W = el.videoWidth || el.naturalWidth || 1,
    H = el.videoHeight || el.naturalHeight || 1,
    s = Math.max(w / W, h / H),
    tall = H / W > 1.1; // a phone screen shows its top, not its middle
  g.drawImage(el, (w - W * s) / 2, tall ? 0 : (h - H * s) / 2, W * s, H * s);
}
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
    g.fillStyle = kind === 'page' ? '#f5f1e7' : SLATE;
    g.fillRect(0, 0, w, h);
    const f = h * clamp(1.9 / Math.sqrt(text.length + 12), 0.066, 0.17);
    g.font = `550 ${f}px ${SANS}`;
    const L = wrap(g, text, w * 0.88, Math.floor((h * 0.9) / (f * 1.25)));
    g.fillStyle = kind === 'page' ? '#24221d' : INK;
    L.forEach((s, i) => g.fillText(s, w * 0.06, h / 2 + (i - (L.length - 1) / 2) * f * 1.25));
  }
}
// someone with nothing to show yet: what they are on, and the last lines they said, cut into pale stone
function carved(g, w, h, agent) {
  const G = g.createLinearGradient(0, 0, 0, h);
  G.addColorStop(0, '#e3d8c1');
  G.addColorStop(1, '#cfc1a5');
  g.fillStyle = G;
  g.fillRect(0, 0, w, h);
  g.textBaseline = 'middle';
  const f = h * 0.15;
  g.font = `640 ${f}px ${SANS}`;
  const top = wrap(g, agent.task || agent.name, w * 0.88, 2);
  g.fillStyle = '#2a231b';
  top.forEach((s, i) => g.fillText(s, w * 0.06, h * 0.17 + i * f * 1.1));
  g.font = `500 ${h * 0.082}px ${SANS}`;
  const log = agent.log.slice(top.length > 1 ? -3 : -4);
  log.forEach((l, i) => {
    g.fillStyle = i === log.length - 1 ? '#4d412f' : '#80725a';
    g.fillText(cut(g, l.say, w * 0.88), w * 0.06, h * 0.9 - (log.length - 1 - i) * h * 0.118);
  });
}
// false when the picture is still on its way: ask again later
export function paintShot(g, w, h, shot, agent, t) {
  g.save();
  try {
    if (!shot) carved(g, w, h, agent);
    else if (workOf(shot)?.still) {
      if (workOf(shot).still(g, w, h, t) === false) return false;
    } else if (shot.demo && demo) demo(g, w, h, shot, t);
    else if (shot.src && shot.kind !== 'text') {
      const m = media(shot);
      if (m.bad) words(g, w, h, { kind: 'text', text: shot.alt || 'Picture not found' });
      else if (!m.ok) return false;
      else cover(g, m.el, w, h);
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
  // a stone held out already says that it is finished, and one that asks has its answers there
  const l = agent.state === 'claims' || agent.state === 'ask' ? null : agent.log[agent.log.length - 1];
  g.save();
  g.fillStyle = '#000';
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
