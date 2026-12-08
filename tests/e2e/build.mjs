/**
 * Builds the site with the test fixture data (tests/fixtures) into .output-e2e/.
 * The regular production build is not affected.
 */
import { spawnSync } from 'node:child_process'

const result = spawnSync('pnpm', ['exec', 'nuxt', 'generate'], {
  stdio: 'inherit',
  shell: process.platform === 'win32',
  env: { ...process.env, E2E_FIXTURES: '1' },
})
process.exit(result.status ?? 1)
