import { test as base, expect, type Page } from '@playwright/test'

/**
 * The site defaults to Khmer. Browser tests seed English as the persisted
 * language (localStorage) so assertions can use the English labels; the
 * Khmer default and the language switch are covered in their own tests.
 */
const SEED_LANGUAGE_SCRIPT = `localStorage.setItem('rean-locale', 'en')`

/** Resolves once Nuxt has finished hydrating, so clicks reach Vue handlers. */
export async function waitForHydration(page: Page) {
  await page.waitForFunction(() => {
    const app = document.querySelector('#__nuxt') as {
      __vue_app__?: { config: { globalProperties: { $nuxt?: { isHydrating?: boolean } } } } | null
    } | null
    const vueApp = app?.__vue_app__
    return vueApp?.config.globalProperties.$nuxt?.isHydrating === false
  })
}

/**
 * Extends the base test so every page fails on console errors/warnings,
 * uncaught exceptions and hydration mismatches, and navigation waits for hydration.
 */
export const test = base.extend<{ consoleProblems: string[] }>({
  page: async ({ page }, use) => {
    await page.addInitScript(SEED_LANGUAGE_SCRIPT)
    const goto = page.goto.bind(page)
    const reload = page.reload.bind(page)
    page.goto = async (...args) => {
      const response = await goto(...args)
      await waitForHydration(page)
      return response
    }
    page.reload = async (...args) => {
      const response = await reload(...args)
      await waitForHydration(page)
      return response
    }
    await use(page)
  },
  consoleProblems: [async ({ page }, use) => {
    const problems: string[] = []
    page.on('console', (message) => {
      if (message.type() === 'error' || message.type() === 'warning') problems.push(`${message.type()}: ${message.text()}`)
    })
    page.on('pageerror', error => problems.push(`pageerror: ${error.message}`))
    await use(problems)
    expect(problems, 'browser console must stay clean').toEqual([])
  }, { auto: true }],
})

export { expect }

/** Visible fixture products, sorted by `order`, in the English interface. */
export const VISIBLE_PRODUCTS = [
  'Microsoft Excel Book in Khmer',
  'Stock Management System',
  'Accounting Video Course',
  'Monthly Budget Planner',
]
