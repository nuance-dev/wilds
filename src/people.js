// Who an agent is: a name, a role and a rank that never change between visits.
import { seedOf } from './text.js'

const names = 'Oska Bruna Tove Milo Ines Juno Piet Sable Wren Otto Luma Ravi Freya Kofi Nell Ansel Mika Dara Hugo Esme Tariq Lotte Bo Imani Sten Yuki Cleo Arlo Petra Niko Zadie Emil Suri Lars Opal Remy Tilda Ezra Noor Finn Greta Ike Maren Paz Rook Hedda Jonah Kaia Leif Mabel Nils Odette Pilar Quill Rosa Sven Thea Ugo Vera Wim Xenia Yara Zeno Alba Bram Cora Dov Elke Fyn Gia Hal Iris Jory Kit Lior Mina Nadia Orla Pim Runa Saul Tess Una Vito Wanda Yan Zola Anouk Basil Ciro Dag Edda Fabio Gwen Hana Igor Jade Klaus Lena Moss Nora Olin Pia Rafa Signe Teo Ursa Vik Willa Yves Zita Amos Birgit Cato Delia Ebbe Flora Gus Holly Ivo Joan Knut Lida Marlo Nera Osmo Perla Rufus Senna Tycho Ulla Viggo Wilma Ylva Zara Axel Bea Corin Dina Eino Fern Gil Heidi Isak June Kasper Lucia Magnus Nico Olga Paco Ria Silas Toril Umi Vida Walt Yosef Zelda Aldo Britt Casper Dora Enzo Faye Goran Hilde Ilya Jules Karin Leon Moa Ned Oona Paul Rhea Sami Tuva Ulf Viola Wout Yma Zack'.split(' ')
// When those run out, short made-up ones follow, so nobody shares a first name.
const starts = 'Bar Bel Bon Bru Cal Dal Del Dor Dun El Em Fen Fil Gar Gol Hal Il Jas Jor Kal Kel Kir Kor Lan Lem Lor Lum Mal Mar Mel Mir Mor Nal Nel Nim Nor Ol Or Pal Pel Pim Ral Rim Ron Sal Sel Sil Sol Tal Tam Tem Tol Tor Ul Val Vel Vin Vol Wel Wil Yar Yel Zal Zim'.split(' ')
const ends = 'bi da do fi ka ki ko la lo ma mi mo na ni ra ri ro ta to vi wen win rin lin den'.split(' ')
const rude = /^(bonbi|simbi|ronco|malmo|malta|kalma)$/i
const more = starts.flatMap((start) => ends.map((end) => start + end)).filter((name) => !/(.)\1\1/.test(name) && !rude.test(name) && !names.includes(name))

// Every name Wilds makes up itself, without a number behind it.
export const ownNames = new Set([...names, ...more])

// Picks a name nobody else has. `taken` maps names to ids and is kept on disk.
// An app that already named its agent keeps that name.
export function nameFor(id, taken, given) {
  const free = (name) => !taken[name] || taken[name] === id
  if (/^[\p{L}][\p{L}' -]{1,17}$/u.test(given ?? '') && free(given)) { taken[given] = id; return given }
  for (const list of [names, more]) {
    const start = Math.floor(seedOf(`name ${id}`) * list.length)
    for (let i = 0; i < list.length; i++) {
      const name = list[(start + i) % list.length]
      if (free(name)) { taken[name] = id; return name }
    }
  }
  for (let n = 2; ; n++) {
    const name = `${more[Math.floor(seedOf(`name ${id}`) * more.length)]} ${n}`
    if (free(name)) { taken[name] = id; return name }
  }
}

const roles = [
  ['judge', /\b(review|test|qa|verif|audit|check|eval|security|critic|judge|bug ?hunt)/i],
  ['scout', /\b(research|explor|investigat|search|find|read|look ?up|compare|survey|scout|understand|why)/i],
  ['painter', /\b(design|ui|css|style|image|logo|colou?r|layout|animation|visual|3d|shader|render|icon)/i],
  ['writer', /\b(write|docs?|readme|copy|blog|post|email|translate|article|script|essay|summar)/i],
  ['keeper', /\b(deploy|ci|release|infra|docker|monitor|backup|migrat|upgrade|cron|server|ops|install|update)/i],
]
// What it did says more than what it was asked, once it has done enough.
function roleFromWork({ read = 0, look = 0, make = 0, words = 0, style = 0, ops = 0, check = 0 } = {}) {
  const made = make + words + style + ops
  if (made + read + look + check < 5) return null
  if (check >= 2 && check >= made) return 'judge'
  if (!made) return read + look >= 5 ? 'scout' : null
  if (words >= made * 0.6) return 'writer'
  if (style >= made * 0.5) return 'painter'
  if (ops >= made * 0.5) return 'keeper'
  return read + look > made * 12 ? 'scout' : null
}
export function roleFor({ kind = '', task = '', helpers = 0, did }) {
  if (helpers >= 3) return 'lead'
  const from = (text) => roles.find(([, test]) => test.test(text))?.[0]
  return from(kind) ?? roleFromWork(did) ?? from(task) ?? 'maker'
}

export function rankFor({ role, praise = 0, scold = 0, turns = 0 }) {
  if (role === 'chief') return 4
  if (role === 'lead') return 3
  const score = praise * 2 - scold + Math.log2(1 + turns)
  return score < 2 ? 0 : score < 6 ? 1 : 2
}

const tints = ['#1f8f7a', '#e07a3f', '#34597c', '#2f7fb5', '#d9543f', '#6b7b4c', '#b98a1f', '#a8324a', '#3d6b5c', '#c0603a', '#7a6a58', '#4a7d3a']
export const tintFor = (id) => tints[Math.floor(seedOf(`tint ${id}`) * tints.length)]
