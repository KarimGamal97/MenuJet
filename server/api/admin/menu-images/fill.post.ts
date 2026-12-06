// POST /api/admin/menu-images/fill
// بيعالج مجموعة صغيرة (chunk) من الأصناف من Pixabay ويرفعها بالنوع الصحيح.
// يدعم إرسال itemIds مباشرة (الأضمن) أو cursor بدون تخطي أي صنف.
//
// Body: {
//   userId: string                          (مطلوب) id صاحب المطعم
//   itemIds?: (string | number)[]           معرفات الأصناف المطلوب تعبئتها في هذه الدفعة
//   cursor?: string | number                آخر id اتعالج فعلياً (لو مش مبعوت itemIds)
//   limit?: number                          حجم الدفعة، الافتراضي 6
//   overrides?: Record<string, string>      كلمات بحث يدوية لأصناف معينة
//   usedPixabayIds?: number[]               صور Pixabay مستخدمة في الرن ده، عشان منكررش صورة
//   forceIds?: (string | number)[]          أصناف نعيد لها الصورة حتى لو عندها صورة
//   force?: boolean                         إعادة تعبئة حتى لو عنده صورة
// }

import { requireMenujetAdmin, menujetService, menujetConfig } from '../../../utils/menujet'
import { buildSearchKeywords } from '../../../utils/food-dict'
import { pixabaySearch, pixabayImageUrls, downloadImage, toWebp, PixabayRateLimitError } from '../../../utils/pixabay'

interface ReportRow {
  id: string | number
  name: string
  category: string
  status: 'updated' | 'skipped_has_image' | 'pixabay_empty' | 'error'
  weak: boolean
  keyword?: string
  keywordSource?: string
  url?: string
  credit?: string
  note?: string
}

export default defineEventHandler(async (event) => {
  await requireMenujetAdmin(event)
  const body = await readBody(event)
  const userId = String(body?.userId || '').trim()
  if (!userId) throw createError({ statusCode: 400, statusMessage: 'userId مطلوب' })

  const itemIdsMode = Array.isArray(body?.itemIds) && body.itemIds.length > 0
  const requestedIds = itemIdsMode ? body.itemIds.slice(0, 15) : []
  const cursor = body?.cursor
  const hasCursor = cursor !== null && cursor !== undefined && cursor !== '' && cursor !== 0 && cursor !== '0'
  const limit = Math.min(Math.max(Number(body?.limit || 6), 1), 15)
  const overrides: Record<string, string> = body?.overrides || {}
  const used = new Set<number>(Array.isArray(body?.usedPixabayIds) ? body.usedPixabayIds : [])
  const forceAll = body?.force === true
  const forceIds = new Set<string>(
    Array.isArray(body?.forceIds) ? body.forceIds.map((id: any) => String(id)) : [],
  )

  const supabase = menujetService()
  const { bucket } = menujetConfig()

  let query = supabase
    .from('menu_items')
    .select('id, name, category, image')
    .eq('user_id', userId)
    .order('id', { ascending: true })

  if (itemIdsMode) {
    query = query.in('id', requestedIds)
  } else {
    if (hasCursor) {
      query = query.gt('id', cursor)
    }
    query = query.limit(60)
  }

  const { data: rows, error } = await query
  if (error) throw createError({ statusCode: 500, statusMessage: 'قراءة الأصناف فشلت: ' + error.message })

  const items = rows || []
  const report: ReportRow[] = []
  let processed = 0
  let nextCursor: string | number = hasCursor ? cursor : 0
  let rateLimited = false

  for (const row of items) {
    if (processed >= limit || rateLimited) break

    const prevCursor = nextCursor
    nextCursor = row.id

    const hasImage = Boolean(row.image) && !forceAll && !forceIds.has(String(row.id))
    if (hasImage) continue
    processed++

    const base = { id: row.id, name: row.name, category: row.category }
    const { keywords, source } = buildSearchKeywords(row.name, row.category, overrides[String(row.id)])

    try {
      let picked: any = null
      let pickedKeyword = ''
      let keywordIndex = 0
      for (const [i, kw] of keywords.slice(0, 3).entries()) {
        const { hits } = await pixabaySearch(kw)
        const fresh = hits.filter((h) => !used.has(h.id))
        const pool = fresh.length ? fresh : hits
        const wide = pool.filter((h) => (h.imageWidth || 0) >= 800)
        picked = wide[0] || pool[0] || null
        if (picked) { pickedKeyword = kw; keywordIndex = i; break }
      }
      if (!picked) {
        report.push({ ...base, status: 'pixabay_empty', weak: true, keywordSource: source, note: 'مفيش نتيجة لـ: ' + keywords.join(' | ') })
        continue
      }
      used.add(picked.id)

      let buf: Buffer | null = null
      for (const u of pixabayImageUrls(picked)) {
        try { buf = await downloadImage(u); break } catch { /* نجرب اللينك اللي بعده */ }
      }
      if (!buf) {
        report.push({ ...base, status: 'error', weak: false, note: 'تنزيل الصورة فشل', keyword: pickedKeyword })
        continue
      }

      const out = await toWebp(buf)
      const key = `${userId}/${row.id}.${out.ext}`
      const up = await supabase.storage.from(bucket).upload(key, out.buffer, {
        contentType: out.contentType, upsert: true, cacheControl: '31536000',
      })
      if (up.error) {
        report.push({ ...base, status: 'error', weak: false, note: 'رفع الصورة فشل: ' + up.error.message })
        continue
      }
      const { data: pub } = supabase.storage.from(bucket).getPublicUrl(key)
      const finalUrl = `${pub.publicUrl}?v=${Date.now()}`
      const upd = await supabase.from('menu_items').update({ image: finalUrl }).eq('id', row.id)
      if (upd.error) {
        report.push({ ...base, status: 'error', weak: false, note: 'تحديث الصنف فشل: ' + upd.error.message })
        continue
      }

      // "weak" = الصورة غالبًا محتاجة مراجعة: fallback قسم/عام، أو مش أول كلمة، أو الصورة أصغر من 800
      const weak = (source !== 'dict' && source !== 'override') || keywordIndex > 0 || (picked.imageWidth || 0) < 800
      report.push({
        ...base, status: 'updated', weak,
        keyword: pickedKeyword, keywordSource: source,
        url: finalUrl,
        credit: 'Pixabay / ' + picked.user + ' - ' + picked.pageURL,
      })
    } catch (e: any) {
      if (e instanceof PixabayRateLimitError) {
        rateLimited = true
        nextCursor = prevCursor
        report.push({ ...base, status: 'error', weak: false, note: 'وقفنا على rate limit، الواجهة هتكمل بعد دقيقة' })
        continue
      }
      report.push({ ...base, status: 'error', weak: false, note: e?.statusMessage || e?.message || 'خطأ غير معروف' })
    }
  }

  const hitLimit = processed >= limit
  const done = itemIdsMode
    ? !rateLimited
    : (!rateLimited && !hitLimit && items.length < 60)

  return {
    report,
    nextCursor,
    done,
    rateLimited,
    usedPixabayIds: [...used],
  }
})
