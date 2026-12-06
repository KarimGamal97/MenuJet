// ضغط أي صورة لـ WebP بعرض 800px على المتصفح قبل الرفع
// مكان الملف: app/composables/useWebpCompress.ts

export function useWebpCompress() {
  async function compress(file: File, targetWidth = 800, maxBytes = 120 * 1024): Promise<Blob> {
    const bitmap = await createImageBitmap(file)
    const scale = Math.min(1, targetWidth / bitmap.width)
    const canvas = document.createElement('canvas')
    canvas.width = Math.round(bitmap.width * scale)
    canvas.height = Math.round(bitmap.height * scale)
    const ctx = canvas.getContext('2d')!
    ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height)

    let quality = 0.75
    let blob: Blob | null = null
    for (;;) {
      blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/webp', quality))
      if (!blob) throw new Error('المتصفح مش بيدعم WebP')
      if (blob.size <= maxBytes || quality <= 0.4) break
      quality = Math.max(0.4, quality - 0.1)
    }
    return blob
  }
  return { compress }
}
