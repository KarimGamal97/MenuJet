export interface ScannedMenuItem {
  name: string;
  category: string;
  price: number;
  prices: Record<string, number>;
  description: string;
  available: boolean;
  isDuplicate?: boolean;
}

export interface ScannedMenuResult {
  categories: string[];
  items: ScannedMenuItem[];
}

export interface ScanImageInput {
  mimeType: string;
  data: Buffer;
}

const GEMINI_API_BASE =
  "https://generativelanguage.googleapis.com/v1beta/models";
const GEMINI_MODELS = [
  "gemini-3.5-flash-lite",
  "gemini-3.5-flash",
];

const MENU_EXTRACTION_PROMPT = `You are a precise menu digitizer for restaurants, cafes, stores, and service catalogs.
Extract EVERY section/category and EVERY item with its exact price(s) from the uploaded menu image(s).

Rules:
1. Preserve exact original item names and category names (Arabic or English as written on the menu). Keep each item clean without including its price inside the name.
2. Put all prices in the "prices" object as numbers:
   - Single price item: "prices": { "fixed": 25 }, "price": 25
   - Two sizes (e.g. Small / Large or علبة / كبيرة): "prices": { "sm": 10, "lg": 15 }, "price": 10
   - Three sizes (Small / Medium / Large): "prices": { "sm": 20, "md": 30, "lg": 40 }, "price": 20
   - Always set top-level "price" to the smallest positive number in "prices".
3. If an item has "-" or no price listed, set "price": 0, "prices": { "fixed": 0 }, and "available": false. Otherwise set "available": true.
4. Keep "description" short (e.g. ingredients written under the item, or "" if none).
5. Return ONLY valid JSON matching this exact structure:
{
  "categories": ["Category 1", "Category 2"],
  "items": [
    {
      "name": "Item Name",
      "category": "Category 1",
      "price": 25,
      "prices": { "fixed": 25 },
      "description": "",
      "available": true
    }
  ]
}`;

function parsePositivePrice(val: unknown): number | null {
  const num = Number(val);
  if (!Number.isFinite(num) || num < 0) return null;
  return Math.round(num * 100) / 100;
}

export function stripArabicDiacritics(value: string): string {
  return String(value || "")
    .normalize("NFKC")
    .replace(/[\u064B-\u065F\u0670\u0640]/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

export function normalizeItemKey(name: string): string {
  return stripArabicDiacritics(name)
    .replace(/[أإآٱ]/g, "ا")
    .replace(/[ىئ]/g, "ي")
    .replace(/ؤ/g, "و")
    .replace(/ة/g, "ه")
    .replace(/[^\p{L}\p{N}\s]/gu, " ")
    .replace(/\s+/g, " ")
    .trim()
    .toLowerCase();
}

export function normalizeCategoryKey(category: string): string {
  return normalizeItemKey(category)
    .split(" ")
    .map((word) => word.replace(/^ال(?=.{2,})/, ""))
    .filter(Boolean)
    .join(" ");
}

function buildExtractionPrompt(existingCategories?: string[]): string {
  const cleanExisting = (existingCategories || [])
    .map((c) => stripArabicDiacritics(c))
    .filter(Boolean);

  const existingCatsHint =
    cleanExisting.length > 0
      ? `\n6. Existing categories already in this store: ${JSON.stringify(cleanExisting)}. Whenever a scanned section matches one of these (even with/without "الـ" or minor spelling differences like ى vs ي), reuse the EXACT existing category name instead of inventing a duplicate. Do NOT include Arabic diacritics (tashkeel like َ ُ ِ ْ) in names or categories.`
      : `\n6. Do NOT include Arabic diacritics (tashkeel like َ ُ ِ ْ) in item or category names.`;

  return MENU_EXTRACTION_PROMPT + existingCatsHint;
}

export function sanitizeIncomingMenuItems(
  rawItems: unknown,
  options: { maxItems?: number; dedupe?: boolean } = {},
): ScannedMenuItem[] {
  if (!Array.isArray(rawItems) || rawItems.length === 0) return [];
  const maxItems = options.maxItems ?? Number.POSITIVE_INFINITY;
  const dedupe = options.dedupe ?? true;
  const seenKeys = new Set<string>();
  const items: ScannedMenuItem[] = [];

  for (const entry of rawItems) {
    if (items.length >= maxItems) break;
    if (!entry || typeof entry !== "object") continue;
    const row = entry as Record<string, unknown>;
    const name = stripArabicDiacritics(String(row.name || ""));
    if (!name) continue;

    const category = stripArabicDiacritics(String(row.category || "")) || "عام";
    if (dedupe) {
      const dedupeKey = `${normalizeItemKey(name)}|${normalizeCategoryKey(category)}`;
      if (seenKeys.has(dedupeKey)) continue;
      seenKeys.add(dedupeKey);
    }

    const description = stripArabicDiacritics(String(row.description || ""));
    const rawPrices =
      row.prices && typeof row.prices === "object" && !Array.isArray(row.prices)
        ? (row.prices as Record<string, unknown>)
        : {};

    const cleanPrices: Record<string, number> = {};
    for (const [k, v] of Object.entries(rawPrices)) {
      const p = parsePositivePrice(v);
      if (p !== null && p > 0) {
        cleanPrices[k] = p;
      }
    }

    const fallbackPrice = parsePositivePrice(row.price);
    if (Object.keys(cleanPrices).length === 0) {
      const val = fallbackPrice !== null && fallbackPrice > 0 ? fallbackPrice : 0;
      cleanPrices.fixed = val;
    }

    const positiveValues = Object.values(cleanPrices).filter((v) => v > 0);
    const minPrice = positiveValues.length > 0 ? Math.min(...positiveValues) : 0;
    const available = minPrice > 0 ? row.available !== false : false;

    items.push({
      name,
      category,
      price: minPrice,
      prices: cleanPrices,
      description,
      available,
    });
  }

  return items;
}

function sanitizeExtractedPayload(rawText: string): ScannedMenuResult {
  const cleanedText = rawText
    .trim()
    .replace(/^```(?:json)?\s*/i, "")
    .replace(/```$/i, "")
    .trim();

  let parsed: unknown;
  try {
    parsed = JSON.parse(cleanedText);
  } catch {
    throw createError({
      statusCode: 502,
      message: "تعذر قراءة استجابة الذكاء الاصطناعي، يرجى المحاولة بصورة أوضح",
    });
  }

  const obj = (parsed && typeof parsed === "object" ? parsed : {}) as {
    categories?: unknown;
    items?: unknown;
  };

  const categorySet = new Set<string>();
  if (Array.isArray(obj.categories)) {
    for (const c of obj.categories) {
      const cleaned = stripArabicDiacritics(String(c || ""));
      if (cleaned) categorySet.add(cleaned);
    }
  }

  const items = sanitizeIncomingMenuItems(obj.items, { dedupe: true });
  for (const item of items) {
    categorySet.add(item.category);
  }

  if (items.length === 0) {
    throw createError({
      statusCode: 422,
      message: "لم يتم العثور على أصناف واضحة في الصورة، يرجى رفع صورة أوضح للمنيو",
    });
  }

  return {
    categories: Array.from(categorySet),
    items,
  };
}

async function callGeminiEndpoint(
  endpoint: string,
  apiKey: string,
  body: Record<string, unknown>,
) {
  return await fetch(endpoint, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "x-goog-api-key": apiKey,
    },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(45_000),
  });
}

export async function extractMenuFromImages(
  images: ScanImageInput[],
  existingCategories?: string[],
): Promise<ScannedMenuResult> {
  const apiKey = String(process.env.GEMINI_API_KEY || "").trim();
  if (!apiKey || apiKey === "your_key_here") {
    throw createError({
      statusCode: 500,
      message: "خدمة قراءة المنيو بالذكاء الاصطناعي غير مفعّلة حالياً",
    });
  }

  const requestBody = {
    contents: [
      {
        role: "user",
        parts: [
          { text: buildExtractionPrompt(existingCategories) },
          ...images.map((img) => ({
            inlineData: {
              mimeType: img.mimeType,
              data: img.data.toString("base64"),
            },
          })),
        ],
      },
    ],
    generationConfig: {
      responseMimeType: "application/json",
      temperature: 0.1,
      maxOutputTokens: 8192,
    },
  };

  let res: Response | null = null;
  let lastError: unknown = null;

  for (let i = 0; i < GEMINI_MODELS.length; i++) {
    const model = GEMINI_MODELS[i]!;
    const endpoint = `${GEMINI_API_BASE}/${model}:generateContent`;

    for (let attempt = 0; attempt < 2; attempt++) {
      try {
        const attemptRes = await callGeminiEndpoint(endpoint, apiKey, requestBody);
        res = attemptRes;
        lastError = null;
        if (attemptRes.status === 503 && attempt === 0) {
          console.warn("[gemini] attempt failed:", model, `HTTP ${attemptRes.status}`);
          await new Promise((resolve) => setTimeout(resolve, 500));
          continue;
        }
        break;
      } catch (err: unknown) {
        lastError = err;
        const errMsg = err instanceof Error ? err.message : String(err);
        console.warn("[gemini] attempt failed:", model, errMsg);
        if (attempt === 0) {
          await new Promise((resolve) => setTimeout(resolve, 500));
          continue;
        }
      }
    }

    if (res && res.ok) break;
    const canFallback =
      i < GEMINI_MODELS.length - 1 &&
      (!res || res.status === 404 || res.status === 503);
    if (!canFallback) break;
  }

  if (!res && lastError) {
    const errName = (lastError as { name?: string })?.name;
    if (errName === "TimeoutError" || errName === "AbortError") {
      throw createError({
        statusCode: 504,
        message: "استغرقت قراءة الصورة وقتاً أطول من المعتاد، جرّب رفع صورة واحدة واضحة في كل مرة",
      });
    }
    throw createError({
      statusCode: 502,
      message: "تعذر الاتصال بخدمة قراءة الصور حالياً",
    });
  }

  if (!res || !res.ok) {
    const status = res?.status || 502;
    if (status === 429) {
      throw createError({
        statusCode: 429,
        message: "تم تجاوز حد الطلبات المؤقت، يرجى المحاولة بعد دقيقة",
      });
    }
    if (status === 401 || status === 403) {
      throw createError({
        statusCode: 500,
        message: "تعذر التحقق من مفتاح Gemini API على السيرفر",
      });
    }
    throw createError({
      statusCode: 502,
      message: "تعذر الاتصال بخدمة قراءة الصور حالياً",
    });
  }

  const payload = (await res.json()) as {
    candidates?: Array<{
      content?: { parts?: Array<{ text?: string; thought?: boolean }> };
    }>;
  };

  const text =
    payload?.candidates?.[0]?.content?.parts
      ?.filter((p) => !p.thought && typeof p.text === "string")
      .map((p) => p.text || "")
      .join("\n")
      .trim() || "";

  if (!text) {
    throw createError({
      statusCode: 422,
      message: "لم يرجع الذكاء الاصطناعي بيانات من الصورة، يرجى تجربة صورة أوضح",
    });
  }

  return sanitizeExtractedPayload(text);
}
