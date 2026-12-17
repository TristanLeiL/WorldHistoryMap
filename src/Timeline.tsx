import { useEffect, useRef, useState } from 'react'
import { ChevronDown, Pause, Play, RotateCcw } from 'lucide-react'
import { allTime, eras, yearText, type Interval } from './atlas'
import { useLanguage } from './language'

// Equal screen space per segment keeps recent centuries usable next to prehistory.
const ticks = [-18000, -5000, -3000, -2000, -1000, 1, 500, 1000, 1500, 2000]
const steps = 100
const last = (ticks.length - 1) * steps
function position(year: number) {
  const idx = ticks.findLastIndex((t) => t <= year)
  if (idx === ticks.length - 1) return last
  return steps * (idx + (year - ticks[idx]) / (ticks[idx + 1] - ticks[idx]))
}
function at(pos: number) {
  const idx = Math.floor(pos / steps)
  if (pos >= last) return ticks.at(-1)!
  return Math.round(ticks[idx] + (pos / steps - idx) * (ticks[idx + 1] - ticks[idx])) || 1
}
function englishYear(year: number) {
  return Math.abs(year) + (year < 0 ? ' BCE' : ' CE')
}
function englishPreset([start, end]: Interval) {
  if (start === allTime[0]) return end === allTime[1] ? 'All dates' : 'Before ' + englishYear(end + 1)
  return Math.abs(start) + '–' + englishYear(end)
}

type Props = {
  range: Interval
  onChange: (range: Interval) => void
  playing: boolean
  setPlaying: (on: boolean) => void
}
export function Timeline({ range, onChange, playing, setPlaying }: Props) {
  const { en, t } = useLanguage()
  const [open, setOpen] = useState(false)
  const controls = useRef<HTMLDivElement>(null)
  const dateButton = useRef<HTMLButtonElement>(null)
  const [from, to] = range.map(position)
  const all = from === 0 && to === last
  const formatYear = en ? englishYear : yearText
  const playLabel = playing ? t('暂停播放', 'Pause timeline') : t('播放时间轴', 'Play timeline')
  const resetLabel = t('重置年代', 'Reset dates')
  function tickTitle(year: number) {
    if (year === ticks[0]) return t('史前', 'Prehistory')
    if (year === 1) return t('公元 1 年', '1 CE')
    return formatYear(year)
  }
  useEffect(() => {
    if (!playing) return
    if (to >= last) {
      setPlaying(false)
      return
    }
    const timer = setTimeout(() => onChange([range[0], at(Math.min(last, to + 5))]), 120)
    return () => clearTimeout(timer)
  }, [playing, range])

  useEffect(() => {
    if (!open) return
    const hide = (e: PointerEvent) => {
      if (!controls.current?.contains(e.target as Node)) setOpen(false)
    }
    document.addEventListener('pointerdown', hide)
    return () => document.removeEventListener('pointerdown', hide)
  }, [open])

  function change(interval: Interval) {
    setOpen(false)
    setPlaying(false)
    onChange(interval)
  }
  function play() {
    if (!playing && to >= last) onChange([allTime[0], at(1)])
    setPlaying(!playing)
  }

  return (
    <section className="timeline paper" lang={en ? 'en' : 'zh-CN'} aria-label={t('历史时间轴', 'Timeline')}>
      <button className="play" aria-label={playLabel} title={playLabel} onClick={play}>
        {playing ? <Pause fill="currentColor" size={18} /> : <Play fill="currentColor" size={19} />}
      </button>
      <div
        className="dates"
        ref={controls}
        onKeyDown={(e) => {
          if (e.key === 'Escape' && open) {
            setOpen(false)
            dateButton.current?.focus()
          }
        }}
      >
        <button
          className="date-button"
          ref={dateButton}
          aria-expanded={open}
          aria-label={t('选择年代', 'Choose dates')}
          aria-describedby="timeline-range"
          onClick={() => setOpen(!open)}
        >
          <span>
            {all ? t('全部年代', 'All dates') : t('自定义年代', 'Date range')} <ChevronDown size={16} />
          </span>
          <small id="timeline-range">
            {tickTitle(range[0])} – {formatYear(range[1])}
          </small>
        </button>
        {open && (
          <div className="era-list paper">
            {eras.map(([title, interval]) => (
              <button
                key={title}
                aria-pressed={interval.every((v, i) => v === range[i])}
                onClick={() => {
                  change(interval)
                  dateButton.current?.focus()
                }}
              >
                {en ? englishPreset(interval) : title}
              </button>
            ))}
          </div>
        )}
      </div>
      <div className="axis">
        <div className="ticks">
          {ticks.map((year, i) => (
            <div className="tick" key={year} style={{ left: ((i * steps) / last) * 100 + '%' }}>
              <span>{tickTitle(year)}</span>
            </div>
          ))}
        </div>
        <div
          className="track"
          onClick={(e) => {
            const { left, width } = e.currentTarget.getBoundingClientRect()
            const pos = Math.round((last * (e.clientX - left)) / width)
            if (pos < (from + to) / 2) change([at(pos), range[1]])
            else change([range[0], at(pos)])
          }}
        >
          <div
            className="filled"
            style={{ left: (from / last) * 100 + '%', right: (1 - to / last) * 100 + '%' }}
          />
        </div>
        {[from, to].map((pos, i) => (
          <input
            key={i}
            type="range"
            min={0}
            max={last}
            step={1}
            value={pos}
            aria-label={i ? t('结束年代', 'End year') : t('起始年代', 'Start year')}
            aria-valuetext={formatYear(range[i])}
            style={{ zIndex: i === 0 && to === last && from > last - 20 ? 3 : 2 }}
            onChange={(e) => {
              const next = e.currentTarget.valueAsNumber
              change(
                i === 0 ? [at(Math.min(to - 1, next)), range[1]] : [range[0], at(Math.max(from + 1, next))],
              )
            }}
          />
        ))}
      </div>
      <button className="reset" title={resetLabel} aria-label={resetLabel} onClick={() => change(allTime)}>
        <RotateCcw size={19} />
      </button>
    </section>
  )
}
