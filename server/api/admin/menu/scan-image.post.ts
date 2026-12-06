import { requireRestaurantManager } from "../../../utils/auth";
import {
  extractMenuFromImages,
  normalizeCategoryKey,
  normalizeItemKey,
} from "../../../utils/gemini";

const ALLOWED_MIME_TYPES = new Set([
  "image/jpeg",
  "image/jpg",
  "image/png",
  "image/webp",
]);

const MAX_FILES = 3;
const MAX_FILE_BYTES = 4 * 1024 * 1024;
const MAX_TOTAL_BYTES = Math.round(4.2 * 1024 * 1024);
const SCAN_WINDOW_MS = 10 * 60 * 1000;
const MAX_SCANS_PER_WINDOW = 6;

const scanRateTracker = new Map<string, number[]>();

function checkScanRateLimit(ownerId: string) {
  const now = Date.now();
  const recent = (scanRateTracker.get(ownerId) || []).filter(
    (ts) => now - ts < SCAN_WINDOW_MS,
  );
  if (recent.length >= MAX_SCANS_PER_WINDOW) {
    throw createError({
      statusCode: 429,
      message: "تم تجاوز الحد المسموح لقراءة الصور مؤقتاً، يرجى المحاولة بعد دقائق",
    });
  }
  recent.push(now);
  scanRateTracker.set(ownerId, recent);
}

export default defineEventHandler(async (event) => {
  const { adminClient, effectiveOwnerId } = await requireRestaurantManager(event);
  checkScanRateLimit(effectiveOwnerId);

  const form = await readMultipartFormData(event);
  const fileParts = (form || []).filter(
    (part) =>
      (part.name === "files" || part.name === "file") &&
      part.data &&
      part.data.length > 0,
  );

  if (fileParts.length === 0) {
    throw createError({
      statusCode: 400,
      message: "يرجى رفع صورة واحدة على الأقل للمنيو",
    });
  }

  if (fileParts.length > MAX_FILES) {
    throw createError({
      statusCode: 400,
      message: `الحد الأقصى للرفع في المرة الواحدة هو ${MAX_FILES} صور`,
    });
  }

  let totalBytes = 0;
  const images = fileParts.map((part) => {
    totalBytes += part.data.length;
    if (part.data.length > MAX_FILE_BYTES || totalBytes > MAX_TOTAL_BYTES) {
      throw createError({
        statusCode: 413,
        message: "حجم الصور المختارة كبير جداً، يرجى رفع صورة أو صورتين في المرة الواحدة",
      });
    }
    const rawType = String(part.type || "image/jpeg").toLowerCase();
    const mimeType = rawType === "image/jpg" ? "image/jpeg" : rawType;
    if (!ALLOWED_MIME_TYPES.has(rawType)) {
      throw createError({
        statusCode: 400,
        message: "صيغة الصورة غير مدعومة (JPG, PNG, WEBP فقط)",
      });
    }
    return {
      mimeType,
      data: Buffer.from(part.data),
    };
  });

  const [profileRes, existingItemsRes] = await Promise.all([
    adminClient
      .from("profiles")
      .select("categories")
      .or(`user_id.eq.${effectiveOwnerId},id.eq.${effectiveOwnerId}`)
      .limit(1)
      .maybeSingle(),
    adminClient
      .from("menu_items")
      .select("name, category")
      .eq("user_id", effectiveOwnerId),
  ]);

  const existingCategories = Array.isArray(profileRes.data?.categories)
    ? profileRes.data.categories.map((c: unknown) => String(c || "").trim()).filter(Boolean)
    : [];

  const existingCatMap = new Map<string, string>();
  for (const cat of existingCategories) {
    const key = normalizeCategoryKey(cat);
    if (key && !existingCatMap.has(key)) {
      existingCatMap.set(key, cat);
    }
  }

  const existingItemNameSet = new Set<string>();
  for (const row of existingItemsRes.data || []) {
    const itemKey = normalizeItemKey(String(row.name || ""));
    if (itemKey) existingItemNameSet.add(itemKey);
  }

  const extracted = await extractMenuFromImages(images, existingCategories);

  const snappedCategories = new Set<string>();
  let duplicateCount = 0;

  const items = extracted.items.map((item) => {
    const catKey = normalizeCategoryKey(item.category);
    let snappedCategory = item.category;
    if (catKey) {
      if (existingCatMap.has(catKey)) {
        snappedCategory = existingCatMap.get(catKey)!;
      } else {
        existingCatMap.set(catKey, item.category);
      }
    }
    snappedCategories.add(snappedCategory);

    const itemKey = normalizeItemKey(item.name);
    const isDuplicate = Boolean(itemKey && existingItemNameSet.has(itemKey));
    if (isDuplicate) duplicateCount += 1;

    return {
      ...item,
      category: snappedCategory,
      isDuplicate,
    };
  });

  return {
    categories: Array.from(snappedCategories),
    items,
    duplicateCount,
  };
});
