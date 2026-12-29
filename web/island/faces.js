// Whoever lives there is on the water before the island is: their own faces, as they are read. When the land comes up,
// each one goes to its spirit, so everybody has seen who is who before the first word.
import { avatar } from './poster.js';

const soft = (x) => ((x = Math.max(0, Math.min(1, x))), x * x * (3 - 2 * x));
export function faces() {
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (window.__still && !window.__open) return null;
  const small = innerWidth < 640,
    most = small ? 11 : 22,
    all = [],
    root = Object.assign(document.createElement('div'), { id: 'faces' }),
    size = small ? 44 : 54;
  root.setAttribute('aria-hidden', 'true');
  let S = null,
    gone = false,
    start = 0,
    t = 0;
  // a loose ring on the water, the first ones in front. It turns slowly, and opens as more of them come
  const add = (agents) => {
    let n = 0;
    for (const a of agents) {
      const F = all.find((f) => f.a.login.toLowerCase() === a.login.toLowerCase());
      if (F) F.a = a;
      else if (all.length < most && !gone) all.push(one(a, all.length, n++));
    }
    for (const F of all) F.k = F.i / all.length;
  };
  const one = (a, i, turnOf) => {
    const im = Object.assign(new Image(), { alt: '', width: size, height: size, decoding: 'async' }),
      F = { a, i, k: 0, im, on: 0, far: 0, turn: Math.PI * (0.5 + 2 * ((i * 0.382) % 1)), ok: false };
    im.onload = () => (F.ok = true);
    im.onerror = () => im.remove();
    im.src = avatar(a.login);
    im.style.opacity = 0;
    im.style.setProperty('--i', turnOf);
    root.append(im);
    return F;
  };
  document.body.append(root);
  const put = (dt) => {
    t += dt;
    const W = innerWidth,
      H = innerHeight,
      up = S?.opening?.t;
    let left = 0;
    for (const F of all) {
      if (!F.ok || F.done) continue;
      left++;
      F.on = Math.min(1, F.on + dt * 3);
      F.far += ((all.length < 2 ? 0 : 0.55 + 0.45 * ((F.i * 0.618) % 1)) - F.far) * (1 - Math.exp(-dt * 3));
      const turn = F.turn + (calm ? 0 : t * 0.07);
      F.x = Math.cos(turn) * F.far;
      F.y = Math.sin(turn) * F.far;
      // farther out on the water is smaller
      const deep = 0.78 + 0.3 * F.y,
        bob = calm ? 0 : Math.sin(t * 1.5 + F.i * 1.7) * 3;
      let x = W / 2 + F.x * Math.min(W * 0.4, 460),
        y = H * 0.6 + F.y * H * 0.13 + bob,
        s = deep,
        o = soft(F.on);
      if (up !== undefined) {
        const goes = soft((up - 0.9 - F.k * 0.9) / 1.5),
          to = goes > 0 && S.where(F.a.id);
        if (to) {
          x += (to[0] - x) * goes;
          y += (to[1] - y) * goes - Math.sin(goes * Math.PI) * H * 0.07;
          s += (Math.max(9, Math.min(size, to[2])) / size - s) * goes;
        }
        o *= 1 - soft((up - 2.75 - F.k * 1.1) / 0.6);
        if (o <= 0) F.done = true;
      }
      F.im.style.transform = `translate(${(x - size / 2).toFixed(1)}px,${(y - size / 2).toFixed(1)}px) scale(${s.toFixed(3)})`;
      F.im.style.opacity = o.toFixed(2);
      F.im.style.zIndex = Math.round(F.y * 50 + 50);
    }
    return left;
  };
  const end = () => ((gone = true), root.remove());
  // on its own until the world comes up, then in step with it
  const tick = (now) => {
    if (gone || S?.opening) return;
    if (start) put(Math.min(0.05, (now - start) / 1000));
    start = now;
    requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
  return {
    add,
    end,
    join(world) {
      S = world;
    },
    step(dt) {
      if (gone || !S?.opening) return;
      put(dt);
      if (!document.documentElement.classList.contains('rising') && S.opening) (root.style.opacity = 0), setTimeout(end, 400), (gone = true);
    },
  };
}
