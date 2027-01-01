<template>
  <div
    :class="
      mode === 'signup'
        ? 'rounded-2xl border border-orange-200/80 bg-gradient-to-br from-orange-50/80 via-white to-amber-50/50 p-3.5 space-y-3'
        : 'space-y-3.5'
    "
  >
    <!-- Header (Signup Mode) -->
    <div v-if="mode === 'signup'" class="flex items-start justify-between gap-2">
      <div class="flex items-start gap-2.5 min-w-0">
        <div class="w-9 h-9 rounded-xl bg-orange-600/10 text-orange-600 flex items-center justify-center shrink-0">
          <BaseIcon name="sparkles" class="w-5 h-5" />
        </div>
        <div class="min-w-0">
          <div class="flex items-center gap-1.5 flex-wrap">
            <h3 class="text-xs font-black text-gray-900">
              {{ $t("login.scan_title") }}
            </h3>
            <span class="px-2 py-0.5 rounded-full bg-orange-600 text-white text-[10px] font-black leading-none">
              {{ $t("login.scan_beta_badge") }}
            </span>
          </div>
          <p class="text-[11px] font-medium text-gray-500 mt-0.5 leading-snug">
            {{ $t("login.scan_subtitle") }}
          </p>
        </div>
      </div>

      <button
        v-if="modelValue.length > 0"
        type="button"
        @click="resetAll"
        class="text-[11px] font-black text-red-600 hover:text-red-700 shrink-0 cursor-pointer"
      >
        {{ $t("login.scan_reset_btn") }}
      </button>
    </div>

    <!-- Hidden Single-File Input -->
    <input
      ref="fileInputRef"
      type="file"
      accept="image/jpeg,image/png,image/webp"
      class="hidden"
      @change="onFileSelect"
    />

    <!-- Live Cooldown Countdown Banner -->
    <div
      v-if="cooldownSeconds > 0"
      class="rounded-xl bg-amber-50 border border-amber-200 px-3 py-2.5 flex items-center justify-between gap-2 text-[11px] font-bold text-amber-900"
    >
      <div class="flex items-center gap-2 min-w-0">
        <BaseIcon name="clock" class="w-4 h-4 shrink-0 text-amber-600" />
        <span class="leading-snug">
          {{ $t("login.scan_cooldown_notice", { time: formattedCooldown }) }}
        </span>
      </div>
      <span
        dir="ltr"
        class="px-2 py-0.5 rounded-lg bg-white border border-amber-200 font-black text-amber-800 shrink-0 tabular-nums"
      >
        {{ formattedCooldown }}
      </span>
    </div>

    <!-- Extracted Items Preview / Editor -->
    <template v-if="modelValue.length > 0">
      <!-- SIGNUP MODE: Compact Preview -->
      <template v-if="mode === 'signup'">
        <div class="rounded-xl bg-emerald-50 border border-emerald-200 px-3 py-2 text-[11px] font-black text-emerald-800 flex items-center gap-1.5">
          <BaseIcon name="check" class="w-4 h-4 shrink-0 text-emerald-600" />
          <span>
            {{
              $t("login.scan_success_summary", {
                items: modelValue.length,
                categories: categories.length,
              })
            }}
          </span>
        </div>

        <div v-if="categories.length > 0" class="flex flex-wrap gap-1.5">
          <span
            v-for="cat in categories"
            :key="cat"
            class="px-2.5 py-0.5 rounded-full bg-white border border-orange-200 text-[10px] font-black text-orange-700"
          >
            {{ cat }}
          </span>
        </div>

        <div class="max-h-40 overflow-y-auto space-y-1.5 pe-1">
          <div
            v-for="(item, idx) in modelValue"
            :key="item.uid || `${item.category}-${item.name}-${idx}`"
            class="flex items-center justify-between gap-2 bg-white border border-gray-100 rounded-xl px-3 py-2 text-[11px]"
          >
            <div class="min-w-0 flex-1">
              <p class="font-black text-gray-800 truncate">{{ item.name }}</p>
              <p class="text-[10px] font-bold text-gray-400 truncate">{{ item.category }}</p>
            </div>
            <div class="flex items-center gap-2 shrink-0">
              <span class="font-black text-orange-600 whitespace-nowrap">
                {{ item.price > 0 ? `${item.price} ${$t("currency")}` : "-" }}
              </span>
              <button
                type="button"
                @click="removeItem(idx)"
                class="w-6 h-6 rounded-lg bg-gray-100 hover:bg-red-50 text-gray-400 hover:text-red-600 flex items-center justify-center transition-colors cursor-pointer"
                :aria-label="$t('common.delete')"
              >
                <BaseIcon name="close" class="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </div>
      </template>

      <!-- ADMIN MODE: Full Editable Rows -->
      <template v-else>
        <div class="flex flex-wrap items-center justify-between gap-2 rounded-2xl bg-slate-50 px-3.5 py-2.5 border border-slate-200/70">
          <div class="flex flex-wrap items-center gap-2 text-xs font-bold">
            <span class="rounded-full bg-white border border-slate-200 px-3 py-1 text-slate-700">
              {{ $t("ai_import.review_categories", { count: activeCategoriesCount }) }}
            </span>
            <span class="rounded-full bg-orange-50 px-3 py-1 text-orange-700">
              {{ $t("ai_import.review_selected", { count: selectedItemsCount }) }}
            </span>
            <span
              v-if="duplicateCount > 0"
              class="rounded-full bg-amber-50 border border-amber-200 px-3 py-1 text-amber-800"
            >
              {{ $t("ai_import.review_duplicates", { count: duplicateCount }) }}
            </span>
          </div>

          <div class="flex items-center gap-3">
            <label class="inline-flex items-center gap-2 text-xs font-bold text-slate-700 cursor-pointer select-none">
              <input
                type="checkbox"
                :checked="allSelected"
                class="h-4 w-4 rounded border-slate-300 text-orange-600 focus:ring-orange-500"
                @change="toggleAll(($event.target as HTMLInputElement).checked)"
              >
              {{ $t("ai_import.select_all") }}
            </label>
            <button
              type="button"
              @click="resetAll"
              class="text-xs font-black text-red-600 hover:text-red-700 cursor-pointer"
            >
              {{ $t("login.scan_reset_btn") }}
            </button>
          </div>
        </div>

        <div
          v-if="exceedsPlanLimit"
          class="rounded-2xl border border-amber-300 bg-amber-50 px-3.5 py-2.5 text-xs font-bold text-amber-900"
        >
          {{
            $t("ai_import.limit_warning", {
              selected: selectedItemsCount,
              remaining: remainingSlots,
              max: maxItems,
            })
          }}
        </div>

        <div class="space-y-2 max-h-[38vh] overflow-y-auto pe-1 custom-scrollbar">
          <div
            v-for="(row, idx) in modelValue"
            :key="row.uid || `${row.category}-${row.name}-${idx}`"
            class="flex flex-col sm:flex-row sm:items-center gap-2.5 rounded-2xl border p-2.5 transition-colors"
            :class="row.selected !== false ? 'bg-white border-slate-200' : 'bg-slate-50/70 border-slate-200/50 opacity-60'"
          >
            <div class="flex items-center gap-2 flex-1 min-w-0">
              <input
                :checked="row.selected !== false"
                type="checkbox"
                :disabled="row.isDuplicate"
                class="h-4 w-4 rounded border-slate-300 text-orange-600 focus:ring-orange-500 shrink-0 cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
                @change="updateRowField(idx, { selected: ($event.target as HTMLInputElement).checked })"
              >

              <span
                v-if="row.isDuplicate"
                class="rounded-lg bg-amber-100 text-amber-800 px-2 py-0.5 text-[10px] font-extrabold shrink-0"
              >
                {{ $t("ai_import.duplicate_badge") }}
              </span>

              <input
                :value="row.name"
                type="text"
                :placeholder="$t('ai_import.col_name')"
                class="flex-1 min-w-0 rounded-xl border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-bold text-slate-900 focus:border-orange-500 focus:bg-white focus:outline-none"
                @input="updateRowField(idx, { name: ($event.target as HTMLInputElement).value })"
              >

              <input
                :value="row.category"
                type="text"
                :placeholder="$t('ai_import.col_category')"
                class="w-28 sm:w-32 shrink-0 rounded-xl border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-semibold text-slate-700 focus:border-orange-500 focus:bg-white focus:outline-none"
                @input="updateRowCategory(idx, ($event.target as HTMLInputElement).value)"
              >
            </div>

            <div class="flex items-center justify-between sm:justify-end gap-2 shrink-0">
              <div class="flex flex-wrap items-center gap-1.5">
                <label
                  v-for="(val, sizeKey) in row.prices"
                  :key="sizeKey"
                  class="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-slate-50 px-2 py-1 text-[11px] font-bold text-slate-600"
                >
                  <span v-if="Object.keys(row.prices).length > 1" class="uppercase text-slate-400">{{ sizeKey }}</span>
                  <input
                    :value="val"
                    type="number"
                    min="0"
                    step="0.5"
                    class="w-14 bg-transparent text-xs font-extrabold text-slate-900 text-center focus:outline-none"
                    dir="ltr"
                    @input="updateRowSizePrice(idx, String(sizeKey), ($event.target as HTMLInputElement).value)"
                  >
                </label>
              </div>

              <BaseButton
                variant="ghost"
                size="sm"
                icon="trash"
                :aria-label="$t('ai_import.delete_row')"
                class="!p-1.5 text-red-500 hover:bg-red-50"
                @click="removeItem(idx)"
              />
            </div>
          </div>
        </div>
      </template>

      <!-- Auto-fill Images Option (Shared in both modes) -->
      <label class="flex items-center gap-2 bg-white border border-gray-200 rounded-xl px-3 py-2 cursor-pointer select-none">
        <input
          type="checkbox"
          :checked="autoFillImages"
          @change="emit('update:autoFillImages', ($event.target as HTMLInputElement).checked)"
          class="w-4 h-4 accent-orange-600 rounded cursor-pointer shrink-0"
        />
        <span class="text-[11px] font-bold text-gray-700 leading-snug">
          {{
            mode === "signup"
              ? $t("login.scan_auto_images_label")
              : $t("ai_import.auto_images_after_save")
          }}
        </span>
      </label>
    </template>

    <!-- Single-Photo Picker & Preview (for Page 1 or adding Page 2 / 3 / 4) -->
    <template v-if="canAddMorePages">
      <template v-if="!selectedFile">
        <button
          type="button"
          :disabled="scanning || cooldownSeconds > 0"
          @click="triggerFilePicker"
          :class="
            mode === 'admin' && modelValue.length === 0
              ? 'w-full flex flex-col items-center justify-center gap-2 rounded-3xl border-2 border-dashed border-orange-200 hover:border-orange-400 bg-orange-50/40 hover:bg-orange-50/70 p-6 sm:p-8 text-center transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed'
              : 'w-full py-3 px-4 rounded-xl border-2 border-dashed border-orange-300 bg-white/80 hover:bg-orange-50/60 transition-colors flex items-center justify-center gap-2 text-xs font-black text-orange-700 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed'
          "
        >
          <template v-if="mode === 'admin' && modelValue.length === 0">
            <div class="w-12 h-12 rounded-2xl bg-white text-orange-600 shadow-xs flex items-center justify-center">
              <BaseIcon name="photo" class="w-6 h-6" />
            </div>
            <span class="text-sm font-extrabold text-slate-900">{{ $t("ai_import.upload_drop_title") }}</span>
            <span class="text-xs text-slate-500">{{ $t("login.scan_subtitle") }}</span>
          </template>
          <template v-else>
            <BaseIcon name="photo" class="w-4 h-4 shrink-0" />
            <span>
              {{
                modelValue.length === 0
                  ? $t("login.scan_pick_btn")
                  : $t("login.scan_add_another_page", {
                      current: scannedPagesCount + 1,
                      max: MAX_PAGES,
                    })
              }}
            </span>
          </template>
        </button>
      </template>

      <div v-else class="space-y-2.5">
        <!-- Row 1: Photo Preview Thumbnail + Info -->
        <div class="flex items-center gap-3 bg-white border border-orange-200/80 rounded-xl p-2.5">
          <div class="relative w-16 h-16 rounded-xl overflow-hidden border border-orange-200 bg-gray-100 shrink-0">
            <img
              :src="selectedFile.previewUrl"
              alt=""
              class="w-full h-full object-cover"
            />
            <button
              type="button"
              :disabled="scanning"
              @click="clearSelectedFile"
              class="absolute top-1 end-1 w-5 h-5 rounded-full bg-gray-900/80 text-white flex items-center justify-center hover:bg-red-600 transition-colors cursor-pointer disabled:opacity-50"
              :aria-label="$t('common.delete')"
            >
              <BaseIcon name="close" class="w-3 h-3" />
            </button>
          </div>
          <div class="min-w-0 flex-1">
            <p class="text-xs font-black text-gray-800 truncate">
              {{ selectedFile.file.name }}
            </p>
            <p class="text-[11px] font-bold text-emerald-600 mt-0.5">
              {{ $t("login.scan_ready_file") }}
            </p>
          </div>
        </div>

        <!-- Row 2: Full-width Scan Button on its own line below the photo -->
        <BaseButton
          type="button"
          variant="primary"
          size="md"
          fullWidth
          class="!rounded-xl !text-xs"
          :loading="scanning"
          :disabled="cooldownSeconds > 0"
          @click="runScan"
        >
          <template v-if="scanning">{{ $t("login.scan_scanning") }}</template>
          <template v-else-if="modelValue.length > 0">{{ $t("login.scan_run_next_btn") }}</template>
          <template v-else>{{ $t("login.scan_run_btn") }}</template>
        </BaseButton>
      </div>
    </template>

    <p v-if="errorMsg && cooldownSeconds === 0" class="text-[11px] font-bold text-red-600 px-1">
      {{ errorMsg }}
    </p>
    <p
      v-if="!canAddMorePages && !selectedFile"
      class="text-[11px] font-bold text-gray-500 bg-white border border-gray-200 rounded-xl px-3 py-2 leading-snug"
    >
      {{ $t("login.scan_limit_reached_hint", { max: MAX_TOTAL_ITEMS }) }}
    </p>
  </div>
</template>

<script setup lang="ts">
export interface ScannedMenuItemRow {
  uid?: string;
  selected?: boolean;
  isDuplicate?: boolean;
  name: string;
  category: string;
  price: number;
  prices: Record<string, number>;
  description: string;
  available: boolean;
}

interface SelectedFile {
  file: File;
  previewUrl: string;
}

const props = withDefaults(
  defineProps<{
    mode: "signup" | "admin";
    modelValue: ScannedMenuItemRow[];
    categories: string[];
    autoFillImages: boolean;
    currentItemsCount?: number;
    maxItems?: number;
  }>(),
  {
    currentItemsCount: 0,
    maxItems: -1,
  },
);

const emit = defineEmits<{
  (e: "update:modelValue", items: ScannedMenuItemRow[]): void;
  (e: "update:categories", categories: string[]): void;
  (e: "update:autoFillImages", value: boolean): void;
  (e: "scanning-change", scanning: boolean): void;
}>();

const { t } = useI18n();

const MAX_PAGES = 4;
const MAX_TOTAL_ITEMS = 150;
const ALLOWED_TYPES = new Set([
  "image/jpeg",
  "image/jpg",
  "image/png",
  "image/webp",
]);

const fileInputRef = ref<HTMLInputElement | null>(null);
const selectedFile = ref<SelectedFile | null>(null);
const scannedPagesCount = ref(0);
const scanning = ref(false);
const errorMsg = ref("");
const cooldownSeconds = ref(0);
let cooldownTimer: ReturnType<typeof setInterval> | null = null;

const scanEndpoint = computed(() =>
  props.mode === "admin"
    ? "/api/admin/menu/scan-image"
    : "/api/public/scan-menu-preview",
);

const canAddMorePages = computed(
  () => scannedPagesCount.value < MAX_PAGES && props.modelValue.length < MAX_TOTAL_ITEMS,
);

const selectedItemsCount = computed(
  () => props.modelValue.filter((row) => row.selected !== false && row.name.trim().length > 0).length,
);

const activeCategoriesCount = computed(() => {
  const set = new Set<string>();
  for (const row of props.modelValue) {
    if (row.selected !== false && row.name.trim().length > 0) {
      const cat = row.category.trim();
      if (cat) set.add(cat);
    }
  }
  return set.size;
});

const duplicateCount = computed(
  () => props.modelValue.filter((row) => row.isDuplicate).length,
);

const nonDuplicateItems = computed(() =>
  props.modelValue.filter((row) => !row.isDuplicate),
);

const allSelected = computed(
  () =>
    nonDuplicateItems.value.length > 0 &&
    nonDuplicateItems.value.every((row) => row.selected !== false),
);

const remainingSlots = computed(() => {
  if (props.maxItems === -1) return Number.POSITIVE_INFINITY;
  return Math.max(0, props.maxItems - props.currentItemsCount);
});

const exceedsPlanLimit = computed(
  () =>
    props.mode === "admin" &&
    props.maxItems !== -1 &&
    selectedItemsCount.value > remainingSlots.value,
);

const formattedCooldown = computed(() => {
  const mins = Math.floor(cooldownSeconds.value / 60);
  const secs = cooldownSeconds.value % 60;
  return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
});

const stopCooldown = () => {
  if (cooldownTimer) {
    clearInterval(cooldownTimer);
    cooldownTimer = null;
  }
  cooldownSeconds.value = 0;
};

const startCooldown = (seconds: number) => {
  stopCooldown();
  cooldownSeconds.value = Math.max(1, Math.ceil(seconds));
  errorMsg.value = "";
  cooldownTimer = setInterval(() => {
    if (cooldownSeconds.value <= 1) {
      stopCooldown();
      return;
    }
    cooldownSeconds.value -= 1;
  }, 1000);
};

const triggerFilePicker = () => {
  if (cooldownSeconds.value > 0) return;
  errorMsg.value = "";
  fileInputRef.value?.click();
};

const clearSelectedFile = () => {
  if (selectedFile.value) {
    URL.revokeObjectURL(selectedFile.value.previewUrl);
    selectedFile.value = null;
  }
  errorMsg.value = "";
};

const onFileSelect = (event: Event) => {
  const input = event.target as HTMLInputElement;
  const file = input.files?.[0];
  input.value = "";
  if (!file) return;

  errorMsg.value = "";
  if (!file.type || !ALLOWED_TYPES.has(file.type.toLowerCase())) {
    errorMsg.value = t("login.scan_error_invalid_type");
    return;
  }

  clearSelectedFile();
  selectedFile.value = {
    file,
    previewUrl: URL.createObjectURL(file),
  };
};

const encodeBitmapJpeg = async (
  bitmap: ImageBitmap,
  maxDimension: number,
  quality: number,
): Promise<Blob | null> => {
  const scale = Math.min(1, maxDimension / Math.max(bitmap.width, bitmap.height));
  const width = Math.max(1, Math.round(bitmap.width * scale));
  const height = Math.max(1, Math.round(bitmap.height * scale));
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!ctx) return null;
  ctx.drawImage(bitmap, 0, 0, width, height);
  return await new Promise<Blob | null>((resolve) => {
    canvas.toBlob((res) => resolve(res), "image/jpeg", quality);
  });
};

const compressForScan = async (
  file: File,
  maxDimension = 1600,
  maxBytes = 1.1 * 1024 * 1024,
): Promise<Blob> => {
  if (typeof window === "undefined") return file;
  try {
    const bitmap = await createImageBitmap(file);
    try {
      const largestSide = Math.max(bitmap.width, bitmap.height);
      if (largestSide <= maxDimension && file.size <= Math.min(700 * 1024, maxBytes)) {
        return file;
      }

      let smallestBlob: Blob | null = null;
      const attempts: Array<[number, number]> = [
        [maxDimension, 0.85],
        [maxDimension, 0.72],
        [maxDimension, 0.6],
        [maxDimension, 0.5],
        [1200, 0.7],
        [1200, 0.55],
      ];

      for (const [dim, quality] of attempts) {
        const blob = await encodeBitmapJpeg(bitmap, dim, quality);
        if (!blob || blob.size === 0) continue;
        if (!smallestBlob || blob.size < smallestBlob.size) {
          smallestBlob = blob;
        }
        if (blob.size <= maxBytes) return blob;
      }

      return smallestBlob || file;
    } finally {
      bitmap.close();
    }
  } catch {
    return file;
  }
};

const normalizeMergeKey = (name: string, category: string) =>
  `${name.trim().toLowerCase()}|${category.trim().toLowerCase()}`;

const syncCategoriesFromItems = (items: ScannedMenuItemRow[]) => {
  const cats = Array.from(
    new Set(items.map((item) => item.category.trim()).filter(Boolean)),
  );
  emit("update:categories", cats);
};

const updateRowField = (index: number, patch: Partial<ScannedMenuItemRow>) => {
  const next = props.modelValue.map((row, idx) =>
    idx === index ? { ...row, ...patch } : row,
  );
  emit("update:modelValue", next);
};

const updateRowCategory = (index: number, category: string) => {
  const next = props.modelValue.map((row, idx) =>
    idx === index ? { ...row, category } : row,
  );
  emit("update:modelValue", next);
  syncCategoriesFromItems(next);
};

const updateRowSizePrice = (index: number, sizeKey: string, rawValue: string) => {
  const parsed = Number(rawValue);
  const val = Number.isFinite(parsed) && parsed > 0 ? Math.round(parsed * 100) / 100 : 0;
  const next = props.modelValue.map((row, idx) => {
    if (idx !== index) return row;
    const prices = { ...row.prices, [sizeKey]: val };
    const positives = Object.values(prices).filter((v) => v > 0);
    const minPrice = positives.length > 0 ? Math.min(...positives) : 0;
    return { ...row, prices, price: minPrice, available: minPrice > 0 };
  });
  emit("update:modelValue", next);
};

const toggleAll = (checked: boolean) => {
  const next = props.modelValue.map((row) =>
    row.isDuplicate ? row : { ...row, selected: checked },
  );
  emit("update:modelValue", next);
};

const runScan = async () => {
  if (!selectedFile.value || scanning.value || cooldownSeconds.value > 0) return;
  scanning.value = true;
  emit("scanning-change", true);
  errorMsg.value = "";

  try {
    const original = selectedFile.value.file;
    const compressed = await compressForScan(original);
    const fileName =
      compressed.type === "image/jpeg"
        ? original.name.replace(/\.[^.]+$/, "") + ".jpg"
        : original.name;

    const formData = new FormData();
    formData.append("files", compressed, fileName);
    if (props.categories.length > 0) {
      formData.append("existingCategories", JSON.stringify(props.categories));
    }

    const res = await $fetch<{
      categories?: string[];
      items?: ScannedMenuItemRow[];
    }>(scanEndpoint.value, {
      method: "POST",
      body: formData,
    });

    const incomingItems = Array.isArray(res?.items) ? res.items : [];
    if (incomingItems.length === 0) {
      errorMsg.value = t("login.scan_error_generic");
      return;
    }

    const seenKeys = new Set(
      props.modelValue.map((i) => normalizeMergeKey(i.name, i.category)),
    );
    const mergedItems = [...props.modelValue];

    for (let idx = 0; idx < incomingItems.length; idx++) {
      if (mergedItems.length >= MAX_TOTAL_ITEMS) break;
      const item = incomingItems[idx]!;
      const key = normalizeMergeKey(item.name, item.category);
      if (seenKeys.has(key)) continue;
      seenKeys.add(key);

      const prices =
        item.prices && Object.keys(item.prices).length > 0
          ? { ...item.prices }
          : { fixed: Number(item.price) || 0 };
      const isDuplicate = Boolean(item.isDuplicate);
      const minPrice = Number(item.price) || 0;

      mergedItems.push({
        uid: `ai-${Date.now()}-${scannedPagesCount.value}-${idx}`,
        selected: !isDuplicate,
        isDuplicate,
        name: String(item.name || ""),
        category: String(item.category || ""),
        price: minPrice,
        prices,
        description: String(item.description || ""),
        available: item.available !== false && minPrice > 0,
      });
    }

    const mergedCategories = Array.from(
      new Set([
        ...props.categories,
        ...mergedItems.map((i) => i.category).filter(Boolean),
      ]),
    );

    scannedPagesCount.value += 1;
    clearSelectedFile();
    emit("update:modelValue", mergedItems);
    emit("update:categories", mergedCategories);
    if (scannedPagesCount.value === 1) {
      emit("update:autoFillImages", true);
    }
  } catch (err: unknown) {
    const e = err as {
      statusCode?: number;
      data?: {
        statusCode?: number;
        message?: string;
        statusMessage?: string;
        data?: { retryAfterSec?: number };
        retryAfterSec?: number;
      };
      statusMessage?: string;
    };
    const status = Number(e?.statusCode || e?.data?.statusCode || 0);
    if (status === 429) {
      const retrySec = Number(
        e?.data?.data?.retryAfterSec || e?.data?.retryAfterSec || 300,
      );
      startCooldown(retrySec);
      return;
    }
    errorMsg.value =
      e?.data?.message ||
      e?.data?.statusMessage ||
      e?.statusMessage ||
      t("login.scan_error_generic");
  } finally {
    scanning.value = false;
    emit("scanning-change", false);
  }
};

const removeItem = (index: number) => {
  const next = props.modelValue.filter((_, idx) => idx !== index);
  if (next.length === 0) {
    scannedPagesCount.value = 0;
  }
  emit("update:modelValue", next);
  syncCategoriesFromItems(next);
};

const resetAll = () => {
  clearSelectedFile();
  scannedPagesCount.value = 0;
  errorMsg.value = "";
  emit("update:modelValue", []);
  emit("update:categories", []);
};

defineExpose({ resetAll });

onBeforeUnmount(() => {
  clearSelectedFile();
  stopCooldown();
});
</script>
