import type { Page } from '@playwright/test'
import { test, expect } from './fixtures'

const WIDTHS = [320, 375, 390, 430, 480, 640, 768, 1024, 1280, 1440, 1920]

/**
 * Breakpoints are read from the browser (matchMedia) instead of the requested width,
 * because some engines on scaled Windows displays render a fractionally narrower viewport.
 */
async function breakpoints(page: Page) {
  return page.evaluate(() => ({
    sm: matchMedia('(width >= 40rem)').matches,
    md: matchMedia('(width >= 48rem)').matches,
    lg: matchMedia('(width >= 64rem)').matches,
  }))
}

function expectedColumns(bp: { md: boolean, lg: boolean }): number {
  if (bp.lg) return 4
  if (bp.md) return 3
  return 2
}

type Box = { x: number, y: number, width: number, height: number }
const overlaps = (a: Box, b: Box) => a.x < b.x + b.width && b.x < a.x + a.width && a.y < b.y + b.height && b.y < a.y + a.height

async function noHorizontalOverflow(page: Page) {
  const { scrollWidth, innerWidth } = await page.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    innerWidth: window.innerWidth,
  }))
  expect(scrollWidth, 'page must not scroll horizontally').toBeLessThanOrEqual(innerWidth)
}

for (const width of WIDTHS) {
  test(`layout at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 800 })
    await page.goto('/')
    await noHorizontalOverflow(page)
    const bp = await breakpoints(page)
    if ([640, 768, 1024].every(edge => Math.abs(width - edge) > 2)) {
      // Away from a breakpoint edge, the engine must agree with the requested width.
      expect(expectedColumns(bp)).toBe(width >= 1024 ? 4 : width >= 768 ? 3 : 2)
    }

    // Grid columns
    const columns = await page.locator('article[data-testid^="product-card-"]').first().evaluate(card =>
      getComputedStyle(card.parentElement!).gridTemplateColumns.split(' ').length)
    expect(columns).toBe(expectedColumns(bp))

    // Equal card heights within the first row
    const heights = await page.locator('article[data-testid^="product-card-"]').evaluateAll(cards =>
      cards.map(card => Math.round(card.getBoundingClientRect().height)))
    const firstRow = heights.slice(0, expectedColumns(bp))
    expect(Math.max(...firstRow) - Math.min(...firstRow)).toBeLessThanOrEqual(1)

    // Touch-friendly controls
    const viewButton = page.getByRole('button', { name: /^View details for/ }).first()
    expect((await viewButton.boundingBox())!.height).toBeGreaterThanOrEqual(32)

    // Floating button stays inside the viewport and clear of footer content when scrolled to the end
    const fab = page.getByTestId('telegram-fab')
    await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight))
    await expect(fab).toBeInViewport({ ratio: 1 })
    const fabBox = (await fab.boundingBox())!
    expect(fabBox.width).toBeCloseTo(bp.sm ? 56 : 48, 0)
    for (const element of await page.locator('footer p, footer a').all()) {
      const box = await element.boundingBox()
      if (box) expect(overlaps(fabBox, box), 'floating button overlaps footer content').toBe(false)
    }
  })
}

test('header navigation filters on desktop and a short nav bar on mobile', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 800 })
  await page.goto('/')
  const tabs = page.getByRole('tablist').filter({ visible: true })
  // Mobile nav bar only offers the main filters: All, Books, Courses (Video), Systems.
  await expect(tabs.getByRole('tab')).toHaveText(['All', 'Books', 'Courses'])
  await tabs.getByRole('tab', { name: /Courses/ }).click()
  await expect(page.locator('article[data-testid^="product-card-"]')).toHaveCount(1)
  await noHorizontalOverflow(page)

  await page.setViewportSize({ width: 1280, height: 800 })
  // The desktop navigation is the same short text menu inside the header.
  await expect(tabs.getByRole('tab')).toHaveText(['All', 'Books', 'Courses'])
  await expect(tabs).toBeVisible()
})

test('footer stays at the bottom of a tall viewport with few products', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 2000 })
  await page.goto('/')
  const footer = page.locator('footer')
  await expect(footer).toBeInViewport()
  const box = (await footer.boundingBox())!
  expect(Math.round(box.y + box.height)).toBe(2000)
})

test('modal fits and scrolls at 320px', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 568 })
  await page.goto('/')
  await page.getByRole('button', { name: 'View details for Stock Management System' }).click()
  const dialog = page.getByRole('dialog')
  await expect(dialog).toBeVisible()
  const box = (await dialog.boundingBox())!
  expect(box.x).toBeGreaterThanOrEqual(0)
  expect(box.x + box.width).toBeLessThanOrEqual(320)
  // Long content scrolls inside the modal; the close button stays reachable.
  await expect(dialog.getByRole('button', { name: /close/i })).toBeInViewport()
  await dialog.getByRole('link', { name: 'Ask on Telegram' }).scrollIntoViewIfNeeded()
  await expect(dialog.getByRole('link', { name: 'Ask on Telegram' })).toBeInViewport()
  await noHorizontalOverflow(page)
})

test('mobile flow works with touch devices @mobile', async ({ page }) => {
  await page.goto('/')
  await noHorizontalOverflow(page)
  await page.getByRole('tablist').filter({ visible: true }).getByRole('tab', { name: /Courses/ }).tap()
  await expect(page.locator('article[data-testid^="product-card-"]')).toHaveCount(1)
  await page.getByRole('button', { name: 'View details for Accounting Video Course' }).tap()
  const dialog = page.getByRole('dialog')
  await expect(dialog).toBeVisible()
  await dialog.getByRole('button', { name: /close/i }).tap()
  await expect(dialog).toBeHidden()
})
