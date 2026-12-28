// Who an agent is: a name, a role and a rank that never change between visits.
import { seedOf } from './text.js'

const names = 'Oska Bruna Tove Milo Ines Juno Piet Sable Wren Otto Luma Ravi Freya Kofi Nell Ansel Mika Dara Hugo Esme Tariq Lotte Bo Imani Sten Yuki Cleo Arlo Petra Niko Zadie Emil Suri Lars Opal Remy Tilda Ezra Noor Finn Greta Ike Maren Paz Rook Hedda Jonah Kaia Leif Mabel Nils Odette Pilar Quill Rosa Sven Thea Ugo Vera Wim Xenia Yara Zeno Alba Bram Cora Dov Elke Fyn Gia Hal Iris Jory Kit Lior Mina Nadia Orla Pim Runa Saul Tess Una Vito Wanda Yan Zola Anouk Basil Ciro Dag Edda Fabio Gwen Hana Igor Jade Klaus Lena Moss Nora Olin Pia Rafa Signe Teo Ursa Vik Willa Yves Zita Amos Birgit Cato Delia Ebbe Flora Gus Holly Ivo Joan Knut Lida Marlo Nera Osmo Perla Rufus Senna Tycho Ulla Viggo Wilma Ylva Zara Axel Bea Corin Dina Eino Fern Gil Heidi Isak June Kasper Lucia Magnus Nico Olga Paco Ria Silas Toril Umi Vida Walt Yosef Zelda Aldo Britt Casper Dora Enzo Faye Goran Hilde Ilya Jules Karin Leon Moa Ned Oona Paul Rhea Sami Tuva Ulf Viola Wout Yma Zack'.split(' ')
const last = 'Bell Moss Reed Stone Vale Holt Lund Marsh Frost Hale Birch Thorn'.split(' ')

// Picks a name nobody else has. `taken` maps names to ids and is kept on disk.
// An app that already named its agent keeps that name.
export function nameFor(id, taken, given) {
  given = /^[\p{L}][\p{L}' -]{1,17}$/u.test(given ?? '') ? given : null
  if (given && (!taken[given] || taken[given] === id)) { taken[given] = id; return given }
  const start = Math.floor(seedOf(`name ${id}`) * names.length)
  for (let round = 0; round <= last.length; round++) {
    for (let i = 0; i < names.length; i++) {
      const name = names[(start + i) % names.length] + (round ? ` ${last[(start + round) % last.length]}` : '')
      if (!taken[name] || taken[name] === id) { taken[name] = id; return name }
    }
  }
  return `${names[start]} ${id.slice(-4)}`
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
