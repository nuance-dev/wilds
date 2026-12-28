// What a project is about, told from its files, its name and what its agents were asked to do.
// No AI and nothing leaves the computer. When it can't tell, it is code.
import { extname } from 'node:path'

const signs = {
  game: { files: 'gd tscn unity uproject uasset prefab', marks: /(^|[\\/])project\.godot$|\.(unity|uproject)$/i, words: /\b(game|gameplay|player|quest|godot|unity|unreal|sprites?|boss fight|platformer)\b/gi },
  film: { files: 'mp4 mov prproj aep drp fcpxml srt vtt', marks: /\.(prproj|aep|drp|fcpxml)$/i, words: /\b(films?|movies?|videos?|trailer|footage|shorts?|clips?|youtube|storyboard|subtitles?)\b/gi },
  design: { files: 'fig sketch psd ai indd xd', marks: /\.(fig|sketch|indd|xd)$/i, words: /\b(brand(ing)?|logos?|mockups?|typeface|posters?|moodboard|illustrations?|design system)\b/gi },
  music: { files: 'als logicx mid midi flp aup3 wav', marks: /\.(als|flp|aup3|logicx)$/i, words: /\b(songs?|album|music|melody|soundtrack|podcast)\b/gi },
  science: { files: 'tex bib pdb fasta fastq mat nc sdf', marks: /\.(pdb|fasta|fastq|bib)$/i, words: /\b(papers?|proteins?|experiments?|hypothes[ie]s|clinical|genom\w+|simulations?|vaccines?|molecul\w+)\b/gi },
  data: { files: 'ipynb csv tsv parquet xlsx sqlite duckdb rmd', marks: /\.(ipynb|parquet)$/i, words: /\b(datasets?|data analysis|analytics|dashboards?|forecasts?|spreadsheets?|statistics|sql)\b/gi },
  shop: { files: 'liquid', marks: /\.liquid$/i, words: /\b(shops?|stores?|checkout|cart|customers?|orders|shopify|inventory|e-?commerce)\b/gi },
  words: { files: 'md mdx txt docx epub odt', marks: /\.(epub|scriv)$/i, words: /\b(essays?|blog|books?|novel|newsletters?|chapters?|articles?|manuscript|stories|poems?)\b/gi },
}
const code = new Set('js mjs cjs ts tsx jsx py rb go rs java kt swift c h cc cpp hpp cs php vue svelte css scss html sh lua dart ex scala sql'.split(' '))
const home = Object.fromEntries(Object.entries(signs).flatMap(([kind, { files }]) => files.split(' ').map((ending) => [ending, kind])))

// Fed with every file name on a walk through the folder.
export class Tally {
  constructor() { this.count = {}; this.marked = {}; this.all = 0 }
  add(name) {
    const ending = extname(name).slice(1).toLowerCase(), kind = home[ending]
    if (/^(readme|changelog|licen[cs]e|contributing|agents|claude)\b/i.test(name)) return
    if (kind || code.has(ending)) this.all += 1
    if (!kind) return
    this.count[kind] = (this.count[kind] ?? 0) + 1
    if (signs[kind].marks.test(name)) this.marked[kind] = true
  }
}

export function kindOf({ tally = new Tally(), name = '', tasks = [] }) {
  const said = tasks.slice(-30).join('\n').slice(0, 6000)
  let best = 'code', most = 2.5
  for (const [kind, { words }] of Object.entries(signs)) {
    const files = tally.count[kind] ?? 0
    const score = (files >= 3 ? 6 * files / Math.max(tally.all, 6) : 0) + (tally.marked[kind] ? 3 : 0)
      + (name.match(words) ? 3 : 0) + Math.min(4, (said.match(words)?.length ?? 0) * 4 / Math.max(3, tasks.length))
    if (score > most) { best = kind; most = score }
  }
  return best
}
