export interface RestaurantOption {
  userId: string
  name: string
  slug: string
  total: number
  withImage: number
  withoutImage: number
}

export interface MenuImageItem {
  id: string | number
  name: string
  category: string
  image: string | null
  available?: boolean
}

export interface CategorySummary {
  name: string
  total: number
  missing: number
}

export interface MenuImageReportRow {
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

export interface MenuImagesStats {
  total: number
  withImage: number
  withoutImage: number
}

export function useAdminMenuImages() {
  const { t } = useI18n()
  const supabase = useSupabaseClient()
  const { compress } = useWebpCompress()

  const restaurants = ref<RestaurantOption[]>([])
  const loadingRestaurants = ref(false)
  const manualMode = ref(false)
  const restaurantId = ref('')

  const loadingItems = ref(false)
  const items = ref<MenuImageItem[]>([])
  const stats = ref<MenuImagesStats>({ total: 0, withImage: 0, withoutImage: 0 })

  const activeFilter = ref('all') // 'all' | 'missing' | 'cat:<name>'
  const searchQuery = ref('')
  const selectedIds = ref<(string | number)[]>([])
  const onlyMissingForCategory = ref(false)

  const overrides = ref<Record<string, string>>({})
  const report = ref<MenuImageReportRow[]>([])
  const usedPixabayIds = ref<number[]>([])

  const running = ref(false)
  const stopRequested = ref(false)
  const fillProgress = ref({ done: 0, total: 0 })
  const runningSingleId = ref<string | number | null>(null)
  const uploadingFor = ref<string | number | 'bulk' | null>(null)

  const errorMsg = ref('')
  const isAuthError = ref(false)
  const statusMsg = ref('')

  async function authHeaders() {
    const { data } = await supabase.auth.getSession()
    return { Authorization: 'Bearer ' + (data.session?.access_token || '') }
  }

  function extractErrText(err: unknown): { message: string; isAuth: boolean } {
    const e = err as {
      statusCode?: number
      status?: number
      response?: { status?: number }
      data?: { statusCode?: number; statusMessage?: string; message?: string }
      statusMessage?: string
      message?: string
    }
    const status = e?.statusCode || e?.status || e?.response?.status || e?.data?.statusCode
    const message = e?.data?.statusMessage || e?.data?.message || e?.statusMessage || e?.message || t('admin_menu_images.unexpected_error')
    return {
      message,
      isAuth: status === 401 || status === 403,
    }
  }

  function clearError() {
    errorMsg.value = ''
    isAuthError.value = false
  }

  function setError(err: unknown, formatted?: (msg: string) => string) {
    const { message, isAuth } = extractErrText(err)
    isAuthError.value = isAuth
    errorMsg.value = formatted ? formatted(message) : message
  }

  function syncRestaurantStatsInList(uid: string) {
    const total = items.value.length
    const withImage = items.value.filter((i) => Boolean(i.image)).length
    const withoutImage = total - withImage
    stats.value = { total, withImage, withoutImage }

    const entry = restaurants.value.find((r) => r.userId === uid)
    if (entry) {
      entry.total = total
      entry.withImage = withImage
      entry.withoutImage = withoutImage
    }
  }

  async function loadRestaurants() {
    loadingRestaurants.value = true
    clearError()
    try {
      const res = await $fetch<{ restaurants?: RestaurantOption[] }>('/api/admin/menu-images/restaurants', {
        headers: await authHeaders(),
      })
      restaurants.value = res.restaurants || []
      if (!restaurantId.value && restaurants.value.length > 0) {
        const preferred = restaurants.value.find((r) => r.withoutImage > 0) || restaurants.value[0]
        if (preferred) {
          restaurantId.value = preferred.userId
          await loadItems()
        }
      }
    } catch (e) {
      setError(e)
    } finally {
      loadingRestaurants.value = false
    }
  }

  async function loadItems() {
    const uid = restaurantId.value.trim()
    if (!uid) return
    loadingItems.value = true
    clearError()
    try {
      const res = await $fetch<{
        items?: MenuImageItem[]
        total?: number
        withImage?: number
        withoutImage?: number
      }>('/api/admin/menu-images/items', {
        headers: await authHeaders(),
        query: { userId: uid },
      })
      items.value = res.items || []
      stats.value = {
        total: res.total || 0,
        withImage: res.withImage || 0,
        withoutImage: res.withoutImage || 0,
      }
      selectedIds.value = []
      if (
        activeFilter.value.startsWith('cat:') &&
        !items.value.some((i) => i.category === activeFilter.value.slice(4))
      ) {
        activeFilter.value = 'all'
      }
      syncRestaurantStatsInList(uid)
    } catch (e) {
      setError(e)
    } finally {
      loadingItems.value = false
    }
  }

  const uncategorizedLabel = computed(() => t('admin_menu_images.uncategorized'))

  const categories = computed<CategorySummary[]>(() => {
    const map = new Map<string, CategorySummary>()
    for (const item of items.value) {
      const catName = item.category || uncategorizedLabel.value
      const current = map.get(catName) || { name: catName, total: 0, missing: 0 }
      current.total += 1
      if (!item.image) current.missing += 1
      map.set(catName, current)
    }
    return Array.from(map.values())
  })

  const activeCategoryName = computed(() =>
    activeFilter.value.startsWith('cat:') ? activeFilter.value.slice(4) : '',
  )

  const filteredItems = computed(() => {
    const q = searchQuery.value.trim().toLowerCase()
    return items.value.filter((item) => {
      if (activeFilter.value === 'missing' && item.image) return false
      if (
        activeFilter.value.startsWith('cat:') &&
        (item.category || uncategorizedLabel.value) !== activeCategoryName.value
      ) {
        return false
      }
      if (q) {
        const nameMatch = String(item.name || '').toLowerCase().includes(q)
        const catMatch = String(item.category || '').toLowerCase().includes(q)
        if (!nameMatch && !catMatch) return false
      }
      return true
    })
  })

  const filteredMissingItems = computed(() => filteredItems.value.filter((i) => !i.image))
  const selectedIdSet = computed(() => new Set(selectedIds.value.map((id) => String(id))))
  const weakRows = computed(() => report.value.filter((r) => r.weak))

  function findItemById(id: string | number) {
    return items.value.find((i) => String(i.id) === String(id))
  }

  function isSelected(id: string | number) {
    return selectedIdSet.value.has(String(id))
  }

  function toggleSelect(id: string | number) {
    const key = String(id)
    selectedIds.value = selectedIdSet.value.has(key)
      ? selectedIds.value.filter((v) => String(v) !== key)
      : [...selectedIds.value, id]
  }

  function selectFrom(list: MenuImageItem[]) {
    const merged = new Map<string, string | number>()
    for (const id of selectedIds.value) merged.set(String(id), id)
    for (const item of list) merged.set(String(item.id), item.id)
    selectedIds.value = Array.from(merged.values())
  }

  function selectVisible() {
    selectFrom(filteredItems.value)
  }

  function selectVisibleMissing() {
    selectFrom(filteredMissingItems.value)
  }

  function clearSelection() {
    selectedIds.value = []
  }

  async function onRestaurantChange() {
    report.value = []
    usedPixabayIds.value = []
    statusMsg.value = ''
    activeFilter.value = 'all'
    searchQuery.value = ''
    await loadItems()
  }

  async function runPixabayBatch(targets: (string | number)[], force: boolean) {
    const uid = restaurantId.value.trim()
    if (!targets.length || !uid) return

    running.value = true
    stopRequested.value = false
    clearError()
    report.value = []
    fillProgress.value = { done: 0, total: targets.length }
    statusMsg.value = t('admin_menu_images.fill_started', { total: targets.length })

    const chunkSize = 6
    let updatedCount = 0

    try {
      for (let idx = 0; idx < targets.length; idx += chunkSize) {
        if (stopRequested.value) {
          statusMsg.value = t('admin_menu_images.fill_stopped', { updated: updatedCount })
          break
        }

        const chunk = targets.slice(idx, idx + chunkSize)
        const res = await $fetch<{
          report?: MenuImageReportRow[]
          usedPixabayIds?: number[]
          rateLimited?: boolean
        }>('/api/admin/menu-images/fill', {
          method: 'POST',
          headers: await authHeaders(),
          body: {
            userId: uid,
            itemIds: chunk,
            limit: chunk.length,
            force,
            overrides: overrides.value,
            usedPixabayIds: usedPixabayIds.value,
          },
        })

        const rows = res.report || []
        report.value.push(...rows)
        usedPixabayIds.value = res.usedPixabayIds || usedPixabayIds.value

        for (const r of rows) {
          if (r.status === 'updated' && r.url) {
            updatedCount += 1
            const targetItem = findItemById(r.id)
            if (targetItem) targetItem.image = r.url
          }
        }
        syncRestaurantStatsInList(uid)

        fillProgress.value.done = Math.min(idx + chunk.length, targets.length)
        statusMsg.value = t('admin_menu_images.fill_progress', {
          done: fillProgress.value.done,
          total: targets.length,
          updated: updatedCount,
        })

        if (res.rateLimited) {
          statusMsg.value += t('admin_menu_images.fill_rate_limited')
          await new Promise((resolve) => setTimeout(resolve, 65_000))
        }
      }

      if (!stopRequested.value) {
        statusMsg.value = t('admin_menu_images.fill_completed', {
          updated: updatedCount,
          total: targets.length,
        })
      }
    } catch (e) {
      setError(e)
    } finally {
      running.value = false
      stopRequested.value = false
    }
  }

  async function fillMissingInView() {
    await runPixabayBatch(filteredMissingItems.value.map((i) => i.id), false)
  }

  async function fillSelectedFromPixabay() {
    if (!selectedIds.value.length) return
    const targets = [...selectedIds.value]
    await runPixabayBatch(targets, true)
    selectedIds.value = []
  }

  function stopFill() {
    stopRequested.value = true
  }

  async function fillSingleFromPixabay(item: MenuImageItem) {
    const uid = restaurantId.value.trim()
    if (!uid) return
    runningSingleId.value = item.id
    clearError()
    try {
      const res = await $fetch<{
        report?: MenuImageReportRow[]
        usedPixabayIds?: number[]
      }>('/api/admin/menu-images/fill', {
        method: 'POST',
        headers: await authHeaders(),
        body: {
          userId: uid,
          itemIds: [item.id],
          limit: 1,
          force: true,
          overrides: overrides.value,
          usedPixabayIds: usedPixabayIds.value,
        },
      })
      usedPixabayIds.value = res.usedPixabayIds || usedPixabayIds.value
      const row = (res.report || [])[0]
      if (row?.status === 'updated' && row.url) {
        item.image = row.url
        syncRestaurantStatsInList(uid)
        statusMsg.value = t('admin_menu_images.single_pixabay_updated', {
          name: item.name,
          keyword: row.keyword || '',
        })
      } else {
        isAuthError.value = false
        errorMsg.value = row?.note || t('admin_menu_images.single_pixabay_not_found', { name: item.name })
      }
    } catch (e) {
      setError(e)
    } finally {
      runningSingleId.value = null
    }
  }

  async function uploadRealSingle(item: MenuImageItem, file: File) {
    uploadingFor.value = item.id
    clearError()
    try {
      const webp = await compress(file)
      const form = new FormData()
      form.append('file', webp, 'photo.webp')
      form.append('itemId', String(item.id))

      const res = await $fetch<{ url: string }>('/api/admin/menu-images/upload', {
        method: 'POST',
        headers: await authHeaders(),
        body: form,
      })
      item.image = res.url
      syncRestaurantStatsInList(restaurantId.value.trim())
      statusMsg.value = t('admin_menu_images.single_upload_success', { name: item.name })
    } catch (e) {
      setError(e, (error) => t('admin_menu_images.single_upload_failed', { name: item.name, error }))
    } finally {
      uploadingFor.value = null
    }
  }

  async function uploadBulkPhoto(file: File) {
    const uid = restaurantId.value.trim()
    if (!uid) return

    const hasSelected = selectedIds.value.length > 0
    const hasCategory = Boolean(activeCategoryName.value)
    if (!hasSelected && !hasCategory) return

    uploadingFor.value = 'bulk'
    clearError()
    try {
      const webp = await compress(file)
      const form = new FormData()
      form.append('file', webp, 'photo.webp')
      form.append('userId', uid)

      if (hasSelected) {
        form.append('itemIds', JSON.stringify(selectedIds.value))
      } else if (hasCategory) {
        form.append('category', activeCategoryName.value)
        form.append('onlyMissing', String(onlyMissingForCategory.value))
      }

      const res = await $fetch<{
        url: string
        updatedIds?: (string | number)[]
        updatedCount?: number
      }>('/api/admin/menu-images/upload', {
        method: 'POST',
        headers: await authHeaders(),
        body: form,
      })

      const updatedSet = new Set((res.updatedIds || []).map((id) => String(id)))
      for (const item of items.value) {
        if (updatedSet.has(String(item.id))) {
          item.image = res.url
        }
      }
      syncRestaurantStatsInList(uid)
      selectedIds.value = []
      statusMsg.value = t('admin_menu_images.bulk_upload_success', {
        count: res.updatedCount || updatedSet.size,
      })
    } catch (e) {
      setError(e, (error) => t('admin_menu_images.bulk_upload_failed', { error }))
    } finally {
      uploadingFor.value = null
    }
  }

  return {
    restaurants,
    loadingRestaurants,
    manualMode,
    restaurantId,
    loadingItems,
    items,
    stats,
    activeFilter,
    searchQuery,
    selectedIds,
    onlyMissingForCategory,
    overrides,
    report,
    running,
    fillProgress,
    runningSingleId,
    uploadingFor,
    errorMsg,
    isAuthError,
    statusMsg,
    categories,
    activeCategoryName,
    filteredItems,
    filteredMissingItems,
    weakRows,
    findItemById,
    isSelected,
    toggleSelect,
    selectVisible,
    selectVisibleMissing,
    clearSelection,
    loadRestaurants,
    loadItems,
    onRestaurantChange,
    fillMissingInView,
    fillSelectedFromPixabay,
    stopFill,
    fillSingleFromPixabay,
    uploadRealSingle,
    uploadBulkPhoto,
  }
}
