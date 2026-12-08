/**
 * Tiny built-in translation layer (no extra dependency).
 * Khmer is the default (prerendered) language; English is opt-in from the
 * header switcher and persisted in localStorage.
 */

export type Locale = 'en' | 'km'

export interface LocaleOption {
  code: Locale
  label: string
  short: string
}

export const LOCALES: readonly LocaleOption[] = [
  { code: 'km', label: 'ខ្មែរ (Khmer)', short: 'KH' },
  { code: 'en', label: 'English', short: 'EN' },
]

const en = {
  language: 'Language',
  productsHeading: '{name} products',
  productCount: '{count} product | {count} products',
  all: 'All',
  filterLabel: 'Filter products by category',
  noProductsTitle: 'No products yet',
  noProductsDescription: 'New products will appear here soon. Please check back later.',
  viewDetails: 'View details',
  viewDetailsFor: 'View details for {name}',
  askTelegram: 'Ask on Telegram',
  askTelegramAbout: 'Ask about {name} on Telegram',
  chatTelegram: 'Chat with us on Telegram',
  productDetails: 'Product details',
  imageAlt: '{name} — image {index} of {total}',
  platform: 'Platform:',
  languages: 'Languages:',
  features: 'Features',
  viewDemo: 'View demo',
  watchVideo: 'Watch video',
  originalPrice: 'Original price:',
  priceFree: 'Free',
  priceContact: 'Contact for pricing',
  rights: 'All rights reserved.',
  socials: 'Socials',
  products: 'Products',
  socialMedia: 'Social Media',
  contact: 'Contact',
  siteOn: '{site} on {network}',
  statusAvailable: 'Available',
  statusComingSoon: 'Coming soon',
  statusUnavailable: 'Unavailable',
  sale: 'Sale',
  errorTitle: 'We couldn\'t load the products',
  errorDescription: 'Please check your connection and try again.',
  tryAgain: 'Try again',
}

export type MessageKey = keyof typeof en

const km: Record<MessageKey, string> = {
  language: 'ភាសា',
  productsHeading: 'ផលិតផលរបស់ {name}',
  productCount: '{count} ផលិតផល',
  all: 'ទាំងអស់',
  filterLabel: 'ច្រោះផលិតផលតាមប្រភេទ',
  noProductsTitle: 'មិនទាន់មានផលិតផលនៅឡើយទេ',
  noProductsDescription: 'ផលិតផលថ្មីៗនឹងបង្ហាញនៅទីនេះក្នុងពេលឆាប់ៗ។ សូមត្រួតពិនិត្យម្តងទៀតនៅពេលក្រោយ។',
  viewDetails: 'មើលលម្អិត',
  viewDetailsFor: 'មើលលម្អិតសម្រាប់ {name}',
  askTelegram: 'សួរនៅ Telegram',
  askTelegramAbout: 'សួរអំពី {name} នៅ Telegram',
  chatTelegram: 'ជជែកជាមួយយើងនៅ Telegram',
  productDetails: 'លម្អិតផលិតផល',
  imageAlt: '{name} — រូបភាពទី {index} នៃ {total}',
  platform: 'វេទិកា៖',
  languages: 'ភាសា៖',
  features: 'លក្ខណៈពិសេស',
  viewDemo: 'មើលគំរូ',
  watchVideo: 'មើលវីដេអូ',
  originalPrice: 'តម្លៃដើម៖',
  priceFree: 'ឥតគិតថ្លៃ',
  priceContact: 'ទាក់ទងសម្រាប់តម្លៃ',
  rights: 'រក្សាសិទ្ធិគ្រប់យ៉ាង។',
  socials: 'បណ្តាញសង្គម',
  products: 'ផលិតផល',
  socialMedia: 'បណ្តាញសង្គម',
  contact: 'ទំនាក់ទំនង',
  siteOn: '{site} នៅលើ {network}',
  statusAvailable: 'មានលក់',
  statusComingSoon: 'នឹងមកដល់ឆាប់ៗ',
  statusUnavailable: 'មិនមាន',
  sale: 'បញ្ចុះតម្លៃ',
  errorTitle: 'យើងមិនអាចផ្ទុកផលិតផលបានទេ',
  errorDescription: 'សូមពិនិត្យការតភ្ជាប់របស់អ្នក ហើយព្យាយាមម្តងទៀត។',
  tryAgain: 'ព្យាយាមម្តងទៀត',
}

export const MESSAGES: Record<Locale, Record<MessageKey, string>> = { en, km }
