// Right-click, or press and hold, anywhere: whoever leads there steps forward and listens, and what you
// type is written in the ground at their feet. Enter says it. There is nothing on the glass at all.
import { hearer } from './reply.js';

const el = (tag, cls, more) => Object.assign(document.createElement(tag), { className: cls ?? '' }, more);

export function mountWhisper({ S, w, work, tag }) {
  // The field is real, for every keyboard, language and screen reader. Only its picture is in the world.
  const field = el('textarea', 'whisper', { rows: 1, enterKeyHint: 'send', autocapitalize: 'sentences', spellcheck: false, hidden: true }),
    told = el('p', 'whisper');
  field.setAttribute('aria-label', 'Message');
  told.setAttribute('role', 'status');
  document.body.append(field, told);
  const drafts = new Map();
  let who = null,
    files = [],
    busy = false,
    over = 0,
    waits = null;

  let soon;
  const write = () => {
    if (!who || busy) return;
    S.ink.write(field.value, { caret: field.selectionStart, name: who.name, pics: files });
    clearTimeout(soon);
    soon = setTimeout(room, 90); // once the last line has its place
  };
  function open(x, y, more) {
    if (work.on) return;
    const h = S.hear(x, y);
    if (h?.sea && S.onSea) return S.onSea({ x, y });
    const a = h && w.agent(h.agent);
    if (!a) return;
    if (h.open) return tag.say?.();
    const can = !a.can || a.can.includes('say') ? a : hearer(w, {}, { project: a.project });
    begin(can ?? a, h.at);
    if (!can) return end("Can't hear you here", 2200);
    if (more?.length) take(more);
  }
  function begin(a, at) {
    if (who) close();
    clearTimeout(over);
    busy = false;
    who = a;
    waits = null;
    if (a.hears) (S.hush(), S.ink.open(Object.assign(at.clone(), { wet: 1 })));
    else S.listen(a.id, at);
    const d = drafts.get(a.id);
    field.value = d?.text ?? '';
    files = d?.files ?? [];
    field.hidden = false;
    field.setAttribute('aria-label', 'To ' + a.name);
    field.focus({ preventScroll: true });
    write();
  }
  function close() {
    if (!who) return;
    if (!busy) drafts.set(who.id, { text: field.value, files });
    clearTimeout(over);
    who = null;
    busy = false;
    field.blur();
    field.hidden = true;
    S.lift = 0;
    S.hush();
  }
  // their words, in the same place, then the ground is as it was
  function end(words, ms) {
    busy = true;
    told.textContent = words;
    S.ink.open(S.ink.at);
    S.ink.write(words, { pale: true, pics: [] });
    clearTimeout(over);
    over = setTimeout(close, ms);
  }
  async function send() {
    const text = field.value.trim();
    if (busy || (!text && !files.length)) return;
    busy = true;
    const a = who,
      t = Date.now();
    S.ink.send();
    const [r] = await Promise.all([(a.hears ? a.hears(text || 'Look at this', files.map((f) => f.file)) : w.act(a.id, 'say', { text: text || 'Look at this', files: files.map((f) => f.file) })).catch(() => null), new Promise((k) => setTimeout(k, 1050))]);
    if (who !== a) return;
    if (!r?.ok) {
      busy = false;
      S.ink.open(S.ink.at);
      write();
      return end2(r?.say ?? 'Not sent');
    }
    drafts.delete(a.id);
    field.value = '';
    files = [];
    if (a.hears) return close();
    S.heard(a.id);
    waits = { id: a.id, t };
    end(r.say ?? 'Heard', 1500);
  }
  // it did not go: say so for a moment, then give the words back
  function end2(words) {
    busy = true;
    told.textContent = words;
    S.ink.write(words, { pale: true, pics: [] });
    clearTimeout(over);
    over = setTimeout(() => ((busy = false), S.ink.open(S.ink.at), write()), 1900);
  }
  async function take(list) {
    const a = who;
    for (const file of [...list].filter((f) => f.size).slice(0, 8 - files.length)) {
      const img = /^image\//.test(file.type) ? await createImageBitmap(file, { resizeHeight: 192 }).catch(() => null) : null;
      if (who !== a) return;
      files.push({ file, img, ext: file.name.split('.').at(-1).slice(0, 5) });
    }
    write();
  }

  S.onCall = (x, y) => (x == null ? who && field.focus({ preventScroll: true }) : open(x, y));
  S.onTap = () => who && (close(), true);
  field.oninput = write;
  const moved = () => document.activeElement === field && write();
  document.addEventListener('selectionchange', moved);
  field.onkeydown = (e) => {
    e.stopPropagation();
    if (e.isComposing) return;
    if (e.key === 'Escape') close();
    else if (e.key === 'Enter' && !e.shiftKey) send();
    else if (e.key === 'Backspace' && !field.value && files.length) (files.pop(), write());
    else return;
    e.preventDefault();
  };
  field.onpaste = (e) => {
    e.stopPropagation();
    if (!e.clipboardData.files.length) return;
    e.preventDefault();
    take(e.clipboardData.files);
  };
  // drop a file on anyone and they are listening
  const canvas = document.getElementById('gl'),
    drag = (e) => {
      if (work.on || ![...e.dataTransfer.types].includes('Files')) return;
      e.preventDefault();
      e.dataTransfer.dropEffect = 'copy';
      if (e.type !== 'drop') return;
      if (who) take(e.dataTransfer.files);
      else open(e.clientX, e.clientY, e.dataTransfer.files);
    };
  for (const t of ['dragover', 'drop']) canvas.addEventListener(t, drag);
  // a finger that lets go sends a mouse after it, and that would take the keyboard away again
  const keep = (e) => who && e.preventDefault();
  canvas.addEventListener('mousedown', keep);
  // room above a phone's keyboard
  const vv = window.visualViewport,
    room = () => {
      const under = vv ? Math.max(0, innerHeight - vv.height - vv.offsetTop) : 0;
      if (!who) return void (S.lift = 0);
      const y = (S.ink.foot?.() ?? 0) + (S.lifted || 0);
      S.lift = Math.max(0, y - (innerHeight - under) + 24);
    };
  vv?.addEventListener('resize', room);
  // what they answer a little later is written there too, if nobody is talking
  const stop = w.on('change', ({ agents }) => {
    if (!waits || who || work.on || !agents.has(waits.id)) return;
    const a = w.agent(waits.id),
      l = a?.log.findLast((q) => (q.kind === 'say' || q.kind === 'done') && q.t >= waits.t);
    if (!l) return;
    waits = null;
    if (S.opened() === a.id) return;
    who = a;
    S.listen(a.id);
    end(l.say, 4200);
  });
  return {
    open,
    /** somebody who is not one of the crowd: { id, name, hears(text, files) }, and the water their words lie on */
    to(ear, at, list) {
      if (who !== ear) begin(ear, at);
      if (list?.length) take(list);
    },
    get ear() {
      return who;
    },
    close,
    get on() {
      return !!who;
    },
    end() {
      close();
      stop();
      document.removeEventListener('selectionchange', moved);
      vv?.removeEventListener('resize', room);
      for (const t of ['dragover', 'drop']) canvas.removeEventListener(t, drag);
      canvas.removeEventListener('mousedown', keep);
      field.remove();
      told.remove();
      S.onCall = S.onTap = null;
    },
  };
}
