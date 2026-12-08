import { test as baseTest } from '@playwright/test'
import { test, expect, VISIBLE_PRODUCTS } from './fixtures'

const cards = (page: import('@playwright/test').Page) => page.locator('article[data-testid^="product-card-"]')
// The filter exists twice (header on large screens, bottom bar on mobile); only one tablist is visible.
const filterGroup = (page: import('@playwright/test').Page) => page.getByRole('tablist').filter({ visible: true })

test.describe('SEO and document', () => {
  test('prerendered HTML contains metadata and catalog content', async ({ request }) => {
    const response = await request.get('/')
    expect(response.status()).toBe(200)
    const html = await response.text()
    // Khmer is the default (prerendered) language.
    expect(html).toMatch(/<html\s+lang="km"/)
    // The browser tab title is always the Khmer brand name loaded from site.json.
    expect(html).toContain('<title>រៀនកុំព្យូទ័រ</title>')
    expect(html).toContain('<link rel="icon" href="/images/brand/logo.webp"')
    expect(html).toContain('<link rel="canonical" href="https://rean-computer.smemini.online/">')
    expect(html).toContain('<meta property="og:url" content="https://rean-computer.smemini.online/">')
    expect(html).toContain('<meta property="og:image" content="https://rean-computer.smemini.online/images/brand/og-image.webp">')
    expect(html).toContain('name="description" content="ស្វែងរកសៀវភៅអប់រំ')
    expect(html).toContain('"@type":"Organization"')
    expect(html).toContain('"@type":"WebSite"')
    expect(html).toContain('"@type":"ItemList"')
    // Product structured data: Book / Course / SoftwareApplication with offers.
    expect(html).toContain('"@type":"Book"')
    expect(html).toContain('"@type":"Course"')
    expect(html).toContain('"@type":"SoftwareApplication"')
    expect(html).toContain('"@type":"Offer"')
    // Crawlable product content in prerendered HTML (no reliance on client-side dialogs).
    expect(html).toContain('ប្រព័ន្ធគ្រប់គ្រងស្តុក')
    expect(html).toContain('$15')
    expect(html).not.toContain('Negative Price Product')
    // The production page must be indexable (no accidental noindex).
    expect(html).not.toContain('noindex')
  })

  test('robots.txt, sitemap.xml, llms.txt and data files are served', async ({ request }) => {
    const robots = await (await request.get('/robots.txt')).text()
    expect(robots).toContain('Sitemap: https://rean-computer.smemini.online/sitemap.xml')
    // Search + AI search crawlers are allowed; training crawlers are blocked separately.
    expect(robots).toMatch(/User-agent: Googlebot[\s\S]*?User-agent: Bingbot[\s\S]*?Allow: \//)
    expect(robots).toMatch(/User-agent: OAI-SearchBot[\s\S]*?Allow: \//)
    expect(robots).toMatch(/User-agent: PerplexityBot[\s\S]*?Allow: \//)
    expect(robots).toMatch(/User-agent: GPTBot[\s\S]*?Disallow: \//)
    expect(robots).toMatch(/User-agent: Google-Extended[\s\S]*?Disallow: \//)

    expect(await (await request.get('/sitemap.xml')).text()).toContain('<loc>https://rean-computer.smemini.online/</loc>')
    const site = await request.get('/data/site.json')
    expect(site.ok()).toBe(true)
    expect((await site.json()).name).toBe('Rean Computer')
  })

  test('llms.txt lists the real products', async ({ request }) => {
    const response = await request.get('/llms.txt')
    expect(response.ok()).toBe(true)
    const text = (await response.text()).replaceAll('\r\n', '\n')
    expect(text).toContain('# រៀនកុំព្យូទ័រ (Rean Computer)')
    expect(text).toContain('## Products')
    expect(text).toContain('ប្រព័ន្ធគ្រប់គ្រងស្តុក / Stock Management System')
    expect(text).toContain('Price: $15 USD')
    expect(text).toContain('https://rean-computer.smemini.online/#stock-management-excel')
    expect(text).toContain('## Contact')
    expect(text).toContain('Telegram: https://t.me/e2e_test_account')
    // Invalid fixture data (negative price product) must not appear.
    expect(text).not.toContain('Negative Price Product')
  })
})

test.describe('header and footer', () => {
  test('header shows the Khmer brand, language switch and theme switch', async ({ page }) => {
    await page.goto('/')
    const header = page.locator('header').first()
    // Title is Khmer only (the English name is no longer shown in the header).
    await expect(header).toContainText('រៀនកុំព្យូទ័រ')
    await expect(header).not.toContainText('Rean Computer')
    await expect(header.locator('img[src="/images/brand/logo.webp"]')).toBeVisible()
    await expect(header.getByRole('group', { name: 'Language' })).toBeVisible()
    await expect(header.getByRole('button', { name: /switch to (dark|light) mode/i })).toBeVisible()
    // Desktop header navigation offers only the main filters.
    await expect(page.locator('header nav').getByRole('tab')).toHaveText(['All', 'Books', 'Courses'])
  })

  test('footer shows the brand columns, social links and safe social icons', async ({ page }) => {
    await page.goto('/')
    const footer = page.locator('footer')
    await expect(footer).toContainText('Learn Today, Lead Tomorrow')
    await expect(footer).toContainText(`© ${new Date().getFullYear()} Rean Computer. All rights reserved.`)

    // Link columns: Products (categories), Social Media and Contact.
    const columns = footer.getByRole('navigation')
    await expect(columns).toContainText('Products')
    await expect(columns).toContainText('Social Media')
    await expect(columns).toContainText('Contact')
    await expect(columns.getByRole('link', { name: 'Facebook', exact: true })).toHaveAttribute('href', 'https://www.facebook.com/ReanComputerKH09')
    await expect(columns.getByRole('link', { name: 'TikTok', exact: true })).toHaveAttribute('href', 'https://www.tiktok.com/@e2e_test_account')
    // youtube is "javascript:..." in the fixture and must be dropped
    await expect(footer.getByRole('link', { name: /YouTube/ })).toHaveCount(0)
    // Telegram is labelled with the @handle and the website with its hostname.
    await expect(columns.getByRole('link', { name: '@e2e_test_account', exact: true })).toHaveAttribute('href', 'https://t.me/e2e_test_account')
    await expect(columns.getByRole('link', { name: /smemini\.online/ })).toHaveCount(1)
    // Icon buttons in the bottom bar.
    await expect(footer.locator('a[aria-label*="Facebook"]')).toHaveCount(1)
    for (const link of await footer.getByRole('link').all()) {
      // Only external links need rel="noopener"; internal category links legitimately have no rel.
      if (await link.getAttribute('target') === '_blank') {
        await expect(link).toHaveAttribute('rel', /noopener/)
      }
    }
  })

  test('footer product links filter the catalog', async ({ page }) => {
    await page.goto('/')
    const columns = page.locator('footer').getByRole('navigation')
    await columns.getByRole('link', { name: 'Books', exact: true }).click()
    await expect(cards(page)).toHaveCount(1)
    await columns.getByRole('link', { name: 'Excel Templates', exact: true }).click()
    await expect(cards(page)).toHaveCount(1)
    await columns.getByRole('link', { name: 'Courses', exact: true }).click()
    await expect(cards(page)).toHaveCount(1)
    // The header navigation and footer share the same filter state.
    await page.getByRole('tab', { name: /^All$/ }).click()
    await expect(cards(page)).toHaveCount(4)
  })
})

test.describe('catalog', () => {
  test('lists visible products sorted by order with dynamic categories', async ({ page }) => {
    await page.goto('/')
    await expect(cards(page).locator('h3')).toHaveText(VISIBLE_PRODUCTS)

    const tabs = filterGroup(page).getByRole('tab')
    // Only the main filters are offered: All, Book, Course (video), System.
    await expect(tabs).toHaveText(['All', 'Books', 'Courses'])
    await expect(tabs.first()).toHaveAttribute('aria-selected', 'true')
    // Excel/Sheets categories exist in the data but are not part of the header navigation.
    await expect(filterGroup(page)).not.toContainText('Excel Templates')
    await expect(filterGroup(page)).not.toContainText('Google Sheets Templates')
  })

  test('filters instantly', async ({ page }) => {
    await page.goto('/')
    const courses = filterGroup(page).getByRole('tab', { name: /Courses/ })
    await courses.click()
    await expect(courses).toHaveAttribute('aria-selected', 'true')
    await expect(cards(page).locator('h3')).toHaveText(['Accounting Video Course'])
    await expect(page).toHaveURL('/')

    await filterGroup(page).getByRole('tab', { name: /^All/ }).click()
    await expect(cards(page)).toHaveCount(4)
  })

  test('filters are keyboard operable', async ({ page }) => {
    await page.goto('/')
    await filterGroup(page).getByRole('tab', { name: /Courses/ }).focus()
    await page.keyboard.press('Enter')
    await expect(cards(page).locator('h3')).toHaveText(['Accounting Video Course'])
  })

  test('renders prices, discounts and availability correctly', async ({ page }) => {
    await page.goto('/')
    const book = page.getByTestId('product-card-excel-book-khmer')
    await expect(book).toContainText('Free')

    const stock = page.getByTestId('product-card-stock-management-excel')
    await expect(stock).toContainText('$15')
    await expect(stock).toContainText('$25')
    // The card shows a "Sale" badge; the percentage stays in the details modal.
    await expect(stock).toContainText('Sale')

    const course = page.getByTestId('product-card-video-course')
    await expect(course).toContainText('Contact for pricing')
    await expect(course).toContainText('Coming soon')
    await expect(course).not.toContainText('$30')

    const sheets = page.getByTestId('product-card-sheets-budget')
    await expect(sheets).toContainText('$9.50')
    await expect(sheets).toContainText('Unavailable')
    await expect(sheets.locator('.line-through')).toHaveCount(0)
  })

  test('uses the local placeholder for missing images', async ({ page }) => {
    await page.goto('/')
    await expect(page.getByTestId('product-card-excel-book-khmer').locator('img')).toHaveAttribute('src', '/images/placeholder.webp')
    await expect(page.getByTestId('product-card-sheets-budget').locator('img')).toHaveAttribute('src', '/images/placeholder.webp')
  })

  test('falls back to the placeholder when an image fails at runtime', async ({ page, consoleProblems }) => {
    await page.route('**/images/brand/og-image.webp', route => route.fulfill({ status: 404, body: '' }))
    await page.goto('/')
    const img = page.getByTestId('product-card-stock-management-excel').locator('img')
    await expect(img).toHaveAttribute('src', '/images/placeholder.webp')
    await expect(img).toHaveJSProperty('complete', true)
    // The forced 404 itself is expected in the console.
    consoleProblems.splice(0, consoleProblems.length, ...consoleProblems.filter(p => !p.includes('404')))
  })

  test('product Telegram links prefer product contact and prefill an inquiry', async ({ page }) => {
    await page.goto('/')
    const stockLink = page.getByTestId('product-card-stock-management-excel').getByRole('link', { name: /Telegram/ })
    const href = await stockLink.getAttribute('href')
    expect(href).toMatch(/^https:\/\/t\.me\/e2e_test_account\?text=/)
    expect(new URL(href!).searchParams.get('text')).toBe('Hello, I am interested in your Stock Management System. Could you provide more information?')
    await expect(stockLink).toHaveAttribute('target', '_blank')
    await expect(stockLink).toHaveAttribute('rel', 'noopener noreferrer')

    // Product-specific invite link: used as-is (invite links cannot carry a message).
    await expect(page.getByTestId('product-card-video-course').getByRole('link', { name: /Telegram/ })).toHaveAttribute('href', 'https://t.me/+e2eInviteLink')
  })

  test('card demo button opens the YouTube video dialog', async ({ page, consoleProblems }) => {
    // Serve the embed locally so the offline-safe test never hits youtube.com.
    await page.route('**youtube-nocookie.com/**', route => route.fulfill({ status: 200, contentType: 'text/html', body: '' }))
    await page.goto('/')

    // Only the product with a valid video URL gets the compact play button.
    const play = page.getByRole('button', { name: 'Watch video' })
    await expect(play).toHaveCount(1)
    await play.click()

    const dialog = page.getByRole('dialog')
    await expect(dialog).toBeVisible()
    await expect(dialog.locator('iframe')).toHaveAttribute('src', 'https://www.youtube-nocookie.com/embed/e2e')
    await page.getByRole('button', { name: /close/i }).click()
    await expect(dialog).toBeHidden()
    // The routed request is expected; keep the console clean for this test.
    consoleProblems.splice(0, consoleProblems.length)
  })

  test('floating Telegram button opens the configured chat', async ({ page }) => {
    await page.goto('/')
    const fab = page.getByTestId('telegram-fab')
    await expect(fab).toBeVisible()
    await expect(fab).toHaveAttribute('href', 'https://t.me/e2e_test_account')
    await expect(fab).toHaveAttribute('aria-label', 'Chat with us on Telegram')
    await page.mouse.wheel(0, 2000)
    await expect(fab).toBeInViewport()
  })
})

test.describe('product details modal', () => {
  test('opens with full details, supports keyboard close and restores focus', async ({ page }) => {
    await page.goto('/')
    const trigger = page.getByRole('button', { name: 'View details for Stock Management System' })
    // Keyboard activation (Safari does not focus buttons on mouse click, so focus restore is a keyboard concern).
    await trigger.focus()
    await page.keyboard.press('Enter')

    const dialog = page.getByRole('dialog')
    await expect(dialog).toBeVisible()
    await expect(dialog.getByRole('heading', { name: 'Stock Management System' })).toBeVisible()
    // The category label is only shown on the card, not in the dialog.
    await expect(dialog).not.toContainText('Excel Templates')
    await expect(dialog).toContainText('An Excel-based inventory management system.')
    await expect(dialog).toContainText('Microsoft Excel')
    await expect(dialog).toContainText('Khmer, English')
    await expect(dialog.getByRole('listitem')).toHaveCount(4)
    await expect(dialog.getByTestId('product-detail').locator('img')).toHaveCount(3)
    await expect(dialog.getByRole('link', { name: 'View demo' })).toHaveAttribute('href', 'https://example.com/demo')
    await expect(dialog.getByRole('link', { name: 'Ask on Telegram' })).toHaveAttribute('href', /t\.me\/e2e_test_account\?text=/)
    await expect(page).toHaveURL('/')

    // Background scroll is locked while open.
    expect(await page.evaluate(() => getComputedStyle(document.body).overflow)).toBe('hidden')

    await page.keyboard.press('Escape')
    await expect(dialog).toBeHidden()
    await expect(trigger).toBeFocused()
    expect(await page.evaluate(() => getComputedStyle(document.body).overflow)).not.toBe('hidden')
  })

  test('carousel can be navigated', async ({ page }) => {
    await page.goto('/')
    await page.getByRole('button', { name: 'View details for Stock Management System' }).click()
    const dialog = page.getByRole('dialog')
    const next = dialog.getByRole('button', { name: 'Next', exact: true })
    await expect(next).toBeEnabled()
    await next.click()
    await expect(dialog.getByRole('button', { name: 'Prev', exact: true })).toBeEnabled()
  })

  test('hides unavailable optional information', async ({ page }) => {
    await page.goto('/')
    await page.getByRole('button', { name: 'View details for Monthly Budget Planner' }).click()
    const dialog = page.getByRole('dialog')
    await expect(dialog).toBeVisible()
    await expect(dialog).not.toContainText('Platform:')
    await expect(dialog).not.toContainText('Features')
    // demoUrl was "javascript:..." in the fixture and must not be rendered.
    await expect(dialog.getByRole('link', { name: 'View demo' })).toHaveCount(0)
    await dialog.getByRole('button', { name: /close/i }).click()
    await expect(dialog).toBeHidden()
  })
})

test.describe('theme', () => {
  test('follows the system preference on first visit', async ({ browser }) => {
    const context = await browser.newContext({ colorScheme: 'dark' })
    const page = await context.newPage()
    await page.goto('/')
    await expect(page.locator('html')).toHaveClass(/dark/)
    await context.close()
  })

  test('switches theme and persists the choice', async ({ page }) => {
    await page.emulateMedia({ colorScheme: 'light' })
    await page.goto('/')
    const html = page.locator('html')
    await expect(html).not.toHaveClass(/dark/)
    await page.getByRole('button', { name: /switch to dark mode/i }).click()
    await expect(html).toHaveClass(/dark/)
    await page.reload()
    await expect(html).toHaveClass(/dark/)
    await page.getByRole('button', { name: /switch to light mode/i }).click()
    await expect(html).not.toHaveClass(/dark/)
  })
})

test.describe('loading errors', () => {
  test('shows an error with retry when data cannot be loaded', async ({ page, consoleProblems }) => {
    // Serve the client-only shell (200.html) for "/" so data is fetched in the browser.
    let fail = true
    await page.route(url => url.pathname === '/', async (route) => {
      const shell = await route.fetch({ url: new URL('/200.html', route.request().url()).toString() })
      await route.fulfill({ response: shell })
    })
    await page.route('**/__e2e/data/products.json', route => (fail ? route.fulfill({ status: 500, body: 'error' }) : route.continue()))
    await page.goto('/')
    const alert = page.getByTestId('catalog-error')
    await expect(alert).toBeVisible()
    await expect(alert).toContainText('We couldn\'t load the products')

    fail = false
    await alert.getByRole('button', { name: 'Try again' }).click()
    await expect(alert).toBeHidden()
    await expect(cards(page)).toHaveCount(4)
    // Expected: the forced 500, and the fixture's deliberately missing image (client-side loads
    // skip the build-time image check, so the browser requests it once before the placeholder).
    consoleProblems.splice(0, consoleProblems.length, ...consoleProblems.filter(p => !p.includes('500') && !p.includes('404')))
  })
})

test.describe('language', () => {
  // Uses the plain Playwright test (no seeded language) to cover the Khmer default.

  baseTest('defaults to Khmer and switches to English instantly, then persists', async ({ page }) => {
    await page.goto('/')

    // Default: Khmer everywhere — header brand, filter tabs and product titles.
    const tabs = page.getByRole('tablist').filter({ visible: true })
    await expect(tabs.getByRole('tab')).toHaveText(['ទាំងអស់', 'សៀវភៅ', 'វគ្គសិក្សា'])
    await expect(page.getByRole('heading', { name: 'ប្រព័ន្ធគ្រប់គ្រងស្តុក' })).toBeVisible()
    await expect(page.getByRole('dialog')).toHaveCount(0)

    // Switch to English without a page reload (URL stays "/").
    await page.getByRole('group', { name: 'ភាសា' }).getByRole('button', { name: 'EN' }).click()
    await expect(tabs.getByRole('tab')).toHaveText(['All', 'Books', 'Courses'])
    await expect(page.getByRole('heading', { name: 'Stock Management System' })).toBeVisible()
    await expect(page).toHaveURL('/')

    // The choice is persisted and survives a reload.
    await page.reload()
    await expect(tabs.getByRole('tab')).toHaveText(['All', 'Books', 'Courses'])

    // And switching back to Khmer works too.
    await page.getByRole('group', { name: 'Language' }).getByRole('button', { name: 'KH' }).click()
    await expect(tabs.getByRole('tab')).toHaveText(['ទាំងអស់', 'សៀវភៅ', 'វគ្គសិក្សា'])
  })
})
