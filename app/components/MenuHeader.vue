<template>
  <header
    :class="[
      'relative z-30 transition-all duration-300 h-16',
      restaurant?.bio_hub_cover ? '' : 'bg-orange-600',
    ]"
    :style="
      restaurant?.bio_hub_cover
        ? { backgroundColor: 'transparent' }
        : restaurant?.primary_color
          ? { backgroundColor: restaurant.primary_color }
          : {}
    "
  >
    <div
      class="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 py-2 flex justify-between items-center h-full"
    >
      <!-- Brand Logo & Status -->
      <div class="flex items-center gap-3 min-w-0">
        <!-- Client Logo if uploaded -->
        <div
          v-if="restaurant?.logo"
          class="w-10 h-10 sm:w-11 sm:h-11 rounded-xl overflow-hidden bg-white/15 p-0.5 border border-white/30 shadow-md shrink-0 flex items-center justify-center transition-transform hover:scale-105"
        >
          <img
            :src="restaurant.logo"
            :alt="restaurant.business_name"
            class="w-full h-full object-cover rounded-[10px]"
          />
        </div>

        <div class="flex flex-col items-start min-w-0">
          <div
            class="flex items-center max-w-full overflow-hidden transition-transform mb-1"
          >
            <h1 class="text-white font-black capitalize text-lg sm:text-xl leading-none truncate">
              {{ restaurant.business_name }}
            </h1>
          </div>

          <!-- Status Badge below Logo -->
          <div
            v-if="isOpen !== false"
            class="inline-flex items-center gap-1.5 bg-green-50 h-5 px-2.5 rounded-full leading-none"
          >
            <span class="relative flex h-1.5 w-1.5 shrink-0">
              <span
                class="animate-ping absolute inline-flex h-full w-full rounded-full bg-green-400 opacity-75"
              ></span>
              <span
                class="relative inline-flex rounded-full h-1.5 w-1.5 bg-green-500"
              ></span>
            </span>
            <span
              class="text-[10px] leading-none translate-y-[1px] font-black text-green-600 whitespace-nowrap uppercase tracking-tight"
            >
              {{ $t("admin.status_available") }}
            </span>
          </div>
          <div
            v-else
            class="inline-flex items-center gap-1.5 bg-gray-50 h-5 px-2.5 rounded-full leading-none opacity-70"
          >
            <span class="inline-flex rounded-full h-1.5 w-1.5 bg-gray-300 shrink-0"></span>
            <span
              class="text-[10px] leading-none translate-y-[1px] font-black text-gray-400 whitespace-nowrap uppercase tracking-tight"
            >
              {{ $t("admin.status_closed") }}
            </span>
          </div>
        </div>
      </div>

      <!-- MenuJet Brand Logo Link (vertically centered with logo, name & status badge) -->
      <NuxtLink
        to="/"
        dir="ltr"
        class="inline-flex items-center shrink-0 hover:opacity-90 transition-all active:scale-95 select-none"
        title="MenuJet"
      >
        <img
          src="~/assets/navbar-logo-dark.svg"
          alt="MenuJet"
          class="h-6 sm:h-7 w-auto object-contain drop-shadow-[0_1px_2px_rgba(0,0,0,0.35)]"
        />
      </NuxtLink>

      <!-- Previous Orders Button (Commented out from top header as requested) -->
      <!--
      <button
        @click="showHistory = true"
        class="flex items-center gap-1.5 px-3 py-1.5 bg-gray-50/40 hover:bg-orange-50 rounded-2xl transition-all active:scale-95 group border border-gray-100/50 shadow-sm pr-1.5"
        aria-label="Previous Orders"
      >
        <div
          class="w-7 h-7 bg-white rounded-lg flex items-center justify-center shadow-sm group-hover:scale-105 transition-transform"
        >
          <BaseIcon name="history" class="w-4 h-4 text-orange-600" />
        </div>
        <div class="flex gap-1 items-start leading-none ml-1">
          <span class="text-[10px] font-black text-gray-800">
            {{ $t("history.title") }}
          </span>
        </div>
      </button>
      -->
    </div>
  </header>
</template>

<script setup>
const props = defineProps({
  restaurant: { type: Object, default: () => ({}) },
  locale: { type: String, default: "ar" },
  isOpen: { type: Boolean, default: true },
  isBioHubAllowed: { type: Boolean, default: false },
});

const emit = defineEmits(["openBioHub"]);
</script>
