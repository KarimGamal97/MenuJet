<template>
  <section
    class="relative min-h-[calc(100dvh-1rem)] pt-24 pb-12 sm:pt-28 sm:pb-16 lg:pt-32 lg:pb-20 flex items-center bg-gradient-to-br from-orange-50/40 via-white to-orange-50/30 dark:from-slate-950 dark:via-slate-900 dark:to-slate-950 w-full overflow-x-clip transition-colors duration-300"
    @mousemove="onMouseMove"
  >
    <!-- Subtle Animated Multi-Industry Doodle Pattern -->
    <div class="hero-pattern-bg absolute inset-0 z-0 opacity-[0.1] dark:opacity-[0.12] pointer-events-none"></div>

    <!-- Animated Background Elements with Parallax -->
    <div class="absolute inset-0 overflow-hidden z-0 pointer-events-none">
      <!-- Blob 1 -->
      <div
        class="hidden md:block absolute w-full h-full transition-transform duration-300 ease-out"
        :style="{ transform: `translate(${mouseX * 30}px, ${mouseY * 30}px)` }"
      >
        <div class="absolute top-[-10%] left-[-10%] w-96 h-96 bg-orange-200 dark:bg-orange-500 rounded-full mix-blend-multiply dark:mix-blend-screen filter blur-3xl opacity-15 dark:opacity-10 animate-blob scale-150"></div>
      </div>
      <!-- Blob 2 -->
      <div
        class="hidden md:block absolute w-full h-full transition-transform duration-300 ease-out"
        :style="{ transform: `translate(${mouseX * -50}px, ${mouseY * -50}px)` }"
      >
        <div class="absolute top-[10%] right-[-10%] w-96 h-96 bg-amber-100 dark:bg-amber-500 rounded-full mix-blend-multiply dark:mix-blend-screen filter blur-3xl opacity-20 dark:opacity-10 animate-blob animation-delay-2000 scale-150"></div>
      </div>
      <!-- Blob 3 -->
      <div
        class="hidden md:block absolute w-full h-full transition-transform duration-300 ease-out"
        :style="{ transform: `translate(${mouseX * 20}px, ${mouseY * -20}px)` }"
      >
        <div class="absolute bottom-[-20%] left-[20%] w-96 h-96 bg-orange-200 dark:bg-orange-600 rounded-full mix-blend-multiply dark:mix-blend-screen filter blur-3xl opacity-10 dark:opacity-10 animate-blob animation-delay-4000 scale-150"></div>
      </div>
    </div>

    <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 w-full z-10 relative">
      <div class="grid grid-cols-1 lg:grid-cols-12 items-center gap-8 sm:gap-10 lg:gap-8">
        <!-- Content Column (Above the fold clarity) -->
        <div class="lg:col-span-6 text-center lg:text-start">
          <!-- Lightweight Top Pill -->
          <div class="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white/95 dark:bg-slate-900/95 border border-orange-200/80 dark:border-slate-700 shadow-xs text-xs sm:text-sm font-black text-slate-700 dark:text-slate-200 mb-4">
            <span class="w-2 h-2 rounded-full bg-emerald-500 animate-pulse shrink-0"></span>
            <span>{{ $t('hero.eyebrow') }}</span>
          </div>

          <!-- Direct Outcome Headline -->
          <h1 class="text-[1.7rem] sm:text-4xl md:text-5xl xl:text-[3.15rem] font-extrabold text-gray-900 dark:text-white mb-4 leading-[1.35] drop-shadow-sm">
            {{ $t('hero.title_part1') }}
            <span class="inline-block py-0.5 text-transparent bg-clip-text bg-gradient-to-r from-orange-600 to-amber-500">
              {{ $t('hero.title_part2') }}
            </span>
          </h1>

          <!-- Concise Value & Pain-Point Subheadline -->
          <p class="text-sm sm:text-base md:text-lg text-gray-600 dark:text-slate-300 mb-6 max-w-xl mx-auto lg:mx-0 font-medium leading-relaxed">
            {{ $t('hero.subtitle') }}
          </p>

          <!-- Primary + Secondary CTAs -->
          <div class="flex flex-col sm:flex-row gap-3 justify-center lg:justify-start items-stretch sm:items-center">
            <NuxtLink
              :to="localePath('/login?mode=signup')"
              @click="trackEvent('Lead', { content_name: 'hero_start_trial' })"
              class="w-full sm:w-auto inline-flex items-center justify-center gap-2.5 px-7 py-3.5 rounded-2xl bg-gradient-to-r from-orange-600 to-amber-500 hover:from-orange-700 hover:to-amber-600 text-white font-black text-sm sm:text-base shadow-lg shadow-orange-500/25 hover:shadow-orange-500/35 active:scale-[0.98] transition-all cursor-pointer"
            >
              <BaseIcon name="bolt" solid class="h-4 w-4 sm:h-5 sm:w-5 shrink-0" />
              <span>{{ $t('hero.cta_start') }}</span>
            </NuxtLink>

            <a
              :href="whatsappCtaUrl"
              target="_blank"
              rel="noopener noreferrer"
              @click="trackEvent('Contact', { content_name: 'hero_whatsapp' })"
              class="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-2xl bg-emerald-50/90 dark:bg-emerald-500/10 hover:bg-emerald-100/90 dark:hover:bg-emerald-500/20 border-2 border-emerald-200 dark:border-emerald-500/35 text-emerald-700 dark:text-emerald-300 font-black text-sm sm:text-base shadow-xs active:scale-[0.98] transition-all cursor-pointer"
            >
              <BaseIcon name="whatsapp" solid class="h-5 w-5 shrink-0 text-emerald-600 dark:text-emerald-400" />
              <span>{{ $t('hero.cta_whatsapp') }}</span>
            </a>
          </div>

          <!-- Micro Trust Line -->
          <p class="mt-3 text-xs font-bold text-slate-500 dark:text-slate-400 text-center lg:text-start">
            {{ $t('hero.cta_micro_trust') }}
          </p>

          <!-- Horizontal 3-Chip Trust Strip -->
          <div class="mt-5 flex flex-wrap justify-center lg:justify-start items-center gap-2 sm:gap-2.5">
            <span
              v-for="badgeKey in trustBadgeKeys"
              :key="badgeKey"
              class="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white/90 dark:bg-slate-900/90 border border-slate-200/80 dark:border-slate-700/80 text-xs sm:text-sm font-bold text-slate-700 dark:text-slate-200 shadow-2xs"
            >
              <BaseIcon name="check-circle" solid class="w-4 h-4 text-orange-500 shrink-0" />
              <span>{{ $t(`hero.badges.${badgeKey}`) }}</span>
            </span>
          </div>
        </div>

        <!-- Interactive Visual Column -->
        <div class="lg:col-span-6 w-full">
          <LandingHeroShowcase :mouse-x="mouseX" :mouse-y="mouseY" />
        </div>
      </div>
    </div>
  </section>
</template>

<script setup>
import { ref, computed } from 'vue'

const { t } = useI18n()
const localePath = useLocalePath()
const { trackEvent } = useMetaPixel()

const trustBadgeKeys = ['setup', 'ui_friendly', 'support']

const whatsappCtaUrl = computed(() =>
  getSupportWhatsAppUrl(t('hero.whatsapp_prefill')),
)

const mouseX = ref(0)
const mouseY = ref(0)

const onMouseMove = (e) => {
  if (window.innerWidth < 768) return
  mouseX.value = (e.clientX / window.innerWidth - 0.5) * 2
  mouseY.value = (e.clientY / window.innerHeight - 0.5) * 2
}
</script>

<style scoped>
@keyframes blob {
  0% { transform: translate(0px, 0px) scale(1); }
  33% { transform: translate(30px, -50px) scale(1.1); }
  66% { transform: translate(-20px, 20px) scale(0.9); }
  100% { transform: translate(0px, 0px) scale(1); }
}
.animate-blob {
  animation: blob 7s infinite;
}
.animation-delay-2000 {
  animation-delay: 2s;
}
.animation-delay-4000 {
  animation-delay: 4s;
}
</style>
