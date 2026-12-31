import { serverSupabaseServiceRole } from "#supabase/server";

interface CachedMenuEntry {
  data: Record<string, unknown>;
  fetchedAt: number;
}

const FRESH_TTL_MS = 30_000;
const STALE_TTL_MS = 15 * 60_000;
const MAX_CACHE_ENTRIES = 200;

const menuCache = new Map<string, CachedMenuEntry>();
const inFlight = new Map<string, Promise<Record<string, unknown>>>();

function setMenuCache(key: string, data: Record<string, unknown>): void {
  if (menuCache.has(key)) {
    menuCache.delete(key);
  } else if (menuCache.size >= MAX_CACHE_ENTRIES) {
    const oldestKey = menuCache.keys().next().value;
    if (oldestKey !== undefined) {
      menuCache.delete(oldestKey);
    }
  }
  menuCache.set(key, { data, fetchedAt: Date.now() });
}

export default defineEventHandler(async (event) => {
  const rawSlug = String(getRouterParam(event, "slug") || "");
  let slug = "";
  try {
    slug = decodeURIComponent(rawSlug).trim().toLowerCase();
  } catch {
    slug = rawSlug.trim().toLowerCase();
  }

  if (!slug) {
    throw createError({ statusCode: 400, message: "Missing slug" });
  }

  setHeader(
    event,
    "Cache-Control",
    "public, max-age=0, s-maxage=30, stale-while-revalidate=300",
  );
  setHeader(
    event,
    "Vercel-CDN-Cache-Control",
    "public, s-maxage=30, stale-while-revalidate=300",
  );

  const now = Date.now();
  const cached = menuCache.get(slug);
  if (cached && now - cached.fetchedAt < FRESH_TTL_MS) {
    return cached.data;
  }

  const pendingRequest = inFlight.get(slug);
  if (pendingRequest) {
    return await pendingRequest;
  }

  const fetchPromise = (async (): Promise<Record<string, unknown>> => {
    const adminClient = serverSupabaseServiceRole(event);

    const { data: profile, error: pError } = await adminClient
      .from("profiles")
      .select("*, plans(*)")
      .eq("slug", slug)
      .maybeSingle();

    if (pError) {
      throw pError;
    }

    if (!profile) {
      throw createError({ statusCode: 404, message: "Restaurant not found" });
    }

    const { data: items, error: itemsError } = await adminClient
      .from("menu_items")
      .select("*")
      .eq("user_id", profile.user_id);

    if (itemsError) {
      throw itemsError;
    }

    const payload: Record<string, unknown> = {
      ...profile,
      menu_items: items || [],
    };
    setMenuCache(slug, payload);
    return payload;
  })();

  inFlight.set(slug, fetchPromise);

  try {
    return await fetchPromise;
  } catch (err: unknown) {
    const statusCode = Number(
      (err as { statusCode?: number })?.statusCode || 0,
    );
    if (statusCode === 404) {
      throw err;
    }

    if (cached && Date.now() - cached.fetchedAt < STALE_TTL_MS) {
      console.warn(`Serving stale cached menu for "${slug}" after upstream error.`);
      return cached.data;
    }

    throw createError({
      statusCode: 503,
      message: "Menu temporarily unavailable",
    });
  } finally {
    inFlight.delete(slug);
  }
});
