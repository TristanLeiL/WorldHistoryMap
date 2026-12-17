import {
  Amphora,
  Castle,
  Landmark,
  Mountain,
  Pyramid,
  ScrollText,
  Pickaxe,
  Hourglass,
  Layers3,
} from 'lucide-react'
import data from './data/sites.json'
import type { Research } from './research'

export const categories = {
  古代建筑: { icon: Landmark, color: '#b04d30' },
  城市遗址: { icon: Castle, color: '#297975' },
  陵墓墓葬: { icon: Pyramid, color: '#b47826' },
  艺术遗存: { icon: Amphora, color: '#775b85' },
  史前遗址: { icon: Mountain, color: '#456893' },
  古代铭文: { icon: ScrollText, color: '#99432c' },
  考古材料: { icon: Pickaxe, color: '#246563' },
  测年样本: { icon: Hourglass, color: '#735b88' },
  古代遗存: { icon: Layers3, color: '#76602e' },
}

export const continents = ['亚洲', '欧洲', '非洲', '北美洲', '南美洲', '大洋洲']
export type Copy = Pick<
  (typeof data)[number],
  'name' | 'country' | 'location' | 'period' | 'summary' | 'detail'
>
export type Site = (typeof data)[number] & { type: keyof typeof categories; research?: Research }
export const sites = data as Site[]
const art = import.meta.glob<string>('./assets/sites/*.svg', { eager: true, import: 'default' })
export const picture = (site: Site) => art['./assets/sites/' + site.id + '.svg']
export const coordinates = (s: Site) =>
  Math.abs(s.lat).toFixed(4) +
  '° ' +
  (s.lat < 0 ? 'S' : 'N') +
  '  ' +
  Math.abs(s.lng).toFixed(4) +
  '° ' +
  (s.lng < 0 ? 'W' : 'E')

export type Interval = [number, number]
export const allTime: Interval = [-18000, 2000]
export const eras: [string, Interval][] = [
  ['全部年代', allTime],
  ['前 3000 年以前', [-18000, -3001]],
  ['前 3000 — 前 1 年', [-3000, -1]],
  ['公元 1 — 500 年', [1, 500]],
  ['501 — 1000 年', [501, 1000]],
  ['1001 — 1500 年', [1001, 1500]],
  ['1501 — 2000 年', [1501, 2000]],
]
export function yearText(year: number) {
  return (year < 0 ? '前 ' : '') + Math.abs(year) + ' 年'
}

export type Page = '地图探索' | '欧洲发现' | '遗址图鉴' | '我的收藏'
export interface SavedProps {
  saved: Set<number>
  toggle: (site: Site) => void
}
