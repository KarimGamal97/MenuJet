const CAIRO_TIMEZONE = "Africa/Cairo";

function getDateKeyInCairo(input: string | number | Date): string {
  try {
    return new Intl.DateTimeFormat("en-CA", {
      timeZone: CAIRO_TIMEZONE,
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    }).format(new Date(input));
  } catch {
    return new Date(input).toISOString().slice(0, 10);
  }
}

export default defineEventHandler(async (event) => {
  try {
    const { adminClient } = await requirePlatformOwner(event);
    const todayCairoKey = getDateKeyInCairo(Date.now());

    let { data: profiles, error } = await adminClient
      .from("profiles")
      .select(
        "id, user_id, email, full_name, business_name, business_name_ar, business_name_en, slug, whatsapp_number, social_phone, role, plan_id, plan_type, max_items, max_categories, subscription_status, subscription_end_date, is_active, show_in_clients, is_demo, created_at",
      )
      .is("owner_id", null)
      .neq("role", "super_admin")
      .order("created_at", { ascending: false });

    if (
      error &&
      (error.message?.includes("column") || (error as { code?: string }).code === "PGRST204")
    ) {
      const fallback = await adminClient
        .from("profiles")
        .select(
          "id, user_id, email, full_name, business_name, business_name_ar, business_name_en, slug, whatsapp_number, social_phone, role, plan_id, plan_type, max_items, max_categories, subscription_status, subscription_end_date, is_active, created_at",
        )
        .is("owner_id", null)
        .neq("role", "super_admin")
        .order("created_at", { ascending: false });
      profiles = fallback.data as typeof profiles;
      error = fallback.error;
    }

    if (error) {
      throw error;
    }

    const restaurants = profiles || [];
    const ownerIds = restaurants.map((r) => r.user_id).filter(Boolean);

    // Aggregate item counts and full/today order stats in two lightweight queries
    const [itemsRes, ordersRes] = await Promise.all([
      ownerIds.length > 0
        ? adminClient
            .from("menu_items")
            .select("user_id")
            .in("user_id", ownerIds)
        : Promise.resolve({ data: [] }),
      ownerIds.length > 0
        ? adminClient
            .from("orders")
            .select("user_id, total_price, created_at, status")
            .in("user_id", ownerIds)
        : Promise.resolve({ data: [] }),
    ]);

    const itemCounts: Record<string, number> = {};
    for (const row of itemsRes.data || []) {
      itemCounts[row.user_id] = (itemCounts[row.user_id] || 0) + 1;
    }

    interface OwnerOrderStats {
      totalOrders: number;
      totalRevenue: number;
      todayOrders: number;
      todayRevenue: number;
      lastOrderAt: string | null;
    }

    const orderStatsByOwner: Record<string, OwnerOrderStats> = {};
    for (const row of (ordersRes.data || []) as Array<Record<string, any>>) {
      const uid = row.user_id;
      if (!uid) continue;
      if (String(row.status || "").toLowerCase() === "cancelled") continue;

      if (!orderStatsByOwner[uid]) {
        orderStatsByOwner[uid] = {
          totalOrders: 0,
          totalRevenue: 0,
          todayOrders: 0,
          todayRevenue: 0,
          lastOrderAt: null,
        };
      }

      const bucket = orderStatsByOwner[uid];
      const price = Number(row.total_price || 0);
      bucket.totalOrders += 1;
      bucket.totalRevenue += Number.isFinite(price) ? price : 0;

      if (row.created_at) {
        const createdIso = String(row.created_at);
        if (!bucket.lastOrderAt || createdIso > bucket.lastOrderAt) {
          bucket.lastOrderAt = createdIso;
        }
        if (getDateKeyInCairo(createdIso) === todayCairoKey) {
          bucket.todayOrders += 1;
          bucket.todayRevenue += Number.isFinite(price) ? price : 0;
        }
      }
    }

    await Promise.all(
      restaurants.map(async (r: any) => {
        const stats = orderStatsByOwner[r.user_id];
        r.items_count = itemCounts[r.user_id] || 0;
        r.orders_count = stats?.totalOrders || 0;
        r.total_revenue = Math.round(stats?.totalRevenue || 0);
        r.today_orders_count = stats?.todayOrders || 0;
        r.today_revenue = Math.round(stats?.todayRevenue || 0);
        r.last_order_at = stats?.lastOrderAt || null;

        if (!r.email && r.user_id) {
          try {
            const { data: authUser } =
              await adminClient.auth.admin.getUserById(r.user_id);
            if (authUser?.user?.email) {
              r.email = authUser.user.email;
            }
          } catch {
            // Ignore missing auth email lookup
          }
        }
      }),
    );

    return restaurants;
  } catch (error: any) {
    console.error("Platform fetch restaurants error:", error);
    throw createError({
      statusCode: error.statusCode || 500,
      message: error.message || "Failed to fetch restaurants",
    });
  }
});
