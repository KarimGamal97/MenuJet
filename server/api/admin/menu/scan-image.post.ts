import { requireRestaurantManager } from "../../../utils/auth";
import { checkRateLimit } from "../../../utils/rateLimit";
import { parseMenuScanUpload } from "../../../utils/menuScan";
import {
  extractMenuFromImages,
  normalizeCategoryKey,
  normalizeItemKey,
} from "../../../utils/gemini";

const MAX_FILES = 3;
const SCAN_WINDOW_MS = 5 * 60 * 1000;
const MAX_SCANS_PER_WINDOW = 6;

export default defineEventHandler(async (event) => {
  const { adminClient, effectiveOwnerId } = await requireRestaurantManager(event);
  if (!import.meta.dev) {
    const limitResult = checkRateLimit(
      `admin-menu-scan:${effectiveOwnerId}`,
      MAX_SCANS_PER_WINDOW,
      SCAN_WINDOW_MS,
    );
    if (!limitResult.allowed) {
      throw createError({
        statusCode: 429,
        message: "تم تجاوز الحد المسموح لقراءة الصور مؤقتاً",
        data: { retryAfterSec: limitResult.retryAfterSec },
      });
    }
  }

  const { images, existingCategories: incomingCategories } =
    await parseMenuScanUpload(event, {
      maxFiles: MAX_FILES,
      tooManyFilesMessage: `الحد الأقصى للرفع في المرة الواحدة هو ${MAX_FILES} صور`,
      tooLargeMessage:
        "حجم الصور المختارة كبير جداً، يرجى رفع صورة أو صورتين في المرة الواحدة",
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

  const mergedCategories = Array.from(
    new Set([...existingCategories, ...incomingCategories]),
  );

  const existingCatMap = new Map<string, string>();
  for (const cat of mergedCategories) {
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

  const extracted = await extractMenuFromImages(images, mergedCategories);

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
