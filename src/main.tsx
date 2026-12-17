import { useEffect, useState } from 'react'
import { createRoot } from 'react-dom/client'
import { Bookmark, ListFilter } from 'lucide-react'
import { Header, Filters, type FiltersState } from './Controls'
import { About, Gallery, Modal, SiteCard, Story } from './Discoveries'
import { WorldMap, type Focus } from './WorldMap'
import { Timeline } from './Timeline'
import { allTime, sites, type Interval, type Page, type Site } from './atlas'
import { research } from './research'
import { LanguageProvider, useLanguage } from './language'
import { Europe, initial } from './Europe'
import './styles.css'
import './europe.css'

const allRecords = [...sites, ...research]
function pool(filters: FiltersState) {
  return filters.continent === '欧洲' || (filters.type && !sites.some((s) => s.type === filters.type))
    ? allRecords
    : sites
}
const noFilters = { continent: '', type: '' }
const storageKey = 'history-atlas:favorites'
function savedPlaces(): Set<number> {
  try {
    return new Set(JSON.parse(localStorage.getItem(storageKey) ?? '[]'))
  } catch {
    return new Set()
  }
}

function App() {
  const { t, text, label } = useLanguage()
  const [query, setQuery] = useState(initial)
  const [subset, setSubset] = useState<Site[]>()
  const [page, setPage] = useState<Page>('地图探索')
  const [active, select] = useState<Site | undefined>(sites[0])
  const [focus, setFocus] = useState<Focus>({})
  const [modal, show] = useState<Site | 'about'>()
  const [filters, setFilters] = useState<FiltersState>(noFilters)
  const [range, setRange] = useState<Interval>(allTime)
  const [playing, setPlaying] = useState(false)
  const [saved, save] = useState(savedPlaces)
  const [notice, notify] = useState('')
  const [expanded, expand] = useState(false)
  const isMap = page === '地图探索'
  const favorites = page === '我的收藏'
  const available = favorites ? allRecords : isMap ? (subset ?? pool(filters)) : sites
  const items = available.filter(
    (s) =>
      (!favorites || saved.has(s.id)) &&
      (!filters.continent || s.continent === filters.continent) &&
      (!filters.type || s.type === filters.type) &&
      (!isMap || (s.start <= range[1] && s.end >= range[0])),
  )
  const current = active && items.includes(active) ? active : undefined
  const storyProps = {
    saved,
    toggle: (site: Site) => {
      const next = new Set(saved)
      const remove = next.delete(site.id)
      if (!remove) next.add(site.id)
      save(next)
      try {
        localStorage.setItem(storageKey, JSON.stringify([...next]))
        notify(remove ? t('已取消收藏', 'Bookmark removed') : t('已加入我的收藏', 'Bookmark saved'))
      } catch {
        notify(
          t('浏览器存储不可用，本次收藏仅在当前页面生效', 'Bookmarks are only available for this session.'),
        )
      }
    },
  }
  useEffect(() => {
    if (!notice) return
    const id = setTimeout(() => notify(''), 1850)
    return () => clearTimeout(id)
  }, [notice])
  useEffect(() => {
    function escape(e: KeyboardEvent) {
      if (e.key === 'Escape' && !document.querySelector('dialog[open]')) expand(false)
    }
    window.addEventListener('keydown', escape)
    return () => window.removeEventListener('keydown', escape)
  }, [])

  function reset() {
    setSubset(undefined)
    setPlaying(false)
    setRange(allTime)
    setFilters(noFilters)
    setFocus({})
  }
  function change(page: Page) {
    reset()
    expand(false)
    setPage(page)
    select(sites[0])
  }
  function pick(site: Site, zoom?: number) {
    setPlaying(false)
    select(site)
    setFocus({ site, zoom })
  }
  function locate(site: Site) {
    show(undefined)
    reset()
    setPage('地图探索')
    if (site.research) setFilters({ continent: '欧洲', type: '' })
    pick(site, site.research ? 7 : 2.4)
  }
  function viewGroup(group: Site[]) {
    reset()
    setPage('地图探索')
    setFilters({ continent: '欧洲', type: '' })
    setSubset(group)
    select(group[0])
    setFocus({ group })
  }
  function filter(next: FiltersState) {
    setPlaying(false)
    setFilters(next)
    if (isMap) {
      const nextSubset = next.continent === '欧洲' ? subset : undefined
      setSubset(nextSubset)
      const group = (nextSubset ?? pool(next)).filter(
        (s) =>
          (!next.type || s.type === next.type) &&
          (!next.continent || s.continent === next.continent) &&
          s.start <= range[1] &&
          s.end >= range[0],
      )
      select(group[0])
      setFocus(next.continent || next.type ? { group } : {})
    }
  }
  function read(site: Site | 'about') {
    setPlaying(false)
    show(site)
  }
  const emptyFavorites = favorites && !saved.size
  const empty = (
    <div className="empty paper">
      {emptyFavorites ? <Bookmark size={28} /> : <ListFilter size={28} />}
      <h3>
        {emptyFavorites
          ? t('还没有收藏遗址', 'No bookmarks yet')
          : t('没有符合条件的遗址', 'No matching records')}
      </h3>
      {emptyFavorites && (
        <p>
          {t('点击遗址旁的书签，即可在这里重温它的故事。', 'Bookmark a site or find to revisit it here.')}
        </p>
      )}
      <button className="primary" onClick={() => (emptyFavorites ? change('遗址图鉴') : reset())}>
        {emptyFavorites ? t('浏览遗址图鉴', 'Browse gallery') : t('重置筛选', 'Reset filters')}
      </button>
    </div>
  )

  return (
    <div className={'app' + (expanded ? ' expanded' : '')}>
      {!expanded && <Header page={page} change={change} pick={locate} about={() => read('about')} />}
      {page === '欧洲发现' ? (
        <Europe query={query} setQuery={setQuery} map={viewGroup} read={read} {...storyProps} />
      ) : isMap ? (
        <main className="map-page">
          <WorldMap
            places={items}
            active={current}
            focus={focus}
            expanded={expanded}
            onExpand={() => expand(!expanded)}
            onSelect={(site) => {
              setPlaying(false)
              if (innerWidth <= 760 || !current) pick(site)
              else select(site)
            }}
          />
          <Filters filters={filters} update={filter} />
          {subset && (
            <button className="back-results paper" onClick={() => change('欧洲发现')}>
              {t('返回检索', 'Results')} · {items.length}
            </button>
          )}
          {current && (
            <SiteCard
              {...storyProps}
              site={current}
              places={items}
              onRead={() => read(current)}
              onClose={() => select(undefined)}
              onCycle={(site) => pick(site)}
            />
          )}
          {items.length === 0 && empty}
          <Timeline range={range} onChange={setRange} playing={playing} setPlaying={setPlaying} />
        </main>
      ) : (
        <main className="collection" key={page}>
          <div className="collection-title">
            <h1>
              {label(page)}
              <small>
                {items.length} {t('处', 'sites')}
              </small>
            </h1>
            {!emptyFavorites && <Filters filters={filters} update={filter} includeResearch={favorites} />}
          </div>
          {items.length ? <Gallery {...storyProps} items={items} onRead={read} /> : empty}
        </main>
      )}
      {modal && (
        <Modal
          onClose={() => show(undefined)}
          title={modal === 'about' ? t('关于地图', 'About') : text(modal).name}
        >
          {modal === 'about' ? (
            <About />
          ) : (
            <Story site={modal} {...storyProps} onLocate={() => locate(modal)} />
          )}
          {notice && (
            <span className="toast" role="status">
              {notice}
            </span>
          )}
        </Modal>
      )}
      {notice && !modal && (
        <span className="toast" role="status">
          {notice}
        </span>
      )}
    </div>
  )
}
createRoot(document.getElementById('root')!).render(
  <LanguageProvider>
    <App />
  </LanguageProvider>,
)
