import { LOCALES, MESSAGES, type Locale, type MessageKey } from '~/i18n/messages'

export const LOCALE_STORAGE_KEY = 'rean-locale'

export type TranslateParams = Record<string, string | number>

function isLocale(value: unknown): value is Locale {
  return LOCALES.some(locale => locale.code === value)
}

/**
 * Shared locale state. Khmer is the default language; the visitor's choice is
 * persisted in localStorage and restored after hydration (the prerendered HTML
 * is Khmer, so the first client render always matches the server).
 */
export function useI18n() {
  const locale = useState<Locale>('locale', () => 'km')

  onMounted(() => {
    try {
      const stored = localStorage.getItem(LOCALE_STORAGE_KEY)
      if (isLocale(stored) && stored !== locale.value) locale.value = stored
    }
    catch {
      // localStorage unavailable (privacy mode) — keep the default language.
    }
  })

  function setLocale(next: Locale) {
    locale.value = next
    try {
      localStorage.setItem(LOCALE_STORAGE_KEY, next)
    }
    catch {
      // Ignore storage failures; the language still switches for this visit.
    }
  }

  /** Translate a key, replacing `{name}` placeholders. `count` selects the plural form. */
  function t(key: MessageKey, params: TranslateParams = {}): string {
    const raw = MESSAGES[locale.value][key] ?? MESSAGES.km[key] ?? MESSAGES.en[key] ?? ''
    if (!raw) return ''
    const forms = raw.split(' | ')
    const template = forms.length > 1
      ? (Number(params.count) === 1 ? forms[0]! : forms[forms.length - 1]!)
      : raw
    return template.replace(/\{(\w+)\}/g, (_, name: string) => String(params[name] ?? `{${name}}`))
  }

  return { locale, localeOptions: LOCALES, setLocale, t }
}
