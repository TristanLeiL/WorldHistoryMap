import { useLayoutEffect, useMemo, useRef, useState, type CSSProperties } from 'react'
import { select } from 'd3-selection'
import { zoom, zoomIdentity, type ZoomTransform } from 'd3-zoom'
import 'd3-transition'
import { LocateFixed, Minus, Plus, Layers3, Check, Maximize, Minimize, X } from 'lucide-react'
import { categories, type Site } from './atlas'
import { searchSites, useLanguage } from './language'
import ship from './assets/ship.svg?inline'

export type Focus = { site?: Site; zoom?: number; group?: Site[] }
interface Props {
  places: Site[]
  active?: Site
  focus: Focus
  onSelect: (site: Site) => void
  expanded: boolean
  onExpand: () => void
}

// Plate carrée raster with a slightly taller display scale. Coordinates stay
// in the same frame as the raster, including the two repeats across the dateline.
function projection(width: number, height: number) {
  const small = width <= 760
  const world = Math.max(width * 0.902, height * (small ? 1.64 : 1.55))
  const tall = Math.max(height * 1.05, world * 0.54)
  const x = width * (small ? 0.5 : 0.571) - (small ? (world * 30) / 360 : 0)
  const y = Math.max(height - tall / 2, height * (small ? 0.47 : 0.494))
  const point = (lon: number, lat: number): [number, number] => [
    x + (world * lon) / 360,
    y - (tall * lat) / 180,
  ]
  return { world, tall, x, y, point, small }
}

const maxZoom = 10
const names: [string, string, number, number, ('ocean' | 'sea')?][] = [
  ['北美洲', 'North America', -100, 54],
  ['南美洲', 'South America', -50, -15],
  ['欧洲', 'Europe', 24, 55],
  ['亚洲', 'Asia', 79, 59],
  ['非洲', 'Africa', 23, 3],
  ['大洋洲', 'Oceania', 133, -28],
  ['南极洲', 'Antarctica', 10, -77],
  ['大西洋', 'Atlantic Ocean', -36, 20, 'ocean'],
  ['印度洋', 'Indian Ocean', 76, -20, 'ocean'],
  ['太平洋', 'Pacific Ocean', -143, 1, 'ocean'],
  ['北冰洋', 'Arctic Ocean', 85, 81, 'ocean'],
  ['地中海', 'Mediterranean Sea', 10, 38, 'sea'],
  ['北海', 'North Sea', 3, 56, 'sea'],
  ['波罗的海', 'Baltic Sea', 19, 57, 'sea'],
  ['黑海', 'Black Sea', 34, 43.5, 'sea'],
]
const shortNames: Record<number, string> = {
  4: '维京人遗址',
  91: '罗马斗兽场',
  27: '梅萨维德',
  441: '兵马俑',
  364: '大津巴布韦',
  715: '复活节岛',
  198: '卡霍基亚',
  1572: '哥贝克力',
}
const shortEnglishNames: Record<number, string> = {
  27: 'Mesa Verde',
  438: 'Great Wall',
  715: 'Rapa Nui',
}

type Point = { x: number; y: number }
type Rect = Point & { w: number; h: number }
const overlaps = (a: Rect, b: Rect) =>
  Math.abs(a.x - b.x) * 2 < a.w + b.w && Math.abs(a.y - b.y) * 2 < a.h + b.h

type Cluster = { lng: number; lat: number; records: Site[] }

// Grid boundaries stay fixed in geographic space while panning. A zoom level
// change splits each cell into four. Keep individual heritage pins and the
// selected record out of the totals, even if their coordinates coincide.
function groupSites(places: Site[], active: Site | undefined, step: number) {
  const cells = new Map<string, Cluster>()
  const pins: Site[] = []
  for (const site of places) {
    if (!site.research || site === active) {
      pins.push(site)
      continue
    }
    const key = Math.floor(site.lng / step) + ':' + Math.floor(site.lat / step)
    const cell: Cluster = cells.get(key) ?? { lng: 0, lat: 0, records: [] }
    cell.records.push(site)
    cell.lng += site.lng
    cell.lat += site.lat
    cells.set(key, cell)
  }
  const clusters: Cluster[] = []
  for (const cell of cells.values()) {
    const n = cell.records.length
    if (n === 1) pins.push(cell.records[0])
    else clusters.push({ lng: cell.lng / n, lat: cell.lat / n, records: cell.records })
  }
  return { pins, clusters }
}

// Move a regional count clear of markers while retaining the true centre for zoom.
function placeCount(point: Point, boxes: Rect[], size: number) {
  for (let radius = 0; radius <= 120; radius += 10) {
    const steps = radius ? Math.max(12, radius / 2) : 1
    for (let i = 0; i < steps; i++) {
      const angle = (2 * Math.PI * i) / steps
      const candidate = {
        x: point.x + radius * Math.cos(angle),
        y: point.y + radius * Math.sin(angle),
        w: size,
        h: size,
      }
      if (!boxes.some((b) => overlaps(b, candidate))) return candidate
    }
  }
  return { ...point, w: size, h: size }
}

// Reduce close neighbours to dots and reserve space for each caption in priority order.
function layout(
  groups: ReturnType<typeof groupSites>,
  active: Site | undefined,
  point: (lng: number, lat: number) => Point,
  small: boolean,
  scale: number,
  width: number,
  height: number,
  en: boolean,
) {
  const boxes: Rect[] = []
  const visible = (p: Point) => p.x >= -60 && p.x <= width + 60 && p.y >= -60 && p.y <= height + 60
  const priority = (s: Site) => (s === active ? 3 : [252, 438, 274].includes(s.id) ? 2 : s.research ? 0 : 1)
  const ordered = groups.pins
    .filter((site) => !site.research || site === active || visible(point(site.lng, site.lat)))
    .sort((a, b) => priority(b) - priority(a))
  const crowded: Cluster[] = []
  const pins = ordered.flatMap((site) => {
    const { x, y } = point(site.lng, site.lat)
    const size = site === active ? 52 : small ? 30 : 36
    const box = { x, y: y - size * 0.6, w: size + 3, h: size + 6 }
    const dot = boxes.some((other) => overlaps(box, other))
    if (dot && site.research && boxes.some((other) => overlaps({ x, y, w: 20, h: 20 }, other))) {
      crowded.push({ lng: site.lng, lat: site.lat, records: [site] })
      return []
    }
    boxes.push(dot ? { x, y, w: 13, h: 13 } : box)
    if (site === active)
      boxes.push({
        x,
        y: y + 14,
        w: Math.min(177, (en ? site.en.length * 8 : site.name.length * 15) + 15),
        h: 35,
      })
    return [{ x, y, site, dot }]
  })
  const withCaption = (pin: (typeof pins)[number]) => {
    const { x, y, site, dot } = pin
    const label = en ? (shortEnglishNames[site.id] ?? site.en) : (shortNames[site.id] ?? site.name)
    const below = { x, y: y + 14, w: Math.min(185, label.length * (en ? 8 : 14) + 10), h: 21 }
    const candidates = [below]
    if ([438, 274, 114, 373, 91].includes(site.id)) candidates.push({ ...below, y: y - 59 })
    const free = candidates.find((box) => !boxes.some((b) => overlaps(b, box)))
    const caption = site === active ? below : !dot && (!small || scale > 1.3) ? free : undefined
    if (caption && site !== active) boxes.push(caption)
    return { ...pin, caption, label }
  }
  // Keep the heritage names readable on larger screens before placing counts.
  const priorityLabel = (pin: (typeof pins)[number]) => !small && !pin.site.research
  const featured = pins.filter(priorityLabel).map(withCaption)
  const counts = [...groups.clusters, ...crowded].flatMap((cluster) => {
    const centre = point(cluster.lng, cluster.lat)
    if (!visible(centre)) return []
    const diameter = cluster.records.length >= 1000 ? 44 : cluster.records.length >= 100 ? 39 : 33
    const box = placeCount(centre, boxes, diameter + 5)
    boxes.push(box)
    return [{ ...cluster, x: box.x, y: box.y, diameter }]
  })
  const markers = [...featured, ...pins.filter((pin) => !priorityLabel(pin)).map(withCaption)]
  return { markers, boxes, counts }
}

function Compass() {
  return (
    <svg viewBox="0 0 120 120" className="compass" aria-hidden="true">
      <g fill="none" stroke="currentColor">
        {[31, 36, 38].map((r) => (
          <circle key={r} cx="60" cy="60" r={r} strokeWidth={r === 36 ? 1.6 : 0.8} />
        ))}
        {Array.from({ length: 60 }, (_, i) => (
          <path
            key={i}
            d={i % 5 === 0 ? 'M60 22v8' : 'M60 24v3'}
            strokeWidth={i % 5 === 0 ? 1.3 : 0.7}
            transform={'rotate(' + i * 6 + ' 60 60)'}
          />
        ))}
        {[45, 135, 225, 315, 0, 90, 180, 270].map((deg) => (
          <g
            key={deg}
            transform={'rotate(' + deg + ' 60 60) translate(60 60) scale(' + (deg % 90 ? 0.74 : 1) + ')'}
          >
            <path d="M0 -46L8 0H-8Z" fill="#f3e5c4" />
            <path d="M0 -46L8 0H0Z" fill={deg === 0 ? '#ab452a' : 'currentColor'} />
          </g>
        ))}
        <circle cx="60" cy="60" r="5" fill="#efe1bd" strokeWidth="2" />
      </g>
      <g fill="currentColor" textAnchor="middle" fontFamily="Georgia,serif" fontSize="13" fontWeight="bold">
        <text x="60" y="12">
          N
        </text>
        <text x="60" y="118">
          S
        </text>
        <text x="7" y="65">
          W
        </text>
        <text x="113" y="65">
          E
        </text>
      </g>
    </svg>
  )
}

function ClusterPicker({
  records,
  onSelect,
  onClose,
}: {
  records: Site[]
  onSelect: (site: Site) => void
  onClose: () => void
}) {
  const { t, text } = useLanguage()
  const ref = useRef<HTMLDialogElement>(null)
  const [query, setQuery] = useState('')
  const results = searchSites(records, query)
  const placeholder = t('搜索地名、编号、参考文献', 'Search places, IDs or references')
  useLayoutEffect(() => {
    const dialog = ref.current!
    dialog.showModal()
    return () => dialog.close()
  }, [])
  return (
    <dialog
      ref={ref}
      className="cluster-picker paper"
      aria-labelledby="cluster-heading"
      onCancel={onClose}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose()
      }}
    >
      <div>
        <h3 id="cluster-heading" aria-live="polite">
          {t('附近的研究记录', 'Nearby records')} · {results.length}
          {query && ' / ' + records.length}
        </h3>
        <button className="close" aria-label={t('关闭', 'Close')} onClick={onClose}>
          <X size={18} />
        </button>
        {records.length > 8 && (
          <input
            type="search"
            aria-label={placeholder}
            placeholder={placeholder}
            value={query}
            onChange={(e) => setQuery(e.currentTarget.value)}
          />
        )}
        <div className="cluster-list">
          {results.length === 0 && <p>{t('没有匹配的记录', 'No matching records')}</p>}
          {results.map((site) => {
            const copy = text(site)
            return (
              <button key={site.id} data-record={site.research?.key} onClick={() => onSelect(site)}>
                <b>{copy.name}</b>
                <span>
                  {copy.country} · {copy.period}
                </span>
                <small>{site.research?.key}</small>
              </button>
            )
          })}
        </div>
      </div>
    </dialog>
  )
}

export function WorldMap({ places, active, focus, onSelect, expanded, onExpand }: Props) {
  const { en, t, text } = useLanguage()
  const element = useRef<HTMLDivElement>(null)
  const [[width, height], resize] = useState([0, 0])
  const [transform, setTransform] = useState(zoomIdentity)
  const [options, setOptions] = useState({ 地理名称: true, 遗址名称: true, 经纬网格: true })
  const [layerOpen, setLayerOpen] = useState(false)
  const [picker, setPicker] = useState<Site[]>()
  const layerLabels = { 地理名称: 'Geography', 遗址名称: 'Site names', 经纬网格: 'Grid' }
  const [behavior] = useState(() =>
    zoom<HTMLDivElement, unknown>()
      .scaleExtent([1, maxZoom])
      .clickDistance(4)
      .on('zoom', (e) => setTransform(e.transform)),
  )
  const map = projection(width, height)
  const { world, tall, small } = map
  const duration = matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 360
  useLayoutEffect(() => {
    const node = element.current!
    const observer = new ResizeObserver(() => resize([node.clientWidth, node.clientHeight]))
    observer.observe(node)
    select(node).call(behavior)
    return () => {
      observer.disconnect()
      select(node).interrupt().on('.zoom', null)
    }
  }, [behavior])

  function go(target: ZoomTransform, animate = true) {
    const node = select(element.current!)
    const clamped = behavior.constrain()(
      target,
      [
        [0, 0],
        [width, height],
      ],
      behavior.translateExtent(),
    )
    if (animate && duration) node.transition().duration(duration).call(behavior.transform, clamped)
    else node.interrupt().call(behavior.transform, clamped)
  }
  function fit(group: Site[]) {
    // Fit the matching locations between the information card and map controls.
    let left = Infinity,
      right = -Infinity,
      top = Infinity,
      bottom = -Infinity
    for (const site of group) {
      const [px, py] = map.point(site.lng, site.lat)
      left = Math.min(left, px)
      right = Math.max(right, px)
      top = Math.min(top, py)
      bottom = Math.max(bottom, py)
    }
    // At tablet widths the card still occupies at least 294px on the left.
    const marginLeft = small ? 36 : Math.max(365, width * 0.255 + 60)
    const marginRight = small ? 58 : width * 0.045 + 60
    const availableWidth = width - marginLeft - marginRight
    const availableHeight = small ? height - 365 : height - 264
    const limit = group.some((s) => s.research) ? maxZoom : 3
    const k = Math.max(
      1,
      Math.min(
        limit,
        availableWidth / Math.max(1, right - left),
        availableHeight / Math.max(1, bottom - top),
      ),
    )
    go(
      zoomIdentity
        .translate(marginLeft + availableWidth / 2, height * (small ? 0.345 : 0.428))
        .scale(k)
        .translate(-(left + right) / 2, -(top + bottom) / 2),
    )
  }
  function resetView() {
    if (places.some((s) => s.research)) fit(places)
    else go(zoomIdentity)
  }
  function center(location: Pick<Site, 'lng' | 'lat'>, k: number) {
    const [sx, sy] = map.point(location.lng, location.lat)
    go(
      zoomIdentity
        .translate(width * (small ? 0.5 : 0.605), height * (small ? 0.345 : 0.428))
        .scale(k)
        .translate(-sx, -sy),
    )
  }
  useLayoutEffect(() => {
    if (!width) return
    const { x, y } = map
    behavior.translateExtent([
      [x - world * 0.9, y - tall / 2],
      [x + world * 0.9, y + tall / 2],
    ])
    if (focus.group?.length) fit(focus.group)
    else if (focus.site) center(focus.site, focus.zoom ?? Math.max(transform.k, 1.5))
    else go(zoomIdentity, false)
  }, [focus, width, height])

  function zoomBy(factor: number) {
    const center: [number, number] = [width * (small ? 0.5 : 0.59), height * (small ? 0.36 : 0.43)]
    select(element.current!)
      .transition()
      .duration(duration * 0.65)
      .call(behavior.scaleBy, factor, center)
  }
  function pan(key: string) {
    const step = 80 / transform.k
    if (key === '+' || key === '=') zoomBy(1.5)
    if (key === '-') zoomBy(1 / 1.5)
    if (key === 'Home') resetView()
    if (key.startsWith('Arrow'))
      go(
        transform.translate(
          key === 'ArrowLeft' ? step : key === 'ArrowRight' ? -step : 0,
          key === 'ArrowUp' ? step : key === 'ArrowDown' ? -step : 0,
        ),
      )
  }

  const scale = transform.k
  const point = (lng: number, lat: number) => {
    const [x, y] = transform.apply(map.point(lng, lat))
    return { x, y }
  }
  // About 62–124 px per grid cell. Panning reuses the groups at this zoom level.
  const pixelsPerDegree = Math.min(world / 360, tall / 180) * scale
  const step = 2 ** Math.ceil(Math.log2(62 / Math.max(1, pixelsPerDegree)))
  const groups = useMemo(() => groupSites(places, active, step), [places, active, step])
  const { markers, boxes, counts } = layout(groups, active, point, small, scale, width, height, en)
  function chooseRecord(site: Site) {
    setPicker(undefined)
    center(site, scale)
    onSelect(site)
  }
  function explore(cluster: Cluster) {
    if (cluster.records.length === 1) {
      chooseRecord(cluster.records[0])
    } else if (scale >= maxZoom - 0.01) {
      setPicker(cluster.records)
    } else {
      center(cluster, Math.min(maxZoom, scale * 2.4))
      element.current?.focus({ preventScroll: true })
    }
  }
  const inView = (x: number, y: number) => x >= 0 && x <= width && y >= 0 && y <= height
  const pos = (lng: number, lat: number) => {
    const { x, y } = point(lng, lat)
    return { left: x, top: y }
  }
  return (
    <>
      <div
        ref={element}
        className="map"
        tabIndex={0}
        role="region"
        aria-label={t(
          '世界地图，可用方向键平移、加减号缩放',
          'World map. Pan with arrow keys and zoom with plus or minus.',
        )}
        onKeyDown={(e) => pan(e.key)}
        onPointerDown={() => setLayerOpen(false)}
      >
        {width > 0 && (
          <>
            <div
              className="world"
              style={{ ...pos(-540, 90), width: world * 3 * scale, height: tall * scale }}
            >
              {options.经纬网格 && (
                <div
                  className="grid-lines"
                  style={{ backgroundSize: (world * scale) / 24 + 'px ' + (tall * scale) / 12 + 'px' }}
                />
              )}
            </div>
            <div className="patina" />
            {options.地理名称 &&
              names.map(([name, english, lon, lat, water]) => {
                if (water === 'sea' && scale < 3) return null
                const p = point(lon, lat)
                const w = en || water ? english.length * 10 : 74
                if (p.x < w / 2 || p.x > width - w / 2 || p.y < 24 || p.y > height - 24) return null
                if (boxes.some((b) => overlaps(b, { ...p, w, h: water ? 42 : 25 }))) return null
                return (
                  <div key={name} className={water ? 'ocean' : 'continent'} style={pos(lon, lat)}>
                    {t(name, english)}
                    {!en && water && <small>{english}</small>}
                  </div>
                )
              })}
            {scale < 2.6 && (
              <img className="ship" src={ship} alt="" style={{ ...pos(-23, -24), width: world * 0.077 }} />
            )}
            {counts.map((cluster) => {
              const { records, diameter, x, y } = cluster
              const n = records.length
              const label =
                n === 1
                  ? text(records[0]).name
                  : scale >= maxZoom - 0.01
                    ? t('查看附近的' + n + '条研究记录', 'Browse ' + n + ' nearby records')
                    : t('放大查看' + n + '条研究记录', 'Zoom to ' + n + ' research records')
              return (
                <button
                  key={'group-' + records[0].id}
                  className="map-cluster"
                  style={{ left: x, top: y, width: diameter, height: diameter }}
                  aria-label={label}
                  title={label}
                  tabIndex={inView(x, y) ? 0 : -1}
                  data-count={n}
                  onClick={() => explore(cluster)}
                >
                  {n}
                </button>
              )
            })}
            {markers.map(({ x, y, site, dot, caption, label }) => {
              const { icon: Icon, color } = categories[site.type]
              const selected = site === active
              const copy = text(site)
              return (
                <button
                  key={site.id}
                  style={{ left: x, top: y, '--pin': color } as CSSProperties}
                  className={'pin' + (selected ? ' selected' : '') + (dot ? ' dot' : '')}
                  aria-label={copy.name}
                  tabIndex={inView(x, y) ? 0 : -1}
                  aria-pressed={selected}
                  onClick={() => onSelect(site)}
                >
                  <span className="head">
                    <Icon size={selected ? 25 : 19} strokeWidth={2} />
                  </span>
                  {(selected || (options.遗址名称 && caption)) && (
                    <span className={caption && caption.y < y ? 'caption above' : 'caption'}>
                      {selected ? copy.name : label}
                    </span>
                  )}
                  {!selected && (
                    <span className="tooltip">
                      {copy.name} · {copy.country}
                    </span>
                  )}
                </button>
              )
            })}
          </>
        )}
      </div>
      {picker && (
        <ClusterPicker records={picker} onClose={() => setPicker(undefined)} onSelect={chooseRecord} />
      )}
      <button
        className="rose"
        title={t('恢复世界视图', 'Restore world view')}
        aria-label={t('恢复世界视图', 'Restore world view')}
        onClick={() => go(zoomIdentity)}
      >
        <Compass />
      </button>
      <div className="tools">
        <div className="paper">
          <button
            aria-label={t('放大', 'Zoom in')}
            title={t('放大', 'Zoom in')}
            disabled={scale >= maxZoom}
            onClick={() => zoomBy(1.55)}
          >
            <Plus />
          </button>
          <button
            aria-label={t('缩小', 'Zoom out')}
            title={t('缩小', 'Zoom out')}
            disabled={scale <= 1}
            onClick={() => zoomBy(1 / 1.55)}
          >
            <Minus />
          </button>
        </div>
        <div className="paper">
          <button
            aria-label={t('重置视角', 'Reset view')}
            title={t('重置视角', 'Reset view')}
            onClick={resetView}
          >
            <LocateFixed />
          </button>
          <button
            aria-label={t('地图图层', 'Map layers')}
            title={t('地图图层', 'Map layers')}
            aria-expanded={layerOpen}
            onClick={() => setLayerOpen(!layerOpen)}
          >
            <Layers3 />
          </button>
          <button
            className="expand"
            title={expanded ? t('退出全屏', 'Exit full screen') : t('全屏地图', 'Full screen')}
            aria-label={expanded ? t('退出全屏', 'Exit full screen') : t('全屏地图', 'Full screen')}
            onClick={onExpand}
          >
            {expanded ? <Minimize /> : <Maximize />}
          </button>
        </div>
        {layerOpen && (
          <div className="layers paper">
            {Object.entries(options).map(([key, on]) => (
              <button key={key} aria-pressed={on} onClick={() => setOptions({ ...options, [key]: !on })}>
                {t(key, layerLabels[key as keyof typeof layerLabels])}
                {on && <Check size={16} />}
              </button>
            ))}
          </div>
        )}
      </div>
    </>
  )
}
