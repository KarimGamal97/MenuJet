import type { Order, OrderStatus } from "~/types";

// Named constants instead of magic numbers
const CLEANUP_DAYS_THRESHOLD = 7;
const WHATSAPP_AUTO_COMPLETE_HOURS = 24;

export const useOrders = () => {
  const client = useSupabaseClient<any>();
  const { $toast } = useNuxtApp();
  const { t } = useI18n();

  const orders = ref<Order[]>([]);
  const totalOrders = ref(0);
  const loading = ref(false);
  const realtimeChannel = ref<any>(null);

  const fetchOrders = async (userId: string, page = 1, pageSize = 15) => {
    if (!userId) return;
    loading.value = true;

    const start = (page - 1) * pageSize;
    const end = start + pageSize - 1;

    try {
      const { data, error, count } = await client
        .from("orders")
        .select("*", { count: "exact" })
        .eq("user_id", userId)
        .neq("status", "archived")
        .neq("status", "cancelled")
        .order("created_at", { ascending: false })
        .range(start, end);

      if (error) {
        console.error("Supabase Error fetching orders:", error);
        throw error;
      }
      orders.value = data || [];
      totalOrders.value = count || 0;
    } catch (err: any) {
      console.error("Fetch Orders Error:", err);
      $toast.error("Failed to load orders");
    } finally {
      loading.value = false;
    }
  };

  const updateOrderStatus = async (
    orderId: string | number,
    status: OrderStatus,
  ) => {
    try {
      const { error } = await client
        .from("orders")
        .update({ status })
        .eq("id", orderId);

      if (error) throw error;

      const idx = orders.value.findIndex((o) => o.id === orderId);
      const order = orders.value[idx];
      if (order) order.status = status;
      $toast.success(t("admin.order_status_updated"));
    } catch (err: any) {
      console.error("Update Status Error:", err);
      $toast.error(t("admin.order_status_failed"));
    }
  };

  const updateOrder = async (
    orderId: string | number,
    patch: { items?: any[]; total_price?: number },
  ) => {
    try {
      const { error } = await client
        .from("orders")
        .update(patch)
        .eq("id", orderId);

      if (error) throw error;

      const idx = orders.value.findIndex((o) => o.id === orderId);
      if (idx !== -1) {
        orders.value[idx] = { ...orders.value[idx], ...patch };
      }
      $toast.success(t("admin.order_updated_success"));
      return true;
    } catch (err: any) {
      console.error("Update Order Error:", err);
      $toast.error(t("admin.order_updated_failed"));
      return false;
    }
  };

  const cancelOrder = async (orderId: string | number) => {
    try {
      let persisted = false;

      // Tier 1: Hard delete (verify a row was actually deleted — RLS without DELETE returns 0 rows without an error)
      const { data: deletedRows, error: deleteError } = await client
        .from("orders")
        .delete()
        .eq("id", orderId)
        .select("id");

      if (!deleteError && Array.isArray(deletedRows) && deletedRows.length > 0) {
        persisted = true;
      }

      // Tier 2: Mark status as 'cancelled' if DELETE affected 0 rows or failed
      if (!persisted) {
        const { data: cancelledRows, error: cancelError } = await client
          .from("orders")
          .update({ status: "cancelled" })
          .eq("id", orderId)
          .select("id");

        if (!cancelError && Array.isArray(cancelledRows) && cancelledRows.length > 0) {
          persisted = true;
        }
      }

      // Tier 3: Fallback if DB CHECK constraint forbids 'cancelled' — archive & zero out price so it never counts in revenue
      if (!persisted) {
        const { data: archivedRows, error: archiveError } = await client
          .from("orders")
          .update({ status: "archived", total_price: 0 })
          .eq("id", orderId)
          .select("id");

        if (!archiveError && Array.isArray(archivedRows) && archivedRows.length > 0) {
          persisted = true;
        } else if (archiveError) {
          throw archiveError;
        }
      }

      if (!persisted) {
        throw new Error("Order update blocked by database policy");
      }

      orders.value = orders.value.filter((o) => o.id !== orderId);
      if (totalOrders.value > 0) totalOrders.value -= 1;
      $toast.success(t("admin.order_cancelled_success"));
      return true;
    } catch (err: any) {
      console.error("Cancel Order Error:", err);
      $toast.error(t("admin.order_cancelled_failed"));
      return false;
    }
  };

  const cleanupOrders = async (userId: string, type: string) => {
    if (!userId || !type) return;
    try {
      let query = client
        .from("orders")
        .update({ status: "archived" })
        .eq("user_id", userId);
      if (type === "completed") {
        query = query.eq("status", "completed");
      } else if (type === "old") {
        const cutoffDate = new Date();
        cutoffDate.setDate(cutoffDate.getDate() - CLEANUP_DAYS_THRESHOLD);
        query = query.lt("created_at", cutoffDate.toISOString());
      }
      const { error } = await query;
      if (error) throw error;
      $toast.success(t("admin.cleanup_success"));
      return true;
    } catch (err: any) {
      console.error("Cleanup Error:", err);
      $toast.error("Failed to cleanup orders");
      return false;
    }
  };

  const autoArchiveOldOrders = async (userId: string, days = CLEANUP_DAYS_THRESHOLD) => {
    if (!userId) return;
    try {
      const whatsappCutoff = new Date(
        Date.now() - WHATSAPP_AUTO_COMPLETE_HOURS * 60 * 60 * 1000,
      ).toISOString();

      await client
        .from("orders")
        .update({ status: "completed" })
        .eq("user_id", userId)
        .eq("status", "pending")
        .like("payment_method", "whatsapp%")
        .lt("created_at", whatsappCutoff);

      const cutoffDate = new Date();
      cutoffDate.setDate(cutoffDate.getDate() - days);

      await client
        .from("orders")
        .update({ status: "archived" })
        .eq("user_id", userId)
        .neq("status", "archived")
        .lt("created_at", cutoffDate.toISOString());
    } catch (err) {
      console.error("Auto Archive Error:", err);
    }
  };

  const setupRealtimeOrders = (userId: string, onNewOrder?: Function) => {
    if (!userId || realtimeChannel.value) return;

    realtimeChannel.value = client
      .channel(`orders-${userId}`)
      .on(
        "postgres_changes",
        {
          event: "INSERT",
          schema: "public",
          table: "orders",
          filter: `user_id=eq.${userId}`,
        },
        (payload: any) => {
          orders.value.unshift(payload.new);
          if (onNewOrder) onNewOrder(payload.new);
        },
      )
      .on(
        "postgres_changes",
        {
          event: "UPDATE",
          schema: "public",
          table: "orders",
          filter: `user_id=eq.${userId}`,
        },
        (payload: any) => {
          if (payload.new?.status === "cancelled" || payload.new?.status === "archived") {
            orders.value = orders.value.filter((o) => o.id !== payload.new.id);
            return;
          }
          const idx = orders.value.findIndex((o) => o.id === payload.new.id);
          if (idx !== -1) {
            orders.value[idx] = payload.new;
          }
        },
      )
      .on(
        "postgres_changes",
        {
          event: "DELETE",
          schema: "public",
          table: "orders",
          filter: `user_id=eq.${userId}`,
        },
        (payload: any) => {
          if (payload.old?.id !== undefined) {
            orders.value = orders.value.filter((o) => o.id !== payload.old.id);
          }
        },
      )
      .subscribe();
  };

  const stopRealtimeOrders = () => {
    if (realtimeChannel.value) {
      client.removeChannel(realtimeChannel.value);
      realtimeChannel.value = null;
    }
  };
  
  return {
    orders,
    totalOrders,
    loading,
    fetchOrders,
    updateOrderStatus,
    updateOrder,
    cancelOrder,
    cleanupOrders,
    autoArchiveOldOrders,
    setupRealtimeOrders,
    stopRealtimeOrders,
  };
};
