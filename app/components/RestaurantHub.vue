<template>
  <div
    class="min-h-screen w-full flex flex-col justify-between relative overflow-hidden bg-slate-950 text-white selection:bg-orange-500 selection:text-white"
    :dir="locale === 'ar' ? 'rtl' : 'ltr'"
  >
    <!-- Optional Cover Background Image -->
    <div
      v-if="restaurant?.bio_hub_cover"
      class="pointer-events-none absolute inset-0 z-0 overflow-hidden"
    >
      <img
        :src="restaurant.bio_hub_cover"
        alt=""
        aria-hidden="true"
        class="w-full h-full object-cover object-center opacity-35 scale-105"
      />
      <div class="absolute inset-0 bg-gradient-to-b from-slate-950/65 via-slate-950/80 to-slate-950/95" />
    </div>

    <!-- Dynamic Ambient Background Glows -->
    <div
      class="pointer-events-none absolute -top-40 left-1/2 -translate-x-1/2 w-[550px] h-[550px] rounded-full blur-[130px] opacity-25 transition-all duration-700"
      :style="{ backgroundColor: brandColor }"
    />
    <div
      class="pointer-events-none absolute -bottom-32 right-1/4 w-[400px] h-[400px] rounded-full blur-[140px] opacity-15"
      :style="{ backgroundColor: brandColor }"
    />

    <!-- Subtle Background Pattern Overlay -->
    <div
      class="absolute inset-0 bg-[radial-gradient(#ffffff0a_1px,transparent_1px)] [background-size:24px_24px] pointer-events-none"
    />

    <!-- Header Actions (Share & Language Toggle) -->
    <header class="relative z-10 w-full max-w-md mx-auto px-5 pt-6 flex items-center justify-between">
      <button
        type="button"
        @click="sharePage"
        :aria-label="$t('bio_hub.share_page')"
        :title="$t('bio_hub.share_page')"
        :class="[
          'inline-flex items-center justify-center w-9 h-9 rounded-full active:scale-95 backdrop-blur-md border transition-all shadow-sm cursor-pointer',
          copiedKey === 'share'
            ? 'bg-emerald-500/20 border-emerald-400/40 text-emerald-300'
            : 'bg-white/10 hover:bg-white/20 border-white/10 text-white',
        ]"
      >
        <BaseIcon :name="copiedKey === 'share' ? 'check' : 'share'" class="w-4 h-4" />
      </button>

      <button
        type="button"
        @click="toggleLocale"
        class="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-full text-xs font-bold bg-white/10 hover:bg-white/20 active:scale-95 backdrop-blur-md border border-white/10 text-white transition-all shadow-sm cursor-pointer"
      >
        <BaseIcon name="globe" class="w-3.5 h-3.5 text-gray-300" />
        <span>{{ locale === 'ar' ? 'English' : 'العربية' }}</span>
      </button>
    </header>

    <!-- Main Container -->
    <main class="relative z-10 w-full max-w-md mx-auto px-5 py-6 flex-1 flex flex-col items-center justify-center">
      <!-- Restaurant Identity Card -->
      <div class="w-full flex flex-col items-center text-center mb-7">
        <!-- Logo with Glow Frame -->
        <div class="relative group mb-4">
          <div
            class="absolute -inset-1 rounded-full blur-md opacity-40 group-hover:opacity-70 transition duration-500"
            :style="{ backgroundColor: brandColor }"
          />
          <div class="relative w-24 h-24 sm:w-28 sm:h-28 rounded-full p-1 bg-gradient-to-b from-white/20 to-white/5 border border-white/20 shadow-2xl overflow-hidden flex items-center justify-center bg-slate-900">
            <img
              v-if="restaurant.logo"
              :src="restaurant.logo"
              :alt="displayName"
              class="w-full h-full object-cover rounded-full"
            />
            <div
              v-else
              class="w-full h-full rounded-full flex items-center justify-center text-2xl font-black uppercase text-white"
              :style="{ backgroundColor: brandColor }"
            >
              {{ displayName?.charAt(0) || 'M' }}
            </div>
          </div>
        </div>

        <!-- Business Name -->
        <h1 class="text-2xl sm:text-3xl font-black text-white tracking-tight mb-2">
          {{ displayName }}
        </h1>

        <!-- Slogan / Tagline -->
        <p class="text-xs sm:text-sm text-gray-400 font-medium max-w-xs leading-relaxed">
          {{
            hasMenuItems
              ? isServicesMode
                ? $t('bio_hub.welcome_services_subtext')
                : $t('bio_hub.welcome_subtext')
              : $t('bio_hub.stand_subtext')
          }}
        </p>
      </div>

      <!-- Hero Action: View Menu / Services (Only when items exist) -->
      <div v-if="hasMenuItems" class="w-full mb-6">
        <button
          type="button"
          @click="$emit('openMenu')"
          class="relative w-full group overflow-hidden rounded-2xl p-4 sm:p-5 flex items-center justify-between text-white font-black text-base sm:text-lg shadow-xl transition-all duration-300 active:scale-[0.98] border border-white/20 hover:brightness-110"
          :style="{ backgroundColor: brandColor }"
        >
          <!-- Shiny animation streak -->
          <div
            class="absolute inset-0 -translate-x-full group-hover:translate-x-full duration-1000 bg-gradient-to-r from-transparent via-white/20 to-transparent pointer-events-none transition-transform"
          />

          <div class="flex items-center gap-3.5 relative z-10">
            <div class="w-11 h-11 rounded-xl bg-white/20 backdrop-blur-md flex items-center justify-center shrink-0 border border-white/20">
              <BaseIcon :name="isServicesMode ? 'sparkles' : 'food'" class="w-6 h-6 text-white" />
            </div>
            <div class="flex flex-col text-right" :class="locale === 'en' ? '!text-left' : ''">
              <span class="leading-tight">
                {{ isServicesMode ? $t('bio_hub.browse_services') : $t('bio_hub.browse_menu') }}
              </span>
              <span class="text-[11px] font-normal text-white/80 mt-0.5">
                {{ isServicesMode ? $t('bio_hub.browse_services_desc') : $t('bio_hub.browse_menu_desc') }}
              </span>
            </div>
          </div>

          <div class="w-8 h-8 rounded-full bg-white/20 flex items-center justify-center shrink-0 relative z-10">
            <BaseIcon
              :name="locale === 'ar' ? 'chevron-left' : 'chevron-right'"
              class="w-4 h-4 text-white"
            />
          </div>
        </button>
      </div>

      <!-- Quick Payment Section (Stand-Only Mode when menu has 0 items) -->
      <div v-if="showQuickPayment" class="w-full space-y-2.5 mb-6">
        <div class="text-[11px] font-bold text-gray-400 uppercase tracking-widest text-center">
          {{ $t('bio_hub.quick_payment') }}
        </div>

        <!-- InstaPay Card -->
        <div
          v-if="instapayAccount"
          role="button"
          tabindex="0"
          @click="handleInstapayCardClick"
          @keydown.enter.prevent="handleInstapayCardClick"
          @keydown.space.prevent="handleInstapayCardClick"
          class="w-full p-3.5 rounded-2xl bg-white/[0.08] hover:bg-white/[0.12] border border-purple-400/25 hover:border-purple-400/40 backdrop-blur-md flex items-center justify-between gap-3 cursor-pointer active:scale-[0.99] transition-all"
        >
          <div class="flex items-center gap-3 min-w-0">
            <div class="w-10 h-10 rounded-xl bg-white p-1.5 flex items-center justify-center shrink-0 shadow-xs">
              <img :src="instapayLogo" alt="InstaPay" class="w-full h-full object-contain" />
            </div>
            <div class="flex flex-col min-w-0 text-right" :class="locale === 'en' ? '!text-left' : ''">
              <span class="text-xs font-black text-purple-300">
                {{ $t('bio_hub.instapay_label') }}
              </span>
              <span class="text-xs sm:text-sm font-bold text-white truncate dir-ltr self-start">
                {{ instapayDisplayValue }}
              </span>
            </div>
          </div>

          <div class="flex items-center gap-1.5 shrink-0">
            <a
              v-if="instapayDirectUrl"
              :href="instapayDirectUrl"
              target="_blank"
              rel="noopener noreferrer"
              @click.stop
              class="inline-flex items-center justify-center gap-1.5 min-w-[84px] h-9 px-3 rounded-xl bg-purple-500 hover:bg-purple-600 border border-transparent text-white text-xs font-black transition-all active:scale-95"
            >
              <BaseIcon name="send" class="w-3.5 h-3.5 shrink-0" />
              <span>{{ $t('bio_hub.pay_now_btn') }}</span>
            </a>
            <button
              v-else
              type="button"
              @click.stop="copyPaymentValue('instapay', instapayDisplayValue)"
              :class="[
                'inline-flex items-center justify-center gap-1.5 min-w-[84px] h-9 px-3 rounded-xl text-xs font-black transition-all active:scale-95 cursor-pointer border',
                copiedKey === 'instapay'
                  ? 'bg-emerald-500/20 border-emerald-400/40 text-emerald-300'
                  : 'bg-white/10 hover:bg-white/20 border-white/15 text-white',
              ]"
            >
              <BaseIcon :name="copiedKey === 'instapay' ? 'check' : 'copy'" class="w-3.5 h-3.5 shrink-0" />
              <span>{{ copiedKey === 'instapay' ? $t('bio_hub.copied_btn') : $t('bio_hub.copy_btn') }}</span>
            </button>
          </div>
        </div>

        <!-- Vodafone Cash Card -->
        <div
          v-if="vodafoneCashNumber"
          role="button"
          tabindex="0"
          @click="copyPaymentValue('vodafone', vodafoneCashNumber)"
          @keydown.enter.prevent="copyPaymentValue('vodafone', vodafoneCashNumber)"
          @keydown.space.prevent="copyPaymentValue('vodafone', vodafoneCashNumber)"
          class="w-full p-3.5 rounded-2xl bg-white/[0.08] hover:bg-white/[0.12] border border-red-400/25 hover:border-red-400/40 backdrop-blur-md flex items-center justify-between gap-3 cursor-pointer active:scale-[0.99] transition-all"
        >
          <div class="flex items-center gap-3 min-w-0">
            <div class="w-10 h-10 rounded-xl bg-white p-1.5 flex items-center justify-center shrink-0 shadow-xs">
              <img :src="vodafoneCashLogo" alt="Vodafone Cash" class="w-full h-full object-contain" />
            </div>
            <div class="flex flex-col min-w-0 text-right" :class="locale === 'en' ? '!text-left' : ''">
              <span class="text-xs font-black text-red-300">
                {{ $t('bio_hub.vodafone_cash_label') }}
              </span>
              <span class="text-xs sm:text-sm font-bold text-white truncate dir-ltr self-start">
                {{ vodafoneCashNumber }}
              </span>
            </div>
          </div>

          <button
            type="button"
            @click.stop="copyPaymentValue('vodafone', vodafoneCashNumber)"
            :class="[
              'inline-flex items-center justify-center gap-1.5 min-w-[84px] h-9 px-3 rounded-xl text-xs font-black transition-all active:scale-95 cursor-pointer border shrink-0',
              copiedKey === 'vodafone'
                ? 'bg-emerald-500/20 border-emerald-400/40 text-emerald-300'
                : 'bg-white/10 hover:bg-white/20 border-white/15 text-white',
            ]"
          >
            <BaseIcon :name="copiedKey === 'vodafone' ? 'check' : 'copy'" class="w-3.5 h-3.5 shrink-0" />
            <span>{{ copiedKey === 'vodafone' ? $t('bio_hub.copied_btn') : $t('bio_hub.copy_btn') }}</span>
          </button>
        </div>

        <!-- Send Receipt on WhatsApp -->
        <!-- <a
          v-if="receiptWhatsappUrl"
          :href="receiptWhatsappUrl"
          target="_blank"
          rel="noopener noreferrer"
          class="w-full p-3.5 rounded-2xl bg-green-500/15 hover:bg-green-500/25 border border-green-400/30 text-green-300 font-bold text-xs sm:text-sm flex items-center justify-center gap-2 transition-all active:scale-[0.98]"
        >
          <BaseIcon name="whatsapp" solid class="w-4 h-4 shrink-0" />
          <span>{{ $t('bio_hub.send_receipt_whatsapp') }}</span>
        </a> -->
      </div>

      <!-- Quick Action Cards (Location, Phone, WhatsApp) -->
      <div class="w-full flex flex-col gap-3 mb-6">
        <!-- Location Card -->
        <a
          v-if="restaurant.social_location"
          :href="formatUrl(restaurant.social_location)"
          rel="noopener noreferrer"
          class="w-full p-3.5 rounded-2xl bg-white/[0.06] hover:bg-white/[0.12] border border-white/10 hover:border-white/20 backdrop-blur-md flex items-center justify-between transition-all duration-200 active:scale-[0.98] group"
        >
          <div class="flex items-center gap-3">
            <div class="w-10 h-10 rounded-xl bg-emerald-500/15 border border-emerald-500/30 text-emerald-400 flex items-center justify-center shrink-0">
              <BaseIcon name="map-pin" class="w-5 h-5" />
            </div>
            <div class="flex flex-col text-right" :class="locale === 'en' ? '!text-left' : ''">
              <span class="text-sm font-bold text-white group-hover:text-emerald-300 transition-colors">
                {{ $t('bio_hub.location') }}
              </span>
              <span class="text-[11px] text-gray-400 font-medium">
                {{ $t('bio_hub.location_desc') }}
              </span>
            </div>
          </div>
          <BaseIcon
            name="arrow-up-right"
            class="w-4 h-4 text-gray-400 group-hover:text-white transition-colors shrink-0"
            :class="locale === 'ar' ? '-scale-x-100' : ''"
          />
        </a>

        <!-- Unified Contact Numbers Dropdown (when additional phones exist) -->
        <div
          v-if="hasAdditionalPhones && contactPhones.length > 0"
          class="w-full rounded-2xl bg-white/[0.06] border border-white/10 backdrop-blur-md overflow-hidden transition-colors"
          :class="contactsOpen ? 'border-white/20' : 'hover:border-white/20'"
        >
          <button
            type="button"
            @click="contactsOpen = !contactsOpen"
            class="w-full p-3.5 hover:bg-white/[0.06] flex items-center justify-between gap-3 transition-colors cursor-pointer"
            :aria-expanded="contactsOpen"
          >
            <div class="flex items-center gap-3 min-w-0">
              <div class="w-10 h-10 rounded-xl bg-blue-500/15 border border-blue-500/30 text-blue-400 flex items-center justify-center shrink-0">
                <BaseIcon name="phone-call" class="w-5 h-5" />
              </div>
              <div class="flex flex-col min-w-0 text-right" :class="locale === 'en' ? '!text-left' : ''">
                <span class="text-sm font-bold text-white truncate">
                  {{ $t('bio_hub.contact_numbers') }}
                </span>
                <span class="text-[11px] text-gray-400 font-bold dir-ltr self-start">
                  {{ contactPhones[0]?.number }}
                </span>
              </div>
            </div>

            <div class="flex items-center gap-2 shrink-0">
              <span class="min-w-[24px] h-6 px-2 rounded-full bg-white/10 text-white text-[11px] font-black flex items-center justify-center">
                {{ contactPhones.length }}
              </span>
              <BaseIcon
                name="chevron-down"
                class="w-4 h-4 text-gray-300 transition-transform duration-300"
                :class="contactsOpen ? 'rotate-180' : ''"
              />
            </div>
          </button>

          <div
            class="grid transition-all duration-300 ease-out"
            :class="contactsOpen ? 'grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0'"
          >
            <div class="overflow-hidden">
              <div class="divide-y divide-white/10 border-t border-white/10">
                <div
                  v-for="(item, idx) in contactPhones"
                  :key="idx"
                  class="px-4 py-3 flex items-center justify-between gap-3"
                >
                  <div class="flex flex-col min-w-0 text-right" :class="locale === 'en' ? '!text-left' : ''">
                    <span class="text-xs font-bold text-white truncate">
                      {{ item.label }}
                    </span>
                    <span class="text-[11px] text-gray-400 font-bold dir-ltr self-start">
                      {{ item.number }}
                    </span>
                  </div>
                  <div class="flex items-center gap-2 shrink-0">
                    <a
                      :href="`tel:${item.number}`"
                      class="w-9 h-9 rounded-xl bg-blue-500/15 hover:bg-blue-500/30 border border-blue-500/30 text-blue-400 flex items-center justify-center transition-all active:scale-95"
                      :aria-label="$t('bio_hub.call_us')"
                      :title="$t('bio_hub.call_us')"
                    >
                      <BaseIcon name="phone-call" class="w-4 h-4" />
                    </a>
                    <a
                      v-if="item.whatsappHref"
                      :href="item.whatsappHref"
                      target="_blank"
                      rel="noopener noreferrer"
                      class="w-9 h-9 rounded-xl bg-green-500/15 hover:bg-green-500/30 border border-green-500/30 text-green-400 flex items-center justify-center transition-all active:scale-95"
                      :aria-label="$t('bio_hub.whatsapp')"
                      :title="$t('bio_hub.whatsapp')"
                    >
                      <BaseIcon name="whatsapp" solid class="w-4 h-4" />
                    </a>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        <!-- Single-Phone Default Cards (when no additional phones configured) -->
        <template v-else>
          <!-- Phone Call Card -->
          <a
            v-if="restaurant.social_phone"
            :href="`tel:${restaurant.social_phone}`"
            class="w-full p-3.5 rounded-2xl bg-white/[0.06] hover:bg-white/[0.12] border border-white/10 hover:border-white/20 backdrop-blur-md flex items-center justify-between transition-all duration-200 active:scale-[0.98] group"
          >
            <div class="flex items-center gap-3">
              <div class="w-10 h-10 rounded-xl bg-blue-500/15 border border-blue-500/30 text-blue-400 flex items-center justify-center shrink-0">
                <BaseIcon name="phone-call" class="w-5 h-5" />
              </div>
              <div class="flex flex-col text-right" :class="locale === 'en' ? '!text-left' : ''">
                <span class="text-sm font-bold text-white group-hover:text-blue-300 transition-colors">
                  {{ $t('bio_hub.call_us') }}
                </span>
                <span class="text-[11px] text-gray-400 font-bold dir-ltr self-start">
                  {{ restaurant.social_phone }}
                </span>
              </div>
            </div>
            <BaseIcon
              name="arrow-up-right"
              class="w-4 h-4 text-gray-400 group-hover:text-white transition-colors shrink-0"
              :class="locale === 'ar' ? '-scale-x-100' : ''"
            />
          </a>

          <!-- WhatsApp Direct Card -->
          <a
            v-if="whatsappUrl"
            :href="whatsappUrl"
            target="_blank"
            rel="noopener noreferrer"
            class="w-full p-3.5 rounded-2xl bg-white/[0.06] hover:bg-white/[0.12] border border-white/10 hover:border-white/20 backdrop-blur-md flex items-center justify-between transition-all duration-200 active:scale-[0.98] group"
          >
            <div class="flex items-center gap-3">
              <div class="w-10 h-10 rounded-xl bg-green-500/15 border border-green-500/30 text-green-400 flex items-center justify-center shrink-0">
                <BaseIcon name="whatsapp" solid class="w-5 h-5" />
              </div>
              <div class="flex flex-col text-right" :class="locale === 'en' ? '!text-left' : ''">
                <span class="text-sm font-bold text-white group-hover:text-green-300 transition-colors">
                  {{ $t('bio_hub.whatsapp') }}
                </span>
                <span class="text-[11px] text-gray-400 font-medium">
                  {{ $t('bio_hub.whatsapp_desc') }}
                </span>
              </div>
            </div>
            <BaseIcon
              name="arrow-up-right"
              class="w-4 h-4 text-gray-400 group-hover:text-white transition-colors shrink-0"
              :class="locale === 'ar' ? '-scale-x-100' : ''"
            />
          </a>
        </template>
      </div>

      <!-- Social Media Section (Instagram, Facebook, TikTok) -->
      <div
        v-if="hasAnySocial"
        class="w-full flex flex-col items-center gap-3 pt-2"
      >
        <span class="text-[11px] font-bold text-gray-400 uppercase tracking-widest">
          {{ $t('bio_hub.follow_us') }}
        </span>

        <div class="flex items-center justify-center gap-3 flex-wrap">
          <!-- Instagram -->
          <a
            v-if="restaurant.social_instagram"
            :href="formatSocialUrl('instagram', restaurant.social_instagram)"
            
            rel="noopener noreferrer"
            class="w-12 h-12 rounded-2xl bg-gradient-to-tr from-amber-500/10 via-pink-500/10 to-purple-500/10 hover:from-amber-500/25 hover:via-pink-500/25 hover:to-purple-500/25 border border-pink-500/30 text-pink-400 flex items-center justify-center transition-all duration-200 active:scale-95 shadow-sm"
            aria-label="Instagram"
          >
            <BaseIcon name="instagram" class="w-5 h-5" />
          </a>

          <!-- Facebook -->
          <a
            v-if="restaurant.social_facebook"
            :href="formatSocialUrl('facebook', restaurant.social_facebook)"
            
            rel="noopener noreferrer"
            class="w-12 h-12 rounded-2xl bg-blue-600/10 hover:bg-blue-600/20 border border-blue-500/30 text-blue-400 flex items-center justify-center transition-all duration-200 active:scale-95 shadow-sm"
            aria-label="Facebook"
          >
            <BaseIcon name="facebook" class="w-5 h-5" />
          </a>

          <!-- TikTok -->
          <a
            v-if="restaurant.social_tiktok"
            :href="formatSocialUrl('tiktok', restaurant.social_tiktok)"
            
            rel="noopener noreferrer"
            class="w-12 h-12 rounded-2xl bg-white/[0.08] hover:bg-white/[0.16] border border-white/20 text-white flex items-center justify-center transition-all duration-200 active:scale-95 shadow-sm"
            aria-label="TikTok"
          >
            <BaseIcon name="tiktok" class="w-5 h-5" />
          </a>
        </div>
      </div>
    </main>

    <!-- Footer: Powered by MenuJet -->
    <footer class="relative z-10 w-full py-5 text-center flex flex-col items-center justify-center gap-1 border-t border-white/5">
      <div class="inline-flex items-center gap-1.5 text-xs font-semibold text-gray-500">
        <span>{{ $t('bio_hub.powered_by') }}</span>
        <a href="https://getmenujet.com"  rel="noopener noreferrer" class="text-white font-black tracking-wide">MenuJet</a>
      </div>
    </footer>
  </div>
</template>

<script setup>
import { computed, onBeforeUnmount, ref } from 'vue';
import { useI18n } from 'vue-i18n';
import { buildWhatsAppUrl } from '~/utils/helpers';
import instapayLogo from '~/assets/instapay-logo.png';
import vodafoneCashLogo from '~/assets/vodafone-cash-logo.png';

const contactsOpen = ref(false);
const copiedKey = ref('');
let copyResetTimer = null;
const { $toast } = useNuxtApp();

const props = defineProps({
  restaurant: {
    type: Object,
    required: true,
  },
  locale: {
    type: String,
    default: 'ar',
  },
});

defineEmits(['openMenu']);

const { t, locale: i18nLocale, setLocale } = useI18n();

const toggleLocale = () => {
  const next = props.locale === 'ar' ? 'en' : 'ar';
  if (setLocale) {
    setLocale(next);
  } else {
    i18nLocale.value = next;
  }
};

const brandColor = computed(() => props.restaurant?.primary_color || '#ea580c');

const isServicesMode = computed(() => props.restaurant?.business_type === 'services');

const hasMenuItems = computed(
  () => Array.isArray(props.restaurant?.menu_items) && props.restaurant.menu_items.length > 0,
);

const instapayAccount = computed(() => String(props.restaurant?.instapay_account || '').trim());
const vodafoneCashNumber = computed(() => String(props.restaurant?.vodafone_cash_number || '').trim());

const instapayDirectUrl = computed(() => {
  const val = instapayAccount.value;
  if (!val) return '';
  if (/^https?:\/\//i.test(val)) return val;
  if (/^(www\.)?ipn\.eg\//i.test(val)) return `https://${val}`;
  return '';
});

const instapayDisplayValue = computed(() => {
  const val = instapayAccount.value;
  if (!val) return '';
  const match = val.match(/ipn\.eg\/[a-z]+\/([^/?#]+)\/instapay/i);
  if (match?.[1]) return `${match[1]}@instapay`;
  return val;
});

const handleInstapayCardClick = () => {
  if (instapayDirectUrl.value && typeof window !== 'undefined') {
    window.open(instapayDirectUrl.value, '_blank', 'noopener,noreferrer');
    return;
  }
  copyPaymentValue('instapay', instapayDisplayValue.value);
};

const showQuickPayment = computed(() => {
  const hasPaymentInfo = Boolean(instapayAccount.value || vodafoneCashNumber.value);
  if (!hasPaymentInfo) return false;
  if (!hasMenuItems.value) return true;
  return props.restaurant?.bio_hub_show_payment === true;
});

const copyPaymentValue = async (key, value, toastMessage) => {
  if (typeof window === 'undefined' || !value) return;
  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(value);
    } else {
      const textarea = document.createElement('textarea');
      textarea.value = value;
      textarea.setAttribute('readonly', '');
      textarea.style.position = 'fixed';
      textarea.style.opacity = '0';
      document.body.appendChild(textarea);
      textarea.select();
      document.execCommand('copy');
      document.body.removeChild(textarea);
    }
    copiedKey.value = key;
    $toast?.success?.(toastMessage || t('bio_hub.copied_btn'));
    if (copyResetTimer) clearTimeout(copyResetTimer);
    copyResetTimer = setTimeout(() => {
      if (copiedKey.value === key) copiedKey.value = '';
    }, 2200);
  } catch {
    // Ignore clipboard permission errors
  }
};

const sharePage = async () => {
  if (typeof window === 'undefined') return;
  const url = window.location.href;
  if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
    try {
      await navigator.share({
        title: displayName.value || 'MenuJet',
        url,
      });
      return;
    } catch (err) {
      if (err?.name === 'AbortError') return;
    }
  }
  await copyPaymentValue('share', url, t('bio_hub.link_copied'));
};

onBeforeUnmount(() => {
  if (copyResetTimer) clearTimeout(copyResetTimer);
});

const displayName = computed(() => {
  if (props.locale === 'en' && props.restaurant?.business_name_en) {
    return props.restaurant.business_name_en;
  }
  return props.restaurant?.business_name || '';
});

const formatUrl = (url) => {
  if (!url) return '#';
  if (url.startsWith('http://') || url.startsWith('https://')) return url;
  return `https://${url}`;
};

const formatSocialUrl = (platform, value) => {
  if (!value) return '#';
  const clean = value.trim();
  if (clean.startsWith('http://') || clean.startsWith('https://')) return clean;
  
  if (platform === 'instagram') {
    return `https://instagram.com/${clean.replace(/^@/, '')}`;
  }
  if (platform === 'facebook') {
    return `https://facebook.com/${clean}`;
  }
  if (platform === 'tiktok') {
    return `https://tiktok.com/@${clean.replace(/^@/, '')}`;
  }
  return formatUrl(clean);
};

const whatsappUrl = computed(() => {
  const number = props.restaurant?.whatsapp_number || props.restaurant?.social_phone;
  return buildWhatsAppUrl(number) || null;
});

const receiptWhatsappUrl = computed(() => {
  const number = props.restaurant?.whatsapp_number || props.restaurant?.social_phone;
  return buildWhatsAppUrl(number, t('bio_hub.receipt_whatsapp_msg')) || null;
});

const additionalPhonesNormalized = computed(() => {
  const raw = props.restaurant?.additional_phones;
  if (!Array.isArray(raw)) return [];
  return raw
    .map((item) => {
      const number = String(item?.number || '').trim();
      if (!number) return null;
      return {
        label: String(item?.label || '').trim() || t('bio_hub.call_us'),
        number,
        whatsappHref: item?.has_whatsapp !== false ? buildWhatsAppUrl(number) : '',
      };
    })
    .filter(Boolean);
});

const hasAdditionalPhones = computed(() => additionalPhonesNormalized.value.length > 0);

const contactPhones = computed(() => {
  const list = [];
  const seen = new Set();

  const pushUnique = (label, number, hasWhatsapp) => {
    const clean = String(number || '').trim();
    if (!clean) return;
    const key = clean.replace(/\D/g, '');
    if (key && seen.has(key)) return;
    if (key) seen.add(key);
    list.push({
      label,
      number: clean,
      whatsappHref: hasWhatsapp ? buildWhatsAppUrl(clean) : '',
    });
  };

  const primaryCall = props.restaurant?.social_phone;
  const primaryWa = props.restaurant?.whatsapp_number;

  if (primaryWa) {
    pushUnique(t('bio_hub.main_number'), primaryWa, true);
  }
  if (primaryCall) {
    pushUnique(t('bio_hub.call_us'), primaryCall, false);
  }

  for (const extra of additionalPhonesNormalized.value) {
    pushUnique(extra.label, extra.number, Boolean(extra.whatsappHref));
  }

  return list;
});

const hasAnySocial = computed(() => {
  return Boolean(
    props.restaurant?.social_instagram ||
    props.restaurant?.social_facebook ||
    props.restaurant?.social_tiktok
  );
});
</script>
