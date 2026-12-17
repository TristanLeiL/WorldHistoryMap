import { useEffect, useRef, type ReactNode } from 'react'
import {
  ArrowRight,
  ArrowUpRight,
  Bookmark,
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  Crosshair,
  ExternalLink,
  MapPin,
  MapPinned,
  X,
} from 'lucide-react'
import { categories, coordinates, picture, sites, type Site, type SavedProps } from './atlas'
import globe from './assets/globe.svg?inline'
import license from './assets/OFL.txt?raw'
import { useLanguage } from './language'
import { archives, research, type Research } from './research'

export function Save({ site, saved, toggle }: SavedProps & { site: Site }) {
  const { t, text } = useLanguage()
  const has = saved.has(site.id)
  return (
    <button
      className="save"
      aria-pressed={has}
      title={has ? t('取消收藏', 'Unsave') : t('收藏遗址', 'Save')}
      aria-label={(has ? t('取消收藏', 'Unsave ') : t('收藏', 'Save ')) + text(site).name}
      onClick={() => toggle(site)}
    >
      <Bookmark fill={has ? 'currentColor' : 'none'} />
    </button>
  )
}
function Meta({ site }: { site: Site }) {
  const { text } = useLanguage()
  const copy = text(site)
  return (
    <div className="meta">
      <span>
        <MapPin />
        {copy.country} · {copy.location}
      </span>
      <span>
        <CalendarDays />
        {copy.period}
      </span>
      <span className="coords">
        <Crosshair />
        {coordinates(site)}
      </span>
    </div>
  )
}
function Type({ site }: { site: Site }) {
  const { label } = useLanguage()
  const { color, icon: Icon } = categories[site.type]
  return (
    <span className="badge" style={{ color }}>
      <Icon size={15} />
      {label(site.type)}
    </span>
  )
}
function Illustration({ site }: { site: Site }) {
  const { t, text } = useLanguage()
  return (
    <>
      {site.research ? (
        <span
          className="location-art"
          style={{
            backgroundPosition: 'calc(50% - ' + site.lng * 6 + 'px) calc(50% + ' + site.lat * 6 + 'px)',
          }}
        >
          <MapPin size={35} fill="currentColor" stroke="white" />
        </span>
      ) : (
        <>
          <img src={picture(site)} loading="lazy" alt={text(site).name + t(' 示意图', ' · illustration')} />
          <span className="credit">{t('示意图', 'Illustration')}</span>
        </>
      )}
      <Type site={site} />
    </>
  )
}
interface CardProps extends SavedProps {
  site: Site
  places: Site[]
  onRead: () => void
  onClose: () => void
  onCycle: (s: Site) => void
}

export function SiteCard({ site, places, onClose, onRead, onCycle, ...props }: CardProps) {
  const { t, text } = useLanguage()
  const copy = text(site)
  const index = places.indexOf(site)
  function cycle(step: number) {
    onCycle(places[(index + step + places.length) % places.length])
  }
  return (
    <article className="spotlight paper" aria-label={t('遗址概览', 'Site overview')}>
      <div className="photo" key={site.id}>
        <button onClick={onRead} aria-label={t('阅读', 'Read ') + copy.name}>
          <Illustration site={site} />
        </button>
      </div>
      <button className="close" aria-label={t('关闭概览', 'Close overview')} onClick={onClose}>
        <X size={18} />
      </button>
      <div className="spot-body">
        <div className="spot-title">
          <h2>
            <button onClick={onRead}>{copy.name}</button>
          </h2>
          <Save site={site} {...props} />
        </div>
        <Meta site={site} />
        <p>{copy.summary}</p>
        <div className="spot-actions">
          <button className="primary" onClick={onRead}>
            {t('查看详情', 'Details')} <ArrowRight size={17} />
          </button>
          {places.length > 1 && (
            <div className="cycle">
              <button
                aria-label={t('上一处遗址', 'Previous site')}
                title={t('上一处', 'Previous')}
                onClick={() => cycle(-1)}
              >
                <ChevronLeft />
              </button>
              <span>
                {index + 1} <i>/</i> {places.length}
              </span>
              <button
                aria-label={t('下一处遗址', 'Next site')}
                title={t('下一处', 'Next')}
                onClick={() => cycle(1)}
              >
                <ChevronRight />
              </button>
            </div>
          )}
        </div>
      </div>
    </article>
  )
}
interface GalleryProps extends SavedProps {
  items: Site[]
  onRead: (s: Site) => void
}
export function Gallery({ items, onRead, ...props }: GalleryProps) {
  const { text } = useLanguage()
  return (
    <div className="gallery">
      {items.map((site) => (
        <article key={site.id} className="tile paper">
          <button className="tile-link" onClick={() => onRead(site)}>
            <div className="tile-img">
              <Illustration site={site} />
            </div>
            <h2>
              {text(site).name}
              <ArrowUpRight size={18} />
            </h2>
            <p>
              {text(site).country} · {text(site).period}
            </p>
          </button>
          <Save site={site} {...props} />
        </article>
      ))}
    </div>
  )
}
export function Modal({
  title,
  onClose,
  children,
}: {
  title: string
  onClose: () => void
  children: ReactNode
}) {
  const ref = useRef<HTMLDialogElement>(null)
  const { t, switchLanguage } = useLanguage()
  useEffect(() => {
    const dialog = ref.current!
    dialog.showModal()
    return () => dialog.close()
  }, [])
  return (
    <dialog
      ref={ref}
      aria-label={title}
      className="modal paper"
      onCancel={onClose}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose()
      }}
    >
      <div className="inner">
        <button className="close" onClick={onClose} aria-label={t('关闭', 'Close')}>
          <X size={20} />
        </button>
        <button className="language" onClick={switchLanguage}>
          {t('EN', '中文')}
        </button>
        {children}
      </div>
    </dialog>
  )
}

function Sources({ record: r }: { record: Research }) {
  const { t, en } = useLanguage()
  return (
    <div className="references">
      <h3>{t('研究与出处', 'Research & sources')}</h3>
      <div className="record-key">{r.key}</div>
      {r.quote && (
        <blockquote>
          <small>{t('铭文转写 · 节选', 'Inscription · transcription excerpt')}</small>
          {r.quote}
        </blockquote>
      )}
      {r.references.map((p, i) => (
        <div className="citation" key={i}>
          {r.abstractKey && r.abstractKey === p.key && (
            <small>{t('发现简介依据此文摘要', 'Summary based on this abstract')}</small>
          )}
          {!en && p.titleZh && (
            <p>
              {p.titleZh} <small>参考译名</small>
            </p>
          )}
          {p.url ? (
            <a href={p.url} target="_blank" rel="noreferrer">
              {p.title}
              <ExternalLink size={14} />
            </a>
          ) : (
            <strong>{p.title}</strong>
          )}
          <div>{[p.author, p.journal, p.year].filter(Boolean).join(' · ')}</div>
          {p.institution && (
            <div>
              {t('期刊关联机构', 'Journal institution')} · {(!en && p.institutionZh) || p.institution}
            </div>
          )}
          {p.url?.startsWith('https://doi.org/') && <div>DOI · {p.url.slice(16)}</div>}
        </div>
      ))}
      <small>
        {archives[r.source][en ? 1 : 0]} · {r.credits}
      </small>
    </div>
  )
}

export function Story({ site, onLocate, ...props }: SavedProps & { site: Site; onLocate: () => void }) {
  const { t, text } = useLanguage()
  const copy = text(site)
  return (
    <>
      <div className="story-img">
        <Illustration site={site} />
      </div>
      <div className="story">
        <div className="spot-title">
          <h2>{copy.name}</h2>
          <Save site={site} {...props} />
        </div>
        {site.name !== site.en && <div className="english">{t(site.en, site.name)}</div>}
        <Meta site={site} />
        <p>{copy.summary}</p>
        <p>{copy.detail}</p>
        {site.research ? (
          <Sources record={site.research} />
        ) : (
          <div className="source">
            {t(
              '经纬度取自联合国教科文组织世界遗产名录，标示遗产地代表点，可能与具体出土位置有偏差。年代为遗址的代表性历史时期。',
              'Coordinates refer to the representative point in the UNESCO World Heritage List. The actual findspot may differ. Dates reflect a representative period of the site.',
            )}
          </div>
        )}
        <div className="story-actions">
          <a
            target="_blank"
            rel="noopener noreferrer"
            href={site.research?.link ?? 'https://whc.unesco.org/en/list/' + site.id + '/'}
          >
            {site.research ? t('查看来源档案', 'Source archive') : t('查看世界遗产档案', 'UNESCO record')}{' '}
            <ExternalLink size={15} />
          </a>
          <button className="primary" onClick={onLocate}>
            <MapPinned size={17} />
            {t('地图定位', 'Locate')}
          </button>
        </div>
      </div>
    </>
  )
}
const credits = {
  EDH: 'Heidelberg Academy of Sciences and Humanities · CC BY-SA 4.0',
  Pleiades: 'Pleiades contributors · CC BY 3.0',
  AADR: 'Mallick & Reich 2024 · v62.0 · Poseidon',
  AIDA: 'Palmisano et al. · CC BY 4.0 · IntCal20',
  NeoNet: 'Huet et al. · University of Pisa · GPL-3.0 repository',
}
export function About() {
  const { t, label, en } = useLanguage()
  return (
    <div className="about story">
      <img width="54" height="54" src={globe} alt="" />
      <h2>{t('关于世界历史地图', 'About World History Atlas')}</h2>
      <p>
        {t(
          '地图收录六大洲的 ' +
            sites.length +
            ' 处世界遗产和 ' +
            research.length +
            ' 条欧洲考古记录。选择“欧洲发现”或将地区筛选为欧洲，查看研究资料。点击数字可放大一组相邻记录。',
          'The atlas includes ' +
            sites.length +
            ' World Heritage sites across six continents and ' +
            research.length +
            ' European records. Choose Europe in the navigation or region filter. Select a numbered cluster to explore nearby records.',
        )}
      </p>
      <h3>{t('如何读图', 'Reading the map')}</h3>
      <div className="legend">
        {Object.entries(categories).map(([key, { icon: Icon, color }]) => (
          <span key={key}>
            <Icon color={color} size={19} />
            {label(key)}
          </span>
        ))}
      </div>
      <p>
        {t(
          '拖动时间轴两端筛选年代。刻度间隔代表的年数不同。播放时会逐渐扩大时段。收藏保存在当前浏览器。',
          'Drag either end of the timeline to filter by period. Time intervals vary in length. Play expands the interval. Bookmarks are saved in this browser.',
        )}
      </p>
      <h3>{t('欧洲研究资料', 'European research collections')}</h3>
      <p>
        {t(
          '一处地点可以对应多条记录。年代可能是某件器物或样本的年代。坐标是资料中的代表位置。简介依据公开目录、论文摘要和考古背景编写。著录的文献保留原题，关联机构指相关刊物或学术组织，不代表作者单位。',
          'One location may have multiple records. Dates may refer to a particular object or sample. Points represent reported localities. Summaries draw on catalogues, abstracts and archaeological context. Original titles are preserved. Institutions refer to journal associations and may differ from author affiliations.',
        )}
      </p>
      {Object.entries(archives).map(([key, archive]) => (
        <p key={key}>
          <a href={archive[2]} target="_blank" rel="noreferrer">
            {key} · {archive[en ? 1 : 0]}
          </a>
          <br />
          <small>{credits[key as keyof typeof credits]}</small>
        </p>
      ))}
      <p>
        <a target="_blank" rel="noreferrer" href="https://doi.org/10.1038/s41597-024-03031-7">
          Mallick et al. (2024), Scientific Data
        </a>{' '}
        ·{' '}
        <a target="_blank" rel="noreferrer" href="https://creativecommons.org/licenses/by-sa/4.0/">
          CC BY-SA 4.0
        </a>{' '}
        ·{' '}
        <a target="_blank" rel="noreferrer" href="https://creativecommons.org/licenses/by/3.0/">
          CC BY 3.0
        </a>{' '}
        ·{' '}
        <a target="_blank" rel="noreferrer" href="https://creativecommons.org/licenses/by/4.0/">
          CC BY 4.0
        </a>
      </p>
      <h3>{t('世界遗产与制图', 'World Heritage & cartography')}</h3>
      <p>
        <a
          href="https://github.com/eprendergast/unesco-api/blob/4eeb48e81cedb57584ef0d0d5260bb31ac8923a3/app/data/unesco.xml"
          target="_blank"
          rel="noreferrer"
        >
          {t('UNESCO 世界遗产名录快照', 'UNESCO World Heritage List snapshot')}
        </a>{' '}
        ·{' '}
        <a href="https://www.naturalearthdata.com/" target="_blank" rel="noreferrer">
          Natural Earth
        </a>{' '}
        ·{' '}
        <a href="https://github.com/turban/webgl-earth" target="_blank" rel="noreferrer">
          WebGL Earth
        </a>
      </p>
      <p>
        {t(
          '边界仅供现代地理参照。遗产插图仅作示意。',
          'Boundaries are modern geographic references. Heritage images are illustrative.',
        )}
      </p>
      <details>
        <summary>{t('中文字体授权', 'Font licence')} · Noto Serif SC</summary>
        <pre>{license}</pre>
      </details>
    </div>
  )
}
