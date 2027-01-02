// GET /api/admin/menu-images/restaurants
// بيرجع قائمة المطاعم مع عدد الأصناف والصور الناقصة للاختيار المباشر من غير نسخ UUID
// مكان الملف: server/api/admin/menu-images/restaurants.get.ts

import { requirePlatformOwner } from '../../../utils/auth'

export default defineEventHandler(async (event) => {
  const { adminClient } = await requirePlatformOwner(event)

  const { data: profiles, error } = await adminClient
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
    const PAGE_SIZE = 1000
    for (let from = 0; ; from += PAGE_SIZE) {
      const { data: items, error: itemsErr } = await adminClient
        .from('menu_items')
        .select('user_id, image')
        .in('user_id', ownerIds)
        .order('id', { ascending: true })
        .range(from, from + PAGE_SIZE - 1)

      if (itemsErr) {
        throw createError({ statusCode: 500, statusMessage: 'قراءة الأصناف فشلت: ' + itemsErr.message })
      }

      const batch = items || []
      for (const item of batch) {
        const uid = String(item.user_id || '')
        if (!uid) continue
        const current = counts.get(uid) || { total: 0, withImage: 0 }
        current.total += 1
        if (item.image) current.withImage += 1
        counts.set(uid, current)
      }

      if (batch.length < PAGE_SIZE) break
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
