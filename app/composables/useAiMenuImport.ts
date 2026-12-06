export interface EditableScannedItem {
  uid: string
  selected: boolean
  isDuplicate: boolean
  name: string
  category: string
  price: number
  prices: Record<string, number>
  description: string
  available: boolean
}

export interface SelectedMenuFile {
  file: File
  previewUrl: string
}

const ALLOWED_TYPES = new Set([
  'image/jpeg',
  'image/jpg',
  'image/png',
  'image/webp',
])

const MAX_FILES = 3

export function useAiMenuImport() {
  const { t } = useI18n()
  const { $toast } = useNuxtApp()

  const files = ref<SelectedMenuFile[]>([])
  const step = ref<'upload' | 'review'>('upload')
  const scanning = ref(false)
  const saving = ref(false)
  const errorMsg = ref('')
  const scannedItems = ref<EditableScannedItem[]>([])

  const selectedItems = computed(() =>
    scannedItems.value.filter((row) => row.selected && row.name.trim().length > 0),
  )

  const uniqueCategories = computed(() => {
    const set = new Set<string>()
    for (const row of selectedItems.value) {
      const cat = row.category.trim()
      if (cat) set.add(cat)
    }
    return Array.from(set)
  })

  const nonDuplicateItems = computed(() =>
    scannedItems.value.filter((row) => !row.isDuplicate),
  )

  const duplicateCount = computed(
    () => scannedItems.value.filter((row) => row.isDuplicate).length,
  )

  const allSelected = computed(
    () =>
      nonDuplicateItems.value.length > 0 &&
      nonDuplicateItems.value.every((row) => row.selected),
  )

  function extractErrMsg(err: unknown, fallbackKey: string): string {
    const e = err as {
      data?: { message?: string; statusMessage?: string }
      statusMessage?: string
      message?: string
    }
    return e?.data?.message || e?.data?.statusMessage || e?.statusMessage || t(fallbackKey)
  }

  async function encodeBitmapJpeg(
    bitmap: ImageBitmap,
    maxDimension: number,
    quality: number,
  ): Promise<Blob | null> {
    const scale = Math.min(1, maxDimension / Math.max(bitmap.width, bitmap.height))
    const width = Math.max(1, Math.round(bitmap.width * scale))
    const height = Math.max(1, Math.round(bitmap.height * scale))
    const canvas = document.createElement('canvas')
    canvas.width = width
    canvas.height = height
    const ctx = canvas.getContext('2d')
    if (!ctx) return null
    ctx.drawImage(bitmap, 0, 0, width, height)
    return await new Promise<Blob | null>((resolve) => {
      canvas.toBlob((res) => resolve(res), 'image/jpeg', quality)
    })
  }

  async function compressForScan(
    file: File,
    maxDimension = 1600,
    maxBytes = 1.1 * 1024 * 1024,
  ): Promise<Blob> {
    if (typeof window === 'undefined') return file
    try {
      const bitmap = await createImageBitmap(file)
      try {
        const largestSide = Math.max(bitmap.width, bitmap.height)
        if (largestSide <= maxDimension && file.size <= Math.min(700 * 1024, maxBytes)) {
          return file
        }

        let smallestBlob: Blob | null = null
        const attempts: Array<[number, number]> = [
          [maxDimension, 0.85],
          [maxDimension, 0.72],
          [maxDimension, 0.6],
          [maxDimension, 0.5],
          [1200, 0.7],
          [1200, 0.55],
        ]

        for (const [dim, quality] of attempts) {
          const blob = await encodeBitmapJpeg(bitmap, dim, quality)
          if (!blob || blob.size === 0) continue
          if (!smallestBlob || blob.size < smallestBlob.size) {
            smallestBlob = blob
          }
          if (blob.size <= maxBytes) return blob
        }

        return smallestBlob || file
      } finally {
        bitmap.close()
      }
    } catch {
      return file
    }
  }

  function addFiles(fileList: FileList | File[] | null) {
    if (!fileList) return
    errorMsg.value = ''
    const incoming = Array.from(fileList)

    for (const file of incoming) {
      if (files.value.length >= MAX_FILES) {
        errorMsg.value = t('ai_import.error_max_files')
        break
      }
      if (!file.type || !ALLOWED_TYPES.has(file.type.toLowerCase())) {
        errorMsg.value = t('ai_import.error_invalid_type')
        continue
      }
      files.value.push({
        file,
        previewUrl: URL.createObjectURL(file),
      })
    }
  }

  function removeFile(index: number) {
    const target = files.value[index]
    if (target) {
      URL.revokeObjectURL(target.previewUrl)
      files.value.splice(index, 1)
    }
    errorMsg.value = ''
  }

  function clearFiles() {
    for (const entry of files.value) {
      URL.revokeObjectURL(entry.previewUrl)
    }
    files.value = []
  }

  function toggleAll(checked: boolean) {
    for (const row of scannedItems.value) {
      if (!row.isDuplicate) row.selected = checked
    }
  }

  function removeRow(uid: string) {
    scannedItems.value = scannedItems.value.filter((row) => row.uid !== uid)
  }

  function updateRowSizePrice(row: EditableScannedItem, sizeKey: string, rawValue: string) {
    const parsed = Number(rawValue)
    const val = Number.isFinite(parsed) && parsed > 0 ? Math.round(parsed * 100) / 100 : 0
    row.prices = { ...row.prices, [sizeKey]: val }
    const positives = Object.values(row.prices).filter((v) => v > 0)
    row.price = positives.length > 0 ? Math.min(...positives) : 0
    row.available = row.price > 0
  }

  async function scanImages() {
    if (files.value.length === 0) {
      errorMsg.value = t('ai_import.error_no_files')
      return
    }

    scanning.value = true
    errorMsg.value = ''
    try {
      const form = new FormData()
      let totalBytes = 0
      for (let i = 0; i < files.value.length; i++) {
        const entry = files.value[i]!
        const compressed = await compressForScan(entry.file)
        totalBytes += compressed.size
        form.append('files', compressed, `menu-${i + 1}.jpg`)
      }

      if (totalBytes > 4 * 1024 * 1024) {
        errorMsg.value = t('ai_import.error_payload_too_large')
        return
      }

      const res = await $fetch<{
        categories?: string[]
        items?: Array<{
          name: string
          category: string
          price: number
          prices?: Record<string, number>
          description?: string
          available?: boolean
          isDuplicate?: boolean
        }>
      }>('/api/admin/menu/scan-image', {
        method: 'POST',
        body: form,
      })

      const rows = Array.isArray(res.items) ? res.items : []
      scannedItems.value = rows.map((item, index) => {
        const prices =
          item.prices && Object.keys(item.prices).length > 0
            ? { ...item.prices }
            : { fixed: Number(item.price) || 0 }
        const isDuplicate = Boolean(item.isDuplicate)
        return {
          uid: `ai-${Date.now()}-${index}`,
          selected: !isDuplicate,
          isDuplicate,
          name: String(item.name || ''),
          category: String(item.category || ''),
          price: Number(item.price) || 0,
          prices,
          description: String(item.description || ''),
          available: item.available !== false && (Number(item.price) || 0) > 0,
        }
      })

      step.value = 'review'
    } catch (e) {
      errorMsg.value = extractErrMsg(e, 'ai_import.error_scan_failed')
    } finally {
      scanning.value = false
    }
  }

  async function saveSelected(): Promise<boolean> {
    if (selectedItems.value.length === 0) return false
    saving.value = true
    errorMsg.value = ''
    try {
      const res = await $fetch<{ insertedCount: number; skippedCount?: number }>('/api/admin/menu/import-scanned', {
        method: 'POST',
        body: {
          items: selectedItems.value.map((row) => ({
            name: row.name.trim(),
            category: row.category.trim(),
            price: row.price,
            prices: row.prices,
            description: row.description.trim(),
            available: row.available,
          })),
        },
      })

      const skipped = res.skippedCount || 0
      if (res.insertedCount === 0 && skipped > 0) {
        $toast.info(t('ai_import.all_duplicates_skipped'))
      } else if (skipped > 0) {
        $toast.success(
          t('ai_import.success_imported_with_skipped', {
            count: res.insertedCount,
            skipped,
          }),
        )
      } else {
        $toast.success(t('ai_import.success_imported', { count: res.insertedCount }))
      }
      return true
    } catch (e) {
      errorMsg.value = extractErrMsg(e, 'ai_import.error_save_failed')
      return false
    } finally {
      saving.value = false
    }
  }

  function reset() {
    clearFiles()
    step.value = 'upload'
    scanning.value = false
    saving.value = false
    errorMsg.value = ''
    scannedItems.value = []
  }

  onBeforeUnmount(() => {
    clearFiles()
  })

  return {
    files,
    step,
    scanning,
    saving,
    errorMsg,
    scannedItems,
    selectedItems,
    uniqueCategories,
    duplicateCount,
    allSelected,
    addFiles,
    removeFile,
    toggleAll,
    removeRow,
    updateRowSizePrice,
    scanImages,
    saveSelected,
    reset,
  }
}
