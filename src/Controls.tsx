import { useEffect, useRef, useState } from 'react'
import {
  Bookmark,
  BookOpen,
  Check,
  ChevronDown,
  CircleHelp,
  Earth,
  Landmark,
  LibraryBig,
  Map as MapIcon,
  Search as SearchIcon,
  X,
} from 'lucide-react'
import { categories, continents, picture, sites, type Page, type Site } from './atlas'
import { research } from './research'
import { searchSites, useLanguage } from './language'
import globe from './assets/globe.svg?inline'

const everySite = [...sites, ...research]
function Search({ onPick }: { onPick: (site: Site) => void }) {
  const { text, t } = useLanguage()
  const placeholder = t('搜索遗址、国家或文明', 'Sites, countries, papers')
  const box = useRef<HTMLDivElement>(null)
  const input = useRef<HTMLInputElement>(null)
  const [query, update] = useState('')
  const [open, setOpen] = useState(false)
  const [cursor, move] = useState(0)
  const matched = open ? searchSites(everySite, query) : []
  const items = matched.slice(0, 50)
  function close() {
    setOpen(false)
    input.current?.blur()
    update('')
    move(0)
  }
  useEffect(() => {
    function key(e: KeyboardEvent) {
      if (e.key === 'Escape') close()
      if (
        e.key === '/' &&
        !document.querySelector('dialog[open]') &&
        !document.activeElement?.matches('input, textarea, select, [contenteditable]')
      ) {
        e.preventDefault()
        setOpen(true)
        input.current?.focus()
      }
    }
    function hide(e: PointerEvent) {
      if (!box.current?.contains(e.target as Node)) close()
    }
    window.addEventListener('keydown', key)
    window.addEventListener('pointerdown', hide)
    return () => {
      window.removeEventListener('keydown', key)
      window.removeEventListener('pointerdown', hide)
    }
  }, [])
  useEffect(() => {
    if (open) document.getElementById('match-' + cursor)?.scrollIntoView({ block: 'nearest' })
  }, [cursor, open])
  function choose(site: Site) {
    close()
    onPick(site)
  }
  return (
    <div ref={box} className={'search' + (open ? ' open' : '')}>
      <button
        className="search-icon"
        aria-label={t('搜索', 'Search')}
        onClick={() => {
          setOpen(true)
          input.current?.focus()
        }}
      >
        <SearchIcon size={18} />
      </button>
      <input
        ref={input}
        placeholder={placeholder}
        value={query}
        aria-label={placeholder}
        role="combobox"
        aria-controls="matches"
        aria-expanded={open}
        aria-activedescendant={open && items[cursor] ? 'match-' + cursor : undefined}
        onFocus={() => setOpen(true)}
        onClick={() => setOpen(true)}
        onChange={(e) => {
          update(e.target.value)
          move(0)
        }}
        onKeyDown={(e) => {
          if (e.key === 'Enter' && items[cursor] && !e.nativeEvent.isComposing) choose(items[cursor])
          if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
            e.preventDefault()
            if (items.length) move((cursor + (e.key === 'ArrowDown' ? 1 : -1) + items.length) % items.length)
          }
          if (e.key === 'Tab') close()
        }}
      />
      {open ? (
        <button aria-label={t('收起搜索', 'Close search')} onClick={close}>
          <X size={15} />
        </button>
      ) : (
        <kbd>/</kbd>
      )}
      {open && (
        <div
          className="matches paper"
          id="matches"
          role="listbox"
          aria-label={t('搜索结果', 'Search results')}
        >
          {!items.length && <p>{t('没有找到匹配的遗址', 'No matching records')}</p>}
          {matched.length > items.length && (
            <p>{t('显示前 50 条，共 ' + matched.length + ' 条', 'Showing 50 of ' + matched.length)}</p>
          )}
          {items.map((s, i) => {
            const { icon: Icon, color } = categories[s.type]
            return (
              <button
                key={s.id}
                role="option"
                id={'match-' + i}
                aria-selected={i === cursor}
                onMouseEnter={() => move(i)}
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => choose(s)}
              >
                {picture(s) ? <img src={picture(s)} alt="" /> : <Icon color={color} size={22} />}
                <b>
                  {text(s).name}
                  {s.research && <em>{s.research.key}</em>}
                </b>
                <span>{text(s).country}</span>
              </button>
            )
          })}
        </div>
      )}
    </div>
  )
}

const pages = { 地图探索: MapIcon, 欧洲发现: LibraryBig, 遗址图鉴: BookOpen, 我的收藏: Bookmark }
interface HeaderProps {
  page: Page
  change: (page: Page) => void
  pick: (site: Site) => void
  about: () => void
}
export function Header({ page, change, pick, about }: HeaderProps) {
  const { t, en, switchLanguage, label } = useLanguage()
  const help = t('关于地图与资料来源', 'About & sources')
  return (
    <header>
      <button className="brand" onClick={() => change('地图探索')}>
        <img src={globe} alt="" />
        <span>
          {t('世界历史地图', 'World History Atlas')}
          <small>{t('World History Atlas', '世界历史地图')}</small>
        </span>
      </button>
      <nav>
        {(Object.keys(pages) as Page[]).map((name) => {
          const Icon = pages[name]
          return (
            <button aria-current={page === name ? 'page' : undefined} key={name} onClick={() => change(name)}>
              <Icon />
              {label(name)}
            </button>
          )
        })}
      </nav>
      <div className="search-wrap">
        <Search onPick={pick} />
        <button
          className="language"
          title={t('Switch to English', '切换至中文')}
          lang={en ? 'zh-CN' : 'en'}
          onClick={switchLanguage}
        >
          {t('EN', '中文')}
        </button>
        <button className="info" onClick={about} title={help} aria-label={help}>
          <CircleHelp />
        </button>
      </div>
    </header>
  )
}

export interface FiltersState {
  continent: string
  type: string
}
export function Filters({
  filters,
  update,
  includeResearch = true,
}: {
  filters: FiltersState
  update: (value: FiltersState) => void
  includeResearch?: boolean
}) {
  const { label } = useLanguage()
  const [menu, show] = useState('')
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (!menu) return
    const hide = (e: PointerEvent) => {
      if (!ref.current?.contains(e.target as Node)) show('')
    }
    document.addEventListener('pointerdown', hide)
    return () => document.removeEventListener('pointerdown', hide)
  }, [menu])
  return (
    <div
      className="filters"
      ref={ref}
      onKeyDown={(e) => {
        if (e.key === 'Escape') show('')
      }}
    >
      {(['continent', 'type'] as const).map((key) => {
        const region = key === 'continent'
        const empty = region ? '全部地区' : '全部类型'
        const value = filters[key]
        const Icon = region ? Earth : Landmark
        return (
          <div key={key}>
            <button
              className={'filter paper' + (value ? ' chosen' : '')}
              onClick={() => show(menu === key ? '' : key)}
              aria-expanded={menu === key}
            >
              <Icon size={18} />
              {label(value || empty)}
              <ChevronDown size={16} />
            </button>
            {menu === key && (
              <div className="filter-list paper">
                {[
                  '',
                  ...(region
                    ? continents
                    : Object.keys(categories).filter(
                        (k) => includeResearch || sites.some((s) => s.type === k),
                      )),
                ].map((item) => {
                  const theme = categories[item as keyof typeof categories]
                  return (
                    <button
                      key={item}
                      aria-pressed={value === item}
                      onClick={() => {
                        update({ ...filters, [key]: item })
                        show('')
                      }}
                    >
                      {theme && <theme.icon size={16} color={theme.color} />}
                      {label(item || empty)}
                      {item === value && <Check size={16} />}
                    </button>
                  )
                })}
              </div>
            )}
          </div>
        )
      })}
    </div>
  )
}
