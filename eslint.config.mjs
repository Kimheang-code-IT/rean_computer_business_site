// @ts-check
import withNuxt from './.nuxt/eslint.config.mjs'

export default withNuxt(
  { ignores: ['.output-e2e/**', 'playwright-report/**', 'test-results/**'] },
)
