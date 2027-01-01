<template>
  <div class="space-y-4">
    <!-- Compact 3-Step Indicator -->
    <div class="flex items-center justify-between gap-2 px-1">
      <div
        v-for="(label, idx) in stepLabels"
        :key="idx"
        class="flex-1 flex flex-col items-center gap-1.5"
      >
        <div class="w-full flex items-center gap-1.5">
          <div
            :class="[
              'h-1.5 w-full rounded-full transition-all duration-300',
              currentStep > idx + 1
                ? 'bg-emerald-500'
                : currentStep === idx + 1
                  ? 'bg-orange-600'
                  : 'bg-gray-200',
            ]"
          />
        </div>
        <span
          :class="[
            'text-[11px] font-black transition-colors truncate max-w-full',
            currentStep === idx + 1
              ? 'text-orange-600'
              : currentStep > idx + 1
                ? 'text-emerald-600'
                : 'text-gray-400',
          ]"
        >
          {{ idx + 1 }}. {{ label }}
        </span>
      </div>
    </div>

    <!-- Step 1: Owner & Contact Details -->
    <form v-if="currentStep === 1" @submit.prevent="goToStep2" class="space-y-3">
      <BaseInput
        v-model="form.ownerName"
        type="text"
        :placeholder="$t('login.owner_name_placeholder')"
        :error="stepErrors.ownerName"
        class="bg-white"
      />

      <BaseInput
        v-model="form.businessName"
        type="text"
        :placeholder="$t('login.business_name_placeholder')"
        :error="stepErrors.businessName"
        class="bg-white"
      />

      <BaseInput
        v-model="form.whatsappNumber"
        type="tel"
        :dir="form.whatsappNumber ? 'ltr' : undefined"
        :placeholder="$t('login.whatsapp_placeholder')"
        :error="stepErrors.whatsappNumber"
        :class="['bg-white', locale === 'ar' ? 'text-right' : 'text-left']"
      />

      <!-- Honeypot trap for automated spam bots -->
      <input
        v-model="form.website"
        type="text"
        name="website"
        tabindex="-1"
        autocomplete="off"
        aria-hidden="true"
        class="sr-only"
      />

      <BaseButton type="submit" variant="primary" size="lg" fullWidth>
        {{ $t("login.next_step") }}
      </BaseButton>
    </form>

    <!-- Step 2: Quick Menu Setup -->
    <form v-else-if="currentStep === 2" @submit.prevent="currentStep = 3" class="space-y-3.5">
      <!-- Experimental AI Menu-from-Photo Scanner -->
      <SharedAiMenuScanner
        mode="signup"
        v-model="scannedItems"
        v-model:categories="scannedCategories"
        v-model:autoFillImages="autoFillImages"
        @scanning-change="isScanningMenu = $event"
      />

      <!-- Business Category Presets (hidden when extracted from photo) -->
      <div v-if="scannedItems.length === 0">
        <label class="block text-xs font-black text-gray-700 mb-1.5">
          {{ $t("login.activity_type_label") }}
        </label>
        <div class="grid grid-cols-2 gap-2">
          <button
            v-for="preset in categoryPresets"
            :key="preset.id"
            type="button"
            @click="selectedPresetId = preset.id"
            :class="[
              'p-2.5 rounded-2xl border text-xs font-black transition-all cursor-pointer text-center',
              selectedPresetId === preset.id
                ? 'border-orange-500 bg-orange-50 text-orange-700 shadow-xs'
                : 'border-gray-200 bg-white text-gray-600 hover:bg-gray-50',
            ]"
          >
            {{ preset.label }}
          </button>
        </div>
      </div>

      <!-- Brand Color -->
      <div>
        <label class="block text-xs font-black text-gray-700 mb-1.5">
          {{ $t("login.menu_color_label") }}
        </label>
        <div class="flex flex-wrap items-center justify-between gap-2.5 bg-white border border-gray-200 rounded-2xl px-3.5 py-2.5">
          <div class="flex items-center gap-2">
            <button
              v-for="color in colorSwatches"
              :key="color"
              type="button"
              @click="selectColor(color)"
              :style="{ backgroundColor: color }"
              :class="[
                'w-7 h-7 rounded-full transition-transform cursor-pointer flex items-center justify-center shrink-0',
                form.primaryColor.toLowerCase() === color.toLowerCase()
                  ? 'ring-2 ring-offset-2 ring-gray-900 scale-110'
                  : 'hover:scale-105',
              ]"
            >
              <BaseIcon
                v-if="form.primaryColor.toLowerCase() === color.toLowerCase()"
                name="check"
                class="w-4 h-4 text-white stroke-[3]"
              />
            </button>

            <!-- Custom Full-Spectrum Color Wheel -->
            <label
              class="relative w-7 h-7 rounded-full overflow-hidden flex items-center justify-center cursor-pointer shrink-0 transition-transform"
              :class="
                isCustomColor
                  ? 'ring-2 ring-offset-2 ring-gray-900 scale-110'
                  : 'border-2 border-dashed border-gray-300 hover:border-orange-400 hover:scale-105'
              "
              :style="isCustomColor ? { backgroundColor: form.primaryColor } : undefined"
              :title="'#HEX'"
            >
              <input
                type="color"
                :value="form.primaryColor"
                @input="onNativeColorInput"
                class="absolute inset-0 w-[160%] h-[160%] -translate-x-1/4 -translate-y-1/4 opacity-0 cursor-pointer"
              />
              <BaseIcon
                v-if="isCustomColor"
                name="check"
                class="w-4 h-4 text-white stroke-[3] pointer-events-none drop-shadow-xs"
              />
              <BaseIcon
                v-else
                name="plus"
                class="w-3.5 h-3.5 text-gray-400 pointer-events-none"
              />
            </label>
          </div>

          <!-- Editable HEX Code Input -->
          <div
            dir="ltr"
            class="flex items-center gap-2 bg-gray-50 border border-gray-200 rounded-xl px-2.5 py-1.5 focus-within:border-orange-500 focus-within:ring-1 focus-within:ring-orange-500"
          >
            <span
              class="w-4 h-4 rounded-md border border-black/10 shrink-0"
              :style="{ backgroundColor: form.primaryColor }"
            />
            <input
              v-model="hexInput"
              type="text"
              maxlength="7"
              placeholder="#ea580c"
              spellcheck="false"
              @input="onHexInput"
              @blur="normalizeHexOnBlur"
              class="w-[74px] bg-transparent border-none outline-none font-mono text-xs font-black text-gray-700 uppercase"
            />
          </div>
        </div>
      </div>

      <!-- Ordering Mode -->
      <div>
        <label class="block text-xs font-black text-gray-700 mb-1.5">
          {{ $t("login.order_mode_label") }}
        </label>
        <div class="grid grid-cols-2 gap-2">
          <button
            type="button"
            @click="form.whatsappOrderingEnabled = true"
            :class="[
              'p-2.5 rounded-2xl border text-xs font-black transition-all cursor-pointer text-center',
              form.whatsappOrderingEnabled
                ? 'border-orange-500 bg-orange-50 text-orange-700 shadow-xs'
                : 'border-gray-200 bg-white text-gray-600 hover:bg-gray-50',
            ]"
          >
            {{ $t("login.mode_orders") }}
          </button>
          <button
            type="button"
            @click="form.whatsappOrderingEnabled = false"
            :class="[
              'p-2.5 rounded-2xl border text-xs font-black transition-all cursor-pointer text-center',
              !form.whatsappOrderingEnabled
                ? 'border-orange-500 bg-orange-50 text-orange-700 shadow-xs'
                : 'border-gray-200 bg-white text-gray-600 hover:bg-gray-50',
            ]"
          >
            {{ $t("login.mode_browse") }}
          </button>
        </div>
      </div>

      <div class="flex gap-2.5 pt-1">
        <button
          type="button"
          :disabled="isScanningMenu"
          @click="currentStep = 1"
          class="px-5 py-3.5 rounded-2xl bg-gray-200/80 hover:bg-gray-200 text-gray-700 font-black text-sm transition-colors cursor-pointer disabled:opacity-50"
        >
          {{ $t("login.prev_step") }}
        </button>
        <BaseButton type="submit" variant="primary" size="lg" fullWidth :disabled="isScanningMenu">
          {{ $t("login.next_step") }}
        </BaseButton>
      </div>
    </form>

    <!-- Step 3: Account Credentials -->
    <form v-else @submit.prevent="submitAll" class="space-y-3">
      <div class="bg-white border border-orange-200/80 rounded-2xl px-4 py-2.5 flex items-center justify-between gap-2 text-xs">
        <div class="flex items-center gap-2 min-w-0">
          <span class="font-black text-gray-800 truncate">{{ form.businessName }}</span>
          <span
            v-if="scannedItems.length > 0"
            class="px-2 py-0.5 rounded-full bg-emerald-50 border border-emerald-200 text-[10px] font-black text-emerald-700 shrink-0"
          >
            {{ $t("login.scan_ready_badge", { count: scannedItems.length }) }}
          </span>
        </div>
        <span class="font-bold text-orange-600 shrink-0" dir="ltr">{{ form.whatsappNumber }}</span>
      </div>

      <BaseInput
        v-model="form.email"
        type="email"
        :placeholder="$t('login.email_optional_placeholder')"
        :error="stepErrors.email"
        class="bg-white"
      />

      <BaseInput
        v-model="form.password"
        type="password"
        :placeholder="$t('login.password_placeholder')"
        :error="stepErrors.password"
        class="bg-white"
      />

      <div class="flex gap-2.5 pt-1">
        <button
          type="button"
          @click="currentStep = 2"
          :disabled="loading"
          class="px-5 py-3.5 rounded-2xl bg-gray-200/80 hover:bg-gray-200 text-gray-700 font-black text-sm transition-colors cursor-pointer disabled:opacity-50"
        >
          {{ $t("login.prev_step") }}
        </button>
        <BaseButton type="submit" variant="primary" size="lg" fullWidth :loading="loading">
          <template v-if="loading">{{ $t("login.loading") }}</template>
          <template v-else>{{ $t("login.signup_submit") }}</template>
        </BaseButton>
      </div>
    </form>
  </div>
</template>

<script setup lang="ts">
import {
  normalizeSignupDigits,
  validateSignupEmail,
  validateSignupLabel,
  validateSignupPhone,
} from "~/utils/signupValidation";
import type { ScannedMenuItemRow } from "~/components/shared/AiMenuScanner.vue";

const { t, locale } = useI18n();

defineProps<{
  loading: boolean;
}>();

const emit = defineEmits<{
  (
    e: "submit",
    payload: {
      ownerName: string;
      businessName: string;
      whatsappNumber: string;
      primaryColor: string;
      categories: string[];
      businessType: "products" | "services";
      whatsappOrderingEnabled: boolean;
      email: string;
      password: string;
      website?: string;
      scannedItems?: ScannedMenuItemRow[];
      autoFillImages?: boolean;
    },
  ): void;
}>();

const currentStep = ref(1);
const selectedPresetId = ref("grill");
const scannedItems = ref<ScannedMenuItemRow[]>([]);
const scannedCategories = ref<string[]>([]);
const autoFillImages = ref(true);
const isScanningMenu = ref(false);

const form = reactive({
  ownerName: "",
  businessName: "",
  whatsappNumber: "",
  primaryColor: "#ea580c",
  whatsappOrderingEnabled: true,
  email: "",
  password: "",
  website: "",
});

const stepErrors = reactive({
  ownerName: "",
  businessName: "",
  whatsappNumber: "",
  email: "",
  password: "",
});

const stepLabels = computed(() => [
  t("login.step_contact"),
  t("login.step_setup"),
  t("login.step_account"),
]);

const colorSwatches = ["#ea580c", "#dc2626", "#059669", "#2563eb", "#111827"];
const hexInput = ref(form.primaryColor);

const isCustomColor = computed(
  () => !colorSwatches.some((c) => c.toLowerCase() === form.primaryColor.toLowerCase()),
);

const normalizeHexValue = (raw: string): string | null => {
  const cleaned = raw.trim().replace(/[^#0-9a-fA-F]/g, "");
  const withoutHash = cleaned.replace(/^#+/, "");
  if (/^[0-9a-fA-F]{6}$/.test(withoutHash)) {
    return `#${withoutHash.toLowerCase()}`;
  }
  if (/^[0-9a-fA-F]{3}$/.test(withoutHash)) {
    const [r, g, b] = withoutHash.split("");
    return `#${r}${r}${g}${g}${b}${b}`.toLowerCase();
  }
  return null;
};

const selectColor = (color: string) => {
  form.primaryColor = color.toLowerCase();
  hexInput.value = form.primaryColor;
};

const onNativeColorInput = (event: Event) => {
  const val = (event.target as HTMLInputElement).value;
  if (val) {
    selectColor(val);
  }
};

const onHexInput = () => {
  const parsed = normalizeHexValue(hexInput.value);
  if (parsed && /^#?[0-9a-fA-F]{6}$/.test(hexInput.value.trim())) {
    form.primaryColor = parsed;
  }
};

const normalizeHexOnBlur = () => {
  const parsed = normalizeHexValue(hexInput.value);
  if (parsed) {
    selectColor(parsed);
  } else {
    hexInput.value = form.primaryColor;
  }
};

const categoryPresets = computed(() => [
  {
    id: "grill",
    label: t("login.preset_grill"),
    categories: ["وجبات رئيسية", "مشويات", "مقبلات وسلطات", "مشروبات"],
  },
  {
    id: "burger",
    label: t("login.preset_burger"),
    categories: ["برجر لحم", "برجر فراخ", "بطاطس ومقبلات", "مشروبات"],
  },
  {
    id: "cafe",
    label: t("login.preset_cafe"),
    categories: ["قهوة ساخنة", "مشروبات مثلجة", "حلويات", "سندوتشات"],
  },
  {
    id: "sweets",
    label: t("login.preset_sweets"),
    categories: ["حلويات شرقية", "تورت وجاتوه", "وافل وكريب", "مشروبات"],
  },
  {
    id: "store",
    label: t("login.preset_store"),
    categories: ["وصل حديثاً", "الأكثر مبيعاً", "عروض وباقات", "إكسسوارات وهدايا"],
  },
  {
    id: "services",
    label: t("login.preset_services"),
    categories: ["الخدمات الأساسية", "باقات التوفير", "عروض خاصة", "خدمات إضافية"],
  },
]);

const goToStep2 = () => {
  const ownerErr = validateSignupLabel(form.ownerName);
  stepErrors.ownerName =
    ownerErr === "required"
      ? t("login.error_required")
      : ownerErr === "fake"
        ? t("login.error_name_fake")
        : "";

  const businessErr = validateSignupLabel(form.businessName);
  stepErrors.businessName =
    businessErr === "required"
      ? t("login.error_business_name_required")
      : businessErr === "fake"
        ? t("login.error_business_fake")
        : "";

  const phoneErr = validateSignupPhone(form.whatsappNumber);
  stepErrors.whatsappNumber =
    phoneErr === "required"
      ? t("login.error_required")
      : phoneErr === "fake"
        ? t("login.error_phone_fake")
        : phoneErr === "invalid"
          ? t("login.error_phone_invalid")
          : "";

  if (
    !stepErrors.ownerName &&
    !stepErrors.businessName &&
    !stepErrors.whatsappNumber
  ) {
    currentStep.value = 2;
  }
};

const submitAll = () => {
  const trimmedEmail = form.email.trim();
  const emailErr = validateSignupEmail(trimmedEmail);
  stepErrors.email =
    emailErr === "disposable"
      ? t("login.error_email_disposable")
      : emailErr === "invalid"
        ? t("login.error_email")
        : "";
  stepErrors.password =
    form.password.length >= 6 ? "" : t("login.error_password_min");

  if (stepErrors.email || stepErrors.password) return;

  const chosenPreset = categoryPresets.value.find(
    (p) => p.id === selectedPresetId.value,
  );

  const hasScanned = scannedItems.value.length > 0;

  emit("submit", {
    ownerName: form.ownerName.trim().replace(/\s+/g, " "),
    businessName: form.businessName.trim().replace(/\s+/g, " "),
    whatsappNumber: normalizeSignupDigits(form.whatsappNumber).trim(),
    primaryColor: form.primaryColor,
    categories: hasScanned
      ? scannedCategories.value
      : chosenPreset?.categories || ["وجبات رئيسية", "مشروبات", "حلويات"],
    businessType: selectedPresetId.value === "services" ? "services" : "products",
    whatsappOrderingEnabled: form.whatsappOrderingEnabled,
    email: trimmedEmail,
    password: form.password,
    website: form.website,
    ...(hasScanned
      ? {
          scannedItems: scannedItems.value,
          autoFillImages: autoFillImages.value,
        }
      : {}),
  });
};
</script>
