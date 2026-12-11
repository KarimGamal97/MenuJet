<template>
  <div class="space-y-4">
    <!-- Pricing Type Selector (Custom Dropdown) -->
    <div class="space-y-2 relative">
      <div class="relative">
        <label
          class="absolute -top-2 right-3 bg-white px-1.5 text-[10px] font-black uppercase tracking-wider text-gray-400 group-focus-within:text-orange-500 transition-colors z-10 pointer-events-none flex gap-2"
        >
          <span>نوع التسعير</span>
        </label>
        <button
          type="button"
          @click="isPricingTypeDropdownOpen = !isPricingTypeDropdownOpen"
          class="w-full p-4 bg-gray-50 border-2 border-transparent rounded-2xl outline-none flex items-center justify-between font-bold text-gray-800 shadow-sm transition-all focus:border-orange-500 focus:bg-white text-sm"
        >
          <span>{{ pricingTypes.find(p => p.value === item.pricingType)?.label || $t("admin.by_size") }}</span>
          <BaseIcon
            name="chevron-down"
            class="w-4 h-4 text-orange-500 transition-transform duration-200"
            :class="{ 'rotate-180': isPricingTypeDropdownOpen }"
          />
        </button>

        <div
          v-if="isPricingTypeDropdownOpen"
          class="absolute top-full mt-2 left-0 right-0 bg-white rounded-2xl shadow-2xl border border-gray-100 overflow-hidden z-[60] animate-in slide-in-from-top-2 duration-200 p-2"
        >
          <button
            v-for="pt in pricingTypes"
            :key="pt.value"
            type="button"
            @click="
              item.pricingType = pt.value;
              isPricingTypeDropdownOpen = false;
            "
            :class="[
              'w-full text-right px-4 py-3 rounded-xl font-bold transition-colors text-sm',
              item.pricingType === pt.value
                ? 'bg-orange-600 text-white shadow-md shadow-orange-100'
                : 'text-gray-600 hover:bg-orange-50 hover:text-orange-600',
            ]"
          >
            {{ pt.label }}
          </button>
        </div>
      </div>
      <div
        v-if="isPricingTypeDropdownOpen"
        @click="isPricingTypeDropdownOpen = false"
        class="fixed inset-0 z-[55]"
      ></div>
    </div>

    <!-- By Size (sm/md/lg) -->
    <div v-if="item.pricingType === 'size'" class="space-y-2">
      <div class="flex gap-2">
        <button
          v-for="size in (['sm', 'md', 'lg'] as const)"
          :key="size"
          type="button"
          @click="item.activeSize = size"
          :class="[
            'flex-1 py-3 rounded-2xl font-bold text-sm transition-all border-2',
            item.activeSize === size
              ? 'bg-orange-600 text-white border-orange-600 shadow-md shadow-orange-100'
              : 'bg-gray-50 text-gray-400 border-transparent hover:border-orange-200 hover:text-orange-600',
          ]"
        >
          {{ size }}
        </button>
      </div>
      <div class="pt-1">
        <BaseInput
          v-model="item.prices[item.activeSize]"
          type="number"
          :label="`${$t('admin.price_word')} ${item.activeSize.toUpperCase()}`"
          oninput="if (this.value.length > 5) this.value = this.value.slice(0, 5);"
        />
      </div>
      <div class="flex gap-2 pt-1">
        <div
          v-for="s in (['sm', 'md', 'lg'] as const)"
          :key="s"
          class="flex-1 bg-gray-50 rounded-xl p-2 text-center border border-gray-100"
        >
          <p class="text-[9px] font-black text-gray-400 uppercase mb-0.5">{{ s }}</p>
          <p
            class="text-xs font-black"
            :class="item.prices[s] ? 'text-gray-700' : 'text-gray-300'"
          >
            {{ item.prices[s] || "—" }}
          </p>
        </div>
      </div>
    </div>

    <!-- By Patty / Shots (single/double/triple) -->
    <div v-else-if="item.pricingType === 'patty'" class="space-y-2">
      <div class="flex gap-2">
        <button
          v-for="p in (['single', 'double', 'triple'] as const)"
          :key="p"
          type="button"
          @click="item.activePatty = p"
          :class="[
            'flex-1 py-3 rounded-2xl font-bold text-sm transition-all border-2',
            item.activePatty === p
              ? 'bg-orange-600 text-white border-orange-600 shadow-md shadow-orange-100'
              : 'bg-gray-50 text-gray-400 border-transparent hover:border-orange-200 hover:text-orange-600',
          ]"
        >
          {{ $t(`admin.patty_${p}`) }}
        </button>
      </div>
      <div class="pt-1">
        <BaseInput
          v-model="item.prices[item.activePatty]"
          type="number"
          :label="`${$t('admin.price_word')} ${$t(`admin.patty_${item.activePatty}`)}`"
          oninput="if (this.value.length > 5) this.value = this.value.slice(0, 5);"
        />
      </div>
      <div class="flex gap-2 pt-1">
        <div
          v-for="p in (['single', 'double', 'triple'] as const)"
          :key="p"
          class="flex-1 bg-gray-50 rounded-xl p-2 text-center border border-gray-100"
        >
          <p class="text-[10px] font-black text-gray-400 mb-0.5">
            {{ $t(`admin.patty_${p}`) }}
          </p>
          <p
            class="text-xs font-black"
            :class="item.prices[p] ? 'text-gray-700' : 'text-gray-300'"
          >
            {{ item.prices[p] || '—' }}
          </p>
        </div>
      </div>
    </div>

    <!-- By Option / Variant / Count (Dynamic) -->
    <div v-else-if="item.pricingType === 'count'" class="space-y-3">
      <div class="flex text-[10px] font-black text-gray-400 uppercase tracking-wider gap-2 px-1">
        <span class="flex-1">{{ $t('admin.option_label_header') }}</span>
        <span class="w-24 text-center">{{ $t('common.price') }}</span>
        <span v-if="item.countOptions.length > 1" class="w-9"></span>
      </div>

      <div
        v-for="(opt, i) in item.countOptions"
        :key="i"
        class="flex gap-2 items-center"
      >
        <div class="flex-1 min-w-0 bg-gray-50 rounded-2xl px-4 border-2 border-transparent focus-within:border-orange-500 focus-within:bg-white transition-all">
          <input
            v-model="opt.label"
            type="text"
            maxlength="30"
            :placeholder="$t('admin.option_label_placeholder')"
            class="w-full py-3 bg-transparent outline-none font-bold text-sm text-gray-800"
          />
        </div>

        <div class="w-24 shrink-0 bg-gray-50 rounded-2xl px-3 border-2 border-transparent focus-within:border-orange-500 focus-within:bg-white transition-all">
          <input
            v-model="opt.price"
            type="number"
            :placeholder="$t('common.price')"
            class="w-full py-3 bg-transparent outline-none font-bold text-sm text-gray-800 text-center"
            oninput="if (this.value.length > 5) this.value = this.value.slice(0, 5);"
          />
        </div>

        <button
          type="button"
          v-if="item.countOptions.length > 1"
          @click="item.countOptions.splice(i, 1)"
          class="w-9 h-9 rounded-xl bg-red-50 text-red-500 hover:bg-red-500 hover:text-white flex items-center justify-center transition-colors shrink-0 cursor-pointer"
        >
          <BaseIcon name="trash" class="w-4 h-4" />
        </button>
      </div>

      <button
        type="button"
        @click="item.countOptions.push({ label: '', price: '' })"
        class="w-full py-3 rounded-2xl border-2 border-dashed border-orange-200 text-orange-600 font-bold text-xs hover:bg-orange-50 transition-all flex items-center justify-center gap-2 cursor-pointer"
      >
        <span>{{ $t('admin.add_another_option') }}</span>
      </button>
    </div>

    <!-- By Weight (Dynamic) -->
    <div v-else-if="item.pricingType === 'weight'" class="space-y-3">
      <div class="flex text-[10px] font-black text-gray-400 uppercase tracking-wider gap-2 px-1">
        <span class="flex-1">الوزن (مثال: 1/8 كيلو، 1/4 كيلو..)</span>
        <span class="w-24 text-center">السعر</span>
        <span class="w-9"></span>
      </div>

      <div
        v-for="(opt, i) in item.weightOptions"
        :key="i"
        class="flex gap-2 items-center"
      >
        <div class="flex-1 bg-gray-50 rounded-2xl px-4 border-2 border-transparent focus-within:border-orange-500 focus-within:bg-white transition-all">
          <input
            v-model="opt.label"
            type="text"
            :placeholder="['1/8 كيلو', '1/4 كيلو', 'كيلو'][i] || `وزن ${i + 1}`"
            class="w-full py-3 bg-transparent outline-none font-bold text-sm text-gray-800"
          />
        </div>

        <div class="w-24 bg-gray-50 rounded-2xl px-3 border-2 border-transparent focus-within:border-orange-500 focus-within:bg-white transition-all">
          <input
            v-model="opt.price"
            type="number"
            placeholder="السعر"
            class="w-full py-3 bg-transparent outline-none font-bold text-sm text-gray-800 text-center"
            oninput="if (this.value.length > 5) this.value = this.value.slice(0, 5);"
          />
        </div>

        <button
          type="button"
          v-if="item.weightOptions.length > 1"
          @click="item.weightOptions.splice(i, 1)"
          class="w-9 h-9 rounded-xl bg-red-50 text-red-500 hover:bg-red-500 hover:text-white flex items-center justify-center transition-colors shrink-0 cursor-pointer"
        >
          <BaseIcon name="trash" class="w-4 h-4" />
        </button>
      </div>

      <button
        type="button"
        @click="item.weightOptions.push({ label: '', price: '' })"
        class="w-full py-3 rounded-2xl border-2 border-dashed border-orange-200 text-orange-600 font-bold text-xs hover:bg-orange-50 transition-all flex items-center justify-center gap-2 cursor-pointer"
      >
        <span>+ إضافة وزن آخر</span>
      </button>
    </div>

    <!-- Fixed Price -->
    <div v-else class="space-y-2">
      <BaseInput
        v-model="item.fixedPrice"
        type="number"
        :label="$t('admin.fixed_price')"
        oninput="if (this.value.length > 5) this.value = this.value.slice(0, 5);"
      />
    </div>

    <!-- Optional Old Price (Before Discount) -->
    <div class="space-y-1.5">
      <div class="flex items-center justify-between gap-2">
        <BaseInput
          v-model="item.oldPrice"
          type="number"
          :label="$t('admin.old_price_label')"
          :placeholder="$t('admin.old_price_placeholder')"
          class="flex-1"
          oninput="if (this.value.length > 5) this.value = this.value.slice(0, 5);"
        />
        <span
          v-if="discountPreviewPercent > 0"
          class="px-3 py-2 rounded-xl bg-red-50 text-red-600 border border-red-200 text-xs font-black shrink-0"
        >
          {{ $t('admin.discount_preview', { percent: discountPreviewPercent }) }}
        </span>
      </div>
      <p
        v-if="isOldPriceInvalid"
        class="text-[11px] font-bold text-red-500 px-1"
      >
        {{ $t('admin.old_price_invalid_hint') }}
      </p>
    </div>
  </div>
</template>

<script setup lang="ts">
const { t } = useI18n()

const props = defineProps<{
  item: any
}>()

const isPricingTypeDropdownOpen = ref(false)

const currentMinPrice = computed(() => {
  const it = props.item
  if (!it) return 0
  if (it.pricingType === 'fixed') return Number(it.fixedPrice || 0)
  if (it.pricingType === 'size') {
    const vals = ['sm', 'md', 'lg'].map((s) => Number(it.prices?.[s] || 0)).filter((n) => n > 0)
    return vals.length ? Math.min(...vals) : 0
  }
  if (it.pricingType === 'patty') {
    const vals = ['single', 'double', 'triple'].map((p) => Number(it.prices?.[p] || 0)).filter((n) => n > 0)
    return vals.length ? Math.min(...vals) : 0
  }
  const src = it.pricingType === 'weight' ? it.weightOptions : it.countOptions
  const vals = (src || []).map((o: any) => Number(o?.price || 0)).filter((n: number) => n > 0)
  return vals.length ? Math.min(...vals) : 0
})

const discountPreviewPercent = computed(() => {
  const oldP = Number(props.item?.oldPrice || 0)
  const curP = currentMinPrice.value
  if (!oldP || !curP || oldP <= curP) return 0
  return Math.round(((oldP - curP) / oldP) * 100)
})

const isOldPriceInvalid = computed(() => {
  const raw = String(props.item?.oldPrice ?? '').trim()
  if (!raw) return false
  const oldP = Number(raw)
  return !Number.isFinite(oldP) || oldP <= currentMinPrice.value
})

const pricingTypes = computed(() => [
  { value: 'size', label: t('admin.by_size') },
  { value: 'patty', label: t('admin.by_patty') },
  { value: 'weight', label: t('admin.by_weight') },
  { value: 'count', label: t('admin.by_count') },
  { value: 'fixed', label: t('admin.by_fixed') },
])
</script>
