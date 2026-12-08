/**
 * Design tokens. Change `primary` / `neutral` to any Tailwind color name to retheme the site.
 */
export default defineAppConfig({
  ui: {
    colors: {
      primary: 'blue',
      neutral: 'slate',
    },
    button: {
      slots: {
        base: 'cursor-pointer',
      },
    },
    card: {
      slots: {
        root: 'rounded-md',
      },
    },
  },
})
