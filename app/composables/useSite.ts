import type { SiteConfig } from '~/types/catalog'

export interface SocialLink {
  key: keyof SiteConfig['socials']
  label: string
  icon: string
  url: string
}

const SOCIAL_META: Record<keyof SiteConfig['socials'], { label: string, icon: string }> = {
  facebook: { label: 'Facebook', icon: 'i-simple-icons-facebook' },
  tiktok: { label: 'TikTok', icon: 'i-simple-icons-tiktok' },
  youtube: { label: 'YouTube', icon: 'i-simple-icons-youtube' },
  telegram: { label: 'Telegram', icon: 'i-simple-icons-telegram' },
}

/** Site configuration from the shared catalog request. */
export function useSite() {
  const { data } = useCatalogData()
  const site = computed<SiteConfig | null>(() => data.value?.site ?? null)

  /** Only configured (validated) links, in a fixed display order. */
  const socialLinks = computed<SocialLink[]>(() => {
    const socials = site.value?.socials
    if (!socials) return []
    return (Object.keys(SOCIAL_META) as SocialLink['key'][])
      .filter(key => socials[key])
      .map(key => ({ key, ...SOCIAL_META[key], url: socials[key] as string }))
  })

  const telegramUrl = computed(() => site.value?.socials.telegram ?? null)

  return { site, socialLinks, telegramUrl }
}
