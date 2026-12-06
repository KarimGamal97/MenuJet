<script setup lang="ts">
import type { MenuImageItem } from '~/composables/useAdminMenuImages'

interface Props {
  item: MenuImageItem
  selected: boolean
  overrideValue: string
  uploading: boolean
  fillingSingle: boolean
  bulkRunning: boolean
}

defineProps<Props>()

const emit = defineEmits<{
  (e: 'toggle-select'): void
  (e: 'update:overrideValue', value: string): void
  (e: 'upload', file: File): void
  (e: 'fill-pixabay'): void
}>()

function onFileChange(ev: Event) {
  const input = ev.target as HTMLInputElement
  const file = input.files?.[0]
  if (file) emit('upload', file)
  input.value = ''
}
</script>

<template>
  <div
    :class="[
      'flex items-center gap-3 rounded-2xl bg-white p-3 border transition-colors',
      selected ? 'border-orange-400 ring-1 ring-orange-200' : 'border-slate-200/80',
    ]"
  >
    <input
      type="checkbox"
      :checked="selected"
      class="h-4 w-4 rounded border-slate-300 text-orange-600 focus:ring-orange-500 cursor-pointer shrink-0"
      @change="emit('toggle-select')"
    >

    <div class="h-16 w-16 rounded-xl bg-slate-100 border border-slate-200/60 overflow-hidden flex items-center justify-center shrink-0">
      <img v-if="item.image" :src="item.image" :alt="item.name" class="h-full w-full object-cover" loading="lazy">
      <span v-else class="text-[10px] font-bold text-slate-400 text-center px-1">{{ $t('admin_menu_images.no_image') }}</span>
    </div>

    <div class="flex-1 min-w-0 space-y-1">
      <div class="font-extrabold text-sm text-slate-900 truncate">{{ item.name }}</div>
      <div class="text-[11px] font-semibold text-slate-500 truncate">{{ item.category }}</div>
      <input
        :value="overrideValue"
        :placeholder="$t('admin_menu_images.pixabay_keyword_placeholder')"
        class="w-full rounded-lg border border-slate-200 bg-slate-50 px-2 py-1 text-[11px] text-slate-700 focus:border-orange-500 focus:outline-none"
        dir="ltr"
        @input="emit('update:overrideValue', ($event.target as HTMLInputElement).value)"
      >
    </div>

    <div class="flex flex-col gap-1.5 shrink-0">
      <label class="inline-flex items-center justify-center rounded-xl border border-slate-200 hover:border-orange-400 hover:bg-orange-50 px-2.5 py-1.5 text-[11px] font-bold text-slate-700 cursor-pointer transition-colors">
        {{ uploading ? $t('admin_menu_images.uploading_single') : $t('admin_menu_images.upload_photo') }}
        <input type="file" accept="image/*" class="hidden" :disabled="uploading" @change="onFileChange">
      </label>

      <button
        type="button"
        :disabled="fillingSingle || bulkRunning"
        class="rounded-xl bg-slate-100 hover:bg-slate-200 px-2.5 py-1.5 text-[11px] font-bold text-slate-700 disabled:opacity-50 cursor-pointer transition-colors"
        @click="emit('fill-pixabay')"
      >
        {{
          fillingSingle
            ? $t('admin_menu_images.processing_single')
            : item.image
              ? $t('admin_menu_images.change_from_pixabay')
              : $t('admin_menu_images.from_pixabay')
        }}
      </button>
    </div>
  </div>
</template>
