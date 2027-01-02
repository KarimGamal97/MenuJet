// MenuJet: أدوات مشتركة لخط صور المنيو (سيرفر بس)
// مكان الملف: server/utils/menujet.ts

// ---------- إعدادات ----------
export function menujetBucket(): string {
  const cfg = useRuntimeConfig()
  return (cfg.menujetBucket as string) || 'menu-images'
}

// ---------- تطبيع الأسماء العربية ----------
const AR_DIACRITICS = /[\u064B-\u0652\u0670\u0640]/g
export function normAr(s = ''): string {
  return String(s)
    .normalize('NFKC')
    .replace(AR_DIACRITICS, '')
    .replace(/[أإآ]/g, 'ا')
    .replace(/[ىئ]/g, 'ي')
    .replace(/ؤ/g, 'و')
    .replace(/ة/g, 'ه')
    .replace(/\s+/g, ' ')
    .trim()
    .toLowerCase()
}
