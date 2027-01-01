import { serverSupabaseServiceRole } from "#supabase/server";
import {
  buildTechnicalPhoneEmail,
  canonicalPhoneDigits,
  getPhoneSuffixPattern,
  normalizePhoneDigits,
  phonesMatch,
} from "../../utils/phone";
import {
  validateSignupEmail,
  validateSignupLabel,
  validateSignupPhone,
} from "../../../app/utils/signupValidation";
import { checkRateLimit } from "../../utils/rateLimit";
import { sendSignupTelegramAlert } from "../../utils/telegram";
import { sanitizeIncomingMenuItems } from "../../utils/gemini";

interface IncomingScannedItem {
  name?: unknown;
  category?: unknown;
  price?: unknown;
  prices?: unknown;
  description?: unknown;
  available?: unknown;
}

interface SignupBody {
  ownerName?: string;
  businessName?: string;
  whatsappNumber?: string;
  primaryColor?: string;
  categories?: string[];
  businessType?: string;
  whatsappOrderingEnabled?: boolean;
  email?: string;
  password?: string;
  website?: string;
  scannedItems?: IncomingScannedItem[];
  autoFillImages?: boolean;
}

const MAX_SIGNUP_SCANNED_ITEMS = 150;

const SIGNUP_RATE_LIMIT_MAX = 5;
const SIGNUP_RATE_LIMIT_WINDOW_MS = 15 * 60 * 1000;

export default defineEventHandler(async (event) => {
  try {
    const clientIp =
      getRequestIP(event, { xForwardedFor: true }) || "unknown";
    const limitResult = checkRateLimit(
      `signup:${clientIp}`,
      SIGNUP_RATE_LIMIT_MAX,
      SIGNUP_RATE_LIMIT_WINDOW_MS,
    );
    if (!limitResult.allowed) {
      throw createError({
        statusCode: 429,
        message: "تم إرسال محاولات تسجيل كثيرة، يرجى المحاولة بعد قليل",
      });
    }

    const body = (await readBody<SignupBody>(event)) || {};

    // Reject automated bots that fill the hidden honeypot input
    if (String(body.website || "").trim()) {
      throw createError({
        statusCode: 400,
        message: "تعذر إتمام التسجيل، يرجى المحاولة يدوياً",
      });
    }

    const ownerName = String(body.ownerName || "").trim().replace(/\s+/g, " ");
    const businessName = String(body.businessName || "").trim().replace(/\s+/g, " ");
    const rawWhatsappInput = normalizePhoneDigits(String(body.whatsappNumber || ""));
    const whatsappNumber = canonicalPhoneDigits(rawWhatsappInput);
    const rawEmail = String(body.email || "").trim().toLowerCase();
    const password = String(body.password || "");
    const rawPrimaryColor = String(body.primaryColor || "#ea580c").trim().toLowerCase();
    const primaryColor = /^#[0-9a-f]{6}$/.test(rawPrimaryColor)
      ? rawPrimaryColor
      : /^#[0-9a-f]{3}$/.test(rawPrimaryColor)
        ? `#${rawPrimaryColor[1]}${rawPrimaryColor[1]}${rawPrimaryColor[2]}${rawPrimaryColor[2]}${rawPrimaryColor[3]}${rawPrimaryColor[3]}`
        : "#ea580c";
    const scannedItems = sanitizeIncomingMenuItems(body.scannedItems, {
      maxItems: MAX_SIGNUP_SCANNED_ITEMS,
      dedupe: true,
    });
    const scannedCategories = Array.from(
      new Set(scannedItems.map((item) => item.category).filter(Boolean)),
    );
    const categories =
      scannedCategories.length > 0
        ? scannedCategories
        : Array.isArray(body.categories)
          ? body.categories
          : [];
    const autoFillImagesRequested = Boolean(body.autoFillImages);
    const businessType =
      body.businessType === "services" ? "services" : "products";
    const whatsappOrderingEnabled =
      typeof body.whatsappOrderingEnabled === "boolean"
        ? body.whatsappOrderingEnabled
        : true;

    const ownerErr = validateSignupLabel(ownerName);
    if (ownerErr) {
      throw createError({
        statusCode: 400,
        message:
          ownerErr === "required"
            ? "اسم صاحب المشروع مطلوب"
            : "يرجى إدخال اسم حقيقي لصاحب المشروع",
      });
    }

    const businessErr = validateSignupLabel(businessName);
    if (businessErr) {
      throw createError({
        statusCode: 400,
        message:
          businessErr === "required"
            ? "اسم المشروع مطلوب"
            : "يرجى إدخال اسم حقيقي للمشروع",
      });
    }

    const phoneErr = validateSignupPhone(rawWhatsappInput);
    if (phoneErr) {
      throw createError({
        statusCode: 400,
        message:
          phoneErr === "fake"
            ? "يرجى إدخال رقم هاتف / واتساب حقيقي وليس رقماً تجريبياً"
            : "يرجى إدخال رقم هاتف / واتساب صحيح",
      });
    }

    const emailErr = validateSignupEmail(rawEmail);
    if (emailErr) {
      throw createError({
        statusCode: 400,
        message:
          emailErr === "disposable"
            ? "يرجى إدخال بريد إلكتروني حقيقي (أو ترك الخانة فارغة)"
            : "البريد الإلكتروني غير صالح",
      });
    }

    if (password.length < 6) {
      throw createError({
        statusCode: 400,
        message: "كلمة المرور يجب أن تكون 6 أحرف على الأقل",
      });
    }

    const adminClient = serverSupabaseServiceRole(event);
    const suffix = getPhoneSuffixPattern(whatsappNumber);

    // Ensure phone is not already registered to another restaurant owner
    if (suffix) {
      const { data: matchingOwners, error: lookupError } = await adminClient
        .from("profiles")
        .select("id, whatsapp_number")
        .is("owner_id", null)
        .ilike("whatsapp_number", `%${suffix}`)
        .limit(10);

      if (lookupError) throw lookupError;

      const duplicate = (matchingOwners || []).some((row) =>
        phonesMatch(row.whatsapp_number, whatsappNumber),
      );
      if (duplicate) {
        throw createError({
          statusCode: 409,
          message: "رقم الهاتف مسجل بالفعل لحساب آخر",
        });
      }
    }

    const authEmail = rawEmail || buildTechnicalPhoneEmail(whatsappNumber);

    const { data: created, error: authError } =
      await adminClient.auth.admin.createUser({
        email: authEmail,
        password,
        email_confirm: true,
        user_metadata: {
          full_name: ownerName,
          business_name: businessName,
          whatsapp_number: whatsappNumber,
          primary_color: primaryColor,
          categories,
          business_type: businessType,
          whatsapp_ordering_enabled: whatsappOrderingEnabled,
          phone_canonical: canonicalPhoneDigits(whatsappNumber),
        },
      });

    if (authError) {
      const msg = authError.message || "";
      if (
        msg.includes("already registered") ||
        msg.includes("already been registered")
      ) {
        throw createError({
          statusCode: 409,
          message: rawEmail
            ? "هذا البريد الإلكتروني مسجل بالفعل"
            : "رقم الهاتف مسجل بالفعل لحساب آخر",
        });
      }
      throw createError({
        statusCode: 400,
        message: msg || "تعذر إنشاء الحساب",
      });
    }

    const userId = created?.user?.id;
    if (!userId) {
      throw createError({
        statusCode: 500,
        message: "فشل إنشاء حساب المستخدم",
      });
    }

    const trialEndDateIso = new Date(
      Date.now() + 14 * 24 * 60 * 60 * 1000,
    ).toISOString();

    const profileUpdates: Record<string, any> = {
      full_name: ownerName,
      business_name: businessName,
      business_name_ar: businessName,
      whatsapp_number: whatsappNumber,
      primary_color: primaryColor,
      categories,
      business_type: businessType,
      whatsapp_ordering_enabled: whatsappOrderingEnabled,
      plan_id: "free",
      subscription_status: "trial",
      subscription_end_date: trialEndDateIso,
    };

    if (rawEmail) {
      profileUpdates.email = rawEmail;
    }

    const { data: existingProfile } = await adminClient
      .from("profiles")
      .select("id")
      .or(`user_id.eq.${userId},id.eq.${userId}`)
      .maybeSingle();

    const isMissingColumnError = (err: any) =>
      Boolean(
        err &&
          (err.message?.includes("column") || err.code === "PGRST204"),
      );

    let createdSlug: string | null = null;
    let profileId: string | null = existingProfile?.id || null;

    if (existingProfile?.id) {
      let { data: updatedProf, error: updateError } = await adminClient
        .from("profiles")
        .update(profileUpdates)
        .eq("id", existingProfile.id)
        .select("id, slug")
        .maybeSingle();

      if (isMissingColumnError(updateError)) {
        const fallbackUpdates = { ...profileUpdates };
        delete fallbackUpdates.business_type;
        const retryRes = await adminClient
          .from("profiles")
          .update(fallbackUpdates)
          .eq("id", existingProfile.id)
          .select("id, slug")
          .maybeSingle();
        updatedProf = retryRes.data;
        updateError = retryRes.error;
      }

      if (updateError) {
        await adminClient.auth.admin.deleteUser(userId);
        throw updateError;
      }
      createdSlug = updatedProf?.slug || null;
      profileId = updatedProf?.id || existingProfile.id;
    } else {
      let { data: insertedProf, error: insertError } = await adminClient
        .from("profiles")
        .insert({
          id: userId,
          user_id: userId,
          role: "admin",
          email: rawEmail || null,
          ...profileUpdates,
        })
        .select("id, slug")
        .maybeSingle();

      if (isMissingColumnError(insertError)) {
        const fallbackUpdates = { ...profileUpdates };
        delete fallbackUpdates.business_type;
        const retryRes = await adminClient
          .from("profiles")
          .insert({
            id: userId,
            user_id: userId,
            role: "admin",
            email: rawEmail || null,
            ...fallbackUpdates,
          })
          .select("id, slug")
          .maybeSingle();
        insertedProf = retryRes.data;
        insertError = retryRes.error;
      }

      if (insertError) {
        await adminClient.auth.admin.deleteUser(userId);
        throw insertError;
      }
      createdSlug = insertedProf?.slug || null;
      profileId = insertedProf?.id || userId;
    }

    let insertedItemsCount = 0;
    if (scannedItems.length > 0) {
      try {
        const rowsToInsert = scannedItems.map((item, idx) => ({
          user_id: userId,
          restaurant_id: profileId || null,
          name: item.name,
          category: item.category,
          price: item.price,
          prices: item.prices,
          description: item.description,
          available: item.available,
          extras: [],
          sort_order: idx,
        }));
        const { error: itemsErr } = await adminClient
          .from("menu_items")
          .insert(rowsToInsert);
        if (!itemsErr) {
          insertedItemsCount = rowsToInsert.length;
        } else {
          console.warn("Signup scanned menu_items insert failed:", itemsErr.message);
        }
      } catch (err) {
        console.warn("Signup scanned menu_items insert exception:", err);
      }
    }

    // Send non-blocking server-side Telegram alert to platform owner
    await sendSignupTelegramAlert({
      businessName,
      ownerName,
      whatsappNumber,
      businessType,
      slug: createdSlug,
      registeredAtIso: new Date().toISOString(),
    });

    return {
      success: true,
      loginIdentifier: rawEmail || whatsappNumber,
      insertedItemsCount,
      autoFillImages: Boolean(autoFillImagesRequested && insertedItemsCount > 0),
    };
  } catch (error: any) {
    console.error("Signup API error:", error);
    throw createError({
      statusCode: error.statusCode || 500,
      message: error.message || "حدث خطأ أثناء إنشاء الحساب",
    });
  }
});
