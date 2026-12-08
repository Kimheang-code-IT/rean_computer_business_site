/// <reference types="node" />
/**
 * Server-only helpers used while prerendering. Nitro does not serve `public/`
 * during static generation, so the JSON provider reads the very same files from disk.
 * Only imported behind `import.meta.server`, so it never reaches the client bundle.
 */
import { access, readFile } from 'node:fs/promises'
import { join, normalize, sep } from 'node:path'
import type { Fetcher } from './json.provider'

const FILE_NAME = /^[\w-]+\.json$/

export function createPublicFileFetcher(dataDir: string): Fetcher {
  return async <T>(url: string): Promise<T> => {
    const name = url.split('?')[0]!.split('/').pop() ?? ''
    if (!FILE_NAME.test(name)) throw new Error(`Refusing to read "${url}"`)
    const content = await readFile(join(dataDir, name), 'utf8')
    try {
      return JSON.parse(content) as T
    }
    catch {
      throw new Error(`${name} is not valid JSON`)
    }
  }
}

/** Checks that a root-relative public path (e.g. /images/a.webp) exists in one of the public dirs. */
export function createPublicFileExists(publicDirs: string[]): (path: string) => Promise<boolean> {
  return async (path) => {
    for (const dir of publicDirs) {
      const root = normalize(dir)
      const target = normalize(join(root, path))
      if (!target.startsWith(root + sep)) continue
      try {
        await access(target)
        return true
      }
      catch { /* try next dir */ }
    }
    return false
  }
}
