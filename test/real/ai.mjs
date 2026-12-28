// A stand-in for the AI companies, so the real agent apps can be tested without an account.
// It speaks just enough of three interfaces. A message with `DO <tool> {json}` makes the
// agent use that tool. Anything else gets a short answer that repeats the word after SAY.
import { createServer } from 'node:http'
import { gunzipSync, zstdDecompressSync } from 'node:zlib'

const flat = (content) => (typeof content === 'string' ? content : (content ?? []).map((part) => part.text ?? (part.content ? flat(part.content) : '')).join('\n'))

function plan(newest, answered, tools) {
  const words = newest
  const order = [...words.matchAll(/DO (\w+) (\{.*?\})/g)].at(-1)
  if (order && !answered && tools.includes(order[1])) return { tool: order[1], input: JSON.parse(order[2]) }
  const list = !answered && tools.includes('StructuredOutput') && words.match(/\{"projects".*\}/)?.[0]
  if (list) {
    const { projects, agents } = JSON.parse(list)
    return { tool: 'StructuredOutput', input: { projects: projects.map((p) => ({ id: p.id, name: 'Tidy Place', kind: 'game' })), agents: agents.map((a) => ({ id: a.id, role: 'judge', task: 'Tidied job', team: '' })) } }
  }
  return { say: `Heard ${[...newest.matchAll(/SAY (\w+)/g)].at(-1)?.[1] ?? 'you'}.` }
}

const reply = (response, events) => {
  response.writeHead(200, { 'content-type': 'text/event-stream' })
  for (const [name, data] of events) response.write(`${name ? `event: ${name}\n` : ''}data: ${typeof data === 'string' ? data : JSON.stringify(name ? { type: name, ...data } : data)}\n\n`)
  response.end()
}

// Claude Code
function messages(body, response, id) {
  const from = body.messages.findLastIndex((m) => m.role === 'assistant') + 1
  const fresh = body.messages.slice(from)
  const answered = fresh.some((m) => Array.isArray(m.content) && m.content.some((part) => part.type === 'tool_result'))
  const { tool, input, say } = plan(fresh.map((m) => flat(m.content)).join('\n'), answered, (body.tools ?? []).map((t) => t.name))
  const stop = tool ? 'tool_use' : 'end_turn'
  const block = tool ? { type: 'tool_use', id: `toolu_${id}`, name: tool, input } : { type: 'text', text: say }
  const message = { id: `msg_${id}`, type: 'message', role: 'assistant', model: body.model, content: [], stop_reason: null, stop_sequence: null, usage: { input_tokens: 9, output_tokens: 9 } }
  if (!body.stream) {
    response.writeHead(200, { 'content-type': 'application/json' })
    return response.end(JSON.stringify({ ...message, content: [block], stop_reason: stop }))
  }
  reply(response, [
    ['message_start', { message }],
    ['content_block_start', { index: 0, content_block: tool ? { ...block, input: {} } : { type: 'text', text: '' } }],
    ['content_block_delta', { index: 0, delta: tool ? { type: 'input_json_delta', partial_json: JSON.stringify(input) } : { type: 'text_delta', text: say } }],
    ['content_block_stop', { index: 0 }],
    ['message_delta', { delta: { stop_reason: stop, stop_sequence: null }, usage: { output_tokens: 9 } }],
    ['message_stop', {}],
  ])
}

// Codex
function responses(body, response, id) {
  const theirs = (item) => item.role === 'assistant' || ['function_call', 'custom_tool_call', 'reasoning'].includes(item.type)
  const fresh = body.input.slice(body.input.findLastIndex(theirs) + 1)
  const answered = fresh.some((item) => /_output$/.test(item.type ?? ''))
  const { tool, input, say } = plan(fresh.map((item) => flat(item.content)).join('\n'), answered, (body.tools ?? []).map((t) => t.name))
  const item = tool
    ? { type: 'function_call', id: `fc_${id}`, call_id: `call_${id}`, name: tool, arguments: JSON.stringify(input), status: 'completed' }
    : { type: 'message', id: `msg_${id}`, role: 'assistant', status: 'completed', content: [{ type: 'output_text', text: say, annotations: [] }] }
  reply(response, [
    ['response.created', { response: { id: `r${id}` } }],
    ['response.output_item.added', { output_index: 0, item }],
    ['response.output_item.done', { output_index: 0, item }],
    ['response.completed', { response: { id: `r${id}`, usage: { input_tokens: 9, input_tokens_details: { cached_tokens: 0 }, output_tokens: 9, output_tokens_details: { reasoning_tokens: 0 }, total_tokens: 18 } } }],
  ])
}

// OpenCode
function chat(body, response, id) {
  const fresh = body.messages.slice(body.messages.findLastIndex((m) => m.role === 'assistant') + 1)
  const { tool, input, say } = plan(fresh.map((m) => flat(m.content)).join('\n'), fresh.some((m) => m.role === 'tool'), (body.tools ?? []).map((t) => t.function?.name))
  const part = (delta, finish_reason = null) => [null, { id: `c${id}`, object: 'chat.completion.chunk', created: 1, model: body.model, choices: [{ index: 0, delta, finish_reason }] }]
  reply(response, [
    part(tool ? { role: 'assistant', tool_calls: [{ index: 0, id: `call_${id}`, type: 'function', function: { name: tool, arguments: JSON.stringify(input) } }] } : { role: 'assistant', content: say }),
    part({}, tool ? 'tool_calls' : 'stop'), [null, '[DONE]'],
  ])
}

export function standIn() {
  let count = 0
  const server = createServer((request, response) => {
    const parts = []
    request.on('data', (part) => parts.push(part)).on('end', () => {
      let bytes = Buffer.concat(parts)
      const packed = request.headers['content-encoding']
      if (packed === 'zstd') bytes = zstdDecompressSync(bytes)
      if (packed === 'gzip') bytes = gunzipSync(bytes)
      const id = `${++count}x${Date.now()}`
      const kind = [[/\/v1\/messages(\?|$)/, messages], [/\/responses(\?|$)/, responses], [/\/chat\/completions/, chat]].find(([path]) => path.test(request.url))
      if (kind && request.method === 'POST') { try { return kind[1](JSON.parse(bytes.toString()), response, id) } catch (error) { console.error(error) } }
      response.writeHead(200, { 'content-type': 'application/json' })
      response.end('{"data":[],"models":[],"input_tokens":9}')
    })
  })
  return new Promise((done) => server.listen(0, '127.0.0.1', () => done({ port: server.address().port, close: () => { server.close(); server.closeAllConnections() } })))
}
