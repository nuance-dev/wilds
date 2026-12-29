# The world shape

One shape for demo and real data. The 3D world only reads a World and sends Acts.
Real agents and demo agents never need different code.

## World

```js
{
  v: 1,
  mode: 'live' | 'demo',
  private?: true,        // names, words and pictures are made up, and every act is refused
  everyone?: boolean,    // true while those who finished long ago are shown too
  apps:     [App],
  projects: [Project],   // flat list; `parent` makes projects inside projects
  agents:   [Agent],     // flat list; `boss` makes the chain of command
}
```

All ids are strings, stable across restarts. Never use an array index as an id.

### Project (an island)
```js
{
  id, name,
  parent: projectId | null,
  lead: agentId | null,      // may be null: a real project often has no lead
  size,                      // agents here and in every project inside
  kind: 'code'|'game'|'film'|'science'|'words'|'design'|'data'|'shop'|'music'|'other',
  tint: '#rrggbb',           // stable, derived from id when nobody chose one
  seed: 0..1,                // stable, use it for climate and shape
  preview: Shot | null,      // the big screen
  works: [Shot],             // everything made here, newest first, at most 24
  updated: ms,
  earlier?: number,          // agents here that finished long ago and are out of sight
}
```
Helpers leave sight a day after they finish, others after three days. The newest three of a
project always stay, and so does anyone the person named, praised, scolded or approved.
A project nobody touched for a week, up to about a month, comes with its newest conversation.
`w.world.map` is where every island stands. The page sends it back with `w.place(map)` whenever it changes, so
islands keep their places in any browser.
`w.wake(project)` brings the newest twelve of them back, for that project and whatever is inside it.
`w.everyone(true)` brings all of the last week back. Open the page again after calling it.

### Agent (a character)
```js
{
  id, app: 'claude'|'codex'|'opencode'|'other'|'demo',
  name,                      // stable given name, e.g. 'Oska'
  seed: 0..1,                // stable, use it for looks
  role: 'chief'|'lead'|'scout'|'maker'|'painter'|'writer'|'judge'|'keeper',
  rank: 0..4,                // New, Steady, Senior, Lead, Chief
  project: projectId | null, // null only for the chief
  boss: agentId | null,      // sub-agents point at whoever called them
  state: 'work'|'ask'|'quiet'|'claims'|'proven'|'rest',
  why: 'one sentence',       // what the state rests on
  task: 'a few words',
  line: 'one sentence',      // the last thing it said, or its task. Never what a program printed
  ask: null | { id, kind: 'choice'|'allow'|'text', q, options: [string], detail?: string, t?: ms }, // t: waiting since
  log:   [{ t, say, kind }], // newest last, at most 40 here. kind: read|make|run|look|say|you|fail|done
  shots: [Shot],             // newest last, at most 12 here
  praise, scold,             // counts
  can: ['say','allow','stop','fire','replace','praise','scold'], // show only these; empty when Wilds can only watch
  since: ms, updated: ms,
  busy?: ms,                 // when the turn that runs now began. Only while state is 'work', and only if its app recorded it
  model?: string,
}
```
States, from what the app records:
- `work` a turn is running. `ask` it is blocked until you answer. `rest` it is idle.
- `claims` it says it is done, and no check has passed since its last change.
- `proven` it is done, and a test, build or check passed after its last change.
- `quiet` it fell silent mid-work or its window closed. Wilds can't know more than that.

### Shot (an image, a video, a page, or text drawn as a screen)
```js
{ id, t, kind: 'image'|'video'|'sound'|'page'|'file'|'code'|'text'|'diff'|'table', src?: url, text?: string, w?, h?, alt, by?: agentId }
```
`works` also holds files nobody mentioned: Wilds looks in the project's own folder, never
outside it, for things made while an agent was working there. A `file` (PDF, Word, 3D) has only
a name. `text` and `table` carry the beginning in `text` and the whole in `src`, as plain text.
`src` works in <img>, <video>, or a sandboxed <iframe> for `page`. A `page` may also be an
address such as `http://localhost:3000/`: something the agent is running right now.
When there is no `src`, draw `text`. Text is written by agents: use textContent, never innerHTML.

## Using it

```js
import { connect } from './live.js'      // served beside the world
const w = await connect({ demo })         // demo: a World to use when nobody is connected
                                          // connect({ demo, reading }): reading({ done, total, agents, projects })
                                          // is called while the history is read; connect() resolves after it
w.world                                   // current World; w.agent(id), w.project(id)
w.on('change', ({ agents, projects }) => {}) // Sets of changed ids; missing ids left the world
await w.act(agentId, 'praise')            // see verbs
await w.hire({ project, role, text, app? })
await w.tell(text, files)                 // to the coordinator: it picks who does what
```

`w.open(id)` opens a Shot in the person's own app for it, a project's folder, or an agent's
own conversation. Only Codex has a link for that. For everyone else the project's folder opens. Same answer as an act.

`w.rename(id, name)` gives an agent or a project the person's own name for it. It stays through
restarts and tidying, and an empty name brings the old one back. Same answer as an act. In the
world, click the name of the island you are at. No folder is ever renamed.

`w.history(id)` resolves to everything an agent did, oldest first, at most 2,000 lines:
`[{ t, say, kind, text?, shots? }]`. `text` is the full words behind a short `say`, and `shots`
is what it made at that moment. It is read from disk each time, so ask only when it is opened.

`option` is the index of the choice. `w.means(agentId, verb)` gives one true sentence about
what an action does in the app that agent lives in, for whoever wants to know before pressing.
The words live in `src/means.js`.

`w.hide(on)` turns private mode on or off and opens the page again. While it is on, Wilds sends only who is
where, in which state and since when (src/veil.js), and the page lends them the demo's work (web/private.js).
There is no `w.rename`, `w.open` or `w.history` then.

`w.setup()` reads which apps are connected, `w.tidy()` sorts names and roles with the person's
own AI, `w.quit()` closes Wilds. `/connect.html` is the page for all of that. The demo has none
of these three.

Every agent, watched or connected, can be renamed, opened, read back and accepted. `accept` means
the person looked: `claims` becomes `proven`, until its next change. The agent isn't told.

Verbs: `accept`, `praise {text?}`, `scold {text?}`, `say {text, files}`, `answer {ask, option | text}`,
`allow {ask}`, `deny {ask, text?}`, `stop`, `fire`, `rehire`, `replace {text?}`.
`rehire` undoes `fire`: the agent is no longer in `w.world.agents`, but its id still works for this.
`files` are File or Blob objects (paste, drop, camera, recorded voice).

Every act resolves to `{ ok, when, say }`:
`when: 'now' | 'next'` ('next' means the agent hears it at its next step), and
`say` is a short line you can show, such as 'Heard' or 'Can only watch this one'.

In demo mode the same calls change the demo World, so the UI has one path.

## Scale
Expect 1 to 2,000 agents, changes in batches at most 4 times a second, projects of 1 to
500, and most agents without shots. Names and looks must not change between sessions.
