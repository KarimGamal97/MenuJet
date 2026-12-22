<template>
  <div class="p-6 space-y-6" :dir="$i18n.locale === 'ar' ? 'rtl' : 'ltr'">
    <!-- Smart Lock Screen for Free Plan Users -->
    <div
      v-if="!can('allow_analytics')"
      class="bg-white p-8 md:p-14 rounded-[2.5rem] border border-orange-100 shadow-sm text-center flex flex-col items-center justify-center relative overflow-hidden"
    >
      <div
        class="w-16 h-16 bg-gradient-to-tr from-orange-500 to-amber-400 text-white rounded-3xl flex items-center justify-center text-3xl shadow-lg shadow-orange-500/25 mb-4"
      >
        📊
      </div>
      <span
        class="inline-block bg-orange-100 text-orange-700 text-xs font-black px-4 py-1.5 rounded-full mb-3"
      >
        {{ $t("plans.exclusive_badge") }}
      </span>
      <h2 class="text-2xl md:text-3xl font-black text-slate-900 mb-2">
        {{ $t("plans.sales_lock_title") }}
      </h2>
      <p
        class="text-slate-500 text-sm md:text-base max-w-lg mb-8 leading-relaxed font-medium"
      >
        {{ $t("plans.sales_lock_desc") }}
      </p>

      <button
        type="button"
        @click="showUpgradeModal = true"
        class="inline-flex items-center gap-2 bg-gradient-to-r from-orange-600 to-amber-500 hover:from-orange-500 hover:to-amber-400 text-white font-black py-4 px-8 rounded-2xl shadow-xl shadow-orange-500/25 transition-transform active:scale-95 text-base cursor-pointer"
      >
        <BaseIcon name="bolt" class="w-4 h-4" />
        {{ $t("plans.sales_lock_btn") }}
      </button>

      <!-- Upgrade Modal -->
      <UpgradeModal
        :isOpen="showUpgradeModal"
        :title="$t('plans.sales_modal_title')"
        :badgeText="$t('plans.basic_badge_short')"
        :message="$t('plans.sales_modal_msg')"
        @close="showUpgradeModal = false"
      />
    </div>

    <!-- Main content for active subscribers -->
    <template v-else>
      <!-- Header and date filter -->
      <div class="bg-white p-8 rounded-[2.5rem] border border-gray-100 shadow-sm">
        <div class="flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div>
            <h1 class="text-3xl font-black text-gray-900 flex items-center gap-3">
              {{ headerTitle }}
              <BaseIcon name="chart" class="w-8 h-8 text-green-600" />
            </h1>
            <p class="text-gray-500 mt-2">
              {{ $t("admin.search_profit") }}
            </p>
          </div>

          <div class="flex flex-wrap items-end gap-3">
            <div class="space-y-1">
              <label class="text-xs font-bold text-gray-400 px-1">{{ $t("admin.from_date") }}</label>
              <input
                type="date"
                v-model="startDate"
                class="block w-full px-4 py-3 bg-gray-50 border-none rounded-2xl text-sm font-bold text-gray-700 focus:ring-2 focus:ring-green-500 outline-none transition-all"
              />
            </div>
            <div class="space-y-1">
              <label class="text-xs font-bold text-gray-400 px-1">{{ $t("admin.to_date") }}</label>
              <input
                type="date"
                v-model="endDate"
                class="block w-full px-4 py-3 bg-gray-50 border-none rounded-2xl text-sm font-bold text-gray-700 focus:ring-2 focus:ring-green-500 outline-none transition-all"
              />
            </div>
            <BaseButton
              variant="primary"
              @click="fetchSales"
              :loading="loading"
              class="!h-[52px] !px-7 !bg-green-600 hover:!bg-green-700 shadow-lg shadow-green-100 transition-transform active:scale-95"
            >
              {{ $t("admin.search_btn") }}
            </BaseButton>
            <button
              type="button"
              @click="selectToday"
              class="h-[52px] px-4 rounded-2xl bg-gray-100 hover:bg-gray-200 text-gray-700 font-bold text-xs sm:text-sm transition-colors cursor-pointer"
            >
              {{ $t("admin.quick_today") }}
            </button>
            <button
              v-if="hasDateFilter"
              type="button"
              @click="resetDates"
              class="h-[52px] px-4 rounded-2xl bg-orange-50 hover:bg-orange-100 text-orange-700 font-bold text-xs sm:text-sm transition-colors cursor-pointer"
            >
              {{ $t("admin.reset_dates") }}
            </button>
          </div>
        </div>
      </div>

      <!-- Revenue summary -->
      <div class="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div class="bg-green-50 p-6 rounded-[2rem] border border-green-100 flex items-center gap-4 group hover:shadow-lg transition-all">
          <div class="w-14 h-14 bg-green-600/10 rounded-2xl flex items-center justify-center text-green-600 group-hover:scale-110 transition-transform">
            <BaseIcon name="chart" class="w-8 h-8" />
          </div>
          <div>
            <p class="text-sm font-bold text-green-600/60 uppercase">{{ revenueCardLabel }}</p>
            <div class="flex items-center gap-2">
              <p class="text-3xl font-black text-green-600">{{ totalRevenue.toLocaleString() }}</p>
              <span class="text-sm font-bold text-green-300">{{ $t("currency") }}</span>
            </div>
          </div>
        </div>

        <div class="bg-blue-50 p-6 rounded-[2rem] border border-blue-100 flex items-center gap-4 group hover:shadow-lg transition-all">
          <div class="w-14 h-14 bg-blue-600/10 rounded-2xl flex items-center justify-center text-blue-600 group-hover:scale-110 transition-transform">
            <BaseIcon name="cart" class="w-8 h-8" />
          </div>
          <div>
            <p class="text-sm font-bold text-blue-600/60 uppercase">{{ ordersCardLabel }}</p>
            <div class="flex items-center gap-2">
              <p class="text-3xl font-black text-blue-600">{{ orders.length.toLocaleString() }}</p>
              <span class="text-sm font-bold text-blue-300">{{ $t("admin.visits_unit") }}</span>
            </div>
          </div>
        </div>
      </div>

      <!-- Orders list for selected period -->
      <div v-if="loading" class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        <div v-for="i in 3" :key="i" class="h-64 bg-gray-100 animate-pulse rounded-[2.5rem]"></div>
      </div>

      <div v-else-if="orders.length === 0" class="bg-gray-50 border-2 border-dashed border-gray-100 rounded-[2.5rem] py-20 flex flex-col items-center justify-center">
         <BaseIcon name="boxes" class="w-20 h-20 text-gray-200 mb-4" />
         <p class="text-gray-400 font-bold opacity-60">{{ $t("admin.no_sales_period") }}</p>
      </div>

      <div v-else class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 animate-in fade-in duration-500">
        <OrderCard
          v-for="order in orders"
          :key="order.id"
          :order="order"
          @update-status="fetchSales"
        />
      </div>
    </template>
  </div>
</template>

<script setup>
definePageMeta({ layout: "admin", middleware: "auth" });

const { t } = useI18n();
const client = useSupabaseClient();
const { userId } = useAuthUser();
const { can } = usePlan();

const getLocalTodayStr = () => {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
};

const showUpgradeModal = ref(false);
const startDate = ref("");
const endDate = ref("");
const appliedStartDate = ref("");
const appliedEndDate = ref("");
const orders = ref([]);
const loading = ref(false);

const hasDateFilter = computed(() => Boolean(startDate.value || endDate.value));
const isAppliedFilter = computed(() => Boolean(appliedStartDate.value || appliedEndDate.value));
const isToday = computed(() => {
  const today = getLocalTodayStr();
  return appliedStartDate.value === today && appliedEndDate.value === today;
});

const headerTitle = computed(() => {
  if (!isAppliedFilter.value) return t("admin.all_sales_title");
  return isToday.value ? t("admin.sales_today") : t("admin.sales");
});

const revenueCardLabel = computed(() =>
  isAppliedFilter.value ? t("admin.total_revenue_period") : t("admin.total_revenue_all"),
);

const ordersCardLabel = computed(() => {
  if (!isAppliedFilter.value) return t("admin.total_orders_all");
  return isToday.value ? t("admin.visits_label") : t("admin.orders_period");
});

const totalRevenue = computed(() => {
  return orders.value.reduce((acc, order) => acc + Number(order.total_price || 0), 0);
});

const fetchSales = async () => {
  if (!userId.value || !can("allow_analytics")) return;
  loading.value = true;

  try {
    let query = client
      .from("orders")
      .select("*")
      .eq("user_id", userId.value)
      .neq("status", "cancelled");

    if (startDate.value) {
      query = query.gte("created_at", new Date(`${startDate.value}T00:00:00`).toISOString());
    }
    if (endDate.value) {
      query = query.lte("created_at", new Date(`${endDate.value}T23:59:59.999`).toISOString());
    }

    const { data, error } = await query.order("created_at", { ascending: false });

    if (error) throw error;
    appliedStartDate.value = startDate.value;
    appliedEndDate.value = endDate.value;
    orders.value = data || [];
  } catch (err) {
    console.error("Sales Fetch Error:", err);
  } finally {
    loading.value = false;
  }
};

const selectToday = () => {
  const today = getLocalTodayStr();
  startDate.value = today;
  endDate.value = today;
  fetchSales();
};

const resetDates = () => {
  startDate.value = "";
  endDate.value = "";
  fetchSales();
};

watch(
  userId,
  (uid) => {
    if (import.meta.client && uid) {
      fetchSales();
    }
  },
  { immediate: true },
);
</script>
