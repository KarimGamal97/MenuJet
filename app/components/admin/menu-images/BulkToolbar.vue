<script setup lang="ts">
import type { CategorySummary, MenuImagesStats } from '~/composables/useAdminMenuImages'

interface Props {
  stats: MenuImagesStats
  categories: CategorySummary[]
  activeFilter: string
  activeCategoryName: string
  searchQuery: string
  filteredCount: number
  filteredMissingCount: number
  selectedCount: number
  onlyMissingForCategory: boolean
  uploadingBulk: boolean
  running: boolean
  fillProgress: { done: number; total: number }
}

defineProps<Props>()

const emit = defineEmits<{
  (e: 'update:activeFilter', value: string): void
  (e: 'update:searchQuery', value: string): void
  (e: 'update:onlyMissingForCategory', value: boolean): void
  (e: 'select-visible'): void
  (e: 'select-missing'): void
  (e: 'clear-selection'): void
  (e: 'upload-bulk', file: File): void
  (e: 'fill-missing'): void
  (e: 'refill-selected'): void
  (e: 'stop-fill'): void
}>()

function onFileChange(ev: Event) {
  const input = ev.target as HTMLInputElement
  const file = input.files?.[0]
  if (file) emit('upload-bulk', file)
  input.value = ''
}
</script>

<template>
  <div class="rounded-3xl bg-white p-5 border border-slate-200/80 shadow-xs space-y-4">
    <div class="flex flex-col md:flex-row md:items-center justify-between gap-3">
      <div class="flex flex-wrap items-center gap-1.5">
        <button
          type="button"
          :class="[
            'rounded-full px-3 py-1.5 text-xs font-bold transition-colors cursor-pointer',
            activeFilter === 'all' ? 'bg-orange-600 text-white' : 'bg-slate-100 text-slate-700 hover:bg-slate-200',
          ]"
          @click="emit('update:activeFilter', 'all')"
        >
          {{ $t('admin_menu_images.filter_all', { count: stats.total }) }}
        </button>

        <button
          type="button"
          :class="[
            'rounded-full px-3 py-1.5 text-xs font-bold transition-colors cursor-pointer',
            activeFilter === 'missing' ? 'bg-orange-600 text-white' : 'bg-amber-50 text-amber-800 hover:bg-amber-100',
          ]"
          @click="emit('update:activeFilter', 'missing')"
        >
          {{ $t('admin_menu_images.filter_missing', { count: stats.withoutImage }) }}
        </button>

        <button
          v-for="cat in categories"
          :key="cat.name"
          type="button"
          :class="[
            'rounded-full px-3 py-1.5 text-xs font-bold transition-colors cursor-pointer',
            activeFilter === `cat:${cat.name}` ? 'bg-slate-900 text-white' : 'bg-slate-100 text-slate-700 hover:bg-slate-200',
          ]"
          @click="emit('update:activeFilter', `cat:${cat.name}`)"
        >
          {{ cat.name }} ({{ cat.total }})
          <span v-if="cat.missing > 0" class="opacity-75">{{ $t('admin_menu_images.category_missing_suffix', { count: cat.missing }) }}</span>
        </button>
      </div>

      <input
        :value="searchQuery"
        :placeholder="$t('admin_menu_images.search_placeholder')"
        class="w-full md:w-56 rounded-2xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-xs font-semibold text-slate-800 focus:border-orange-500 focus:outline-none"
        @input="emit('update:searchQuery', ($event.target as HTMLInputElement).value)"
      >
    </div>

    <div class="flex flex-col lg:flex-row lg:items-center justify-between gap-3 rounded-2xl bg-slate-50 p-3.5 border border-slate-200/70">
      <div class="flex flex-wrap items-center gap-2 text-xs font-bold">
        <span class="text-slate-600">
          {{ $t('admin_menu_images.selected_label') }} <strong class="text-slate-900">{{ selectedCount }}</strong>
        </span>
        <button
          type="button"
          class="rounded-xl bg-white border border-slate-200 hover:border-slate-300 px-2.5 py-1.5 text-slate-700 cursor-pointer"
          @click="emit('select-visible')"
        >
          {{ $t('admin_menu_images.select_visible', { count: filteredCount }) }}
        </button>
        <button
          v-if="filteredMissingCount > 0"
          type="button"
          class="rounded-xl bg-white border border-slate-200 hover:border-slate-300 px-2.5 py-1.5 text-amber-700 cursor-pointer"
          @click="emit('select-missing')"
        >
          {{ $t('admin_menu_images.select_missing', { count: filteredMissingCount }) }}
        </button>
        <button
          v-if="selectedCount > 0"
          type="button"
          class="rounded-xl bg-white border border-slate-200 hover:border-slate-300 px-2.5 py-1.5 text-slate-500 cursor-pointer"
          @click="emit('clear-selection')"
        >
          {{ $t('admin_menu_images.clear_selection') }}
        </button>
      </div>

      <div class="flex flex-wrap items-center gap-2.5">
        <template v-if="selectedCount > 0 || activeCategoryName">
          <label
            v-if="selectedCount === 0 && activeCategoryName"
            class="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 cursor-pointer select-none"
          >
            <input
              :checked="onlyMissingForCategory"
              type="checkbox"
              class="rounded border-slate-300 text-orange-600 focus:ring-orange-500"
              @change="emit('update:onlyMissingForCategory', ($event.target as HTMLInputElement).checked)"
            >
            {{ $t('admin_menu_images.only_missing_label') }}
          </label>

          <label
            :class="[
              'inline-flex items-center justify-center rounded-2xl px-4 py-2 text-xs sm:text-sm font-bold text-white transition-colors shadow-xs',
              uploadingBulk ? 'bg-orange-400 cursor-wait' : 'bg-orange-600 hover:bg-orange-700 cursor-pointer',
            ]"
          >
            {{
              uploadingBulk
                ? $t('admin_menu_images.uploading_bulk')
                : selectedCount > 0
                  ? $t('admin_menu_images.upload_bulk_selected', { count: selectedCount })
                  : $t('admin_menu_images.upload_bulk_category', { category: activeCategoryName })
            }}
            <input type="file" accept="image/*" class="hidden" :disabled="uploadingBulk" @change="onFileChange">
          </label>
        </template>

        <button
          v-if="selectedCount > 0 && !running"
          type="button"
          class="rounded-2xl bg-slate-900 hover:bg-slate-800 px-4 py-2 text-xs sm:text-sm font-bold text-white transition-colors shadow-xs cursor-pointer"
          @click="emit('refill-selected')"
        >
          {{ $t('admin_menu_images.refill_selected_pixabay', { count: selectedCount }) }}
        </button>

        <button
          v-if="filteredMissingCount > 0 && !running"
          type="button"
          class="rounded-2xl bg-emerald-600 hover:bg-emerald-700 px-4 py-2 text-xs sm:text-sm font-bold text-white transition-colors shadow-xs cursor-pointer"
          @click="emit('fill-missing')"
        >
          {{ $t('admin_menu_images.fill_missing_pixabay', { count: filteredMissingCount }) }}
        </button>

        <button
          v-if="running"
          type="button"
          class="rounded-2xl bg-red-600 hover:bg-red-700 px-4 py-2 text-xs sm:text-sm font-bold text-white transition-colors cursor-pointer"
          @click="emit('stop-fill')"
        >
          {{ $t('admin_menu_images.stop_fill', { done: fillProgress.done, total: fillProgress.total }) }}
        </button>
      </div>
    </div>

    <p v-if="selectedCount === 0 && !activeCategoryName" class="text-xs text-slate-500">
      {{ $t('admin_menu_images.bulk_hint') }}
    </p>
  </div>
</template>
