import {
  isSubscriptionExpiredCheck,
  parseSubscriptionTimestamp,
  resolvePlanId,
} from "~/utils/helpers";

export interface PlatformRestaurant {
  id: string;
  user_id: string;
  email: string | null;
  full_name: string | null;
  business_name: string | null;
  business_name_ar: string | null;
  business_name_en: string | null;
  slug: string | null;
  whatsapp_number: string | null;
  social_phone?: string | null;
  role: string;
  plan_id: string | null;
  plan_type: string | null;
  subscription_status: string | null;
  subscription_end_date: string | null;
  is_active: boolean;
  show_in_clients?: boolean;
  is_demo?: boolean;
  created_at: string;
  items_count?: number;
  orders_count?: number;
  total_revenue?: number;
  today_orders_count?: number;
  today_revenue?: number;
  last_order_at?: string | null;
}

export type PlatformStatus = "expired" | "expiring" | "active" | "free";
export type PlatformSortBy =
  | "recent"
  | "today_revenue"
  | "today_orders"
  | "total_orders"
  | "expiring";

export const usePlatformRestaurants = () => {
  const { $toast } = useNuxtApp();
  const { t } = useI18n();

  const restaurants = ref<PlatformRestaurant[]>([]);
  const loading = ref(false);
  const saving = ref(false);
  const deleting = ref(false);

  const searchQuery = ref("");
  const statusFilter = ref<"all" | PlatformStatus>("all");
  const planFilter = ref<"all" | "free" | "basic" | "pro">("all");
  const sortBy = ref<PlatformSortBy>("recent");

  const getDaysRemaining = (r: PlatformRestaurant): number | null => {
    if (!r.subscription_end_date) return null;
    const endMs = parseSubscriptionTimestamp(r.subscription_end_date);
    if (isNaN(endMs)) return null;
    return Math.floor((endMs - Date.now()) / (1000 * 60 * 60 * 24));
  };

  const getRestaurantStatus = (r: PlatformRestaurant): PlatformStatus => {
    if (isSubscriptionExpiredCheck(r)) return "expired";
    const days = getDaysRemaining(r);
    if (days !== null && days <= 7 && days >= 0) return "expiring";
    const planId = resolvePlanId(r);
    if (planId === "free" && !r.subscription_end_date) return "free";
    return "active";
  };

  const getDisplayName = (r: PlatformRestaurant | null): string => {
    if (!r) return "";
    return (
      r.business_name_ar ||
      r.business_name ||
      r.business_name_en ||
      r.full_name ||
      r.email?.split("@")[0] ||
      r.slug ||
      "—"
    );
  };

  const stats = computed(() => {
    let active = 0;
    let expiring = 0;
    let expired = 0;
    let todayOrders = 0;
    let todayRevenue = 0;

    for (const r of restaurants.value) {
      const status = getRestaurantStatus(r);
      if (status === "expired") expired++;
      else if (status === "expiring") expiring++;
      else if (status === "active") active++;

      if (!r.is_demo) {
        todayOrders += Number(r.today_orders_count || 0);
        todayRevenue += Number(r.today_revenue || 0);
      }
    }

    return {
      total: restaurants.value.length,
      active: active + expiring,
      expiring,
      expired,
      todayOrders,
      todayRevenue: Math.round(todayRevenue),
    };
  });

  const filteredRestaurants = computed(() => {
    const q = searchQuery.value.trim().toLowerCase();
    const list = restaurants.value.filter((r) => {
      if (statusFilter.value !== "all" && getRestaurantStatus(r) !== statusFilter.value) {
        return false;
      }
      if (planFilter.value !== "all" && resolvePlanId(r) !== planFilter.value) {
        return false;
      }
      if (!q) return true;
      const hay = [
        r.business_name,
        r.business_name_ar,
        r.business_name_en,
        r.full_name,
        r.email,
        r.slug,
        r.whatsapp_number,
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();
      return hay.includes(q);
    });

    if (sortBy.value === "today_revenue") {
      return [...list].sort(
        (a, b) =>
          (b.today_revenue || 0) - (a.today_revenue || 0) ||
          (b.today_orders_count || 0) - (a.today_orders_count || 0),
      );
    }
    if (sortBy.value === "today_orders") {
      return [...list].sort(
        (a, b) =>
          (b.today_orders_count || 0) - (a.today_orders_count || 0) ||
          (b.today_revenue || 0) - (a.today_revenue || 0),
      );
    }
    if (sortBy.value === "total_orders") {
      return [...list].sort(
        (a, b) =>
          (b.orders_count || 0) - (a.orders_count || 0) ||
          (b.total_revenue || 0) - (a.total_revenue || 0),
      );
    }
    if (sortBy.value === "expiring") {
      return [...list].sort((a, b) => {
        const da = getDaysRemaining(a);
        const db = getDaysRemaining(b);
        return (da ?? 99999) - (db ?? 99999);
      });
    }
    return list;
  });

  const fetchRestaurants = async () => {
    loading.value = true;
    try {
      const data = await $fetch<PlatformRestaurant[]>("/api/platform/restaurants");
      restaurants.value = data || [];
    } catch (err: any) {
      console.error("Failed to fetch restaurants:", err);
      $toast?.error(err?.data?.message || t("platform.fetch_error"));
    } finally {
      loading.value = false;
    }
  };

  const updateSubscription = async (
    id: string,
    payload: {
      plan_id?: string;
      subscription_status?: string;
      subscription_end_date?: string | null;
      show_in_clients?: boolean;
      is_demo?: boolean;
    },
  ) => {
    saving.value = true;
    try {
      const updated = await $fetch<PlatformRestaurant>(
        `/api/platform/restaurants/${id}`,
        { method: "PATCH", body: payload },
      );
      const idx = restaurants.value.findIndex((r) => r.id === id);
      if (idx !== -1 && updated) {
        restaurants.value[idx] = {
          ...restaurants.value[idx],
          ...updated,
        };
      }
      $toast?.success(t("platform.update_success"));
      return true;
    } catch (err: any) {
      console.error("Failed to update subscription:", err);
      $toast?.error(err?.data?.message || t("platform.update_error"));
      return false;
    } finally {
      saving.value = false;
    }
  };

  const toggleActiveStatus = async (r: PlatformRestaurant) => {
    const isCurrentlyExpired = isSubscriptionExpiredCheck(r);
    if (isCurrentlyExpired || r.subscription_status === "inactive" || r.subscription_status === "expired") {
      return updateSubscription(r.id, { subscription_status: "active" });
    }
    return updateSubscription(r.id, { subscription_status: "inactive" });
  };

  const toggleShowInClients = async (r: PlatformRestaurant) => {
    return updateSubscription(r.id, { show_in_clients: !r.show_in_clients });
  };

  const toggleIsDemo = async (r: PlatformRestaurant) => {
    const nextDemo = !r.is_demo;
    return updateSubscription(r.id, {
      is_demo: nextDemo,
      ...(nextDemo ? { show_in_clients: false } : {}),
    });
  };

  const deleteRestaurant = async (id: string) => {
    deleting.value = true;
    try {
      await $fetch(`/api/platform/restaurants/${id}`, { method: "DELETE" });
      restaurants.value = restaurants.value.filter((r) => r.id !== id);
      $toast?.success(t("platform.delete_success"));
      return true;
    } catch (err: any) {
      console.error("Failed to delete restaurant:", err);
      $toast?.error(err?.data?.message || t("platform.delete_error"));
      return false;
    } finally {
      deleting.value = false;
    }
  };

  return {
    restaurants,
    filteredRestaurants,
    stats,
    loading,
    saving,
    deleting,
    searchQuery,
    statusFilter,
    planFilter,
    sortBy,
    getDaysRemaining,
    getRestaurantStatus,
    getDisplayName,
    fetchRestaurants,
    updateSubscription,
    toggleActiveStatus,
    toggleShowInClients,
    toggleIsDemo,
    deleteRestaurant,
  };
};
