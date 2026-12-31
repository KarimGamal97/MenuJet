<template>
  <Teleport to="body">
    <div
      v-if="isOpen"
      class="fixed inset-0 z-[200] flex items-end sm:items-center justify-center brand-theme-scope"
      :style="{ '--p-color': primaryColor }"
    >
      <div
        class="absolute inset-0 bg-black/40 backdrop-blur-sm touch-none"
        @click="handleCloseCart"
      />

      <div
        class="relative w-full sm:max-w-md bg-white rounded-t-[2.5rem] sm:rounded-[2.5rem] shadow-2xl z-10 max-h-[90vh] flex flex-col"
      >
        <div class="flex items-center justify-between px-6 pt-6 pb-2">
          <h2 class="text-xl font-black text-gray-800 flex items-center gap-2">
            <BaseIcon :name="editingOrder ? 'edit' : (isServices ? 'calendar' : 'cart')" class="w-6 h-6 text-orange-600" />
            <span v-if="editingOrder">{{ locale === 'ar' ? `تعديل الطلب #${editingOrder.id}` : `Edit Order #${editingOrder.id}` }}</span>
            <span v-else>{{ modeLabel("cart_title") }}</span>
          </h2>
          <div class="flex items-center gap-2">
            <button
              v-if="cart.length > 0 && !editingOrder"
              type="button"
              @click="showClearConfirm = true"
              class="inline-flex items-center gap-1 px-2.5 h-9 rounded-2xl bg-red-50 text-red-600 hover:bg-red-100 transition-colors text-xs font-black cursor-pointer"
            >
              <BaseIcon name="cart-x" class="w-4 h-4 shrink-0" />
              <span>{{ modeLabel("clear_cart") }}</span>
            </button>
            <button
              @click="handleCloseCart"
              class="w-9 h-9 flex items-center justify-center rounded-2xl bg-gray-100 text-gray-400 hover:bg-gray-200 transition-colors font-bold text-lg cursor-pointer"
            >
              <BaseIcon name="close" class="w-5 h-5" />
            </button>
          </div>
        </div>

        <!-- Banner when editing existing order -->
        <div v-if="editingOrder" class="mx-6 mb-2 p-3 bg-orange-50 border border-orange-200 rounded-2xl flex items-center justify-between gap-2 animate-in fade-in duration-300">
          <div class="flex items-center gap-2 text-xs font-bold text-orange-900">
            <span class="w-2 h-2 rounded-full bg-orange-500 animate-pulse shrink-0"></span>
            <span>{{ locale === 'ar' ? `تعديل أصناف الطلب #${editingOrder.id}` : `Editing items for order #${editingOrder.id}` }}</span>
          </div>
          <button
            type="button"
            @click="cancelEditingOrder(); clearCart(); emit('close');"
            class="text-[10px] font-black text-orange-700 bg-white border border-orange-200 px-2.5 py-1 rounded-xl hover:bg-orange-100 transition-colors shrink-0 cursor-pointer"
          >
            {{ locale === 'ar' ? 'إلغاء' : 'Cancel' }}
          </button>
        </div>

        <div class="flex-1 overflow-y-auto overscroll-contain px-6 py-3 space-y-3">
          <div v-if="cart.length === 0" class="text-center py-14">
            <div class="flex justify-center mb-6">
              <BaseIcon name="empty" class="w-20 h-20 text-gray-100" />
            </div>
            <p class="text-gray-400 font-bold">{{ modeLabel("cart_empty") }}</p>
          </div>

          <CartItemRow
            v-for="item in cart"
            :key="item.cartId || item.id"
            :item="item"
            @increase="increaseQty(item.cartId || item.id)"
            @decrease="decreaseQty(item.cartId || item.id)"
          />
        </div>

        <div class="px-6 py-5 border-t border-gray-100 space-y-3">
          <template v-if="cart.length > 0">
            <div
              v-if="cartOfferState.isCheckoutBlocked"
              class="bg-amber-50 border border-amber-200 rounded-2xl p-3 space-y-2"
            >
              <p class="text-xs font-bold text-amber-900 leading-relaxed">
                {{
                  $t("cart.exclusive_requires_other_item_banner", {
                    categories: cartOfferState.missingOtherItemCategories.join("، "),
                  })
                }}
              </p>
              <button
                type="button"
                @click="handleCloseCart"
                class="w-full py-2 rounded-xl bg-amber-600 text-white text-xs font-black hover:bg-amber-700 transition-colors cursor-pointer"
              >
                {{ $t("cart.browse_menu_to_add") }}
              </button>
            </div>
            <div
              v-else-if="cartOfferState.isDiscountSuspended"
              class="bg-amber-50/80 border border-amber-200/80 text-amber-900 rounded-2xl px-3.5 py-2.5 text-xs font-bold leading-relaxed"
            >
              {{
                $t("cart.exclusive_discount_suspended_banner", {
                  categories: cartOfferState.activeExclusiveCategories.join("، "),
                  percent: Math.round(cartOfferState.suspendedDiscountPercent),
                })
              }}
            </div>
          </template>

          <div class="flex justify-between items-center mb-2">
            <span class="text-gray-500 font-bold">{{ $t("common.total") }}</span>
            <span class="text-orange-600 font-black text-xl"
              >{{ totalPrice }} {{ $t("currency") }}</span
            >
          </div>

          <div class="flex gap-3" v-if="cart.length > 0">
            <button
              v-if="whatsappOrderingEnabled !== false"
              @click="openWhatsappCheckout"
              :disabled="cartOfferState.isCheckoutBlocked"
              :class="[
                'flex items-center justify-center gap-2 py-4 bg-white text-green-600 border border-gray-300 rounded-2xl font-black shadow-sm hover:shadow-md transition-all active:scale-95 disabled:opacity-45 disabled:cursor-not-allowed disabled:active:scale-100',
                cashierOrderingEnabled !== false ? 'flex-1 text-[12px]' : 'w-full text-sm'
              ]"
            >
              <BaseIcon name="whatsapp" class="w-5 h-5 fill-current" />
              {{ modeLabel("order_whatsapp") }}
            </button>

            <button
              v-if="cashierOrderingEnabled !== false"
              @click="openCashierCheckout"
              :disabled="isSubmitting || cartOfferState.isCheckoutBlocked"
              :class="[
                'flex items-center justify-center py-4 bg-gray-900 text-white rounded-2xl font-black disabled:opacity-50 disabled:cursor-not-allowed transition-all active:scale-95',
                whatsappOrderingEnabled !== false ? 'flex-1 text-[12px]' : 'w-full text-sm'
              ]"
            >
              <div
                v-if="isSubmitting"
                class="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin"
              ></div>
              <span v-else>{{ modeLabel("order_cashier") }}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  </Teleport>

  <CartCashierSuccessModal
    :open="showCashierModal"
    :primaryColor="primaryColor"
    :businessType="businessType"
    :orderNumber="orderNumber"
    @close="closeCashierModal"
  />

  <!-- Clear Cart Confirmation Modal -->
  <BaseModal
    :isOpen="showClearConfirm"
    @close="showClearConfirm = false"
    :title="$t('cart.clear_confirm_title')"
    :subtitle="$t('cart.clear_confirm_msg')"
    icon="cart-x"
    iconColor="bg-red-50 text-red-600"
    :showClose="false"
    max-width="max-w-sm"
  >
    <template #footer>
      <div class="flex gap-3">
        <BaseButton
          variant="secondary"
          fullWidth
          @click="showClearConfirm = false"
        >
          {{ $t("common.cancel") }}
        </BaseButton>
        <BaseButton variant="danger" fullWidth @click="confirmClearCart">
          {{ $t("cart.clear_confirm_btn") }}
        </BaseButton>
      </div>
    </template>
  </BaseModal>

  <!-- Cashier Checkout Modal -->
  <CartCashierCheckoutModal
    v-model:cashierPhone="cashierPhone"
    v-model:tableNumber="tableNumber"
    v-model:queueNumber="queueNumber"
    :open="showCashierCheckout"
    :businessType="businessType"
    :phoneNumberEnabled="phoneNumberEnabled"
    :tableNumberEnabled="tableNumberEnabled"
    :queueNumberEnabled="queueNumberEnabled"
    :errors="errors"
    :isSubmitting="isSubmitting"
    @close="showCashierCheckout = false"
    @submit="placeCashierOrder"
    @persistFields="persistCurrentCustomerFields"
  />

  <!-- Whatsapp Checkout Modal -->
  <CartWhatsappCheckoutModal
    v-model:customerForm="customerForm"
    v-model:selectedDeliveryArea="selectedDeliveryArea"
    :open="showWhatsappCheckout"
    :primaryColor="primaryColor"
    :businessType="businessType"
    :phoneNumberEnabled="phoneNumberEnabled"
    :deliveryAreas="deliveryAreas"
    :subtotal="totalPrice"
    :availablePaymentMethods="availablePaymentMethods"
    :selectedPaymentMethodDetails="selectedPaymentMethodDetails"
    :savedAddresses="savedAddresses"
    :hasSavedCustomerData="hasPersistedCustomerData"
    :errors="errors"
    :isSubmitting="isSubmitting"
    @close="showWhatsappCheckout = false"
    @submit="handleWhatsappOrderFinal"
    @clearDeliveryError="errors.deliveryArea = ''"
    @clearAddressError="errors.addressDetail = ''"
    @persistFields="persistCurrentCustomerFields"
    @clearSavedInfo="clearSavedCustomerInfo"
    @removeSavedAddress="removeSavedAddress"
  />
</template>

<script setup>
const props = defineProps({
  isOpen: Boolean,
  whatsappNumber: { type: String, default: "" },
  restaurantUserId: { type: String, default: "" },
  restaurantSlug: { type: String, default: "" },
  deliveryAreas: { type: Array, default: () => [] },
  tableNumberEnabled: { type: Boolean, default: false },
  queueNumberEnabled: { type: Boolean, default: false },
  whatsappOrderingEnabled: { type: Boolean, default: true },
  cashierOrderingEnabled: { type: Boolean, default: true },
  phoneNumberEnabled: { type: Boolean, default: true },
  paymentMethodsAllowed: { type: String, default: "all" },
  vodafoneCashNumber: { type: String, default: "" },
  instapayAccount: { type: String, default: "" },
  primaryColor: { type: String, default: "#ea580c" },
  businessType: { type: String, default: "products" },
});

const emit = defineEmits(["close"]);
const { isServices, label: modeLabel } = useBusinessMode(() => props.businessType);

const {
  locale,
  cart,
  increaseQty,
  decreaseQty,
  totalPrice,
  clearCart,
  editingOrder,
  cancelEditingOrder,
  cartOfferState,
  handleCloseCart,
  showCashierModal,
  showWhatsappCheckout,
  showCashierCheckout,
  isSubmitting,
  orderNumber,
  cashierPhone,
  tableNumber,
  queueNumber,
  selectedDeliveryArea,
  customerForm,
  savedAddresses,
  hasPersistedCustomerData,
  availablePaymentMethods,
  selectedPaymentMethodDetails,
  errors,
  persistCurrentCustomerFields,
  clearSavedCustomerInfo,
  removeSavedAddress,
  openCashierCheckout,
  placeCashierOrder,
  openWhatsappCheckout,
  handleWhatsappOrderFinal,
  closeCashierModal,
} = useCartCheckout(props, () => emit("close"));

const showClearConfirm = ref(false);

useBodyScrollLock(
  () =>
    Boolean(
      props.isOpen ||
        showCashierCheckout.value ||
        showWhatsappCheckout.value ||
        showCashierModal.value
    ),
  () => {
    if (showCashierCheckout.value) {
      showCashierCheckout.value = false;
    } else if (showWhatsappCheckout.value) {
      showWhatsappCheckout.value = false;
    } else if (showCashierModal.value) {
      closeCashierModal();
    } else if (props.isOpen) {
      handleCloseCart();
    }
  }
);

const confirmClearCart = () => {
  clearCart();
  showClearConfirm.value = false;
};

watch(
  () => props.isOpen,
  (open) => {
    if (!open) {
      showClearConfirm.value = false;
    }
  }
);
</script>
