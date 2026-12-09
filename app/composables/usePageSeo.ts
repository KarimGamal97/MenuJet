import { computed, toValue, type MaybeRefOrGetter } from "vue";

const SITE_URL = "https://getmenujet.com";
const OG_ASSET_VERSION = "1";
const DEFAULT_OG_IMAGE = `${SITE_URL}/og.png?v=${OG_ASSET_VERSION}`;

export interface PageSeoOptions {
  title: MaybeRefOrGetter<string>;
  description: MaybeRefOrGetter<string>;
  image?: MaybeRefOrGetter<string | null | undefined>;
  url?: MaybeRefOrGetter<string | null | undefined>;
  robots?: MaybeRefOrGetter<string | undefined>;
}

const withOgVersion = (rawUrl: string): string => {
  if (/([?&])v=/.test(rawUrl)) return rawUrl;
  return `${rawUrl}${rawUrl.includes("?") ? "&" : "?"}v=${OG_ASSET_VERSION}`;
};

// WhatsApp link preview crawlers reliably render HTTPS JPG/PNG images and often drop WebP/SVG
const isWhatsAppSafeImage = (url: string): boolean =>
  /^https:\/\/.+\.(jpe?g|png)(\?.*)?$/i.test(url);

const normalizePublicUrl = (rawPath: string, locale: string): string => {
  let p = rawPath || "/";
  if (p === "/en" || p === "/en/" || p === "/ar" || p === "/ar/") {
    p = "/";
  } else {
    p = p.replace(/^\/(en|ar)(?=\/)/, "");
    if (p.length > 1 && p.endsWith("/")) p = p.slice(0, -1);
  }
  const basePath = p === "/" ? "" : p;
  return locale === "en" ? `${SITE_URL}/en${basePath}` : `${SITE_URL}${basePath || "/"}`;
};

export const usePageSeo = (options: PageSeoOptions) => {
  const { locale } = useI18n();
  const route = useRoute();

  const title = computed(() => toValue(options.title));
  const description = computed(() => toValue(options.description));

  const pageUrl = computed(() => {
    const custom = options.url !== undefined ? toValue(options.url) : null;
    if (custom) return custom;
    return normalizePublicUrl(route.path, locale.value);
  });

  const customImage = computed(() => {
    const raw = options.image !== undefined ? toValue(options.image) : null;
    const trimmed = typeof raw === "string" ? raw.trim() : "";
    return trimmed && isWhatsAppSafeImage(trimmed) ? trimmed : null;
  });

  const ogImage = computed(() =>
    customImage.value ? withOgVersion(customImage.value) : DEFAULT_OG_IMAGE
  );

  const ogImageType = computed(() =>
    customImage.value && /\.jpe?g(\?|$)/i.test(customImage.value) ? "image/jpeg" : "image/png"
  );

  // Only declare 1200x630 dimensions for the default banner; custom logos may be square
  const ogImageWidth = computed(() => (customImage.value ? undefined : 1200));
  const ogImageHeight = computed(() => (customImage.value ? undefined : 630));

  const robots = computed(() =>
    options.robots !== undefined ? toValue(options.robots) : undefined
  );

  useSeoMeta(
    {
      title,
      description,
      ogTitle: title,
      ogDescription: description,
      ogType: "website",
      ogUrl: pageUrl,
      ogImage,
      ogImageSecureUrl: ogImage,
      ogImageWidth,
      ogImageHeight,
      ogImageType,
      ogImageAlt: title,
      twitterCard: "summary_large_image",
      twitterTitle: title,
      twitterDescription: description,
      twitterImage: ogImage,
      twitterImageAlt: title,
      ...(options.robots !== undefined ? { robots } : {}),
    },
    { tagPriority: "high" }
  );
};
