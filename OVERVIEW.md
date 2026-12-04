# MenuJet — Project Overview

Status snapshot of the project. Update this file whenever a task completes, progresses, or changes the project state.

**Stack:** Nuxt 4 (Nitro, Vite), Vue 3, Tailwind CSS, `@nuxtjs/i18n` (ar / en), Supabase, Pinia, vue-sonner.

---

## Done

### Customer menu (`app/pages/menu/[slug].vue`)
- Sticky search bar and category pills; bottom bar hides on scroll down and reappears on scroll up.
- Category pills: removed the check icon (white pill is the active state); text vertically centered for iOS Safari.
- "Open now" status badge aligned with its dot (`MenuHeader.vue`, `RestaurantInfoModal.vue`).
- Image skeleton + fade-in while item images load (`MenuItemCard.vue`, `ItemDetailModal.vue`).
- Splash screen (`SplashScreen.vue`) with animated QR -> scan laser -> MenuJet logo reveal, scoped to `app/layouts/admin.vue` during initial profile load (`adminSplashPending`) instead of blocking public routes.
- Item offers & discounts: optional `old_price` on `menu_items` (`ItemFormModal.vue`, `useAdminMenuPage.ts`, `useMenu.ts`), strikethrough original price & `% OFF` badges (`MenuItemCard.vue`, `ItemDetailModal.vue`), and automatic "العروض / Offers" category pill on `/menu/[slug]`.
- Menu visit & QR scan analytics: `server/api/public/menu-visit.post.ts` tracks session-deduplicated visits (`source: 'qr' | 'direct'`) with `?source=qr` embedded in `qr-print.vue` & `useSettingsForm.ts`; displayed on `admin/index.vue` KPI card + `AdminDashboardCharts.vue` / `useDashboardCharts.ts` daily trend tab.
- Cart persistence (`app/composables/useCart.ts`):
  - Saved per restaurant in `localStorage` (`menujet_cart_<slug>`) with a 2-hour TTL.
  - After refresh, the cart is restored, a "Continue Order" toast is shown, and the Bio Hub welcome page is skipped.
  - "Clear Cart" button in `CartModal.vue`.
- WhatsApp phone normalization and safe `api.whatsapp.com/send` URL encoding in `buildWhatsAppUrl`, plus BMP emojis in WhatsApp order messages (`useCartCheckout.ts`).

### Admin dashboard
- Admin layout (`app/layouts/admin.vue`): matched `<main>` `dir` to active locale so the page scrollbar sits at the outer edge instead of next to the sidebar.
- Sidebar (`app/components/admin/layout/AdminSidebar.vue`):
  - "Menu" dropdown (Items, Menu Categories) and "Settings" dropdown (4 sections) with accordion behavior.
  - Sub-items use dots instead of icons, aligned with parent links; `no-scrollbar` on `<nav>` so only the outer page scrollbar shows.
  - Collapsed mode: centered icons, restaurant logo badge (with first-letter fallback), flyout menus for groups, tooltips for single links.
- Settings (`app/pages/admin/settings.vue`): split into 4 sections driven by `?tab=` (identity, operations, delivery, biohub), each with its own subtitle; sticky save bar.
- Categories page (`app/pages/admin/categories.vue`) with instant auto-save.
- Additional contact numbers (Pro only) in Bio Hub settings, shown in `RestaurantHub.vue` and `RestaurantInfoModal.vue`.

### Plans & platform
- Active trial unlocks all Pro features (`isActiveTrialCheck`).
- Item caps: 100 (Basic), 130 (Pro / Trial); over the cap shows a WhatsApp contact modal.
- Platform WhatsApp renewal reminders include plan price and InstaPay / Vodafone Cash details.

### Landing & auth
- Split hero with interactive phone showcase, 14-day free trial + starting price messaging, direct signup + live menu preview (`/menu/bgo`) CTAs, demo video section, footer call button, mobile sticky bottom trial bar (`FloatingActions.vue`), and hybrid `Pricing.vue` (focused Basic/Pro cards with daily cost comparison + 2-months-free yearly offer + expandable 4-section feature comparison table with dimmed unavailable cells).
- Anti-spam & fake-order protection: centralized customer phone/name/address validation (`app/utils/orderValidation.ts`), 90-second device cooldown + saved customer auto-fill (`useCartCheckout.ts`), and 1-click reject/delete order action in `OrderCard.vue` / `useOrders.ts` (excluded from dashboard & sales revenue).
- Multi-industry business mode (`business_type`: `products` vs `services`) via `useBusinessMode` (`app/composables/useBusinessMode.ts`): automatically adapts action/checkout/WhatsApp copy ("أضف للسلة" vs "اختر الخدمة", "توصيل / استلام" vs "زيارة منزلية / زيارة الفرع", etc.) across `/menu/demo-salon`, `/menu/demo-services`, public menus, signup (`SignupStepper.vue` + `signup.post.ts`), and seller admin dashboard & settings (`BasicIdentityCard.vue`, `StoreFeaturesCard.vue`, `DeliveryAreasCard.vue`, `AdminSidebar.vue`).
- Custom-styled `<DemoModeBar />` (`app/components/DemoModeBar.vue`) and bright click-to-play cover in `app/components/landing/DemoVideo.vue`.
- Landing Capabilities section (`app/components/landing/Capabilities.vue`, `#capabilities`): added "المزايا / Features" marquee showcase with 10 real MenuJet feature cards, MenuJet orange/amber branding, dark-mode support, and navbar anchor link (`TheNavbar.vue`).
- Interactive multi-industry positioning & demos: updated landing, signup (`SignupStepper.vue`), and SEO copy across `ar.json`/`en.json` to address all businesses (restaurants, cafes, bakeries, home kitchens, markets, online stores, salons, services); added `app/components/landing/UseCasesDemos.vue` driven by `app/utils/demoMenus.ts` + `public/demos/*.jpg` (`640x400`) and wired interactive `/menu/demo-*` previews in `app/pages/menu/[slug].vue` and `app/composables/useCartCheckout.ts` with a live Pro / Basic / Browse-Only mode switcher.
- Dynamic client logos in `app/components/landing/Clients.vue` via `server/api/public/clients.get.ts` (`/api/public/clients`, 5-minute cache invalidated on platform changes via `server/utils/publicCache.ts`) driven by `profiles.show_in_clients = true` and `is_demo = false` (desktop slider activates when `> 4` clients); removed static `app/assets/logos/` files and added client-side max-400px WebP compression on logo uploads in `app/composables/useSettings.ts`.
- Platform management (`/platform`): added `show_in_clients` and `is_demo` toggles in `RestaurantsTable.vue` and `RenewSubscriptionModal.vue` (`basic` / `pro` plans only), scoped public stats (`server/api/public/stats.get.ts`) strictly to featured clients (`show_in_clients = true` and `is_demo = false`), and excluded `is_demo` / `trial` accounts from platform revenue overview (`server/api/platform/overview.get.ts`).
- Login page footer: "Powered by MenuJet".

### Data
- Super Mario new menu: SQL migration script provided to the client (run manually in Supabase SQL Editor).

---

### SEO & indexing
- `public/robots.txt` blocks `/admin`, `/platform`, `/login`, `/confirm`, `/api/` and points to `/sitemap.xml`.
- `server/routes/sitemap.xml.ts`: dynamic multilingual XML sitemap covering public pages + active non-expired `/menu/<slug>` pages with `hreflang` (`ar`, `ar-EG`, `ar-SA`, `en`, `x-default`).
- `app/app.vue`: global dynamic `canonical` and `hreflang` links on public routes; `noindex, nofollow` applied on `admin.vue`, `login.vue`, `confirm.vue`, and expired/missing menus.
- `app/composables/usePageSeo.ts`, `index.vue`, `faq.vue`, `privacy.vue`, `terms.vue`, `refund.vue`: centralized Open Graph / Twitter Card helper (`og:title`, `og:description`, `og:url`, `og:image` -> `https://getmenujet.com/og.png?v=1` at `1200x630`, `og:image:secure_url`, `og:image:type`, `og:image:alt`, `twitter:*`) plus `SoftwareApplication` and `Organization` JSON-LD schemas on landing.
- `public/og.png` & `nuxt.config.ts`: added dedicated `1200x630` social preview card (`public/og.png`, ~81 KB) and updated `app.head` with `theme-color` (`#ea580c`) and `?v=1` favicon/icon links (`favicon.ico`, `pwa-192x192.png`, `pwa-512x512.png`, `apple-touch-icon`).
- `app/components/landing/StatsSection.vue`: removed `lazy: true` from `useFetch` so SSR HTML renders real numbers instead of `0`, while preserving client-side scroll animation.
- `app/pages/menu/[slug].vue`, `MenuHeader.vue`, `MenuFooter.vue`: removed `lazy: true` for real SSR menu rendering, added `<h1>` + `usePageSeo` with WhatsApp-safe raster (`jpg`/`jpeg`/`png`) `?v=1` fallback to `og.png?v=1` + `Restaurant`/`Menu` JSON-LD + `Powered by MenuJet` backlink on every menu.

### Performance & accessibility
- Removed `<SplashScreen>` from `app/app.vue` and `menuSplashPending` from `app/pages/menu/[slug].vue` so public `/` and `/menu/[slug]` no longer block FCP/LCP behind the splash overlay.
- `app/components/landing/DemoVideo.vue`: switched `<video>` to `preload="none"` so the demo MP4 is deferred until playback.
- `app/components/landing/TheNavbar.vue` & `i18n/locales/*.json`: added localized `aria-label` (`nav.toggle_menu`) and `aria-expanded` to the mobile menu button.
- `app/components/landing/HeroShowcase.vue` & `Pricing.vue`: improved WCAG text contrast on placeholder search text, 11px price text (`text-orange-700`), and `/ month` / `/ year` labels (`text-slate-600 dark:text-slate-300`).
- `app/components/landing/Clients.vue` & `TheFooter.vue`: added larger clickable hit area around slider indicator dots, replaced skipped `<h4>` footer column headings with `<p>`, and strengthened footer copyright text contrast (`text-slate-600 dark:text-slate-300`).
- `nuxt.config.ts`: added `@nuxt/fonts` for self-hosted `IBM Plex Sans Arabic` font bundling (`400, 500, 600, 700`, `arabic`/`latin`) with preloaded primary weights and metric fallback across the entire app (replacing `Tajawal`/`Cairo` and external Google Fonts `<link>`), deferred `gtag.js` script injection until after `window.load`, and added Edge `routeRules` caching (`s-maxage=300` on landing/legal routes, `s-maxage=60, stale-while-revalidate=300` on `/menu/**`).
- `app/composables/useTheme.ts` & `app/pages/menu/[slug].vue`: removed `useCookie` `default` value so public SSR responses no longer emit `Set-Cookie: menujet_theme=light` (unlocking Vercel Edge caching), and added a `no-store` social-preview bot fast-path on `/menu/[slug]` that skips the `menu_items` query for WhatsApp/Meta/X/Telegram crawlers without poisoning the Edge cache.

### Pending / To verify
- Optional Phase 3 SEO landing pages (`/qr-menu`, `/whatsapp-ordering`, `/cashier-system`, `/cafes`, `/restaurants`, `/blog/*`) — requires adding those routes to `supabase.redirectOptions.exclude` in `nuxt.config.ts`.
- Test cart persistence on a real phone (add items → refresh → cart restored, toast shown, menu opens directly).

## Notes
- DB changes needing manual SQL:
  - Previously provided: `profiles.additional_phones jsonb`, `check_menu_items_limit()` trigger update.
  - New for Solution 2 (`/platform` client/demo flags): `ALTER TABLE profiles ADD COLUMN IF NOT EXISTS show_in_clients boolean NOT NULL DEFAULT false, ADD COLUMN IF NOT EXISTS is_demo boolean NOT NULL DEFAULT false;`.
  - New for Item Discounts & Menu Visits: `menu_items.old_price numeric(10,2)` and `public.menu_visits` table (`id`, `user_id`, `source`, `created_at` + owner SELECT RLS policy).
- Shell is Windows PowerShell 5.1 — chain commands with `; if ($LASTEXITCODE -eq 0) { ... }` instead of `&&`.
