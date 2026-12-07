<template>
  <div
    :class="[
      'fixed left-5 z-40 flex flex-col items-center transition-all duration-300',
      showStickyBar ? 'bottom-20 sm:bottom-5' : 'bottom-5'
    ]"
    dir="ltr"
  >
    <a
      :href="whatsappUrl"
      target="_blank"
      rel="noopener noreferrer"
      :title="$t('floating.whatsapp_label')"
      :aria-label="$t('floating.whatsapp_label')"
      @click="trackEvent('Contact', { content_name: 'floating_whatsapp' })"
      class="floating-whatsapp group relative w-14 h-14 rounded-full bg-[#25D366] hover:bg-[#1ebe5d] text-white shadow-xl shadow-emerald-500/30 flex items-center justify-center hover:scale-110 active:scale-95 transition-all duration-200"
    >
      <span
        class="absolute inset-0 rounded-full bg-[#25D366]/40 animate-ping pointer-events-none"
      ></span>
      <BaseIcon name="whatsapp" solid class="w-7 h-7 relative z-10" />
    </a>
  </div>

  <!-- Mobile Sticky Bottom Subscribe Bar -->
  <Transition
    enter-active-class="transition-all duration-300 ease-out"
    enter-from-class="opacity-0 translate-y-full"
    enter-to-class="opacity-100 translate-y-0"
    leave-active-class="transition-all duration-200 ease-in"
    leave-from-class="opacity-100 translate-y-0"
    leave-to-class="opacity-0 translate-y-full"
  >
    <div
      v-if="showStickyBar"
      class="sm:hidden fixed bottom-0 inset-x-0 z-40 bg-white/95 dark:bg-slate-950/95 backdrop-blur-md border-t border-slate-200/90 dark:border-slate-800 px-4 py-2.5 shadow-2xl flex items-center justify-between gap-3"
      :dir="$i18n.locale === 'ar' ? 'rtl' : 'ltr'"
    >
      <div class="min-w-0">
        <p class="text-xs font-black text-slate-900 dark:text-white truncate">
          {{ $t('pricing.cta_start') }}
        </p>
        <p class="text-[10px] font-bold text-slate-500 dark:text-slate-400 truncate">
          {{ $t('pricing.cta_subtext') }}
        </p>
      </div>
      <NuxtLink
        :to="localePath('/login?mode=signup')"
        class="px-4 py-2.5 rounded-xl bg-orange-700 hover:bg-orange-800 text-white text-xs font-black shadow-md shadow-orange-500/20 shrink-0 whitespace-nowrap"
      >
        {{ $t('hero.cta_start') }}
      </NuxtLink>
    </div>
  </Transition>
</template>

<script setup lang="ts">
const SCROLL_THRESHOLD_PX = 350;

const { t } = useI18n();
const localePath = useLocalePath();
const { trackEvent } = useMetaPixel();
const showStickyBar = ref(false);

const whatsappUrl = computed(() =>
  getSupportWhatsAppUrl(t("floating.whatsapp_message")),
);

function handleScroll() {
  if (typeof window === "undefined") return;
  showStickyBar.value = window.scrollY > SCROLL_THRESHOLD_PX;
}

onMounted(() => {
  window.addEventListener("scroll", handleScroll, { passive: true });
  handleScroll();
});

onBeforeUnmount(() => {
  window.removeEventListener("scroll", handleScroll);
});
</script>

<style scoped>
@keyframes whatsappFloat {
  0%,
  100% {
    transform: translateY(0);
  }
  50% {
    transform: translateY(-5px);
  }
}

.floating-whatsapp {
  animation: whatsappFloat 3s ease-in-out infinite;
}

@media (prefers-reduced-motion: reduce) {
  .floating-whatsapp {
    animation: none;
  }
}
</style>
