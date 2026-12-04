<template>
  <div class="p-6 space-y-6" dir="rtl">
    <!-- Skeleton while loading -->
    <template v-if="loading">
      <OrdersSkeleton />
    </template>

    <template v-else>
      <div
        class="flex justify-between items-center bg-white p-4 rounded-3xl shadow-sm"
      >
        <div class="flex items-center gap-4">
          <div
            class="w-12 h-12 bg-orange-50 rounded-2xl flex items-center justify-center"
          >
            <BaseIcon :name="isServices ? 'calendar' : 'cart'" class="w-7 h-7 text-orange-600" />
          </div>
          <h1 class="text-xl font-bold text-gray-800">
            {{ modeLabel("live_orders_title") }}
          </h1>
        </div>

        <div class="flex items-center gap-3">
          <BaseButton
            v-if="canManageRestaurant"
            variant="ghost"
            icon="trash"
            @click="showCleanupModal = true"
            class="w-11 h-11 !rounded-xl !bg-red-50 !text-red-500 hover:!bg-red-500 hover:!text-white"
          />
        </div>
      </div>

      <!-- Shift Manager Bar -->
      <ShiftManager />

      <!-- Cleanup Center Modal -->
      <BaseModal
        :isOpen="showCleanupModal"
        @close="showCleanupModal = false"
        :title="$t('admin.cleanup_title')"
        :subtitle="$t('admin.cleanup_subtitle')"
      >
        <div class="space-y-3">
          <button
            v-for="opt in cleanupOptions"
            :key="opt.type"
            @click="selectedCleanupType = opt.type"
            :class="[
              'w-full p-4 rounded-2xl border-2 transition-all text-right group flex items-center justify-between',
              selectedCleanupType === opt.type
                ? 'border-orange-500 bg-orange-50/50'
                : 'border-gray-50 bg-gray-50 hover:border-gray-200',
            ]"
          >
            <div>
              <p class="font-bold text-sm text-gray-800">
                {{ $t(opt.labelKey) }}
              </p>
              <p class="text-[10px] text-gray-400 font-bold mt-0.5">
                {{ $t(opt.descKey) }}
              </p>
            </div>
            <div
              class="w-5 h-5 rounded-full border-2 flex items-center justify-center transition-colors"
              :class="
                selectedCleanupType === opt.type
                  ? 'border-orange-500 bg-orange-500'
                  : 'border-gray-200 bg-white'
              "
            >
              <div
                v-if="selectedCleanupType === opt.type"
                class="w-2 h-2 bg-white rounded-full"
              ></div>
            </div>
          </button>
        </div>

        <template #footer>
          <div class="flex gap-3">
            <BaseButton
              variant="secondary"
              fullWidth
              @click="showCleanupModal = false"
            >
              {{ $t("common.cancel") }}
            </BaseButton>
            <BaseButton
              variant="danger"
              fullWidth
              :disabled="!selectedCleanupType"
              @click="showConfirmModal = true"
            >
              {{ $t("admin.cleanup_btn") }}
            </BaseButton>
          </div>
        </template>
      </BaseModal>

      <!-- Final Confirmation Modal -->
      <BaseModal
        :isOpen="showConfirmModal"
        @close="showConfirmModal = false"
        :title="$t('admin.cleanup_confirm')"
      >
        <template #footer>
          <div class="flex gap-3">
            <BaseButton variant="secondary" fullWidth @click="showConfirmModal = false">
              {{ $t("common.cancel") }}
            </BaseButton>
            <BaseButton
              variant="danger"
              fullWidth
              :loading="isCleaning"
              @click="handleCleanup"
            >
              {{ $t("common.confirm_delete") }}
            </BaseButton>
          </div>
        </template>
      </BaseModal>

      <div
        v-if="orders.length === 0"
        class="flex flex-col items-center justify-center py-20 bg-gray-50 rounded-[2.5rem] border-2 border-dashed border-gray-100"
      >
        <div class="mb-6 text-gray-100">
          <BaseIcon name="boxes" class="w-20 h-20" />
        </div>
        <p class="text-gray-400 font-bold opacity-60">
          {{ $t("admin.no_orders") }}
        </p>
      </div>

      <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        <OrderCard
          v-for="order in orders"
          :key="order.id"
          :order="order"
          @update-status="updateOrderStatus"
          @cancel-order="cancelOrder"
        />
      </div>

      <!-- Pagination Controls (RTL Friendly) -->
      <div
        v-if="totalPages > 1"
        class="flex items-center justify-center gap-2 pt-10"
      >
        <!-- Previous Page Button (points right in RTL) -->
        <button
          type="button"
          :disabled="page === 1"
          @click="changePage(page - 1)"
          title="الصفحة السابقة"
          class="w-10 h-10 flex items-center justify-center rounded-2xl border border-gray-200 bg-white text-gray-600 transition-all shadow-xs hover:border-orange-500 hover:text-orange-600 active:scale-95 disabled:opacity-30 disabled:cursor-not-allowed disabled:hover:border-gray-200 disabled:hover:text-gray-600"
        >
          <BaseIcon name="chevron-right" class="w-4 h-4" />
        </button>

        <!-- Numbered Pages (Smart Windowed 1, 2 ... 62) -->
        <template v-for="(p, idx) in visiblePages" :key="idx">
          <span
            v-if="p === '...'"
            class="w-8 h-10 flex items-center justify-center text-gray-400 font-black tracking-widest select-none text-xs"
          >
            •••
          </span>
          <button
            v-else
            type="button"
            @click="changePage(p)"
            :class="[
              'w-10 h-10 flex items-center justify-center rounded-2xl font-bold text-sm transition-all shadow-xs active:scale-95',
              page === p
                ? 'bg-orange-600 text-white shadow-orange-100 shadow-md pointer-events-none'
                : 'bg-white border border-gray-200 text-gray-700 hover:border-orange-500 hover:text-orange-600',
            ]"
          >
            {{ p }}
          </button>
        </template>

        <!-- Next Page Button (points left in RTL) -->
        <button
          type="button"
          :disabled="page >= totalPages"
          @click="changePage(page + 1)"
          title="الصفحة التالية"
          class="w-10 h-10 flex items-center justify-center rounded-2xl border border-gray-200 bg-white text-gray-600 transition-all shadow-xs hover:border-orange-500 hover:text-orange-600 active:scale-95 disabled:opacity-30 disabled:cursor-not-allowed disabled:hover:border-gray-200 disabled:hover:text-gray-600"
        >
          <BaseIcon name="chevron-left" class="w-4 h-4" />
        </button>
      </div>
    </template>
  </div>
</template>

<script setup>
definePageMeta({ layout: "admin", middleware: "auth" });

const { ownerId, canManageRestaurant } = useAuthUser();
const { isServices, label: modeLabel } = useBusinessMode();

// Cleanup State
const showCleanupModal = ref(false);
const showConfirmModal = ref(false);
const selectedCleanupType = ref(null);
const isCleaning = ref(false);

const cleanupOptions = [
  {
    type: "completed",
    labelKey: "admin.cleanup_completed",
    descKey: "admin.cleanup_subtitle",
  },
  {
    type: "old",
    labelKey: "admin.cleanup_older_than_7",
    descKey: "admin.cleanup_subtitle",
  },
  {
    type: "all",
    labelKey: "admin.cleanup_all",
    descKey: "admin.cleanup_subtitle",
  },
];

// Pagination State
const page = ref(1);
const pageSize = ref(9);

const {
  orders,
  totalOrders,
  loading,
  fetchOrders,
  updateOrderStatus,
  cancelOrder,
  cleanupOrders,
  autoArchiveOldOrders,
  setupRealtimeOrders,
  stopRealtimeOrders,
} = useOrders();

const totalPages = computed(() =>
  Math.ceil(totalOrders.value / pageSize.value),
);

// Smart Windowed Pagination (e.g. 1 2 3 ... 62 or 1 ... 30 31 32 ... 62)
const visiblePages = computed(() => {
  const total = totalPages.value;
  const current = page.value;

  if (total <= 7) {
    return Array.from({ length: total }, (_, i) => i + 1);
  }

  const pages = [];

  if (current <= 4) {
    for (let i = 1; i <= 5; i++) pages.push(i);
    pages.push("...");
    pages.push(total);
  } else if (current >= total - 3) {
    pages.push(1);
    pages.push("...");
    for (let i = total - 4; i <= total; i++) pages.push(i);
  } else {
    pages.push(1);
    pages.push("...");
    pages.push(current - 1);
    pages.push(current);
    pages.push(current + 1);
    pages.push("...");
    pages.push(total);
  }

  return pages;
});

// Keep page in bounds if total orders decrease
watch(totalPages, (newTotal) => {
  if (page.value > newTotal && newTotal > 0) {
    changePage(newTotal);
  }
});

const changePage = (newPage) => {
  page.value = newPage;
  if (ownerId.value) fetchOrders(ownerId.value, page.value, pageSize.value);
  window.scrollTo({ top: 0, behavior: "smooth" });
};

// Handle Cleanup
const handleCleanup = async () => {
  if (!ownerId.value || !selectedCleanupType.value) return;

  isCleaning.value = true;
  const success = await cleanupOrders(ownerId.value, selectedCleanupType.value);
  isCleaning.value = false;
  if (success) {
    showConfirmModal.value = false;
    showCleanupModal.value = false;
    page.value = 1;
    await fetchOrders(ownerId.value, page.value, pageSize.value);
  }
};

// 3. The Activation Logic
watch(
  ownerId,
  async (newId) => {
    if (newId) {
      await autoArchiveOldOrders(newId, 7);
      await fetchOrders(newId, page.value, pageSize.value);
      setupRealtimeOrders(newId);
    }
  },
  { immediate: true }
);

onUnmounted(() => {
  stopRealtimeOrders();
});
</script>
