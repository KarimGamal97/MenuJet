const STATIC_PAGE_CACHE = {
  headers: {
    "Cache-Control": "public, max-age=0, s-maxage=300, stale-while-revalidate=600",
  },
};

const MENU_PAGE_CACHE = {
  headers: {
    "Cache-Control": "public, max-age=0, s-maxage=60, stale-while-revalidate=300",
  },
};

export default defineNuxtConfig({
  css: ["~/assets/main.css"],
  app: {
    head: {
      script: [
        {
          innerHTML: `
            window.dataLayer = window.dataLayer || [];
            function gtag(){dataLayer.push(arguments);}
            gtag('js', new Date());
            gtag('config', 'G-N5QZJH3DJM');
            window.addEventListener('load', function () {
              var s = document.createElement('script');
              s.async = true;
              s.src = 'https://www.googletagmanager.com/gtag/js?id=G-N5QZJH3DJM';
              document.head.appendChild(s);
            }, { once: true });
          `,
        },
      ],
      meta: [
        { name: "theme-color", content: "#ea580c" },
      ],
      link: [
        {
          rel: "icon",
          type: "image/x-icon",
          href: "/favicon.ico?v=1",
        },
        {
          rel: "shortcut icon",
          type: "image/x-icon",
          href: "/favicon.ico?v=1",
        },
        {
          rel: "icon",
          type: "image/png",
          sizes: "192x192",
          href: "/pwa-192x192.png?v=1",
        },
        {
          rel: "icon",
          type: "image/png",
          sizes: "512x512",
          href: "/pwa-512x512.png?v=1",
        },
        {
          rel: "apple-touch-icon",
          sizes: "192x192",
          href: "/pwa-192x192.png?v=1",
        },
      ],
    },
  },
  compatibilityDate: "2026-03-27",
  runtimeConfig: {
    pixabayApiKey: process.env.NUXT_PIXABAY_API_KEY,
    menujetServiceRoleKey: process.env.SUPABASE_SERVICE_ROLE_KEY,
    menujetAdminIds: process.env.NUXT_MENUJET_ADMIN_IDS,
    menujetBucket: process.env.NUXT_MENUJET_BUCKET || "menu-images",
    telegramBotToken: process.env.TELEGRAM_BOT_TOKEN || "",
    telegramChatId: process.env.TELEGRAM_CHAT_ID || "",
    public: {
      supabaseUrl: process.env.SUPABASE_URL,
      metaPixelId: process.env.NUXT_PUBLIC_META_PIXEL_ID || "",
    },
  },
  routeRules: {
    "/": STATIC_PAGE_CACHE,
    "/en": STATIC_PAGE_CACHE,
    "/menu/**": MENU_PAGE_CACHE,
    "/en/menu/**": MENU_PAGE_CACHE,
    "/faq": STATIC_PAGE_CACHE,
    "/en/faq": STATIC_PAGE_CACHE,
    "/privacy": STATIC_PAGE_CACHE,
    "/en/privacy": STATIC_PAGE_CACHE,
    "/terms": STATIC_PAGE_CACHE,
    "/en/terms": STATIC_PAGE_CACHE,
    "/refund": STATIC_PAGE_CACHE,
    "/en/refund": STATIC_PAGE_CACHE,
  },
  modules: [
    "@nuxt/fonts",
    "@nuxtjs/i18n",
    "@nuxtjs/supabase",
    "@nuxtjs/tailwindcss",
    "@pinia/nuxt",
    '@vercel/analytics'
    // "@vite-pwa/nuxt",
  ],
  fonts: {
    defaults: {
      subsets: ["arabic", "latin"],
      weights: [400, 500, 600, 700],
      styles: ["normal"],
    },
    families: [
      {
        name: "IBM Plex Sans Arabic",
        provider: "google",
        weights: [400, 500, 600, 700],
        subsets: ["arabic", "latin"],
        preload: {
          subsets: ["arabic", "latin"],
          weights: [400, 600, 700],
        },
      },
    ],
  },
  tailwindcss: {
    config: {
      darkMode: "class",
    },
  },

  pwa: {
    registerType: "autoUpdate",
    injectRegister: "auto",
    manifest: {
      name: "MenuJet Smart Menu",
      short_name: "MenuJet",
      description: "The Next Generation Of Smart Menus",
      theme_color: "#ffffff",
      display: "standalone",
      orientation: "portrait",
      icons: [
        {
          src: "/pwa-192x192.png",
          sizes: "192x192",
          type: "image/png",
        },
        {
          src: "/pwa-512x512.png",
          sizes: "512x512",
          type: "image/png",
          purpose: "any maskable",
        },
      ],
      screenshots: [
        {
          src: "/screenshots/mobile-preview.png",
          sizes: "750x1334",
          type: "image/png",
          label: "واجهة منيو الموبايل الذكية",
        },
        {
          src: "/screenshots/desktop-preview.png",
          sizes: "1920x1080",
          type: "image/png",
          form_factor: "wide",
          label: "لوحة تحكم منيو جت",
        },
      ],
    },
    workbox: {
      navigateFallback: "/",
      globPatterns: ["**/*.{js,css,html,png,svg,ico}"],
    },
    client: {
      installPrompt: true,
    },
    devOptions: {
      enabled: true,
      suppressWarnings: true,
      navigateFallbackAllowlist: [/^\/$/],
      type: "module",
    },
  },

  i18n: {
    locales: [
      { code: "ar", iso: "ar-EG", name: "Arabic", file: "ar.json", dir: "rtl" },
      {
        code: "en",
        iso: "en-US",
        name: "English",
        file: "en.json",
        dir: "ltr",
      },
    ],
    langDir: "locales",
    defaultLocale: "ar",
    strategy: "prefix_except_default",
    detectBrowserLanguage: false,
  },
  supabase: {
    redirectOptions: {
      login: "/login",
      callback: "/confirm",
      exclude: [
        "/menu",
        "/menu/*",
        "/",
        "/en",
        "/en/*",
        "/ar",
        "/ar/*",
        "/privacy",
        "/privacy/*",
        "/terms",
        "/terms/*",
        "/faq",
        "/faq/*",
        "/refund",
        "/refund/*",
      ],
    },
  },
});
