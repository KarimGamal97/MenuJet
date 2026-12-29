import type { Ref } from "vue";
import { sortMenuItems } from "~/utils/menuSort";

export interface PublicMenuBrowserOptions {
  restaurant: Ref<any>;
  pending?: Ref<boolean>;
}

const INITIAL_VISIBLE_COUNT = 5;
const LOAD_MORE_STEP = 4;

export function usePublicMenuBrowser({ restaurant }: PublicMenuBrowserOptions) {
  const { t } = useI18n();

  const activeCategory = ref("");
  const searchQuery = ref("");
  const isInitialLoading = ref(true);

  const normalizeArabic = (text: unknown) => {
    if (!text) return "";
    return String(text)
      .toLowerCase()
      .trim()
      .replace(/[\u064B-\u065F\u0670]/g, "")
      .replace(/\u0640/g, "")
      .replace(/[أإآٱ]/g, "ا")
      .replace(/ة/g, "ه")
      .replace(/[ىئ]/g, "ي")
      .replace(/\s+/g, " ");
  };

  const sampleProductNames = computed<string[]>(() => {
    const items = restaurant.value?.menu_items || [];
    const names = items
      .filter((i: any) => i.name && i.available !== false)
      .map((i: any) => String(i.name).trim());
    return [...new Set<string>(names)].slice(0, 5);
  });

  const placeholderIndex = ref(0);
  let placeholderTimer: ReturnType<typeof setInterval> | null = null;

  const dynamicSearchPlaceholder = computed(() => {
    if (sampleProductNames.value.length > 0) {
      return sampleProductNames.value[placeholderIndex.value];
    }
    return t("menu.search_placeholder_fallback");
  });

  const getItemMinPrice = (item: any) => {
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

  const isItemOnOffer = (item: any) => {
    const cur = getItemMinPrice(item);
    const oldP = Number(item?.old_price || 0);
    return cur > 0 && oldP > cur;
  };

  const offersCategoryLabel = computed(() => t("menu.offers_category"));

  const hasOffers = computed(() =>
    (restaurant.value?.menu_items || []).some(isItemOnOffer),
  );

  const categories = computed<string[]>(() => {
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

  const categoriesContainer = ref<HTMLElement | null>(null);
  const canScrollLeft = ref(true);
  const canScrollRight = ref(false);
  const isOverflowing = ref(false);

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

  let categoriesObserver: ResizeObserver | null = null;
  let loadMoreObserver: IntersectionObserver | null = null;
  let loadMoreTimer: ReturnType<typeof setTimeout> | null = null;

  watch(categoriesContainer, (newEl, oldEl) => {
    if (oldEl && categoriesObserver) {
      categoriesObserver.disconnect();
    }
    if (newEl && import.meta.client) {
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

  const scrollCategories = (direction: "left" | "right") => {
    const el = categoriesContainer.value;
    if (!el) return;
    const amount = direction === "left" ? -220 : 220;
    el.scrollBy({ left: amount, behavior: "smooth" });
    setTimeout(checkCategoryScroll, 350);
  };

  const selectCategory = (cat: string, event?: MouseEvent) => {
    activeCategory.value = cat;
    if (event?.currentTarget instanceof HTMLElement) {
      event.currentTarget.scrollIntoView({
        behavior: "smooth",
        inline: "center",
        block: "nearest",
      });
    }
    if (import.meta.client && window.scrollY > 72) {
      window.scrollTo({ top: 64, behavior: "smooth" });
    }
    setTimeout(checkCategoryScroll, 350);
  };

  watch(
    () => restaurant.value,
    (rest) => {
      if (!rest) return;
      const newCats = rest.categories || [];
      if (newCats.length > 0) {
        if (!activeCategory.value || !newCats.includes(activeCategory.value)) {
          activeCategory.value = newCats[0];
        }
        nextTick(() => {
          checkCategoryScroll();
          setTimeout(checkCategoryScroll, 100);
          setTimeout(checkCategoryScroll, 300);
        });
      } else {
        activeCategory.value = "";
      }
      isInitialLoading.value = false;
    },
    { immediate: true },
  );

  const filteredItems = computed(() => {
    if (
      isInitialLoading.value ||
      !restaurant.value?.menu_items ||
      (categories.value.length > 0 && !activeCategory.value)
    ) {
      return [];
    }

    const items = restaurant.value.menu_items;

    if (searchQuery.value) {
      const q = normalizeArabic(searchQuery.value);
      return sortMenuItems(
        items.filter(
          (i: any) =>
            normalizeArabic(i.name).includes(q) ||
            normalizeArabic(i.description).includes(q),
        ),
        { moveUnavailableToEnd: true },
      );
    }

    if (activeCategory.value) {
      if (activeCategory.value === offersCategoryLabel.value) {
        return sortMenuItems(items.filter(isItemOnOffer), { moveUnavailableToEnd: true });
      }
      return sortMenuItems(
        items.filter((i: any) => i.category === activeCategory.value),
        { moveUnavailableToEnd: true },
      );
    }

    return sortMenuItems(items, { moveUnavailableToEnd: true });
  });

  const visibleCount = ref(INITIAL_VISIBLE_COUNT);
  const loadMoreTrigger = ref<HTMLElement | null>(null);
  let isSentinelVisible = false;

  const hasMoreItems = computed(() => visibleCount.value < filteredItems.value.length);

  const displayedItems = computed(() =>
    filteredItems.value.slice(0, visibleCount.value),
  );

  const loadNextBatch = () => {
    if (!hasMoreItems.value) return;
    visibleCount.value = Math.min(
      visibleCount.value + LOAD_MORE_STEP,
      filteredItems.value.length,
    );
    if (import.meta.client) {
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
    if (newEl && import.meta.client && typeof IntersectionObserver !== "undefined") {
      loadMoreObserver = new IntersectionObserver(
        (entries) => {
          const entry = entries[0];
          if (!entry) return;
          isSentinelVisible = entry.isIntersecting;
          if (entry.isIntersecting) {
            loadNextBatch();
          }
        },
        { root: null, rootMargin: "80px 0px", threshold: 0.05 },
      );
      loadMoreObserver.observe(newEl);
    }
  });

  watch([activeCategory, searchQuery], () => {
    if (loadMoreTimer) clearTimeout(loadMoreTimer);
    visibleCount.value = INITIAL_VISIBLE_COUNT;
  });

  onMounted(() => {
    placeholderTimer = setInterval(() => {
      if (sampleProductNames.value.length > 0) {
        placeholderIndex.value =
          (placeholderIndex.value + 1) % sampleProductNames.value.length;
      }
    }, 3600);

    if (import.meta.client) {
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

  onUnmounted(() => {
    if (placeholderTimer) clearInterval(placeholderTimer);
    if (loadMoreTimer) clearTimeout(loadMoreTimer);
    categoriesObserver?.disconnect();
    loadMoreObserver?.disconnect();
    if (import.meta.client) {
      window.removeEventListener("resize", checkCategoryScroll);
    }
  });

  return {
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
  };
}
