import { useMemo, useRef } from 'react'
import { BookOpenText, ChevronLeft, ChevronRight, Download, MapPinned, Search } from 'lucide-react'
import { categories, type SavedProps, type Site } from './atlas'
import { Save } from './Discoveries'
import { useLanguage, searchSites } from './language'
import { archives, isBulletin, research, type Reference } from './research'

const groups = {
  all: ['全部记录', 'All records'],
  stories: ['发现故事', 'Stories'],
  abstracts: ['论文摘要', 'Abstracts'],
  bulletins: ['学术公报', 'Bulletins'],
}
export const initial = {
  q: '',
  iso: '',
  source: '',
  institution: '',
  view: 'all' as keyof typeof groups,
  page: 0,
}
type Query = typeof initial
const pageSize = 24
const countries = Array.from(new Map(research.map((s) => [s.research!.iso, s])))
const institutions = new Map<string, string>()
for (const s of research) {
  for (const p of s.research!.references) {
    if (p.institution) institutions.set(p.institution, p.institutionZh || p.institution)
  }
}
const title = (p: Reference) => [p.author, p.title, p.journal, p.year].filter(Boolean).join(' · ')
const records = [...research].sort((a, b) => Number(!!b.research?.featured) - Number(!!a.research?.featured))

function exportRecords(items: Site[]) {
  const rows = [
    [
      'ID',
      'Site',
      '地点',
      'Country',
      '国家或地区',
      'Latitude',
      'Longitude',
      'Start',
      'End',
      'Archive',
      'Archive URL',
      'References',
      'Publication URLs',
      'Journal institutions',
      '期刊关联机构',
      'Summary',
      '简介',
      'Date and location notes',
      '年代与坐标说明',
      'Source credit',
      'Abstract source key',
      'Inscription excerpt',
    ],
    ...items.map((s) => {
      const r = s.research!
      const field = (k: keyof Reference) =>
        r.references
          .map((p) => p[k])
          .filter(Boolean)
          .join(' | ')
      return [
        r.key,
        s.en,
        s.name,
        r.english.country,
        s.country,
        s.lat,
        s.lng,
        s.start,
        s.end,
        r.source,
        r.link,
        r.references.map(title).join(' | '),
        field('url'),
        field('institution'),
        field('institutionZh'),
        r.english.summary,
        s.summary,
        r.english.detail,
        s.detail,
        r.credits,
        r.abstractKey || '',
        r.quote || '',
      ]
    }),
  ]
  function quote(v: string | number) {
    const value = typeof v === 'string' && /^\s*[=+@-]/.test(v) ? "'" + v : String(v)
    return '"' + value.replaceAll('"', '""') + '"'
  }
  const csv = rows.map((row) => row.map(quote).join(',')).join('\r\n')
  const a = document.createElement('a')
  a.href = URL.createObjectURL(new Blob(['\ufeff', csv], { type: 'text/csv;charset=utf-8' }))
  a.download = 'Europe-' + items.length + '.csv'
  a.click()
  setTimeout(() => URL.revokeObjectURL(a.href), 1000)
}

type Props = SavedProps & {
  query: Query
  setQuery: (q: Query) => void
  map: (items: Site[]) => void
  read: (site: Site) => void
}
export function Europe({ query, setQuery, map, read, ...saved }: Props) {
  const { t, en, text } = useLanguage()
  const top = useRef<HTMLDivElement>(null)
  const { q, iso, source, institution, view, page } = query
  const filter = (next: Partial<Query>) => setQuery({ ...query, page: 0, ...next })
  const matches = (p: Reference) =>
    (!institution || p.institution === institution) && (view !== 'bulletins' || isBulletin(p))
  const items = useMemo(
    () =>
      searchSites(
        records.filter((s) => {
          const r = s.research!
          return (
            (!iso || r.iso === iso) &&
            (!source || source === r.source) &&
            (view !== 'stories' || r.featured) &&
            (view !== 'abstracts' || r.abstractKey) &&
            r.references.some(matches)
          )
        }),
        q,
      ),
    [q, iso, source, institution, view],
  )
  const pages = Math.ceil(items.length / pageSize)
  const turn = (index: number) => {
    filter({ page: index })
    top.current?.scrollIntoView()
  }
  return (
    <main className="collection europe">
      <div className="research-banner">
        <div>
          <span className="overline">{t('考古与历史文献', 'Archaeology & scholarship')}</span>
          <h1>{t('欧洲发现', 'European discoveries')}</h1>
          <p>
            {t(
              '查阅考古公报、论文书目与出土材料记录。一个地点可能对应多项发现。',
              'Explore archaeological bulletins, research papers and finds. A place may have several records.',
            )}
          </p>
          <div className="stats">
            <span>
              <b>{records.length.toLocaleString('en')}</b>
              {t('条记录', 'records')}
            </span>
            <span>
              <b>{countries.length}</b>
              {t('个国家和地区', 'countries & territories')}
            </span>
            <span>
              <b>{Object.keys(archives).length}</b>
              {t('个资料库', 'archives')}
            </span>
          </div>
        </div>
      </div>
      <div ref={top} className="research-top">
        <div className="switches">
          {(Object.keys(groups) as (keyof typeof groups)[]).map((k) => (
            <button key={k} aria-pressed={view === k} onClick={() => filter({ view: k })}>
              {groups[k][en ? 1 : 0]}
            </button>
          ))}
        </div>
        <div className="actions">
          <button className="csv" disabled={!items.length} onClick={() => exportRecords(items)}>
            <Download size={16} />
            {t('导出 CSV', 'Export CSV')}
          </button>
          <button className="primary" disabled={!items.length} onClick={() => map(items)}>
            <MapPinned size={17} />
            {t('在地图查看', 'View on map')}
          </button>
        </div>
      </div>
      <div className="query-bar">
        <label>
          <Search size={17} />
          <input
            aria-label={t('检索欧洲发现', 'Search European discoveries')}
            type="search"
            value={q}
            onChange={(e) => filter({ q: e.target.value })}
            placeholder={t('地点、论文、作者或 DOI', 'Place, paper, author or DOI')}
          />
        </label>
        <select
          aria-label={t('国家或地区', 'Country or territory')}
          value={iso}
          onChange={(e) => filter({ iso: e.target.value })}
        >
          <option value="">{t('全部国家和地区', 'All countries & territories')}</option>
          {[...countries]
            .sort((a, b) => text(a[1]).country.localeCompare(text(b[1]).country, en ? 'en' : 'zh'))
            .map(([code, s]) => (
              <option value={code} key={code}>
                {text(s).country}
              </option>
            ))}
        </select>
        <select
          aria-label={t('资料库', 'Archive')}
          value={source}
          onChange={(e) => filter({ source: e.target.value })}
        >
          <option value="">{t('全部资料库', 'All archives')}</option>
          {Object.keys(archives).map((name) => (
            <option key={name}>{name}</option>
          ))}
        </select>
        <select
          aria-label={t('期刊关联机构', 'Journal institution')}
          value={institution}
          onChange={(e) => filter({ institution: e.target.value })}
        >
          <option value="">{t('全部期刊关联机构', 'All journal institutions')}</option>
          {[...institutions]
            .map(([key, zh]) => ({ key, label: en ? key : zh }))
            .sort((a, b) => a.label.localeCompare(b.label, en ? 'en' : 'zh'))
            .map(({ key, label }) => (
              <option key={key} value={key}>
                {label}
              </option>
            ))}
        </select>
      </div>
      <div className="result-info" role="status">
        <strong>
          {items.length.toLocaleString('en')} {t('条记录', 'records')}
        </strong>
        {view === 'bulletins' && <small>{t('依据公报类刊名筛选', 'Based on bulletin titles')}</small>}
        <button onClick={() => setQuery(initial)}>{t('重置筛选', 'Reset filters')}</button>
      </div>
      {items.length > 0 ? (
        <div className="record-list paper">
          {items.slice(page * pageSize, page * pageSize + pageSize).map((s) => {
            const site = text(s),
              r = s.research!,
              { icon: Icon, color } = categories[s.type]
            const ref =
              r.references.find((p) => matches(p) && r.abstractKey === p.key) ?? r.references.find(matches)!
            return (
              <article key={s.id}>
                <button className="entry" onClick={() => read(s)}>
                  <span className="archive-icon" style={{ color }}>
                    <Icon />
                  </span>
                  <span className="entry-name">
                    <b>{site.name}</b>
                    <small>
                      {site.country} · {site.location}
                    </small>
                  </span>
                  <span className="entry-time">
                    {site.period}
                    <small>{r.source}</small>
                  </span>
                  <span className="entry-cite">
                    <strong>{(!en && ref.titleZh) || ref.title}</strong>
                    <small>
                      {r.featured && <BookOpenText size={14} />}
                      {(!en && ref.institutionZh) || ref.institution || ref.journal || r.key}
                      {ref.year ? ' · ' + ref.year : ''}
                    </small>
                  </span>
                  <ChevronRight className="entry-arrow" size={18} />
                </button>
                <Save site={s} {...saved} />
              </article>
            )
          })}
        </div>
      ) : (
        <p className="no-records">
          {t('没有匹配的记录，请尝试其他筛选条件。', 'No records found. Try changing the filters.')}
        </p>
      )}
      {pages > 1 && (
        <div className="pagination">
          <button aria-label={t('上一页', 'Previous page')} disabled={!page} onClick={() => turn(page - 1)}>
            <ChevronLeft size={18} />
          </button>
          <select aria-label={t('页码', 'Page')} value={page} onChange={(e) => turn(Number(e.target.value))}>
            {Array.from({ length: pages }, (_, i) => (
              <option value={i} key={i}>
                {i + 1} / {pages}
              </option>
            ))}
          </select>
          <button
            aria-label={t('下一页', 'Next page')}
            disabled={page + 1 >= pages}
            onClick={() => turn(page + 1)}
          >
            <ChevronRight size={18} />
          </button>
        </div>
      )}
    </main>
  )
}
