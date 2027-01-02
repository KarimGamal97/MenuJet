// POST /api/admin/menu-images/upload (multipart/form-data)
// رفع صورة حقيقية لصنف واحد، أو مجموعة أصناف محددة (itemIds)، أو قسم كامل (userId + category).
// الحقول: file (الصورة), itemId?, itemIds? (JSON array), userId?, category?, onlyMissing? ('true' | 'false')

import { requirePlatformOwner } from '../../../utils/auth'
import { menujetBucket } from '../../../utils/menujet'
import { toWebp } from '../../../utils/pixabay'

export default defineEventHandler(async (event) => {
  const { adminClient } = await requirePlatformOwner(event)
  const form = await readMultipartFormData(event)
  const file = form?.find((f) => f.name === 'file')
  const rawItemId = form?.find((f) => f.name === 'itemId')?.data?.toString().trim() || ''
  const rawItemIds = form?.find((f) => f.name === 'itemIds')?.data?.toString().trim() || ''
  const userId = form?.find((f) => f.name === 'userId')?.data?.toString().trim() || ''
  const category = form?.find((f) => f.name === 'category')?.data?.toString().trim() || ''
  const onlyMissing = form?.find((f) => f.name === 'onlyMissing')?.data?.toString().trim() === 'true'

  if (!file?.data) {
    throw createError({ statusCode: 400, statusMessage: 'محتاج ملف الصورة (file)' })
  }
  if (file.data.length > 8 * 1024 * 1024) {
    throw createError({ statusCode: 413, statusMessage: 'الصورة أكبر من 8 ميجا' })
  }

  let parsedItemIds: (string | number)[] = []
  if (rawItemIds) {
    try {
      const arr = JSON.parse(rawItemIds)
      if (Array.isArray(arr)) {
        parsedItemIds = arr.filter((id) => id !== null && id !== undefined && String(id).trim() !== '')
      }
    } catch {
      throw createError({ statusCode: 400, statusMessage: 'قائمة الأصناف (itemIds) غير صالحة' })
    }
  }

  if (!rawItemId && parsedItemIds.length === 0 && !(userId && category)) {
    throw createError({ statusCode: 400, statusMessage: 'محتاج itemId أو itemIds أو (userId و category)' })
  }

  const bucket = menujetBucket()

  let targetUserId = userId
  let targetIds: (string | number)[] = []

  if (parsedItemIds.length > 0) {
    let q = adminClient.from('menu_items').select('id, user_id').in('id', parsedItemIds)
    if (userId) q = q.eq('user_id', userId)
    const { data, error } = await q
    if (error) throw createError({ statusCode: 500, statusMessage: 'قراءة الأصناف فشلت: ' + error.message })
    const rows = data || []
    if (rows.length > 0) {
      targetUserId = targetUserId || String(rows[0].user_id)
      targetIds = rows.map((r: any) => r.id)
    }
  } else if (userId && category) {
    const { data, error } = await adminClient
      .from('menu_items')
      .select('id, user_id, image')
      .eq('user_id', userId)
      .eq('category', category)
    if (error) throw createError({ statusCode: 500, statusMessage: 'قراءة القسم فشلت: ' + error.message })
    const rows = (data || []).filter((r: any) => (onlyMissing ? !r.image : true))
    targetIds = rows.map((r: any) => r.id)
  } else if (rawItemId) {
    const { data: item, error: itemErr } = await adminClient
      .from('menu_items')
      .select('id, user_id')
      .eq('id', rawItemId)
      .single()
    if (itemErr || !item) throw createError({ statusCode: 404, statusMessage: 'الصنف مش موجود' })
    targetUserId = String(item.user_id)
    targetIds = [item.id]
  }

  if (targetIds.length === 0 || !targetUserId) {
    throw createError({ statusCode: 404, statusMessage: 'مفيش أصناف مطابقة للتحديث' })
  }

  const out = await toWebp(Buffer.from(file.data))
  const key = targetIds.length === 1
    ? `${targetUserId}/${targetIds[0]}.${out.ext}`
    : `${targetUserId}/group-${Date.now()}.${out.ext}`

  const up = await adminClient.storage.from(bucket).upload(key, out.buffer, {
    contentType: out.contentType, upsert: true, cacheControl: '31536000',
  })
  if (up.error) throw createError({ statusCode: 500, statusMessage: 'رفع الصورة فشل: ' + up.error.message })

  const { data: pub } = adminClient.storage.from(bucket).getPublicUrl(key)
  const finalUrl = `${pub.publicUrl}?v=${Date.now()}`

  const upd = await adminClient
    .from('menu_items')
    .update({ image: finalUrl })
    .in('id', targetIds)

  if (upd.error) throw createError({ statusCode: 500, statusMessage: 'تحديث الأصناف فشل: ' + upd.error.message })

  return {
    url: finalUrl,
    updatedIds: targetIds,
    updatedCount: targetIds.length,
    bytes: out.buffer.length,
  }
})
