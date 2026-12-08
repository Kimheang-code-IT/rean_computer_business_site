# Rean Computer (រៀនកុំព្យូទ័រ) — Digital Product Catalog

A single-page, static product catalog for **Rean Computer** — *Learn Today, Lead Tomorrow*.
It shows books, courses, Excel templates, Google Sheets templates and software systems.
All business content (brand, categories, products, prices, social links) lives in three JSON files,
so day-to-day updates never require changing Vue components.

- Production: **https://rean-computer.smemini.online** (Vercel, static hosting)
- Repository: https://github.com/Kimheang-code-IT/rean_computer_business_site (production branch: `main`)

The root domain `smemini.online` is **not** used by this project — it is reserved for the future
main business website. Only `rean-computer.smemini.online` serves this catalog.

---

## Contents

1. [Technology stack](#technology-stack)
2. [Requirements and installation](#requirements-and-installation)
3. [Commands](#commands)
4. [Project structure](#project-structure)
5. [Content management (JSON)](#content-management-json)
6. [Images](#images)
7. [Brand, Telegram and social links](#brand-telegram-and-social-links)
8. [Theme colors](#theme-colors)
9. [Architecture and future REST API](#architecture-and-future-rest-api)
10. [Testing](#testing)
11. [GitHub workflow and CI](#github-workflow-and-ci)
12. [Vercel deployment](#vercel-deployment)
13. [Custom domain, DNS and HTTPS](#custom-domain-dns-and-https)
14. [Security](#security)
15. [Known limitations](#known-limitations)

---

## Technology stack

| Area | Tool |
|---|---|
| Framework | Nuxt 4 (Vue 3 Composition API, SSR during static generation) |
| UI system | Nuxt UI 4 (includes Tailwind CSS 4, Nuxt Icon, Nuxt Color Mode, Nuxt Fonts) |
| Language | TypeScript (strict) |
| Icons | Lucide + Simple Icons, bundled locally (no Iconify API calls) |
| Fonts | Inter + Noto Sans Khmer, downloaded at build time and self-hosted |
| Package manager | pnpm 11 (lockfile committed) |
| Quality | ESLint (`@nuxt/eslint`), `vue-tsc` type checking |
| Tests | Vitest (unit), Playwright (Chromium, Firefox, WebKit, mobile emulation) |

Exact versions are pinned in `pnpm-lock.yaml`.

## Requirements and installation

- **Node.js 24.15+** (the project pins Node via `devEngines.runtime`; pnpm downloads a matching
  Node for project scripts automatically if your global Node is older)
- **pnpm 11** — enable it with `corepack enable` (the version is pinned in `package.json`)

```powershell
pnpm install
```

## Commands

| Command | What it does |
|---|---|
| `pnpm dev` | Development server at http://localhost:3000 |
| `pnpm generate` (or `pnpm build`) | Static generation → `.output/public` |
| `pnpm preview` | Serve `.output/public` at http://localhost:4173 with the production headers |
| `pnpm lint` / `pnpm lint:fix` | ESLint |
| `pnpm typecheck` | TypeScript / Vue type checking |
| `pnpm test` | Unit tests (also validates the real JSON files) |
| `pnpm test:e2e:build` | Static build using test fixture data → `.output-e2e/public` |
| `pnpm test:e2e` | Browser tests (run `pnpm test:e2e:build` first) |

First-time browser test setup: `pnpm exec playwright install chromium firefox webkit`.

## Project structure

```text
app/
├── app.vue, app.config.ts          # App root (UApp) and design tokens
├── assets/css/main.css             # Tailwind + Nuxt UI, fonts, Telegram color, reduced motion
├── assets/image/logo.png           # Original logo (site uses public/images/brand/logo.webp, favicon, apple-touch-icon)
├── assets/image/Banner.png         # Original banner (social image public/images/brand/og-image.webp, 1200×630)
├── components/
│   ├── AppHeader.vue  AppFooter.vue  TelegramButton.vue
│   ├── ProductFilter.vue  ProductGrid.vue  ProductCard.vue  ProductDetail.vue
│   └── ProductImage.vue  ProductPrice.vue   # small shared pieces used by card + modal
├── composables/useCatalog.ts, useSite.ts
├── services/catalog.service.ts     # load → validate → normalize → visibility rules
├── services/providers/json.provider.ts          # reads public/data/*.json
├── services/providers/public-file.reader.ts     # build-time file access (server only)
├── types/catalog.ts                # SiteConfig, Category, Product, CatalogProvider
├── utils/validation.ts, currency.ts, urls.ts, status.ts
└── pages/index.vue                 # The only page
public/
├── data/site.json, categories.json, products.json
├── images/brand/, books/, courses/, excel/, google-sheets/, systems/, placeholder.webp
├── favicon.ico, apple-touch-icon.png, robots.txt, sitemap.xml
tests/
├── unit/                           # Vitest
├── e2e/                            # Playwright specs + static server + fixture build script
└── fixtures/public/__e2e/data/     # Test-only data (never part of the production build)
```

## Content management (JSON)

Everything in `public/` is **public**. Never put paid files, private templates, licensed software,
credentials or customer data there.

> **Changes go live only after you commit the updated JSON/images and Vercel redeploys.**
> The data is baked into the generated HTML at build time.

The build prints any data problems (`[catalog] N data issue(s)`) and `pnpm test` fails when
`public/data` contains an invalid record, so mistakes are caught before deployment.
A single bad product is skipped — it never breaks the whole site.

### Products — `public/data/products.json`

```json
{
  "id": "PRD-001",
  "slug": "stock-management-excel",
  "categoryId": "excel",
  "name": "Stock Management System",
  "description": "Short text shown on the card.",
  "details": "Longer text shown in the details window.",
  "image": "/images/excel/stock-management.webp",
  "gallery": ["/images/excel/stock-management-2.webp"],
  "price": 15,
  "originalPrice": 25,
  "currency": "USD",
  "platform": "Microsoft Excel",
  "languages": ["Khmer", "English"],
  "features": ["Product management", "Inventory reports"],
  "demoUrl": null,
  "videoUrl": "https://www.youtube.com/watch?v=...",
  "contactUrl": null,
  "status": "available",
  "active": true,
  "order": 1
}
```

| Field | Required | Rules |
|---|---|---|
| `id` | yes | Unique. Letters, numbers, `-`, `_`. |
| `slug` | yes | Unique. `lowercase-words-with-dashes`. |
| `categoryId` | yes | Must match a category `id`. |
| `name` | yes | Khmer or English; long names are clamped to two lines on cards. |
| `active` | yes | `true` shows the product, `false` hides it. |
| `price` | no | `null` → "Contact for pricing", `0` → "Free", positive number → price. Negative/invalid → product hidden. |
| `originalPrice` | no | Shown crossed out (with automatic % discount) only when higher than `price`. |
| `status` | no | `available` (default), `coming-soon`, `unavailable`. |
| `order` | no | Lower numbers appear first. |
| `image`, `gallery` | no | Local paths under `/images/` (`.webp`, `.png`, `.jpg`, `.svg`, `.avif`). Missing → placeholder. |
| `demoUrl`, `videoUrl` | no | `https://` links. Unsafe links are ignored. |
| `contactUrl` | no | Product-specific Telegram link (`https://t.me/...`); otherwise the global Telegram link is used. |
| `description`, `details`, `platform`, `languages`, `features`, `currency` | no | Hidden when empty. `currency` defaults to `site.json`. |

- **Add** a product: copy an existing object, give it a new unique `id` and `slug`, set `"active": true`.
- **Edit**: change the fields and redeploy.
- **Hide** temporarily: `"active": false`.
- **Remove** permanently: delete the object (and its images if no longer used).

The example product shipped in the file is inactive on purpose — replace it with real, confirmed products.

### Categories — `public/data/categories.json`

```json
{ "id": "book", "name": "Books", "icon": "i-lucide-book-open", "order": 1, "active": true }
```

- The **All** filter is generated automatically.
- Only active categories that contain at least one visible product are shown, sorted by `order`.
- `icon` is any [Lucide](https://lucide.dev/icons) name prefixed with `i-lucide-`. Icons listed in
  `categories.json` are bundled automatically at build time.
- To **create** a category, add an object with a new unique `id` and use that `id` as `categoryId` in products.

## Images

- Put product images in `public/images/<category-folder>/` and reference them as `/images/...`.
- Recommended: **WebP, 4:3 ratio (e.g. 1200×900), under ~200 KB**. Cards and the details window crop to 4:3.
- Replace an image by overwriting the file with the same name, or change the path in JSON.
- `public/images/placeholder.webp` is used whenever an image is missing; missing files are detected at build time.
- Remote image URLs are rejected by design.

## Brand, Telegram and social links

Edit `public/data/site.json`:

```json
{
  "name": "Rean Computer",
  "nameKm": "រៀនកុំព្យូទ័រ",
  "slogan": "Learn Today, Lead Tomorrow",
  "logo": "/images/brand/logo.webp",
  "currency": "USD",
  "socials": {
    "facebook": "https://www.facebook.com/ReanComputerKH09",
    "telegram": "https://t.me/ReanComputerKH",
    "tiktok": "https://www.tiktok.com/@reancomputerkh09",
    "youtube": "https://www.youtube.com/@ReanComputerKH09"
  },
  "seo": { "title": "...", "description": "...", "image": "/images/brand/og-image.webp" }
}
```

- **Logo**: replace `public/images/brand/logo.webp` (square, transparent background, ≥256 px).
  Also replace `public/favicon.ico`, `public/apple-touch-icon.png` and the 1200×630 social image
  `public/images/brand/og-image.webp` if the brand changes.
- **Telegram**: must be an `https://t.me/<username>` link. For public usernames, product buttons
  open Telegram with a *prefilled* (not sent) inquiry such as
  "Hello, I am interested in your Stock Management System. Could you provide more information?".
  Invite links (`t.me/+...`) are opened as-is. Set it to `null` to hide all Telegram buttons.
- **Social links**: set any to `null` to hide its footer icon. Only `https://` links are accepted.

## Theme colors

`app/app.config.ts`:

```ts
ui: { colors: { primary: 'blue', neutral: 'slate' } }
```

Use any Tailwind color name. Light/dark mode follows the visitor's system setting on first visit;
their choice is remembered (`localStorage` key `rean-color-mode`). The Telegram blue is defined in
`app/assets/css/main.css` (`--color-telegram`).

## Architecture and future REST API

```text
Components → composables (useSite, useCatalog) → catalog.service → CatalogProvider → JSON provider
```

- Components never fetch data; one shared `useAsyncData('catalog')` request feeds everything.
- During static generation the JSON provider reads `public/data` from disk (Nitro does not serve
  `public/` while prerendering) and checks that referenced images exist. In the browser it uses
  `$fetch` (only needed for the "Try again" action).
- Filtering and sorting are computed properties — instant, no reload.

**Migrating to a REST API later**

1. Create `app/services/providers/api.provider.ts` implementing `CatalogProvider`
   (`getSiteConfig`, `getCategories`, `getProducts`) with `$fetch(`${apiBaseUrl}/...`)`.
   Return the same JSON shapes — validation stays in the service.
2. In `createProvider()` (`catalog.service.ts`) return it when `dataSource === 'api'`.
3. Decide on rendering: keep static generation (data refreshed on each deploy / deploy hook) or
   switch to SSR/ISR. Update the CSP `connect-src` in `vercel.json` to allow the API origin.
4. Set `NUXT_PUBLIC_DATA_SOURCE=api` and `NUXT_PUBLIC_API_BASE_URL` in Vercel only after the API is tested.

Environment variables (`.env.example`):

```env
NUXT_PUBLIC_DATA_SOURCE=json
NUXT_PUBLIC_API_BASE_URL=
NUXT_PUBLIC_SITE_URL=https://rean-computer.smemini.online
```

## Testing

- **Unit (Vitest)**: price/discount rules, URL safety, Telegram links, JSON validation, the data
  service, and validation of the real `public/data` files.
- **Browser (Playwright)** against a static build with fixture data (`tests/fixtures`), served with
  the same headers as Vercel (so the CSP is tested too): SEO tags, filters, counts, prices, statuses,
  image fallbacks, modal (keyboard, Escape, focus restore, scroll lock, carousel), Telegram links,
  footer links, theme switching and persistence, error + retry, and layouts at
  320/375/390/430/480/640/768/1024/1280/1440/1920 px. Every test fails on any console error,
  warning or hydration mismatch.

```powershell
pnpm test
```

```powershell
pnpm test:e2e:build; pnpm test:e2e
```

## GitHub workflow and CI

- `main` is the production branch; work in feature branches and open pull requests.
- `.github/workflows/ci.yml` runs on pushes to `main` and on every pull request:
  frozen-lockfile install → lint → typecheck → unit tests → static generation → browser tests.
- Deployments are handled by Vercel's Git integration (no deploy step in CI).

## Vercel deployment

`vercel.json` already defines the build, so no dashboard overrides are needed:

| Setting | Value |
|---|---|
| Framework preset | Other (`"framework": null`) |
| Install command | `pnpm install --frozen-lockfile` |
| Build command | `pnpm exec nuxt generate` |
| Output directory | `.output/public` |
| Node.js version | 24.x (Project Settings → Build and Deployment) |

Steps:

1. Vercel → **Add New → Project** → import `Kimheang-code-IT/rean_computer_business_site`.
2. Confirm the settings above are detected from `vercel.json`; set Node.js to **24.x**.
3. Environment variables (Production + Preview): `NUXT_PUBLIC_DATA_SOURCE=json`,
   `NUXT_PUBLIC_SITE_URL=https://rean-computer.smemini.online`, `NUXT_PUBLIC_API_BASE_URL` empty.
4. **Deploy**. Pushes to `main` deploy to production; other branches get preview URLs.

No serverless functions are created — the output is plain static files. Preview deployments get a
`noindex` robots meta tag (based on `VERCEL_ENV`) in addition to Vercel's own preview `X-Robots-Tag`.

## Custom subdomain, DNS and HTTPS

Only **`rean-computer.smemini.online`** is connected to this project. Do **not** assign
`smemini.online` or `www.smemini.online` to it and do not redirect the root domain here —
the apex is reserved for the future main business website.

1. Vercel project → **Settings → Domains** → add `rean-computer.smemini.online`.
2. Vercel then displays the **exact required CNAME record** — always copy the value from the
   dashboard/CLI (`vercel domains inspect ...` / project Domains page), never guess it:

   | Field | Value |
   |---|---|
   | Type | CNAME Record |
   | Host | `rean-computer` |
   | Value | *(exact CNAME target shown by Vercel, typically `cname.vercel-dns.com`)* |
   | TTL | Automatic |

3. If Vercel asks for a TXT verification record (`_vercel` host), copy it exactly as displayed.
4. Keep all unrelated apex/email records (`A`, `MX`, `TXT`/SPF/DKIM) untouched.
5. Wait for Vercel to show **Valid Configuration**; the SSL certificate is issued automatically.

**Namecheap DNS note**

If Namecheap's **Advanced DNS** says records are "managed through cPanel" but the account has no
hosting package, the domain is pointing at Namecheap registrar nameservers that forward to a
hosting DNS zone that no longer exists. In that case:

1. Check the current nameservers (`nslookup -type=NS smemini.online`) and confirm nothing
   (websites, email) still depends on them **before** changing anything.
2. In Namecheap → **Domain List → Manage → Nameservers**, switch to **Namecheap BasicDNS**.
   This is free and keeps all record management inside Namecheap. Preserve existing records first
   (screenshot them) and get owner approval — BasicDNS starts with an empty zone except the
   required parking records.
3. In **Advanced DNS**, add the CNAME record above. TTL: Automatic.
4. Do not purchase Namecheap hosting for this.

**Verify**

```powershell
nslookup -type=CNAME rean-computer.smemini.online
```

```powershell
curl.exe -sI https://rean-computer.smemini.online
```

```powershell
curl.exe -sI http://rean-computer.smemini.online
```

Expect `200` (with `strict-origin-when-cross-origin` and the security headers) for HTTPS, a
308/redirect to HTTPS for HTTP, plus `https://rean-computer.smemini.online/data/site.json`,
`/robots.txt` and `/sitemap.xml` returning `200`. The apex `smemini.online` is unrelated to this
project and must keep its own configuration.

**DNS troubleshooting**

- *Invalid Configuration*: compare the record with the Vercel dashboard; check with
  `nslookup rean-computer.smemini.online`.
- Changes can take minutes to hours to propagate (respect the old TTL).
- If the registrar's nameservers are Cloudflare, set the record to **DNS only** (grey cloud) or
  configure SSL mode "Full (strict)".
- *Certificate pending*: usually DNS not yet propagated, or a CAA record that does not allow
  Let's Encrypt (`0 issue "letsencrypt.org"`).

## Security


- Static output only — no server, API keys or secrets.
- All URLs from JSON are validated (only `https:`/`http:` external links, only local `/images/` paths);
  `javascript:` and other protocols are rejected. External links use `rel="noopener noreferrer"`.
- No `v-html`; all content is rendered as text. Structured data is JSON-escaped.
- Headers in `vercel.json`: Content-Security-Policy, HSTS, `X-Content-Type-Options`,
  `X-Frame-Options: DENY`, `Referrer-Policy`, `Permissions-Policy`.
- No tracking or third-party scripts.

## SEO, GEO and AI search

The site is fully prerendered: every product name, description, feature list, price and status is
in the initial HTML, so crawlers and AI assistants never need JavaScript.

**Robots policy** (`public/robots.txt`, kept in two separate groups):

- Allowed: search crawlers (`Googlebot`, `Bingbot`) and AI search/assistant crawlers
  (`OAI-SearchBot`, `ChatGPT-User`, `PerplexityBot`, `Perplexity-User`, `Claude-User`,
  `Claude-Search`, `Applebot`).
- Blocked on purpose: model-training crawlers (`GPTBot`, `Google-Extended`, `ClaudeBot`, `CCBot`,
  `Applebot-Extended`, `Bytespider`). This is a business policy — remove a block to change it.

**Structured data** — generated at build time from the JSON files (`app/utils/seo.ts`) as a
schema.org `@graph` in the prerendered HTML: `Organization` (Khmer brand + English alternateName,
logo, social links), `WebSite`, `ItemList`, and one node per product mapped by category:
`Book`, `Course` or `SoftwareApplication`, with `Offer` (price, currency, `InStock`/`PreOrder`/
`OutOfStock`) only when a price exists, features as `additionalProperty`, `inLanguage` from the
product's own language list, and `VideoObject` only when a video URL is configured. No ratings,
reviews or statistics are invented.

**llms.txt** — generated at build time from the real catalog (`server/routes/llms.txt.get.ts`,
prerendered to `/llms.txt`). It is informational only; there is no guarantee AI systems read it.

**Verification & IndexNow**

- Optional verification meta tags via env vars (never committed):
  `NUXT_PUBLIC_GOOGLE_VERIFICATION` and `NUXT_PUBLIC_BING_VERIFICATION` (`msvalidate.01`).
  HTML-file verifications can also be dropped into `public/`.
- Optional IndexNow (Bing/Yandex) submission after real content changes:
  1. `INDEXNOW_KEY=<hex key> pnpm indexnow --write` → writes `public/<KEY>.txt`; commit and deploy.
  2. After the changed content is live: `INDEXNOW_KEY=<key> pnpm indexnow`.
  Do not submit repeatedly without content changes (protocol etiquette).

**Preview deployments** are `noindex` (meta robots from `VERCEL_ENV` + Vercel's own
`X-Robots-Tag` header), so they never enter search indexes.

**Caveat**: submitting to Google/Bing or appearing in ChatGPT/Perplexity/Gemini/Copilot answers is
never guaranteed — these systems decide independently what to crawl and cite.

## Known limitations

- Content updates require a commit + redeploy (by design for a static site).
- The CSP allows `'unsafe-inline'` scripts/styles because Nuxt inlines its hydration data and the
  color-mode script; a nonce/hash-based CSP needs a server or build-time hashing.
- Real product information, images and prices must be supplied by the owner; the shipped example
  product is inactive.
- Product details have no own URL (single page by design).
