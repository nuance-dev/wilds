// Slow weather, track four of album three: six players, synthesised as you listen, printed as six fields of colour.
import { stage, fonts, sound, clamp, mix, ease, rng, type } from './kit.js';

const BPM = 82,
  BEAT = 60 / BPM,
  BARS = 20,
  LONG = BARS * 4 * BEAT;
const PARTS = [
  ['Intro', 0],
  ['Verse', 4],
  ['Lift', 8],
  ['Verse', 12],
  ['Rain', 16],
];
const INK = '#17130f';
// chords, as notes counted from A
const CHORDS = [
    [5, 12, 16, 19, 24],
    [1, 8, 13, 17, 20],
    [8, 15, 19, 24, 27],
    [3, 10, 15, 19, 22],
  ],
  hz = (n, o = 0) => 110 * 2 ** (n / 12 + o);

const TRACKS = [
  { name: 'Drums', tint: '#ff5d38', size: 1.15, level: 0.9 },
  { name: 'Bass', tint: '#f7f2e4', size: 0.9, level: 0.85 },
  { name: 'Keys', tint: '#ffc21f', size: 1.05, level: 0.8 },
  { name: 'Guitar', tint: '#f3a6bf', size: 0.85, level: 0.7 },
  { name: 'Voices', tint: '#1f8a62', size: 1.2, level: 0.75 },
  { name: 'Rain', tint: '#5aa9e6', size: 0.75, level: 0.6 },
];
// what everybody plays: t and d in beats, v loudness, k which sound
function score() {
  const r = rng(0.42),
    out = TRACKS.map(() => []),
    add = (i, t, d, v, f, k) => out[i].push({ t: t + (r() - 0.5) * 0.018, d, v: v * (0.86 + r() * 0.28), f, k });
  for (let b = 0; b < BARS; b++) {
    const t = b * 4,
      c = CHORDS[b % 4],
      sec = Math.floor(b / 4),
      last = b % 4 === 3;
    if (sec > 0 && sec < 4) {
      add(0, t, 0.5, 1, 0, 'kick');
      add(0, t + 2.5, 0.5, 0.8, 0, 'kick');
      if (sec === 2) add(0, t + 1.5, 0.4, 0.6, 0, 'kick');
      add(0, t + 1, 0.4, 0.8, 0, 'snare');
      add(0, t + 3, 0.4, 0.86, 0, 'snare');
      if (last) for (let i = 0; i < 3; i++) add(0, t + 3.25 + i * 0.25, 0.2, 0.28 + i * 0.13, 0, 'snare');
      for (let i = 0; i < 8; i++) add(0, t + i / 2 + (i % 2 ? 0.07 : 0), 0.12, i % 2 ? 0.34 : 0.2, 0, 'hat');
      for (const [p, d, n] of [
        [0, 1.4, 0],
        [1.5, 0.45, 0],
        [2.5, 0.9, 7],
        [3.5, 0.4, last ? 5 : 12],
      ])
        add(1, t + p, d, 0.9, hz(c[0] + n, c[0] + n > 12 ? -2 : -1), 'bass');
    } else if (sec === 4) add(1, t, 3.6, 0.7, hz(c[0], -1), 'bass');
    if (sec !== 3 || b > 13)
      [0, ...(sec === 2 ? [1.5, 3] : [2.5])].forEach((p, j) =>
        c.slice(1).forEach((n, i) => add(2, t + p + i * 0.025, 1.9, j ? 0.36 : 0.52, hz(n, 0), 'keys')),
      );
    if (sec === 0 || sec === 1 || sec === 3 || sec === 4)
      for (let i = 0; i < 8; i++)
        if (r() < (sec === 0 ? 0.55 : 0.8)) add(3, t + i / 2, 1.2, 0.42 + 0.2 * (i % 4 === 0), hz(c[1 + ((i * 2 + (i >> 2)) % 4)], 1), 'pluck');
    if (sec === 2 || sec === 4 || (sec === 3 && b > 13)) {
      add(4, t, 3.8, 0.75, hz(c[2], 0), 'voice');
      add(4, t + 0.1, 3.7, 0.6, hz(c[4], 0), 'voice');
      if (sec === 2) add(4, t + 2, 1.9, 0.5, hz(c[3] + 12, 0), 'voice');
    }
    add(5, t, 4.4, sec === 4 ? 1 : sec === 0 ? 0.7 : 0.24, 0, 'rain');
  }
  return out;
}
const PLAN = score(),
  RES = 2400;
// loudness of each player through the song, for drawing
const WAVES = PLAN.map((list) => {
  const w = new Float32Array(RES),
    at = RES / (BARS * 4);
  for (const e of list) {
    const from = Math.floor(e.t * at),
      long = Math.ceil((e.d + 0.5) * at),
      slow = e.k === 'voice' || e.k === 'rain',
      fall = { kick: 5, snare: 7, hat: 26, bass: 1.1, keys: 1.7, pluck: 2.8 }[e.k] || 0;
    for (let i = 0; i < long; i++) {
      const j = from + i,
        b = i / at,
        a = slow
          ? ease(b / 0.9) * ease((e.d + 0.4 - b) / 0.8)
          : Math.min(1, b / 0.03) * Math.exp(-b * fall) * (b < e.d ? 1 : Math.exp(-(b - e.d) * 9));
      if (j >= 0 && j < RES) w[j] = Math.min(1, Math.hypot(w[j], a * e.v * (e.k === 'keys' ? 0.62 : 1)));
    }
  }
  return w;
});
const grit = (() => {
  const r = rng(0.9);
  return Float32Array.from({ length: RES }, () => 0.62 + 0.38 * r());
})();
const loud = (i, k) => WAVES[i][clamp(Math.floor(k * RES), 0, RES - 1)];

// rows: [{ y, h, on (0..1), level }], k: how far the song is
function paint(g, w, h, rows, k, { names = true, pad = 0, text = 1 } = {}) {
  const X = pad + (w - pad) * k,
    step = Math.max(2, w / 420),
    n = Math.ceil((w - pad) / step);
  rows.forEach((r, i) => {
    const { tint } = TRACKS[i],
      mid = r.y + r.h / 2,
      amp = r.h * 0.44 * r.level * r.on,
      shape = () => {
        g.beginPath();
        for (const s of [-1, 1])
          for (let q = 0; q <= n; q++) {
            const j = s < 0 ? q : n - q,
              a = ((j * step) / (w - pad)) * RES,
              b = Math.min(RES, a + (step / (w - pad)) * RES);
            let v = 0;
            for (let z = Math.floor(a); z < b && z < RES; z++) v = Math.max(v, WAVES[i][z] * grit[(z * (s < 0 ? 1 : 3)) % RES]);
            g.lineTo(pad + j * step, mid + s * Math.max(0.75, v * amp));
          }
        g.fill();
      };
    // ahead: ink on colour. Behind: colour on ink.
    g.fillStyle = tint;
    g.fillRect(0, r.y, w, r.h + 1);
    g.fillStyle = INK;
    shape();
    g.save();
    g.beginPath();
    g.rect(0, r.y, X, r.h + 1);
    g.clip();
    g.fillStyle = INK;
    g.fillRect(0, r.y, w, r.h + 1);
    g.fillStyle = tint;
    shape();
    g.restore();
    if (!names) return;
    const f = Math.min(r.h * 0.5, Math.min(w, h * 1.5) * 0.062) * text;
    if (f < 7) return;
    type(g, f, 800, 'Syne');
    g.textBaseline = 'middle';
    const nw = g.measureText(TRACKS[i].name).width,
      x = Math.max(12, f * 0.5);
    for (const past of [0, 1]) {
      g.save();
      g.beginPath();
      past ? g.rect(0, r.y, X, r.h) : g.rect(X, r.y, w, r.h);
      g.clip();
      g.fillStyle = past ? INK : tint;
      g.fillRect(x - f * 0.2, mid - f * 0.62, nw + f * 0.4, f * 1.24);
      g.fillStyle = past ? tint : INK;
      g.globalAlpha = 0.45 + 0.55 * r.on;
      g.fillText(TRACKS[i].name, x, mid + f * 0.04);
      if (r.on < 0.5) g.fillRect(x - f * 0.1, mid, nw + f * 0.2, Math.max(2, f * 0.09));
      g.restore();
    }
  });
}

export const ready = () => fonts('Syne');
export function still(ctx, w, h, t) {
  const k = ((t / LONG) * 0.9 + 0.36) % 1,
    quiet = Math.floor(t / 9) % 7,
    size = TRACKS.map((s, i) => s.size * (i === quiet ? 0.3 : 1) * (0.86 + 0.5 * loud(i, k))),
    sum = size.reduce((a, b) => a + b);
  let y = 0;
  paint(
    ctx,
    w,
    h,
    TRACKS.map((s, i) => {
      const r = { y, h: (size[i] / sum) * h, on: i === quiet ? 0 : 1, level: s.level };
      y += r.h;
      return r;
    }),
    k,
    { names: w > 240 },
  );
}

const CSS = `.app{background:${INK};color:#f7f2e4;font:500 17px/1.2 "W Syne",sans-serif;display:grid;grid-template-rows:auto 1fr auto}
header{display:flex;align-items:baseline;justify-content:space-between;gap:20px;
  padding:clamp(14px,2.6cqh,26px) clamp(16px,2.4cqw,34px)}h1{font-weight:800;font-size:clamp(34px,5.6cqw,84px);line-height:.9;
  letter-spacing:-.045em}header p{text-align:right}
.field{position:relative;touch-action:none;min-height:0}.field canvas{position:absolute;inset:0;width:100%;height:100%;cursor:ew-resize}
.row{position:absolute;left:0;right:0;pointer-events:none}.row button{pointer-events:auto;position:absolute}.row .m{left:0;top:0;
  bottom:0;width:clamp(120px,19cqw,280px);touch-action:none;cursor:ns-resize;color:transparent}.row .s{right:0;top:50%;height:44px;
  margin-top:-22px;padding:0 clamp(14px,2.2cqw,30px);font-weight:700}.row .s span{background:var(--t);color:${INK};padding:4px 9px}
  .row.solo .s span{background:${INK};color:var(--t)}.row .v{position:absolute;left:clamp(130px,20cqw,300px);top:50%;
  transform:translateY(-50%);background:${INK};color:var(--t);font-weight:800;font-size:22px;padding:5px 11px;opacity:0;
  transition:opacity .2s}.row .v.on{opacity:1}
footer{display:flex;align-items:center;gap:clamp(14px,2.4cqw,34px);
  padding:12px clamp(16px,2.4cqw,34px) max(12px,env(safe-area-inset-bottom))}.play{width:64px;height:64px;border-radius:50%;
  background:#f7f2e4;color:${INK};display:grid;place-items:center;flex:none}.play:active{background:#ffc21f}.play svg{width:26px;
  fill:currentColor}.time{font-weight:800;font-size:28px;min-width:3.1em;font-variant-numeric:tabular-nums}
.parts{position:relative;flex:1;height:44px}.parts button{position:absolute;top:0;height:44px;text-align:left;font-weight:600;
  border-left:2px solid #f7f2e4;padding-left:9px;opacity:.55;white-space:nowrap;overflow:hidden}.parts .on{opacity:1}
@container app (max-width:640px){header p{font-size:15px}.time{font-size:22px}
  .parts button{padding-left:6px;color:transparent;opacity:.7}.parts .on{color:inherit;overflow:visible}}`;
const PLAY = '<svg viewBox="0 0 24 24"><path d="M6 3v18l15-9z"/></svg>',
  PAUSE = '<svg viewBox="0 0 24 24"><path d="M5 4h5v16H5zM14 4h5v16h-5z"/></svg>';

export function open(el) {
  fonts('Syne');
  const st = stage(
    el,
    CSS,
    `<header><h1>Slow weather</h1><p>Album three<br>Fourth song, mix 12</p></header><div class="field"><canvas tabindex="0" role="slider" aria-label="Place in the song"></canvas>
    ${TRACKS.map((t) => `<div class="row" style="--t:${t.tint}"><button class="m" aria-label="${t.name}: tap to silence, drag up or down for loudness">${t.name}</button><div class="v"></div><button class="s"><span>Solo</span></button></div>`).join('')}</div>
    <footer><button class="play" aria-label="Play">${PLAY}</button><div class="time">0:00</div><div class="parts">${PARTS.map(([n, b], i) => `<button style="left:${(b / BARS) * 100}%;width:${(((PARTS[i + 1]?.[1] ?? BARS) - b) / BARS) * 100}%">${n}</button>`).join('')}</div></footer>`,
  );
  const { $, $$ } = st,
    desk = sound(st),
    cv = $('canvas'),
    g = cv.getContext('2d', { alpha: false }),
    rows = TRACKS.map((t) => ({ y: 0, h: 1, on: 1, level: t.level, want: t.level, mute: false, solo: false, beat: 0 })),
    els = $$('.row');
  let W = 1,
    H = 1,
    time = 0,
    playing = false,
    from = 0,
    next = [],
    chans = null,
    live = new Set(),
    wake = 1,
    hall;
  st.size($('.field'), (w, h, d) => {
    W = w;
    H = h;
    cv.width = w * d;
    cv.height = h * d;
    g.setTransform(d, 0, 0, d, 0, 0);
    wake = 1;
  });
  const heard = (r) => !r.mute && (!rows.some((o) => o.solo) || r.solo);

  const plug = () => {
    const ac = desk.ac,
      len = ac.sampleRate * 2.4,
      ir = ac.createBuffer(2, len, ac.sampleRate),
      r = rng(0.5);
    for (let c = 0; c < 2; c++) {
      const d = ir.getChannelData(c);
      for (let i = 0; i < len; i++) d[i] = (r() * 2 - 1) * (1 - i / len) ** 2.6;
    }
    hall = ac.createConvolver();
    hall.buffer = ir;
    hall.connect(desk.out);
    chans = TRACKS.map((_, i) => {
      const v = ac.createGain(),
        wet = ac.createGain();
      v.gain.value = 0;
      wet.gain.value = [0.1, 0.02, 0.28, 0.45, 0.7, 0.1][i];
      v.connect(desk.out);
      v.connect(wet).connect(hall);
      return v;
    });
    chans.noise = desk.noise(3);
  };
  const strike = (i, e, at) => {
    const ac = desk.ac,
      out = ac.createGain(),
      end = at + e.d * BEAT,
      g0 = out.gain,
      stop = [];
    out.connect(chans[i]);
    const osc = (kind, f, a = 1, det = 0, to = out) => {
      const o = ac.createOscillator(),
        v = ac.createGain();
      o.type = kind;
      o.frequency.value = f;
      o.detune.value = det;
      v.gain.value = a;
      o.connect(v).connect(to);
      o.start(at);
      stop.push(o);
      return o;
    };
    const hiss = (kind, f, q = 0.7) => {
      const s = ac.createBufferSource(),
        b = ac.createBiquadFilter();
      s.buffer = chans.noise;
      s.loop = true;
      b.type = kind;
      b.frequency.value = f;
      b.Q.value = q;
      s.connect(b).connect(out);
      s.start(at, (at * 7) % 2.5);
      stop.push(s);
      return b;
    };
    const pluck = (peak, fall) => {
      g0.setValueAtTime(0, at);
      g0.linearRampToValueAtTime(peak * e.v, at + 0.004);
      g0.setTargetAtTime(0, at + 0.006, fall);
    };
    let tail = end + 0.4;
    if (e.k === 'kick') {
      const o = osc('sine', 120);
      o.frequency.setValueAtTime(150, at);
      o.frequency.exponentialRampToValueAtTime(44, at + 0.11);
      pluck(0.95, 0.11);
    } else if (e.k === 'snare') {
      hiss('bandpass', 1900, 0.5);
      osc('triangle', 186, 0.5);
      pluck(0.5, 0.055);
    } else if (e.k === 'hat') {
      hiss('highpass', 7600);
      pluck(0.28, 0.022);
    } else if (e.k === 'bass') {
      const f = ac.createBiquadFilter();
      f.type = 'lowpass';
      f.frequency.setValueAtTime(700, at);
      f.frequency.setTargetAtTime(190, at, 0.12);
      f.connect(out);
      osc('sawtooth', e.f, 0.5, 0, f);
      osc('sine', e.f, 0.8);
      g0.setValueAtTime(0, at);
      g0.linearRampToValueAtTime(0.42 * e.v, at + 0.012);
      g0.setTargetAtTime(0, end - 0.05, 0.05);
    } else if (e.k === 'keys') {
      const m = osc('sine', e.f * 14, 0),
        d = ac.createGain(),
        o = osc('sine', e.f, 1, 4);
      d.gain.setValueAtTime(e.f * 1.6 * e.v, at);
      d.gain.setTargetAtTime(0, at, 0.09);
      m.disconnect();
      m.connect(d).connect(o.frequency);
      osc('sine', e.f, 0.7, -5);
      pluck(0.2, 0.62);
      tail = at + 3;
    } else if (e.k === 'pluck') {
      const f = ac.createBiquadFilter();
      f.type = 'lowpass';
      f.frequency.setValueAtTime(3600, at);
      f.frequency.setTargetAtTime(500, at, 0.1);
      f.connect(out);
      osc('sawtooth', e.f, 0.5, 3, f);
      osc('triangle', e.f, 0.7, -3, f);
      pluck(0.2, 0.24);
      tail = at + 1.6;
    } else if (e.k === 'voice') {
      for (const [ff, q, a] of [
        [430, 5, 1],
        [860, 7, 0.7],
        [2500, 9, 0.22],
      ]) {
        const b = ac.createBiquadFilter(),
          v = ac.createGain();
        b.type = 'bandpass';
        b.frequency.value = ff;
        b.Q.value = q;
        v.gain.value = a;
        b.connect(v).connect(out);
        for (const det of [-9, 0, 8]) {
          const o = osc('sawtooth', e.f, 0.33, det, b),
            lf = ac.createOscillator(),
            la = ac.createGain();
          lf.frequency.value = 4.7;
          la.gain.value = 9;
          lf.connect(la).connect(o.detune);
          lf.start(at + 0.5);
          stop.push(lf);
        }
      }
      g0.setValueAtTime(0, at);
      g0.linearRampToValueAtTime(0.42 * e.v, at + 0.55);
      g0.setTargetAtTime(0, end - 0.25, 0.22);
      tail = end + 1.2;
    } else {
      hiss('bandpass', 2600, 0.25);
      hiss('highpass', 6000);
      g0.setValueAtTime(0, at);
      g0.linearRampToValueAtTime(0.085 * e.v, at + 0.7);
      g0.setTargetAtTime(0, end - 0.3, 0.3);
      tail = end + 1.2;
    }
    for (const o of stop) o.stop(tail);
    const one = { out, stop };
    live.add(one);
    stop[0].onended = () => {
      live.delete(one);
      out.disconnect();
    };
  };
  const cue = () => {
    next = PLAN.map((l) => {
      const i = l.findIndex((e) => e.t * BEAT >= time - 0.02);
      return i < 0 ? l.length : i;
    });
    from = desk.ac ? desk.ac.currentTime - time + 0.06 : 0;
  };
  const hush = () => {
    for (const o of live) {
      o.out.gain.cancelScheduledValues(0);
      o.out.gain.setTargetAtTime(0, desk.ac.currentTime, 0.015);
      for (const s of o.stop)
        try {
          s.stop(desk.ac.currentTime + 0.1);
        } catch {}
    }
    live.clear();
  };
  const seek = (t) => {
    time = clamp(t, 0, LONG - 0.01);
    if (chans) hush();
    cue();
    wake = 1;
  };
  PLAN.forEach((l) => l.sort((a, b) => a.t - b.t));
  const play = (y) => {
    playing = y;
    $('.play').innerHTML = y ? PAUSE : PLAY;
    if (y) {
      if (desk.on(true) && !chans) plug();
      cue();
    } else if (chans) hush();
    wake = 1;
  };
  st.on($('.play'), 'click', () => play(!playing));
  const scrub = (e) => {
    const b = cv.getBoundingClientRect();
    seek(((e.clientX - b.left) / b.width) * LONG);
  };
  st.drag(cv, { start: scrub, move: scrub });
  $$('.parts button').forEach((b, i) =>
    st.on(b, 'click', () => {
      seek(PARTS[i][1] * 4 * BEAT);
      if (!playing) play(true);
    }),
  );
  els.forEach((o, i) => {
    const r = rows[i],
      [m, , s] = o.children,
      v = o.querySelector('.v');
    let was = 0,
      moved = false;
    st.drag(m, {
      start: () => {
        was = r.want;
        moved = false;
      },
      move: (e, dx, dy) => {
        if (Math.abs(dy) > 4) moved = true;
        if (!moved) return;
        r.want = clamp(was - dy / 160, 0, 1.2);
        r.mute = false;
        v.textContent = Math.round(r.want * 100);
        v.classList.add('on');
        wake = 1;
      },
      end: () => {
        v.classList.remove('on');
        if (!moved) {
          r.mute = !r.mute;
          if (r.mute) r.solo = false;
          show();
        }
      },
    });
    st.on(m, 'keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        e.stopPropagation();
        r.mute = !r.mute;
        show();
      }
    });
    st.on(s, 'click', () => {
      r.solo = !r.solo;
      r.mute = false;
      show();
    });
  });
  const show = () => {
    wake = 1;
    els.forEach((o, i) => o.classList.toggle('solo', rows[i].solo));
  };
  st.on(st.app, 'keydown', (e) => {
    if (e.key === ' ' && !e.target.closest('button')) {
      play(!playing);
      e.preventDefault();
    } else if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
      seek(time + (e.key === 'ArrowRight' ? 1 : -1) * BEAT * 4);
      e.preventDefault();
    } else if (/^[1-6]$/.test(e.key)) {
      rows[e.key - 1].mute = !rows[e.key - 1].mute;
      show();
    }
  });
  st.loop((dt) => {
    if (playing) {
      time = chans ? desk.ac.currentTime - from : time + dt;
      if (time >= LONG) seek(0);
      if (chans)
        PLAN.forEach((l, i) => {
          while (next[i] < l.length && l[next[i]].t * BEAT < time + 0.18) {
            const e = l[next[i]++];
            strike(i, e, Math.max(desk.ac.currentTime, from + e.t * BEAT));
          }
        });
      wake = 1;
    }
    if (wake <= 0) return;
    wake -= dt;
    const k = clamp(time / LONG),
      near = 1 - Math.exp(-dt * 11);
    let sum = 0,
      y = 0;
    rows.forEach((r, i) => {
      const on = heard(r) ? 1 : 0;
      r.on = mix(r.on, on, near);
      r.level = mix(r.level, r.want, near);
      r.beat = Math.max(playing ? loud(i, k) * r.on * r.level : 0, r.beat * Math.exp(-dt * 7));
      r.w = TRACKS[i].size * (0.2 + 0.8 * r.on) * (0.6 + 0.5 * r.level) * (1 + 0.42 * r.beat);
      sum += r.w;
      if (chans) chans[i].gain.setTargetAtTime(on * r.want * 0.9, desk.ac.currentTime, 0.03);
    });
    rows.forEach((r, i) => {
      r.h = (r.w / sum) * H;
      r.y = y;
      y += r.h;
      els[i].style.transform = `translateY(${r.y}px)`;
      els[i].style.height = r.h + 'px';
    });
    paint(g, W, H, rows, Math.max(k, 0), { text: W < 700 ? 1.25 : 1 });
    $('.time').textContent = `${Math.floor(time / 60)}:${String(Math.floor(time % 60)).padStart(2, '0')}`;
    $$('.parts button').forEach((b, i) => b.classList.toggle('on', time >= PARTS[i][1] * 4 * BEAT && time < (PARTS[i + 1]?.[1] ?? BARS) * 4 * BEAT));
  });
  return { close: st.close };
}
