import type { H3Event } from "h3";
import type { ScanImageInput } from "./gemini";

const ALLOWED_MIME_TYPES = new Set([
  "image/jpeg",
  "image/jpg",
  "image/png",
  "image/webp",
]);

const MAX_FILE_BYTES = 4 * 1024 * 1024;
const MAX_TOTAL_BYTES = Math.round(4.2 * 1024 * 1024);

interface ParseMenuScanUploadOptions {
  maxFiles: number;
  tooManyFilesMessage?: string;
  tooLargeMessage?: string;
}

export async function parseMenuScanUpload(
  event: H3Event,
  options: ParseMenuScanUploadOptions,
): Promise<{ images: ScanImageInput[]; existingCategories: string[] }> {
  const form = await readMultipartFormData(event);
  const parts = form || [];
  const fileParts = parts.filter(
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

  if (fileParts.length > options.maxFiles) {
    throw createError({
      statusCode: 400,
      message:
        options.tooManyFilesMessage ||
        `الحد الأقصى للرفع في المرة الواحدة هو ${options.maxFiles} صور`,
    });
  }

  let existingCategories: string[] = [];
  const existingCatPart = parts.find(
    (part) => part.name === "existingCategories",
  );
  if (existingCatPart?.data) {
    try {
      const parsed = JSON.parse(existingCatPart.data.toString("utf8"));
      if (Array.isArray(parsed)) {
        existingCategories = parsed
          .map((c) => String(c || "").trim())
          .filter(Boolean)
          .slice(0, 40);
      }
    } catch {
      existingCategories = [];
    }
  }

  let totalBytes = 0;
  const images: ScanImageInput[] = fileParts.map((part) => {
    totalBytes += part.data.length;
    if (part.data.length > MAX_FILE_BYTES || totalBytes > MAX_TOTAL_BYTES) {
      throw createError({
        statusCode: 413,
        message:
          options.tooLargeMessage ||
          "حجم الصورة كبير جداً، يرجى اختيار صورة بحجم أصغر",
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

  return { images, existingCategories };
}
