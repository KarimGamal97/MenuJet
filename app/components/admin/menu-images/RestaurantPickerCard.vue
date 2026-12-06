<script setup lang="ts">
import type { MenuImagesStats, RestaurantOption } from '~/composables/useAdminMenuImages'

interface Props {
  restaurants: RestaurantOption[]
  restaurantId: string
  manualMode: boolean
  loadingRestaurants: boolean
  loadingItems: boolean
  running: boolean
  stats: MenuImagesStats
}

const props = defineProps<Props>()

const emit = defineEmits<{
  (e: 'update:restaurantId', value: string): void
  (e: 'update:manualMode', value: boolean): void
  (e: 'change'): void
  (e: 'reload'): void
}>()

const isOpen = ref(false)
const query = ref('')
const highlightedIndex = ref(0)
const dropdownRef = ref<HTMLElement | null>(null)
const searchInputRef = ref<HTMLInputElement | null>(null)

function normalizeSearch(value: string): string {
  return String(value || '')
    .normalize('NFKC')
    .replace(/[\u064B-\u0652\u0670\u0640]/g, '')
    .replace(/[أإآ]/g, 'ا')
    .replace(/[ىئ]/g, 'ي')
    .replace(/ؤ/g, 'و')
    .replace(/ة/g, 'ه')
    .toLowerCase()
    .trim()
}

const selectedRestaurant = computed(() =>
  props.restaurants.find((r) => r.userId === props.restaurantId) || null,
)

const filteredRestaurants = computed(() => {
  const q = normalizeSearch(query.value)
  if (!q) return props.restaurants
  return props.restaurants.filter((r) => {
    const haystack = normalizeSearch(`${r.name} ${r.slug} ${r.userId}`)
    return haystack.includes(q)
  })
})

watch(filteredRestaurants, (list) => {
  if (highlightedIndex.value >= list.length) {
    highlightedIndex.value = Math.max(0, list.length - 1)
  }
})

function openDropdown() {
  if (props.loadingRestaurants || props.running) return
  isOpen.value = true
  query.value = ''
  highlightedIndex.value = 0
  nextTick(() => {
    searchInputRef.value?.focus()
  })
}

function toggleDropdown() {
  if (isOpen.value) {
    isOpen.value = false
  } else {
    openDropdown()
  }
}

function selectRestaurant(option: RestaurantOption) {
  emit('update:restaurantId', option.userId)
  emit('change')
  isOpen.value = false
  query.value = ''
}

function onSearchKeydown(ev: KeyboardEvent) {
  const list = filteredRestaurants.value
  if (ev.key === 'Escape') {
    isOpen.value = false
    return
  }
  if (ev.key === 'ArrowDown') {
    ev.preventDefault()
    if (list.length > 0) highlightedIndex.value = (highlightedIndex.value + 1) % list.length
    return
  }
  if (ev.key === 'ArrowUp') {
    ev.preventDefault()
    if (list.length > 0) highlightedIndex.value = (highlightedIndex.value - 1 + list.length) % list.length
    return
  }
  if (ev.key === 'Enter' && list.length > 0) {
    ev.preventDefault()
    const target = list[highlightedIndex.value]
    if (target) selectRestaurant(target)
  }
}

function onOutsideClick(ev: MouseEvent) {
  if (dropdownRef.value && !dropdownRef.value.contains(ev.target as Node)) {
    isOpen.value = false
  }
}

onMounted(() => {
  document.addEventListener('click', onOutsideClick)
})

onBeforeUnmount(() => {
  document.removeEventListener('click', onOutsideClick)
})
</script>

<template>
  <div class="rounded-3xl bg-white p-5 border border-slate-200/80 shadow-xs space-y-3">
    <div class="flex items-center justify-between gap-2">
      <label class="text-sm font-extrabold text-slate-800">{{ $t('admin_menu_images.select_restaurant_label') }}</label>
      <button
        type="button"
        class="text-xs font-bold text-orange-600 hover:text-orange-700 cursor-pointer"
        @click="isOpen = false; emit('update:manualMode', !manualMode)"
      >
        {{ manualMode ? $t('admin_menu_images.select_from_list') : $t('admin_menu_images.enter_manual_id') }}
      </button>
    </div>

    <div v-if="!manualMode" class="flex flex-col sm:flex-row gap-2.5">
      <div ref="dropdownRef" class="relative flex-1">
        <button
          type="button"
          :disabled="loadingRestaurants || running"
          :aria-expanded="isOpen"
          class="w-full flex items-center justify-between gap-3 rounded-2xl border bg-slate-50/70 hover:bg-white px-3.5 py-2.5 text-start transition-all cursor-pointer disabled:opacity-50"
          :class="isOpen ? 'border-orange-500 ring-2 ring-orange-500/15 bg-white' : 'border-slate-200 hover:border-slate-300'"
          @click="toggleDropdown"
        >
          <div class="flex items-center gap-2.5 min-w-0">
            <div class="w-8 h-8 rounded-xl bg-orange-50 text-orange-600 flex items-center justify-center shrink-0">
              <BaseIcon name="store" class="w-4 h-4" />
            </div>

            <div class="min-w-0 flex items-center gap-2 flex-wrap">
              <span v-if="selectedRestaurant" class="text-sm font-bold text-slate-900 truncate">
                {{ selectedRestaurant.name }}
              </span>
              <span v-else class="text-sm font-semibold text-slate-400 truncate">
                {{ loadingRestaurants ? $t('admin_menu_images.loading_restaurants') : $t('admin_menu_images.select_restaurant_placeholder') }}
              </span>

              <span
                v-if="selectedRestaurant?.slug"
                class="rounded-lg bg-slate-200/70 px-2 py-0.5 text-[11px] font-mono text-slate-600"
                dir="ltr"
              >
                /{{ selectedRestaurant.slug }}
              </span>
            </div>
          </div>

          <div class="flex items-center gap-2 shrink-0">
            <span
              v-if="selectedRestaurant"
              class="hidden sm:inline-flex rounded-full px-2.5 py-0.5 text-[11px] font-bold"
              :class="selectedRestaurant.withoutImage > 0 ? 'bg-amber-50 text-amber-700' : 'bg-emerald-50 text-emerald-700'"
            >
              {{
                selectedRestaurant.withoutImage > 0
                  ? $t('admin_menu_images.missing_of_total', { missing: selectedRestaurant.withoutImage, total: selectedRestaurant.total })
                  : $t('admin_menu_images.all_images_complete', { total: selectedRestaurant.total })
              }}
            </span>

            <BaseIcon
              name="chevron-down"
              class="w-4 h-4 text-slate-400 transition-transform duration-200 shrink-0"
              :class="isOpen ? 'rotate-180 text-orange-600' : ''"
            />
          </div>
        </button>

        <Transition
          enter-active-class="transition duration-150 ease-out"
          enter-from-class="opacity-0 -translate-y-1 scale-[0.99]"
          enter-to-class="opacity-100 translate-y-0 scale-100"
          leave-active-class="transition duration-100 ease-in"
          leave-from-class="opacity-100 translate-y-0 scale-100"
          leave-to-class="opacity-0 -translate-y-1 scale-[0.99]"
        >
          <div
            v-if="isOpen"
            class="absolute z-40 mt-2 w-full rounded-2xl bg-white border border-slate-200 shadow-xl shadow-slate-900/10 overflow-hidden"
          >
            <div class="p-2.5 border-b border-slate-100 bg-slate-50/70">
              <div class="relative flex items-center">
                <BaseIcon name="search" class="w-4 h-4 text-slate-400 absolute start-3 pointer-events-none" />
                <input
                  ref="searchInputRef"
                  v-model="query"
                  type="text"
                  :placeholder="$t('admin_menu_images.search_restaurant_placeholder')"
                  class="w-full rounded-xl border border-slate-200 bg-white ps-9 pe-8 py-2 text-xs font-semibold text-slate-800 placeholder:text-slate-400 focus:border-orange-500 focus:outline-none"
                  @keydown="onSearchKeydown"
                >
                <button
                  v-if="query"
                  type="button"
                  class="absolute end-2.5 text-slate-400 hover:text-slate-600 cursor-pointer"
                  @click="query = ''; searchInputRef?.focus()"
                >
                  <BaseIcon name="close" class="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            <div class="max-h-72 overflow-y-auto custom-scrollbar p-1.5 space-y-0.5">
              <button
                v-for="(r, idx) in filteredRestaurants"
                :key="r.userId"
                type="button"
                class="w-full flex items-center justify-between gap-3 rounded-xl px-3 py-2 text-start transition-colors cursor-pointer"
                :class="[
                  r.userId === restaurantId
                    ? 'bg-orange-50 text-orange-950'
                    : idx === highlightedIndex
                      ? 'bg-slate-100 text-slate-900'
                      : 'hover:bg-slate-50 text-slate-800',
                ]"
                @mouseenter="highlightedIndex = idx"
                @click="selectRestaurant(r)"
              >
                <div class="min-w-0 flex items-center gap-2">
                  <span class="text-sm font-bold truncate">{{ r.name }}</span>
                  <span
                    v-if="r.slug"
                    class="rounded-md bg-slate-100 px-1.5 py-0.5 text-[11px] font-mono text-slate-500 shrink-0"
                    dir="ltr"
                  >
                    /{{ r.slug }}
                  </span>
                </div>

                <div class="flex items-center gap-2 shrink-0">
                  <span
                    class="rounded-full px-2 py-0.5 text-[11px] font-bold"
                    :class="r.withoutImage > 0 ? 'bg-amber-50 text-amber-700' : 'bg-emerald-50 text-emerald-700'"
                  >
                    {{
                      r.withoutImage > 0
                        ? $t('admin_menu_images.missing_of_total', { missing: r.withoutImage, total: r.total })
                        : $t('admin_menu_images.all_images_complete', { total: r.total })
                    }}
                  </span>
                  <BaseIcon
                    v-if="r.userId === restaurantId"
                    name="check"
                    class="w-4 h-4 text-orange-600 shrink-0"
                  />
                </div>
              </button>

              <div
                v-if="filteredRestaurants.length === 0"
                class="py-6 text-center text-xs font-semibold text-slate-400"
              >
                {{ $t('admin_menu_images.no_matching_restaurants') }}
              </div>
            </div>
          </div>
        </Transition>
      </div>

      <button
        type="button"
        class="rounded-2xl bg-slate-900 hover:bg-slate-800 px-5 py-2.5 text-sm font-bold text-white disabled:opacity-50 cursor-pointer shrink-0"
        :disabled="loadingItems || loadingRestaurants || !restaurantId"
        @click="emit('reload')"
      >
        {{ loadingItems ? $t('admin_menu_images.loading_items') : $t('admin_menu_images.refresh_items') }}
      </button>
    </div>

    <div v-else class="flex flex-col sm:flex-row gap-2.5">
      <input
        :value="restaurantId"
        :placeholder="$t('admin_menu_images.manual_id_placeholder')"
        class="flex-1 rounded-2xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm font-mono text-slate-800 focus:border-orange-500 focus:outline-none"
        dir="ltr"
        @input="emit('update:restaurantId', ($event.target as HTMLInputElement).value)"
      >
      <button
        type="button"
        class="rounded-2xl bg-slate-900 hover:bg-slate-800 px-5 py-2.5 text-sm font-bold text-white disabled:opacity-50 cursor-pointer shrink-0"
        :disabled="loadingItems || !restaurantId.trim()"
        @click="emit('reload')"
      >
        {{ loadingItems ? $t('admin_menu_images.loading_items') : $t('admin_menu_images.load_items') }}
      </button>
    </div>

    <div v-if="stats.total > 0" class="flex flex-wrap items-center gap-2 pt-1 text-xs font-bold">
      <span class="rounded-full bg-slate-100 px-3 py-1 text-slate-700">{{ $t('admin_menu_images.stats_total', { count: stats.total }) }}</span>
      <span class="rounded-full bg-emerald-50 px-3 py-1 text-emerald-700">{{ $t('admin_menu_images.stats_with_image', { count: stats.withImage }) }}</span>
      <span class="rounded-full bg-amber-50 px-3 py-1 text-amber-700">{{ $t('admin_menu_images.stats_without_image', { count: stats.withoutImage }) }}</span>
    </div>
  </div>
</template>
