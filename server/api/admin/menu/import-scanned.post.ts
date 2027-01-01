import { requireRestaurantManager } from "../../../utils/auth";
import {
  normalizeCategoryKey,
  normalizeItemKey,
  sanitizeIncomingMenuItems,
} from "../../../utils/gemini";

interface IncomingItem {
  name?: unknown;
  category?: unknown;
  price?: unknown;
  prices?: unknown;
  description?: unknown;
  available?: unknown;
}

export default defineEventHandler(async (event) => {
  const { adminClient, effectiveOwnerId } = await requireRestaurantManager(event);
  const body = (await readBody<{ items?: IncomingItem[] }>(event)) || {};
  const rawItems = Array.isArray(body.items) ? body.items : [];

  const cleanItems = sanitizeIncomingMenuItems(rawItems, { dedupe: false }).map(
    (item) => ({
      user_id: effectiveOwnerId,
      ...item,
    }),
  );

  if (cleanItems.length === 0) {
    throw createError({
      statusCode: 400,
      message: "يرجى تحديد صنف واحد صحيح على الأقل للحفظ",
    });
  }

  const [profileRes, existingItemsRes] = await Promise.all([
    adminClient
      .from("profiles")
      .select("id, user_id, categories, max_items, plan_id")
      .or(`user_id.eq.${effectiveOwnerId},id.eq.${effectiveOwnerId}`)
      .limit(1)
      .single(),
    adminClient
      .from("menu_items")
      .select("name")
      .eq("user_id", effectiveOwnerId),
  ]);

  if (profileRes.error || !profileRes.data) {
    throw createError({
      statusCode: 404,
      message: "تعذر العثور على بيانات المتجر",
    });
  }

  if (existingItemsRes.error) {
    throw createError({
      statusCode: 500,
      message: "تعذر التحقق من الأصناف الحالية",
    });
  }

  const ownerProfile = profileRes.data;
  const existingRows = existingItemsRes.data || [];
  const currentTotal = existingRows.length;

  const existingCategories = Array.isArray(ownerProfile.categories)
    ? ownerProfile.categories.map((c: unknown) => String(c || "").trim()).filter(Boolean)
    : [];

  const categoryKeyMap = new Map<string, string>();
  for (const cat of existingCategories) {
    const key = normalizeCategoryKey(cat);
    if (key && !categoryKeyMap.has(key)) {
      categoryKeyMap.set(key, cat);
    }
  }

  const existingItemNameSet = new Set<string>();
  for (const row of existingRows) {
    const itemKey = normalizeItemKey(String(row.name || ""));
    if (itemKey) existingItemNameSet.add(itemKey);
  }

  const itemsToInsert: typeof cleanItems = [];
  let skippedCount = 0;

  for (const item of cleanItems) {
    const itemKey = normalizeItemKey(item.name);
    if (itemKey && existingItemNameSet.has(itemKey)) {
      skippedCount += 1;
      continue;
    }

    const catKey = normalizeCategoryKey(item.category);
    let resolvedCategory = item.category;
    if (catKey) {
      if (categoryKeyMap.has(catKey)) {
        resolvedCategory = categoryKeyMap.get(catKey)!;
      } else {
        categoryKeyMap.set(catKey, item.category);
      }
    }

    if (itemKey) existingItemNameSet.add(itemKey);
    itemsToInsert.push({
      ...item,
      category: resolvedCategory,
    });
  }

  if (itemsToInsert.length === 0) {
    return {
      insertedCount: 0,
      skippedCount,
      categories: existingCategories,
    };
  }

  const customMax = ownerProfile.max_items;
  const planId = String(ownerProfile.plan_id || "free").toLowerCase();
  const maxItems =
    typeof customMax === "number" &&
    customMax !== 20 &&
    !(planId === "pro" && customMax === 130)
      ? customMax
      : planId === "basic"
        ? 100
        : planId === "pro"
          ? 200
          : 130;

  if (maxItems !== -1) {
    const remaining = Math.max(0, maxItems - currentTotal);
    if (currentTotal + itemsToInsert.length > maxItems) {
      throw createError({
        statusCode: 400,
        message: `العدد يتجاوز حد الباقة (${maxItems} صنف). المتاح حالياً: ${remaining} صنف فقط`,
      });
    }
  }

  const mergedCategories = [...existingCategories];
  const mergedCatKeys = new Set(
    existingCategories.map((c: string) => normalizeCategoryKey(c)).filter(Boolean),
  );
  for (const item of itemsToInsert) {
    const catKey = normalizeCategoryKey(item.category);
    if (catKey && !mergedCatKeys.has(catKey)) {
      mergedCatKeys.add(catKey);
      mergedCategories.push(item.category);
    }
  }

  const { error: catErr } = await adminClient
    .from("profiles")
    .update({ categories: mergedCategories })
    .eq("id", ownerProfile.id);

  if (catErr) {
    throw createError({
      statusCode: 500,
      message: "فشل تحديث أقسام المتجر: " + catErr.message,
    });
  }

  const { error: insertErr } = await adminClient
    .from("menu_items")
    .insert(itemsToInsert);

  if (insertErr) {
    throw createError({
      statusCode: 500,
      message: "فشل حفظ الأصناف: " + insertErr.message,
    });
  }

  return {
    insertedCount: itemsToInsert.length,
    skippedCount,
    categories: mergedCategories,
  };
});
