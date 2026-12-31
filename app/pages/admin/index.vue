<template>
  <PlatformOverview v-if="isPlatformOwner" />
  <div v-else class="space-y-8" dir="rtl">
    <!-- 1. Loading State (Skeleton) -->
    <template v-if="pending">
      <IndexSkeleton />
    </template>

    <!-- 2. Dashboard Stats Ready -->
    <template v-else>
      <div
        class="bg-white p-8 rounded-[2.5rem] border border-gray-100 shadow-sm"
      >
        <h1 class="text-3xl font-black text-gray-900 flex items-center gap-3">
          {{ $t("admin.dashboard_title") }}
          <BaseIcon name="dashboard" class="w-8 h-8 text-orange-600" />
        </h1>
        <p class="text-gray-500 mt-2">
          {{ $t("admin.dashboard_subtitle") }}
        </p>
      </div>

      <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
        <!-- Total Items -->
        <NuxtLink
          to="/admin/menu"
          class="bg-orange-50 p-6 rounded-[2rem] border border-orange-100 group hover:shadow-lg transition-all duration-300 block"
        >
          <div
            class="w-12 h-12 bg-orange-600/10 rounded-2xl flex items-center justify-center text-orange-600 group-hover:scale-110 transition-transform"
          >
            <BaseIcon name="list" class="w-7 h-7" />
          </div>
          <div class="flex flex-col w-full">
            <h3 class="text-gray-600 font-bold mt-4">
              {{ modeLabel("items_label") }}
            </h3>
            <div class="flex items-center gap-2">
              <p class="text-3xl font-black text-orange-600">
                {{ stats?.items }}
              </p>
              <span class="text-sm font-bold text-orange-300">{{
                modeLabel("items_unit")
              }}</span>
            </div>
          </div>
        </NuxtLink>

        <!-- Total Orders -->
        <NuxtLink
          to="/admin/orders"
          class="bg-blue-50 p-6 rounded-[2rem] border border-blue-100 group hover:shadow-lg transition-all duration-300 block"
        >
          <div
            class="w-12 h-12 bg-blue-600/10 rounded-2xl flex items-center justify-center text-blue-600 group-hover:scale-110 transition-transform"
          >
            <BaseIcon :name="isServices ? 'calendar' : 'cart'" class="w-7 h-7" />
          </div>
          <h3 class="text-gray-600 font-bold mt-4">
            {{ modeLabel("orders_label") }}
          </h3>
          <p class="text-3xl font-black text-blue-600">
            {{ stats?.orders }}
            <span class="text-sm font-bold text-blue-300">{{
              modeLabel("orders_unit")
            }}</span>
          </p>
        </NuxtLink>

        <!-- Total Revenue -->
        <NuxtLink
          v-if="canManageRestaurant"
          to="/admin/sales"
          class="bg-green-50 p-6 rounded-[2rem] border border-green-100 group hover:shadow-lg transition-all duration-300 block"
        >
          <div
            class="w-12 h-12 bg-green-600/10 rounded-2xl flex items-center justify-center text-green-600 group-hover:scale-110 transition-transform"
          >
            <BaseIcon name="chart" class="w-7 h-7" />
          </div>
          <h3 class="text-gray-600 font-bold mt-4">
            {{ $t("admin.revenue_label") }}
          </h3>
          <p class="text-3xl font-black text-green-600">
            {{ stats?.revenue }}
            <span class="text-sm font-bold text-green-300">{{
              $t("currency")
            }}</span>
          </p>
        </NuxtLink>

        <!-- Menu Visits & QR Scans -->
        <div
          class="bg-purple-50 p-6 rounded-[2rem] border border-purple-100 transition-all duration-300"
        >
          <div class="flex items-center justify-between gap-2">
            <div
              class="w-12 h-12 bg-purple-600/10 rounded-2xl flex items-center justify-center text-purple-600"
            >
              <BaseIcon name="qr-code" class="w-7 h-7" />
            </div>
            <span
              v-if="(stats?.qrScans || 0) > 0"
              class="px-2.5 py-1 rounded-full bg-white text-purple-700 text-[11px] font-black border border-purple-100"
            >
              {{ $t("admin.qr_scans_sub", { count: (stats?.qrScans || 0).toLocaleString() }) }}
            </span>
          </div>
          <h3 class="text-gray-600 font-bold mt-4">
            {{ $t("admin.menu_visits_label") }}
          </h3>
          <p class="text-3xl font-black text-purple-600">
            {{ (stats?.visits || 0).toLocaleString() }}
            <span class="text-sm font-bold text-purple-300">{{
              $t("admin.menu_visits_unit")
            }}</span>
          </p>
        </div>
      </div>

      <!-- 3. Performance Analytics & Charts (Pro Plan Exclusive) -->
      <ClientOnly>
        <template v-if="isPro">
          <AdminDashboardCharts
            :orders="stats?.recentOrders || []"
            :visits="stats?.recentVisits || []"
            :loading="pending"
          />
        </template>
        <template v-else>
          <div
            class="bg-white p-8 rounded-[2.5rem] border border-orange-100 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-6"
          >
            <div class="flex items-center gap-4">
              <div class="w-14 h-14 bg-orange-50 text-orange-600 rounded-2xl flex items-center justify-center shrink-0">
                <BaseIcon name="chart" class="w-8 h-8 text-orange-600" />
              </div>
              <div>
                <div class="flex items-center gap-2">
                  <h3 class="text-lg font-black text-gray-900">
                    {{ $t("admin.analytics_title") || "إحصائيات وتحليلات الأداء" }}
                  </h3>
                  <span class="bg-amber-100 text-amber-800 text-[11px] font-black px-2.5 py-0.5 rounded-full">
                    الباقة الاحترافية
                  </span>
                </div>
                <p class="text-xs text-gray-500 font-medium mt-1">
                  تابع حركة المبيعات اليومية، أيام الذروة، والأصناف الأكثر طلباً حصرياً مع الباقة الاحترافية.
                </p>
              </div>
            </div>

            <button
              type="button"
              @click="showUpgradeModal = true"
              class="bg-gradient-to-r from-orange-600 to-amber-500 hover:from-orange-500 hover:to-amber-400 text-white font-black text-xs md:text-sm py-3 px-6 rounded-2xl shadow-md shadow-orange-500/20 transition-transform active:scale-95 cursor-pointer shrink-0"
            >
              ترقية للباقة الاحترافية
            </button>
          </div>

          <UpgradeModal
            :isOpen="showUpgradeModal"
            title="الترقية للباقة الاحترافية"
            badgeText="الباقة الاحترافية"
            message="احصل على إحصائيات متقدمة لمطعمك، وتعرف على أيام الذروة والوجبات الأكثر مبيعاً لمضاعفة أرباحك."
            @close="showUpgradeModal = false"
          />
        </template>
      </ClientOnly>
    </template>
  </div>
</template>

<script setup>
const client = useSupabaseClient();
const { ownerId, canManageRestaurant, isPlatformOwner } = useAuthUser();
const { isPro } = usePlan();
const { isServices, label: modeLabel } = useBusinessMode();

const showUpgradeModal = ref(false);

const { data: stats, pending } = useAsyncData(
  () => `admin-stats-${ownerId.value || 'none'}`,
  async () => {
    const uId = ownerId.value;
    if (!uId || isPlatformOwner.value) {
      return { items: 0, orders: 0, revenue: 0, visits: 0, qrScans: 0, recentOrders: [], recentVisits: [] };
    }

    const todayStart = new Date().toISOString().split('T')[0];
    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
    thirtyDaysAgo.setHours(0, 0, 0, 0);
    const thirtyDaysIso = thirtyDaysAgo.toISOString();

    const fetchAllRows = async (buildQuery, maxPages = 20) => {
      const pageSize = 1000;
      const allRows = [];
      for (let page = 0; page < maxPages; page++) {
        const from = page * pageSize;
        const { data, error } = await buildQuery().range(from, from + pageSize - 1);
        if (error || !Array.isArray(data) || data.length === 0) break;
        allRows.push(...data);
        if (data.length < pageSize) break;
      }
      return allRows;
    };

    const safeCount = async (buildQuery) => {
      try {
        const { count, error } = await buildQuery();
        if (error) return 0;
        return count || 0;
      } catch {
        return 0;
      }
    };

    const [
      { count: itemsCount },
      { count: ordersCount },
      { data: oData },
      visitsCount,
      qrScansCount,
    ] = await Promise.all([
      client
        .from("menu_items")
        .select("*", { count: "exact", head: true })
        .eq("user_id", uId),
      client
        .from("orders")
        .select("*", { count: "exact", head: true })
        .eq("user_id", uId)
        .neq("status", "cancelled")
        .gte("created_at", todayStart),
      client
        .from("orders")
        .select("total_price")
        .eq("user_id", uId)
        .neq("status", "cancelled")
        .gte("created_at", todayStart),
      safeCount(() =>
        client
          .from("menu_visits")
          .select("*", { count: "exact", head: true })
          .eq("user_id", uId)
          .gte("created_at", thirtyDaysIso),
      ),
      safeCount(() =>
        client
          .from("menu_visits")
          .select("*", { count: "exact", head: true })
          .eq("user_id", uId)
          .eq("source", "qr")
          .gte("created_at", thirtyDaysIso),
      ),
    ]);

    const revenueCount =
      oData?.reduce((acc, current) => acc + (current.total_price || 0), 0) || 0;

    // Fetch past 30 days visits & orders (paginated past PostgREST's 1,000-row cap) only if Pro
    let recentVisits = [];
    let recentOrders = [];
    if (isPro.value) {
      const [visitsRows, ordersRows] = await Promise.all([
        fetchAllRows(() =>
          client
            .from("menu_visits")
            .select("source, created_at")
            .eq("user_id", uId)
            .gte("created_at", thirtyDaysIso)
            .order("created_at", { ascending: false }),
        ).catch(() => []),
        fetchAllRows(() =>
          client
            .from("orders")
            .select("id, total_price, items, created_at, status")
            .eq("user_id", uId)
            .neq("status", "cancelled")
            .gte("created_at", thirtyDaysIso)
            .order("created_at", { ascending: false }),
        ).catch(() => []),
      ]);

      recentVisits = visitsRows;
      recentOrders = ordersRows;
    }

    return {
      items: itemsCount || 0,
      orders: ordersCount || 0,
      revenue: revenueCount,
      visits: visitsCount || 0,
      qrScans: qrScansCount || 0,
      recentOrders,
      recentVisits,
    };
  },
  {
    lazy: true,
    watch: [ownerId, isPro],
  },
);


definePageMeta({ layout: "admin", middleware: "auth" });
</script>
