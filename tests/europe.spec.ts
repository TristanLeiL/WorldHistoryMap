import { readFile } from 'node:fs/promises'
import { expect, test, type Page } from '@playwright/test'

async function openEurope(page: Page) {
  await page.goto('/')
  await page.getByRole('navigation').getByRole('button', { name: '欧洲发现' }).click()
  await expect(page.getByRole('heading', { name: '欧洲发现' })).toBeVisible()
}

test('the five archives expose distinct, dated, cited and bilingual map records', async ({ page }) => {
  await page.goto('/')
  const stats = await page.evaluate(async (path) => {
    const { research, isBulletin }: typeof import('../src/research') = await import(path)
    const rows = research.map((s) => s.research!)
    const archives: Record<string, number> = {}
    for (const r of rows) archives[r.source] = (archives[r.source] ?? 0) + 1
    const invalid = research.filter((s) => {
      const r = s.research!
      return (
        !(s.lat >= 34 && s.lat <= 72 && s.lng >= -25 && s.lng <= 45) ||
        !(s.start >= -18000 && s.start <= s.end && s.end <= 2000) ||
        !s.name ||
        !s.summary ||
        !r.english.name ||
        !r.english.summary ||
        !r.link.startsWith('https://') ||
        !r.references.length ||
        r.references.some((p) => !p.title.trim()) ||
        (r.abstractKey && !r.references.some((p) => p.key === r.abstractKey))
      )
    })
    return {
      archives,
      ids: new Set(research.map((s) => s.id)).size,
      keys: new Set(rows.map((r) => r.key)).size,
      countries: new Set(rows.map((r) => r.iso)).size,
      citations: rows.flatMap((r) => r.references).length,
      papers: new Set(rows.filter((r) => r.source === 'AADR').map((r) => r.references[0].url)).size,
      stories: rows.filter((r) => r.featured).length,
      abstracts: rows.filter((r) => r.abstractKey).length,
      bulletins: rows.filter((r) => r.references.some(isBulletin)).length,
      invalid: invalid.map((s) => s.research!.key),
    }
  }, '/src/research.ts')

  expect(stats).toEqual({
    archives: { AADR: 1335, Pleiades: 909, EDH: 3078, AIDA: 252, NeoNet: 278 },
    ids: 5852,
    keys: 5852,
    countries: 40,
    citations: 6091,
    papers: 94,
    stories: 148,
    abstracts: 124,
    bulletins: 279,
    invalid: [],
  })
})

test('Chinese bulletin filters and EDH transcriptions lead to the matching XML files', async ({ page }) => {
  await openEurope(page)
  const results = page.getByRole('main')
  await results.getByRole('button', { name: '学术公报' }).click()
  await results.getByLabel('资料库', { exact: true }).selectOption('EDH')
  await results.getByLabel('期刊关联机构').selectOption({ label: '西班牙皇家历史学院' })
  await expect(results.getByRole('status')).toContainText('6 条记录')
  await expect(results.getByRole('article').filter({ hasText: '西班牙皇家历史学院' })).toHaveCount(6)
  await results.getByRole('button', { name: '重置筛选' }).click()

  const dialog = page.getByRole('dialog')
  for (const [id, name, path, text] of [
    ['HD000004', 'Carcabuey', '1/1', 'dominae Veneri'],
    ['HD005000', 'Saturnia', '1/6', 'Avedia Severa'],
  ]) {
    await results.getByRole('searchbox').fill(id)
    await expect(results.getByRole('article')).toHaveCount(1)
    await results.locator('.entry').filter({ hasText: name }).click()
    await expect(dialog).toContainText(id)
    await expect(dialog).toContainText(text)
    const link = dialog.locator('a[href$="/inscriptions/' + path + '/' + id + '.xml"]')
    await expect(link).toHaveAttribute(
      'href',
      /^https:\/\/github\.com\/epigraphic-database-heidelberg\/data\/blob\//,
    )
    await page.keyboard.press('Escape')
    await expect(dialog).toBeHidden()
  }
})

test('DOI search, bilingual CSV export and saved discoveries use the same site', async ({ page }) => {
  await openEurope(page)
  const doi = '10.1038/s41467-019-13549-9'
  await page.getByRole('searchbox').fill(doi)
  const entry = page.getByRole('article')
  await expect(entry).toHaveCount(1)
  await expect(entry).toContainText('叙尔特霍尔姆')
  await entry.locator('.entry').click()
  const dialog = page.getByRole('dialog')
  await expect(dialog.locator('a[href="https://doi.org/' + doi + '"]')).toBeVisible()
  await expect(dialog).toContainText('桦树焦油')
  await page.keyboard.press('Escape')

  const pending = page.waitForEvent('download')
  await page.getByRole('button', { name: '导出 CSV' }).click()
  const download = await pending
  expect(download.suggestedFilename()).toBe('Europe-1.csv')
  const csv = await readFile(await download.path(), 'utf8')
  const lines = csv.trim().split(/\r?\n/)
  expect(lines).toHaveLength(2)
  expect(lines[0]).toContain('"Latitude","Longitude","Start","End"')
  expect(lines[1]).toContain('"AADR · DK · Syltholm","Syltholm","叙尔特霍尔姆"')
  expect(lines[1]).toContain('"54.623","11.458","-3933","-3710"')
  expect(lines[1]).toContain('https://doi.org/' + doi)

  const save = entry.getByRole('button', { name: /收藏叙尔特霍尔姆/ })
  await save.click()
  await expect(save).toHaveAttribute('aria-pressed', 'true')
  await page.reload()
  await page.getByRole('button', { name: '我的收藏' }).click()
  await expect(page.locator('.tile')).toHaveCount(1)
  await expect(page.locator('.tile')).toContainText('叙尔特霍尔姆')
  await page.locator('.tile .save').click()
  await expect(page.getByRole('heading', { name: '还没有收藏遗址' })).toBeVisible()
})

test('mobile abstracts retain their language and filtered results across map navigation', async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await openEurope(page)
  await page.getByRole('button', { name: '论文摘要' }).click()
  await expect(page.getByRole('status')).toContainText('124 条记录')
  await page.getByRole('button', { name: 'EN', exact: true }).click()
  await expect(page.locator('html')).toHaveAttribute('lang', 'en')
  await expect(page.getByRole('button', { name: 'Abstracts' })).toHaveAttribute('aria-pressed', 'true')
  await expect(page.getByRole('status')).toContainText('124 records')
  await page.locator('.entry').filter({ hasText: 'Stoneyford' }).click()
  const dialog = page.getByRole('dialog')
  await expect(dialog).toContainText('Three objects reportedly came from a Roman burial')
  const citation = dialog.locator('.citation').filter({ hasText: 'Summary based on this abstract' })
  await expect(citation.getByRole('link')).toHaveAttribute('href', 'https://www.jstor.org/stable/24892507')
  await page.keyboard.press('Escape')

  await page.getByRole('button', { name: 'View on map' }).click()
  const results = page.getByRole('button', { name: /^Results · / })
  await expect(results).toHaveText('Results · 124')
  await page.getByRole('button', { name: 'All types' }).click()
  await page.getByRole('button', { name: 'Inscriptions', exact: true }).click()
  await expect(results).toHaveText('Results · 0')
  await expect(page.getByRole('heading', { name: 'No matching records' })).toBeVisible()
  await page.getByRole('button', { name: 'Inscriptions', exact: true }).click()
  await page.getByRole('button', { name: 'Ancient sites' }).click()
  await expect(results).toHaveText('Results · 124')
  await results.click()
  await page.getByRole('button', { name: '中文', exact: true }).click()
  await expect(page.getByRole('button', { name: '论文摘要' })).toHaveAttribute('aria-pressed', 'true')
  await page.locator('.entry').filter({ hasText: 'Stoneyford' }).click()
  await expect(dialog).toContainText('基尔肯尼郡')
  await expect(dialog).toContainText('发现简介依据此文摘要')
})
