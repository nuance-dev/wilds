// A made-up week of someone's real life with agents: long conversations, wrapped messages,
// folders that are gone, one folder that holds everything, old questions.
import assert from 'node:assert/strict'
import { mkdirSync, mkdtempSync, rmSync, utimesSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { test } from 'node:test'

const home = mkdtempSync(join(tmpdir(), 'wilds-history-'))
process.env.CLAUDE_CONFIG_DIR = join(home, '.claude')
process.env.CODEX_HOME = join(home, '.codex')
const { Claude } = await import('../src/apps/claude.js')
const { Codex } = await import('../src/apps/codex.js')
const { Gallery } = await import('../src/gallery.js')
const { Media } = await import('../src/media.js')
const { nameFor } = await import('../src/people.js')
const { World } = await import('../src/world.js')
const { Work } = await import('../src/work.js')

const HOUR = 3_600_000, now = Date.now()
const all = join(home, 'projects')
const file = (path, bytes, ago = 1) => { mkdirSync(dirname(path), { recursive: true }); writeFileSync(path, typeof bytes === 'number' ? 'x'.repeat(bytes) : bytes); utimesSync(path, (now - ago * HOUR) / 1000, (now - ago * HOUR) / 1000) }
let made = 0
function claude(cwd, { ask, ago = 1, last = 'All done.', long = 0, tools = [] }) {
  const id = `00000000-0000-4000-8000-${String(++made).padStart(12, '0')}`
  const entry = (type, message, minutes) => JSON.stringify({ type, message, cwd, sessionId: id, timestamp: new Date(now - ago * HOUR - minutes * 60_000).toISOString() })
  const lines = [JSON.stringify({ type: 'mode', mode: 'normal' }), entry('user', { role: 'user', content: ask }, 50)]
  for (const [i, [name, input, content = 'ok']] of tools.entries()) {
    lines.push(entry('assistant', { role: 'assistant', content: [{ type: 'tool_use', id: `t${i}`, name, input }] }, 40), entry('user', { role: 'user', content: [{ type: 'tool_result', tool_use_id: `t${i}`, content }] }, 40))
  }
  for (let i = 0; i < long; i++) lines.push(entry('assistant', { role: 'assistant', content: [{ type: 'text', text: 'y'.repeat(1000) }] }, 30))
  lines.push(entry('assistant', { role: 'assistant', stop_reason: 'end_turn', content: [{ type: 'text', text: last }] }, 0))
  file(join(home, '.claude', 'projects', cwd.replace(/[^\w]/g, '-'), `${id}.jsonl`), `${lines.join('\n')}\n`, ago)
  return `claude:${id}`
}

const repo = (name) => { mkdirSync(join(all, name, '.git'), { recursive: true }); return join(all, name) }
const film = repo('harbour-trailer'), game = repo('moon-game'), site = repo('site'), copy = repo('site-copy')
const gone = join(home, 'throwaway'); mkdirSync(gone)

const long = claude(game, { ago: 30, long: 700, ask: [{ type: 'text', text: '<system-reminder>\nBe nice.\n</system-reminder>' }, { type: 'text', text: 'Make the moon bounce softer' }] })
const wrapped = claude(film, { ask: '<session-context nonce="a1">\nrules\n</session-context>\n<wake reason="mention">\n<message trigger="true" from="human">Cut the harbour trailer to 30 seconds</message>\n</wake>' })
const inside = claude(film, { ask: '<uploaded_files>\n<file>a.mov</file>\n</uploaded_files>\nGrade the storm scene' })
const onlyApp = claude(site, { ask: '<local-command-stdout>ok</local-command-stdout>' })
const oldAsk = claude(site, { ago: 144, ask: 'Pick a blue', last: 'Two blues work here. Which one do you want?' })
const newAsk = claude(site, { ago: 1, ask: 'Pick a green', last: 'Two greens work here. Which one do you want?' })
const holder = claude(all, { ask: 'Tell me what is in here' })
const lost = claude(gone, { ask: 'Try something quickly' })
const reader = claude(site, { ask: 'Make it nice', tools: Array.from({ length: 8 }, (_, i) => ['Read', { file_path: `/x/${i}.js` }]) })
const tester = claude(site, { ask: 'Make it nice', tools: Array.from({ length: 6 }, () => ['Bash', { command: 'npm test' }]) })
const author = claude(site, { ask: 'Make it nice', tools: Array.from({ length: 6 }, (_, i) => ['Write', { file_path: join(site, `post-${i}.md`), content: 'words' }]) })
claude(copy, { ask: 'Same again' })
const coded = claude(site, { ask: '<wake>\n<message trigger="true" from="human">It&amp;#39;s too dark &amp; cold</message>\n</wake>' })
const moon = claude(repo('moon/game'), { ask: 'One more level' }), star = claude(repo('star/game'), { ask: 'One more star' })
const early = claude(repo('../passing/try-1'), { ago: 5, ask: 'Try it' }), now1 = claude(repo('../passing/try-2'), { ago: 0.1, ask: 'Try it now' })
for (let i = 0; i < 4; i++) file(join(film, `cut-${i}.mp4`), 9000 + i, 1.2)
for (let i = 0; i < 20; i++) file(join(film, 'sound', `wave ${String.fromCharCode(97 + i)}.wav`), 9000 + i, 1.1 + i / 100)
file(join(game, 'project.godot'), 'x'); for (let i = 0; i < 6; i++) file(join(game, `s${i}.gd`), 'x')
file(join(game, 'textures', 'moon.png'), 9000, 30.2); file(join(game, 'rock_normal.png'), 9000, 30.2); file(join(game, 'title screen.png'), 9000, 30.2)
file(join(site, 'README.md'), 900, 1.2); file(join(site, 'home.png'), 9100, 1.4); file(join(copy, 'home.png'), 9100, 1.1)
const DAY = 24 * HOUR
const lastMonth = ['paper-kites', 'tin-whistles', 'throwaway-2', 'last-summer'].map(repo)
claude(lastMonth[0], { ago: 480, ask: 'Fold the first kite' })
claude(lastMonth[0], { ago: 240, ask: 'Paint the kite' }); claude(site, { ago: 300, ask: 'Long ago' }); claude(lastMonth[2], { ago: 250, ask: 'Gone too' }); claude(lastMonth[3], { ago: 24 * 60, ask: 'Too long ago' })
rmSync(gone, { recursive: true }); rmSync(lastMonth[2], { recursive: true })

const day = new Date(now - HOUR)
const codex = (n, about, lines, day = new Date(now - HOUR), ago = 1) => {
  // Rollouts.find reads the session date from the first 48 bits of the id.
  const born = day.getTime().toString(16).padStart(12, '0')
  const id = `${born.slice(0, 8)}-${born.slice(8)}-7b43-a509-${String(n).padStart(12, '0')}`
  const all = [['session_meta', { id, cwd: site, timestamp: day.toISOString(), base_instructions: { text: 'z'.repeat(20_000) }, ...about }],
    ['response_item', { type: 'message', role: 'user', content: [{ type: 'input_text', text: '<environment_context>\n<cwd>/x</cwd>\n</environment_context>' }] }], ...lines]
  file(join(home, '.codex', 'sessions', String(day.getFullYear()), String(day.getMonth() + 1).padStart(2, '0'), String(day.getDate()).padStart(2, '0'), `rollout-x-${id}.jsonl`),
    `${all.map(([type, payload]) => JSON.stringify({ timestamp: day.toISOString(), type, payload })).join('\n')}\n`, ago)
  return `codex:${id}`
}
const asked = (text) => ['response_item', { type: 'message', role: 'user', content: [{ type: 'input_text', text }] }]
const done = (item) => ['event_msg', { type: 'item_completed', item }]
const older = codex(1, { source: 'exec' }, [
  asked('Make the footer sticky'),
  ['response_item', { type: 'function_call', name: 'exec_command', call_id: 'c1', arguments: '{"cmd":"npm test"}' }],
  ['response_item', { type: 'function_call_output', call_id: 'c1', output: 'Process exited with code 0\nOutput:\nok' }],
  ['event_msg', { type: 'task_complete', last_agent_message: 'The footer sticks.' }],
])
const newer = codex(2, { source: 'vscode' }, [
  asked('Paint the hero blue'), done({ type: 'UserMessage', content: [{ type: 'text', text: 'Paint the hero blue' }] }),
  ...Array.from({ length: 700 }, () => done({ type: 'Reasoning', content: 'q'.repeat(900) })),
  done({ type: 'CommandExecution', command: ['/bin/zsh', '-lc', 'npm test'], exit_code: 1, aggregated_output: '2 failed', parsed_cmd: [{ type: 'unknown', cmd: 'npm test' }] }),
  done({ type: 'FileChange', changes: { [join(site, 'hero.css')]: { type: 'update', unified_diff: '+blue' } } }),
  done({ type: 'ImageView', path: join(site, 'home.png') }),
  done({ type: 'Extension', kind: 'web', query: 'blue' }),
  ['event_msg', { type: 'task_complete', last_agent_message: 'It is blue now.' }],
])
const helper = codex(3, { source: { subagent: {} }, parent_thread_id: newer.slice(6), agent_nickname: 'Ada' }, [asked('Find the blue'), ['event_msg', { type: 'task_started' }]])
// It began eleven days ago and is still at it. Its helpers get their job in a form only Codex can read.
const boss = codex(4, { source: 'vscode' }, [asked('Run the whole launch')], new Date(now - 11 * 24 * HOUR))
const quiet = codex(5, { source: { subagent: {} }, parent_thread_id: boss.slice(6), agent_path: '/root/check_the_links' }, [['response_item', { type: 'agent_message', content: [{ type: 'input_text', text: 'Message Type: NEW_TASK' }, { type: 'encrypted_content', encrypted_content: 'zz' }] }]])
const late = codex(6, { source: 'vscode' }, [...Array.from({ length: 500 }, () => ['world_state', { full: 'w'.repeat(900) }]), done({ type: 'UserMessage', content: [{ type: 'text', text: 'Name the boat' }] })])
const weeks = (n, cwd, ask, days, more = {}) => codex(n, { source: 'vscode', cwd, ...more }, [asked(ask)], new Date(now - days * DAY), days * 24)
weeks(7, lastMonth[1], 'Cut the first whistle', 20)
const whistle = weeks(8, lastMonth[1], 'Tune the whistle', 12)
weeks(9, lastMonth[1], 'Hold the whistle', 11, { source: { subagent: {} }, parent_thread_id: 'x' })
const otherKite = weeks(10, lastMonth[0], 'Another kite', 9)

const passing = (root) => /[\\/]passing[\\/]/.test(root)
const world = new World({ file: join(home, 'people.json'), passing })
const media = new Media(join(home, 'seen'))
const work = new Work(world, media)
const claudes = new Claude({ world, work, connected: () => false })
const codexes = new Codex({ world, work, connected: () => false })
await claudes.scan()
await codexes.disk.look()
const before = world.raw.size
for (let i = 0; i < 2; i++) await world.older([...claudes.older(), ...codexes.older()])
const cameBack = [...world.raw.keys()].slice(before)
const recent = structuredClone(world.all())
world.everyone(true)
world.all()
const gallery = new Gallery(world, media)
for (let i = 0; i < 12; i++) await gallery.step()
world.flush()
const { agents, projects } = world.all()
const agent = (id) => agents.find((one) => one.id === id), project = (name) => projects.find((one) => one.name === name)

test('everyone says what they were asked, in the person\'s own words', () => {
  assert.equal(agent(long).task, 'Make the moon bounce softer')
  assert.equal(agent(wrapped).task, 'Cut the harbour trailer to 30 seconds')
  assert.equal(agent(inside).task, 'Grade the storm scene')
  assert.equal(agent(onlyApp).task, 'Settling in')
})
test('a folder that is gone takes its island with it', () => {
  assert.equal(agent(lost), undefined)
  assert.ok(!projects.some((one) => /throwaway/i.test(one.name)))
})
test('a folder full of projects does not swallow them', () => {
  assert.ok(agent(holder))
  assert.ok(projects.length === 10 && projects.every((one) => one.parent === null))
})
test('an old question rests, a new one waits', () => {
  assert.deepEqual([agent(oldAsk).state, agent(oldAsk).ask], ['rest', null])
  assert.equal(agent(newAsk).state, 'ask')
})
test('roles and kinds come from the work', () => {
  assert.deepEqual([reader, tester, author].map((id) => agent(id).role), ['scout', 'judge', 'writer'])
  assert.deepEqual([project('Harbour trailer').kind, project('Moon game').kind, project('Site').kind], ['film', 'game', 'code'])
})
test('the works are works', () => {
  const names = (name) => project(name).works.map((one) => one.alt)
  assert.equal(project('Harbour trailer').works.filter((one) => one.kind === 'video').length, 4)
  assert.ok(project('Harbour trailer').works.filter((one) => one.kind === 'sound').length <= 5)
  assert.deepEqual(names('Moon game'), ['title screen.png'])
  assert.ok(names('Site').includes('home.png') && !names('Site').includes('README.md'))
  assert.ok(!names('Site copy').includes('home.png'))
})
test('Codex agents are here before Codex is connected', () => {
  const says = (id) => agent(id).log.map((line) => line.say)
  assert.deepEqual([older, newer, helper].map((id) => agent(id).task), ['Make the footer sticky', 'Paint the hero blue', 'Find the blue'])
  assert.deepEqual([agent(older).state, agent(helper).state, agent(helper).boss], ['proven', 'quiet', newer])
  assert.ok([older, newer, helper].every((id) => !agent(id).can.length))
  assert.ok(says(older).includes('Checked it: passed') && says(older).includes('The footer sticks.'))
  assert.ok(says(newer).includes('It is blue now.') && says(newer).some((say) => /hero\.css/.test(say)))
})
test('someone\'s whole story is there when asked for', () => {
  const story = claudes.history(long, media)
  assert.equal(story[0].say, 'Make the moon bounce softer')
  assert.equal(story.at(-1).say, 'All done.')
  assert.ok(story.some((line) => line.text?.length > 900))
  assert.deepEqual(codexes.history(newer, media).map((line) => line.say).slice(0, 3), ['Paint the hero blue', 'Checked it: failed', 'Changed hero.css'])
  assert.equal(agent(long).log.length <= 40, true)
})
test('helpers stand with whoever called them, however long ago that began', () => {
  assert.deepEqual([agent(boss).task, agent(quiet).boss, agent(quiet).task, agent(late).task], ['Run the whole launch', boss, 'Check the links', 'Name the boat'])
})
test('a project nobody touched for weeks comes back with its newest agent, and only that', () => {
  assert.deepEqual(cameBack.sort(), [otherKite, whistle].sort())
  const names = recent.projects.map((one) => one.name)
  assert.ok(names.includes('Paper kites') && names.includes('Tin whistles') && !names.some((name) => /summer|throwaway/i.test(name)))
  assert.equal(recent.agents.find((one) => one.id === otherKite).state, 'rest')
})
test('those who finished long ago wait out of sight, and come back when asked', () => {
  const seen = (id) => recent.agents.some((one) => one.id === id)
  const island = recent.projects.find((one) => one.name === 'Site')
  assert.deepEqual([seen(oldAsk), seen(newAsk), seen(long)], [false, true, true])
  assert.equal(island.earlier, agents.length - recent.agents.length)
  assert.ok(agent(oldAsk) && !project('Site').earlier)
})
test('tests in a passing folder leave after an hour', () => assert.deepEqual([!!agent(early), !!agent(now1)], [false, true]))
test('names tell things apart', () => {
  assert.equal(agent(coded).task, "It's too dark & cold")
  assert.deepEqual([moon, star].map((id) => projects.find((one) => one.id === agent(id).project).name), ['Moon game 2', 'Star game'])
  const taken = {}
  const many = Array.from({ length: 1200 }, (_, i) => nameFor(`x${i}`, taken))
  assert.equal(new Set(many).size, 1200)
  assert.ok(many.every((name) => /^\p{Lu}\p{L}+$/u.test(name)))
})
test('the person\'s names stay, whatever else happens', async () => {
  assert.equal(agent(helper).name, 'Ada')
  const old = agent(reader).name, id = project('Site').id
  world.rename(reader, '  Captain   Blue '); world.rename(id, 'Shop')
  world.sort({ agents: { [reader]: { role: 'maker' } }, projects: { [id]: { name: 'Tidy name' } } })
  world.saveNow()
  world.flush()
  assert.deepEqual([world.agents.get(reader).name, world.projects.get(id).name], ['Captain Blue', 'Shop'])
  const later = new World({ file: join(home, 'people.json'), passing })
  await new Claude({ world: later, work: new Work(later, media), connected: () => false }).scan()
  later.all()
  assert.deepEqual([later.agents.get(reader).name, later.projects.get(id).name], ['Captain Blue', 'Shop'])
  assert.equal(later.agents.get(long).name, agent(long).name)
  later.rename(reader, ''); later.rename(id, ''); later.flush()
  assert.deepEqual([later.agents.get(reader).name, later.projects.get(id).name], [old, 'Tidy name'])
})
test('work the person accepts is proven until it changes again', () => {
  assert.equal(world.agents.get(author).state, 'claims')
  world.accept(author); world.flush()
  assert.deepEqual([world.agents.get(author).state, world.agents.get(author).why], ['proven', 'You checked it'])
  work.changed(author, join(site, 'post-9.md')); world.flush()
  assert.equal(world.agents.get(author).state, 'claims')
})
