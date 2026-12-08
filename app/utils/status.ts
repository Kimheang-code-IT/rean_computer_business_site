import type { ProductStatus } from '../types/catalog'
import type { MessageKey } from '../i18n/messages'

export interface StatusDisplay {
  /** Translation key, so the label follows the selected language. */
  labelKey: MessageKey
  color: 'success' | 'warning' | 'neutral'
  icon: string
}

const STATUS_DISPLAY: Record<ProductStatus, StatusDisplay> = {
  'available': { labelKey: 'statusAvailable', color: 'success', icon: 'i-lucide-circle-check' },
  'coming-soon': { labelKey: 'statusComingSoon', color: 'warning', icon: 'i-lucide-loader-circle' },
  'unavailable': { labelKey: 'statusUnavailable', color: 'neutral', icon: 'i-lucide-x' },
}

export function getStatusDisplay(status: ProductStatus): StatusDisplay {
  return STATUS_DISPLAY[status]
}
