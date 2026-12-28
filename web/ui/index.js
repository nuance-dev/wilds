// The controls: a stone tag for whoever you look at, names you can change, and the work itself.
import { mountWork } from './work.js';
import { mountTag, edit } from './tag.js';
import { mountGod } from './god.js';
import { mountWhisper } from './whisper.js';
import { mountKeys } from './keys.js';
export function mount({ S, w }) {
  const work = mountWork({ S, w }),
    root = Object.assign(document.createElement('div'), { id: 'ui' });
  document.body.append(root);
  const tag = mountTag({ S, w, work, root }),
    whisper = mountWhisper({ S, w, work, tag }),
    keys = mountKeys({ S, w, work, tag, whisper }),
    god = mountGod({ S, w, work, root, whisper });
  // the Chief is not one of the crowd: whoever asks for it gets the god
  const open = S.open;
  S.open = (id) => (w.agent(id)?.role === 'chief' ? god.call() : open(id));
  // a name that is painted on the world becomes a field in the same place
  S.onName = ({ project, x, y, size }) => {
    const at = Object.assign(document.createElement('b'), { className: 'land' });
    at.style.cssText = `left:${x}px;top:${y}px;font-size:${Math.max(18, Math.min(64, size))}px`;
    root.append(at);
    edit(at, w.project(project)?.name ?? '', async (s) => {
      const r = await w.rename?.(project, s);
      if (r?.ok) S.renamed?.(project, w.project(project)?.name ?? s);
    });
    new MutationObserver((_, o) => at.isConnected && (at.remove(), o.disconnect())).observe(root, { childList: true });
  };
  return { work, tag, whisper, keys, god, step: (dt) => (tag.step(dt), god.step(dt)) };
}
