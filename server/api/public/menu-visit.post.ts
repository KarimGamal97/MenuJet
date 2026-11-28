import { serverSupabaseServiceRole } from "#supabase/server";

export default defineEventHandler(async (event) => {
  try {
    const body = await readBody<{ slug?: string; source?: string }>(event);
    const slug = String(body?.slug || "").trim();
    if (!slug) {
      return { ok: false };
    }

    const source = body?.source === "qr" ? "qr" : "direct";
    const adminClient = serverSupabaseServiceRole(event);

    const { data: profile, error: profileError } = await adminClient
      .from("profiles")
      .select("user_id, subscription_status, subscription_end_date")
      .eq("slug", slug)
      .maybeSingle();

    if (profileError || !profile?.user_id) {
      return { ok: false };
    }

    const status = String(profile.subscription_status || "").toLowerCase();
    if (status === "expired" || status === "inactive" || status === "cancelled") {
      return { ok: false };
    }

    const { error: insertError } = await adminClient
      .from("menu_visits")
      .insert([{ user_id: profile.user_id, source }]);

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
