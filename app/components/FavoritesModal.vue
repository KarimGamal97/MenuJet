<template>
  <Teleport to="body">
    <div
      v-if="isOpen"
      class="fixed inset-0 z-[200] flex items-end sm:items-center justify-center p-4 brand-theme-scope"
      :style="{ '--p-color': primaryColor }"
      dir="rtl"
    >
      <div
        class="absolute inset-0 bg-black/40 backdrop-blur-sm touch-none"
        @click="$emit('close')"
      />

      <div
        class="relative w-full sm:max-w-md bg-white rounded-t-[2.5rem] sm:rounded-[2.5rem] shadow-2xl z-10 max-h-[85vh] flex flex-col overflow-hidden animate-in slide-in-from-bottom sm:zoom-in duration-300"
      >
        <div
          class="flex items-center justify-between px-6 py-5 border-b border-gray-50"
        >
          <h2 class="text-xl font-black text-gray-800 flex items-center gap-3">
            <div
              class="w-10 h-10 bg-rose-50 rounded-2xl flex items-center justify-center text-rose-500 shrink-0"
            >
              <BaseIcon name="heart-solid" solid class="w-5 h-5" />
            </div>
            <span>{{ $t("menu.favorites_category") }}</span>
            <span
              v-if="items.length > 0"
              class="text-xs font-black px-2.5 py-0.5 rounded-full bg-rose-50 text-rose-600 border border-rose-100"
            >
              {{ items.length }}
            </span>
          </h2>
          <button
            type="button"
            @click="$emit('close')"
            class="w-10 h-10 flex items-center justify-center rounded-2xl bg-gray-50 text-gray-400 hover:bg-gray-100 transition-colors cursor-pointer"
          >
            <BaseIcon name="close" class="w-5 h-5" />
          </button>
        </div>

        <div class="flex-1 overflow-y-auto overscroll-contain p-4 sm:p-5 space-y-3 custom-scrollbar bg-gray-50/70">
          <div v-if="items.length === 0" class="text-center py-12 px-4">
            <div class="flex justify-center mb-5">
              <div
                class="w-20 h-20 rounded-3xl bg-rose-50/80 flex items-center justify-center text-rose-300"
              >
                <BaseIcon name="heart" class="w-10 h-10" />
              </div>
            </div>
            <p class="text-gray-700 font-black text-base mb-1.5">
              {{ $t("menu.favorites_empty") }}
            </p>
            <p class="text-gray-400 font-bold text-xs leading-relaxed max-w-xs mx-auto">
              {{ $t("menu.favorites_empty_hint") }}
            </p>
          </div>

          <MenuItemCard
            v-for="item in items"
            :key="item.id"
            :item="item"
            :allowOrdering="allowOrdering"
            :showFavorite="true"
            :isFavorite="true"
            class="border border-gray-100 shadow-2xs"
            @select="$emit('select', $event)"
            @toggle-favorite="$emit('toggle-favorite', $event)"
          />
        </div>
      </div>
    </div>
  </Teleport>
</template>

<script setup>
const props = defineProps({
  isOpen: Boolean,
  items: { type: Array, default: () => [] },
  allowOrdering: { type: Boolean, default: true },
  primaryColor: { type: String, default: "#ea580c" },
});

defineEmits(["close", "select", "toggle-favorite"]);
useBodyScrollLock(() => props.isOpen);
</script>
