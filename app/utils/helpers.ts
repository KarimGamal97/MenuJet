export const SUPPORT_WHATSAPP_NUMBER = '201132234124'
export const SUPPORT_WHATSAPP_DISPLAY = '01132234124'
export const RENEWAL_PAYMENT_PHONE = '01094123678'

export const PLAN_MONTHLY_EGP: Record<string, number> = {
  free: 0,
  basic: 250,
  pro: 500,
}

export const SOCIAL_LINKS = {
  facebook: 'https://www.facebook.com/profile.php?id=61594028551451',
  instagram: 'https://www.instagram.com/menujet_?knvt=MTdwa2JwbDBhdXU3dA%3D%3D',
} as const

/**
 * Normalizes Arabic/Persian numerals to ASCII digits and formats phone numbers
 * for WhatsApp wa.me links (auto-prefixing Egypt country code `2` on `01xxxxxxxxx`).
 */
function normalizeWhatsAppDigits(phone: string | number | null | undefined): string {
  const ascii = String(phone || '').replace(/[٠-٩۰-۹]/g, (d) => {
    const code = d.charCodeAt(0)
    return String(code >= 0x06f0 ? code - 0x06f0 : code - 0x0660)
  })
  let digits = ascii.replace(/\D/g, '')
  if (!digits) return ''

  if (digits.startsWith('00')) {
    digits = digits.slice(2)
  }
  if (/^0201[0125]\d{8}$/.test(digits)) {
    digits = digits.slice(1)
  } else if (/^01[0125]\d{8}$/.test(digits)) {
    digits = `2${digits}`
  }

  return digits
}

/**
 * Cleans a phone number and builds a valid WhatsApp (wa.me) URL.
 */
export function buildWhatsAppUrl(
  phone: string | number | null | undefined,
  message?: string
): string {
  const digits = normalizeWhatsAppDigits(phone)
  if (!digits) return ''
  return message
    ? `https://api.whatsapp.com/send?phone=${digits}&text=${encodeURIComponent(message)}`
    : `https://wa.me/${digits}`
}

/**
 * Returns the WhatsApp support URL using the centralized support number.
 */
export function getSupportWhatsAppUrl(message?: string): string {
  return buildWhatsAppUrl(SUPPORT_WHATSAPP_NUMBER, message)
}

/**
 * Resolves the active plan ID from various profile/plan shapes.
 */
export function resolvePlanId(
  profile: Record<string, any> | null | undefined
): string {
  if (!profile) return 'free'
  return (
    profile.plan?.id ||
    profile.plans?.id ||
    profile.plan_id ||
    profile.plan_type ||
    'free'
  )
}

/**
 * Parses timestamps across ISO, space-separated DB strings, and short offsets (+02).
 */
export function parseSubscriptionTimestamp(dateInput: unknown): number {
  if (!dateInput) return NaN
  let s = String(dateInput).trim()
  if (!s) return NaN
  if (s.includes(' ') && !s.includes('T')) {
    s = s.replace(' ', 'T')
  }
  s = s.replace(/([+-]\d{2})$/, '$1:00')
  const timestamp = new Date(s).getTime()
  if (!isNaN(timestamp)) return timestamp
  return new Date(String(dateInput)).getTime()
}

export interface ExactTimeRemaining {
  expired: boolean
  diffMs: number
  days: number
  hours: number
  minutes: number
}

/**
 * Returns an exact breakdown (days, hours, minutes) until an end timestamp using floor math.
 */
export function getExactSubscriptionRemaining(
  endDate: unknown,
  nowMs = Date.now(),
): ExactTimeRemaining | null {
  if (!endDate) return null
  const endMs = parseSubscriptionTimestamp(endDate)
  if (isNaN(endMs)) return null

  const diffMs = endMs - nowMs
  if (diffMs <= 0) {
    return { expired: true, diffMs: 0, days: 0, hours: 0, minutes: 0 }
  }

  return {
    expired: false,
    diffMs,
    days: Math.floor(diffMs / 86_400_000),
    hours: Math.floor((diffMs % 86_400_000) / 3_600_000),
    minutes: Math.floor((diffMs % 3_600_000) / 60_000),
  }
}

/**
 * Formats an exact remaining duration breakdown for badges (short) or messages (natural text).
 */
export function formatExactRemainingText(
  remaining: ExactTimeRemaining | null,
  locale = 'ar',
  short = true,
): string {
  if (!remaining) return ''
  if (remaining.expired) {
    return locale === 'ar' ? 'منتهي' : 'Expired'
  }

  const { days, hours, minutes } = remaining
  if (locale === 'ar') {
    if (short) {
      if (days >= 1) {
        const dayStr =
          days === 1 ? 'يوم' : days === 2 ? 'يومين' : days <= 10 ? `${days} أيام` : `${days} يوم`
        if (hours > 0) return `متبقي ${dayStr} و ${hours} س`
        if (days <= 2 && minutes > 0) return `متبقي ${dayStr} و ${minutes} د`
        return `متبقي ${dayStr}`
      }
      if (hours > 0) {
        return minutes > 0 ? `متبقي ${hours} س و ${minutes} د` : `متبقي ${hours} س`
      }
      return `متبقي ${Math.max(1, minutes)} د`
    }

    if (days >= 1) {
      const dayStr =
        days === 1 ? 'يوم' : days === 2 ? 'يومان' : days <= 10 ? `${days} أيام` : `${days} يوم`
      if (hours > 0) {
        const hourStr =
          hours === 1
            ? 'ساعة'
            : hours === 2
              ? 'ساعتان'
              : hours <= 10
                ? `${hours} ساعات`
                : `${hours} ساعة`
        return `${dayStr} و ${hourStr}`
      }
      if (days <= 2 && minutes > 0) {
        return `${dayStr} و ${minutes} دقيقة`
      }
      return days === 1 ? 'يوم واحد' : dayStr
    }
    if (hours > 0) {
      const hourStr =
        hours === 1
          ? 'ساعة واحدة'
          : hours === 2
            ? 'ساعتان'
            : hours <= 10
              ? `${hours} ساعات`
              : `${hours} ساعة`
      return minutes > 0 ? `${hourStr} و ${minutes} دقيقة` : hourStr
    }
    return `${Math.max(1, minutes)} دقيقة`
  }

  if (short) {
    if (days >= 1) {
      return hours > 0 ? `${days}d ${hours}h left` : `${days}d left`
    }
    if (hours > 0) {
      return minutes > 0 ? `${hours}h ${minutes}m left` : `${hours}h left`
    }
    return `${Math.max(1, minutes)}m left`
  }

  if (days >= 1) {
    const dPart = `${days} ${days === 1 ? 'day' : 'days'}`
    return hours > 0 ? `${dPart} and ${hours} ${hours === 1 ? 'hour' : 'hours'}` : dPart
  }
  if (hours > 0) {
    const hPart = `${hours} ${hours === 1 ? 'hour' : 'hours'}`
    return minutes > 0 ? `${hPart} and ${minutes}m` : hPart
  }
  return `${Math.max(1, minutes)} minutes`
}

/**
 * Checks whether a restaurant/profile subscription has expired.
 */
export function isSubscriptionExpiredCheck(
  profile: Record<string, any> | null | undefined
): boolean {
  if (!profile) return false

  const status = String(profile.subscription_status || '').toLowerCase()
  if (status === 'expired' || status === 'inactive' || status === 'cancelled') {
    return true
  }

  const endDate =
    profile.subscription_end_date ||
    profile.subscription_ends_at ||
    profile.trial_end_date ||
    profile.trial_ends_at ||
    profile.trial_end ||
    profile.expires_at ||
    profile.end_date

  if (!endDate) return false

  const timestamp = parseSubscriptionTimestamp(endDate)
  return !isNaN(timestamp) && timestamp < Date.now()
}

/**
 * Checks whether a restaurant/profile is currently in an active (non-expired) free trial.
 */
export function isActiveTrialCheck(
  profile: Record<string, any> | null | undefined
): boolean {
  if (!profile) return false
  const status = String(profile.subscription_status || '').toLowerCase()
  return status === 'trial' && !isSubscriptionExpiredCheck(profile)
}

/**
 * Checks whether a role belongs to the platform owner.
 */
export function isPlatformOwnerRole(role?: string | null): boolean {
  return role === 'super_admin'
}

/**
 * Checks whether a role can manage a restaurant (owner or platform owner).
 */
export function canManageRestaurantRole(role?: string | null): boolean {
  return role === 'admin' || role === 'super_admin'
}

/**
 * Formats an order number with at least 2 digits (e.g. 1 -> 01, 100 -> 100).
 */
export function formatOrderNumber(num: string | number | null | undefined): string {
  return String(num ?? '').padStart(2, '0')
}

/**
 * Extracts a direct ipn.eg payment link (when configured as a link) and a clean
 * `@instapay` display handle from a saved InstaPay account string.
 */
export function resolveInstapayAccount(raw: string | null | undefined): {
  directUrl: string
  displayValue: string
} {
  const val = String(raw || '').trim()
  if (!val) return { directUrl: '', displayValue: '' }

  let directUrl = ''
  if (/^https?:\/\//i.test(val)) {
    directUrl = val
  } else if (/^(www\.)?ipn\.eg\//i.test(val)) {
    directUrl = `https://${val}`
  }

  const match = val.match(/ipn\.eg\/[a-z]+\/([^/?#]+)\/instapay/i)
  const displayValue = match?.[1] ? `${match[1]}@instapay` : val

  return { directUrl, displayValue }
}
