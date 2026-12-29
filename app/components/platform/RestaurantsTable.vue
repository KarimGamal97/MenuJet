<template>
  <div class="bg-white p-4 sm:p-6 rounded-[2rem] shadow-xs border border-gray-100 space-y-5">
    <!-- Search, Filters & Sort -->
    <div class="flex flex-col gap-3">
      <div class="flex flex-col lg:flex-row gap-3 items-stretch lg:items-center justify-between">
        <div class="w-full lg:max-w-sm">
          <BaseInput
            :modelValue="searchQuery"
            @update:modelValue="emit('update:searchQuery', String($event))"
            type="text"
            :placeholder="$t('platform.search_placeholder')"
            class="!border !border-gray-200 !py-2.5 !px-4 !bg-gray-50/70 focus:!bg-white !rounded-2xl shadow-none"
          />
        </div>

        <div class="flex flex-wrap items-center gap-2">
          <button
            v-for="tab in statusTabs"
            :key="tab.key"
            type="button"
            @click="emit('update:statusFilter', tab.key)"
            :class="[
              'px-3.5 py-2 rounded-xl text-xs font-black transition-all cursor-pointer',
              statusFilter === tab.key
                ? 'bg-gray-900 text-white shadow-xs'
                : 'bg-gray-100 text-gray-600 hover:bg-gray-200',
            ]"
          >
            {{ tab.label }}
          </button>

          <select
            :value="planFilter"
            @change="emit('update:planFilter', ($event.target as HTMLSelectElement).value as any)"
            class="px-3 py-2 rounded-xl border border-gray-200 bg-white text-xs font-bold text-gray-700 focus:outline-none focus:border-orange-500 cursor-pointer"
          >
            <option value="all">{{ $t("platform.all_plans") }}</option>
            <option value="free">{{ $t("plans.free_name") }}</option>
            <option value="basic">{{ $t("plans.basic_name") }}</option>
            <option value="pro">{{ $t("plans.pro_name") }}</option>
          </select>

          <select
            :value="sortBy"
            @change="emit('update:sortBy', ($event.target as HTMLSelectElement).value as PlatformSortBy)"
            class="px-3 py-2 rounded-xl border border-gray-200 bg-white text-xs font-bold text-gray-700 focus:outline-none focus:border-orange-500 cursor-pointer"
          >
            <option value="recent">{{ $t("platform.sort_recent") }}</option>
            <option value="today_revenue">{{ $t("platform.sort_today_revenue") }}</option>
            <option value="today_orders">{{ $t("platform.sort_today_orders") }}</option>
            <option value="total_orders">{{ $t("platform.sort_total_orders") }}</option>
            <option value="expiring">{{ $t("platform.sort_expiring") }}</option>
          </select>
        </div>
      </div>

      <div
        v-if="!loading && restaurants.length > 0"
        ref="listTopRef"
        class="flex flex-wrap items-center justify-between gap-2 px-1"
      >
        <span class="text-xs font-bold text-gray-500">
          {{
            $t("platform.page_range", {
              from: rangeStart,
              to: rangeEnd,
              total: restaurants.length,
            })
          }}
        </span>

        <select
          v-model.number="pageSize"
          class="px-2.5 py-1.5 rounded-xl border border-gray-200 bg-white text-xs font-bold text-gray-700 focus:outline-none focus:border-orange-500 cursor-pointer"
        >
          <option :value="6">{{ $t("platform.per_page_label", { count: 6 }) }}</option>
          <option :value="12">{{ $t("platform.per_page_label", { count: 12 }) }}</option>
          <option :value="24">{{ $t("platform.per_page_label", { count: 24 }) }}</option>
        </select>
      </div>
    </div>

    <!-- Loading Skeleton -->
    <div v-if="loading" class="grid grid-cols-1 lg:grid-cols-2 gap-3.5 py-4">
      <div
        v-for="i in 6"
        :key="i"
        class="h-48 bg-gray-100 rounded-3xl animate-pulse"
      />
    </div>

    <!-- Empty State -->
    <div v-else-if="restaurants.length === 0" class="py-16 text-center">
      <div class="w-14 h-14 bg-gray-50 text-gray-400 rounded-2xl flex items-center justify-center mx-auto mb-3">
        <BaseIcon name="store" class="w-7 h-7" />
      </div>
      <p class="text-gray-500 font-bold text-sm">
        {{ $t("platform.empty") }}
      </p>
    </div>

    <!-- Organized Restaurant Cards -->
    <div v-else class="space-y-4">
      <div class="grid grid-cols-1 lg:grid-cols-2 gap-3.5 items-start">
        <div
          v-for="r in paginatedRestaurants"
          :key="r.id"
          class="flex flex-col justify-between rounded-3xl bg-gray-50/55 hover:bg-white border border-gray-200/80 hover:border-orange-200 p-3.5 sm:p-4 transition-all gap-3 shadow-2xs"
        >
          <div class="space-y-2.5">
            <!-- Band 1: Identity & Subscription Status -->
            <div class="flex flex-col sm:flex-row sm:items-start justify-between gap-2.5">
              <div class="min-w-0 flex-1 space-y-1">
                <div class="flex flex-wrap items-center gap-1.5">
                  <span class="font-black text-gray-900 text-sm sm:text-base">
                    {{ getDisplayName(r) }}
                  </span>
                  <NuxtLink
                    v-if="r.slug"
                    :to="`/menu/${r.slug}`"
                    target="_blank"
                    class="inline-flex items-center gap-1 text-[11px] font-bold text-orange-600 hover:underline bg-orange-50 px-2 py-0.5 rounded-lg"
                    dir="ltr"
                  >
                    <span>/{{ r.slug }}</span>
                    <BaseIcon name="external-link" class="w-3 h-3" />
                  </NuxtLink>
                  <span
                    v-if="r.show_in_clients && !r.is_demo"
                    class="inline-flex items-center gap-1 text-[10px] font-black text-emerald-700 bg-emerald-50 border border-emerald-200/70 px-2 py-0.5 rounded-full whitespace-nowrap"
                  >
                    {{ $t("platform.badge_featured_client") }}
                  </span>
                  <span
                    v-if="r.is_demo"
                    class="inline-flex items-center gap-1 text-[10px] font-black text-purple-700 bg-purple-50 border border-purple-200/70 px-2 py-0.5 rounded-full whitespace-nowrap"
                  >
                    {{ $t("platform.badge_demo") }}
                  </span>
                </div>

                <!-- Contact Info Strip -->
                <div class="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-gray-500 font-medium">
                  <span
                    v-if="r.full_name && r.full_name !== getDisplayName(r)"
                    class="inline-flex items-center gap-1 text-gray-700 font-bold"
                  >
                    <BaseIcon name="user" class="w-3.5 h-3.5 text-gray-400 shrink-0" />
                    <span>{{ r.full_name }}</span>
                  </span>
                  <a
                    v-if="getContactPhone(r)"
                    :href="buildWhatsAppUrl(getContactPhone(r))"
                    target="_blank"
                    rel="noopener noreferrer"
                    class="inline-flex items-center gap-1 text-emerald-700 font-bold hover:underline"
                  >
                    <BaseIcon name="whatsapp" solid class="w-3.5 h-3.5 shrink-0" />
                    <span dir="ltr">{{ getContactPhone(r) }}</span>
                  </a>
                  <span dir="ltr" class="truncate max-w-[190px]">
                    {{ r.email || "—" }}
                  </span>
                </div>
              </div>

              <!-- Plan + Subscription Expiry Pills -->
              <div class="flex flex-wrap sm:flex-col items-center sm:items-end gap-1 shrink-0">
                <div class="flex flex-wrap items-center gap-1">
                  <span
                    :class="getPlanBadgeClass(r)"
                    class="px-2.5 py-0.5 rounded-xl text-[11px] font-black inline-block whitespace-nowrap"
                  >
                    {{ getPlanLabel(r) }}
                  </span>
                  <span
                    :class="getStatusBadgeClass(r)"
                    class="px-2 py-0.5 rounded-xl text-[11px] font-black whitespace-nowrap"
                  >
                    {{ getStatusText(r) }}
                  </span>
                </div>
                <span
                  v-if="r.subscription_end_date"
                  class="text-[11px] text-gray-400 font-bold whitespace-nowrap"
                  dir="ltr"
                >
                  {{ formatDateTime(r.subscription_end_date) }}
                </span>
              </div>
            </div>

            <!-- Band 2: Orders & Today Earnings Strip (2x2 inside each card) -->
            <div class="grid grid-cols-2 gap-2 bg-white rounded-2xl p-2.5 border border-gray-100">
              <!-- Today Orders -->
              <div class="flex items-center gap-2 px-1.5 py-1 rounded-xl">
                <div
                  :class="[
                    'w-8 h-8 rounded-xl flex items-center justify-center shrink-0',
                    (r.today_orders_count || 0) > 0
                      ? 'bg-orange-50 text-orange-600'
                      : 'bg-gray-100 text-gray-400',
                  ]"
                >
                  <BaseIcon name="cart" class="w-4 h-4" />
                </div>
                <div class="min-w-0">
                  <p class="text-[10px] font-bold text-gray-400 truncate">
                    {{ $t("platform.metric_today_orders") }}
                  </p>
                  <p
                    :class="(r.today_orders_count || 0) > 0 ? 'text-orange-600' : 'text-gray-700'"
                    class="text-xs sm:text-sm font-black truncate"
                  >
                    {{ Number(r.today_orders_count || 0).toLocaleString() }} {{ $t("platform.orders_unit") }}
                  </p>
                </div>
              </div>

              <!-- Today Revenue -->
              <div class="flex items-center gap-2 px-1.5 py-1 rounded-xl">
                <div
                  :class="[
                    'w-8 h-8 rounded-xl flex items-center justify-center shrink-0',
                    (r.today_revenue || 0) > 0
                      ? 'bg-emerald-50 text-emerald-600'
                      : 'bg-gray-100 text-gray-400',
                  ]"
                >
                  <BaseIcon name="wallet" class="w-4 h-4" />
                </div>
                <div class="min-w-0">
                  <p class="text-[10px] font-bold text-gray-400 truncate">
                    {{ $t("platform.metric_today_revenue") }}
                  </p>
                  <p
                    :class="(r.today_revenue || 0) > 0 ? 'text-emerald-700' : 'text-gray-700'"
                    class="text-xs sm:text-sm font-black truncate"
                  >
                    {{ Number(r.today_revenue || 0).toLocaleString() }} {{ $t("currency") }}
                  </p>
                </div>
              </div>

              <!-- All-Time Orders & Revenue + Last Order -->
              <div class="flex items-center gap-2 px-1.5 py-1 rounded-xl">
                <div class="w-8 h-8 rounded-xl bg-slate-100 text-slate-600 flex items-center justify-center shrink-0">
                  <BaseIcon name="clock" class="w-4 h-4" />
                </div>
                <div class="min-w-0">
                  <p class="text-[10px] font-bold text-gray-400 truncate">
                    {{ $t("platform.metric_total_sales") }}
                  </p>
                  <p class="text-xs font-black text-gray-800 truncate">
                    {{ Number(r.orders_count || 0).toLocaleString() }} {{ $t("platform.orders_unit") }} •
                    {{ Number(r.total_revenue || 0).toLocaleString() }} {{ $t("currency") }}
                  </p>
                  <p v-if="r.last_order_at" class="text-[10px] font-bold text-gray-400 truncate">
                    {{ $t("platform.last_order_label") }}: {{ formatShortDateTime(r.last_order_at) }}
                  </p>
                </div>
              </div>

              <!-- Catalog Items Count -->
              <div class="flex items-center gap-2 px-1.5 py-1 rounded-xl">
                <div class="w-8 h-8 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center shrink-0">
                  <BaseIcon name="boxes" class="w-4 h-4" />
                </div>
                <div class="min-w-0">
                  <p class="text-[10px] font-bold text-gray-400 truncate">
                    {{ $t("platform.metric_menu_items") }}
                  </p>
                  <p class="text-xs sm:text-sm font-black text-gray-800 truncate">
                    {{ Number(r.items_count || 0).toLocaleString() }} {{ $t("platform.items_unit") }}
                  </p>
                </div>
              </div>
            </div>
          </div>

          <!-- Band 2.5: Renewal Alert & Ready Message (collapsible, when <= 2 days remaining or expired) -->
          <div
            v-if="isRenewalDueWithinTwoDays(r)"
            :class="[
              'rounded-2xl border overflow-hidden transition-colors',
              isExpired(r)
                ? 'bg-red-50/75 border-red-200/80'
                : 'bg-amber-50/85 border-amber-200/90',
            ]"
          >
            <div
              role="button"
              tabindex="0"
              @click="toggleRenewalBox(r.id)"
              @keydown.enter.prevent="toggleRenewalBox(r.id)"
              @keydown.space.prevent="toggleRenewalBox(r.id)"
              :aria-expanded="Boolean(expandedRenewalIds[r.id])"
              class="px-3 py-2 flex flex-wrap items-center justify-between gap-2 cursor-pointer select-none hover:bg-black/[0.02] transition-colors"
            >
              <span
                :class="isExpired(r) ? 'text-red-700' : 'text-amber-800'"
                class="inline-flex items-center gap-1.5 text-xs font-black"
              >
                <BaseIcon :name="isExpired(r) ? 'alert' : 'clock'" class="w-4 h-4 shrink-0" />
                <span>
                  {{
                    isExpired(r)
                      ? $t("platform.renewal_alert_expired")
                      : $t("platform.renewal_alert_expiring")
                  }}
                </span>
              </span>

              <div class="flex flex-wrap items-center gap-1.5">
                <template v-if="getContactPhone(r)">
                  <button
                    type="button"
                    @click.stop="copyText(`phone-${r.id}`, getContactPhone(r), $t('platform.phone_copied'))"
                    :title="$t('platform.copy_phone')"
                    class="inline-flex items-center gap-1 px-2 py-1 rounded-xl bg-white border border-gray-200 hover:border-gray-300 text-gray-800 text-[11px] font-black transition-colors cursor-pointer"
                  >
                    <BaseIcon
                      :name="copiedKey === `phone-${r.id}` ? 'check' : 'phone-call'"
                      class="w-3.5 h-3.5 text-emerald-600 shrink-0"
                    />
                    <span dir="ltr">{{ getContactPhone(r) }}</span>
                  </button>

                  <a
                    v-if="buildWhatsAppUrl(getContactPhone(r), getCardRenewalMessage(r))"
                    :href="buildWhatsAppUrl(getContactPhone(r), getCardRenewalMessage(r))"
                    target="_blank"
                    rel="noopener noreferrer"
                    @click.stop
                    class="inline-flex items-center gap-1 px-2 py-1 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-black transition-colors"
                  >
                    <BaseIcon name="whatsapp" solid class="w-3.5 h-3.5 shrink-0" />
                    <span>{{ $t("platform.send_whatsapp_btn") }}</span>
                  </a>
                </template>
                <span
                  v-else
                  class="text-[11px] font-bold text-gray-500 bg-white/80 px-2 py-1 rounded-xl border border-gray-200/70"
                >
                  {{ $t("platform.no_phone_recorded") }}
                </span>

                <span class="w-7 h-7 rounded-xl bg-white/85 border border-black/10 text-gray-600 flex items-center justify-center shrink-0">
                  <BaseIcon
                    name="chevron-down"
                    class="w-3.5 h-3.5 transition-transform duration-200"
                    :class="expandedRenewalIds[r.id] ? 'rotate-180' : ''"
                  />
                </span>
              </div>
            </div>

            <div
              class="grid transition-all duration-200 ease-out"
              :class="expandedRenewalIds[r.id] ? 'grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0'"
            >
              <div class="overflow-hidden">
                <div class="px-3 pb-3 pt-1">
                  <div class="bg-white/95 rounded-xl border border-black/5 p-2.5 flex flex-col sm:flex-row sm:items-end justify-between gap-2.5">
                    <p class="text-[11px] font-medium text-gray-700 leading-relaxed whitespace-pre-line flex-1">
                      {{ getCardRenewalMessage(r) }}
                    </p>
                    <button
                      type="button"
                      @click="copyText(`msg-${r.id}`, getCardRenewalMessage(r), $t('platform.copied_renewal_msg'))"
                      :class="[
                        'inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-black transition-all cursor-pointer shrink-0 border',
                        copiedKey === `msg-${r.id}`
                          ? 'bg-emerald-50 border-emerald-300 text-emerald-700'
                          : 'bg-gray-900 hover:bg-gray-800 border-transparent text-white',
                      ]"
                    >
                      <BaseIcon
                        :name="copiedKey === `msg-${r.id}` ? 'check' : 'copy'"
                        class="w-3.5 h-3.5 shrink-0"
                      />
                      <span>
                        {{
                          copiedKey === `msg-${r.id}`
                            ? $t("platform.copied_renewal_msg")
                            : $t("platform.copy_renewal_msg")
                        }}
                      </span>
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>

          <!-- Band 3: Organized Action Controls (100% of existing actions preserved) -->
          <div class="pt-2.5 border-t border-gray-200/70 flex flex-wrap items-center justify-between gap-2">
            <!-- Visibility & Account Type Flags -->
            <div class="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                @click="emit('toggle-clients', r)"
                :disabled="saving || Boolean(r.is_demo)"
                :title="$t('platform.toggle_show_clients_title')"
                :class="[
                  'inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl border text-xs font-bold transition-colors cursor-pointer whitespace-nowrap disabled:opacity-40',
                  r.show_in_clients && !r.is_demo
                    ? 'bg-emerald-50 text-emerald-700 border-emerald-200 hover:bg-emerald-100'
                    : 'bg-white text-gray-600 border-gray-200 hover:bg-gray-50',
                ]"
              >
                <BaseIcon :name="r.show_in_clients && !r.is_demo ? 'eye' : 'eye-off'" class="w-3.5 h-3.5" />
                <span>{{ $t("platform.btn_show_clients") }}</span>
              </button>

              <button
                type="button"
                @click="emit('toggle-demo', r)"
                :disabled="saving"
                :title="$t('platform.toggle_demo_title')"
                :class="[
                  'px-2.5 py-1.5 rounded-xl border text-xs font-bold transition-colors cursor-pointer whitespace-nowrap disabled:opacity-50',
                  r.is_demo
                    ? 'bg-purple-50 text-purple-700 border-purple-200 hover:bg-purple-100'
                    : 'bg-white text-gray-600 border-gray-200 hover:bg-gray-50',
                ]"
              >
                {{ r.is_demo ? $t("platform.btn_demo_on") : $t("platform.btn_demo_off") }}
              </button>
            </div>

            <!-- Subscription & Lifecycle Controls -->
            <div class="flex flex-wrap items-center justify-end gap-1.5">
              <button
                type="button"
                @click="emit('renew', r)"
                class="px-3 py-1.5 rounded-xl bg-orange-50 hover:bg-orange-100 text-orange-700 border border-orange-200/80 text-xs font-black transition-colors cursor-pointer whitespace-nowrap"
              >
                {{ $t("platform.btn_manage") }}
              </button>

              <button
                type="button"
                @click="emit('toggle-active', r)"
                :disabled="saving"
                :title="isExpired(r) ? $t('platform.btn_activate') : $t('platform.btn_suspend')"
                :class="[
                  'px-2.5 py-1.5 rounded-xl border text-xs font-bold transition-colors cursor-pointer whitespace-nowrap disabled:opacity-50',
                  isExpired(r)
                    ? 'bg-emerald-50 text-emerald-700 border-emerald-200 hover:bg-emerald-100'
                    : 'bg-white text-amber-700 border-amber-200 hover:bg-amber-50',
                ]"
              >
                {{ isExpired(r) ? $t("platform.btn_activate") : $t("platform.btn_suspend") }}
              </button>

              <button
                type="button"
                @click="emit('delete', r)"
                :title="$t('platform.btn_delete')"
                :aria-label="$t('platform.btn_delete')"
                class="p-1.5 rounded-xl bg-white text-red-600 border border-red-100 hover:bg-red-50 transition-colors cursor-pointer"
              >
                <BaseIcon name="trash" class="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      </div>

      <!-- Pagination Controls -->
      <div
        v-if="totalPages > 1"
        class="flex flex-wrap items-center justify-center gap-2 pt-3"
      >
        <button
          type="button"
          :disabled="currentPage === 1"
          @click="changePage(currentPage - 1)"
          :aria-label="$t('platform.prev_page')"
          :title="$t('platform.prev_page')"
          class="w-9 h-9 flex items-center justify-center rounded-xl border border-gray-200 bg-white text-gray-600 transition-all shadow-2xs hover:border-orange-500 hover:text-orange-600 active:scale-95 disabled:opacity-30 disabled:cursor-not-allowed cursor-pointer"
        >
          <BaseIcon :name="$i18n.locale === 'ar' ? 'chevron-right' : 'chevron-left'" class="w-4 h-4" />
        </button>

        <template v-for="(p, idx) in visiblePages" :key="idx">
          <span
            v-if="p === '...'"
            class="w-7 h-9 flex items-center justify-center text-gray-400 font-black tracking-widest select-none text-xs"
          >
            •••
          </span>
          <button
            v-else
            type="button"
            @click="changePage(Number(p))"
            :class="[
              'w-9 h-9 flex items-center justify-center rounded-xl font-black text-xs transition-all shadow-2xs active:scale-95 cursor-pointer',
              currentPage === p
                ? 'bg-orange-600 text-white shadow-orange-100 shadow-md pointer-events-none'
                : 'bg-white border border-gray-200 text-gray-700 hover:border-orange-500 hover:text-orange-600',
            ]"
          >
            {{ p }}
          </button>
        </template>

        <button
          type="button"
          :disabled="currentPage >= totalPages"
          @click="changePage(currentPage + 1)"
          :aria-label="$t('platform.next_page')"
          :title="$t('platform.next_page')"
          class="w-9 h-9 flex items-center justify-center rounded-xl border border-gray-200 bg-white text-gray-600 transition-all shadow-2xs hover:border-orange-500 hover:text-orange-600 active:scale-95 disabled:opacity-30 disabled:cursor-not-allowed cursor-pointer"
        >
          <BaseIcon :name="$i18n.locale === 'ar' ? 'chevron-left' : 'chevron-right'" class="w-4 h-4" />
        </button>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import type {
  PlatformRestaurant,
  PlatformSortBy,
  PlatformStatus,
} from "~/composables/usePlatformRestaurants";
import {
  buildWhatsAppUrl,
  formatExactRemainingText,
  getExactSubscriptionRemaining,
  isSubscriptionExpiredCheck,
  resolvePlanId,
} from "~/utils/helpers";
import { useRenewalMessage } from "~/composables/useRenewalMessage";

const { t, locale } = useI18n();
const { $toast } = useNuxtApp();
const { buildRenewalMessage } = useRenewalMessage();

const now = ref(Date.now());
const copiedKey = ref("");
const expandedRenewalIds = ref<Record<string, boolean>>({});
let tickTimer: ReturnType<typeof setInterval> | null = null;
let copyTimer: ReturnType<typeof setTimeout> | null = null;

const toggleRenewalBox = (id: string) => {
  expandedRenewalIds.value[id] = !expandedRenewalIds.value[id];
};

onMounted(() => {
  tickTimer = setInterval(() => {
    now.value = Date.now();
  }, 30_000);
});

onBeforeUnmount(() => {
  if (tickTimer) clearInterval(tickTimer);
  if (copyTimer) clearTimeout(copyTimer);
});

const props = defineProps<{
  restaurants: PlatformRestaurant[];
  loading: boolean;
  saving: boolean;
  searchQuery: string;
  statusFilter: "all" | PlatformStatus;
  planFilter: "all" | "free" | "basic" | "pro";
  sortBy: PlatformSortBy;
  getDaysRemaining: (r: PlatformRestaurant) => number | null;
  getRestaurantStatus: (r: PlatformRestaurant) => PlatformStatus;
  getDisplayName: (r: PlatformRestaurant | null) => string;
}>();

const emit = defineEmits<{
  (e: "update:searchQuery", value: string): void;
  (e: "update:statusFilter", value: "all" | PlatformStatus): void;
  (e: "update:planFilter", value: "all" | "free" | "basic" | "pro"): void;
  (e: "update:sortBy", value: PlatformSortBy): void;
  (e: "renew", restaurant: PlatformRestaurant): void;
  (e: "toggle-active", restaurant: PlatformRestaurant): void;
  (e: "toggle-clients", restaurant: PlatformRestaurant): void;
  (e: "toggle-demo", restaurant: PlatformRestaurant): void;
  (e: "delete", restaurant: PlatformRestaurant): void;
}>();

const statusTabs = computed(() => [
  { key: "all" as const, label: t("common.all") },
  { key: "active" as const, label: t("platform.filter_active") },
  { key: "expiring" as const, label: t("platform.filter_expiring") },
  { key: "expired" as const, label: t("platform.filter_expired") },
  { key: "free" as const, label: t("platform.filter_free") },
]);

const isExpired = (r: PlatformRestaurant) => isSubscriptionExpiredCheck(r);

// Pagination state
const listTopRef = ref<HTMLElement | null>(null);
const currentPage = ref(1);
const pageSize = ref(6);

const totalPages = computed(() =>
  Math.max(1, Math.ceil(props.restaurants.length / pageSize.value)),
);

const paginatedRestaurants = computed(() => {
  const start = (currentPage.value - 1) * pageSize.value;
  return props.restaurants.slice(start, start + pageSize.value);
});

const rangeStart = computed(() =>
  props.restaurants.length === 0 ? 0 : (currentPage.value - 1) * pageSize.value + 1,
);

const rangeEnd = computed(() =>
  Math.min(currentPage.value * pageSize.value, props.restaurants.length),
);

const visiblePages = computed<Array<number | "...">>(() => {
  const total = totalPages.value;
  const current = currentPage.value;
  if (total <= 7) {
    return Array.from({ length: total }, (_, i) => i + 1);
  }
  const pages: Array<number | "..."> = [];
  if (current <= 4) {
    for (let i = 1; i <= 5; i++) pages.push(i);
    pages.push("...");
    pages.push(total);
  } else if (current >= total - 3) {
    pages.push(1);
    pages.push("...");
    for (let i = total - 4; i <= total; i++) pages.push(i);
  } else {
    pages.push(1, "...", current - 1, current, current + 1, "...", total);
  }
  return pages;
});

watch(
  [
    () => props.searchQuery,
    () => props.statusFilter,
    () => props.planFilter,
    () => props.sortBy,
    pageSize,
  ],
  () => {
    currentPage.value = 1;
  },
);

watch(totalPages, (nextTotal) => {
  if (currentPage.value > nextTotal) {
    currentPage.value = nextTotal;
  }
});

const changePage = (newPage: number) => {
  if (newPage < 1 || newPage > totalPages.value) return;
  currentPage.value = newPage;
  nextTick(() => {
    listTopRef.value?.scrollIntoView({ behavior: "smooth", block: "nearest" });
  });
};

const getPlanLabel = (r: PlatformRestaurant) => {
  const id = resolvePlanId(r);
  if (id === "pro") return t("plans.pro_name");
  if (id === "basic") return t("plans.basic_name");
  return t("plans.free_name");
};

const getPlanBadgeClass = (r: PlatformRestaurant) => {
  const id = resolvePlanId(r);
  if (id === "pro") return "bg-orange-100 text-orange-700";
  if (id === "basic") return "bg-blue-50 text-blue-700";
  return "bg-gray-100 text-gray-600";
};

const getStatusBadgeClass = (r: PlatformRestaurant) => {
  const s = props.getRestaurantStatus(r);
  if (s === "expired") return "bg-red-50 text-red-600 border border-red-200/70";
  if (s === "expiring") return "bg-amber-50 text-amber-700 border border-amber-200/70";
  if (s === "free") return "bg-emerald-50 text-emerald-700 border border-emerald-200/70";
  return "bg-emerald-50 text-emerald-700 border border-emerald-200/70";
};

const getContactPhone = (r: PlatformRestaurant): string =>
  String(r.whatsapp_number || r.social_phone || "").trim();

const isRenewalDueWithinTwoDays = (r: PlatformRestaurant): boolean => {
  if (r.is_demo) return false;
  const exact = getExactSubscriptionRemaining(r.subscription_end_date, now.value);
  if (exact) {
    return exact.expired || exact.diffMs <= 2 * 86_400_000;
  }
  return isExpired(r) && Boolean(r.subscription_end_date);
};

const getCardRenewalMessage = (r: PlatformRestaurant): string =>
  buildRenewalMessage(
    {
      name: props.getDisplayName(r),
      planId: resolvePlanId(r),
      expired: isExpired(r),
      subscriptionEndDate: r.subscription_end_date,
      daysRemaining: props.getDaysRemaining(r),
    },
    now.value,
  );

const copyText = async (key: string, text: string, successMessage: string) => {
  if (typeof window === "undefined" || !text) return;
  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(text);
    } else {
      const textarea = document.createElement("textarea");
      textarea.value = text;
      textarea.setAttribute("readonly", "");
      textarea.style.position = "fixed";
      textarea.style.opacity = "0";
      document.body.appendChild(textarea);
      textarea.select();
      document.execCommand("copy");
      document.body.removeChild(textarea);
    }
    copiedKey.value = key;
    $toast?.success?.(successMessage);
    if (copyTimer) clearTimeout(copyTimer);
    copyTimer = setTimeout(() => {
      if (copiedKey.value === key) copiedKey.value = "";
    }, 2200);
  } catch {
    // Ignore clipboard permission errors
  }
};

const getStatusText = (r: PlatformRestaurant) => {
  const s = props.getRestaurantStatus(r);
  if (s === "expired") return t("platform.status_expired");
  if (s === "free" && !r.subscription_end_date) return t("platform.status_active");
  const exact = getExactSubscriptionRemaining(r.subscription_end_date, now.value);
  if (exact) return formatExactRemainingText(exact, locale.value, true);
  return t("platform.status_active");
};

const formatDateTime = (iso: string) => {
  const d = new Date(iso);
  if (isNaN(d.getTime())) return "—";
  return d.toLocaleString(locale.value === "ar" ? "ar-EG" : "en-US", {
    year: "numeric",
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
};

const formatShortDateTime = (iso: string) => {
  const d = new Date(iso);
  if (isNaN(d.getTime())) return "—";
  return d.toLocaleString(locale.value === "ar" ? "ar-EG" : "en-US", {
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
};
</script>
