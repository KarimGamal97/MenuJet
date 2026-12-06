<script setup lang="ts">
definePageMeta({
  middleware: 'superadmin',
})

const localePath = useLocalePath()

const {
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
} = useAdminMenuImages()

function handleReplacementUpload(payload: { id: string | number; file: File }) {
  const item = findItemById(payload.id)
  if (item) uploadRealSingle(item, payload.file)
}

onMounted(() => {
  loadRestaurants()
})
</script>

<template>
  <div :dir="$i18n.locale === 'ar' ? 'rtl' : 'ltr'" class="min-h-screen bg-slate-50 py-8 px-4 sm:px-6">
    <div class="mx-auto max-w-5xl space-y-5">
      <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-4 rounded-3xl bg-white p-5 sm:p-6 border border-slate-200/80 shadow-xs">
        <div>
          <h1 class="text-xl sm:text-2xl font-black text-slate-900">{{ $t('admin_menu_images.title') }}</h1>
          <p class="text-xs sm:text-sm text-slate-500 mt-1">
            {{ $t('admin_menu_images.subtitle') }}
          </p>
        </div>

        <NuxtLink
          :to="localePath('/platform')"
          class="inline-flex items-center justify-center rounded-2xl bg-slate-100 hover:bg-slate-200 px-4 py-2.5 text-xs sm:text-sm font-bold text-slate-700 transition-colors shrink-0"
        >
          {{ $t('admin_menu_images.back_to_platform') }}
        </NuxtLink>
      </div>

      <AdminMenuImagesRestaurantPickerCard
        v-model:restaurantId="restaurantId"
        v-model:manualMode="manualMode"
        :restaurants="restaurants"
        :loadingRestaurants="loadingRestaurants"
        :loadingItems="loadingItems"
        :running="running"
        :stats="stats"
        @change="onRestaurantChange"
        @reload="loadItems"
      />

      <div v-if="errorMsg" class="rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-semibold text-red-700">
        {{ errorMsg }}
        <span v-if="isAuthError" class="block text-xs font-normal mt-1 text-red-600">
          {{ $t('admin_menu_images.auth_hint') }}
        </span>
      </div>

      <div v-if="statusMsg" class="rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-semibold text-emerald-800">
        {{ statusMsg }}
      </div>

      <AdminMenuImagesBulkToolbar
        v-if="items.length > 0"
        v-model:activeFilter="activeFilter"
        v-model:searchQuery="searchQuery"
        v-model:onlyMissingForCategory="onlyMissingForCategory"
        :stats="stats"
        :categories="categories"
        :activeCategoryName="activeCategoryName"
        :filteredCount="filteredItems.length"
        :filteredMissingCount="filteredMissingItems.length"
        :selectedCount="selectedIds.length"
        :uploadingBulk="uploadingFor === 'bulk'"
        :running="running"
        :fillProgress="fillProgress"
        @select-visible="selectVisible"
        @select-missing="selectVisibleMissing"
        @clear-selection="clearSelection"
        @upload-bulk="uploadBulkPhoto"
        @fill-missing="fillMissingInView"
        @refill-selected="fillSelectedFromPixabay"
        @stop-fill="stopFill"
      />

      <div v-if="filteredItems.length > 0" class="grid grid-cols-1 md:grid-cols-2 gap-3">
        <AdminMenuImagesItemImageCard
          v-for="item in filteredItems"
          :key="item.id"
          :item="item"
          :selected="isSelected(item.id)"
          :overrideValue="overrides[String(item.id)] || ''"
          :uploading="uploadingFor === item.id"
          :fillingSingle="runningSingleId === item.id"
          :bulkRunning="running"
          @toggle-select="toggleSelect(item.id)"
          @update:overrideValue="overrides[String(item.id)] = $event"
          @upload="uploadRealSingle(item, $event)"
          @fill-pixabay="fillSingleFromPixabay(item)"
        />
      </div>

      <div
        v-else-if="items.length > 0"
        class="rounded-3xl bg-white p-8 text-center text-sm font-semibold text-slate-500 border border-slate-200/80"
      >
        {{ $t('admin_menu_images.empty_filtered') }}
      </div>

      <AdminMenuImagesWeakReviewPanel
        :weakRows="weakRows"
        :report="report"
        @upload-replacement="handleReplacementUpload"
      />
    </div>
  </div>
</template>
