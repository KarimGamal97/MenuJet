<template>
  <div class="md:col-span-2 pt-6 border-t border-gray-100 mt-4">
    <div class="flex items-center justify-between gap-3 mb-4 px-1">
      <div class="flex items-center gap-3">
        <div class="w-10 h-10 rounded-xl bg-red-50 flex items-center justify-center shrink-0">
          <BaseIcon name="sparkles" class="w-5 h-5 text-red-600" />
        </div>
        <div class="min-w-0">
          <div class="flex items-center gap-2 flex-wrap">
            <label class="text-sm font-bold text-gray-800 block">{{ $t('admin.global_discounts_title') }}</label>
            <span class="inline-flex items-center gap-1 text-[10px] bg-amber-100 text-amber-800 px-2.5 py-0.5 rounded-full font-black whitespace-nowrap shrink-0">
              <BaseIcon name="crown" class="w-3 h-3 shrink-0" />
              {{ $t('plans.pro_name') }}
            </span>
          </div>
          <p class="text-[10px] text-gray-400 font-bold mt-0.5">
            {{ $t('admin.global_discounts_subtitle') }}
          </p>
        </div>
      </div>
    </div>

    <div class="bg-gray-50/50 rounded-3xl border border-gray-100 p-4 space-y-4">
      <div v-if="!isPro">
        <BaseToggle
          :modelValue="false"
          :label="$t('admin.global_discounts_add')"
          :locked="true"
          :badge="$t('plans.pro_badge_short')"
          @lock-click="emit('openUpgrade', $t('admin.global_discounts_title'), $t('plans.pro_badge_short'), $t('admin.global_discounts_lock_msg'))"
          class="!bg-white"
        />
      </div>

      <template v-else>
        <div v-if="rules.length === 0" class="bg-white rounded-2xl border border-dashed border-gray-200 p-4 text-center">
          <p class="text-xs font-bold text-gray-500">
            {{ $t('admin.global_discounts_empty') }}
          </p>
        </div>

        <div
          v-for="(rule, idx) in rules"
          :key="rule.id"
          class="bg-white rounded-2xl border border-gray-200/80 p-4 space-y-3.5"
        >
          <!-- Header row: enable switch + status pill + delete -->
          <div class="flex items-center justify-between gap-2 flex-wrap">
            <div class="flex items-center gap-2.5 flex-wrap">
              <BaseToggle
                v-model="rule.enabled"
                :label="rule.label?.trim() || $t('admin.global_discounts_rule_default', { index: idx + 1 })"
                class="!p-0 !bg-transparent !border-0"
              />
              <span
                :class="[
                  'inline-flex items-center px-2.5 py-0.5 rounded-full text-[10px] font-black',
                  statusClass(rule),
                ]"
              >
                {{ $t(`admin.global_discounts_status_${ruleStatus(rule)}`) }}
              </span>
            </div>

            <button
              type="button"
              @click="removeRule(idx)"
              class="w-8 h-8 rounded-xl bg-red-50 hover:bg-red-100 text-red-600 flex items-center justify-center transition-colors cursor-pointer shrink-0"
              :aria-label="$t('admin.global_discounts_delete')"
              :title="$t('admin.global_discounts_delete')"
            >
              <BaseIcon name="trash" class="w-4 h-4" />
            </button>
          </div>

          <!-- Row 1: Label + Percent -->
          <div class="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div class="sm:col-span-2 space-y-1">
              <label class="text-[11px] font-bold text-gray-600 block px-0.5">
                {{ $t('admin.global_discounts_label') }}
              </label>
              <input
                v-model="rule.label"
                type="text"
                :placeholder="$t('admin.global_discounts_label_placeholder')"
                class="w-full px-3.5 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-xs font-bold text-gray-800 outline-none focus:ring-2 focus:ring-orange-500 focus:bg-white transition-all"
              />
            </div>

            <div class="space-y-1">
              <label class="text-[11px] font-bold text-gray-600 block px-0.5">
                {{ $t('admin.global_discounts_percent') }}
              </label>
              <div
                dir="ltr"
                class="flex items-center bg-gray-50 border border-gray-200 rounded-xl overflow-hidden focus-within:ring-2 focus-within:ring-orange-500 focus-within:bg-white transition-all"
              >
                <input
                  v-model.number="rule.percent"
                  type="number"
                  min="1"
                  max="90"
                  class="w-full min-w-0 px-3 py-2.5 bg-transparent text-xs font-black text-gray-800 outline-none"
                />
                <span
                  class="px-3 self-stretch flex items-center bg-gray-100/80 border-l border-gray-200 text-xs font-black text-gray-500 select-none shrink-0"
                >
                  %
                </span>
              </div>
            </div>
          </div>

          <!-- Row 2: Start & End Date/Time -->
          <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div class="space-y-1">
              <label class="text-[11px] font-bold text-gray-600 block px-0.5">
                {{ $t('admin.announcement_starts_at') }}
              </label>
              <input
                v-model="rule.starts_at"
                type="datetime-local"
                dir="ltr"
                class="w-full px-3 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-xs font-bold text-gray-800 outline-none focus:ring-2 focus:ring-orange-500 focus:bg-white transition-all"
              />
            </div>

            <div class="space-y-1">
              <label class="text-[11px] font-bold text-gray-600 block px-0.5">
                {{ $t('admin.announcement_ends_at') }}
              </label>
              <input
                v-model="rule.ends_at"
                type="datetime-local"
                dir="ltr"
                :min="rule.starts_at || undefined"
                class="w-full px-3 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-xs font-bold text-gray-800 outline-none focus:ring-2 focus:ring-orange-500 focus:bg-white transition-all"
              />
            </div>
          </div>

          <!-- Row 3: Optional Daily Happy Hour Window -->
          <div class="bg-gray-50/80 rounded-xl p-3 border border-gray-100 space-y-2">
            <div class="flex items-center justify-between gap-2 flex-wrap">
              <span class="text-[11px] font-black text-gray-700">
                {{ $t('admin.global_discounts_daily_title') }}
              </span>
              <button
                v-if="rule.daily_start_time || rule.daily_end_time"
                type="button"
                @click="clearDailyWindow(rule)"
                class="text-[11px] font-black text-gray-500 hover:text-red-600 transition-colors cursor-pointer"
              >
                {{ $t('admin.announcement_clear_schedule') }}
              </button>
            </div>

            <div class="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <div class="space-y-1">
                <label class="text-[10px] font-bold text-gray-500 block px-0.5">
                  {{ $t('admin.global_discounts_daily_start') }}
                </label>
                <input
                  v-model="rule.daily_start_time"
                  type="time"
                  dir="ltr"
                  class="w-full px-3 py-2 bg-white border border-gray-200 rounded-xl text-xs font-bold text-gray-800 outline-none focus:ring-2 focus:ring-orange-500 transition-all"
                />
              </div>
              <div class="space-y-1">
                <label class="text-[10px] font-bold text-gray-500 block px-0.5">
                  {{ $t('admin.global_discounts_daily_end') }}
                </label>
                <input
                  v-model="rule.daily_end_time"
                  type="time"
                  dir="ltr"
                  class="w-full px-3 py-2 bg-white border border-gray-200 rounded-xl text-xs font-bold text-gray-800 outline-none focus:ring-2 focus:ring-orange-500 transition-all"
                />
              </div>
            </div>

            <p class="text-[10px] font-medium text-gray-400">
              {{ $t('admin.global_discounts_daily_hint') }}
            </p>
          </div>

          <!-- Row 4: Excluded Categories -->
          <div v-if="categoriesList.length > 0" class="space-y-1.5">
            <label class="text-[11px] font-bold text-gray-600 block px-0.5">
              {{ $t('admin.global_discounts_excluded_cats') }}
            </label>
            <div class="flex flex-wrap gap-1.5">
              <button
                v-for="cat in categoriesList"
                :key="cat"
                type="button"
                @click="toggleExcludedCategory(rule, cat)"
                :class="[
                  'px-3 py-1 rounded-xl text-[11px] font-black border transition-all cursor-pointer',
                  isCategoryExcluded(rule, cat)
                    ? 'bg-red-50 border-red-200 text-red-700 line-through'
                    : 'bg-gray-50 border-gray-200 text-gray-700 hover:border-orange-300',
                ]"
              >
                {{ cat }}
              </button>
            </div>
          </div>

          <!-- Row 5: Mutually Exclusive Offer Categories -->
          <div v-if="categoriesList.length > 0" class="space-y-2 pt-2 border-t border-gray-100">
            <div>
              <label class="text-[11px] font-bold text-gray-600 block px-0.5">
                {{ $t('admin.global_discounts_exclusive_cats') }}
              </label>
              <p class="text-[10px] font-medium text-gray-400 px-0.5 mt-0.5">
                {{ $t('admin.global_discounts_exclusive_cats_hint') }}
              </p>
            </div>
            <div class="flex flex-wrap gap-1.5">
              <button
                v-for="cat in categoriesList"
                :key="`excl-${cat}`"
                type="button"
                @click="toggleExclusiveCategory(rule, cat)"
                :class="[
                  'px-3 py-1 rounded-xl text-[11px] font-black border transition-all cursor-pointer',
                  isCategoryExclusive(rule, cat)
                    ? 'bg-amber-50 border-amber-300 text-amber-800'
                    : 'bg-gray-50 border-gray-200 text-gray-700 hover:border-amber-300',
                ]"
              >
                {{ cat }}
              </button>
            </div>
            <BaseToggle
              v-if="Array.isArray(rule.exclusive_categories) && rule.exclusive_categories.length > 0"
              :modelValue="rule.exclusive_requires_other_item !== false"
              @update:modelValue="rule.exclusive_requires_other_item = $event"
              :label="$t('admin.global_discounts_exclusive_requires_other')"
              class="!bg-amber-50/50 !border-amber-200/70"
            />
          </div>
        </div>

        <BaseButton
          v-if="rules.length < 5"
          type="button"
          variant="outline"
          size="md"
          fullWidth
          @click="addRule"
          class="!rounded-2xl !font-black"
        >
          <span class="inline-flex items-center justify-center gap-2">
            <BaseIcon name="plus" class="w-4 h-4" />
            <span>{{ $t('admin.global_discounts_add') }}</span>
          </span>
        </BaseButton>

        <p class="text-[11px] font-medium text-gray-400 leading-relaxed px-1">
          {{ $t('admin.global_discounts_overlap_hint') }}
        </p>
      </template>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import type { MenuDiscountRule } from '~/types'
import { getDiscountRuleStatus } from '~/utils/menuDiscounts'

const props = defineProps<{
  form: Record<string, any>
  isPro: boolean
}>()

const emit = defineEmits<{
  openUpgrade: [featureName: string, badge: string, customMsg: string]
}>()

const rules = computed<MenuDiscountRule[]>(() => {
  if (!Array.isArray(props.form.menu_discounts)) {
    props.form.menu_discounts = []
  }
  return props.form.menu_discounts
})

const categoriesList = computed<string[]>(() =>
  Array.isArray(props.form.categories) ? props.form.categories : [],
)

const addRule = () => {
  if (rules.value.length >= 5) return
  rules.value.push({
    id: `disc_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    label: '',
    percent: 15,
    enabled: true,
    starts_at: '',
    ends_at: '',
    daily_start_time: '',
    daily_end_time: '',
    timezone: 'Africa/Cairo',
    excluded_categories: [],
    exclusive_categories: [],
    exclusive_requires_other_item: true,
  })
}

const removeRule = (index: number) => {
  rules.value.splice(index, 1)
}

const clearDailyWindow = (rule: MenuDiscountRule) => {
  rule.daily_start_time = ''
  rule.daily_end_time = ''
}

const isCategoryExcluded = (rule: MenuDiscountRule, cat: string) =>
  Array.isArray(rule.excluded_categories) && rule.excluded_categories.includes(cat)

const toggleExcludedCategory = (rule: MenuDiscountRule, cat: string) => {
  if (!Array.isArray(rule.excluded_categories)) {
    rule.excluded_categories = []
  }
  const idx = rule.excluded_categories.indexOf(cat)
  if (idx >= 0) {
    rule.excluded_categories.splice(idx, 1)
  } else {
    rule.excluded_categories.push(cat)
  }
}

const isCategoryExclusive = (rule: MenuDiscountRule, cat: string) =>
  Array.isArray(rule.exclusive_categories) && rule.exclusive_categories.includes(cat)

const toggleExclusiveCategory = (rule: MenuDiscountRule, cat: string) => {
  if (!Array.isArray(rule.exclusive_categories)) {
    rule.exclusive_categories = []
  }
  const idx = rule.exclusive_categories.indexOf(cat)
  if (idx >= 0) {
    rule.exclusive_categories.splice(idx, 1)
  } else {
    if (rule.exclusive_categories.length === 0 && rule.exclusive_requires_other_item === undefined) {
      rule.exclusive_requires_other_item = true
    }
    rule.exclusive_categories.push(cat)
  }
}

const ruleStatus = (rule: MenuDiscountRule) => {
  const toIso = (val?: string | null) => {
    if (!val || !val.trim()) return null
    const d = new Date(val)
    return Number.isNaN(d.getTime()) ? null : d.toISOString()
  }
  return getDiscountRuleStatus(
    {
      ...rule,
      starts_at: toIso(rule.starts_at),
      ends_at: toIso(rule.ends_at),
    },
    Date.now(),
  )
}

const statusClass = (rule: MenuDiscountRule) => {
  const st = ruleStatus(rule)
  if (st === 'active') return 'bg-emerald-100 text-emerald-700'
  if (st === 'scheduled') return 'bg-amber-100 text-amber-800'
  if (st === 'expired') return 'bg-red-100 text-red-700'
  return 'bg-gray-100 text-gray-500'
}
</script>
