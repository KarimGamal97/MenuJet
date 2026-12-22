<template>
  <div
    ref="stageRef"
    class="relative mx-auto w-full max-w-[540px] flex flex-col items-center justify-center select-none py-1 lg:min-h-[590px]"
    @mousemove="onStageMouseMove"
    @mouseenter="isHovered = true"
    @mouseleave="onStageLeave"
  >
    <!-- Soft Ambient Halo Behind Phone -->
    <div
      class="absolute inset-8 rounded-full bg-gradient-to-tr from-orange-300/25 via-amber-200/20 to-orange-400/15 dark:from-orange-500/15 dark:via-amber-500/10 dark:to-orange-600/15 blur-3xl pointer-events-none transition-transform duration-500 ease-out"
      :style="parallaxStyle(10)"
    ></div>

    <!-- Phone Stage (Desktop keeps clean floating badges outside frame; Mobile stays 100% unobstructed) -->
    <div class="relative w-full flex items-center justify-center">
      <!-- 3D Interactive iPhone Mockup -->
      <div
        class="relative z-20 transition-all duration-300 ease-out will-change-transform"
        :style="phoneTransformStyle"
      >
        <!-- Outer Chassis -->
        <div
          class="relative w-[264px] sm:w-[288px] rounded-[42px] bg-slate-900 dark:bg-slate-800 p-2.5 shadow-[0_24px_50px_-14px_rgba(15,23,42,0.34)] dark:shadow-[0_28px_60px_-12px_rgba(0,0,0,0.75)] ring-1 ring-white/15"
        >
          <!-- Subtle Glossy Hover Sheen -->
          <div
            class="pointer-events-none absolute inset-0 rounded-[42px] bg-gradient-to-tr from-transparent via-white/10 to-white/25 transition-opacity duration-500"
            :class="isHovered ? 'opacity-90' : 'opacity-35'"
          ></div>

          <!-- Hardware Side Buttons (Desktop) -->
          <span class="hidden sm:block absolute -start-[3px] top-24 w-[3px] h-7 rounded-s bg-slate-700"></span>
          <span class="hidden sm:block absolute -start-[3px] top-36 w-[3px] h-8 rounded-s bg-slate-700"></span>
          <span class="hidden sm:block absolute -end-[3px] top-28 w-[3px] h-12 rounded-e bg-slate-700"></span>

          <!-- Screen -->
          <div
            role="tabpanel"
            :aria-labelledby="`hero-tab-${activeIndustry}`"
            class="relative overflow-hidden rounded-[34px] bg-[#F7F5F2] dark:bg-slate-950 text-slate-900 dark:text-slate-100 pb-3"
          >
            <!-- Dynamic Island & Brand Header -->
            <div class="bg-[#16161A] dark:bg-slate-900 text-white px-4 pt-2.5 pb-3 rounded-b-2xl">
              <div class="flex items-center justify-between text-[10px] font-bold opacity-90 mb-2" dir="ltr">
                <span>9:41</span>
                <span class="w-16 h-4 rounded-full bg-black border border-white/10"></span>
                <span class="inline-flex items-center gap-1">
                  <span class="w-4 h-2.5 rounded-[3px] border border-white/80 p-[1.5px] flex items-center">
                    <span class="w-full h-full bg-white rounded-[1px]"></span>
                  </span>
                </span>
              </div>

              <!-- Catalog Header -->
              <div class="flex items-center justify-between gap-2 mb-2.5">
                <div class="flex items-center gap-2 min-w-0">
                  <div
                    :class="['w-8 h-8 rounded-full flex items-center justify-center shrink-0 shadow-sm text-white transition-colors duration-300', currentIndustry.avatarBg]"
                  >
                    <BaseIcon :name="currentIndustry.icon" class="w-4 h-4" />
                  </div>
                  <div class="min-w-0 text-start">
                    <p class="text-xs font-extrabold leading-tight truncate">
                      {{ $t(`hero.showcase.${activeIndustry}.brand`) }}
                    </p>
                    <span class="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-full bg-emerald-950/90 text-emerald-300 text-[9px] font-bold mt-0.5">
                      <span class="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse"></span>
                      {{ $t('hero.showcase.open_now') }}
                    </span>
                  </div>
                </div>
                <span class="text-xs font-black tracking-tight shrink-0" dir="ltr">
                  Menu<span class="text-orange-500">Jet</span>
                </span>
              </div>

              <!-- Search Pill -->
              <div class="bg-white dark:bg-slate-800 rounded-xl px-3 py-1.5 flex items-center justify-between text-[10px] text-slate-500 dark:text-slate-300 shadow-xs">
                <span>{{ $t('hero.showcase.search_placeholder') }}</span>
                <BaseIcon name="search" class="w-3.5 h-3.5 text-slate-500 dark:text-slate-300 shrink-0" />
              </div>
            </div>

            <!-- In-Phone Category Pills -->
            <div class="px-3 pt-2.5 pb-1.5 flex items-center gap-1.5 overflow-x-auto no-scrollbar">
              <button
                v-for="cat in innerCategories"
                :key="cat.key"
                type="button"
                @click="activeInnerCategory = cat.key"
                :class="[
                  'px-2.5 py-1 rounded-full text-[10px] font-bold whitespace-nowrap transition-all cursor-pointer shrink-0',
                  activeInnerCategory === cat.key
                    ? 'bg-orange-500 text-white shadow-sm shadow-orange-500/30'
                    : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 border border-slate-200/80 dark:border-slate-800 hover:border-orange-300'
                ]"
              >
                {{ cat.label }}
              </button>
            </div>

            <!-- Fixed-height Items Container (prevents layout jump when switching industries) -->
            <div class="px-3 space-y-2 mt-1 h-[228px] sm:h-[246px]">
              <div
                v-for="item in visibleItems"
                :key="`${activeIndustry}-${item.id}`"
                class="group/card flex items-center gap-2.5 bg-white dark:bg-slate-900 p-2 rounded-2xl border border-slate-100 dark:border-slate-800 shadow-xs hover:border-orange-200 dark:hover:border-orange-500/40 transition-all"
              >
                <div class="w-12 h-12 sm:w-14 sm:h-14 aspect-square rounded-xl overflow-hidden bg-slate-100 dark:bg-slate-800 shrink-0">
                  <img
                    :src="item.image"
                    :alt="$t(`hero.showcase.${activeIndustry}.${item.nameKey}`)"
                    width="56"
                    height="56"
                    class="block w-full h-full object-cover group-hover/card:scale-105 transition-transform"
                  />
                </div>

                <div class="flex-1 min-w-0 text-start">
                  <p class="text-[11px] sm:text-xs font-extrabold text-slate-900 dark:text-white truncate">
                    {{ $t(`hero.showcase.${activeIndustry}.${item.nameKey}`) }}
                  </p>
                  <p class="text-[9px] font-medium text-slate-500 dark:text-slate-400 truncate mt-0.5">
                    {{ $t(`hero.showcase.${activeIndustry}.${item.descKey}`) }}
                  </p>
                  <p class="text-[11px] font-black text-orange-700 dark:text-orange-400 mt-1">
                    {{ item.price }} {{ $t('hero.showcase.currency') }}
                  </p>
                </div>

                <button
                  type="button"
                  @click="addToDemoCart"
                  class="w-7 h-7 rounded-full bg-orange-500 hover:bg-orange-600 active:scale-90 text-white flex items-center justify-center shadow-sm shadow-orange-500/30 transition-all shrink-0 cursor-pointer"
                  aria-label="Add item"
                >
                  <BaseIcon name="plus" class="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            <!-- Mini Bottom Nav -->
            <div class="mx-3 mt-2 bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 rounded-2xl px-3 py-2 flex items-center justify-around shadow-sm">
              <div class="flex flex-col items-center gap-0.5 text-[9px] font-bold text-slate-500 dark:text-slate-400">
                <BaseIcon name="history" class="w-3.5 h-3.5" />
                <span>{{ $t('hero.showcase.nav_orders') }}</span>
              </div>
              <div class="relative flex flex-col items-center gap-0.5 text-[9px] font-extrabold text-orange-600 dark:text-orange-400">
                <BaseIcon :name="activeIndustry === 'salon' ? 'calendar' : 'cart'" class="w-4 h-4" />
                <span>{{ activeIndustry === 'salon' ? $t('hero.showcase.nav_booking') : $t('hero.showcase.nav_cart') }}</span>
                <span
                  class="absolute -top-1.5 -end-2.5 min-w-[16px] h-4 px-1 rounded-full bg-slate-900 dark:bg-orange-500 text-white text-[9px] font-black flex items-center justify-center transition-transform"
                  :class="cartPulse ? 'scale-125' : 'scale-100'"
                >
                  {{ cartCount }}
                </span>
              </div>
              <div class="flex flex-col items-center gap-0.5 text-[9px] font-bold text-slate-500 dark:text-slate-400">
                <BaseIcon name="store" class="w-3.5 h-3.5" />
                <span>{{ $t('hero.showcase.nav_about') }}</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>

    <!-- Interactive Industry Switcher Below Phone Mockup -->
    <div
      ref="tablistRef"
      role="tablist"
      :aria-label="$t('hero.showcase.switcher_aria')"
      class="mt-4 w-full max-w-[330px] sm:max-w-[360px] grid grid-cols-4 gap-1 p-1 rounded-2xl bg-white/95 dark:bg-slate-900/95 border border-slate-200/90 dark:border-slate-700/80 shadow-sm"
    >
      <button
        v-for="(tab, idx) in industryConfigs"
        :id="`hero-tab-${tab.key}`"
        :key="tab.key"
        type="button"
        role="tab"
        :aria-selected="activeIndustry === tab.key"
        :tabindex="activeIndustry === tab.key ? 0 : -1"
        @click="selectIndustry(tab.key)"
        @keydown="onTabKeydown($event, idx)"
        :class="[
          'relative py-2 px-1 rounded-xl text-xs font-black transition-all cursor-pointer text-center border-b-2',
          activeIndustry === tab.key
            ? 'bg-orange-50 dark:bg-orange-500/15 text-orange-600 dark:text-orange-400 border-orange-500 shadow-2xs'
            : 'border-transparent text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
        ]"
      >
        {{ $t(tab.tabLabelKey) }}
      </button>
    </div>

    <!-- Open Active Demo Full-Page Button -->
    <NuxtLink
      :to="`${localePath('/menu/' + currentIndustry.slug)}?view=menu`"
      target="_blank"
      rel="noopener noreferrer"
      @click="trackEvent('ViewContent', { content_name: `hero_demo_${activeIndustry}` })"
      class="mt-3 inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-white/90 dark:bg-slate-900/90 border border-slate-200 dark:border-slate-700 hover:border-orange-400 dark:hover:border-orange-500 text-xs sm:text-sm font-black text-slate-700 dark:text-slate-200 hover:text-orange-600 dark:hover:text-orange-400 shadow-xs transition-all cursor-pointer group"
    >
      <BaseIcon name="eye" class="w-4 h-4 text-orange-600 dark:text-orange-400 shrink-0" />
      <span>{{ $t('hero.showcase.open_full_demo') }}</span>
      <BaseIcon name="arrow-up-right" class="w-3.5 h-3.5 text-slate-400 group-hover:text-orange-500 transition-colors shrink-0" />
    </NuxtLink>
  </div>
</template>

<script setup>
import { ref, computed } from 'vue'

const props = defineProps({
  mouseX: {
    type: Number,
    default: 0,
  },
  mouseY: {
    type: Number,
    default: 0,
  },
})

const { t } = useI18n()
const localePath = useLocalePath()
const { trackEvent } = useMetaPixel()

const stageRef = ref(null)
const tablistRef = ref(null)
const isHovered = ref(false)
const localX = ref(0)
const localY = ref(0)
const activeIndustry = ref('restaurant')
const activeInnerCategory = ref('all')
const cartCount = ref(2)
const cartPulse = ref(false)

const industryConfigs = [
  {
    key: 'restaurant',
    slug: 'demo-restaurant',
    tabLabelKey: 'hero.showcase.tab_restaurant',
    icon: 'qr-code',
    avatarBg: 'bg-orange-500',
    items: [
      { id: 1, cat: 'cat1', image: '/demos/items/restaurant-kofta.jpg', nameKey: 'item1_name', descKey: 'item1_desc', price: 185 },
      { id: 2, cat: 'cat2', image: '/demos/items/restaurant-tagine.jpg', nameKey: 'item2_name', descKey: 'item2_desc', price: 240 },
      { id: 3, cat: 'cat3', image: '/demos/items/restaurant-tahini.jpg', nameKey: 'item3_name', descKey: 'item3_desc', price: 35 },
    ],
  },
  {
    key: 'cafe',
    slug: 'demo-cafe',
    tabLabelKey: 'hero.showcase.tab_cafe',
    icon: 'sparkles',
    avatarBg: 'bg-amber-600',
    items: [
      { id: 1, cat: 'cat1', image: '/demos/items/cafe-iced-latte.jpg', nameKey: 'item1_name', descKey: 'item1_desc', price: 85 },
      { id: 2, cat: 'cat2', image: '/demos/items/cafe-turkish.jpg', nameKey: 'item2_name', descKey: 'item2_desc', price: 45 },
      { id: 3, cat: 'cat3', image: '/demos/items/cafe-cheesecake.jpg', nameKey: 'item3_name', descKey: 'item3_desc', price: 110 },
    ],
  },
  {
    key: 'store',
    slug: 'demo-store',
    tabLabelKey: 'hero.showcase.tab_store',
    icon: 'store',
    avatarBg: 'bg-indigo-600',
    items: [
      { id: 1, cat: 'cat1', image: '/demos/items/store-perfume.jpg', nameKey: 'item1_name', descKey: 'item1_desc', price: 380 },
      { id: 2, cat: 'cat2', image: '/demos/items/store-candle.jpg', nameKey: 'item2_name', descKey: 'item2_desc', price: 190 },
      { id: 3, cat: 'cat3', image: '/demos/items/store-floral.jpg', nameKey: 'item3_name', descKey: 'item3_desc', price: 420 },
    ],
  },
  {
    key: 'salon',
    slug: 'demo-salon',
    tabLabelKey: 'hero.showcase.tab_salon',
    icon: 'sparkles',
    avatarBg: 'bg-rose-500',
    items: [
      { id: 1, cat: 'cat1', image: '/demos/items/salon-hair.jpg', nameKey: 'item1_name', descKey: 'item1_desc', price: 250 },
      { id: 2, cat: 'cat2', image: '/demos/items/salon-facial.jpg', nameKey: 'item2_name', descKey: 'item2_desc', price: 320 },
      { id: 3, cat: 'cat3', image: '/demos/items/salon-nails.jpg', nameKey: 'item3_name', descKey: 'item3_desc', price: 180 },
    ],
  },
]

const currentIndustry = computed(
  () => industryConfigs.find((c) => c.key === activeIndustry.value) || industryConfigs[0],
)

const innerCategories = computed(() => [
  { key: 'all', label: t('hero.showcase.cat_all') },
  { key: 'cat1', label: t(`hero.showcase.${activeIndustry.value}.cat1`) },
  { key: 'cat2', label: t(`hero.showcase.${activeIndustry.value}.cat2`) },
  { key: 'cat3', label: t(`hero.showcase.${activeIndustry.value}.cat3`) },
])

const visibleItems = computed(() => {
  const list = currentIndustry.value.items
  if (activeInnerCategory.value === 'all') return list
  return list.filter((item) => item.cat === activeInnerCategory.value)
})

const selectIndustry = (key) => {
  activeIndustry.value = key
  activeInnerCategory.value = 'all'
}

// Accessible keyboard support for tabs (ArrowLeft / ArrowRight / Home / End)
const onTabKeydown = (e, currentIndex) => {
  const total = industryConfigs.length
  const isRtl = document?.documentElement?.dir === 'rtl' || document?.body?.dir === 'rtl'
  let nextIdx = -1

  if (e.key === 'ArrowRight') {
    nextIdx = isRtl ? (currentIndex - 1 + total) % total : (currentIndex + 1) % total
  } else if (e.key === 'ArrowLeft') {
    nextIdx = isRtl ? (currentIndex + 1) % total : (currentIndex - 1 + total) % total
  } else if (e.key === 'Home') {
    nextIdx = 0
  } else if (e.key === 'End') {
    nextIdx = total - 1
  }

  if (nextIdx >= 0) {
    e.preventDefault()
    const targetTab = industryConfigs[nextIdx]
    selectIndustry(targetTab.key)
    const buttons = tablistRef.value?.querySelectorAll('[role="tab"]')
    buttons?.[nextIdx]?.focus()
  }
}

const onStageMouseMove = (e) => {
  if (!stageRef.value || window.innerWidth < 768) return
  const rect = stageRef.value.getBoundingClientRect()
  localX.value = ((e.clientX - rect.left) / rect.width - 0.5) * 2
  localY.value = ((e.clientY - rect.top) / rect.height - 0.5) * 2
}

const onStageLeave = () => {
  isHovered.value = false
  localX.value = 0
  localY.value = 0
}

const activeX = computed(() => (isHovered.value ? localX.value : props.mouseX * 0.4))
const activeY = computed(() => (isHovered.value ? localY.value : props.mouseY * 0.4))

const phoneTransformStyle = computed(() => {
  const liftY = isHovered.value ? -4 : 0
  const liftScale = isHovered.value ? 1.015 : 1

  return {
    transform: `translateY(${liftY}px) scale(${liftScale})`,
  }
})

const parallaxStyle = (strength) => {
  const factor = isHovered.value ? 1.15 : 0.45
  const tx = activeX.value * strength * factor
  const ty = activeY.value * strength * factor
  return {
    transform: `translate3d(${tx.toFixed(1)}px, ${ty.toFixed(1)}px, 0)`,
  }
}

const addToDemoCart = () => {
  cartCount.value += 1
  cartPulse.value = true
  setTimeout(() => {
    cartPulse.value = false
  }, 240)
}
</script>
