import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'

const siteUrl = (process.env.NUXT_PUBLIC_SITE_URL || 'https://rean-computer.smemini.online').replace(/\/+$/, '')

/**
 * Icons are bundled into the client so the site never calls the Iconify API.
 * Category icons come from categories.json, so new categories get their icon bundled
 * automatically at build time.
 */
function categoryIcons(): string[] {
  try {
    const file = fileURLToPath(new URL('./public/data/categories.json', import.meta.url))
    const categories = JSON.parse(readFileSync(file, 'utf8')) as Array<{ icon?: unknown }>
    return categories.map(c => c.icon).filter((icon): icon is string => typeof icon === 'string' && /^i-[a-z0-9-]+$/.test(icon))
  }
  catch {
    return []
  }
}

const bundledIcons = [
  // Nuxt UI internals used on this page (color mode, modal close, carousel, alerts).
  'i-lucide-sun', 'i-lucide-moon', 'i-lucide-x', 'i-lucide-arrow-left', 'i-lucide-arrow-right',
  'i-lucide-chevron-left', 'i-lucide-chevron-right', 'i-lucide-circle-alert', 'i-lucide-info',
  'i-lucide-loader-circle', 'i-lucide-check',
  // App icons
  'i-lucide-layout-grid', 'i-lucide-package-open', 'i-lucide-rotate-cw', 'i-lucide-external-link',
  'i-lucide-play', 'i-lucide-monitor-smartphone', 'i-lucide-languages', 'i-lucide-circle-check',
  'i-lucide-eye', 'i-lucide-tag',
  'i-simple-icons-telegram', 'i-simple-icons-facebook', 'i-simple-icons-tiktok', 'i-simple-icons-youtube',
  ...categoryIcons(),
].map(name => name.replace(/^i-([a-z0-9]+(?:-icons)?)-/, '$1:'))

const isE2E = process.env.E2E_FIXTURES === '1'
const fromRoot = (path: string) => fileURLToPath(new URL(path, import.meta.url))
// Vercel sets VERCEL_ENV=preview for preview deployments; keep those out of search engines.
const indexable = process.env.VERCEL_ENV ? process.env.VERCEL_ENV === 'production' : true

export default defineNuxtConfig({
  modules: ['@nuxt/ui', '@nuxt/eslint'],

  ssr: true,

  devtools: { enabled: false },

  app: {
    head: {
      // <html lang> is set reactively from the language switch (app.vue); Khmer is the default.
      htmlAttrs: { lang: 'km' },
    },
  },

  css: ['~/assets/css/main.css'],

  colorMode: {
    preference: 'system',
    fallback: 'light',
    storageKey: 'rean-color-mode',
  },

  runtimeConfig: {
    // Server-only (used while prerendering, never sent to the browser).
    catalogDataDir: isE2E ? fromRoot('./tests/fixtures/public/__e2e/data') : fromRoot('./public/data'),
    catalogPublicDirs: isE2E ? [fromRoot('./public'), fromRoot('./tests/fixtures/public')] : [fromRoot('./public')],
    public: {
      dataSource: 'json',
      apiBaseUrl: '',
      siteUrl,
      dataPath: isE2E ? '/__e2e/data' : '/data',
      indexable,
      // Optional site-verification codes (meta tags). Set them in Vercel env vars.
      bingSiteVerification: process.env.NUXT_PUBLIC_BING_VERIFICATION ?? '',
      googleSiteVerification: process.env.NUXT_PUBLIC_GOOGLE_VERIFICATION ?? '',
    },
  },

  // Single page: the data payload is inlined in the HTML, no separate _payload.json needed.
  experimental: {
    payloadExtraction: false,
  },

  compatibilityDate: '2026-12-01',

  nitro: {
    preset: 'static',
    prerender: {
      routes: ['/', '/llms.txt'],
      crawlLinks: false,
      failOnError: true,
    },
    // Test-only fixture data, never part of a normal build.
    publicAssets: isE2E ? [{ dir: fromRoot('./tests/fixtures/public'), maxAge: 0 }] : [],
    ...(isE2E ? { output: { dir: fromRoot('./.output-e2e') } } : {}),
  },

  typescript: {
    strict: true,
    typeCheck: false,
  },

  eslint: {
    config: {
      stylistic: true,
    },
  },

  fonts: {
    defaults: {
      weights: [400, 500, 600, 700],
      styles: ['normal'],
    },
    families: [
      { name: 'Inter', provider: 'google', subsets: ['latin'] },
      { name: 'Noto Sans Khmer', provider: 'google', subsets: ['khmer'] },
    ],
  },

  icon: {
    provider: 'none',
    fallbackToApi: false,
    clientBundle: {
      scan: true,
      icons: bundledIcons,
      sizeLimitKb: 256,
    },
  },
})
