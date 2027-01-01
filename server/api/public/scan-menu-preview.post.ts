import { checkRateLimit } from "../../utils/rateLimit";
import { extractMenuFromImages } from "../../utils/gemini";
import { parseMenuScanUpload } from "../../utils/menuScan";

const MAX_FILES = 2;
const MAX_PREVIEW_ITEMS = 120;
const RATE_LIMIT_MAX = 6;
const RATE_LIMIT_WINDOW_MS = 5 * 60 * 1000;

export default defineEventHandler(async (event) => {
  if (!import.meta.dev) {
    const clientIp =
      getRequestIP(event, { xForwardedFor: true }) ||
      event.node.req.headers["x-real-ip"]?.toString() ||
      event.node.req.socket.remoteAddress ||
      "unknown";

    const limitResult = checkRateLimit(
      `public-menu-scan:${clientIp}`,
      RATE_LIMIT_MAX,
      RATE_LIMIT_WINDOW_MS,
    );
    if (!limitResult.allowed) {
      throw createError({
        statusCode: 429,
        message: "تم تجاوز الحد المسموح لقراءة الصور مؤقتاً",
        data: { retryAfterSec: limitResult.retryAfterSec },
      });
    }
  }

  const { images, existingCategories } = await parseMenuScanUpload(event, {
    maxFiles: MAX_FILES,
    tooManyFilesMessage: "يرجى رفع صورة واحدة في كل مرة لقراءة أسرع وأدق",
    tooLargeMessage: "حجم الصورة كبير جداً، يرجى اختيار صورة بحجم أصغر",
  });

  const extracted = await extractMenuFromImages(images, existingCategories);
  const items = extracted.items.slice(0, MAX_PREVIEW_ITEMS);
  const categories = Array.from(
    new Set(items.map((item) => item.category).filter(Boolean)),
  );

  return {
    categories,
    items,
  };
});
