<template>
  <section id="pricing" class="py-24 bg-gradient-to-b from-slate-50/70 via-white to-orange-50/20 dark:from-slate-900 dark:via-slate-950 dark:to-slate-900 relative overflow-hidden transition-colors duration-300" :dir="$i18n.locale === 'ar' ? 'rtl' : 'ltr'">
    <div class="container mx-auto px-4 sm:px-6">
      
      <!-- Main Header -->
      <div class="text-center max-w-3xl mx-auto mb-12">
        <h2 class="text-4xl md:text-5xl font-black text-slate-900 dark:text-white mb-4 tracking-tight">
          {{ $t('pricing.title') }}
        </h2>
        <p class="text-slate-600 dark:text-slate-400 text-lg md:text-xl font-medium">
          {{ $t('pricing.subtitle') }}
        </p>
      </div>

      <!-- Controls: Currency Selector & Billing Cycle Toggle -->
      <div class="flex flex-col sm:flex-row items-center justify-center gap-4 mb-16">
        
        <!-- Currency Selector (Egypt / Saudi Arabia) -->
        <div class="inline-flex items-center bg-slate-100 dark:bg-slate-900 p-1.5 rounded-2xl border border-slate-200/80 dark:border-slate-800 gap-1.5 shadow-inner">
          <button
            type="button"
            @click="selectedCurrency = 'EGP'"
            :class="[
              'py-2 px-4 rounded-xl text-xs sm:text-sm font-black transition-all duration-200 flex items-center justify-center gap-2 cursor-pointer',
              selectedCurrency === 'EGP'
                ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-md shadow-slate-900/10 border border-slate-200/60 dark:border-slate-700'
                : 'text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200'
            ]"
          >
            <svg class="w-5 h-3.5 rounded-xs shadow-xs shrink-0 border border-slate-200/60 dark:border-slate-700" viewBox="0 0 30 20" fill="none">
              <rect width="30" height="6.66" fill="#C8102E"/>
              <rect y="6.66" width="30" height="6.66" fill="#FFFFFF"/>
              <rect y="13.33" width="30" height="6.67" fill="#000000"/>
              <circle cx="15" cy="10" r="1.8" fill="#C69214"/>
            </svg>
            <span>{{ $t('pricing.currency_egp') }}</span>
          </button>

          <button
            type="button"
            @click="selectedCurrency = 'SAR'"
            :class="[
              'py-2 px-4 rounded-xl text-xs sm:text-sm font-black transition-all duration-200 flex items-center justify-center gap-2 cursor-pointer',
              selectedCurrency === 'SAR'
                ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-md shadow-slate-900/10 border border-slate-200/60 dark:border-slate-700'
                : 'text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200'
            ]"
          >
            <svg class="w-5 h-3.5 rounded-xs shadow-xs shrink-0" viewBox="0 0 30 20" fill="none">
              <rect width="30" height="20" fill="#006C35"/>
              <path d="M8 12.5H22V13.5H8V12.5Z" fill="#FFFFFF"/>
              <path d="M10 9.5H20V11H10V9.5Z" fill="#FFFFFF" opacity="0.85"/>
            </svg>
            <span>{{ $t('pricing.currency_sar') }}</span>
          </button>
        </div>

        <!-- Monthly / Yearly Toggle -->
        <div class="inline-flex items-center bg-slate-100 dark:bg-slate-900 p-1.5 rounded-2xl border border-slate-200/80 dark:border-slate-800 gap-1.5 shadow-inner">
          <button
            type="button"
            @click="billingCycle = 'monthly'"
            :class="[
              'py-2 px-5 rounded-xl text-xs sm:text-sm font-black transition-all duration-200 cursor-pointer',
              billingCycle === 'monthly'
                ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-md shadow-slate-900/10 border border-transparent dark:border-slate-700'
                : 'text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200'
            ]"
          >
            {{ $t('pricing.monthly') }}
          </button>

          <button
            type="button"
            @click="billingCycle = 'yearly'"
            :class="[
              'py-2 px-5 rounded-xl text-xs sm:text-sm font-black transition-all duration-200 flex items-center gap-2 cursor-pointer',
              billingCycle === 'yearly'
                ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-md shadow-slate-900/10 border border-transparent dark:border-slate-700'
                : 'text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200'
            ]"
          >
            <span>{{ $t('pricing.yearly') }}</span>
            <span class="bg-emerald-100 dark:bg-emerald-500/20 text-emerald-700 dark:text-emerald-300 text-[10px] font-black px-2 py-0.5 rounded-full">
              {{ $t('pricing.save_badge') }}
            </span>
          </button>
        </div>

      </div>

      <!-- Plans Grid (2 Cards) -->
      <div class="grid grid-cols-1 lg:grid-cols-2 gap-8 lg:gap-10 max-w-5xl mx-auto items-stretch">

        <!-- 1. Basic Plan -->
        <div class="bg-white dark:bg-slate-900 rounded-[2.5rem] p-8 sm:p-10 border-2 border-slate-200/80 dark:border-slate-800 shadow-lg hover:shadow-xl hover:border-slate-300 dark:hover:border-slate-700 transition-all duration-300 flex flex-col justify-between relative group">
          <div>
            <!-- Icon -->
            <div class="w-14 h-14 bg-amber-50 dark:bg-amber-500/15 text-amber-600 dark:text-amber-400 rounded-2xl flex items-center justify-center mb-6 shadow-sm">
              <BaseIcon name="briefcase" class="w-7 h-7 text-amber-600 dark:text-amber-400" />
            </div>

            <!-- Title & Description -->
            <h3 class="text-2xl sm:text-3xl font-black text-slate-900 dark:text-white mb-2">
              {{ $t('pricing.basic.title') }}
            </h3>
            <p class="text-slate-500 dark:text-slate-400 text-sm font-medium leading-relaxed mb-6 lg:min-h-[2.85rem]">
              {{ $t('pricing.basic.desc') }}
            </p>

            <!-- Price -->
            <div class="mb-7 pb-6 border-b border-slate-100 dark:border-slate-800">
              <div class="flex items-baseline gap-1.5">
                <span class="text-4xl sm:text-5xl font-black text-slate-900 dark:text-white tracking-tight">
                  {{ currentPrices.basic[billingCycle].price.toLocaleString() }}
                </span>
                <span class="text-slate-600 dark:text-slate-300 text-base font-bold">{{ currencySymbol }}</span>
                <span class="text-slate-600 dark:text-slate-300 text-sm font-bold">/ {{ billingCycle === 'yearly' ? $t('pricing.per_year') : $t('pricing.per_month') }}</span>
              </div>
              <p
                :class="[
                  'text-xs font-bold mt-2',
                  billingCycle === 'yearly' ? 'text-emerald-700 dark:text-emerald-400' : 'text-slate-600 dark:text-slate-300'
                ]"
              >
                {{ billingCycle === 'yearly' ? basicYearlyNote : basicDailyNote }}
              </p>
            </div>

            <!-- Basic Features List -->
            <ul class="space-y-3.5 mb-8 text-sm font-bold text-slate-700 dark:text-slate-200">
              <li
                v-for="featKey in basicFeatures"
                :key="featKey"
                class="flex items-center gap-3"
              >
                <div class="w-5 h-5 rounded-full bg-emerald-100 dark:bg-emerald-500/20 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0">
                  <BaseIcon name="check" class="w-3.5 h-3.5 stroke-[2.5]" />
                </div>
                <span>{{ $t(featKey) }}</span>
              </li>
            </ul>
          </div>

          <!-- Subscribe Button -->
          <div>
            <NuxtLink
              :to="localePath('/login?mode=signup')"
              class="w-full bg-slate-900 dark:bg-slate-800 hover:bg-slate-800 dark:hover:bg-slate-700 border border-transparent dark:border-slate-700 text-white font-black py-4 rounded-2xl text-center shadow-lg transition-all duration-200 transform active:scale-98 text-base block cursor-pointer"
            >
              {{ $t('pricing.cta_start') }}
            </NuxtLink>
            <p class="text-[11px] font-bold text-slate-600 dark:text-slate-400 text-center mt-2.5">
              {{ $t('pricing.cta_subtext') }}
            </p>
          </div>
        </div>

        <!-- 2. Pro Plan -->
        <div class="bg-white dark:bg-slate-900 rounded-[2.5rem] p-8 sm:p-10 border-2 border-orange-500/90 dark:border-orange-500/80 shadow-2xl shadow-orange-500/10 hover:shadow-orange-500/15 transition-all duration-300 flex flex-col justify-between relative group">
          
          <!-- Most Popular Badge -->
          <div class="absolute -top-4 right-8 bg-gradient-to-r from-orange-500 to-amber-500 text-white text-xs font-black px-4 py-1.5 rounded-full shadow-md shadow-orange-500/20 flex items-center gap-1.5">
            <span>{{ $t('pricing.pro.popular_badge') }}</span>
          </div>

          <div>
            <!-- Icon -->
            <div class="w-14 h-14 bg-orange-100 dark:bg-orange-500/20 text-orange-600 dark:text-orange-400 rounded-2xl flex items-center justify-center mb-6 shadow-sm">
              <BaseIcon name="bolt" class="w-7 h-7 text-orange-600 dark:text-orange-400" />
            </div>

            <!-- Title & Description -->
            <h3 class="text-2xl sm:text-3xl font-black text-slate-900 dark:text-white mb-2">
              {{ $t('pricing.pro.title') }}
            </h3>
            <p class="text-slate-500 dark:text-slate-400 text-sm font-medium leading-relaxed mb-6 lg:min-h-[2.85rem]">
              {{ $t('pricing.pro.desc') }}
            </p>

            <!-- Price -->
            <div class="mb-7 pb-6 border-b border-slate-100 dark:border-slate-800">
              <div class="flex items-baseline gap-1.5">
                <span class="text-4xl sm:text-5xl font-black text-slate-900 dark:text-white tracking-tight">
                  {{ currentPrices.pro[billingCycle].price.toLocaleString() }}
                </span>
                <span class="text-slate-600 dark:text-slate-300 text-base font-bold">{{ currencySymbol }}</span>
                <span class="text-slate-600 dark:text-slate-300 text-sm font-bold">/ {{ billingCycle === 'yearly' ? $t('pricing.per_year') : $t('pricing.per_month') }}</span>
              </div>
              <p
                :class="[
                  'text-xs font-bold mt-2',
                  billingCycle === 'yearly' ? 'text-emerald-700 dark:text-emerald-400' : 'text-orange-700 dark:text-orange-400'
                ]"
              >
                {{ billingCycle === 'yearly' ? proYearlyNote : proDailyNote }}
              </p>
            </div>

            <!-- Basic Features Included Badge -->
            <div class="bg-orange-50 dark:bg-orange-500/15 border border-orange-200/70 dark:border-orange-500/30 text-orange-800 dark:text-orange-300 text-xs font-black p-2.5 rounded-xl text-center mb-6 flex items-center justify-center gap-1.5">
              <span>{{ $t('pricing.pro.includes_basic') }}</span>
            </div>

            <!-- Pro Extra Features List (Value-Ordered) -->
            <ul class="space-y-3.5 mb-8 text-sm font-bold text-slate-700 dark:text-slate-200">
              <li
                v-for="featKey in proFeatures"
                :key="featKey"
                class="flex items-center gap-3"
              >
                <div class="w-5 h-5 rounded-full bg-emerald-100 dark:bg-emerald-500/20 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0">
                  <BaseIcon name="check" class="w-3.5 h-3.5 stroke-[2.5]" />
                </div>
                <span>{{ $t(featKey) }}</span>
              </li>
            </ul>
          </div>

          <!-- Pro Subscribe Button -->
          <div>
            <NuxtLink
              :to="localePath('/login?mode=signup')"
              class="w-full bg-gradient-to-r from-orange-600 to-amber-600 hover:from-orange-700 hover:to-amber-700 text-white font-black py-4 rounded-2xl text-center shadow-lg shadow-orange-500/25 transition-all duration-200 transform active:scale-98 text-base block cursor-pointer"
            >
              {{ $t('pricing.cta_start') }}
            </NuxtLink>
            <p class="text-[11px] font-bold text-slate-600 dark:text-slate-400 text-center mt-2.5">
              {{ $t('pricing.cta_subtext') }}
            </p>
          </div>
        </div>

      </div>

      <!-- Compare All Features Toggle Button -->
      <div class="mt-10 text-center">
        <button
          type="button"
          @click="showComparisonTable = !showComparisonTable"
          :aria-expanded="showComparisonTable"
          class="inline-flex items-center gap-2.5 px-6 py-3 rounded-2xl border-2 border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 hover:border-orange-400 dark:hover:border-orange-500 text-slate-800 dark:text-slate-100 text-sm font-black shadow-xs transition-all cursor-pointer"
        >
          <span>{{ showComparisonTable ? $t('pricing.compare_toggle_close') : $t('pricing.compare_toggle_open') }}</span>
          <BaseIcon
            name="chevron-down"
            :class="['w-4 h-4 text-orange-600 dark:text-orange-400 transition-transform duration-300 stroke-[2.5]', showComparisonTable ? 'rotate-180' : '']"
          />
        </button>
      </div>

      <!-- Expandable Categorized Feature Comparison Table -->
      <Transition
        enter-active-class="transition-all duration-300 ease-out"
        enter-from-class="opacity-0 -translate-y-3"
        enter-to-class="opacity-100 translate-y-0"
        leave-active-class="transition-all duration-200 ease-in"
        leave-from-class="opacity-100 translate-y-0"
        leave-to-class="opacity-0 -translate-y-2"
      >
        <div
          v-if="showComparisonTable"
          class="mt-8 max-w-5xl mx-auto bg-white dark:bg-slate-900 rounded-[2rem] border border-slate-200/80 dark:border-slate-800 shadow-xl overflow-hidden"
        >
          <div class="overflow-x-auto">
            <table class="w-full text-start border-collapse min-w-[540px]">
              <thead>
                <tr class="bg-slate-50 dark:bg-slate-800/80 border-b border-slate-200/80 dark:border-slate-800">
                  <th class="py-4 px-5 text-start text-xs sm:text-sm font-black text-slate-700 dark:text-slate-200 w-1/2">
                    {{ $t('pricing.compare_col_feature') }}
                  </th>
                  <th class="py-4 px-4 text-center text-xs sm:text-sm font-black text-slate-800 dark:text-slate-100 w-1/4">
                    {{ $t('pricing.basic.title') }}
                    <span class="block text-[11px] font-bold text-slate-500 dark:text-slate-400 mt-0.5">
                      {{ currentPrices.basic[billingCycle].price.toLocaleString() }} {{ currencySymbol }}
                    </span>
                  </th>
                  <th class="py-4 px-4 text-center text-xs sm:text-sm font-black text-orange-700 dark:text-orange-400 bg-orange-50/70 dark:bg-orange-500/10 w-1/4">
                    {{ $t('pricing.pro.title') }}
                    <span class="block text-[11px] font-bold text-orange-600/80 dark:text-orange-300 mt-0.5">
                      {{ currentPrices.pro[billingCycle].price.toLocaleString() }} {{ currencySymbol }}
                    </span>
                  </th>
                </tr>
              </thead>
              <tbody>
                <template v-for="group in comparisonSections" :key="group.titleKey">
                  <tr class="bg-slate-100/70 dark:bg-slate-800/40 border-y border-slate-200/60 dark:border-slate-800">
                    <td colspan="3" class="py-2.5 px-5 text-xs font-black text-slate-800 dark:text-slate-100 tracking-wide">
                      {{ $t(group.titleKey) }}
                    </td>
                  </tr>
                  <tr
                    v-for="row in group.rows"
                    :key="row.labelKey"
                    class="border-b border-slate-100 dark:border-slate-800/80 last:border-b-0 hover:bg-slate-50/60 dark:hover:bg-slate-800/30 transition-colors"
                  >
                    <td class="py-3.5 px-5 text-xs sm:text-sm font-bold text-slate-700 dark:text-slate-200">
                      {{ $t(row.labelKey) }}
                    </td>
                    <!-- Basic Cell -->
                    <td class="py-3.5 px-4 text-center">
                      <span
                        v-if="typeof row.basic === 'string'"
                        class="text-xs font-bold text-slate-700 dark:text-slate-200"
                      >
                        {{ $t(row.basic) }}
                      </span>
                      <span
                        v-else-if="row.basic"
                        class="w-6 h-6 rounded-full bg-emerald-100 dark:bg-emerald-500/20 text-emerald-600 dark:text-emerald-400 inline-flex items-center justify-center"
                        aria-label="Included"
                      >
                        <BaseIcon name="check" class="w-3.5 h-3.5 stroke-[2.5]" />
                      </span>
                      <span
                        v-else
                        class="w-6 h-6 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-400 dark:text-slate-500 inline-flex items-center justify-center opacity-70"
                        aria-label="Not included"
                      >
                        <BaseIcon name="close" class="w-3.5 h-3.5 stroke-[2.5]" />
                      </span>
                    </td>
                    <!-- Pro Cell -->
                    <td class="py-3.5 px-4 text-center bg-orange-50/35 dark:bg-orange-500/5">
                      <span
                        v-if="typeof row.pro === 'string'"
                        class="text-xs font-black text-orange-700 dark:text-orange-400"
                      >
                        {{ $t(row.pro) }}
                      </span>
                      <span
                        v-else-if="row.pro"
                        class="w-6 h-6 rounded-full bg-emerald-100 dark:bg-emerald-500/20 text-emerald-600 dark:text-emerald-400 inline-flex items-center justify-center"
                        aria-label="Included"
                      >
                        <BaseIcon name="check" class="w-3.5 h-3.5 stroke-[2.5]" />
                      </span>
                      <span
                        v-else
                        class="w-6 h-6 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-400 dark:text-slate-500 inline-flex items-center justify-center opacity-70"
                        aria-label="Not included"
                      >
                        <BaseIcon name="close" class="w-3.5 h-3.5 stroke-[2.5]" />
                      </span>
                    </td>
                  </tr>
                </template>
              </tbody>
            </table>
          </div>
        </div>
      </Transition>

      <!-- Footer Note (Guarantee & 14-day Free Trial) -->
      <div class="mt-16 text-center max-w-2xl mx-auto flex flex-col items-center gap-5">
        <div class="flex items-center justify-center gap-2 text-slate-500 dark:text-slate-400 text-sm md:text-base font-medium">
          <BaseIcon name="shield-check" class="w-4 h-4 text-emerald-500 shrink-0" />
          <span>{{ $t('pricing.footer.guarantee') }}</span>
        </div>

        <NuxtLink
          to="/login?mode=signup"
          class="inline-flex items-center justify-center gap-3 bg-gradient-to-r from-slate-900 to-slate-800 dark:from-slate-800 dark:to-slate-700 hover:from-slate-800 hover:to-slate-700 dark:hover:from-slate-700 dark:hover:to-slate-600 border border-transparent dark:border-slate-700 text-white font-black text-base md:text-lg py-4 px-10 rounded-2xl shadow-xl shadow-slate-900/10 transition-all duration-300 transform hover:-translate-y-1 active:scale-98 cursor-pointer"
        >
          <BaseIcon name="bolt" solid class="w-5 h-5 text-amber-400 shrink-0" />
          <span>{{ $t('pricing.footer.trial_cta') }}</span>
        </NuxtLink>
      </div>

    </div>
  </section>
</template>

<script setup>
import { ref, computed } from 'vue'

const { t } = useI18n()
const localePath = useLocalePath()

const selectedCurrency = ref('EGP')
const billingCycle = ref('monthly')
const showComparisonTable = ref(false)

const basicFeatures = [
  'pricing.basic.feat_unlimited',
  'pricing.basic.feat_whatsapp',
  'pricing.basic.feat_ai_menu_scan',
  'pricing.basic.feat_bilingual',
  'pricing.basic.feat_offers_discounts',
  'pricing.basic.feat_visit_analytics',
  'pricing.basic.feat_variants',
  'pricing.basic.feat_out_of_stock',
  'pricing.basic.feat_branding',
  'pricing.basic.feat_qr_studio',
  'pricing.basic.feat_alerts_edit',
  'pricing.basic.feat_reports_archive',
  'pricing.basic.feat_seo',
]

// Ranked strictly by customer value: highest-impact conversion drivers first
const proFeatures = [
  'pricing.pro.feat_payments',
  'pricing.pro.feat_delivery',
  'pricing.pro.feat_staff',
  'pricing.pro.feat_tables_queue',
  'pricing.pro.feat_order_edit_window',
  'pricing.pro.feat_hours',
  'pricing.pro.feat_bio_hub',
  'pricing.pro.feat_announcement_banner',
  'pricing.pro.feat_analytics_charts',
  'pricing.pro.feat_priority_setup',
]

const comparisonSections = [
  {
    titleKey: 'pricing.compare_cat_menu',
    rows: [
      {
        labelKey: 'pricing.compare.menu_items_cap',
        basic: 'pricing.compare_val_items_basic',
        pro: 'pricing.compare_val_items_pro',
      },
      { labelKey: 'pricing.compare.ai_menu_scan', basic: true, pro: true },
      { labelKey: 'pricing.compare.bilingual_no_ads', basic: true, pro: true },
      { labelKey: 'pricing.compare.offers_discounts', basic: true, pro: true },
      { labelKey: 'pricing.compare.variants_extras', basic: true, pro: true },
      { labelKey: 'pricing.compare.search_branding_browse', basic: true, pro: true },
      { labelKey: 'pricing.compare.qr_print', basic: true, pro: true },
      { labelKey: 'pricing.compare.bio_hub_phones', basic: false, pro: true },
      { labelKey: 'pricing.compare.offers_banner', basic: false, pro: true },
    ],
  },
  {
    titleKey: 'pricing.compare_cat_orders',
    rows: [
      { labelKey: 'pricing.compare.cashier_dashboard', basic: true, pro: true },
      { labelKey: 'pricing.compare.alerts_shifts', basic: true, pro: true },
      { labelKey: 'pricing.compare.whatsapp_orders', basic: true, pro: true },
      { labelKey: 'pricing.compare.electronic_payments', basic: false, pro: true },
      { labelKey: 'pricing.compare.tables_queue', basic: false, pro: true },
      { labelKey: 'pricing.compare.customer_order_edit', basic: false, pro: true },
    ],
  },
  {
    titleKey: 'pricing.compare_cat_ops',
    rows: [
      { labelKey: 'pricing.compare.auto_hours', basic: false, pro: true },
      { labelKey: 'pricing.compare.branches_delivery', basic: false, pro: true },
      { labelKey: 'pricing.compare.staff_accounts', basic: false, pro: true },
    ],
  },
  {
    titleKey: 'pricing.compare_cat_marketing',
    rows: [
      { labelKey: 'pricing.compare.google_seo', basic: true, pro: true },
      { labelKey: 'pricing.compare.visits_qr_kpi', basic: true, pro: true },
      { labelKey: 'pricing.compare.sales_reports', basic: true, pro: true },
      { labelKey: 'pricing.compare.advanced_charts', basic: false, pro: true },
      { labelKey: 'pricing.compare.priority_setup', basic: false, pro: true },
    ],
  },
]

const pricingData = {
  SAR: {
    basic: {
      monthly: { price: 20 },
      yearly: { price: 200 }
    },
    pro: {
      monthly: { price: 40 },
      yearly: { price: 400 }
    }
  },
  EGP: {
    basic: {
      monthly: { price: 250 },
      yearly: { price: 2500 }
    },
    pro: {
      monthly: { price: 500 },
      yearly: { price: 5000 }
    }
  }
}

const currencySymbol = computed(() => {
  return t(`pricing.symbol_${selectedCurrency.value.toLowerCase()}`)
})

const currentPrices = computed(() => pricingData[selectedCurrency.value])

const basicDailyNote = computed(() => {
  return t(`pricing.basic.daily_note_${selectedCurrency.value.toLowerCase()}`)
})

const proDailyNote = computed(() => {
  return t(`pricing.pro.daily_note_${selectedCurrency.value.toLowerCase()}`)
})

const basicYearlyNote = computed(() => {
  return t(`pricing.basic.yearly_note_${selectedCurrency.value.toLowerCase()}`)
})

const proYearlyNote = computed(() => {
  return t(`pricing.pro.yearly_note_${selectedCurrency.value.toLowerCase()}`)
})

const scrollToSection = (sectionId) => {
  const element = document.getElementById(sectionId)
  if (element) {
    const y = element.getBoundingClientRect().top + window.scrollY - 80
    window.scrollTo({ top: y, behavior: 'smooth' })
  }
}
</script>
