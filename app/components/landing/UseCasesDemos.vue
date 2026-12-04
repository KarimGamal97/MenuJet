<template>
  <section
    id="demos"
    class="py-16 sm:py-24 bg-white dark:bg-slate-950 transition-colors duration-300"
    :dir="$i18n.locale === 'ar' ? 'rtl' : 'ltr'"
  >
    <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
      <!-- Header -->
      <div class="text-center max-w-3xl mx-auto mb-12 sm:mb-14">
        <div
          class="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-orange-100/80 dark:bg-orange-500/15 dark:border dark:border-orange-500/25 text-orange-700 dark:text-orange-300 text-xs font-black mb-4 shadow-2xs"
        >
          <span>{{ $t("use_cases.badge") }}</span>
        </div>

        <h2
          class="text-3xl sm:text-4xl lg:text-5xl font-black text-slate-900 dark:text-white tracking-tight leading-[1.4] mb-4"
        >
          {{ $t("use_cases.title_part1") }}
          <span
            class="text-transparent bg-clip-text bg-gradient-to-r from-orange-600 to-orange-400"
          >
            {{ $t("use_cases.title_part2") }}
          </span>
        </h2>

        <p class="text-slate-600 dark:text-slate-300 text-sm sm:text-base leading-relaxed max-w-2xl mx-auto">
          {{ $t("use_cases.subtitle") }}
        </p>
      </div>

      <!-- 8 Industry Demo Cards -->
      <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        <a
          v-for="demo in DEMO_SHOWCASES"
          :key="demo.id"
          :href="localePath(`/menu/${demo.slug}`)"
          target="_blank"
          rel="noopener noreferrer"
          class="group relative aspect-[16/10] rounded-2xl overflow-hidden bg-slate-900 border border-slate-200/80 dark:border-slate-800 shadow-sm hover:shadow-xl hover:-translate-y-1 transition-all duration-300 block focus:outline-none focus:ring-2 focus:ring-orange-500"
        >
          <img
            :src="demo.coverImage"
            :alt="$t(demo.nameKey)"
            width="640"
            height="400"
            loading="lazy"
            class="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
          />

          <!-- High-contrast gradient overlay -->
          <div
            class="absolute inset-0 bg-gradient-to-t from-slate-950/95 via-slate-950/55 to-slate-950/15"
          ></div>

          <!-- Category Badge -->
          <div
            class="absolute top-3 start-3 inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-black/55 backdrop-blur-sm border border-white/15 text-[11px] font-bold text-white"
          >
            <BaseIcon :name="demo.icon" class="w-3.5 h-3.5 text-orange-400 shrink-0" />
            <span>{{ $t(demo.categoryKey) }}</span>
          </div>

          <!-- Brand & Action -->
          <div class="absolute inset-x-0 bottom-0 p-4 flex items-end justify-between gap-3">
            <div class="flex items-center gap-2.5 min-w-0">
              <span
                class="w-9 h-9 rounded-xl flex items-center justify-center text-white shadow-md shrink-0"
                :style="{ backgroundColor: demo.accentColor }"
              >
                <BaseIcon :name="demo.icon" class="w-5 h-5 shrink-0" />
              </span>
              <div class="min-w-0">
                <h3 class="text-sm sm:text-base font-extrabold text-white truncate">
                  {{ $t(demo.nameKey) }}
                </h3>
                <p class="text-xs font-semibold text-orange-300 group-hover:text-orange-200">
                  {{ $t("use_cases.open_demo") }}
                </p>
              </div>
            </div>

            <span
              class="w-7 h-7 rounded-full bg-white/15 group-hover:bg-orange-500 text-white flex items-center justify-center transition-colors shrink-0"
              aria-hidden="true"
            >
              <BaseIcon name="arrow-up-right" class="w-3.5 h-3.5" />
            </span>
          </div>
        </a>
      </div>

      <p class="mt-7 text-center text-xs sm:text-sm font-medium text-slate-600 dark:text-slate-300">
        {{ $t("use_cases.plan_switch_note") }}
      </p>
    </div>
  </section>
</template>

<script setup>
import { DEMO_SHOWCASES } from "~/utils/demoMenus";

const localePath = useLocalePath();
</script>
