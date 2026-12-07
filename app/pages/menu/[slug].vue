<template>
  <div
    class="min-h-screen bg-gray-50 flex flex-col max-w-full overflow-x-clip"
    :style="{ '--p-color': primaryColor }"
    dir="rtl"
  >
    <template v-if="pending">
      <MenuSkeleton />
    </template>

    <template v-else-if="restaurant">
      <!-- Expired Subscription Screen for Customers -->
      <div
        v-if="isSubscriptionExpired"
        class="fixed inset-0 z-[120] bg-white flex flex-col items-center justify-center p-6 text-center animate-in fade-in duration-300"
      >
        <div class="w-20 h-20 bg-orange-50 text-orange-600 rounded-3xl flex items-center justify-center mb-5 text-4xl shadow-sm shadow-orange-100">
          🍽️
        </div>
        <h2 class="text-2xl font-black text-gray-900 mb-2">
          {{ $t('menu.unavailable_title') }}
        </h2>
        <p class="text-sm font-medium text-gray-500 max-w-xs leading-relaxed mb-6">
          {{ $t('menu.unavailable_desc') }}
        </p>
        <a
          v-if="buildWhatsAppUrl(restaurant?.whatsapp_number)"
          :href="buildWhatsAppUrl(restaurant?.whatsapp_number)"
          target="_blank"
          rel="noopener noreferrer"
          class="py-3.5 px-6 bg-orange-500 hover:bg-orange-600 text-white font-bold rounded-2xl shadow-lg shadow-orange-500/25 transition-all active:scale-95"
        >
          {{ $t('menu.contact_restaurant') }}
        </a>
      </div>

      <RestaurantHub
        v-else-if="shouldDisplayBioHub"
        :restaurant="restaurant"
        :locale="locale"
        @open-menu="handleEnterMenu"
      />

      <template v-else>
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
          @open-bio-hub="showBioHub = true"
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
            تصفح المنيو فقط
          </button>
        </div>
      </div>
      
      <nav
        class="sticky top-0 z-40 backdrop-blur-md border-b border-white/10 flex flex-col shadow-md transition-all duration-300"
        :style="{ backgroundColor: primaryColor }"
      >
        <div class="max-w-3xl mx-auto w-full px-4 flex flex-col gap-3 py-3">
          <!-- Search Input -->
          <div class="relative w-full bg-white rounded-2xl shadow-sm overflow-hidden border border-white/20">
            <input
              v-model="searchQuery"
              type="text"
              class="w-full py-3 pr-11 pl-4 bg-transparent border-none rounded-2xl outline-none transition-all text-sm font-bold relative z-10 text-gray-800"
            />

            <!-- Animated Placeholder: static prefix + dynamic sliding product name -->
            <div
              v-if="!searchQuery"
              class="absolute inset-y-0 right-11 left-4 flex items-center gap-1.5 pointer-events-none overflow-hidden z-0"
            >
              <span class="text-sm font-bold text-gray-400 shrink-0 select-none">
                {{ locale === 'ar' ? 'ابحث عن' : 'Search for' }}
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
              class="absolute right-3.5 top-1/2 -translate-y-1/2 text-gray-400 z-10 pointer-events-none"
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
              class="flex-1 min-w-0 flex gap-2 overflow-x-auto no-scrollbar py-1.5 scroll-smooth select-none px-0.5"
            >
              <button
                v-for="cat in categories"
                :key="cat"
                @click="selectCategory(cat, $event)"
                :style="activeCategory === cat ? { backgroundColor: 'white', color: primaryColor } : { backgroundColor: 'rgba(255,255,255,0.22)', color: 'white' }"
                :class="[
                  'h-9 px-5 rounded-2xl font-black whitespace-nowrap text-xs sm:text-sm transition-all duration-300 shrink-0 inline-flex items-center justify-center leading-none border border-white/20 active:scale-95 cursor-pointer',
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
              <span class="px-6">{{ restaurant.announcement_text }}</span>
              <span class="opacity-60 text-xs">✦</span>
              <span class="px-6">{{ restaurant.announcement_text }}</span>
              <span class="opacity-60 text-xs">✦</span>
              <span class="px-6">{{ restaurant.announcement_text }}</span>
              <span class="opacity-60 text-xs">✦</span>
              <span class="px-6">{{ restaurant.announcement_text }}</span>
              <span class="opacity-60 text-xs">✦</span>
            </div>
            <div class="animate-marquee-scroll font-bold text-xs sm:text-sm text-white flex items-center shrink-0" aria-hidden="true">
              <span class="px-6">{{ restaurant.announcement_text }}</span>
              <span class="opacity-60 text-xs">✦</span>
              <span class="px-6">{{ restaurant.announcement_text }}</span>
              <span class="opacity-60 text-xs">✦</span>
              <span class="px-6">{{ restaurant.announcement_text }}</span>
              <span class="opacity-60 text-xs">✦</span>
              <span class="px-6">{{ restaurant.announcement_text }}</span>
              <span class="opacity-60 text-xs">✦</span>
            </div>
          </div>
        </div>
      </nav>

      <main class="flex-grow max-w-3xl mx-auto w-full p-4 lg:p-6">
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

        <!-- 3. No Results -->
        <div v-else key="items-empty" class="text-center py-5 pb-32">
          <div class="mb-4 flex justify-center">
            <BaseIcon name="boxes" class="w-16 h-16 opacity-20" />
          </div>
          <p class="text-gray-400 text-lg font-bold">
            {{ $t("menu.no_items") }}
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
        @close="showFavorites = false"
        @select="handleSelectFromFavorites"
        @toggle-favorite="handleToggleFavorite"
      />

      <!-- Item Detail Modal -->
      <ItemDetailModal
        :isOpen="showItemModal"
        :item="selectedItem"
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

const { locale, t } = useI18n();
const route = useRoute();
const client = useSupabaseClient();
const demoModeOverride = ref("pro");
const { $toast } = useNuxtApp();
const { cartCount, totalPrice, startEditingOrder, initCartForRestaurant } = useCart();

const restaurantIdentifier = computed(
  () => restaurant.value?.user_id || restaurant.value?.id || String(route.params.slug || "")
);
const { history: restaurantOrders, loadHistory } = useOrderHistory(restaurantIdentifier);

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
  showFavorites.value = false;
  openItemModal(item);
};

const handleEditFromHistory = (order) => {
  if (order?.items?.length) {
    startEditingOrder(order);
    showHistory.value = false;
    showCart.value = true;
    if ($toast?.success) {
      $toast.success(
        locale.value === "ar"
          ? `تعديل الطلب #${order.id}`
          : `Editing order #${order.id}`
      );
    }
  }
};

const SOCIAL_PREVIEW_BOT_RE =
  /whatsapp|facebookexternalhit|facebot|twitterbot|telegrambot|slackbot|linkedinbot|discordbot/i;

const reqEvent = import.meta.server ? useRequestEvent() : null;
const requestUserAgent = String(reqEvent?.node?.req?.headers?.["user-agent"] || "");
const isSocialPreviewBot = import.meta.server && SOCIAL_PREVIEW_BOT_RE.test(requestUserAgent);

if (isSocialPreviewBot && reqEvent?.node?.res) {
  reqEvent.node.res.setHeader("Cache-Control", "no-store");
}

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

    if (isSocialPreviewBot) {
      return { ...profile, menu_items: [] };
    }

    const { data: items } = await client
      .from("menu_items")
      .select("*")
      .eq("user_id", profile.user_id);

    return { ...profile, menu_items: sortMenuItems(items || []) };
  },
  { watch: [locale] },
);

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

useHead(() => ({
  meta: [
    {
      name: "theme-color",
      content: primaryColor.value,
    },
  ],
  style: [
    {
      id: "menu-brand-theme-styles",
      innerHTML: `:root, body { --p-color: ${primaryColor.value}; }`,
    },
  ],
}));

const isShopOpenOverride = ref(false);
const currentTimeStr = ref("");

onMounted(() => {
  if (process.client) {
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
  const updateTime = () => {
    const now = new Date();
    currentTimeStr.value =
      now.getHours().toString().padStart(2, "0") +
      ":" +
      now.getMinutes().toString().padStart(2, "0");
  };
  updateTime();
  setInterval(updateTime, 60000); // Update every minute

  if (process.client) {
    const slug = String(route.params.slug || "").trim();
    const visitSource = route.query.source === "qr" ? "qr" : "direct";
    const trackVisitOnce = () => {
      if (!slug || !restaurant.value?.user_id || restaurant.value?.is_builtin_demo || isSubscriptionExpired.value) return;
      const visitKey = `menujet_visit_${slug}_${visitSource}`;
      try {
        if (window.sessionStorage.getItem(visitKey)) return;
        window.sessionStorage.setItem(visitKey, "1");
      } catch {
        // Ignore storage restrictions
      }
      $fetch("/api/public/menu-visit", {
        method: "POST",
        body: { slug, source: visitSource },
      }).catch(() => {});
    };

    if (restaurant.value?.user_id) {
      trackVisitOnce();
    } else {
      const stopWatch = watch(
        () => restaurant.value?.user_id,
        (uid) => {
          if (uid) {
            trackVisitOnce();
            stopWatch();
          }
        },
      );
    }
  }
});

// isActuallyOpen: Real status (ignores browse-only override)
const isActuallyOpen = computed(() => {
  if (!restaurant.value) return true;

  // 1. If manual toggle is OFF (disabled by restaurant owner), it's completely closed
  if (restaurant.value.is_active === false) return false;

  // 2. If automated hours are enabled, check if current time is within schedule
  if (restaurant.value.automated_hours_enabled) {
    if (!currentTimeStr.value) return true; // Wait for client hydration

    const parseTime = (timeStr) => {
      if (!timeStr) return "00:00";
      let [time, modifier] = timeStr.trim().split(" ");
      let [hours, minutes] = time.split(":");
      hours = parseInt(hours, 10) || 0;
      if (modifier && modifier.toUpperCase() === "PM" && hours < 12) hours += 12;
      if (modifier && modifier.toUpperCase() === "AM" && hours === 12) hours = 0;
      return `${hours.toString().padStart(2, "0")}:${minutes || "00"}`;
    };

    const currentStr = currentTimeStr.value;
    const start = parseTime(restaurant.value.opening_time || "09:00");
    const end = parseTime(restaurant.value.closing_time || "23:00");
    if (start <= end) {
      return currentStr >= start && currentStr <= end;
    } else {
      return currentStr >= start || currentStr <= end;
    }
  }

  // 3. Automated hours disabled: restaurant is open based on manual toggle (is_active)
  return restaurant.value.is_active === true;
});

// Subscription expiration check
const isSubscriptionExpired = computed(() => isSubscriptionExpiredCheck(restaurant.value));

const menuSeoTitle = computed(() => {
  if (!restaurant.value || isSubscriptionExpired.value) {
    return t("seo.menu_unavailable_title");
  }
  const name = restaurant.value.business_name || String(route.params.slug || "");
  return t("seo.menu_title", { name });
});

const menuSeoDescription = computed(() => {
  if (!restaurant.value || isSubscriptionExpired.value) {
    return t("menu.unavailable_desc");
  }
  const name = restaurant.value.business_name || "";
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

const activePlanId = computed(() => {
  if (restaurant.value?.is_builtin_demo) {
    return demoModeOverride.value === "pro" ? "pro" : "basic";
  }
  return isActiveTrialCheck(restaurant.value) ? "pro" : resolvePlanId(restaurant.value);
});

// Ordering enabled toggle from restaurant settings
const isWhatsappOrderingAllowed = computed(() => {
  if (!restaurant.value || isSubscriptionExpired.value) return false;
  if (restaurant.value.is_builtin_demo) {
    return demoModeOverride.value === "pro";
  }
  const p = restaurant.value;
  const allowsWhatsapp =
    activePlanId.value === "pro" ||
    Boolean(p.plans?.allow_whatsapp_orders ?? p.plan?.allow_whatsapp_orders);
  return allowsWhatsapp && p.whatsapp_ordering_enabled !== false;
});

// Electronic payments allowed only for Pro plan
const isElectronicPaymentAllowed = computed(() => {
  return Boolean(restaurant.value) && activePlanId.value === "pro";
});

// Announcement banner allowed and enabled (Pro plan only)
const showAnnouncement = computed(() => {
  if (!restaurant.value) return false;
  const p = restaurant.value;
  return Boolean(
    activePlanId.value === "pro" &&
    p.announcement_enabled &&
    p.announcement_text &&
    p.announcement_text.trim().length > 0
  );
});

// Bio / Welcome Hub allowed and enabled
const hasInitialMenuSession = () => {
  if (typeof window === "undefined") return false;
  try {
    const slug = String(route.params.slug || "");
    if (!slug) return false;
    if (sessionStorage.getItem(`menujet_menu_active_${slug}`) === "1") return true;
    const raw = localStorage.getItem(`menujet_cart_${slug}`);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (
        parsed?.updatedAt &&
        Date.now() - Number(parsed.updatedAt) <= 2 * 60 * 60 * 1000 &&
        Array.isArray(parsed.items) &&
        parsed.items.length > 0
      ) {
        return true;
      }
    }
  } catch {}
  return false;
};

const showBioHub = ref(true);

onMounted(() => {
  if (hasInitialMenuSession()) {
    showBioHub.value = false;
  }
});

const handleEnterMenu = () => {
  showBioHub.value = false;
  if (typeof window !== "undefined") {
    try {
      sessionStorage.setItem(`menujet_menu_active_${String(route.params.slug || "")}`, "1");
    } catch {}
  }
};

const handleOpenBioHub = () => {
  showBioHub.value = true;
  showInfoModal.value = false;
  if (typeof window !== "undefined") {
    try {
      sessionStorage.removeItem(`menujet_menu_active_${String(route.params.slug || "")}`);
    } catch {}
  }
};
const isBioHubAllowed = computed(() => {
  if (!restaurant.value) return false;
  const p = restaurant.value;
  const allowsBio =
    activePlanId.value === "pro" ||
    Boolean(p.plans?.allow_bio_hub ?? p.plan?.allow_bio_hub);
  return allowsBio && p.bio_hub_enabled === true;
});

const shouldDisplayBioHub = computed(() => {
  if (!isBioHubAllowed.value) return false;
  if (route.query.view === "menu" || route.query.direct === "1") return false;
  return showBioHub.value;
});

const isOrderingEnabled = computed(() => {
  if (restaurant.value?.is_builtin_demo) {
    return demoModeOverride.value !== "browse";
  }
  return restaurant.value?.whatsapp_ordering_enabled !== false;
});

// canOrder: true only when restaurant is open AND ordering is enabled
const canOrder = computed(() => {
  return isActuallyOpen.value && isOrderingEnabled.value;
});

// isShopOpen: Controls the overlay visibility only (in browse-only mode, menu is always viewable)
const isShopOpen = computed(() => {
  if (!isOrderingEnabled.value) return true;
  return isActuallyOpen.value || isShopOpenOverride.value;
});

const closedMessage = computed(() => {
  if (!restaurant.value) return "";
  if (!restaurant.value.automated_hours_enabled) {
    return "المطعم مغلق حالياً. يرجى العودة لاحقاً.";
  }
  return "عذراً، المطعم مغلق حالياً. يرجى محاولة الطلب في مواعيد العمل:";
});

const formatTime12h = (timeStr) => {
  if (!timeStr) return "";
  let [hours, minutes] = timeStr.split(":").map(Number);
  const period = hours >= 12 ? "م" : "ص";
  hours = hours % 12 || 12; 
  return `${hours}:${minutes.toString().padStart(2, "0")} ${period}`;
};

const openItemModal = (item) => {
  if (item?.available === false) return;
  selectedItem.value = item;
  showItemModal.value = true;
};

const activeCategory = ref("");
const searchQuery = ref("");

// Arabic text normalizer (normalize alef variants and strip diacritics/tatweel)
const normalizeArabic = (text) => {
  if (!text) return "";
  return text
    .toString()
    .toLowerCase()
    .trim()
    .replace(/[\u064B-\u065F\u0670]/g, "") // remove tashkeel
    .replace(/\u0640/g, "") // remove tatweel
    .replace(/[أإآٱ]/g, "ا") // normalize alef
    .replace(/ة/g, "ه") // normalize taa marbuta
    .replace(/[ىئ]/g, "ي") // normalize yaa
    .replace(/\s+/g, " "); // collapse multiple spaces
};

// Dynamic Rotating Search Placeholder (Max 5 items from current menu)
const sampleProductNames = computed(() => {
  const items = restaurant.value?.menu_items || [];
  const names = items
    .filter((i) => i.name && i.available !== false)
    .map((i) => i.name.trim());
  return [...new Set(names)].slice(0, 5);
});

const placeholderIndex = ref(0);
let placeholderTimer = null;

onMounted(() => {
  placeholderTimer = setInterval(() => {
    if (sampleProductNames.value.length > 0) {
      placeholderIndex.value =
        (placeholderIndex.value + 1) % sampleProductNames.value.length;
    }
  }, 3600);

  if (process.client) {
    nextTick(() => {
      checkCategoryScroll();
    });
    window.addEventListener("resize", checkCategoryScroll);
    if (document.fonts) {
      document.fonts.ready.then(() => {
        checkCategoryScroll();
      });
    }
  }
});

let categoriesObserver = null;
let loadMoreObserver = null;
let loadMoreTimer = null;

onUnmounted(() => {
  if (placeholderTimer) clearInterval(placeholderTimer);
  if (loadMoreTimer) clearTimeout(loadMoreTimer);
  if (categoriesObserver) categoriesObserver.disconnect();
  if (loadMoreObserver) loadMoreObserver.disconnect();
  if (process.client) {
    window.removeEventListener("resize", checkCategoryScroll);
  }
});

const dynamicSearchPlaceholder = computed(() => {
  if (sampleProductNames.value.length > 0) {
    return sampleProductNames.value[placeholderIndex.value];
  }
  return locale.value === "ar" ? "وجبة أو مشروب" : "item";
});

const isInitialLoading = ref(true);

const getItemMinPrice = (item) => {
  if (!item) return 0;
  if (item.prices && typeof item.prices === "object") {
    if (item.prices.fixed) return Number(item.prices.fixed) || 0;
    const nums = Object.values(item.prices)
      .map(Number)
      .filter((n) => !isNaN(n) && n > 0);
    if (nums.length > 0) return Math.min(...nums);
  }
  return Number(item.price || 0);
};

const isItemOnOffer = (item) => {
  const cur = getItemMinPrice(item);
  const oldP = Number(item?.old_price || 0);
  return cur > 0 && oldP > cur;
};

const offersCategoryLabel = computed(() => t("menu.offers_category"));

const hasOffers = computed(() =>
  (restaurant.value?.menu_items || []).some(isItemOnOffer)
);

const favoriteItems = computed(() =>
  sortMenuItems(
    (restaurant.value?.menu_items || []).filter((i) => isFavorite(i.id)),
    { moveUnavailableToEnd: true }
  )
);

const favoriteItemsCount = computed(() => favoriteItems.value.length);

const categories = computed(() => {
  const base = restaurant.value?.categories || [];
  const result = [...base];
  if (
    hasOffers.value &&
    !result.some((c) => c === "العروض" || String(c).toLowerCase() === "offers")
  ) {
    result.unshift(offersCategoryLabel.value);
  }
  return result;
});

watch(offersCategoryLabel, (next, prev) => {
  if (activeCategory.value === prev) {
    activeCategory.value = next;
  }
});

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

const categoriesContainer = ref(null);
const canScrollLeft = ref(true);
const canScrollRight = ref(false);
const isOverflowing = ref(false);

// Guaranteed to appear immediately if there are more than 3 categories, or when container overflows
const hasScrollOverflow = computed(() => {
  if (categories.value.length > 3) return true;
  return isOverflowing.value;
});

const checkCategoryScroll = () => {
  const el = categoriesContainer.value;
  if (!el) {
    if (categories.value.length > 3) {
      canScrollLeft.value = true;
      canScrollRight.value = false;
    }
    return;
  }
  const maxScroll = el.scrollWidth - el.clientWidth;
  if (maxScroll <= 5) {
    isOverflowing.value = false;
    canScrollLeft.value = false;
    canScrollRight.value = false;
    return;
  }
  isOverflowing.value = true;
  const current = Math.abs(el.scrollLeft);
  canScrollLeft.value = current < maxScroll - 8;
  canScrollRight.value = current > 8;
};

// Auto-detect as soon as DOM element is rendered or resized
watch(categoriesContainer, (newEl, oldEl) => {
  if (oldEl && categoriesObserver) {
    categoriesObserver.disconnect();
  }
  if (newEl && process.client) {
    if (typeof ResizeObserver !== "undefined") {
      categoriesObserver = new ResizeObserver(() => {
        checkCategoryScroll();
      });
      categoriesObserver.observe(newEl);
    }
    nextTick(() => {
      checkCategoryScroll();
      setTimeout(checkCategoryScroll, 80);
      setTimeout(checkCategoryScroll, 250);
      setTimeout(checkCategoryScroll, 600);
    });
  }
});

const scrollCategories = (direction) => {
  const el = categoriesContainer.value;
  if (!el) return;
  const amount = direction === 'left' ? -220 : 220;
  el.scrollBy({ left: amount, behavior: 'smooth' });
  setTimeout(checkCategoryScroll, 350);
};

const selectCategory = (cat, event) => {
  activeCategory.value = cat;
  if (event?.currentTarget) {
    event.currentTarget.scrollIntoView({
      behavior: 'smooth',
      inline: 'center',
      block: 'nearest',
    });
  }
  if (process.client && window.scrollY > 90) {
    window.scrollTo({ top: 80, behavior: 'smooth' });
  }
  setTimeout(checkCategoryScroll, 350);
};

watch(
  () => restaurant.value?.categories,
  (newCats) => {
    if (newCats && newCats.length > 0) {
      if (!activeCategory.value || !newCats.includes(activeCategory.value)) {
        activeCategory.value = newCats[0];
      }
      isInitialLoading.value = false;
      nextTick(() => {
        checkCategoryScroll();
        setTimeout(checkCategoryScroll, 100);
        setTimeout(checkCategoryScroll, 300);
      });
    }
  },
  { immediate: true },
);

// If restaurant finishes loading but categories aren't set yet, keep loading
watch(pending, (isPending) => {
  if (!isPending && (!restaurant.value || !activeCategory.value)) {
    // wait for the categories watch to fire
  } else if (!isPending) {
    // done
  }
});

const filteredItems = computed(() => {
  // If we are still initializing or have no items, show nothing (trigger skeleton)
  if (isInitialLoading.value || !restaurant.value?.menu_items || (categories.value.length > 0 && !activeCategory.value)) {
    return [];
  }

  const items = restaurant.value.menu_items;

  if (searchQuery.value) {
    const q = normalizeArabic(searchQuery.value);
    return sortMenuItems(
      items.filter((i) =>
        normalizeArabic(i.name).includes(q) ||
        normalizeArabic(i.description).includes(q)
      ),
      { moveUnavailableToEnd: true }
    );
  }

  if (activeCategory.value) {
    if (activeCategory.value === offersCategoryLabel.value) {
      return sortMenuItems(items.filter(isItemOnOffer), { moveUnavailableToEnd: true });
    }
    return sortMenuItems(
      items.filter((i) => i.category === activeCategory.value),
      { moveUnavailableToEnd: true }
    );
  }

  return sortMenuItems(items, { moveUnavailableToEnd: true });
});

const INITIAL_VISIBLE_COUNT = 5;
const LOAD_MORE_STEP = 4;
const visibleCount = ref(INITIAL_VISIBLE_COUNT);
const loadMoreTrigger = ref(null);
let isSentinelVisible = false;

const hasMoreItems = computed(() => visibleCount.value < filteredItems.value.length);

const displayedItems = computed(() =>
  filteredItems.value.slice(0, visibleCount.value)
);

const loadNextBatch = () => {
  if (!hasMoreItems.value) return;
  visibleCount.value = Math.min(
    visibleCount.value + LOAD_MORE_STEP,
    filteredItems.value.length
  );
  if (process.client) {
    nextTick(() => {
      if (isSentinelVisible && hasMoreItems.value && loadMoreTrigger.value) {
        const rect = loadMoreTrigger.value.getBoundingClientRect();
        if (rect.top <= window.innerHeight + 80) {
          if (loadMoreTimer) clearTimeout(loadMoreTimer);
          loadMoreTimer = setTimeout(loadNextBatch, 140);
        }
      }
    });
  }
};

watch(loadMoreTrigger, (newEl, oldEl) => {
  if (oldEl && loadMoreObserver) {
    loadMoreObserver.disconnect();
  }
  isSentinelVisible = false;
  if (newEl && process.client && typeof IntersectionObserver !== "undefined") {
    loadMoreObserver = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        if (!entry) return;
        isSentinelVisible = entry.isIntersecting;
        if (entry.isIntersecting) {
          loadNextBatch();
        }
      },
      { root: null, rootMargin: "80px 0px", threshold: 0.05 }
    );
    loadMoreObserver.observe(newEl);
  }
});

watch([activeCategory, searchQuery], () => {
  if (loadMoreTimer) clearTimeout(loadMoreTimer);
  visibleCount.value = INITIAL_VISIBLE_COUNT;
});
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
