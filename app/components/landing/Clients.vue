<script setup lang="ts">
interface ClientCardItem {
  slug: string
  name?: string
  nameAr?: string
  nameEn?: string
  logo: string
  itemsCount?: number
}

const { locale } = useI18n()
const localePath = useLocalePath()
const { trackEvent } = useMetaPixel()

const { data } = await useFetch<{ clients: ClientCardItem[] }>('/api/public/clients')

const clientsList = computed(() => data.value?.clients ?? [])
const isMarquee = computed(() => clientsList.value.length >= 4)

const marqueeSequence = computed(() => {
  const list = clientsList.value
  if (list.length === 0) return []
  const repeatCount = Math.max(2, Math.ceil(10 / list.length))
  const result: ClientCardItem[] = []
  for (let i = 0; i < repeatCount; i++) {
    result.push(...list)
  }
  return result
})

const marqueeGroups = computed(() =>
  isMarquee.value ? [marqueeSequence.value, marqueeSequence.value] : [clientsList.value],
)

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
} = useInteractiveMarquee(marqueeRef, { speedPxPerSec: 28, enabled: isMarquee })

const getClientName = (client: ClientCardItem) =>
  locale.value === 'en'
    ? client.nameEn || client.name || client.nameAr || client.slug
    : client.nameAr || client.name || client.nameEn || client.slug

const getClientUrl = (slug: string) => `${localePath(`/menu/${encodeURIComponent(slug)}`)}?view=menu`

const trackClientView = (slug: string) => {
  trackEvent('ViewContent', {
    content_name: slug,
    content_category: 'client_menu',
  })
}
</script>

<template>
  <section
    v-if="clientsList.length > 0"
    id="clients"
    class="py-16 sm:py-24 bg-slate-50/70 dark:bg-slate-900 border-y border-slate-200/60 dark:border-slate-800 relative overflow-hidden transition-colors duration-300"
    :dir="$i18n.locale === 'ar' ? 'rtl' : 'ltr'"
  >
    <!-- Decorative background glow -->
    <div class="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-96 h-96 bg-orange-100/40 dark:bg-orange-500/10 rounded-full blur-3xl pointer-events-none"></div>

    <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
      <!-- Section Header -->
      <div class="text-center max-w-3xl mx-auto mb-2 sm:mb-4">
        <div class="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-orange-100/80 dark:bg-orange-500/15 dark:border dark:border-orange-500/25 text-orange-700 dark:text-orange-300 text-xs font-black mb-4 shadow-2xs">
          <span>{{ $t('clients.badge') }}</span>
        </div>
        <h2 class="text-3xl sm:text-4xl lg:text-5xl font-black text-slate-900 dark:text-white tracking-tight leading-[1.45] mb-4">
          {{ $t('clients.title_part1') }}
          <span class="relative inline-block py-1 text-orange-600 dark:text-orange-400">
            {{ $t('clients.title_part2') }}
            <svg
              class="absolute -bottom-2 left-0 w-full h-3 text-orange-300 dark:text-orange-500/60 pointer-events-none"
              viewBox="0 0 200 14"
              fill="none"
              preserveAspectRatio="none"
              aria-hidden="true"
            >
              <path
                d="M3 10.5C52 3.5 142 2.5 197 9.5"
                stroke="currentColor"
                stroke-width="4"
                stroke-linecap="round"
              />
            </svg>
          </span>
        </h2>
        <p class="text-slate-600 dark:text-slate-300 text-sm sm:text-base leading-relaxed max-w-2xl mx-auto">
          {{ $t('clients.subtitle') }}
        </p>
      </div>

      <!-- Compact Logo-Only Interactive Marquee -->
      <div class="relative">
        <template v-if="isMarquee">
          <div
            class="pointer-events-none absolute inset-y-0 left-0 w-12 sm:w-24 z-10 bg-gradient-to-r from-slate-50 dark:from-slate-900 to-transparent"
            aria-hidden="true"
          />
          <div
            class="pointer-events-none absolute inset-y-0 right-0 w-12 sm:w-24 z-10 bg-gradient-to-l from-slate-50 dark:from-slate-900 to-transparent"
            aria-hidden="true"
          />
        </template>

        <div
          ref="marqueeRef"
          :dir="isMarquee ? 'ltr' : undefined"
          :class="[
            isMarquee
              ? 'clients-marquee overflow-x-auto no-scrollbar select-none pt-16 pb-4'
              : 'max-w-5xl mx-auto pt-14 pb-2',
            isMarquee ? (isDragging ? 'cursor-grabbing' : 'cursor-grab') : '',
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
          <div :class="isMarquee ? 'flex w-max' : 'flex flex-wrap items-center justify-center gap-4 sm:gap-6 px-4'">
            <div
              v-for="(group, groupIdx) in marqueeGroups"
              :key="groupIdx"
              :class="isMarquee ? 'clients-group flex items-center gap-4 sm:gap-6 pr-4 sm:pr-6 shrink-0' : 'contents'"
              :aria-hidden="isMarquee && groupIdx === 1 ? 'true' : undefined"
            >
              <NuxtLink
                v-for="(client, itemIdx) in group"
                :key="`${groupIdx}-${client.slug}-${itemIdx}`"
                :to="getClientUrl(client.slug)"
                target="_blank"
                rel="noopener noreferrer"
                draggable="false"
                :aria-label="getClientName(client)"
                :tabindex="isMarquee && groupIdx === 1 ? -1 : undefined"
                class="group relative w-20 h-20 sm:w-24 sm:h-24 shrink-0 rounded-2xl bg-white dark:bg-slate-800 border border-slate-200/80 dark:border-slate-700/80 shadow-sm hover:shadow-md hover:-translate-y-0.5 hover:border-orange-300 dark:hover:border-orange-500/50 hover:z-20 focus-visible:z-20 transition-all duration-300 flex items-center justify-center p-2.5 sm:p-3 focus:outline-none focus-visible:ring-2 focus-visible:ring-orange-500/40"
                @click="trackClientView(client.slug)"
              >
                <div
                  role="tooltip"
                  :dir="$i18n.locale === 'ar' ? 'rtl' : 'ltr'"
                  class="pointer-events-none absolute bottom-full left-1/2 -translate-x-1/2 mb-2.5 z-30 opacity-0 translate-y-1 group-hover:opacity-100 group-hover:translate-y-0 group-focus-visible:opacity-100 group-focus-visible:translate-y-0 transition-all duration-200"
                >
                  <div
                    class="relative bg-slate-900 dark:bg-slate-800 text-white border border-slate-700/60 shadow-lg rounded-xl px-3 py-1.5 whitespace-nowrap text-center"
                  >
                    <span class="block text-xs font-bold leading-tight text-white">
                      {{ getClientName(client) }}
                    </span>
                    <span
                      v-if="client.itemsCount && client.itemsCount > 0"
                      class="block text-[11px] font-medium text-orange-300 mt-0.5 leading-tight"
                    >
                      {{ $t('clients.items_count', { count: client.itemsCount }) }}
                    </span>
                    <span
                      class="absolute top-full left-1/2 -translate-x-1/2 -mt-px border-4 border-transparent border-t-slate-900 dark:border-t-slate-800"
                      aria-hidden="true"
                    />
                  </div>
                </div>
                <img
                  :src="client.logo"
                  :alt="getClientName(client)"
                  draggable="false"
                  loading="lazy"
                  class="w-full h-full object-contain rounded-xl transition-transform duration-300 group-hover:scale-105"
                />
              </NuxtLink>
            </div>
          </div>
        </div>
      </div>
    </div>
  </section>
</template>

<style scoped>
.clients-marquee {
  scroll-behavior: auto;
  scrollbar-width: none;
  -ms-overflow-style: none;
}

.clients-marquee::-webkit-scrollbar {
  display: none;
}
</style>
