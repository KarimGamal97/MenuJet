<template>
  <Teleport to="body">
    <Transition name="modal">
      <div
        v-if="isOpen"
        class="fixed inset-0 z-[220] flex items-end sm:items-center justify-center brand-theme-scope"
        :style="{ '--p-color': primaryColor }"
        dir="rtl"
      >
        <!-- Backdrop -->
        <div
          class="absolute inset-0 bg-black/40 backdrop-blur-sm touch-none"
          @click="$emit('close')"
        />

        <!-- Modal Sheet -->
        <div
          class="relative w-full sm:max-w-sm bg-white rounded-t-[2.5rem] sm:rounded-[2rem] overflow-hidden shadow-2xl max-h-[92vh] flex flex-col"
        >
          <!-- Item Image / Header -->
          <div class="relative h-52 bg-gray-100 overflow-hidden">
            <template v-if="item.image && !modalImgError">
              <div
                v-if="!modalImgLoaded"
                class="absolute inset-0 bg-gradient-to-br from-gray-200 via-gray-100 to-gray-200 animate-pulse flex items-center justify-center z-10"
              >
                <BaseIcon name="photo" class="w-12 h-12 text-gray-300/80" />
              </div>
              <img
                ref="modalImgRef"
                :src="item.image"
                :alt="item.name"
                decoding="async"
                @load="modalImgLoaded = true"
                @error="modalImgError = true; modalImgLoaded = true"
                class="w-full h-full object-cover transition-opacity duration-300"
                :class="modalImgLoaded ? 'opacity-100' : 'opacity-0'"
              />
            </template>
            <div
              v-else
              class="w-full h-full flex items-center justify-center bg-gradient-to-br from-orange-50 to-gray-50"
            >
              <BaseIcon name="photo" class="w-16 h-16 text-gray-200" />
            </div>
            <!-- Favorite Button -->
            <button
              v-if="showFavorite && item?.id"
              type="button"
              :title="isFavorite ? $t('menu.remove_from_favorites') : $t('menu.add_to_favorites')"
              :aria-label="isFavorite ? $t('menu.remove_from_favorites') : $t('menu.add_to_favorites')"
              :aria-pressed="isFavorite"
              @click.stop="emit('toggle-favorite', item.id)"
              :class="[
                'absolute top-4 right-4 w-9 h-9 bg-white/85 backdrop-blur-sm rounded-xl flex items-center justify-center transition-all shadow-sm active:scale-90 cursor-pointer z-20',
                isFavorite ? 'text-rose-500 hover:bg-rose-50' : 'text-gray-400 hover:text-rose-500',
              ]"
            >
              <BaseIcon
                :name="isFavorite ? 'heart-solid' : 'heart'"
                :solid="isFavorite"
                class="w-5 h-5"
              />
            </button>
            <!-- Close Button -->
            <button
              @click="$emit('close')"
              class="absolute top-4 left-4 w-9 h-9 bg-white/80 backdrop-blur-sm rounded-xl flex items-center justify-center text-gray-500 hover:text-gray-800 transition-colors shadow-sm"
            >
              <BaseIcon name="close" class="w-4 h-4" />
            </button>
          </div>

          <!-- Content -->
          <div class="p-6 space-y-4 overflow-y-auto overscroll-contain custom-scrollbar flex-1 pb-10">
            <!-- Name + Description -->
            <div class="pb-1">
              <h2 class="text-xl font-black text-gray-800">{{ item.name }}</h2>
              <p
                v-if="item.description"
                class="text-gray-400 text-sm mt-1 leading-relaxed"
              >
                {{ item.description }}
              </p>
            </div>

            <!-- Quantity -->
            <div
              v-if="canPlaceOrder"
              class="flex items-center justify-between bg-gray-50 rounded-2xl p-3"
            >
              <span class="text-sm font-bold text-gray-500">{{
                $t("admin.quantity")
              }}</span>
              <div class="flex items-center gap-4">
                <button
                  @click="decrease"
                  class="w-9 h-9 rounded-xl bg-white border border-gray-200 flex items-center justify-center font-bold text-gray-600 hover:border-orange-400 hover:text-orange-600 transition-colors active:scale-95 shadow-sm"
                >
                  −
                </button>
                <span
                  class="text-lg font-black text-gray-800 w-5 text-center"
                  >{{ qty }}</span
                >
                <button
                  @click="qty++"
                  class="w-9 h-9 rounded-xl bg-orange-600 flex items-center justify-center font-bold text-white hover:bg-orange-700 transition-colors active:scale-95 shadow-md shadow-orange-200"
                >
                  +
                </button>
              </div>
            </div>

            <!-- Size Selector -->
            <div
              v-if="pricingType === 'size'"
              class="bg-gray-50 rounded-2xl p-3"
            >
              <p class="text-sm font-bold text-gray-500 mb-2">
                {{ $t("admin.size") }}
              </p>
              <div class="flex gap-2">
                <button
                  v-for="s in availableSizes"
                  :key="s"
                  @click="selectedSize = s"
                  :class="[
                    'flex-1 py-2.5 rounded-xl font-black text-xs uppercase tracking-wider transition-all border-2 active:scale-95',
                    selectedSize === s
                      ? 'bg-orange-600 text-white border-orange-600 shadow-md shadow-orange-200'
                      : 'bg-white text-gray-400 border-gray-200 hover:border-orange-300 hover:text-orange-500',
                  ]"
                >
                  {{ s }}
                </button>
              </div>
            </div>

            <!-- Patty Selector -->
            <div
              v-else-if="pricingType === 'patty'"
              class="bg-gray-50 rounded-2xl p-3"
            >
              <p class="text-sm font-bold text-gray-500 mb-2">
                {{ $t("admin.by_patty") }}
              </p>
              <div class="flex gap-2">
                <button
                  v-for="p in availablePatties"
                  :key="p"
                  @click="selectedPatty = p"
                  :class="[
                    'flex-1 py-2.5 rounded-xl font-black text-xs uppercase tracking-wider transition-all border-2 active:scale-95',
                    selectedPatty === p
                      ? 'bg-orange-600 text-white border-orange-600 shadow-md shadow-orange-200'
                      : 'bg-white text-gray-400 border-gray-200 hover:border-orange-300 hover:text-orange-500',
                  ]"
                >
                  {{ $t(`admin.patty_${p}`) }}
                </button>
              </div>
            </div>

            <!-- Count / Weight / Variant Selector -->
            <div
              v-else-if="pricingType === 'count'"
              class="bg-gray-50 rounded-2xl p-3"
            >
              <p class="text-sm font-bold text-gray-500 mb-2">
                {{ variantSectionLabel }}
              </p>
              <div class="flex gap-2 flex-wrap">
                <button
                  v-for="entry in countEntries"
                  :key="entry.label"
                  @click="selectedCount = entry.label"
                  :class="[
                    'flex-1 min-w-[70px] py-2.5 rounded-xl font-black text-xs transition-all border-2 active:scale-95',
                    selectedCount === entry.label
                      ? 'bg-orange-600 text-white border-orange-600 shadow-md shadow-orange-200'
                      : 'bg-white text-gray-400 border-gray-200 hover:border-orange-300 hover:text-orange-500',
                  ]"
                >
                  {{ entry.label }}
                </button>
              </div>
            </div>

            <!-- Extras (Add-ons) -->
            <div v-if="item.extras?.length" class="bg-gray-50 rounded-2xl p-3">
              <button 
                @click="showExtras = !showExtras"
                class="flex items-center justify-between w-full focus:outline-none"
              >
                <p class="text-sm font-bold text-gray-500">
                  {{ $t('cart.extras_title') }}
                </p>
                <div class="w-8 h-8 rounded-xl bg-white border border-gray-200 flex items-center justify-center text-gray-400 transition-colors">
                  <BaseIcon 
                    name="chevron-down" 
                    class="w-4 h-4 transition-transform duration-300"
                    :class="{ 'rotate-180': showExtras }"
                  />
                </div>
              </button>
              
              <div v-show="showExtras" class="mt-3 grid grid-cols-1 gap-2">
                <button
                  v-for="extra in item.extras"
                  :key="extra.name"
                  @click="toggleExtra(extra)"
                  :class="[
                    'flex items-center justify-between p-4 rounded-2xl border-2 transition-all active:scale-[0.98]',
                    selectedExtras.some(e => e.name === extra.name)
                      ? 'bg-orange-50 border-orange-500 shadow-sm'
                      : 'bg-white border-gray-100 hover:border-orange-200'
                  ]"
                >
                  <div class="flex items-center gap-3">
                    <div :class="['w-6 h-6 rounded-lg flex items-center justify-center border-2 transition-all', selectedExtras.some(e => e.name === extra.name) ? 'bg-orange-600 border-orange-600 text-white' : 'border-gray-200 bg-white']">
                      <BaseIcon v-if="selectedExtras.some(e => e.name === extra.name)" name="check" class="w-3.5 h-3.5" />
                    </div>
                    <span :class="['text-xs font-black', selectedExtras.some(e => e.name === extra.name) ? 'text-orange-900' : 'text-gray-700']">{{ extra.name }}</span>
                  </div>
                  <span class="text-xs font-black text-orange-600">+ {{ extra.price }} {{ $t("admin.currency") }}</span>
                </button>
              </div>
            </div>

            <!-- Notes -->
            <div v-if="canPlaceOrder" class="bg-gray-50 rounded-2xl p-3">
              <button 
                @click="showNotes = !showNotes"
                class="flex items-center justify-between w-full focus:outline-none"
              >
                <p class="text-sm font-bold text-gray-500">
                  {{ $t('menu.notes') }}
                </p>
                <div class="w-8 h-8 rounded-xl bg-white border border-gray-200 flex items-center justify-center text-gray-400 transition-colors">
                  <BaseIcon 
                    name="chevron-down" 
                    class="w-4 h-4 transition-transform duration-300"
                    :class="{ 'rotate-180': showNotes }"
                  />
                </div>
              </button>
              
              <div v-show="showNotes" class="mt-3">
                <textarea
                  v-model="notes"
                  :placeholder="$t('menu.notes_placeholder')"
                  maxlength="50"
                  class="w-full bg-white border border-gray-200 rounded-xl p-3 text-sm font-bold text-gray-700 focus:outline-none focus:border-orange-400 transition-colors resize-none"
                  rows="2"
                ></textarea>
                <div class="text-left mt-1 px-1">
                  <span 
                    class="text-[10px] font-bold transition-colors" 
                    :class="notes.length >= 50 ? 'text-red-500' : 'text-gray-400'"
                  >
                    {{ notes.length }} / 50
                  </span>
                </div>
              </div>
            </div>

            <!-- Total -->
            <div
              class="bg-orange-50 rounded-2xl p-3 border border-orange-100 flex items-center justify-between"
            >
              <div class="flex items-center gap-2">
                <p class="text-sm font-bold text-orange-400">
                  {{ canPlaceOrder ? $t("common.total") : $t("common.price") }}
                </p>
                <span
                  v-if="hasDiscount"
                  class="px-2 py-0.5 rounded-lg bg-red-600 text-white text-[10px] font-black"
                >
                  -{{ discountPercent }}%
                </span>
              </div>
              <div class="flex items-baseline gap-2">
                <span
                  v-if="hasDiscount"
                  class="text-xs font-bold text-gray-400 line-through"
                >
                  {{ oldTotal }} {{ $t("admin.currency") }}
                </span>
                <p class="text-xl font-black text-orange-600">
                  {{ total }} {{ $t("admin.currency") }}
                </p>
              </div>
            </div>

            <!-- Exclusive Offer / Regular Price Notices -->
            <div
              v-if="canPlaceOrder && exclusiveRuleForItem"
              class="bg-amber-50 border border-amber-200 text-amber-900 rounded-2xl px-3.5 py-2.5 text-xs font-bold leading-relaxed"
            >
              {{
                exclusiveRuleForItem.exclusive_requires_other_item !== false
                  ? $t("menu.exclusive_offer_requires_item_notice", { percent: Math.round(Number(exclusiveRuleForItem.percent || 0)) })
                  : $t("menu.exclusive_offer_no_stack_notice", { percent: Math.round(Number(exclusiveRuleForItem.percent || 0)) })
              }}
            </div>
            <div
              v-else-if="canPlaceOrder && isItemDiscountSuspendedInCart"
              class="bg-amber-50 border border-amber-200 text-amber-900 rounded-2xl px-3.5 py-2.5 text-xs font-bold leading-relaxed"
            >
              {{
                $t("menu.exclusive_cart_regular_price_notice", {
                  price: regularTotalForModal,
                  categories: cartOfferState.activeExclusiveCategories.join("، "),
                })
              }}
            </div>

            <!-- Add to Cart Button or Closed Notice or Browse Only Notice -->
            <button
              v-if="canPlaceOrder"
              @click="handleAdd"
              class="w-full py-4 bg-orange-600 text-white font-black rounded-2xl text-sm hover:bg-orange-700 active:scale-[0.98] transition-all shadow-lg shadow-orange-200 flex items-center justify-center gap-2"
            >
              <BaseIcon name="plus" class="w-4 h-4" />
              {{ modeLabel("add_to_cart") }}
            </button>
            <div
              v-else-if="isClosed"
              class="w-full py-4 bg-gray-100 text-gray-500 font-bold rounded-2xl text-sm text-center border-2 border-dashed border-gray-200 flex items-center justify-center gap-2"
            >
              <BaseIcon name="lock" class="w-4 h-4 shrink-0" />
              <span>{{ $t("menu.closed_ordering_unavailable") }}</span>
            </div>
            <div
              v-else
              class="w-full py-3.5 bg-gray-50 text-gray-500 font-bold rounded-2xl text-xs text-center border border-gray-100 flex items-center justify-center gap-2"
            >
              <BaseIcon name="journal" class="w-4 h-4 shrink-0 text-gray-400" />
              <span>{{ modeLabel("browse_only_notice") }}</span>
            </div>
          </div>
        </div>
      </div>
    </Transition>
  </Teleport>
</template>

<script setup>
import { getExclusiveRuleForCategory } from "~/utils/menuDiscounts";

const props = defineProps({
  isOpen: Boolean,
  item: { type: Object, default: () => ({}) },
  isClosed: { type: Boolean, default: false },
  allowOrdering: { type: Boolean, default: true },
  primaryColor: { type: String, default: "#ea580c" },
  businessType: { type: String, default: "products" },
  showFavorite: { type: Boolean, default: false },
  isFavorite: { type: Boolean, default: false },
});

const emit = defineEmits(["close", "added", "toggle-favorite"]);
useBodyScrollLock(() => props.isOpen, () => emit("close"));
const { t } = useI18n();
const { label: modeLabel } = useBusinessMode(() => props.businessType);
const canPlaceOrder = computed(() => props.allowOrdering && !props.isClosed);
const { addToCart, activeDiscountRules, cartOfferState } = useCart();
const qty = ref(1);
const selectedSize = ref("sm");
const selectedPatty = ref("single");
const selectedCount = ref(null);
const notes = ref("");
const showNotes = ref(false);
const showExtras = ref(false);
const selectedExtras = ref([]);
const modalImgRef = ref(null);
const modalImgLoaded = ref(false);
const modalImgError = ref(false);

const syncModalImage = () => {
  const el = modalImgRef.value;
  if (el && el.complete && el.naturalWidth > 0) {
    modalImgLoaded.value = true;
  }
};

const toggleExtra = (extra) => {
  const index = selectedExtras.value.findIndex(e => e.name === extra.name);
  if (index > -1) {
    selectedExtras.value.splice(index, 1);
  } else {
    selectedExtras.value.push(extra);
  }
};

// Detect pricing type from stored prices
const pricingType = computed(() => {
  const p = props.item.prices;
  if (!p || Object.keys(p).length === 0) return "fixed";
  if (Object.keys(p).some((k) => ["single", "double", "triple"].includes(k))) return "patty";
  if (Object.keys(p).some((k) => ["sm", "md", "lg"].includes(k))) return "size";
  if ("fixed" in p) return "fixed";
  return "count";
});

// Only show sizes that have a price
const availableSizes = computed(() =>
  ["sm", "md", "lg"].filter((s) => props.item.prices?.[s]),
);

const availablePatties = computed(() =>
  ["single", "double", "triple"].filter((p) => props.item.prices?.[p]),
);

// Parse count entries from prices object
const countEntries = computed(() => {
  if (pricingType.value !== "count") return [];
  return Object.entries(props.item.prices || {})
    .map(([label, price]) => ({
      label,
      price: Number(price),
    }))
    .sort((a, b) => a.price - b.price);
});

const variantSectionLabel = computed(() => {
  const keys = countEntries.value.map((e) => e.label);
  if (keys.some((k) => /كيلو|جرام|كجم|kg|gram|وزن|ربع|نصف|ثمن|نص/i.test(k))) {
    return t("menu.option_weight");
  }
  if (keys.some((k) => /ملاكي|سيدان|sedan|suv|دفع رباعي|هاتشباك|هاشباك|بيك\s?اب|فان|ميكروباص|موتوسيكل|توكتوك/i.test(k))) {
    return t("menu.option_car_type");
  }
  if (keys.some((k) => /\d|قطعة|قطع|حبة|حبات|علبة|صندوق|pcs|piece|pack/i.test(k))) {
    return t("admin.quantity");
  }
  return t("menu.option_select");
});

// Reset state every time modal opens
watch(
  () => props.isOpen,
  (val) => {
    if (val) {
      modalImgError.value = false;
      modalImgLoaded.value = false;
      nextTick(syncModalImage);
      qty.value = 1;
      notes.value = "";
      showNotes.value = false;
      showExtras.value = false;
      selectedExtras.value = [];
      if (pricingType.value === "size") {
        selectedSize.value = availableSizes.value[0] || "sm";
      } else if (pricingType.value === "patty") {
        selectedPatty.value = availablePatties.value[0] || "single";
      } else if (pricingType.value === "count") {
        selectedCount.value = countEntries.value[0]?.label || null;
      }
    }
  },
);

const currentBasePrice = computed(() => {
  if (pricingType.value === "size") {
    return Number(
      props.item.prices?.[selectedSize.value] || props.item.price || 0,
    );
  }
  if (pricingType.value === "patty") {
    return Number(
      props.item.prices?.[selectedPatty.value] || props.item.price || 0,
    );
  }
  if (pricingType.value === "count") {
    const entry = countEntries.value.find(
      (e) => e.label === selectedCount.value,
    );
    return entry ? entry.price : 0;
  }
  return Number(props.item.prices?.fixed || props.item.price || 0);
});

const currentPrice = computed(() => {
  const extrasTotal = selectedExtras.value.reduce((acc, curr) => acc + Number(curr.price), 0);
  return currentBasePrice.value + extrasTotal;
});

const currentOldBasePrice = computed(() => {
  const orig = props.item?.original_prices;
  if (orig && typeof orig === "object") {
    if (pricingType.value === "size" && orig[selectedSize.value]) {
      return Number(orig[selectedSize.value]);
    }
    if (pricingType.value === "patty" && orig[selectedPatty.value]) {
      return Number(orig[selectedPatty.value]);
    }
    if (pricingType.value === "count" && selectedCount.value && orig[selectedCount.value]) {
      return Number(orig[selectedCount.value]);
    }
    if (orig.fixed) {
      return Number(orig.fixed);
    }
  }
  return Number(props.item?.old_price || 0);
});

const hasDiscount = computed(() => {
  return currentBasePrice.value > 0 && currentOldBasePrice.value > currentBasePrice.value;
});

const discountPercent = computed(() => {
  if (!hasDiscount.value) return 0;
  if (Number(props.item?.discount_percent || 0) > 0) {
    return Math.round(Number(props.item.discount_percent));
  }
  return Math.round(((currentOldBasePrice.value - currentBasePrice.value) / currentOldBasePrice.value) * 100);
});

const oldTotal = computed(() => {
  const extrasTotal = selectedExtras.value.reduce((acc, curr) => acc + Number(curr.price), 0);
  return ((currentOldBasePrice.value + extrasTotal) * qty.value).toFixed(0);
});

const total = computed(() => (currentPrice.value * qty.value).toFixed(0));

const currentRegularBasePrice = computed(() => {
  const preMap = props.item?.pre_global_prices;
  if (preMap && typeof preMap === "object") {
    if (pricingType.value === "size" && preMap[selectedSize.value] !== undefined) {
      return Number(preMap[selectedSize.value]);
    }
    if (pricingType.value === "patty" && preMap[selectedPatty.value] !== undefined) {
      return Number(preMap[selectedPatty.value]);
    }
    if (pricingType.value === "count" && selectedCount.value && preMap[selectedCount.value] !== undefined) {
      return Number(preMap[selectedCount.value]);
    }
    if (preMap.fixed !== undefined) {
      return Number(preMap.fixed);
    }
  }
  if (
    props.item?.pre_global_price !== undefined &&
    props.item?.pre_global_price !== null &&
    Number.isFinite(Number(props.item.pre_global_price))
  ) {
    return Number(props.item.pre_global_price);
  }
  return currentBasePrice.value;
});

const exclusiveRuleForItem = computed(() =>
  getExclusiveRuleForCategory(activeDiscountRules.value, props.item?.category),
);

const isItemDiscountSuspendedInCart = computed(() =>
  Boolean(
    props.item?.global_discount_applied &&
      props.item?.global_discount_rule_id &&
      cartOfferState.value.suspendedRuleIds.includes(String(props.item.global_discount_rule_id)),
  ),
);

const regularTotalForModal = computed(() => {
  const extrasTotal = selectedExtras.value.reduce((acc, curr) => acc + Number(curr.price), 0);
  return ((currentRegularBasePrice.value + extrasTotal) * qty.value).toFixed(0);
});

const decrease = () => {
  if (qty.value > 1) qty.value--;
};

const handleAdd = () => {
  const extrasTotal = selectedExtras.value.reduce((acc, curr) => acc + Number(curr.price), 0);
  const itemInfo = {
    ...props.item,
    basePrice: currentPrice.value - extrasTotal,
    price: currentPrice.value,
    regularBasePrice: currentRegularBasePrice.value,
    discountedBasePrice: currentBasePrice.value,
    globalDiscountApplied: Boolean(props.item?.global_discount_applied),
    globalDiscountRuleId: props.item?.global_discount_rule_id || null,
    size: undefined,
    selectedExtras: selectedExtras.value.length > 0 ? [...selectedExtras.value] : [],
  };
  
  if (pricingType.value === "size") itemInfo.size = selectedSize.value;
  if (pricingType.value === "patty") itemInfo.size = $t(`admin.patty_${selectedPatty.value}`);
  if (pricingType.value === "count")
    itemInfo.size = selectedCount.value;
  if (notes.value.trim()) itemInfo.notes = notes.value.trim();
  
  for (let i = 0; i < qty.value; i++) addToCart(itemInfo);
  emit("added");
  emit("close");
};
</script>

<style scoped>
.modal-enter-from .modal-leave-to {
  opacity: 0;
}
.modal-enter-active,
.modal-leave-active {
  transition: opacity 0.2s ease;
}
.modal-enter-from > div:last-child,
.modal-leave-to > div:last-child {
  transform: translateY(40px);
  opacity: 0;
}
.modal-enter-active > div:last-child,
.modal-leave-active > div:last-child {
  transition:
    transform 0.3s cubic-bezier(0.34, 1.56, 0.64, 1),
    opacity 0.2s ease;
}
</style>
