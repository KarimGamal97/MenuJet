import { canonicalPhoneDigits } from "./phone";

export interface SignupTelegramNotification {
  businessName: string;
  ownerName: string;
  whatsappNumber: string;
  businessType?: string;
  slug?: string | null;
  registeredAtIso?: string;
}

function escapeTelegramHtml(raw: string): string {
  return String(raw || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}

function formatCairoTimestamp(iso?: string): string {
  const date = iso ? new Date(iso) : new Date();
  try {
    return new Intl.DateTimeFormat("ar-EG", {
      timeZone: "Africa/Cairo",
      year: "numeric",
      month: "short",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    }).format(date);
  } catch {
    return date.toISOString();
  }
}

function buildWaLinkFromDigits(phone: string): string {
  const canonical = canonicalPhoneDigits(phone);
  if (!canonical) return "";
  if (/^01[0125]\d{8}$/.test(canonical)) {
    return `https://wa.me/2${canonical}`;
  }
  return `https://wa.me/${canonical.replace(/\D/g, "")}`;
}

/**
 * Sends a server-side Telegram alert on new restaurant registration.
 * Never throws so notification errors cannot interrupt user signup.
 */
export async function sendSignupTelegramAlert(
  payload: SignupTelegramNotification,
): Promise<boolean> {
  try {
    const cfg = useRuntimeConfig();
    const botToken = String(
      cfg.telegramBotToken || process.env.TELEGRAM_BOT_TOKEN || "",
    ).trim();
    const chatId = String(
      cfg.telegramChatId || process.env.TELEGRAM_CHAT_ID || "",
    ).trim();

    if (!botToken || !chatId) {
      return false;
    }

    const timeLabel = formatCairoTimestamp(payload.registeredAtIso);
    const waLink = buildWaLinkFromDigits(payload.whatsappNumber);
    const phoneEscaped = escapeTelegramHtml(payload.whatsappNumber);
    const phoneDisplay = waLink
      ? `<a href="${waLink}">${phoneEscaped}</a>`
      : phoneEscaped;

    const activityLabel =
      payload.businessType === "services" ? "خدمات" : "منتجات / مطعم";

    const lines = [
      "<b>تسجيل نشاط جديد على MenuJet</b>",
      "",
      `<b>النشاط:</b> ${escapeTelegramHtml(payload.businessName)}`,
      `<b>المسؤول:</b> ${escapeTelegramHtml(payload.ownerName)}`,
      `<b>النوع:</b> ${escapeTelegramHtml(activityLabel)}`,
      `<b>الموبايل:</b> ${phoneDisplay}`,
      `<b>الوقت:</b> ${escapeTelegramHtml(timeLabel)}`,
    ];

    if (payload.slug) {
      const cleanSlug = String(payload.slug).trim().replace(/^\/+/, "");
      const menuUrl = `https://getmenujet.com/menu/${encodeURIComponent(cleanSlug)}`;
      lines.push(`<b>المنيو:</b> <a href="${menuUrl}">/${escapeTelegramHtml(cleanSlug)}</a>`);
    }

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 4500);

    try {
      const res = await fetch(
        `https://api.telegram.org/bot${botToken}/sendMessage`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            chat_id: chatId,
            text: lines.join("\n"),
            parse_mode: "HTML",
            disable_web_page_preview: true,
          }),
          signal: controller.signal,
        },
      );
      if (!res.ok) {
        console.warn("Telegram notification returned non-OK:", res.status);
        return false;
      }
      return true;
    } finally {
      clearTimeout(timer);
    }
  } catch (err) {
    console.warn("Telegram signup notification failed (non-blocking):", err);
    return false;
  }
}
