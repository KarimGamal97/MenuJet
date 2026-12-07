import { serverSupabaseServiceRole } from "#supabase/server";

export interface PublicClientItem {
  slug: string;
  name: string;
  nameAr: string;
  nameEn: string;
  logo: string;
  itemsCount: number;
}

interface ProfileClientRow {
  user_id: string | null;
  slug: string | null;
  role?: string | null;
  business_name: string | null;
  business_name_ar: string | null;
  business_name_en: string | null;
  logo: string | null;
  show_in_clients?: boolean | null;
  is_demo?: boolean | null;
}

const CACHE_TTL_MS = 5 * 60 * 1000;

let cachedClients: PublicClientItem[] | null = null;
let cachedAt = 0;
let cachedVersion = 0;

export default defineEventHandler(
  async (event): Promise<{ clients: PublicClientItem[] }> => {
    setHeader(
      event,
      "Cache-Control",
      "public, s-maxage=300, stale-while-revalidate=600",
    );

    const now = Date.now();
    const version = getPublicDataVersion();
    if (
      cachedClients &&
      cachedVersion === version &&
      now - cachedAt < CACHE_TTL_MS
    ) {
      return { clients: cachedClients };
    }

    try {
      const adminClient = serverSupabaseServiceRole(event);

      const { data: profiles, error } = await adminClient
        .from("profiles")
        .select(
          "user_id, slug, role, business_name, business_name_ar, business_name_en, logo, show_in_clients, is_demo",
        )
        .is("owner_id", null)
        .eq("show_in_clients", true)
        .not("slug", "is", null)
        .not("logo", "is", null)
        .order("created_at", { ascending: true });

      if (error) {
        if (error.message?.includes("column") || (error as { code?: string }).code === "PGRST204") {
          console.warn("show_in_clients / is_demo columns not yet migrated on profiles.");
          return { clients: [] };
        }
        throw error;
      }

      const seenSlugs = new Set<string>();
      const rawClients: Array<{
        userId: string;
        slug: string;
        name: string;
        nameAr: string;
        nameEn: string;
        logo: string;
      }> = [];

      for (const row of (profiles || []) as ProfileClientRow[]) {
        if (row.role === "super_admin" || !row.show_in_clients || row.is_demo) continue;
        const slug = String(row.slug || "").trim();
        const logo = String(row.logo || "").trim();
        const userId = String(row.user_id || "").trim();
        if (!slug || !logo || seenSlugs.has(slug)) {
          continue;
        }

        const name = String(row.business_name || "").trim();
        const nameAr = String(row.business_name_ar || "").trim();
        const nameEn = String(row.business_name_en || "").trim();
        const fallbackName = name || nameAr || nameEn || slug;

        seenSlugs.add(slug);
        rawClients.push({
          userId,
          slug,
          name: fallbackName,
          nameAr: nameAr || fallbackName,
          nameEn: nameEn || fallbackName,
          logo,
        });
      }

      const ownerIds = rawClients.map((c) => c.userId).filter(Boolean);
      const itemCounts: Record<string, number> = {};
      if (ownerIds.length > 0) {
        const { data: menuRows } = await adminClient
          .from("menu_items")
          .select("user_id")
          .in("user_id", ownerIds);

        for (const r of menuRows || []) {
          const uid = String(r.user_id || "");
          if (uid) itemCounts[uid] = (itemCounts[uid] || 0) + 1;
        }
      }

      const featuredClients: PublicClientItem[] = rawClients.map((c) => ({
        slug: c.slug,
        name: c.name,
        nameAr: c.nameAr,
        nameEn: c.nameEn,
        logo: c.logo,
        itemsCount: c.userId ? itemCounts[c.userId] || 0 : 0,
      }));

      cachedClients = featuredClients;
      cachedAt = now;
      cachedVersion = version;

      return { clients: featuredClients };
    } catch (err) {
      console.error("Failed to fetch public clients:", err);
      return { clients: cachedClients || [] };
    }
  },
);
