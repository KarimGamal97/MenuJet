const KEYBOARD_MASH_SUBSTRINGS = [
  'asdf',
  'qwer',
  'zxcv',
  'hjkl',
  'uiop',
  'شسيب',
  'ضصثق',
  'فغعه',
  'ئءؤر',
]

/**
 * Normalizes Arabic-Indic and Persian digits to ASCII 0-9 and strips whitespace.
 */
export function normalizeDigits(raw: string): string {
  return String(raw || '').replace(/[٠-٩۰-۹]/g, (d) => {
    const code = d.charCodeAt(0)
    return String(code >= 0x06f0 ? code - 0x06f0 : code - 0x0660)
  })
}

/**
 * Validates customer mobile phone numbers (Egypt 010/011/012/015, Gulf 05...)
 * and rejects repeated or sequential fake numbers. Returns an i18n error key or null.
 */
export function validateCustomerPhone(raw: string): string | null {
  const normalized = normalizeDigits(raw).trim()
  if (!normalized) return 'cart.err_phone_required'
  if (!/^\d+$/.test(normalized)) return 'cart.err_phone_numbers'

  const validFormat = /^(?:01[0125]\d{8}|201[0125]\d{8}|05\d{8}|9665\d{8}|9715\d{8})$/.test(
    normalized,
  )
  if (!validFormat) return 'cart.err_phone_invalid'

  const subscriber = normalized.slice(-8)
  if (/(.)\1{5,}/.test(subscriber)) return 'cart.err_phone_fake'
  if (new Set(subscriber).size <= 2) return 'cart.err_phone_fake'

  if (
    '01234567890123456789'.includes(subscriber) ||
    '98765432109876543210'.includes(subscriber)
  ) {
    return 'cart.err_phone_fake'
  }

  return null
}

/**
 * Validates customer name and rejects repeated-character or keyboard-mash gibberish.
 * Returns an i18n error key or null.
 */
export function validateCustomerName(raw: string): string | null {
  const cleaned = String(raw || '').trim().replace(/\s+/g, ' ')
  if (!cleaned) return 'cart.err_name_required'
  if (!/^[a-zA-Z\u0600-\u06FF\s]+$/.test(cleaned)) return 'cart.err_name_letters'

  const letters = cleaned.replace(/\s+/g, '')
  if (letters.length < 3) return 'cart.err_name_length'

  const lowerLetters = letters.toLowerCase()
  if (/(.)\1{2,}/i.test(lowerLetters)) return 'cart.err_name_fake'
  if (new Set(lowerLetters).size < 3) return 'cart.err_name_fake'
  if (/(..+)\1{2,}/i.test(lowerLetters)) return 'cart.err_name_fake'

  if (KEYBOARD_MASH_SUBSTRINGS.some((mash) => lowerLetters.includes(mash))) {
    return 'cart.err_name_fake'
  }

  const words = cleaned.split(' ').filter(Boolean)
  for (const word of words) {
    if (/^[a-zA-Z]{4,}$/.test(word) && !/[aeiouy]/i.test(word)) {
      return 'cart.err_name_fake'
    }
  }

  return null
}

/**
 * Validates delivery / home-visit address detail. Returns an i18n error key or null.
 */
export function validateDeliveryAddress(raw: string): string | null {
  const cleaned = String(raw || '').trim().replace(/\s+/g, ' ')
  if (!cleaned) return 'cart.err_address_required'
  if (cleaned.length < 8) return 'cart.err_address_short'

  const noSpaces = cleaned.replace(/\s+/g, '').toLowerCase()
  if (/(.)\1{3,}/i.test(noSpaces)) return 'cart.err_address_short'
  if (new Set(noSpaces).size < 4) return 'cart.err_address_short'

  return null
}
