import type { Ref } from "vue";
import type { RouteLocationNormalizedLoaded } from "vue-router";

export interface PublicMenuStatusOptions {
  restaurant: Ref<any>;
  route: RouteLocationNormalizedLoaded;
  demoModeOverride: Ref<string>;
  onOpenBioHubExtra?: () => void;
}

export function usePublicMenuStatus({
  restaurant,
  route,
  demoModeOverride,
  onOpenBioHubExtra,
}: PublicMenuStatusOptions) {
  const { t } = useI18n();

  const router = useRouter();
  const isShopOpenOverride = ref(false);
  const currentTimeStr = ref("");
  const currentTimestamp = ref(Date.now());
  const isDirectMenuQuery = () =>
    route.query.view === "menu" || route.query.direct === "1";
  const showBioHub = ref(!isDirectMenuQuery());
  let timeUpdateTimer: ReturnType<typeof setInterval> | null = null;
  let stopVisitWatch: (() => void) | null = null;

  const isSubscriptionExpired = computed(() =>
    isSubscriptionExpiredCheck(restaurant.value),
  );

  const isActuallyOpen = computed(() => {
    if (!restaurant.value) return true;

    // 1. If manual toggle is OFF (disabled by restaurant owner), it's completely closed
    if (restaurant.value.is_active === false) return false;

    // 2. If automated hours are enabled, check if current time is within schedule
    if (restaurant.value.automated_hours_enabled) {
      if (!currentTimeStr.value) return true;

      const parseTime = (timeStr: string) => {
        if (!timeStr) return "00:00";
        const [time = "", modifier] = timeStr.trim().split(" ");
        const [rawHours = "0", minutes = "00"] = time.split(":");
        let hours = parseInt(rawHours, 10) || 0;
        if (modifier && modifier.toUpperCase() === "PM" && hours < 12) hours += 12;
        if (modifier && modifier.toUpperCase() === "AM" && hours === 12) hours = 0;
        return `${hours.toString().padStart(2, "0")}:${minutes}`;
      };

      const currentStr = currentTimeStr.value;
      const start = parseTime(restaurant.value.opening_time || "09:00");
      const end = parseTime(restaurant.value.closing_time || "23:00");
      if (start <= end) {
        return currentStr >= start && currentStr <= end;
      }
      return currentStr >= start || currentStr <= end;
    }

    // 3. Automated hours disabled: restaurant is open based on manual toggle (is_active)
    return restaurant.value.is_active === true;
  });

  const activePlanId = computed(() => {
    if (restaurant.value?.is_builtin_demo) {
      return demoModeOverride.value === "pro" ? "pro" : "basic";
    }
    return isActiveTrialCheck(restaurant.value) ? "pro" : resolvePlanId(restaurant.value);
  });

  const isWhatsappOrderingAllowed = computed(() => {
    if (!restaurant.value || isSubscriptionExpired.value) return false;
    if (restaurant.value.is_builtin_demo) {
      return demoModeOverride.value !== "browse";
    }
    const p = restaurant.value;
    const allowsWhatsapp =
      activePlanId.value === "pro" ||
      activePlanId.value === "basic" ||
      Boolean(p.plans?.allow_whatsapp_orders ?? p.plan?.allow_whatsapp_orders);
    return allowsWhatsapp && p.whatsapp_ordering_enabled !== false;
  });

  const isElectronicPaymentAllowed = computed(
    () => Boolean(restaurant.value) && activePlanId.value === "pro",
  );

  const showAnnouncement = computed(() => {
    if (!restaurant.value) return false;
    const p = restaurant.value;
    if (
      activePlanId.value !== "pro" ||
      !p.announcement_enabled ||
      !p.announcement_text ||
      p.announcement_text.trim().length === 0
    ) {
      return false;
    }

    const now = currentTimestamp.value;
    if (p.announcement_starts_at) {
      const startMs = Date.parse(p.announcement_starts_at);
      if (!Number.isNaN(startMs) && now < startMs) return false;
    }
    if (p.announcement_ends_at) {
      const endMs = Date.parse(p.announcement_ends_at);
      if (!Number.isNaN(endMs) && now > endMs) return false;
    }

    return true;
  });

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
    } catch {
      // Ignore storage errors
    }
    return false;
  };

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
    onOpenBioHubExtra?.();
    if (typeof window !== "undefined") {
      try {
        sessionStorage.removeItem(`menujet_menu_active_${String(route.params.slug || "")}`);
      } catch {}
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
    if (isDirectMenuQuery()) {
      const nextQuery = { ...route.query };
      delete nextQuery.view;
      delete nextQuery.direct;
      router.replace({ query: nextQuery });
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

  const hasMenuItems = computed(
    () =>
      Array.isArray(restaurant.value?.menu_items) &&
      restaurant.value.menu_items.length > 0,
  );

  const shouldDisplayBioHub = computed(() => {
    if (!isBioHubAllowed.value) return false;
    if (!hasMenuItems.value) return true;
    return showBioHub.value;
  });

  const isOrderingEnabled = computed(() => {
    if (restaurant.value?.is_builtin_demo) {
      return demoModeOverride.value !== "browse";
    }
    return restaurant.value?.whatsapp_ordering_enabled !== false;
  });

  const canOrder = computed(() => isActuallyOpen.value && isOrderingEnabled.value);

  const isShopOpen = computed(() => {
    if (!isOrderingEnabled.value) return true;
    return isActuallyOpen.value || isShopOpenOverride.value;
  });

  const closedMessage = computed(() => {
    if (!restaurant.value) return "";
    if (!restaurant.value.automated_hours_enabled) {
      return t("menu.closed_manual_msg");
    }
    return t("menu.closed_hours_msg");
  });

  const formatTime12h = (timeStr: string) => {
    if (!timeStr) return "";
    const parts = timeStr.split(":").map(Number);
    let hours = parts[0] || 0;
    const minutes = parts[1] || 0;
    const period = hours >= 12 ? t("menu.time_pm") : t("menu.time_am");
    hours = hours % 12 || 12;
    return `${hours}:${minutes.toString().padStart(2, "0")} ${period}`;
  };

  onMounted(() => {
    if (hasInitialMenuSession()) {
      showBioHub.value = false;
    }

    const updateTime = () => {
      const now = new Date();
      currentTimestamp.value = now.getTime();
      currentTimeStr.value =
        now.getHours().toString().padStart(2, "0") +
        ":" +
        now.getMinutes().toString().padStart(2, "0");
    };
    updateTime();
    if (timeUpdateTimer) clearInterval(timeUpdateTimer);
    timeUpdateTimer = setInterval(updateTime, 60000);

    if (import.meta.client) {
      const slug = String(route.params.slug || "").trim();
      const rawSource = Array.isArray(route.query.source)
        ? route.query.source[0]
        : route.query.source;
      const visitSource = String(rawSource || "").trim().toLowerCase() === "qr" ? "qr" : "direct";
      const trackVisitOnce = () => {
        if (
          !slug ||
          !restaurant.value?.user_id ||
          restaurant.value?.is_builtin_demo ||
          isSubscriptionExpired.value
        ) {
          return;
        }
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
        stopVisitWatch = watch(
          () => restaurant.value?.user_id,
          (uid) => {
            if (uid) {
              trackVisitOnce();
              stopVisitWatch?.();
              stopVisitWatch = null;
            }
          },
        );
      }
    }
  });

  onUnmounted(() => {
    if (timeUpdateTimer) clearInterval(timeUpdateTimer);
    stopVisitWatch?.();
  });

  return {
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
  };
}
