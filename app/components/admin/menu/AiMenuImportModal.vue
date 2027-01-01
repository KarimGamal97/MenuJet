<script setup lang="ts">
import type { ScannedMenuItemRow } from '~/components/shared/AiMenuScanner.vue'

interface Props {
  isOpen: boolean
  currentItemsCount: number
  maxItems: number
}

const props = defineProps<Props>()

const emit = defineEmits<{
  (e: 'close'): void
  (e: 'imported', payload: { insertedCount: number; autoFillImages: boolean }): void
}>()

const { t } = useI18n()
const { $toast } = useNuxtApp()

const scannerRef = ref<{ resetAll: () => void } | null>(null)
const scannedItems = ref<ScannedMenuItemRow[]>([])
const scannedCategories = ref<string[]>([])
const autoFillImages = ref(true)
const scanning = ref(false)
const saving = ref(false)
const errorMsg = ref('')

const selectedItems = computed(() =>
  scannedItems.value.filter(
    (row) => row.selected !== false && row.name.trim().length > 0,
  ),
)

const remainingSlots = computed(() => {
  if (props.maxItems === -1) return Number.POSITIVE_INFINITY
  return Math.max(0, props.maxItems - props.currentItemsCount)
})

const exceedsPlanLimit = computed(
  () => props.maxItems !== -1 && selectedItems.value.length > remainingSlots.value,
)

function resetState() {
  scannerRef.value?.resetAll()
  scannedItems.value = []
  scannedCategories.value = []
  autoFillImages.value = true
  errorMsg.value = ''
}

function handleClose() {
  if (scanning.value || saving.value) return
  resetState()
  emit('close')
}

async function handleSave() {
  if (exceedsPlanLimit.value || selectedItems.value.length === 0 || saving.value) return
  saving.value = true
  errorMsg.value = ''
  try {
    const res = await $fetch<{ insertedCount: number; skippedCount?: number }>(
      '/api/admin/menu/import-scanned',
      {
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
      },
    )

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

    const shouldAutoFill = autoFillImages.value && res.insertedCount > 0
    const insertedCount = res.insertedCount
    resetState()
    emit('imported', { insertedCount, autoFillImages: shouldAutoFill })
    emit('close')
  } catch (err: unknown) {
    const e = err as {
      data?: { message?: string; statusMessage?: string }
      statusMessage?: string
    }
    errorMsg.value =
      e?.data?.message ||
      e?.data?.statusMessage ||
      e?.statusMessage ||
      t('ai_import.error_save_failed')
  } finally {
    saving.value = false
  }
}

watch(
  () => props.isOpen,
  (open) => {
    if (!open && !scanning.value && !saving.value) {
      resetState()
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

      <SharedAiMenuScanner
        ref="scannerRef"
        mode="admin"
        v-model="scannedItems"
        v-model:categories="scannedCategories"
        v-model:autoFillImages="autoFillImages"
        :currentItemsCount="currentItemsCount"
        :maxItems="maxItems"
        @scanning-change="scanning = $event"
      />
    </div>

    <template #footer>
      <div :dir="$i18n.locale === 'ar' ? 'rtl' : 'ltr'" class="flex items-center justify-end gap-2.5">
        <BaseButton
          variant="secondary"
          :disabled="scanning || saving"
          @click="handleClose"
        >
          {{ $t('common.cancel') }}
        </BaseButton>
        <BaseButton
          v-if="scannedItems.length > 0"
          variant="primary"
          icon="check"
          :loading="saving"
          :disabled="selectedItems.length === 0 || exceedsPlanLimit || saving || scanning"
          @click="handleSave"
        >
          {{ saving ? $t('ai_import.saving_btn') : $t('ai_import.save_btn', { count: selectedItems.length }) }}
        </BaseButton>
      </div>
    </template>
  </BaseModal>
</template>
