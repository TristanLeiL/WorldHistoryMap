import type { Copy, Site } from './atlas'
import { finds } from './terms'
import terms from './data/edh-terms.json'
import institutionNames from './data/institutions.zh.json'
import descriptions from './data/places.zh.json'
import featured from './data/featured.json'
import highlights from './data/highlights.json'
import papers from './data/europe/papers.json'
import titles from './data/europe/titles.zh.json'
import ancient from './data/europe/locations.json?raw'
import epigraphy from './data/europe/inscriptions.json?raw'
import locations from './data/europe/entries.json?raw'
import italian from './data/europe/aida.json?raw'
import mediterranean from './data/europe/neonet.json?raw'

export const archives = {
  EDH: [
    '海德堡铭文数据库',
    'Epigraphic Database Heidelberg',
    'https://github.com/epigraphic-database-heidelberg/data/tree/45f166654ab4551a1954617a0df8e56fa7724ccb',
  ],
  Pleiades: [
    'Pleiades 古地名录',
    'Pleiades gazetteer',
    'https://github.com/isawnyu/pleiades.datasets/tree/ca350b1029e218e197e5826da3eae4b66143dc8b',
  ],
  AADR: ['古代材料档案 · Poseidon', 'AADR via Poseidon', 'https://doi.org/10.7910/DVN/FFIDCW'],
  AIDA: ['意大利考古测年档案', 'Italian radiocarbon archive', 'https://doi.org/10.5281/zenodo.17794379'],
  NeoNet: ['新石器时代测年库', 'NeoNet radiocarbon archive', 'https://doi.org/10.5334/joad.87'],
} as const
export type Archive = keyof typeof archives
export interface Reference {
  key?: string
  title: string
  titleZh?: string
  author?: string
  year?: number | string
  journal?: string
  url?: string
  institution?: string
  institutionZh?: string
}
export interface Research {
  key: string
  iso: string
  source: Archive
  english: Copy
  references: Reference[]
  link: string
  quote?: string
  credits: string
  featured?: boolean
  abstractKey?: string
}
export function isBulletin(r: Reference) {
  return /bulletin|bolet[ií]n|b[ou]llettino|boletim|mitteilungen/i.test(r.journal || r.title)
}
interface Point {
  name: string
  lat: number
  lng: number
  start: number
  end: number
}
function period(s: Point, en: boolean) {
  const era = (n: number) => (n < 0 ? (en ? ' BCE' : '公元前') : en ? ' CE' : '公元')
  const a = s.start,
    b = s.end
  const prefix = era(a) === era(b)
  const span = a === b ? '' : (en ? '–' : ' 至 ') + (en ? '' : prefix ? '' : era(b)) + Math.abs(b)
  return en ? Math.abs(a) + (prefix ? '' : era(a)) + span + era(b) : era(a) + Math.abs(a) + span + '年'
}
const regions = [
  new Intl.DisplayNames(['zh-Hans'], { type: 'region' }),
  new Intl.DisplayNames(['en'], { type: 'region' }),
]
// The three AADR rows coded JE are identified as Channel Islands in the original records.
const country = (iso: string, lang: number) =>
  iso === 'JE' ? ['海峡群岛', 'Channel Islands'][lang] : regions[lang].of(iso) || iso
const word = (s: string) => finds[s] ?? s
const idFor = (key: string) => {
  // Keep the original UNESCO numeric keys. Derive stable research bookmark IDs.
  let id = 2166136261
  for (const c of key) id = Math.imul(id ^ c.charCodeAt(0), 16777619)
  return 1000000 + (id >>> 0)
}
type Text = Pick<Copy, 'location' | 'summary' | 'detail'> & { name?: string }
function record(s: Point, type: Site['type'], info: Omit<Research, 'english'>, cn: Text, en: Text): Site {
  const { start, end, lat, lng } = s
  const english = { name: s.name, ...en, country: country(info.iso, 1), period: period(s, true) }
  return {
    id: idFor(info.key),
    lat,
    lng,
    start,
    end,
    type,
    continent: '欧洲',
    keywords: info.iso,
    name: s.name,
    ...cn,
    en: english.name,
    country: country(info.iso, 0),
    period: period(s, false),
    research: { ...info, english },
  }
}

interface Inscription extends Point {
  key: string
  iso: string
  paper: string
  ae: string
  near: boolean
  quote: string
  by: string
  kind: string
  term: string
  material: string
  geo: number
}
const edh: {
  sites: Inscription[]
  papers: Record<string, Reference & { journal: string; number?: string; pages?: string }>
} = JSON.parse(epigraphy)
const term = (group: Record<string, string[]>, key: string) => group[key || '']
const inscriptions = edh.sites.map((s) => {
  const p = edh.papers[s.paper]
  const [instZh, institution] = term(terms.publishers, p.journal) ?? []
  const kind = term(terms.kind, s.kind),
    material = term(terms.material, s.material),
    genre = term(terms.term, s.term)
  const number = Number(s.key.slice(2))
  const xml =
    'inscriptions/' +
    (Math.floor(number / 10000) + 1) +
    '/' +
    ((Math.floor(number / 1000) % 10) + 1) +
    '/' +
    s.key +
    '.xml'
  const journal = [p.journal, p.number, p.pages].filter(Boolean).join(', ')
  const reference = { ...p, journal, institution, institutionZh: instZh }
  const name = s.name + (s.near ? '一带' : '')
  return record(
    s,
    '古代铭文',
    {
      key: s.key,
      source: 'EDH',
      iso: s.iso,
      quote: s.quote,
      link: archives.EDH[2].replace('/tree/', '/blob/') + '/' + xml,
      references: [reference],
      credits:
        'Heidelberg Academy of Sciences and Humanities · CC BY-SA 4.0 · AE ' +
        s.ae +
        ' · ' +
        s.paper +
        ' · Geo ' +
        s.geo,
    },
    {
      location: genre[0],
      summary:
        name +
        '的铭文记录。载体为' +
        kind[0] +
        '，材质为' +
        material[0] +
        '。' +
        (s.by ? '至迟于 ' + s.by + ' 年发现。' : ''),
      detail:
        '年代指铭文的断代范围。坐标按古地名编号和现代地名匹配，代表发现地一带。下方保留海德堡铭文数据库转写中的缺字和补字标记。',
    },
    {
      location: genre[1],
      summary:
        'An inscription recorded ' +
        (s.near ? 'near ' : 'at ') +
        s.name +
        '. The object is classified as ' +
        kind[1] +
        ' and the material as ' +
        material[1] +
        '.' +
        (s.by ? ' Found by ' + s.by + '.' : ''),
      detail:
        'Dates refer to the inscription. Coordinates identify the general find area, matched by ancient place ID and modern name. The EDH transcription retains editorial restorations and gaps.',
    },
  )
})

interface Study extends Point {
  iso: string
  location: string
  material: string
  method: string
  paper: keyof typeof papers
}
const stories = new Map(featured.map((s, i) => [s.iso + s.name, { ...s, i }]))
const studies = (JSON.parse(ancient) as Study[])
  .sort((a, b) => (stories.get(a.iso + a.name)?.i ?? 100) - (stories.get(b.iso + b.name)?.i ?? 100))
  .map((s) => {
    const p = papers[s.paper],
      feature = stories.get(s.iso + s.name)
    const media =
      s.material === 'birchPitch'
        ? 'chewed birch pitch'
        : s.material === 'calculus'
          ? 'dental calculus'
          : s.material
    const carbon = s.method === 'C14'
    const location = s.location || s.name
    return record(
      s,
      '考古材料',
      {
        key: 'AADR · ' + s.iso + ' · ' + s.name,
        source: 'AADR',
        iso: s.iso,
        references: [
          { ...p, author: p.author + ' et al.', titleZh: titles[s.paper], url: 'https://doi.org/' + p.doi },
        ],
        featured: !!feature,
        link: archives.AADR[2],
        credits: 'Mallick & Reich 2024 · v62.0 · Poseidon',
      },
      {
        name: feature?.zh ?? s.name,
        location: word(media),
        summary:
          feature?.zhStory ??
          '在 ' +
            location +
            '，研究人员记录了' +
            word(media) +
            '材料。相关研究发表于 ' +
            p.year +
            ' 年的《' +
            p.journal +
            '》。',
        detail:
          '这条记录选取一份' +
          word(media) +
          '材料，年代来自' +
          (carbon ? '校正后的放射性碳测年' : '考古语境推定') +
          '。坐标代表档案记载的地点，年代仅适用于所选材料。',
      },
      {
        location: media,
        summary:
          feature?.enStory ??
          'The archaeological record for ' +
            location +
            ' includes ' +
            media +
            '. The associated study appeared in ' +
            p.journal +
            ' in ' +
            p.year +
            '.',
        detail:
          'This record represents one sample (' +
          media +
          '). The interval is based on ' +
          (carbon ? 'calibrated radiocarbon dating' : 'archaeological context') +
          '. The point identifies the reported locality and the dates apply only to this sample.',
      },
    )
  })
interface Place extends Point {
  pid: number
  iso2: string
  types: string[]
  creators: string[]
  refs: Reference[]
  description: string
}
const places = (JSON.parse(locations) as Place[]).map((s) => {
  const note = (highlights as Record<string, { zh: string; en: string; key: string }>)[s.pid]
  const description = (descriptions as Record<string, string>)[s.pid]
  const types = [...new Set(s.types.map((t) => t.replace(/-2$/, '')))]
  const eng = types.map((x) =>
    x
      .replaceAll('-', ' ')
      .replace('architecturalcomplex', 'architectural complex')
      .replace('ceramicproduction', 'ceramic production'),
  )
  const zh = types.map(word)
  return record(
    s,
    '古代遗存',
    {
      key: 'Pleiades ' + s.pid,
      source: 'Pleiades',
      iso: s.iso2,
      references: s.refs.map((p) => ({
        ...p,
        institutionZh: p.institution
          ? (institutionNames as Record<string, string>)[p.institution]
          : undefined,
      })),
      abstractKey: note?.key,
      featured: !!note,
      link: 'https://pleiades.stoa.org/places/' + s.pid,
      credits: 'Pleiades · ' + s.creators.join(', ') + ' · CC BY 3.0',
    },
    {
      location: zh[0],
      summary:
        note?.zh ??
        description ??
        'Pleiades 古地名录将 ' +
          s.name +
          ' 归入' +
          zh.join('、') +
          '。名录为此地列出了 ' +
          s.refs.length +
          ' 篇相关研究，见下方书目。',
      detail:
        (description ? '简介译自 Pleiades 古地名录。' : '') +
        '年代取自名录中与该地明确关联的考古分期，可能跨越多个不连续的阶段。文献由名录推荐作延伸阅读，未必是首次发现报告。',
    },
    {
      location: eng[0],
      summary:
        note?.en ??
        (description
          ? s.description
          : 'Pleiades classifies ' +
            s.name +
            ' under ' +
            eng.join(', ') +
            '. The gazetteer links this place to the research listed below.'),
      detail:
        (description ? 'Description from the Pleiades gazetteer. ' : '') +
        'Dates span the archaeological periods associated with this place in Pleiades. They may include gaps. The listed references are further reading and may postdate the original discovery.',
    },
  )
})
interface Sample extends Point {
  id?: string
  country: string
  key: string
  refs: string[]
  context: string
  period: string
  material: string
  age: number
  error: number
  precision?: string
}
const sampleCountries: Record<string, string> = {
  Italy: 'IT',
  Spain: 'ES',
  France: 'FR',
  Andorra: 'AD',
  Croatia: 'HR',
  Montenegro: 'ME',
  Greece: 'GR',
  Portugal: 'PT',
  Switzerland: 'CH',
  Slovenia: 'SI',
  Albania: 'AL',
}
const samples = (raw: string, source: 'AIDA' | 'NeoNet') =>
  (JSON.parse(raw) as Sample[]).map((s) => {
    const aida = source === 'AIDA'
    const iso = sampleCountries[s.country]
    const title = s.refs[0].split(' IRPA/KIK.')[0]
    const doi = title.match(/10\.\d{4,9}\/[-.\w/]+/i)?.[0].replace(/\.$/, '')
    const url = s.refs[1] ?? (doi ? 'https://doi.org/' + doi : undefined)
    const bp = s.age + ' ± ' + s.error + ' BP'
    const context = s.context || s.period
    return record(
      s,
      '测年样本',
      {
        key: source + ' · ' + s.key,
        source,
        iso,
        link: archives[source][2],
        references: [{ title, url }],
        credits: aida
          ? 'Palmisano et al. · CC BY 4.0 · IntCal20 · AIDA ' + s.id
          : 'Huet et al. · NeoNet · University of Pisa',
      },
      {
        location: word(context),
        summary:
          '测年材料为' +
          word(s.material) +
          '，样本编号 ' +
          s.key +
          '。实验室记录的放射性碳年龄为 ' +
          bp +
          '。' +
          (s.precision === 'B' ? '位置精度约为 2 公里。' : ''),
        detail:
          (aida ? '日历年代按 IntCal20 校正，取约 95% 等尾区间。' : '日历年代取自 NeoNet 收录的校正区间。') +
          'BP 以公元 1950 年为基准，不能直接换算成日历年份。时间轴仅表示这份样本的测年范围。',
      },
      {
        location: context,
        summary:
          'The ' +
          s.material +
          ' sample ' +
          s.key +
          ' has a reported radiocarbon age of ' +
          bp +
          '.' +
          (s.precision === 'B' ? ' Location accuracy is about 2 km.' : ''),
        detail:
          (aida
            ? 'Calendar dates use an approximate 95% equal-tailed interval calibrated with IntCal20.'
            : 'Calendar dates follow the calibrated range in NeoNet.') +
          ' BP is measured from 1950 and cannot be read as a calendar date. The timeline refers to this sample alone.',
      },
    )
  })
export const research = [
  ...studies,
  ...places,
  ...inscriptions,
  ...samples(italian, 'AIDA'),
  ...samples(mediterranean, 'NeoNet'),
]
