<template>
  <section
    id="capabilities"
    class="py-20 sm:py-24 bg-gradient-to-b from-white via-orange-50/30 to-white dark:from-slate-950 dark:via-slate-900/60 dark:to-slate-950 overflow-hidden transition-colors duration-300"
    :dir="locale === 'ar' ? 'rtl' : 'ltr'"
  >
    <div class="max-w-3xl mx-auto px-4 sm:px-6 text-center mb-10 sm:mb-12">
      <div class="inline-flex items-center px-4 py-1 rounded-full bg-orange-50 dark:bg-orange-500/15 text-orange-600 dark:text-orange-400 border border-orange-200/80 dark:border-orange-500/30 text-xs font-black mb-5">
        {{ $t('capabilities.badge') }}
      </div>

      <h2 class="text-3xl sm:text-4xl lg:text-5xl font-black text-slate-900 dark:text-white tracking-tight leading-[1.5] mb-4">
        {{ $t('capabilities.title_line1') }}
        <br />
        <span class="inline-block py-0.5 text-transparent bg-clip-text bg-gradient-to-r from-orange-600 to-amber-500">
          {{ $t('capabilities.title_line2') }}
        </span>
      </h2>

      <p class="text-slate-500 dark:text-slate-400 text-base sm:text-lg font-medium max-w-2xl mx-auto leading-relaxed">
        {{ $t('capabilities.subtitle') }}
      </p>

      <div ref="statRef" class="mt-7 space-y-1.5">
        <div class="flex flex-wrap items-baseline justify-center gap-2">
          <span
            dir="ltr"
            class="text-3xl sm:text-4xl font-black text-transparent bg-clip-text bg-gradient-to-r from-orange-600 to-amber-500 tabular-nums"
          >
            {{ statNumberDisplay }}
          </span>
          <span class="text-lg sm:text-xl font-black text-slate-900 dark:text-white">
            {{ $t('capabilities.stat_label') }}
          </span>
        </div>
        <p class="text-xs sm:text-sm text-slate-500 dark:text-slate-400 font-medium">
          {{ $t('capabilities.stat_caption') }}
        </p>
      </div>
    </div>

    <div class="relative max-w-[1440px] mx-auto">
      <div class="pointer-events-none hidden sm:block absolute inset-y-0 left-0 w-20 z-10 bg-gradient-to-r from-white dark:from-slate-950 to-transparent" />
      <div class="pointer-events-none hidden sm:block absolute inset-y-0 right-0 w-20 z-10 bg-gradient-to-l from-white dark:from-slate-950 to-transparent" />

      <div
        ref="marqueeRef"
        dir="ltr"
        :class="[
          'capabilities-marquee-wrap overflow-x-auto no-scrollbar select-none py-2',
          isDragging ? 'cursor-grabbing' : 'cursor-grab',
        ]"
        @mousedown="onMouseDown"
        @mouseenter="onMouseEnter"
        @mouseleave="onMouseLeave"
        @focusin="onFocusIn"
        @focusout="onFocusOut"
        @touchstart.passive="onTouchStart"
        @touchend="onTouchEnd"
        @touchcancel="onTouchCancel"
        @scroll.passive="onScroll"
        @wheel.passive="onWheel"
        @click.capture="onClickCapture"
        @dragstart.prevent
      >
        <div class="flex w-max">
          <div
            v-for="copy in 2"
            :key="copy"
            :aria-hidden="copy === 2"
            class="flex items-stretch gap-4 pr-4"
          >
            <article
              v-for="item in items"
              :key="`${copy}-${item.key}`"
              :dir="locale === 'ar' ? 'rtl' : 'ltr'"
              class="w-[235px] sm:w-[260px] shrink-0 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 hover:border-orange-300/90 dark:hover:border-orange-500/40 shadow-xs hover:shadow-lg hover:shadow-orange-500/5 hover:-translate-y-0.5 transition-all duration-300 p-5 text-start flex flex-col justify-between"
            >
              <div>
                <div :class="['w-10 h-10 rounded-xl flex items-center justify-center mb-4', toneClasses[item.tone]]">
                  <BaseIcon
                    :name="item.icon"
                    class="w-5 h-5"
                    :class="item.icon === 'whatsapp' ? 'fill-current' : ''"
                  />
                </div>
                <h3 class="text-[15px] font-black text-slate-900 dark:text-white mb-2 leading-normal">
                  {{ $t(`capabilities.items.${item.key}.title`) }}
                </h3>
                <p class="text-xs sm:text-[13px] text-slate-500 dark:text-slate-400 font-medium leading-[1.8]">
                  {{ $t(`capabilities.items.${item.key}.desc`) }}
                </p>
              </div>
            </article>
          </div>
        </div>
      </div>
    </div>
  </section>
</template>

<script setup lang="ts">
const { locale, t } = useI18n()

const COUNTER_DURATION_MS = 1100
const targetStatNumber = computed(() => {
  const match = String(t('capabilities.stat_number')).match(/\d+/)
  return match ? Number(match[0]) : 50
})

const statRef = ref<HTMLElement | null>(null)
const displayCount = ref(targetStatNumber.value)
const statNumberDisplay = computed(() => `+${Math.round(displayCount.value)}`)

let counterObserver: IntersectionObserver | null = null
let counterFrameId: number | null = null

const animateCounter = () => {
  if (counterFrameId !== null) {
    cancelAnimationFrame(counterFrameId)
    counterFrameId = null
  }
  const target = targetStatNumber.value
  const prefersReducedMotion =
    typeof window !== 'undefined' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches

  if (prefersReducedMotion) {
    displayCount.value = target
    return
  }

  displayCount.value = 0
  const start = performance.now()

  const step = (now: number) => {
    const progress = Math.min(1, (now - start) / COUNTER_DURATION_MS)
    const eased = 1 - Math.pow(1 - progress, 3)
    displayCount.value = target * eased
    if (progress < 1) {
      counterFrameId = requestAnimationFrame(step)
    } else {
      displayCount.value = target
      counterFrameId = null
    }
  }

  counterFrameId = requestAnimationFrame(step)
}

onMounted(() => {
  if (typeof IntersectionObserver === 'undefined') {
    animateCounter()
    return
  }

  counterObserver = new IntersectionObserver(
    (entries) => {
      if (entries.some((entry) => entry.isIntersecting)) {
        animateCounter()
        counterObserver?.disconnect()
        counterObserver = null
      }
    },
    { threshold: 0.25 },
  )

  if (statRef.value) {
    counterObserver.observe(statRef.value)
  }
})

onBeforeUnmount(() => {
  counterObserver?.disconnect()
  if (counterFrameId !== null) {
    cancelAnimationFrame(counterFrameId)
  }
})

const marqueeRef = ref<HTMLElement | null>(null)
const {
  isDragging,
  onMouseDown,
  onMouseEnter,
  onMouseLeave,
  onFocusIn,
  onFocusOut,
  onTouchStart,
  onTouchEnd,
  onTouchCancel,
  onScroll,
  onWheel,
  onClickCapture,
} = useInteractiveMarquee(marqueeRef, { speedPxPerSec: 34 })

const toneClasses = {
  orange: 'bg-orange-50 dark:bg-orange-500/15 text-orange-600 dark:text-orange-400 border border-orange-200/60 dark:border-orange-500/20',
  emerald: 'bg-emerald-50 dark:bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border border-emerald-200/60 dark:border-emerald-500/20',
  amber: 'bg-amber-50 dark:bg-amber-500/15 text-amber-600 dark:text-amber-400 border border-amber-200/60 dark:border-amber-500/20',
} as const

type Tone = keyof typeof toneClasses

const items: Array<{ key: string; icon: string; tone: Tone }> = [
  { key: 'zero_commission', icon: 'bolt', tone: 'orange' },
  { key: 'whatsapp_orders', icon: 'whatsapp', tone: 'emerald' },
  { key: 'live_cashier', icon: 'bell', tone: 'amber' },
  { key: 'qr_stand', icon: 'qr-code', tone: 'orange' },
  { key: 'epayments', icon: 'wallet', tone: 'emerald' },
  { key: 'delivery_areas', icon: 'map-pin', tone: 'amber' },
  { key: 'smart_offers', icon: 'sparkles', tone: 'orange' },
  { key: 'analytics', icon: 'chart', tone: 'emerald' },
  { key: 'team_roles', icon: 'users', tone: 'amber' },
  { key: 'bio_hub', icon: 'link', tone: 'orange' },
]
</script>

<style scoped>
.capabilities-marquee-wrap {
  scroll-behavior: auto;
  scrollbar-width: none;
  -ms-overflow-style: none;
}

.capabilities-marquee-wrap::-webkit-scrollbar {
  display: none;
}
</style>
