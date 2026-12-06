// GET /api/admin/menu-images/items?userId=<restaurant owner id>
// بيرجع أصناف المطعم وحالة الصور، عشان صفحة الأدمن تعرضها.
// مكان الملف: server/api/admin/menu-images/items.get.ts

import { requireMenujetAdmin, menujetService } from '../../../utils/menujet'

export default defineEventHandler(async (event) => {
  await requireMenujetAdmin(event)
  const userId = String(getQuery(event).userId || '')
  if (!userId) throw createError({ statusCode: 400, statusMessage: 'userId مطلوب (id صاحب المطعم)' })

  const { data, error } = await menujetService()
    .from('menu_items')
    .select('id, name, category, image, available')
    .eq('user_id', userId)
    .order('id', { ascending: true })
  if (error) throw createError({ statusCode: 500, statusMessage: 'قراءة الأصناف فشلت: ' + error.message })

  const items = data || []
  return {
    total: items.length,
    withImage: items.filter((i) => i.image).length,
    withoutImage: items.filter((i) => !i.image).length,
    items,
  }
})
