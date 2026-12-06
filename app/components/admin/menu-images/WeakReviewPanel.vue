<script setup lang="ts">
import type { MenuImageReportRow } from '~/composables/useAdminMenuImages'

interface Props {
  weakRows: MenuImageReportRow[]
  report: MenuImageReportRow[]
}

defineProps<Props>()

const emit = defineEmits<{
  (e: 'upload-replacement', payload: { id: string | number; file: File }): void
}>()

function onFileChange(id: string | number, ev: Event) {
  const input = ev.target as HTMLInputElement
  const file = input.files?.[0]
  if (file) emit('upload-replacement', { id, file })
  input.value = ''
}
</script>

<template>
  <div v-if="weakRows.length > 0" class="rounded-3xl border border-amber-300 bg-amber-50 p-5 space-y-3">
    <h2 class="font-black text-sm text-amber-900">{{ $t('admin_menu_images.weak_review_title', { count: weakRows.length }) }}</h2>
    <div class="space-y-2">
      <div
        v-for="r in weakRows"
        :key="r.id"
        class="flex items-center justify-between gap-3 rounded-2xl bg-white p-2.5 border border-amber-200/70 text-xs"
      >
        <div class="flex items-center gap-3 min-w-0">
          <img v-if="r.url" :src="r.url" class="h-12 w-12 rounded-xl object-cover shrink-0" loading="lazy">
          <div class="min-w-0">
            <div class="font-bold text-slate-900 truncate">{{ r.name }}</div>
            <div class="text-slate-500 truncate">{{ r.keyword || r.note }}</div>
          </div>
        </div>

        <label class="rounded-xl border border-slate-200 hover:border-orange-400 px-3 py-1.5 font-bold text-slate-700 cursor-pointer shrink-0">
          {{ $t('admin_menu_images.upload_replacement') }}
          <input type="file" accept="image/*" class="hidden" @change="onFileChange(r.id, $event)">
        </label>
      </div>
    </div>
  </div>

  <div v-if="report.length > 0" class="rounded-2xl bg-white p-4 border border-slate-200/80 text-xs text-slate-500">
    <details>
      <summary class="cursor-pointer font-bold text-slate-700">{{ $t('admin_menu_images.full_report', { count: report.length }) }}</summary>
      <pre class="mt-2 max-h-80 overflow-auto rounded-xl bg-slate-950 p-3 text-slate-100" dir="ltr">{{ JSON.stringify(report, null, 2) }}</pre>
    </details>
  </div>
</template>
