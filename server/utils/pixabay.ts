// Pixabay من السيرفر: rate limiter + كاش 24 ساعة + تنزيل الصورة
// مكان الملف: server/utils/pixabay.ts

export interface PixabayHit {
  id: number
  pageURL: string
  tags: string
  webformatURL: string
  webformatWidth: number
  webformatHeight: number
  imageWidth: number
  imageHeight: number
  user: string
}

// كاش في الذاكرة (بيريح مع ريستارت السيرفر). شروط Pixabay: كاش الردود لحد 24 ساعة،
// وممنوع hotlinking للصور، فبننزّلها وبنرفعها على الـ Storage بتاعنا.
const CACHE_TTL = 24 * 3600 * 1000
const responseCache = new Map<string, { at: number; hits: PixabayHit[] }>()

// الحد: 100 طلب / 60 ثانية لكل مفتاح. بنخلي بين كل طلب والتاني 700ms على الأقل.
let nextAt = 0
let blockedUntil = 0
let chain: Promise<unknown> = Promise.resolve()

function takeSlot(): Promise<void> {
  const run = chain.then(async () => {
    const wait = Math.max(nextAt - Date.now(), blockedUntil - Date.now(), 0)
    if (wait > 0) await new Promise((r) => setTimeout(r, wait))
    nextAt = Date.now() + 700
  })
  chain = run.catch(() => {})
  return run
}

export class PixabayRateLimitError extends Error {
  constructor(public retryAfterSeconds: number) {
    super('PIXABAY_RATE_LIMIT')
  }
}

const BANNED_NON_FOOD_TAG_RE = /\b(bird|birds|duck|ducks|goose|geese|duckling|wildlife|animal|animals|statue|pharaoh|pyramid|monument|temple|ruins|cat|dog|horse|insect|flower|landscape|building|portrait|sculpture)\b/i

function isLikelyFoodHit(hit: PixabayHit): boolean {
  return !BANNED_NON_FOOD_TAG_RE.test(String(hit.tags || '').toLowerCase())
}

export async function pixabaySearch(query: string): Promise<{ hits: PixabayHit[]; cached: boolean }> {
  const cfg = useRuntimeConfig()
  const apiKey = cfg.pixabayApiKey as string
  if (!apiKey) throw createError({ statusCode: 500, statusMessage: 'خدمة البحث عن الصور غير مفعّلة حالياً' })

  const q = String(query).slice(0, 100)
  const cacheKey = 'v2:' + q
  const cached = responseCache.get(cacheKey)
  if (cached && Date.now() - cached.at < CACHE_TTL) return { hits: cached.hits, cached: true }

  const url = new URL('https://pixabay.com/api/')
  url.searchParams.set('key', apiKey)
  url.searchParams.set('q', q)
  url.searchParams.set('category', 'food')
  url.searchParams.set('image_type', 'photo')
  url.searchParams.set('orientation', 'horizontal')
  url.searchParams.set('order', 'popular')
  url.searchParams.set('lang', 'en')
  url.searchParams.set('per_page', '20')
  url.searchParams.set('safesearch', 'true')
  url.searchParams.set('page', '1')

  for (let attempt = 0; attempt <= 3; attempt++) {
    await takeSlot()
    const res = await fetch(url, { headers: { 'User-Agent': 'MenuJet/1.0 (getmenujet.com)', Accept: 'application/json' } })
    const remaining = Number(res.headers.get('x-ratelimit-remaining'))
    const resetSeconds = Number(res.headers.get('x-ratelimit-reset'))
    if (Number.isFinite(remaining) && remaining <= 2) {
      blockedUntil = Date.now() + (Number.isFinite(resetSeconds) ? resetSeconds : 60) * 1000
    }
    if (res.status === 429) {
      const wait = (Number.isFinite(resetSeconds) ? resetSeconds : 60) + 1
      blockedUntil = Date.now() + wait * 1000
      if (attempt < 3) continue
      throw new PixabayRateLimitError(wait)
    }
    if (res.status === 401 || res.status === 403) {
      throw createError({ statusCode: 500, statusMessage: 'مفتاح Pixabay غلط أو ناقص' })
    }
    if (!res.ok) throw createError({ statusCode: 502, statusMessage: 'Pixabay رجع ' + res.status })

    const json = (await res.json()) as { hits?: PixabayHit[] }
    const hits = (json.hits || []).filter(isLikelyFoodHit)
    responseCache.set(cacheKey, { at: Date.now(), hits })
    return { hits, cached: false }
  }
  throw new PixabayRateLimitError(60)
}

// Pixabay بيسمح بمقاسات webformat: _180/_340/_640/_960. بنفضّل _960 لو الأصل كبير.
export function pixabayImageUrls(hit: PixabayHit, targetWidth = 800): string[] {
  const urls: string[] = []
  const wf = hit.webformatURL || ''
  if (wf && (hit.imageWidth || 0) >= targetWidth) urls.push(wf.replace('_640', '_960'))
  if (wf) urls.push(wf)
  return [...new Set(urls)]
}

export async function downloadImage(url: string): Promise<Buffer> {
  const res = await fetch(url, { headers: { 'User-Agent': 'MenuJet/1.0 (getmenujet.com)' } })
  if (!res.ok) throw new Error('DOWNLOAD_' + res.status)
  return Buffer.from(await res.arrayBuffer())
}

function detectImageFormat(buf: Buffer): { ext: 'webp' | 'png' | 'jpg'; contentType: string } {
  if (
    buf.length >= 12 &&
    buf[0] === 0x52 && buf[1] === 0x49 && buf[2] === 0x46 && buf[3] === 0x46 &&
    buf[8] === 0x57 && buf[9] === 0x45 && buf[10] === 0x42 && buf[11] === 0x50
  ) {
    return { ext: 'webp', contentType: 'image/webp' }
  }
  if (buf.length >= 4 && buf[0] === 0x89 && buf[1] === 0x50 && buf[2] === 0x4E && buf[3] === 0x47) {
    return { ext: 'png', contentType: 'image/png' }
  }
  return { ext: 'jpg', contentType: 'image/jpeg' }
}

// ضغط WebP بـ sharp لو متثبت (npm i sharp). لو مش موجود بيرفع الصورة زي ما هي بنوعها الحقيقي.
export async function toWebp(
  buf: Buffer,
  targetWidth = 800,
  quality = 75,
  maxBytes = 120 * 1024,
): Promise<{ buffer: Buffer; width: number; height: number; ext: string; contentType: string }> {
  let sharp: any
  try {
    sharp = (await import('sharp')).default
  } catch {
    const fmt = detectImageFormat(buf)
    return { buffer: buf, width: 0, height: 0, ...fmt }
  }
  let q = quality
  let out: Buffer
  for (;;) {
    out = await sharp(buf).rotate().resize({ width: targetWidth, withoutEnlargement: true }).webp({ quality: q, effort: 4 }).toBuffer()
    if (out.length <= maxBytes || q <= 45) break
    q = Math.max(45, q - 10)
  }
  const meta = await sharp(out).metadata()
  return { buffer: out, width: meta.width || 0, height: meta.height || 0, ext: 'webp', contentType: 'image/webp' }
}

interface StorageBucketLike {
  upload: (
    path: string,
    fileBody: Buffer,
    options: { contentType: string; upsert: boolean; cacheControl: string },
  ) => Promise<{ error: { message: string } | null }>
  getPublicUrl: (path: string) => { data: { publicUrl: string } }
}

interface StorageClientLike {
  storage: {
    from: (bucket: string) => StorageBucketLike
  }
}

export type PickAndUploadResult =
  | {
      ok: true
      url: string
      picked: PixabayHit
      pickedKeyword: string
      keywordIndex: number
    }
  | {
      ok: false
      reason: 'pixabay_empty'
    }
  | {
      ok: false
      reason: 'download_failed'
      pickedKeyword: string
    }
  | {
      ok: false
      reason: 'upload_failed'
      pickedKeyword: string
      errorMessage: string
    }

export async function pickAndUploadPixabayImage(options: {
  keywords: string[]
  usedPixabayIds: Set<number>
  storageClient: StorageClientLike
  bucket: string
  buildStoragePath: (ext: string) => string
}): Promise<PickAndUploadResult> {
  const { keywords, usedPixabayIds, storageClient, bucket, buildStoragePath } = options

  let picked: PixabayHit | null = null
  let pickedKeyword = ''
  let keywordIndex = 0
  for (const [i, kw] of keywords.slice(0, 3).entries()) {
    const { hits } = await pixabaySearch(kw)
    const fresh = hits.filter((h) => !usedPixabayIds.has(h.id))
    const pool = fresh.length > 0 ? fresh : hits
    const wide = pool.filter((h) => (h.imageWidth || 0) >= 800)
    picked = wide[0] || pool[0] || null
    if (picked) {
      pickedKeyword = kw
      keywordIndex = i
      break
    }
  }

  if (!picked) {
    return { ok: false, reason: 'pixabay_empty' }
  }

  usedPixabayIds.add(picked.id)

  let buf: Buffer | null = null
  for (const imgUrl of pixabayImageUrls(picked)) {
    try {
      buf = await downloadImage(imgUrl)
      break
    } catch {
      // Try next image URL
    }
  }

  if (!buf) {
    return { ok: false, reason: 'download_failed', pickedKeyword }
  }

  const out = await toWebp(buf)
  const storagePath = buildStoragePath(out.ext)
  const uploadRes = await storageClient.storage
    .from(bucket)
    .upload(storagePath, out.buffer, {
      contentType: out.contentType,
      upsert: true,
      cacheControl: '31536000',
    })

  if (uploadRes.error) {
    return {
      ok: false,
      reason: 'upload_failed',
      pickedKeyword,
      errorMessage: uploadRes.error.message,
    }
  }

  const { data: pub } = storageClient.storage
    .from(bucket)
    .getPublicUrl(storagePath)
  const finalUrl = `${pub.publicUrl}?v=${Date.now()}`

  return {
    ok: true,
    url: finalUrl,
    picked,
    pickedKeyword,
    keywordIndex,
  }
}
