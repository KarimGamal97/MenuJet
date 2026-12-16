<template>
  <div
    class="relative bg-white p-4 border-b border-gray-100 flex justify-between items-center rounded-[2rem] transition-all select-none"
    :class="[
      item.available === false && !isAdmin
        ? 'opacity-60 grayscale-[35%] bg-gray-50/80 cursor-not-allowed active:scale-100'
        : 'cursor-pointer active:scale-[0.98]'
    ]"
    @click="handleCardClick"
  >
    <!-- Badge on top left -->
    <span
      v-if="(item.badge || hasDiscount) && (isAdmin || item.available !== false)"
      class="absolute top-0 left-0 bg-red-600 text-white text-[10px] font-black px-4 py-1.5 rounded-tl-[2rem] rounded-br-2xl uppercase tracking-wider shadow-sm z-10 pointer-events-none"
    >
      {{ item.badge || $t("menu.discount_off", { percent: discountPercent }) }}
    </span>

    <div class="flex items-center gap-4 text-right min-w-0 flex-1">
      <div
        v-if="item.image && !imageError"
        class="relative w-16 h-16 rounded-2xl overflow-hidden bg-gray-100 shadow-sm border border-gray-50 shrink-0"
      >
        <div
          v-if="!imageLoaded"
          class="absolute inset-0 bg-gradient-to-br from-gray-200 via-gray-100 to-gray-200 animate-pulse flex items-center justify-center z-10"
        >
          <BaseIcon name="photo" class="w-6 h-6 text-gray-300/80" />
        </div>
        <img
          ref="imgRef"
          :src="item.image"
          :alt="item.name"
          loading="lazy"
          decoding="async"
          @load="imageLoaded = true"
          @error="imageError = true; imageLoaded = true"
          class="w-full h-full object-cover transition-all duration-300 group-hover:scale-105"
          :class="imageLoaded ? 'opacity-100 scale-100' : 'opacity-0 scale-95'"
        />
      </div>
      <div
        v-else
        class="w-16 h-16 rounded-2xl bg-gray-50 flex items-center justify-center text-gray-300 border border-gray-100 shrink-0"
      >
        <BaseIcon name="photo" class="w-8 h-8 text-gray-300" />
      </div>

      <div class="min-w-0 flex-1">
        <h3
          class="font-bold text-gray-800 line-clamp-1 truncate min-w-0 text-sm mt-1"
        >
          {{ item.name }}
          <!-- <span class="text-orange-600 text-xs"> ({{ item.size }})</span> -->
        </h3>
        <div v-if="item.description" class="text-gray-400 text-xs line-clamp-2">
          {{ item.description }}
        </div>
        <div
          v-if="displayPrice"
          class="flex items-center flex-wrap gap-2 mt-1"
        >
          <p
            class="font-black text-xs transition-colors"
            :class="item.available === false && !isAdmin ? 'text-gray-400' : 'text-orange-600'"
          >
            {{ displayPrice }} {{ $t("currency") }}
          </p>
          <span
            v-if="hasDiscount"
            class="text-[11px] font-bold text-gray-400 line-through"
          >
            {{ oldPrice }} {{ $t("currency") }}
          </span>
          <span
            v-if="hasDiscount && item.badge"
            class="text-[10px] font-black text-red-600 bg-red-50 px-1.5 py-0.5 rounded-lg"
          >
            -{{ discountPercent }}%
          </span>
        </div>
      </div>
    </div>

    <!-- Actions Area -->
    <div
      class="flex flex-col items-end gap-2 shrink-0 ms-3"
      :class="item.available === false && !isAdmin ? 'self-start mt-1' : ''"
    >
      <!-- Admin Mode: Edit/Delete -->
      <div v-if="canManageRestaurantRole(userRole)" class="flex gap-2">
        <BaseButton
          @click.stop="emit('edit', item)"
          variant="outline"
          icon="edit"
          class="!w-9 !h-9 !p-0 !rounded-xl"
        />
        <BaseButton
          @click.stop="emit('delete', item.id)"
          variant="outline"
          icon="trash"
          class="!w-9 !h-9 !p-0 !rounded-xl !text-red-500 hover:!bg-red-500 hover:!text-white"
        />
      </div>

      <!-- Public Mode: Favorite & Add to Cart / Unavailable -->
      <div v-else-if="!isAdmin" class="flex items-center gap-1.5 shrink-0">
        <button
          v-if="showFavorite && (item.available !== false || isFavorite)"
          type="button"
          :title="isFavorite ? $t('menu.remove_from_favorites') : $t('menu.add_to_favorites')"
          :aria-label="isFavorite ? $t('menu.remove_from_favorites') : $t('menu.add_to_favorites')"
          :aria-pressed="isFavorite"
          @click.stop="emit('toggle-favorite', item.id)"
          :class="[
            'w-9 h-9 rounded-xl flex items-center justify-center transition-all duration-200 active:scale-90 cursor-pointer shrink-0',
            isFavorite
              ? 'text-rose-500 scale-110'
              : 'text-gray-400 hover:text-rose-500',
          ]"
        >
          <BaseIcon
            :name="isFavorite ? 'heart-solid' : 'heart'"
            :solid="isFavorite"
            class="w-5 h-5"
          />
        </button>

        <BaseButton
          v-if="allowOrdering && item.available !== false"
          @click.stop="emit('select', item)"
          variant="ghost"
          icon="plus"
          class="!w-9 !h-9 !p-0 !rounded-xl text-orange-600 hover:bg-orange-50 active:scale-95"
        />

        <span
          v-else-if="item.available === false"
          class="inline-flex items-center text-[10px] sm:text-[11px] font-black text-red-600 bg-red-50 border border-red-200/80 px-2.5 py-1 rounded-xl whitespace-nowrap shadow-2xs select-none"
        >
          {{ $t("menu.item_unavailable") }}
        </span>
      </div>

      <!-- Admin Mode: Availability Badge -->
      <span
        v-if="isAdmin && item.available === false"
        class="text-[9px] bg-gray-100 text-gray-400 px-2 py-1 rounded-lg font-bold text-center uppercase"
      >
        {{ $t("admin.hidden") }}
      </span>
    </div>
  </div>
</template>

<script setup>
const { addToCart } = useCart();
const imgRef = ref(null);
const imageError = ref(false);
const imageLoaded = ref(false);

const syncImageState = () => {
  const el = imgRef.value;
  if (el && el.complete && el.naturalWidth > 0) {
    imageLoaded.value = true;
  }
};

onMounted(() => {
  syncImageState();
});

const props = defineProps({
  item: {
    type: Object,
    required: true,
  },
  isAdmin: {
    type: Boolean,
    default: false,
  },
  userRole: {
    type: String,
    default: null,
  },
  allowOrdering: {
    type: Boolean,
    default: true,
  },
  showFavorite: {
    type: Boolean,
    default: false,
  },
  isFavorite: {
    type: Boolean,
    default: false,
  },
});

const emit = defineEmits(["edit", "delete", "select", "toggle-favorite"]);

watch(
  () => props.item.image,
  () => {
    imageError.value = false;
    imageLoaded.value = false;
    nextTick(syncImageState);
  }
);

const displayPrice = computed(() => {
  if (props.item.prices && typeof props.item.prices === 'object') {
    if (props.item.prices.fixed) return props.item.prices.fixed;
    const numericPrices = Object.values(props.item.prices)
      .map(Number)
      .filter((n) => !isNaN(n) && n > 0);
    if (numericPrices.length > 0) {
      return Math.min(...numericPrices);
    }
  }
  return props.item.price || null;
});

const oldPrice = computed(() => Number(props.item.old_price || 0));

const hasDiscount = computed(() => {
  const current = Number(displayPrice.value || 0);
  return current > 0 && oldPrice.value > current;
});

const discountPercent = computed(() => {
  if (!hasDiscount.value) return 0;
  if (Number(props.item.discount_percent || 0) > 0) {
    return Math.round(Number(props.item.discount_percent));
  }
  const current = Number(displayPrice.value || 0);
  return Math.round(((oldPrice.value - current) / oldPrice.value) * 100);
});

const handleCardClick = () => {
  if (props.isAdmin) {
    if (canManageRestaurantRole(props.userRole)) {
      emit("edit", props.item);
    }
  } else {
    // Public view: select item if available
    if (props.item.available !== false) {
      emit("select", props.item);
    }
  }
};
</script>
