#!/usr/bin/env node
// Stops personal data from reaching GitHub.
//
//   node scripts/check-private.mjs                 every commit in this clone
//   node scripts/check-private.mjs <rev-list args> only those commits
//   node scripts/check-private.mjs --stdin         a piece of text, such as a pull request
//
// It reads files, file names, commit messages and author lines, including
// anything that was committed once and deleted later.
//
// Words only you know are private (your name, your handles) go one per line in
// .git/private-terms, which git never uploads, or in the PRIVATE_TERMS variable.
// A match is reported by line number and never printed.

import { execFileSync } from 'node:child_process'
import { existsSync, readFileSync } from 'node:fs'
import { join, resolve } from 'node:path'

const git = (args, input) => execFileSync('git', args, { input, maxBuffer: 2 ** 31 - 1 })
const lines = (text) => text.split(/\r?\n/).map((line) => line.trim()).filter(Boolean)
const plain = (text) => text.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase()

const root = git(['rev-parse', '--show-toplevel']).toString().trim()
const termsFile = resolve(git(['rev-parse', '--git-common-dir']).toString().trim(), 'private-terms')
const allowFile = join(root, '.privacy-allow')

const terms = [
  ...lines(process.env.PRIVATE_TERMS ?? ''),
  ...(existsSync(termsFile) ? lines(readFileSync(termsFile, 'utf8')) : []),
].map(plain)
const allowed = existsSync(allowFile)
  ? lines(readFileSync(allowFile, 'utf8')).filter((line) => !line.startsWith('#'))
  : []

const genericUsers = new Set(
  'demo example me name node runner shared user username you your-name'.split(' '),
)
const safeMail = /^(git@|noreply@|no-reply@)|@(.+\.)?(users\.noreply\.github\.com|example\.(com|org|net))$/i
const fileEnding = /\.(avif|css|gif|glb|html|jpe?g|js|json|ktx2|mjs|mp4|png|svg|ts|tsx|webm|webp)$/i
const commonDomain = /@[a-z0-9-]{3,}(\.[a-z0-9-]+)*\.(app|ai|co|com|dev|edu|io|me|net|org)$/i

const badNames = [
  [/(^|\/)\.env(?!\.example$)(\.[^/]*)?$/, 'environment file'],
  [/(^|\/)(\.DS_Store|xcuserdata|id_rsa|id_ed25519)(\/|$)/, 'personal system file'],
  [/\.(pem|p12|pfx|key|mobileprovision)$/i, 'key or certificate'],
  [/(^|\/)\.claude\/settings\.local\.json$/, 'personal settings'],
  [/\.(zip|gz|tgz|7z|rar|dmg|pkg)$/i, 'archive, which cannot be checked'],
  [/\.blend\d+$/i, 'Blender backup'],
]

function* mails(text, binary) {
  for (const match of text.matchAll(/@[a-z0-9-]{1,63}(?:\.[a-z0-9-]{1,63}){1,5}/gi)) {
    const user = text.slice(Math.max(0, match.index - 64), match.index).match(/[a-z0-9._%+-]+$/i)
    if (!user) continue
    const mail = user[0] + match[0]
    if (!/\.[a-z]{2,}$/i.test(mail) || /@\d+\.\d/.test(mail)) continue
    if (safeMail.test(mail) || fileEnding.test(mail)) continue
    if (binary && !commonDomain.test(mail)) continue
    yield match.index
  }
}

function* homes(text) {
  const patterns = [
    /(?<![\w.])\/(?:Users|home)\/([\w.-]+)/g,
    /\b[A-Z]:[\\/]+Users[\\/]+([\w.-]+)/gi,
    /-Users-([a-z0-9]+)-/gi,
  ]
  for (const pattern of patterns)
    for (const match of text.matchAll(pattern))
      if (!genericUsers.has(match[1].toLowerCase())) yield match.index
}

function* found(pattern, text) {
  for (const match of text.matchAll(pattern)) yield match.index
}

function* words(text) {
  if (!terms.length) return
  const haystack = plain(text)
  for (const term of terms) {
    const at = haystack.indexOf(term)
    if (at >= 0) yield at
  }
}

const rules = [
  ['email address', mails],
  ['home folder path', homes],
  ['private term', words],
  ['private chat or project link', (text) => found(
    /(?:claude\.ai\/(?:chat|code|project|share|artifact)|(?:chatgpt|chat\.openai)\.com\/(?:c|g|share|codex))\/[\w-]{8,}|\bcmsg_\w{12,}|\bcse_\w{12,}|claude-projects-attributio[n]/gi, text)],
  ['computer name', (text) => found(/\b[\w-]*(?:macbook|imac|mac-mini|mac-studio)[\w-]*\.local\b/gi, text)],
]

const problems = []
const report = (where, what) => problems.push(`${where}: ${what}`)

function scan(where, buffer) {
  const binary = buffer.includes(0)
  let text = buffer.toString('utf8')
  // The second copy finds text stored two bytes per letter, as Windows tools do.
  if (binary) text += '\n' + buffer.toString('latin1').replaceAll('\0', '')
  for (const item of allowed) text = text.replaceAll(item, '')
  for (const [what, rule] of rules) {
    const seen = new Set()
    for (const at of rule(text, binary)) {
      if (seen.size === 5) break
      seen.add(binary ? 'inside the file' : `line ${text.slice(0, at).split('\n').length}`)
    }
    for (const place of seen) report(where, `${what}, ${place}`)
  }
}

function scanMedia(path, buffer) {
  if (/\.(jpe?g|png|webp|tiff?)$/i.test(path)) {
    const raw = buffer.toString('latin1')
    if (/Exif\0\0|eXIf|zTXt/.test(raw)) report(path, 'image with camera or author details, export it without metadata')
  }
  if (/\.(mov|mp4|m4v)$/i.test(path) && /\xa9xyz|quicktime\.location/.test(buffer.toString('latin1')))
    report(path, 'video with a location')
  if (/\.blend$/i.test(path) && !buffer.subarray(0, 7).equals(Buffer.from('BLENDER')))
    report(path, 'compressed Blender file, save it uncompressed so it can be checked')
}

function scanCommits(revs) {
  const paths = new Map()
  for (const line of git(['rev-list', '--objects', ...revs]).toString().split('\n')) {
    if (line) paths.set(line.slice(0, line.indexOf(' ') < 0 ? undefined : line.indexOf(' ')), line.includes(' ') ? line.slice(line.indexOf(' ') + 1) : '')
  }
  const ids = [...paths.keys()]
  const info = ids.length
    ? git(['cat-file', '--batch-check'], ids.join('\n') + '\n').toString().trim().split('\n').map((line) => line.split(' '))
    : []

  let batch = []
  let size = 0
  const flush = () => {
    if (!batch.length) return
    const out = git(['cat-file', '--batch'], batch.join('\n') + '\n')
    let at = 0
    while (at < out.length) {
      const end = out.indexOf(10, at)
      const [id, type, length] = out.subarray(at, end).toString().split(' ')
      const body = out.subarray(end + 1, end + 1 + Number(length))
      at = end + 2 + Number(length)
      const path = paths.get(id)
      if (type === 'blob') {
        const where = `${path} (${id.slice(0, 7)})`
        for (const [name, what] of badNames) if (name.test(path)) report(where, what)
        scan(where, body)
        scanMedia(path, body)
      } else {
        scan(type === 'tree' ? `file names in /${path}` : `${type} ${id.slice(0, 7)}`, body)
      }
    }
    batch = []
    size = 0
  }
  for (const [id, , length] of info) {
    batch.push(id)
    size += Number(length)
    if (size > 64e6) flush()
  }
  flush()
  return ids.length
}

const args = process.argv.slice(2)
let checked
if (args[0] === '--stdin') {
  scan('text', readFileSync(0))
  checked = 'the text'
} else {
  checked = `${scanCommits(args.length ? args : ['--all'])} git objects`
}

const using = terms.length ? `${terms.length} private terms` : 'no private terms, so names were not checked'
if (problems.length) {
  console.error(`Personal data found in ${checked} (${using}):\n`)
  for (const problem of problems) console.error(`  ${problem}`)
  console.error('\nRemove it from the commits, not only from the latest files. False alarm? Add the exact text to .privacy-allow.')
  process.exit(1)
}
console.log(`No personal data found in ${checked} (${using}).`)
