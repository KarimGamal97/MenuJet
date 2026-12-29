<template>
  <Teleport to="body">
    <div
      v-if="open"
      class="fixed inset-0 z-[400] flex items-end sm:items-center justify-center sm:p-4"
      dir="rtl"
    >
      <div
        class="absolute inset-0 bg-black/60 backdrop-blur-md"
        @click="emit('close')"
      />

      <div
        class="relative bg-white rounded-t-[2.5rem] sm:rounded-[2.5rem] w-full max-w-sm shadow-2xl z-10 max-h-[92vh] flex flex-col overflow-hidden"
      >
        <div class="px-6 pt-7 pb-4 border-b border-gray-50 flex items-start justify-between gap-3">
          <div class="min-w-0">
            <h2 id="cashier-checkout-heading" class="text-2xl font-black text-gray-800 mb-1">{{ modeLabel("order_cashier") }}</h2>
            <p class="text-xs text-gray-400 font-bold">
              {{ phoneNumberEnabled ? $t("cart.checkout_subtitle_cashier") : $t("cart.checkout_subtitle_cashier_no_phone") }}
            </p>
          </div>
          <button
            type="button"
            @click="emit('close')"
            :aria-label="$t('common.close') || 'إغلاق'"
            class="w-9 h-9 flex items-center justify-center rounded-2xl bg-gray-100 text-gray-500 hover:bg-gray-200 transition-colors shrink-0 cursor-pointer"
          >
            <BaseIcon name="close" class="w-5 h-5" />
          </button>
        </div>

        <form
          novalidate
          aria-labelledby="cashier-checkout-heading"
          @submit.prevent="emit('submit')"
          class="flex-1 min-h-0 flex flex-col"
        >
        <div class="flex-1 overflow-y-auto px-6 py-6 space-y-5 custom-scrollbar">
          <div v-if="!phoneNumberEnabled && !tableNumberEnabled && !queueNumberEnabled" class="text-center py-4 text-gray-500 font-bold text-sm">
            {{ modeLabel("confirm_order_prompt") }}
          </div>

          <div v-if="phoneNumberEnabled">
            <label for="cashier-customer-phone" :class="['block text-[10px] font-black uppercase tracking-wider mb-2', errors.cashierPhone ? 'text-red-500' : 'text-gray-400']">
              {{ $t("cart.phone_label") }}
            </label>
            <input
              id="cashier-customer-phone"
              name="tel"
              type="tel"
              inputmode="tel"
              autocomplete="tel"
              autocorrect="off"
              autocapitalize="none"
              spellcheck="false"
              enterkeyhint="done"
              :value="cashierPhone"
              :placeholder="$t('cart.phone_placeholder')"
              maxlength="20"
              :aria-invalid="Boolean(errors.cashierPhone)"
              :aria-describedby="errors.cashierPhone ? 'cashier-phone-error' : undefined"
              @input="emit('update:cashierPhone', normalizeDigits(($event.target as HTMLInputElement).value).replace(/[^0-9]/g, '').slice(0, 14))"
              @blur="emit('persistFields')"
              :class="['w-full p-4 bg-gray-50 border-2 rounded-2xl outline-none focus-visible:ring-2 focus-visible:ring-green-500/30 transition-all font-bold text-gray-800 text-sm shadow-sm text-right', errors.cashierPhone ? 'border-red-400 focus:bg-white' : 'border-transparent focus:bg-white focus:border-green-500']"
            />
            <p v-if="errors.cashierPhone" id="cashier-phone-error" aria-live="polite" class="text-xs text-red-500 font-bold mt-2 px-1">{{ errors.cashierPhone }}</p>
          </div>

          <!-- Table Number Field -->
          <div v-if="tableNumberEnabled">
            <label for="cashier-table-number" :class="['block text-[10px] font-black uppercase tracking-wider mb-2', errors.tableNumber ? 'text-red-500' : 'text-gray-400']">
              {{ $t("cart.table_number_label") }}
            </label>
            <input
              id="cashier-table-number"
              name="tableNumber"
              :value="tableNumber"
              type="text"
              inputmode="numeric"
              :placeholder="$t('cart.table_number_placeholder')"
              maxlength="3"
              :aria-invalid="Boolean(errors.tableNumber)"
              @input="emit('update:tableNumber', ($event.target as HTMLInputElement).value)"
              :class="['w-full p-4 bg-gray-50 border-2 rounded-2xl outline-none focus-visible:ring-2 focus-visible:ring-green-500/30 transition-all font-bold text-gray-800 text-sm shadow-sm text-right', errors.tableNumber ? 'border-red-400 focus:bg-white' : 'border-transparent focus:bg-white focus:border-green-500']"
            />
            <p v-if="errors.tableNumber" aria-live="polite" class="text-xs text-red-500 font-bold mt-2 px-1">{{ errors.tableNumber }}</p>
          </div>

          <!-- Queue Number Field -->
          <div v-if="queueNumberEnabled">
            <label for="cashier-queue-number" :class="['block text-[10px] font-black uppercase tracking-wider mb-2', errors.queueNumber ? 'text-red-500' : 'text-gray-400']">
              {{ $t("cart.queue_number_label") }}
            </label>
            <input
              id="cashier-queue-number"
              name="queueNumber"
              :value="queueNumber"
              type="text"
              :placeholder="$t('cart.queue_number_placeholder')"
              maxlength="15"
              :aria-invalid="Boolean(errors.queueNumber)"
              @input="emit('update:queueNumber', ($event.target as HTMLInputElement).value)"
              :class="['w-full p-4 bg-gray-50 border-2 rounded-2xl outline-none focus-visible:ring-2 focus-visible:ring-green-500/30 transition-all font-bold text-gray-800 text-sm shadow-sm text-right', errors.queueNumber ? 'border-red-400 focus:bg-white' : 'border-transparent focus:bg-white focus:border-green-500']"
            />
            <p v-if="errors.queueNumber" aria-live="polite" class="text-xs text-red-500 font-bold mt-2 px-1">{{ errors.queueNumber }}</p>
          </div>
        </div>

        <div class="px-6 py-6 bg-white border-t border-gray-100 flex gap-3 pb-8 sm:pb-6">
          <button
            type="button"
            @click="emit('close')"
            class="flex-1 py-4 bg-gray-50 text-gray-500 rounded-2xl font-black border border-gray-100 hover:bg-gray-100 transition-all cursor-pointer"
            :disabled="isSubmitting"
          >
            {{ $t("common.cancel") }}
          </button>
          <button
            type="submit"
            :disabled="isSubmitting"
            class="flex-1 flex items-center justify-center py-4 bg-gray-900 text-white rounded-2xl font-black disabled:opacity-50 text-[14px] shadow-lg shadow-gray-200 cursor-pointer"
          >
            <div
              v-if="isSubmitting"
              class="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin"
            ></div>
            <span v-else>{{ modeLabel("confirm_order") }}</span>
          </button>
        </div>
        </form>
      </div>
    </div>
  </Teleport>
</template>

<script setup lang="ts">
import { normalizeDigits } from '~/utils/orderValidation'

const props = defineProps<{
  open: boolean
  businessType?: string
  phoneNumberEnabled: boolean
  tableNumberEnabled: boolean
  queueNumberEnabled: boolean
  cashierPhone: string
  tableNumber: string
  queueNumber: string
  errors: Record<string, string>
  isSubmitting: boolean
}>()

const { label: modeLabel } = useBusinessMode(() => props.businessType)

const emit = defineEmits<{
  close: []
  submit: []
  'update:cashierPhone': [value: string]
  'update:tableNumber': [value: string]
  'update:queueNumber': [value: string]
  persistFields: []
}>()
</script>
