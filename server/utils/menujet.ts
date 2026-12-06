// MenuJet: أدوات مشتركة لخط صور المنيو (سيرفر بس)
// مكان الملف: server/utils/menujet.ts

import { createClient, type SupabaseClient } from '@supabase/supabase-js'

// ---------- إعدادات ----------
export function menujetConfig() {
  const cfg = useRuntimeConfig()
  const serviceKey = cfg.menujetServiceRoleKey || cfg.supabaseServiceRoleKey
  const url = cfg.public.supabaseUrl as string
  if (!url || !serviceKey) {
    throw createError({ statusCode: 500, statusMessage: 'إعدادات الخادم غير مكتملة' })
  }
  return {
    url,
    serviceKey,
    bucket: (cfg.menujetBucket as string) || 'menu-images',
    adminIds: String(cfg.menujetAdminIds || '').split(',').map((s) => s.trim()).filter(Boolean),
  }
}

let _client: SupabaseClient | null = null
export function menujetService(): SupabaseClient {
  if (_client) return _client
  const { url, serviceKey } = menujetConfig()
  _client = createClient(url, serviceKey, { auth: { persistSession: false } })
  return _client
}

// ---------- حماية الأدمن ----------
// الواجهة بتبعت توكن المستخدم في هيدر Authorization، وبنتأكد إنه ضمن قائمة الأدمن.
export async function requireMenujetAdmin(event: any) {
  const { adminIds } = menujetConfig()
  if (!adminIds.length) {
    throw createError({ statusCode: 500, statusMessage: 'صلاحيات الإدارة غير مفعّلة على الخادم' })
  }
  const auth = getRequestHeader(event, 'authorization') || ''
  const token = auth.replace(/^Bearer\s+/i, '')
  if (!token) throw createError({ statusCode: 401, statusMessage: 'سجل دخول الأول' })
  const { data, error } = await menujetService().auth.getUser(token)
  if (error || !data.user) throw createError({ statusCode: 401, statusMessage: 'التوكن مش صالح' })
  if (!adminIds.includes(data.user.id)) {
    throw createError({ statusCode: 403, statusMessage: 'الصفحة دي للأدمن بس' })
  }
  return data.user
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
