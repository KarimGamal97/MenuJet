<script setup lang="ts">
interface Props {
  isOpen: boolean
  currentItemsCount: number
  maxItems: number
}

const props = defineProps<Props>()

const emit = defineEmits<{
  (e: 'close'): void
  (e: 'imported'): void
}>()

const {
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
} = useAiMenuImport()

const remainingSlots = computed(() => {
  if (props.maxItems === -1) return Number.POSITIVE_INFINITY
  return Math.max(0, props.maxItems - props.currentItemsCount)
})

const exceedsPlanLimit = computed(
  () => props.maxItems !== -1 && selectedItems.value.length > remainingSlots.value,
)

function onFilePick(ev: Event) {
  const input = ev.target as HTMLInputElement
  addFiles(input.files)
  input.value = ''
}

function handleClose() {
  if (scanning.value || saving.value) return
  reset()
  emit('close')
}

async function handleSave() {
  if (exceedsPlanLimit.value || selectedItems.value.length === 0) return
  const ok = await saveSelected()
  if (ok) {
    reset()
    emit('imported')
    emit('close')
  }
}

watch(
  () => props.isOpen,
  (open) => {
    if (!open && !scanning.value && !saving.value) {
      reset()
    }
  },
)
</script>

<template>
  <BaseModal
    :isOpen="isOpen"
    :title="$t('ai_import.modal_title')"
    :subtitle="$t('ai_import.modal_subtitle')"
    icon="sparkles"
    iconColor="bg-orange-50 text-orange-600"
    :showClose="!scanning && !saving"
    maxWidth="max-w-3xl"
    @close="handleClose"
  >
    <div :dir="$i18n.locale === 'ar' ? 'rtl' : 'ltr'" class="space-y-4">
      <div
        v-if="errorMsg"
        class="rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-xs sm:text-sm font-semibold text-red-700"
      >
        {{ errorMsg }}
      </div>

      <!-- Step 1: Upload -->
      <div v-if="step === 'upload'" class="space-y-4">
        <label
          class="flex flex-col items-center justify-center gap-2 rounded-3xl border-2 border-dashed border-orange-200 hover:border-orange-400 bg-orange-50/40 hover:bg-orange-50/70 p-6 sm:p-8 text-center transition-colors cursor-pointer"
        >
          <div class="w-12 h-12 rounded-2xl bg-white text-orange-600 shadow-xs flex items-center justify-center">
            <BaseIcon name="photo" class="w-6 h-6" />
          </div>
          <span class="text-sm font-extrabold text-slate-900">{{ $t('ai_import.upload_drop_title') }}</span>
          <span class="text-xs text-slate-500">{{ $t('ai_import.upload_drop_hint') }}</span>
          <input
            type="file"
            accept="image/jpeg,image/png,image/webp"
            multiple
            class="hidden"
            :disabled="scanning || files.length >= 3"
            @change="onFilePick"
          >
        </label>

        <div v-if="files.length > 0" class="space-y-2">
          <div class="text-xs font-bold text-slate-600">
            {{ $t('ai_import.selected_files_count', { count: files.length }) }}
          </div>
          <div class="grid grid-cols-3 gap-3">
            <div
              v-for="(entry, idx) in files"
              :key="entry.previewUrl"
              class="relative aspect-[4/3] rounded-2xl overflow-hidden border border-slate-200 bg-slate-100"
            >
              <img :src="entry.previewUrl" class="w-full h-full object-cover" alt="">
              <BaseButton
                variant="secondary"
                size="sm"
                rounded="full"
                icon="close"
                :aria-label="$t('ai_import.remove_image')"
                class="!p-1.5 !w-7 !h-7 absolute top-1.5 end-1.5 shadow-sm bg-white/90 text-slate-700"
                :disabled="scanning"
                @click="removeFile(idx)"
              />
            </div>
          </div>
        </div>
      </div>

      <!-- Step 2: Review & Edit -->
      <div v-else class="space-y-3">
        <div class="flex flex-wrap items-center justify-between gap-2 rounded-2xl bg-slate-50 px-3.5 py-2.5 border border-slate-200/70">
          <div class="flex flex-wrap items-center gap-2 text-xs font-bold">
            <span class="rounded-full bg-white border border-slate-200 px-3 py-1 text-slate-700">
              {{ $t('ai_import.review_categories', { count: uniqueCategories.length }) }}
            </span>
            <span class="rounded-full bg-orange-50 px-3 py-1 text-orange-700">
              {{ $t('ai_import.review_selected', { count: selectedItems.length }) }}
            </span>
            <span
              v-if="duplicateCount > 0"
              class="rounded-full bg-amber-50 border border-amber-200 px-3 py-1 text-amber-800"
            >
              {{ $t('ai_import.review_duplicates', { count: duplicateCount }) }}
            </span>
          </div>

          <label class="inline-flex items-center gap-2 text-xs font-bold text-slate-700 cursor-pointer select-none">
            <input
              type="checkbox"
              :checked="allSelected"
              class="h-4 w-4 rounded border-slate-300 text-orange-600 focus:ring-orange-500"
              @change="toggleAll(($event.target as HTMLInputElement).checked)"
            >
            {{ $t('ai_import.select_all') }}
          </label>
        </div>

        <div
          v-if="exceedsPlanLimit"
          class="rounded-2xl border border-amber-300 bg-amber-50 px-3.5 py-2.5 text-xs font-bold text-amber-900"
        >
          {{
            $t('ai_import.limit_warning', {
              selected: selectedItems.length,
              remaining: remainingSlots,
              max: maxItems,
            })
          }}
        </div>

        <div class="space-y-2 max-h-[45vh] overflow-y-auto pe-1 custom-scrollbar">
          <div
            v-for="row in scannedItems"
            :key="row.uid"
            class="flex flex-col sm:flex-row sm:items-center gap-2.5 rounded-2xl border p-2.5 transition-colors"
            :class="row.selected ? 'bg-white border-slate-200' : 'bg-slate-50/70 border-slate-200/50 opacity-60'"
          >
            <div class="flex items-center gap-2 flex-1 min-w-0">
              <input
                v-model="row.selected"
                type="checkbox"
                :disabled="row.isDuplicate"
                class="h-4 w-4 rounded border-slate-300 text-orange-600 focus:ring-orange-500 shrink-0 cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
              >

              <span
                v-if="row.isDuplicate"
                class="rounded-lg bg-amber-100 text-amber-800 px-2 py-0.5 text-[10px] font-extrabold shrink-0"
              >
                {{ $t('ai_import.duplicate_badge') }}
              </span>

              <input
                v-model="row.name"
                type="text"
                :placeholder="$t('ai_import.col_name')"
                class="flex-1 min-w-0 rounded-xl border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-bold text-slate-900 focus:border-orange-500 focus:bg-white focus:outline-none"
              >

              <input
                v-model="row.category"
                type="text"
                :placeholder="$t('ai_import.col_category')"
                class="w-28 sm:w-32 shrink-0 rounded-xl border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-semibold text-slate-700 focus:border-orange-500 focus:bg-white focus:outline-none"
              >
            </div>

            <div class="flex items-center justify-between sm:justify-end gap-2 shrink-0">
              <div class="flex flex-wrap items-center gap-1.5">
                <label
                  v-for="(val, sizeKey) in row.prices"
                  :key="sizeKey"
                  class="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-slate-50 px-2 py-1 text-[11px] font-bold text-slate-600"
                >
                  <span v-if="Object.keys(row.prices).length > 1" class="uppercase text-slate-400">{{ sizeKey }}</span>
                  <input
                    :value="val"
                    type="number"
                    min="0"
                    step="0.5"
                    class="w-14 bg-transparent text-xs font-extrabold text-slate-900 text-center focus:outline-none"
                    dir="ltr"
                    @input="updateRowSizePrice(row, String(sizeKey), ($event.target as HTMLInputElement).value)"
                  >
                </label>
              </div>

              <BaseButton
                variant="ghost"
                size="sm"
                icon="trash"
                :aria-label="$t('ai_import.delete_row')"
                class="!p-1.5 text-red-500 hover:bg-red-50"
                @click="removeRow(row.uid)"
              />
            </div>
          </div>
        </div>
      </div>
    </div>

    <template #footer>
      <div :dir="$i18n.locale === 'ar' ? 'rtl' : 'ltr'" class="flex items-center justify-end gap-2.5">
        <template v-if="step === 'upload'">
          <BaseButton
            variant="secondary"
            :disabled="scanning"
            @click="handleClose"
          >
            {{ $t('common.cancel') }}
          </BaseButton>
          <BaseButton
            variant="primary"
            icon="sparkles"
            :loading="scanning"
            :disabled="files.length === 0 || scanning"
            @click="scanImages"
          >
            {{ scanning ? $t('ai_import.scanning_btn') : $t('ai_import.scan_btn') }}
          </BaseButton>
        </template>

        <template v-else>
          <BaseButton
            variant="secondary"
            :disabled="saving"
            @click="step = 'upload'"
          >
            {{ $t('ai_import.back_btn') }}
          </BaseButton>
          <BaseButton
            variant="primary"
            icon="check"
            :loading="saving"
            :disabled="selectedItems.length === 0 || exceedsPlanLimit || saving"
            @click="handleSave"
          >
            {{ saving ? $t('ai_import.saving_btn') : $t('ai_import.save_btn', { count: selectedItems.length }) }}
          </BaseButton>
        </template>
      </div>
    </template>
  </BaseModal>
</template>
