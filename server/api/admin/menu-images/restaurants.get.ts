// GET /api/admin/menu-images/restaurants
// بيرجع قائمة المطاعم مع عدد الأصناف والصور الناقصة للاختيار المباشر من غير نسخ UUID
// مكان الملف: server/api/admin/menu-images/restaurants.get.ts

import { requireMenujetAdmin, menujetService } from '../../../utils/menujet'

export default defineEventHandler(async (event) => {
  await requireMenujetAdmin(event)
  const supabase = menujetService()

  const { data: profiles, error } = await supabase
    .from('profiles')
    .select('id, user_id, business_name, business_name_ar, business_name_en, full_name, slug, created_at')
    .is('owner_id', null)
    .neq('role', 'super_admin')
    .order('created_at', { ascending: false })

  if (error) {
    throw createError({ statusCode: 500, statusMessage: 'قراءة المطاعم فشلت: ' + error.message })
  }

  const rows = (profiles || []).filter((p: any) => Boolean(p.user_id))
  const ownerIds = rows.map((p: any) => p.user_id)

  const counts = new Map<string, { total: number; withImage: number }>()
  if (ownerIds.length > 0) {
    const { data: items, error: itemsErr } = await supabase
      .from('menu_items')
      .select('user_id, image')
      .in('user_id', ownerIds)

    if (itemsErr) {
      throw createError({ statusCode: 500, statusMessage: 'قراءة الأصناف فشلت: ' + itemsErr.message })
    }

    for (const item of items || []) {
      const uid = String(item.user_id || '')
      if (!uid) continue
      const current = counts.get(uid) || { total: 0, withImage: 0 }
      current.total += 1
      if (item.image) current.withImage += 1
      counts.set(uid, current)
    }
  }

  const restaurants = rows
    .map((p: any) => {
      const stat = counts.get(p.user_id) || { total: 0, withImage: 0 }
      const withoutImage = Math.max(0, stat.total - stat.withImage)
      const name = String(p.business_name_ar || p.business_name || p.business_name_en || p.full_name || p.slug || p.user_id)
      return {
        userId: String(p.user_id),
        name,
        slug: String(p.slug || ''),
        total: stat.total,
        withImage: stat.withImage,
        withoutImage,
      }
    })
    .sort((a, b) => (b.withoutImage - a.withoutImage) || (b.total - a.total))

  return { restaurants }
})
