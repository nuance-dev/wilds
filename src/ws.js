// A small WebSocket client over any stream, for Codex's local control socket.
import { createHash, randomBytes } from 'node:crypto'
import { connect } from 'node:net'

export function overSocket(path) {
  return new Promise((done, fail) => {
    const socket = connect(path)
    socket.once('error', fail)
    socket.once('connect', () => { socket.off('error', fail); done(socket) })
  })
}

// `stream` is anything with write(), on('data') and destroy().
export function webSocket(stream, { onMessage, onClose }) {
  return new Promise((done, fail) => {
    const key = randomBytes(16).toString('base64')
    const accept = createHash('sha1').update(`${key}258EAFA5-E914-47DA-95CA-C5AB0DC85B11`).digest('base64')
    let open = false, closed = false, buffer = Buffer.alloc(0), parts = []
    const close = (error) => {
      if (closed) return
      closed = true
      stream.destroy()
      if (open) onClose?.(error)
      else fail(error ?? new Error('closed'))
    }
    const frame = (code, body) => {
      const size = body.length
      const head = size < 126 ? Buffer.from([0x80 | code, 0x80 | size])
        : size < 65536 ? Buffer.from([0x80 | code, 0xfe, size >> 8, size & 255])
        : Buffer.concat([Buffer.from([0x80 | code, 0xff]), (() => { const b = Buffer.alloc(8); b.writeBigUInt64BE(BigInt(size)); return b })()])
      const mask = randomBytes(4)
      const masked = Buffer.from(body)
      for (let i = 0; i < size; i++) masked[i] ^= mask[i & 3]
      stream.write(Buffer.concat([head, mask, masked]))
    }
    const link = { send: (text) => { if (!closed) frame(1, Buffer.from(text)) }, close }
    stream.on('error', close)
    stream.on('close', () => close())
    stream.on('data', (data) => {
      buffer = buffer.length ? Buffer.concat([buffer, data]) : data
      if (!open) {
        const end = buffer.indexOf('\r\n\r\n')
        if (end < 0) return
        const head = buffer.subarray(0, end).toString()
        buffer = buffer.subarray(end + 4)
        if (!/^HTTP\/1\.1 101/.test(head) || !head.includes(accept)) return close(new Error('not a WebSocket'))
        open = true
        done(link)
      }
      while (buffer.length >= 2) {
        let size = buffer[1] & 127, from = 2
        if (size === 126) { if (buffer.length < 4) return; size = buffer.readUInt16BE(2); from = 4 }
        else if (size === 127) { if (buffer.length < 10) return; size = Number(buffer.readBigUInt64BE(2)); from = 10 }
        if (buffer.length < from + size) return
        const last = buffer[0] & 128, code = buffer[0] & 15
        const body = Buffer.from(buffer.subarray(from, from + size))
        buffer = buffer.subarray(from + size)
        if (code === 8) return close()
        if (code === 9) { frame(10, body); continue }
        if (code > 2) continue
        parts.push(body)
        if (last) { const text = Buffer.concat(parts).toString(); parts = []; onMessage(text) }
      }
    })
    stream.write(`GET / HTTP/1.1\r\nHost: localhost\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Key: ${key}\r\nSec-WebSocket-Version: 13\r\n\r\n`)
  })
}
