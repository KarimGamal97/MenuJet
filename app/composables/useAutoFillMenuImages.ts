import type { Ref } from "vue";

interface MenuItemWithImage {
  image?: string | null;
}

interface UseAutoFillMenuImagesOptions {
  items: Ref<MenuItemWithImage[] | null | undefined>;
  refreshAfterAiImport: () => Promise<void>;
}

interface AutoFillResponse {
  skippedReason?: string;
  processedIds?: string[];
  usedPixabayIds?: number[];
  updatedCount?: number;
  remainingCount?: number;
  rateLimited?: boolean;
  done?: boolean;
}

export function useAutoFillMenuImages(options: UseAutoFillMenuImagesOptions) {
  const { items, refreshAfterAiImport } = options;
  const { t } = useI18n();
  const { $toast } = useNuxtApp();

  const autoFillingImages = ref(false);
  const autoFillTotal = ref(0);
  const autoFillProcessed = ref(0);
  let autoFillCancelled = false;

  const itemsWithoutImagesCount = computed(() =>
    (items.value || []).filter(
      (item) => !item?.image || !String(item.image).trim(),
    ).length,
  );

  const autoFillPercent = computed(() => {
    if (!autoFillTotal.value) return 0;
    return Math.min(
      100,
      Math.round((autoFillProcessed.value / autoFillTotal.value) * 100),
    );
  });

  const cancelAutoFill = () => {
    autoFillCancelled = true;
    autoFillingImages.value = false;
  };

  const runOnboardingAutoFill = async (expectedTotal: number) => {
    autoFillingImages.value = true;
    autoFillTotal.value = Math.max(1, Number(expectedTotal) || 1);
    autoFillProcessed.value = 0;
    autoFillCancelled = false;

    let usedPixabayIds: number[] = [];
    let skipIds: string[] = [];
    let totalUpdated = 0;
    let wasRateLimited = false;

    try {
      for (let step = 0; step < 32; step++) {
        if (autoFillCancelled) break;

        const res = await $fetch<AutoFillResponse>(
          "/api/admin/menu/auto-fill-images",
          {
            method: "POST",
            body: {
              limit: 5,
              usedPixabayIds,
              skipIds,
            },
          },
        );

        if (res?.skippedReason === "unconfigured") {
          autoFillingImages.value = false;
          return;
        }

        const processedIds = Array.isArray(res?.processedIds)
          ? res.processedIds
          : [];
        skipIds = [...skipIds, ...processedIds];
        autoFillProcessed.value += processedIds.length;
        if (Array.isArray(res?.usedPixabayIds)) {
          usedPixabayIds = res.usedPixabayIds;
        }

        const updated = Number(res?.updatedCount || 0);
        totalUpdated += updated;
        if (updated > 0) {
          await refreshAfterAiImport();
        }

        const remaining = Number(res?.remainingCount || 0);
        if (autoFillProcessed.value + remaining > autoFillTotal.value) {
          autoFillTotal.value = autoFillProcessed.value + remaining;
        }

        if (res?.rateLimited) {
          wasRateLimited = true;
          break;
        }
        if (res?.done || processedIds.length === 0) break;
      }

      if (!autoFillCancelled) {
        if (wasRateLimited) {
          $toast?.info?.(
            t("admin.auto_fill_partial_toast", { count: totalUpdated }),
          );
        } else if (totalUpdated > 0) {
          $toast?.success?.(
            t("admin.auto_fill_done_toast", { count: totalUpdated }),
          );
        } else {
          $toast?.info?.(t("admin.auto_fill_no_matches_toast"));
        }
      }
    } catch (err) {
      console.warn("Onboarding auto-fill error:", err);
    } finally {
      autoFillingImages.value = false;
    }
  };

  const handleAfterAiImport = async (payload?: {
    autoFillImages?: boolean;
    insertedCount?: number;
  }) => {
    await refreshAfterAiImport();
    if (
      payload?.autoFillImages &&
      payload?.insertedCount &&
      payload.insertedCount > 0 &&
      !autoFillingImages.value
    ) {
      void runOnboardingAutoFill(payload.insertedCount);
    }
  };

  onMounted(() => {
    if (!import.meta.client) return;
    try {
      const raw = sessionStorage.getItem("menujet_onboarding_auto_fill");
      if (!raw) return;
      sessionStorage.removeItem("menujet_onboarding_auto_fill");
      const parsed = JSON.parse(raw);
      const isFresh =
        parsed?.startedAt && Date.now() - Number(parsed.startedAt) < 10 * 60 * 1000;
      if (isFresh) {
        void runOnboardingAutoFill(parsed?.total || 10);
      }
    } catch {
      // Ignore storage errors
    }
  });

  onBeforeUnmount(() => {
    autoFillCancelled = true;
  });

  return {
    autoFillingImages,
    autoFillTotal,
    autoFillProcessed,
    autoFillPercent,
    itemsWithoutImagesCount,
    cancelAutoFill,
    runOnboardingAutoFill,
    handleAfterAiImport,
  };
}
