import { requireRestaurantManager } from "../../../utils/auth";
import { checkRateLimit } from "../../../utils/rateLimit";
import { buildSearchKeywords } from "../../../utils/food-dict";
import {
  pickAndUploadPixabayImage,
  PixabayRateLimitError,
} from "../../../utils/pixabay";

interface AutoFillBody {
  limit?: number;
  usedPixabayIds?: number[];
  skipIds?: Array<string | number>;
}

const RATE_LIMIT_MAX = 35;
const RATE_LIMIT_WINDOW_MS = 15 * 60 * 1000;

export default defineEventHandler(async (event) => {
  const { adminClient, effectiveOwnerId } = await requireRestaurantManager(event);

  const limitResult = checkRateLimit(
    `owner-auto-fill:${effectiveOwnerId}`,
    RATE_LIMIT_MAX,
    RATE_LIMIT_WINDOW_MS,
  );
  if (!limitResult.allowed) {
    throw createError({
      statusCode: 429,
      message: "تم تجاوز الحد المسموح لتعبئة الصور مؤقتاً، يرجى المحاولة بعد دقائق",
    });
  }

  const cfg = useRuntimeConfig();
  if (!String(cfg.pixabayApiKey || "").trim()) {
    return {
      updatedCount: 0,
      processedIds: [] as string[],
      remainingCount: 0,
      done: true,
      rateLimited: false,
      skippedReason: "unconfigured",
      usedPixabayIds: [] as number[],
    };
  }

  const body = (await readBody<AutoFillBody>(event)) || {};
  const chunkLimit = Math.min(Math.max(Number(body.limit || 5), 1), 5);
  const used = new Set<number>(
    Array.isArray(body.usedPixabayIds)
      ? body.usedPixabayIds.map(Number).filter((n) => Number.isFinite(n))
      : [],
  );
  const skipSet = new Set<string>(
    Array.isArray(body.skipIds) ? body.skipIds.map((id) => String(id)) : [],
  );

  const bucket = String(cfg.menujetBucket || "menu-images");

  const { data: rows, error } = await adminClient
    .from("menu_items")
    .select("id, name, category, image")
    .eq("user_id", effectiveOwnerId)
    .or("image.is.null,image.eq.")
    .order("sort_order", { ascending: true })
    .order("id", { ascending: true })
    .limit(160);

  if (error) {
    throw createError({
      statusCode: 500,
      message: "تعذر قراءة الأصناف لإضافة الصور",
    });
  }

  const pendingRows = (rows || []).filter(
    (row) => !skipSet.has(String(row.id)),
  );

  const processedIds: string[] = [];
  let updatedCount = 0;
  let rateLimited = false;

  for (const row of pendingRows) {
    if (processedIds.length >= chunkLimit || rateLimited) break;

    const rowId = String(row.id);
    const { keywords } = buildSearchKeywords(
      String(row.name || ""),
      String(row.category || ""),
    );

    try {
      const result = await pickAndUploadPixabayImage({
        keywords,
        usedPixabayIds: used,
        storageClient: adminClient,
        bucket,
        buildStoragePath: (ext) => `items/${effectiveOwnerId}-${rowId}.${ext}`,
      });

      if (!result.ok) {
        processedIds.push(rowId);
        continue;
      }

      const updateRes = await adminClient
        .from("menu_items")
        .update({ image: result.url })
        .eq("id", row.id)
        .eq("user_id", effectiveOwnerId);

      if (!updateRes.error) {
        updatedCount += 1;
      }
      processedIds.push(rowId);
    } catch (err: unknown) {
      if (err instanceof PixabayRateLimitError) {
        rateLimited = true;
        break;
      }
      processedIds.push(rowId);
    }
  }

  const remainingCount = Math.max(0, pendingRows.length - processedIds.length);
  const done = !rateLimited && remainingCount === 0;

  return {
    updatedCount,
    processedIds,
    remainingCount,
    done,
    rateLimited,
    usedPixabayIds: [...used],
  };
});
