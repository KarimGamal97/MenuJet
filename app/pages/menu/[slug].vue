<template>
  <div
    class="relative min-h-screen bg-gray-50 flex flex-col max-w-full overflow-x-clip"
    :style="{ '--p-color': primaryColor }"
    :dir="locale === 'ar' ? 'rtl' : 'ltr'"
  >
    <template v-if="pending">
      <MenuSkeleton />
    </template>

    <template v-else-if="restaurant">
      <!-- Expired / Unavailable Screen for Customers (business-agnostic) -->
      <div
        v-if="isSubscriptionExpired"
        class="fixed inset-0 z-[120] bg-slate-50 flex flex-col items-center justify-center p-6 text-center animate-in fade-in duration-300"
      >
        <div class="w-20 h-20 bg-white border border-gray-200/80 text-slate-700 rounded-3xl flex items-center justify-center mb-5 shadow-sm">
          <BaseIcon name="store-off" class="w-10 h-10" :stroke-width="1.75" />
        </div>
        <p
          v-if="restaurant?.business_name"
          class="text-xs font-black text-gray-500 uppercase tracking-wider mb-1.5"
        >
          {{ restaurant.business_name }}
        </p>
        <h2 class="text-2xl font-black text-gray-900 mb-2">
          {{ $t('menu.unavailable_title') }}
        </h2>
        <p class="text-sm font-medium text-gray-500 max-w-xs leading-relaxed mb-6">
          {{ $t('menu.unavailable_desc') }}
        </p>
        <a
          v-if="buildWhatsAppUrl(restaurant?.whatsapp_number || restaurant?.social_phone)"
          :href="buildWhatsAppUrl(restaurant?.whatsapp_number || restaurant?.social_phone)"
          target="_blank"
          rel="noopener noreferrer"
          class="inline-flex items-center gap-2 py-3.5 px-6 bg-slate-900 hover:bg-slate-800 text-white font-bold rounded-2xl shadow-lg shadow-slate-900/15 transition-all active:scale-95"
        >
          <BaseIcon name="whatsapp" solid class="w-4 h-4 shrink-0" />
          <span>{{ $t('menu.contact_restaurant') }}</span>
        </a>
      </div>

      <RestaurantHub
        v-else-if="shouldDisplayBioHub"
        :restaurant="restaurant"
        :locale="locale"
        @open-menu="handleEnterMenu"
      />

      <template v-else>
        <!-- Single Unified Hero Cover Backdrop (Header + Top Nav) -->
        <div
          v-if="restaurant?.bio_hub_cover"
          class="pointer-events-none absolute top-0 inset-x-0 z-0 overflow-hidden"
          :style="{ height: `${heroCoverHeight}px`, backgroundColor: primaryColor }"
        >
          <img
            :src="restaurant.bio_hub_cover"
            alt=""
            aria-hidden="true"
            class="w-full h-full object-cover object-center opacity-55"
          />
          <div class="absolute inset-0 bg-gradient-to-b from-black/50 via-black/55 to-black/75" />
        </div>

        <DemoModeBar
          v-if="restaurant.is_builtin_demo"
          v-model="demoModeOverride"
          :locale="locale"
        />

        <MenuHeader
          :restaurant="restaurant"
          :locale="locale"
          :isOpen="isActuallyOpen"
          :isBioHubAllowed="isBioHubAllowed"
          @open-bio-hub="handleOpenBioHub"
        />
      
      <!-- Closed Overlay -->
      <div v-if="!isShopOpen" class="fixed inset-0 z-[100] bg-black/60 backdrop-blur-md flex items-center justify-center p-6 text-center animate-in fade-in duration-500">
        <div class="bg-white p-8 rounded-[3rem] shadow-2xl max-w-xs w-full border-4 border-orange-500 animate-in zoom-in duration-300">
          <div class="w-16 h-16 bg-orange-50 rounded-full flex items-center justify-center mx-auto mb-6">
            <BaseIcon name="clock" class="w-8 h-8 text-orange-600" />
          </div>
          <h3 class="text-xl font-black text-gray-800 mb-2">{{ $t('admin.status_closed') }}</h3>
          <p class="text-[11px] text-gray-500 font-bold mb-6 leading-relaxed px-2">
            {{ closedMessage }}
            <span v-if="restaurant.automated_hours_enabled" class="block mt-2 text-orange-600 dir-ltr text-lg">
              {{ formatTime12h(restaurant.opening_time || '09:00') }} - {{ formatTime12h(restaurant.closing_time || '23:00') }}
            </span>
          </p>
          <button 
            @click="isShopOpenOverride = true" 
            class="w-full py-3.5 px-4 text-white rounded-[1.5rem] font-bold text-sm transition-all shadow-lg active:scale-95"
            :style="{ backgroundColor: primaryColor }"
          >
            {{ $t('menu.browse_only_btn') }}
          </button>
        </div>
      </div>
      
      <nav
        ref="stickyNavRef"
        :class="[
          'sticky top-0 z-40 flex flex-col transition-colors duration-300',
          restaurant?.bio_hub_cover ? '' : '-mt-px',
          restaurant?.bio_hub_cover && !isNavStuck
            ? 'border-b border-white/15'
            : 'border-b border-white/10 shadow-md',
        ]"
        :style="{ backgroundColor: restaurant?.bio_hub_cover && !isNavStuck ? 'transparent' : primaryColor }"
      >
        <div
          :class="[
            'relative z-10 max-w-3xl mx-auto w-full px-4 flex flex-col gap-2',
            isNavStuck ? 'py-2' : 'pt-1 pb-2',
          ]"
        >
          <!-- Search Input -->
          <div class="relative w-full bg-white rounded-xl shadow-sm overflow-hidden border border-white/20">
            <input
              v-model="searchQuery"
              type="text"
              class="w-full py-2 ps-10 pe-3.5 bg-transparent border-none rounded-xl outline-none transition-all text-sm font-bold relative z-10 text-gray-800"
            />

            <!-- Animated Placeholder: static prefix + dynamic sliding product name -->
            <div
              v-if="!searchQuery"
              class="absolute inset-y-0 start-10 end-3.5 flex items-center gap-1.5 pointer-events-none overflow-hidden z-0"
            >
              <span class="text-sm font-bold text-gray-400 shrink-0 select-none">
                {{ $t('menu.search_for') }}
              </span>
              <div class="relative overflow-hidden h-full flex items-center flex-1">
                <Transition name="placeholder-slide" mode="out-in">
                  <span
                    :key="dynamicSearchPlaceholder"
                    class="text-sm font-bold text-gray-400 truncate block select-none"
                  >
                    {{ dynamicSearchPlaceholder }}
                  </span>
                </Transition>
              </div>
            </div>

            <div
              class="absolute start-3 top-1/2 -translate-y-1/2 text-gray-400 z-10 pointer-events-none"
            >
              <BaseIcon name="search" class="w-4 h-4" />
            </div>
          </div>

          <!-- Categories List with arrows outside the scroll container -->
          <div class="flex items-center gap-1.5 w-full">
            <!-- Scroll Arrow Right (In RTL: scroll back towards right) -->
            <button
              v-if="hasScrollOverflow"
              type="button"
              @click="scrollCategories('right')"
              :disabled="!canScrollRight"
              :class="[
                'w-7 h-7 rounded-xl flex items-center justify-center shrink-0 transition-all border border-white/20',
                canScrollRight
                  ? 'bg-white/30 text-white hover:bg-white hover:text-gray-800 shadow-sm active:scale-90 cursor-pointer'
                  : 'bg-white/10 text-white/30 cursor-not-allowed opacity-40'
              ]"
              aria-label="Scroll right"
            >
              <BaseIcon name="chevron-right" class="w-3.5 h-3.5" />
            </button>

            <!-- Categories Horizontal Container -->
            <div
              ref="categoriesContainer"
              @scroll="checkCategoryScroll"
              class="flex-1 min-w-0 flex gap-2 overflow-x-auto no-scrollbar py-0.5 scroll-smooth select-none px-0.5"
            >
              <button
                v-for="cat in categories"
                :key="cat"
                @click="selectCategory(cat, $event)"
                :style="activeCategory === cat ? { backgroundColor: 'white', color: primaryColor } : { backgroundColor: 'rgba(255,255,255,0.22)', color: 'white' }"
                :class="[
                  'h-8 px-4 rounded-xl font-black whitespace-nowrap text-xs sm:text-sm transition-all duration-300 shrink-0 inline-flex items-center justify-center leading-none border border-white/20 active:scale-95 cursor-pointer',
                  activeCategory === cat
                    ? 'shadow-lg shadow-black/10 -translate-y-0.5'
                    : 'hover:bg-white/30 backdrop-blur-sm',
                ]"
              >
                <span class="inline-block leading-none translate-y-[1px]">{{ cat }}</span>
              </button>
            </div>

            <!-- Scroll Arrow Left (In RTL: scroll forward towards left) -->
            <button
              v-if="hasScrollOverflow"
              type="button"
              @click="scrollCategories('left')"
              :disabled="!canScrollLeft"
              :class="[
                'w-7 h-7 rounded-xl flex items-center justify-center shrink-0 transition-all border border-white/20',
                canScrollLeft
                  ? 'bg-white/30 text-white hover:bg-white hover:text-gray-800 shadow-sm active:scale-90 cursor-pointer'
                  : 'bg-white/10 text-white/30 cursor-not-allowed opacity-40'
              ]"
              aria-label="Scroll left"
            >
              <BaseIcon name="chevron-left" class="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        <!-- Announcement marquee bar -->
        <div
          v-if="showAnnouncement"
          class="w-full bg-black/10 border-t border-white/15 py-1.5 overflow-hidden select-none"
        >
          <div class="w-full overflow-hidden whitespace-nowrap flex items-center" dir="ltr">
            <div class="animate-marquee-scroll font-bold text-xs sm:text-sm text-white flex items-center shrink-0">
              <span dir="auto" class="px-6 [unicode-bidi:isolate]">{{ restaurant.announcement_text }}</span>
              <span class="opacity-60 text-xs">✦</span>
              <span dir="auto" class="px-6 [unicode-bidi:isolate]">{{ restaurant.announcement_text }}</span>
              <span class="opacity-60 text-xs">✦</span>
              <span dir="auto" class="px-6 [unicode-bidi:isolate]">{{ restaurant.announcement_text }}</span>
              <span class="opacity-60 text-xs">✦</span>
              <span dir="auto" class="px-6 [unicode-bidi:isolate]">{{ restaurant.announcement_text }}</span>
              <span class="opacity-60 text-xs">✦</span>
            </div>
            <div class="animate-marquee-scroll font-bold text-xs sm:text-sm text-white flex items-center shrink-0" aria-hidden="true">
              <span dir="auto" class="px-6 [unicode-bidi:isolate]">{{ restaurant.announcement_text }}</span>
              <span class="opacity-60 text-xs">✦</span>
              <span dir="auto" class="px-6 [unicode-bidi:isolate]">{{ restaurant.announcement_text }}</span>
              <span class="opacity-60 text-xs">✦</span>
              <span dir="auto" class="px-6 [unicode-bidi:isolate]">{{ restaurant.announcement_text }}</span>
              <span class="opacity-60 text-xs">✦</span>
              <span dir="auto" class="px-6 [unicode-bidi:isolate]">{{ restaurant.announcement_text }}</span>
              <span class="opacity-60 text-xs">✦</span>
            </div>
          </div>
        </div>
      </nav>

      <main class="relative z-10 flex-grow max-w-3xl mx-auto w-full p-4 lg:p-6">
        <!-- 1. Skeleton Loading (While fetching or calculating initial category) -->
        <div v-if="pending || isInitialLoading" key="items-skeleton" class="flex flex-col gap-3">
          <div v-for="i in 6" :key="i" class="bg-white p-4 rounded-[2rem] border border-gray-50 flex items-center gap-4 animate-pulse">
            <div class="w-20 h-20 rounded-2xl bg-gray-100 flex-shrink-0"></div>
            <div class="flex-grow space-y-3">
              <div class="w-2/3 h-5 bg-gray-100 rounded-lg"></div>
              <div class="w-1/2 h-3 bg-gray-50 rounded-lg"></div>
              <div class="w-1/4 h-6 bg-gray-100 rounded-lg"></div>
            </div>
          </div>
        </div>

        <!-- 2. Items List (Progressive 5 + 4 smooth reveal on scroll) -->
        <section
          v-else-if="filteredItems.length > 0"
          key="items-list"
          class="flex flex-col gap-3 pb-32"
        >
          <div
            v-for="(item, idx) in displayedItems"
            :key="`${activeCategory}-${item.id}`"
            class="menu-card-reveal"
            :style="{ animationDelay: `${(idx >= 5 ? (idx - 5) % 4 : idx) * 45}ms` }"
          >
            <MenuItemCard
              :item="item"
              :allowOrdering="canOrder"
              :showFavorite="true"
              :isFavorite="isFavorite(item.id)"
              @select="openItemModal"
              @toggle-favorite="handleToggleFavorite"
            />
          </div>

          <!-- Scroll sentinel for progressive 4-by-4 loading -->
          <div
            v-if="hasMoreItems"
            ref="loadMoreTrigger"
            class="bg-white/70 p-4 rounded-[2rem] border border-gray-100/80 flex items-center gap-4 animate-pulse"
            aria-hidden="true"
          >
            <div class="w-16 h-16 rounded-2xl bg-gray-100 shrink-0"></div>
            <div class="flex-1 space-y-2.5">
              <div class="w-1/2 h-4 bg-gray-100 rounded-lg"></div>
              <div class="w-3/4 h-3 bg-gray-50 rounded-lg"></div>
              <div class="w-1/4 h-4 bg-gray-100 rounded-lg"></div>
            </div>
          </div>
        </section>

        <!-- 3. No Results / Empty Menu -->
        <div v-else key="items-empty" class="text-center py-14 pb-32 px-4">
          <div class="w-16 h-16 rounded-2xl bg-gray-100 border border-gray-200/70 text-gray-400 flex items-center justify-center mx-auto mb-4">
            <BaseIcon :name="searchQuery ? 'search' : 'boxes'" class="w-8 h-8" />
          </div>
          <p class="text-gray-600 text-base sm:text-lg font-black">
            {{
              searchQuery
                ? $t("menu.no_search_results")
                : !hasAnyMenuItems && categories.length === 0
                  ? $t("menu.empty_catalog")
                  : $t("menu.no_items")
            }}
          </p>
          <p
            v-if="!hasAnyMenuItems"
            class="text-xs sm:text-sm font-medium text-gray-400 mt-1.5 max-w-xs mx-auto leading-relaxed"
          >
            {{ $t("menu.empty_catalog_desc") }}
          </p>
        </div>
      </main>

      <!-- Bottom Fixed Navigation Bar (Cart, Favorites, Restaurant Info, Previous Orders) -->
      <MenuBottomBar
        :cartCount="cartCount"
        :totalPrice="totalPrice"
        :orderCount="restaurantOrders?.length || 0"
        :favoritesCount="favoriteItemsCount"
        :primaryColor="primaryColor"
        :activeTab="activeBottomTab"
        :canOrder="canOrder"
        :businessType="restaurant.business_type || 'products'"
        @openCart="showCart = true"
        @openHistory="showHistory = true"
        @openFavorites="showFavorites = true"
        @openInfo="showInfoModal = true"
      />

      <!-- Favorites Modal -->
      <FavoritesModal
        :isOpen="showFavorites"
        :items="favoriteItems"
        :allowOrdering="canOrder"
        :primaryColor="primaryColor"
        :cartCount="cartCount"
        :totalPrice="totalPrice"
        @close="showFavorites = false"
        @select="handleSelectFromFavorites"
        @toggle-favorite="handleToggleFavorite"
        @open-cart="handleOpenCartFromFavorites"
      />

      <!-- Item Detail Modal -->
      <ItemDetailModal
        :isOpen="showItemModal"
        :item="activeSelectedItem"
        :isClosed="!isActuallyOpen"
        :allowOrdering="isOrderingEnabled"
        :primaryColor="primaryColor"
        :businessType="restaurant.business_type || 'products'"
        :showFavorite="true"
        :isFavorite="selectedItem?.id ? isFavorite(selectedItem.id) : false"
        @close="showItemModal = false"
        @toggle-favorite="handleToggleFavorite"
      />

      <!-- Cart Modal -->
      <CartModal
        v-if="restaurant && restaurant.user_id"
        :isOpen="showCart"
        :primaryColor="primaryColor"
        :businessType="restaurant.business_type || 'products'"
        :whatsappNumber="restaurant.whatsapp_number"
        :restaurantUserId="restaurant.user_id"
        :restaurantSlug="restaurant.slug || String(route.params.slug || '')"
        :deliveryAreas="restaurant.delivery_areas"
        :tableNumberEnabled="restaurant.show_table_number === true"
        :queueNumberEnabled="restaurant.show_queue_number === true"
        :whatsappOrderingEnabled="isWhatsappOrderingAllowed"
        :cashierOrderingEnabled="restaurant.cashier_ordering_enabled !== false"
        :phoneNumberEnabled="restaurant.show_phone_number !== false"
        :paymentMethodsAllowed="isElectronicPaymentAllowed ? (restaurant.payment_methods_allowed || 'all') : 'none'"
        :vodafoneCashNumber="restaurant.vodafone_cash_number || ''"
        :instapayAccount="restaurant.instapay_account || ''"
        @close="showCart = false"
      />

      <!-- Order History Modal (Filtered for current restaurant) -->
      <OrderHistoryModal
        :isOpen="showHistory"
        :restaurant="restaurant"
        @edit-order="handleEditFromHistory"
        @reorder="handleReorderFromHistory"
        @close="showHistory = false"
      />

      <!-- Restaurant Info Modal -->
      <RestaurantInfoModal
        :isOpen="showInfoModal"
        :restaurant="restaurant"
        :primaryColor="primaryColor"
        :isBioHubAllowed="isBioHubAllowed"
        @open-bio-hub="handleOpenBioHub"
        @close="showInfoModal = false"
      />

      <MenuFooter :whatsappNumber="restaurant.whatsapp_number" />
      </template>
    </template>

    <!-- 3. Error or Not Found -->
    <template v-else>
      <div
        class="flex-grow flex flex-col items-center justify-center p-6 text-center"
      >
        <div class="mb-6">
          <BaseIcon name="not-found" class="w-24 h-24 text-gray-200" />
        </div>
        <h2 class="text-2xl font-black text-orange-600">{{ $t('menu.restaurant_not_found') }}</h2>
        <p class="text-gray-400 mt-3 max-w-[280px] mx-auto leading-relaxed">
          {{ $t('menu.restaurant_not_found_desc') }}
        </p>
      </div>
    </template>
  </div>
</template>

<script setup>
import { buildWhatsAppUrl } from "~/utils/helpers";
import { buildDemoRestaurant, isBuiltinDemoSlug } from "~/utils/demoMenus";
import { sortMenuItems } from "~/utils/menuSort";
import { applyGlobalDiscountToItem, getActiveDiscountRules } from "~/utils/menuDiscounts";

const { locale, t } = useI18n();
const route = useRoute();
const client = useSupabaseClient();
const demoModeOverride = ref("pro");
const { $toast } = useNuxtApp();
const { cartCount, totalPrice, startEditingOrder, cancelEditingOrder, setCart, initCartForRestaurant, setActiveDiscountRules } = useCart();

const showCart = ref(false);
const showHistory = ref(false);
const showFavorites = ref(false);
const showInfoModal = ref(false);
const showItemModal = ref(false);
const selectedItem = ref({});

const activeBottomTab = computed(() => {
  if (showHistory.value) return "history";
  if (showFavorites.value) return "favorites";
  if (showCart.value) return "cart";
  if (showInfoModal.value) return "info";
  return "";
});

const handleSelectFromFavorites = (item) => {
  openItemModal(item);
};

const handleOpenCartFromFavorites = () => {
  showFavorites.value = false;
  showCart.value = true;
};

const handleEditFromHistory = (order) => {
  if (order?.items?.length) {
    startEditingOrder(order);
    showHistory.value = false;
    showCart.value = true;
    if ($toast?.success) {
      $toast.success(t("menu.editing_order_toast", { id: order.id }));
    }
  }
};

const handleReorderFromHistory = (order) => {
  if (!order?.items?.length) return;
  const menuItems = effectiveRestaurant.value?.menu_items || [];
  const menuById = new Map(menuItems.map((m) => [String(m.id), m]));

  const restored = [];
  let skippedCount = 0;

  for (const oldItem of order.items) {
    const live = menuById.get(String(oldItem.id));
    if (menuItems.length > 0) {
      if (!live || live.available === false) {
        skippedCount++;
        continue;
      }

      let nextBasePrice = Number(live.price ?? oldItem.basePrice ?? oldItem.price ?? 0);
      if (
        oldItem.size &&
        live.prices &&
        typeof live.prices === "object" &&
        live.prices[oldItem.size] != null
      ) {
        nextBasePrice = Number(live.prices[oldItem.size]);
      }

      const extrasTotal = Array.isArray(oldItem.selectedExtras)
        ? oldItem.selectedExtras.reduce((sum, e) => sum + Number(e?.price || 0), 0)
        : 0;

      restored.push({
        ...live,
        ...oldItem,
        basePrice: nextBasePrice,
        price: nextBasePrice + extrasTotal,
        quantity: Number(oldItem.quantity) || 1,
      });
    } else {
      restored.push({ ...oldItem, quantity: Number(oldItem.quantity) || 1 });
    }
  }

  if (restored.length === 0) {
    $toast?.error?.(t("history.reorder_unavailable"));
    return;
  }

  cancelEditingOrder();
  setCart(restored);
  showHistory.value = false;
  showCart.value = true;
  if (skippedCount > 0) {
    $toast?.info?.(t("history.reorder_partial"));
  } else {
    $toast?.success?.(t("history.reorder_success"));
  }
};

const {
  data: restaurant,
  error,
  pending,
} = await useAsyncData(
  `menu-${route.params.slug}`,
  async () => {
    const currentSlug = String(route.params.slug || "");
    if (isBuiltinDemoSlug(currentSlug)) {
      return buildDemoRestaurant(currentSlug, locale.value);
    }

    const { data: profile, error: pError } = await client
      .from("profiles")
      .select("*, plans(*)")
      .eq("slug", currentSlug)
      .single();

    if (pError) throw pError;

    const { data: items } = await client
      .from("menu_items")
      .select("*")
      .eq("user_id", profile.user_id);

    return { ...profile, menu_items: sortMenuItems(items || []) };
  },
  { watch: [locale] },
);

const restaurantIdentifier = computed(
  () => restaurant.value?.user_id || restaurant.value?.id || String(route.params.slug || "")
);
const { history: restaurantOrders, loadHistory } = useOrderHistory(restaurantIdentifier);

const {
  favoritesLoaded,
  loadFavorites,
  isFavorite,
  toggleFavorite,
  pruneMissingFavorites,
} = useFavorites(
  computed(() => String(restaurant.value?.slug || route.params.slug || "")),
);

const handleToggleFavorite = (id) => {
  const added = toggleFavorite(id);
  if ($toast?.success && $toast?.info) {
    if (added) {
      $toast.success(t("menu.added_to_favorites"), { id: "favorite-toggle", duration: 2000 });
    } else {
      $toast.info(t("menu.removed_from_favorites"), { id: "favorite-toggle", duration: 2000 });
    }
  } else if ($toast) {
    $toast(added ? t("menu.added_to_favorites") : t("menu.removed_from_favorites"), {
      id: "favorite-toggle",
      duration: 2000,
    });
  }
};

const primaryColor = computed(
  () => restaurant.value?.primary_color || "#ea580c",
);

const {
  isShopOpenOverride,
  currentTimestamp,
  showBioHub,
  isSubscriptionExpired,
  isActuallyOpen,
  activePlanId,
  isWhatsappOrderingAllowed,
  isElectronicPaymentAllowed,
  showAnnouncement,
  handleEnterMenu,
  handleOpenBioHub,
  isBioHubAllowed,
  shouldDisplayBioHub,
  isOrderingEnabled,
  canOrder,
  isShopOpen,
  closedMessage,
  formatTime12h,
} = usePublicMenuStatus({
  restaurant,
  route,
  demoModeOverride,
  onOpenBioHubExtra: () => {
    showInfoModal.value = false;
  },
});

const effectiveRestaurant = computed(() => {
  const base = restaurant.value;
  if (!base) return null;
  if (
    activePlanId.value !== "pro" ||
    !Array.isArray(base.menu_discounts) ||
    base.menu_discounts.length === 0
  ) {
    return base;
  }
  return {
    ...base,
    menu_items: (base.menu_items || []).map((item) =>
      applyGlobalDiscountToItem(item, base.menu_discounts, currentTimestamp.value)
    ),
  };
});

watch(
  [() => restaurant.value?.menu_discounts, activePlanId, currentTimestamp],
  ([rules, planId, nowMs]) => {
    if (planId === "pro" && Array.isArray(rules) && rules.length > 0) {
      setActiveDiscountRules(getActiveDiscountRules(rules, nowMs));
    } else {
      setActiveDiscountRules([]);
    }
  },
  { immediate: true }
);

const statusBarColor = computed(() => {
  if (isSubscriptionExpired.value) return "#ffffff";
  return shouldDisplayBioHub.value ? "#020617" : primaryColor.value;
});

useHead(() => ({
  meta: [
    {
      name: "theme-color",
      content: statusBarColor.value,
    },
  ],
  style: [
    {
      id: "menu-brand-theme-styles",
      innerHTML: `:root, body { --p-color: ${primaryColor.value}; }`,
    },
  ],
}));

const {
  activeCategory,
  searchQuery,
  dynamicSearchPlaceholder,
  isInitialLoading,
  categories,
  categoriesContainer,
  canScrollLeft,
  canScrollRight,
  hasScrollOverflow,
  checkCategoryScroll,
  scrollCategories,
  selectCategory,
  filteredItems,
  hasMoreItems,
  displayedItems,
  loadMoreTrigger,
} = usePublicMenuBrowser({ restaurant: effectiveRestaurant });

const stickyNavRef = ref(null);
const isNavStuck = ref(false);
const heroCoverHeight = ref(160);
let navResizeObserver = null;

const syncHeroCoverHeight = () => {
  const navHeight =
    stickyNavRef.value?.offsetHeight || (showAnnouncement.value ? 128 : 96);
  heroCoverHeight.value = 64 + navHeight;
};

const handleHeroScroll = () => {
  if (typeof window === "undefined") return;
  isNavStuck.value = window.scrollY > 56;
};

const observeStickyNav = (el) => {
  navResizeObserver?.disconnect();
  navResizeObserver = null;
  if (el && typeof ResizeObserver !== "undefined") {
    navResizeObserver = new ResizeObserver(syncHeroCoverHeight);
    navResizeObserver.observe(el);
  }
  nextTick(syncHeroCoverHeight);
};

watch(showAnnouncement, () => {
  nextTick(syncHeroCoverHeight);
});

watch(stickyNavRef, (el) => {
  if (import.meta.client) observeStickyNav(el);
});

onMounted(() => {
  if (import.meta.client) {
    observeStickyNav(stickyNavRef.value);
    handleHeroScroll();
    window.addEventListener("scroll", handleHeroScroll, { passive: true });

    loadHistory();
    loadFavorites();
    if (restaurant.value?.menu_items?.length) {
      pruneMissingFavorites(restaurant.value.menu_items.map((i) => i.id));
    }
    const slug = String(route.params.slug || "");
    const hadSavedCart = initCartForRestaurant(slug);
    if (hadSavedCart) {
      showBioHub.value = false;
      try {
        sessionStorage.setItem(`menujet_menu_active_${slug}`, "1");
      } catch {}
      if ($toast) {
        const { label: modeLabel } = useBusinessMode(() => restaurant.value?.business_type);
        $toast(t("cart.continue_order"), {
          id: "restore-cart",
          duration: 4500,
          action: {
            label: modeLabel("cart_title"),
            onClick: () => {
              showCart.value = true;
            },
          },
        });
      }
    }
  }
});

onUnmounted(() => {
  if (import.meta.client) {
    window.removeEventListener("scroll", handleHeroScroll);
    navResizeObserver?.disconnect();
    navResizeObserver = null;
  }
});

const hasAnyMenuItems = computed(
  () => Array.isArray(restaurant.value?.menu_items) && restaurant.value.menu_items.length > 0
);

const isStandOnlySeo = computed(() => !hasAnyMenuItems.value && isBioHubAllowed.value);

const menuSeoTitle = computed(() => {
  if (!restaurant.value || isSubscriptionExpired.value) {
    return t("seo.menu_unavailable_title");
  }
  const name = restaurant.value.business_name || String(route.params.slug || "");
  if (isStandOnlySeo.value) {
    return t("seo.hub_title", { name });
  }
  return t("seo.menu_title", { name });
});

const menuSeoDescription = computed(() => {
  if (!restaurant.value || isSubscriptionExpired.value) {
    return t("menu.unavailable_desc");
  }
  const name = restaurant.value.business_name || "";
  if (isStandOnlySeo.value) {
    const hasQuickPay = Boolean(
      restaurant.value?.instapay_account || restaurant.value?.vodafone_cash_number
    );
    return hasQuickPay ? t("seo.hub_desc_pay", { name }) : t("seo.hub_desc", { name });
  }
  const separator = locale.value === "ar" ? "، " : ", ";
  const cats = (restaurant.value.categories || []).slice(0, 5).join(separator);
  return cats
    ? t("seo.menu_desc_with_cats", { name, cats })
    : t("seo.menu_desc_default", { name });
});

usePageSeo({
  title: menuSeoTitle,
  description: menuSeoDescription,
  image: () => (!isSubscriptionExpired.value ? restaurant.value?.logo : null),
  robots: () =>
    !restaurant.value || restaurant.value.is_builtin_demo || isSubscriptionExpired.value
      ? "noindex, nofollow"
      : "index, follow",
});

useHead(() => {
  const r = restaurant.value;
  if (!r || isSubscriptionExpired.value || r.is_builtin_demo) return {};
  const slug = encodeURIComponent(String(r.slug || route.params.slug || ""));
  const topItems = (r.menu_items || [])
    .filter((i) => i?.available !== false && i?.name)
    .slice(0, 12)
    .map((i) => ({
      "@type": "MenuItem",
      name: i.name,
      ...(i.description ? { description: i.description } : {}),
      ...(i.image ? { image: i.image } : {}),
    }));

  return {
    script: [
      {
        key: "ld-restaurant-menu",
        type: "application/ld+json",
        innerHTML: JSON.stringify({
          "@context": "https://schema.org",
          "@type": "Restaurant",
          name: r.business_name,
          url: `https://getmenujet.com/menu/${slug}`,
          ...(r.logo ? { image: r.logo } : {}),
          ...(r.social_phone || r.whatsapp_number
            ? { telephone: r.social_phone || r.whatsapp_number }
            : {}),
          hasMenu: {
            "@type": "Menu",
            name: r.business_name,
            url: `https://getmenujet.com/menu/${slug}`,
            ...(topItems.length > 0
              ? {
                  hasMenuSection: [
                    {
                      "@type": "MenuSection",
                      name: t("seo.menu_items_section"),
                      hasMenuItem: topItems,
                    },
                  ],
                }
              : {}),
          },
        }),
      },
    ],
  };
});

const openItemModal = (item) => {
  if (item?.available === false) return;
  selectedItem.value = item;
  showItemModal.value = true;
};

const activeSelectedItem = computed(() => {
  const cur = selectedItem.value;
  if (!cur?.id) return cur;
  return effectiveRestaurant.value?.menu_items?.find((i) => i.id === cur.id) || cur;
});

const favoriteItems = computed(() =>
  sortMenuItems(
    (effectiveRestaurant.value?.menu_items || []).filter((i) => isFavorite(i.id)),
    { moveUnavailableToEnd: true }
  )
);

const favoriteItemsCount = computed(() => favoriteItems.value.length);

if (import.meta.client) {
  watch(
    () => restaurant.value?.menu_items,
    (menuItems) => {
      if (favoritesLoaded.value && menuItems?.length) {
        pruneMissingFavorites(menuItems.map((i) => i.id));
      }
    },
  );
}
</script>

<style scoped>
/* The Ultimate Brand Override */
:deep(.bg-orange-600), :deep(.bg-orange-500) { background-color: var(--p-color) !important; }
:deep(.text-orange-600), :deep(.text-orange-500) { color: var(--p-color) !important; }
:deep(.border-orange-600), :deep(.border-orange-500) { border-color: var(--p-color) !important; }
:deep(.ring-orange-600), :deep(.ring-orange-500) { --tw-ring-color: var(--p-color) !important; }

/* Light variations using color-mix */
:deep(.bg-orange-50) { background-color: color-mix(in srgb, var(--p-color), transparent 92%) !important; }
:deep(.bg-orange-100) { background-color: color-mix(in srgb, var(--p-color), transparent 85%) !important; }
:deep(.text-orange-100) { color: color-mix(in srgb, var(--p-color), white 80%) !important; }
:deep(.bg-orange-900\/30) { background-color: color-mix(in srgb, var(--p-color), black 70%) !important; }

/* Animated slide up placeholder (from bottom to top) */
.placeholder-slide-enter-active,
.placeholder-slide-leave-active {
  transition: all 0.55s cubic-bezier(0.25, 1, 0.5, 1);
}

.placeholder-slide-enter-from {
  opacity: 0;
  transform: translateY(100%);
}

.placeholder-slide-leave-to {
  opacity: 0;
  transform: translateY(-100%);
}

/* Announcement marquee ticker */
@keyframes marquee-scroll {
  0% {
    transform: translateX(0%);
  }
  100% {
    transform: translateX(-100%);
  }
}

.animate-marquee-scroll {
  display: flex;
  white-space: nowrap;
  animation: marquee-scroll 24s linear infinite;
  will-change: transform;
}

@keyframes menu-card-enter {
  from {
    opacity: 0;
    transform: translateY(12px);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
}

.menu-card-reveal {
  animation: menu-card-enter 0.32s cubic-bezier(0.22, 1, 0.36, 1) both;
}
</style>

<style>
/* Global Brand Theme Override for Menu Page & Teleported Modals */
.brand-theme-scope .bg-orange-600,
.brand-theme-scope .bg-orange-500,
.brand-theme-scope button.bg-orange-600,
.brand-theme-scope button.bg-orange-500 {
  background-color: var(--p-color) !important;
}
.brand-theme-scope .hover\:bg-orange-700:hover,
.brand-theme-scope .hover\:bg-orange-600:hover,
.brand-theme-scope .hover\:bg-orange-500:hover {
  background-color: color-mix(in srgb, var(--p-color), black 12%) !important;
}
.brand-theme-scope .text-orange-600,
.brand-theme-scope .text-orange-500,
.brand-theme-scope .text-orange-400,
.brand-theme-scope .text-orange-700,
.brand-theme-scope .text-orange-900 {
  color: var(--p-color) !important;
}
.brand-theme-scope .border-orange-600,
.brand-theme-scope .border-orange-500 {
  border-color: var(--p-color) !important;
}
.brand-theme-scope .focus\:border-orange-400:focus,
.brand-theme-scope .focus\:border-orange-500:focus,
.brand-theme-scope .focus\:ring-orange-500:focus {
  border-color: var(--p-color) !important;
  --tw-ring-color: var(--p-color) !important;
}
.brand-theme-scope .bg-orange-50 {
  background-color: color-mix(in srgb, var(--p-color), transparent 92%) !important;
}
.brand-theme-scope .bg-orange-100 {
  background-color: color-mix(in srgb, var(--p-color), transparent 85%) !important;
}
.brand-theme-scope .border-orange-100,
.brand-theme-scope .border-orange-200 {
  border-color: color-mix(in srgb, var(--p-color), transparent 75%) !important;
}
.brand-theme-scope .shadow-orange-200,
.brand-theme-scope .shadow-orange-100 {
  --tw-shadow-color: color-mix(in srgb, var(--p-color), transparent 75%) !important;
}
</style>
