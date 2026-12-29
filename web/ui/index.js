// The controls: a stone tag for whoever you look at, names you can change, and the work itself.
import { mountWork } from './work.js';
import { mountTag, edit } from './tag.js';
import { mountGod } from './god.js';
import { mountWhisper } from './whisper.js';
import { mountKeys } from './keys.js';
import { mountSea } from './sea.js';
import { mountPrivate } from './private.js';
export function mount({ S, w }) {
  const work = mountWork({ S, w }),
    root = Object.assign(document.createElement('div'), { id: 'ui' });
  document.body.append(root);
  const tag = mountTag({ S, w, work, root }),
    whisper = mountWhisper({ S, w, work, tag }),
    keys = mountKeys({ S, w, work, tag, whisper }),
    god = mountGod({ S, w, work, root, whisper }),
    sea = mountSea({ S, w, root, next: tag.next }),
    told = mountPrivate({ S, w });
  // the Chief is not one of the crowd: whoever asks for it gets the god
  const open = S.open;
  S.open = (id) => (w.agent(id)?.role === 'chief' ? god.call() : open(id));
  // whoever changes a project's name, you, its own app or an empty field, the painted one follows
  const names = new Map(w.world.projects.map((p) => [p.id, p.name])),
    called = (id, name) => names.get(id) !== name && (names.set(id, name), S.renamed?.(id, name));
  w.on('change', ({ projects }) => {
    for (const id of projects) if (names.has(id) && w.project(id)) called(id, w.project(id).name);
  });
  // a name that is painted on the world becomes a field in the same place
  S.onName = ({ project, x, y, size }) => {
    if (!w.rename) return;
    const at = Object.assign(document.createElement('b'), { className: 'land' });
    at.style.cssText = `left:${x}px;top:${y}px;font-size:${Math.max(18, Math.min(64, size))}px`;
    root.append(at);
    S.renamed?.(project, ' '); // the painted one makes way for the field
    edit(
      at,
      w.project(project)?.name ?? '',
      async (s) => {
        const r = await w.rename(project, s);
        if (r?.ok && s) called(project, s);
      },
      () => {
        at.remove();
        S.renamed?.(project, names.get(project) ?? w.project(project)?.name ?? '');
      },
    );
  };
  return { work, tag, whisper, keys, god, step: (dt) => (tag.step(dt), sea.step(), told(), god.step(dt)) };
}
