import { expect, test, type Page } from '@playwright/test'
import { readFileSync } from 'node:fs'
import sites from '../src/data/sites.json' with { type: 'json' }
import english from '../src/data/english.json' with { type: 'json' }

const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true })
const map = (page: Page) => page.getByRole('region', { name: /世界地图/ })

test('27 处世界遗址均有中英文资料、有效坐标与本地插画', () => {
  expect(sites).toHaveLength(27)
  expect(new Set(sites.map((s) => s.id)).size).toBe(sites.length)
  for (const site of sites) {
    const translation = english[String(site.id) as keyof typeof english]
    expect(translation, site.name).toBeDefined()
    for (const item of [site, translation]) {
      for (const field of [item.country, item.location, item.period, item.summary, item.detail]) {
        expect(field, site.name).toMatch(/\S/)
      }
    }
    expect(site.name).toMatch(/\S/)
    expect(site.en).toMatch(/\S/)
    expect(Math.abs(site.lat)).toBeLessThanOrEqual(90)
    expect(Math.abs(site.lng)).toBeLessThanOrEqual(180)
    expect(site.start).toBeLessThanOrEqual(site.end)
    const image = new URL(`../src/assets/sites/${site.id}.svg`, import.meta.url)
    expect(readFileSync(image, 'utf8'), site.name).toMatch(/<svg\b[\s\S]*<\/svg>/)
  }
})

test('从吉萨切换到马丘比丘，查看世界遗产来源并持久保存收藏', async ({ page }) => {
  await page.goto('/')
  const overview = page.getByRole('article', { name: '遗址概览' })
  await expect(overview.getByRole('heading', { name: '吉萨金字塔群' })).toBeVisible()
  await expect(overview).toContainText('埃及 · 吉萨省')
  await map(page).getByRole('button', { name: '马丘比丘' }).click()
  await expect(overview.getByRole('heading', { name: '马丘比丘' })).toBeVisible()
  await expect(overview).toContainText('秘鲁 · 库斯科大区')
  await button(page, '查看详情').click()
  const story = page.getByRole('dialog', { name: '马丘比丘' })
  await expect(story).toContainText('Machu Picchu')
  await expect(story).toContainText('13.1167° S 72.5833° W')
  await expect(story.getByRole('link', { name: '查看世界遗产档案' })).toHaveAttribute(
    'href',
    'https://whc.unesco.org/en/list/274/',
  )
  await story.getByRole('button', { name: '收藏马丘比丘' }).click()
  await expect(story.getByRole('button', { name: '取消收藏马丘比丘' })).toHaveAttribute(
    'aria-pressed',
    'true',
  )
  await page.reload()
  await button(page, '我的收藏').click()
  await expect(page.getByRole('article')).toHaveCount(1)
  await expect(page.getByRole('heading', { name: '马丘比丘' })).toBeVisible()
  await button(page, '取消收藏马丘比丘').click()
  await expect(page.getByRole('heading', { name: '还没有收藏遗址' })).toBeVisible()
})

test('叠加地区和类型筛选，空结果可重置', async ({ page }) => {
  await page.goto('/')
  const pins = map(page).getByRole('button')
  await expect(pins).toHaveCount(sites.length)
  await button(page, '全部地区').click()
  await button(page, '南美洲').click()
  await expect(pins).toHaveCount(3)
  await button(page, '全部类型').click()
  await button(page, '艺术遗存').click()
  await expect(pins).toHaveCount(2)
  await expect(map(page).getByRole('button', { name: '纳斯卡地画' })).toHaveAttribute('aria-pressed', 'true')
  await expect(button(page, '手洞岩画')).toBeAttached()
  await button(page, '艺术遗存').click()
  await button(page, '陵墓墓葬').click()
  await expect(pins).toHaveCount(0)
  await expect(page.getByRole('heading', { name: '没有符合条件的遗址' })).toBeVisible()
  await button(page, '重置筛选').click()
  await expect(pins).toHaveCount(sites.length)
  await expect(button(page, '全部地区')).toBeVisible()
  await expect(button(page, '全部类型')).toBeVisible()
})

test('按 / 搜索秦俑，键盘定位后可缩放并恢复地图', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('/')
  const input = page.getByRole('combobox')
  const zoomOut = button(page, '缩小')
  await expect(zoomOut).toBeDisabled()
  await page.keyboard.press('/')
  await expect(input).toBeFocused()
  await input.fill('秦俑')
  await expect(page.getByRole('option', { name: /秦始皇陵兵马俑/ })).toHaveAttribute('aria-selected', 'true')
  await input.press('Enter')
  await expect(input).toHaveAttribute('aria-expanded', 'false')
  const selected = map(page).getByRole('button', { name: '秦始皇陵兵马俑', pressed: true })
  await expect(selected).toBeInViewport()
  await expect(zoomOut).toBeEnabled()
  const mapWidth = () =>
    map(page)
      .locator('.world')
      .evaluate((el) => el.getBoundingClientRect().width)
  const focused = await mapWidth()
  await button(page, '放大').click()
  await expect.poll(mapWidth).toBeGreaterThan(focused)
  await zoomOut.click()
  await expect.poll(mapWidth).toBeCloseTo(focused, 1)
  await button(page, '重置视角').click()
  await expect(zoomOut).toBeDisabled()
  await expect(selected).toBeInViewport()
})

test('时间轴可播放、暂停、套用年代预设和恢复全部年代', async ({ page }) => {
  await page.goto('/')
  const timeline = page.getByRole('region', { name: '历史时间轴' })
  const end = timeline.getByRole('slider', { name: '结束年代' })
  await button(page, '播放时间轴').click()
  await expect(end).not.toHaveAttribute('aria-valuetext', '2000 年')
  await expect.poll(async () => Number(await end.inputValue())).toBeGreaterThan(1)
  await button(page, '暂停播放').click()
  await expect(button(page, '播放时间轴')).toBeVisible()
  await button(page, '选择年代').click()
  await button(page, '1001 — 1500 年').click()
  await expect(timeline.getByRole('slider', { name: '起始年代' })).toHaveAttribute(
    'aria-valuetext',
    '1001 年',
  )
  await expect(end).toHaveAttribute('aria-valuetext', '1500 年')
  await expect(button(page, '马丘比丘')).toBeAttached()
  await expect(button(page, '吉萨金字塔群')).toHaveCount(0)
  await button(page, '重置年代').click()
  await expect(end).toHaveAttribute('aria-valuetext', '2000 年')
  await expect(map(page).getByRole('button')).toHaveCount(sites.length)
})

test.describe('移动端触控', () => {
  test.use({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true })

  test('用 Maya 搜索奇琴伊察，再从图鉴定位巨石阵', async ({ page }) => {
    await page.goto('/')
    await button(page, '搜索').tap()
    await page.getByRole('combobox').fill('Maya')
    await page.getByRole('option', { name: /奇琴伊察/ }).tap()
    const overview = page.getByRole('article', { name: '遗址概览' })
    await expect(overview.getByRole('heading', { name: '奇琴伊察' })).toBeInViewport()
    await button(page, '遗址图鉴').tap()
    await page.getByRole('heading', { name: '巨石阵' }).tap()
    const story = page.getByRole('dialog', { name: '巨石阵' })
    await expect(story).toContainText('Stonehenge')
    await story.getByRole('button', { name: '地图定位' }).tap()
    await expect(story).toHaveCount(0)
    await expect(overview.getByRole('heading', { name: '巨石阵' })).toBeInViewport()
    await expect(map(page).getByRole('button', { name: '巨石阵', pressed: true })).toBeInViewport()
    await expect(button(page, '地图探索')).toHaveAttribute('aria-current', 'page')
  })
})
