import { createContext, useContext, useState, useEffect, type ReactNode } from 'react'
import { sites, type Copy, type Site } from './atlas'
import english from './data/english.json'

const labels: Record<string, string> = {
  地图探索: 'Map',
  欧洲发现: 'Europe',
  遗址图鉴: 'Gallery',
  我的收藏: 'Saved',
  全部地区: 'All regions',
  全部类型: 'All types',
  亚洲: 'Asia',
  欧洲: 'Europe',
  非洲: 'Africa',
  北美洲: 'N. America',
  南美洲: 'S. America',
  大洋洲: 'Oceania',
  古代建筑: 'Architecture',
  城市遗址: 'Cities',
  陵墓墓葬: 'Tombs',
  艺术遗存: 'Art',
  史前遗址: 'Prehistory',
  古代铭文: 'Inscriptions',
  考古材料: 'Materials',
  测年样本: 'Dated finds',
  古代遗存: 'Ancient sites',
}
const translations = new Map<number, Copy>(
  sites.map((s) => [s.id, { ...english[s.id as unknown as keyof typeof english], name: s.en }]),
)
export const translated = (s: Site) => s.research?.english ?? translations.get(s.id)!
const Language = createContext({ en: false, switchLanguage: () => {} })
export function LanguageProvider({ children }: { children: ReactNode }) {
  const [en, set] = useState(() => {
    try {
      return localStorage.getItem('atlas.lang') === 'en'
    } catch {
      return false
    }
  })
  useEffect(() => {
    document.documentElement.lang = en ? 'en' : 'zh-CN'
    document.title = en ? 'World History Atlas · European discoveries' : '世界历史地图 · World History Atlas'
    try {
      localStorage.setItem('atlas.lang', en ? 'en' : 'zh')
    } catch {
      /* Private browsing. */
    }
  }, [en])
  return <Language.Provider value={{ en, switchLanguage: () => set(!en) }}>{children}</Language.Provider>
}
export function useLanguage() {
  const { en, switchLanguage } = useContext(Language)
  return {
    en,
    switchLanguage,
    t: (zh: string, eng: string) => (en ? eng : zh),
    label: (key: string) => (en ? (labels[key] ?? key) : key),
    text: (site: Site): Copy => (en ? translated(site) : site),
  }
}

const clean = (value: string) => value.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().trim()
const index = new WeakMap<Site, string>()
export function searchSites(pool: Site[], query: string) {
  const words = clean(query).split(/\s+/)
  if (!words[0]) return pool
  return pool.filter((s) => {
    let entry = index.get(s)
    if (!entry) {
      const r = s.research
      entry = clean(
        [
          s.name,
          s.country,
          s.location,
          s.continent,
          labels[s.continent],
          s.type,
          labels[s.type],
          s.keywords,
          s.period,
          s.summary,
          s.detail,
          s.id === 1572 ? 'Turkey' : '',
          ...Object.values(translated(s)),
          r?.key,
          r?.source,
          r?.quote,
          r?.references.map((ref) => Object.values(ref).join(' ')).join(' '),
        ].join(' '),
      )
      index.set(s, entry)
    }
    return words.every((w) => entry.includes(w))
  })
}
