/**
 * Centralized resolver for `LocalizedText` values.
 *
 * Never renders raw objects, `undefined`, `null` or keys: it always returns a
 * plain string. Fallback order: selected language → Khmer (the site default)
 * → English — matching the validation layer, which stores bare strings as
 * English so single-language data still displays.
 */
import type { Locale } from '~/i18n/messages'
import type { LocalizedText } from '~/types/catalog'

export function resolveText(value: LocalizedText | null | undefined, locale: Locale): string {
  if (!value) return ''
  const record = value as Record<string, unknown>
  const pick = (key: string): string | null => (typeof record[key] === 'string' && (record[key] as string).length > 0 ? record[key] as string : null)
  return pick(locale) ?? pick('km') ?? pick('en') ?? ''
}

/** Resolved, non-empty strings in display order. */
export function resolveTextList(values: LocalizedText[] | null | undefined, locale: Locale): string[] {
  if (!Array.isArray(values)) return []
  return values
    .map(value => resolveText(value, locale))
    .filter(text => text.length > 0)
}
