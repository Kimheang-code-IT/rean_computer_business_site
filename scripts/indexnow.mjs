/**
 * Optional IndexNow submitter.
 *
 * Usage (run manually, only when catalog content actually changed):
 *
 *   1. Generate a key once (any hex string, 8-64 chars) and store it:
 *        node scripts/indexnow.mjs --write          # writes public/<KEY>.txt from INDEXNOW_KEY
 *      Commit the generated public/<KEY>.txt file and deploy, so the key can be verified.
 *
 *   2. After a content-change deployment:
 *        INDEXNOW_KEY=<key> node scripts/indexnow.mjs
 *
 * Submitting without content changes is discouraged by the protocol — only run
 * step 2 when products, prices, categories or site info actually changed.
 */
import { writeFile } from 'node:fs/promises'
import { existsSync } from 'node:fs'
import { join, resolve } from 'node:path'

async function main() {
  const siteUrl = (process.env.NUXT_PUBLIC_SITE_URL || 'https://rean-computer.smemini.online').replace(/\/+$/, '')
  const key = process.env.INDEXNOW_KEY ?? ''
  const write = process.argv.includes('--write')
  const publicDir = resolve('public')

  if (!/^[a-f0-9]{8,64}$/i.test(key)) {
    console.error('Set INDEXNOW_KEY to a hex key (8-64 characters). Generate one with: openssl rand -hex 16')
    process.exit(1)
  }

  const keyFile = join(publicDir, `${key}.txt`)

  if (write) {
    await writeFile(keyFile, key, 'utf8')
    console.log(`Key file written: public/${key}.txt — commit it and deploy, then submit URLs.`)
    return
  }

  const keyLocation = `${siteUrl}/${key}.txt`
  if (!existsSync(keyFile)) {
    console.error(`public/${key}.txt is missing. Run "node scripts/indexnow.mjs --write" first, commit and deploy it.`)
    process.exit(1)
  }

  const keyCheck = await fetch(keyLocation)
  const served = keyCheck.ok && (await keyCheck.text()).trim() === key
  if (!served) {
    console.error(`The deployed site does not serve the key at ${keyLocation} yet. Deploy first, then submit.`)
    process.exit(1)
  }

  const response = await fetch('https://api.indexnow.org/indexnow', {
    method: 'POST',
    headers: { 'content-type': 'application/json; charset=utf-8' },
    body: JSON.stringify({
      host: new URL(siteUrl).hostname,
      key,
      keyLocation,
      urlList: [`${siteUrl}/`],
    }),
  })

  if (response.ok || response.status === 202) {
    console.log(`Submitted ${siteUrl}/ to IndexNow (HTTP ${response.status}).`)
  }
  else {
    console.error(`IndexNow submission failed: HTTP ${response.status}`)
    process.exit(1)
  }
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : error)
  process.exit(1)
})
