const KEYBOARD_MASH_SUBSTRINGS = [
  'asdfg',
  'qwert',
  'zxcvb',
  'hjkl',
  'uiop',
  'شسيب',
  'ضصثق',
  'فغعه',
  'ئءؤر',
]

const EXACT_PLACEHOLDER_NAMES = new Set([
  'test',
  'تست',
  'test owner',
  'test user',
  'test business',
  'mj test',
  'demo',
  'admin',
  'user',
  'owner',
  'asdf',
  'qwerty',
  'zxcv',
  '1234',
  '123456',
])

const BLOCKED_EMAIL_DOMAINS = new Set([
  'example.com',
  'example.org',
  'example.net',
  'test.com',
  'mailinator.com',
  'tempmail.com',
  'temp-mail.org',
  'guerrillamail.com',
  '10minutemail.com',
  'yopmail.com',
  'trashmail.com',
  'fakeinbox.com',
  'dispostable.com',
  'getnada.com',
  'mohmal.com',
])

const BLOCKED_EMAIL_TLDS = ['.test', '.example', '.invalid', '.local', '.localhost']

/**
 * Converts Arabic-Indic and Persian digits into ASCII 0-9.
 */
export function normalizeSignupDigits(raw: string): string {
  return String(raw || '').replace(/[٠-٩۰-۹]/g, (d) => {
    const code = d.charCodeAt(0)
    return String(code >= 0x06f0 ? code - 0x06f0 : code - 0x0660)
  })
}

/**
 * Validates signup WhatsApp / mobile phone numbers and rejects fake repeated or
 * sequential dummy numbers (e.g. 201000000001).
 */
export function validateSignupPhone(
  raw: string,
): 'required' | 'invalid' | 'fake' | null {
  const cleaned = normalizeSignupDigits(raw)
    .trim()
    .replace(/[\s()-]/g, '')
    .replace(/^00/, '+')

  if (!cleaned) return 'required'
  if (!/^\+?\d{10,15}$/.test(cleaned)) return 'invalid'

  const digits = cleaned.replace(/^\+/, '')

  // Strict check when the number uses an Egyptian prefix (supports 010..., +2010..., 002010..., +20010...)
  if (digits.startsWith('0') || digits.startsWith('20')) {
    if (!/^(?:01[0125]\d{8}|201[0125]\d{8}|2001[0125]\d{8})$/.test(digits)) {
      return 'invalid'
    }
  } else if (!/^[1-9]\d{9,14}$/.test(digits)) {
    return 'invalid'
  }

  const subscriber = digits.slice(-8)
  if (/(.)\1{4,}/.test(subscriber)) return 'fake'
  if (new Set(subscriber).size <= 2) return 'fake'

  if (
    '01234567890123456789'.includes(subscriber) ||
    '98765432109876543210'.includes(subscriber)
  ) {
    return 'fake'
  }

  return null
}

/**
 * Validates optional signup email and rejects reserved test / disposable domains.
 */
export function validateSignupEmail(
  raw: string,
): 'invalid' | 'disposable' | null {
  const clean = String(raw || '').trim().toLowerCase()
  if (!clean) return null

  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(clean)) {
    return 'invalid'
  }

  const domain = clean.split('@')[1] || ''
  if (
    BLOCKED_EMAIL_DOMAINS.has(domain) ||
    BLOCKED_EMAIL_TLDS.some((tld) => domain.endsWith(tld))
  ) {
    return 'disposable'
  }

  return null
}

/**
 * Validates owner or business display names and blocks obvious placeholder/mash values.
 */
export function validateSignupLabel(
  raw: string,
  minLength = 2,
): 'required' | 'fake' | null {
  const clean = String(raw || '').trim().replace(/\s+/g, ' ')
  if (!clean) return 'required'

  const noSpaces = clean.replace(/\s+/g, '')
  if (noSpaces.length < minLength) return 'fake'
  if (!/[a-zA-Z\u0600-\u06FF]/.test(clean)) return 'fake'

  const lowerClean = clean.toLowerCase()
  const lowerCompact = noSpaces.toLowerCase()

  if (EXACT_PLACEHOLDER_NAMES.has(lowerClean)) return 'fake'
  if (/(.)\1{3,}/i.test(lowerCompact)) return 'fake'
  if (new Set(lowerCompact).size < 2) return 'fake'
  if (KEYBOARD_MASH_SUBSTRINGS.some((mash) => lowerCompact.includes(mash))) {
    return 'fake'
  }

  return null
}
