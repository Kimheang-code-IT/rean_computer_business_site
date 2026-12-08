/**
 * Minimal static server for previewing the generated site and running browser tests.
 * Applies the same response headers as vercel.json, so tests also cover the CSP.
 *
 * Usage: node tests/e2e/serve.mjs [dir=.output/public] [port=4173]
 */
import { createServer } from 'node:http'
import { readFile, stat } from 'node:fs/promises'
import { extname, join, normalize, resolve, sep } from 'node:path'
import { brotliCompressSync } from 'node:zlib'

const root = resolve(process.argv[2] ?? '.output/public')
const port = Number(process.argv[3] ?? process.env.PORT ?? 4173)

const vercel = JSON.parse(await readFile(new URL('../../vercel.json', import.meta.url), 'utf8'))
const headerRules = (vercel.headers ?? []).map(rule => ({
  pattern: new RegExp(`^${rule.source.replace(/\(\.\*\)/g, '.*')}$`),
  headers: rule.headers,
}))

const TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.webp': 'image/webp',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.svg': 'image/svg+xml',
  '.avif': 'image/avif',
  '.ico': 'image/x-icon',
  '.woff2': 'font/woff2',
  '.woff': 'font/woff',
  '.txt': 'text/plain; charset=utf-8',
  '.xml': 'application/xml; charset=utf-8',
}

async function resolveFile(pathname) {
  const target = normalize(join(root, decodeURIComponent(pathname)))
  if (target !== root && !target.startsWith(root + sep)) return null
  for (const candidate of [target, join(target, 'index.html'), `${target}.html`]) {
    try {
      if ((await stat(candidate)).isFile()) return candidate
    }
    catch { /* try next */ }
  }
  return null
}

createServer(async (req, res) => {
  try {
    const { pathname } = new URL(req.url ?? '/', 'http://localhost')
    for (const rule of headerRules) {
      if (rule.pattern.test(pathname)) for (const { key, value } of rule.headers) res.setHeader(key, value)
    }
    // HTTPS-only directives break plain http://localhost (WebKit upgrades every asset request).
    res.removeHeader('Strict-Transport-Security')
    const csp = res.getHeader('Content-Security-Policy')
    if (typeof csp === 'string') res.setHeader('Content-Security-Policy', csp.replace(/;\s*upgrade-insecure-requests/, ''))
    const file = await resolveFile(pathname)
    if (!file) {
      res.statusCode = 404
      res.setHeader('Content-Type', TYPES['.html'])
      res.end(await readFile(join(root, '404.html')).catch(() => 'Not found'))
      return
    }
    const type = TYPES[extname(file).toLowerCase()] ?? 'application/octet-stream'
    res.setHeader('Content-Type', type)
    const body = await readFile(file)
    // Compress text like Vercel does, so local Lighthouse numbers are comparable.
    if (/text|javascript|json|xml|svg/.test(type) && /\bbr\b/.test(String(req.headers['accept-encoding']))) {
      res.setHeader('Content-Encoding', 'br')
      res.setHeader('Vary', 'Accept-Encoding')
      res.end(brotliCompressSync(body))
      return
    }
    res.end(body)
  }
  catch (error) {
    res.statusCode = 500
    res.end(String(error))
  }
}).listen(port, () => {
  console.log(`Serving ${root} at http://localhost:${port}`)
})
