import type { Footer } from '@/payload-types'

export const businessContact = {
  phone: '+237681553714',
  email: 'info@witelectrical.com',
  location: 'Buea, Cameroon',
} as const

export function getWhatsAppLink(settings?: Footer['whatsappWidget']): string | undefined {
  if (!settings?.enabled || !settings.phoneNumber) return undefined

  const digits = settings.phoneNumber.replace(/\D/g, '')
  if (!/^[1-9]\d{6,14}$/.test(digits)) return undefined

  const message = settings.defaultMessage?.trim()
  return 'https://wa.me/' + digits + (message ? '?text=' + encodeURIComponent(message) : '')
}
