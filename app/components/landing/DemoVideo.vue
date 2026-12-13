<template>
  <section
    id="demo"
    class="py-20 bg-gray-50/80 dark:bg-slate-900/60 border-y border-slate-100 dark:border-slate-800/80 transition-colors duration-300"
    :dir="$i18n.locale === 'ar' ? 'rtl' : 'ltr'"
  >
    <div class="max-w-5xl mx-auto px-4 sm:px-6 text-center">
      <!-- Badge -->
      <div class="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-orange-50 dark:bg-orange-500/15 text-orange-600 dark:text-orange-400 text-xs sm:text-sm font-bold border border-orange-200/70 dark:border-orange-500/30 mb-5">
        <BaseIcon name="play-circle" class="w-4 h-4 shrink-0" />
        <span>{{ $t('demo_video.badge') }}</span>
      </div>

      <!-- Heading -->
      <h2 class="text-3xl md:text-5xl font-black text-gray-900 dark:text-white mb-4">
        {{ $t('demo_video.title_part1') }}
        <span class="text-transparent bg-clip-text bg-gradient-to-r from-orange-600 to-orange-400">
          {{ $t('demo_video.title_highlight') }}
        </span>
        {{ $t('demo_video.title_part2') }}
      </h2>

      <p class="text-gray-500 dark:text-slate-400 text-base md:text-lg font-medium max-w-2xl mx-auto mb-10">
        {{ $t('demo_video.subtitle') }}
      </p>

      <!-- Video Frame -->
      <div class="relative rounded-3xl overflow-hidden shadow-2xl shadow-orange-950/10 dark:shadow-black/50 border border-orange-200/70 dark:border-slate-700/80 bg-[#fff9f2] ring-4 ring-white/90 dark:ring-slate-800/70 aspect-video max-h-[560px] mx-auto">
        <video
          ref="videoRef"
          controls
          playsinline
          preload="none"
          class="w-full h-full object-contain bg-[#fff9f2]"
          @play="hasStarted = true"
          @ended="hasStarted = false"
        >
          <source :src="demoVideoUrl" type="video/mp4" />
          {{ $t('demo_video.unsupported') }}
        </video>

        <Transition
          enter-active-class="transition duration-200 ease-out"
          enter-from-class="opacity-0"
          enter-to-class="opacity-100"
          leave-active-class="transition duration-200 ease-in"
          leave-from-class="opacity-100"
          leave-to-class="opacity-0"
        >
          <button
            v-if="!hasStarted"
            type="button"
            :aria-label="$t('demo_video.play_cta')"
            class="absolute inset-0 z-10 w-full h-full flex flex-col items-center justify-center gap-3.5 sm:gap-5 px-6 text-center cursor-pointer group overflow-hidden bg-[#fff9f2]"
            @click="startVideo"
          >
            <div class="demo-video-grid absolute inset-0 pointer-events-none" />
            <div class="absolute -top-20 -start-16 w-64 h-64 rounded-full bg-orange-300/25 blur-3xl pointer-events-none" />
            <div class="absolute -bottom-24 -end-16 w-72 h-72 rounded-full bg-amber-300/25 blur-3xl pointer-events-none" />

            <img
              :src="brandLogo"
              alt="MenuJet"
              class="relative z-10 h-7 sm:h-9 w-auto object-contain"
            />

            <p class="relative z-10 text-base sm:text-2xl md:text-3xl font-black text-slate-900 max-w-xl leading-snug">
              {{ $t('demo_video.cover_title') }}
            </p>

            <span class="relative z-10 w-16 h-16 sm:w-20 sm:h-20 rounded-full bg-gradient-to-br from-orange-500 to-orange-600 text-white shadow-xl shadow-orange-500/35 flex items-center justify-center group-hover:scale-110 transition-transform duration-300 ring-8 ring-orange-500/15">
              <BaseIcon name="play" solid class="w-7 h-7 sm:w-8 sm:h-8 translate-x-0.5" />
            </span>
          </button>
        </Transition>
      </div>
    </div>
  </section>
</template>

<script setup>
import brandLogo from '~/assets/navbar-logo-light.svg'
import demoVideoUrl from '~/assets/videos/MenuJet_How_It_Works.mp4'

const videoRef = ref(null)
const hasStarted = ref(false)

const startVideo = () => {
  hasStarted.value = true
  const el = videoRef.value
  if (!el) return
  el.muted = false
  el.play().catch(() => {})
}
</script>

<style scoped>
video {
  display: block;
}

.demo-video-grid {
  background-image:
    linear-gradient(to right, rgba(234, 88, 12, 0.06) 1px, transparent 1px),
    linear-gradient(to bottom, rgba(234, 88, 12, 0.06) 1px, transparent 1px);
  background-size: 32px 32px;
}
</style>
