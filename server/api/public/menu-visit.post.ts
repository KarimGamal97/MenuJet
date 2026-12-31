import { serverSupabaseServiceRole } from "#supabase/server";

interface CachedSlugProfile {
  userId: string;
  active: boolean;
  fetchedAt: number;
}

const PROFILE_CACHE_TTL_MS = 5 * 60_000;
const MAX_CACHE_ENTRIES = 200;

const slugProfileCache = new Map<string, CachedSlugProfile>();

function setSlugProfileCache(key: string, entry: CachedSlugProfile): void {
  if (slugProfileCache.has(key)) {
    slugProfileCache.delete(key);
  } else if (slugProfileCache.size >= MAX_CACHE_ENTRIES) {
    const oldestKey = slugProfileCache.keys().next().value;
    if (oldestKey !== undefined) {
      slugProfileCache.delete(oldestKey);
    }
  }
  slugProfileCache.set(key, entry);
}

export default defineEventHandler(async (event) => {
  try {
    const body = await readBody<{ slug?: string; source?: string }>(event);
    const slug = String(body?.slug || "").trim();
    if (!slug) {
      return { ok: false };
    }

    const source = body?.source === "qr" ? "qr" : "direct";
    const adminClient = serverSupabaseServiceRole(event);
    const slugKey = slug.toLowerCase();

    let resolved = slugProfileCache.get(slugKey);
    if (!resolved || Date.now() - resolved.fetchedAt >= PROFILE_CACHE_TTL_MS) {
      const { data: profile, error: profileError } = await adminClient
        .from("profiles")
        .select("user_id, subscription_status, subscription_end_date")
        .eq("slug", slugKey)
        .maybeSingle();

      if (profileError || !profile?.user_id) {
        return { ok: false };
      }

      const status = String(profile.subscription_status || "").toLowerCase();
      const active =
        status !== "expired" && status !== "inactive" && status !== "cancelled";

      resolved = {
        userId: String(profile.user_id),
        active,
        fetchedAt: Date.now(),
      };
      setSlugProfileCache(slugKey, resolved);
    }

    if (!resolved.active) {
      return { ok: false };
    }

    const { error: insertError } = await adminClient
      .from("menu_visits")
      .insert([{ user_id: resolved.userId, source }]);

    if (insertError) {
      const code = (insertError as { code?: string }).code;
      if (code === "42P01" || insertError.message?.includes("relation")) {
        return { ok: false, skipped: "unmigrated" };
      }
      console.warn("Menu visit insert failed:", insertError.message);
      return { ok: false };
    }

    return { ok: true };
  } catch (err) {
    console.warn("Menu visit tracking error:", err);
    return { ok: false };
  }
});
