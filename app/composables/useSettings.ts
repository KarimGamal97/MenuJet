import type { Profile } from "~/types";

export const useSettings = () => {
  const client = useSupabaseClient<any>();
  const { $toast } = useNuxtApp();
  const { t } = useI18n();
  const profile = ref<Profile | null>(null);
  const loading = ref(false);
  const uploading = ref(false);
  const coverUploading = ref(false);

  const fetchProfile = async (userId: string) => {
    if (!userId) return;
    loading.value = true;
    try {
      const { data, error } = await client
        .from("profiles")
        .select("*")
        .eq("user_id", userId)
        .maybeSingle();

      if (error) throw error;
      profile.value = data;
      return data;
    } catch (err: any) {
      console.error("Fetch Profile Error:", err);
      $toast.error("Failed to load settings");
    } finally {
      loading.value = false;
    }
  };

  const updateProfile = async (userId: string, updateData: any) => {
    if (!userId) return false;
    loading.value = true;
    try {
      // Strip platform-managed privilege/verification fields on client updates
      const {
        is_phone_verified: _ignoredVerified,
        role: _ignoredRole,
        ...safeUpdateData
      } = updateData || {};

      const { error } = await client
        .from("profiles")
        .update(safeUpdateData)
        .eq("user_id", userId);

      if (error) {
        // Fallback if optional or new bio hub columns don't exist in profiles schema yet
        if (error.message?.includes("column") || (error as any).code === "PGRST204") {
          console.warn("Profiles schema missing optional columns, retrying:", error.message);
          const {
            bio_hub_show_payment: _ignoredShowPay,
            bio_hub_cover: _ignoredCover,
            announcement_starts_at: _ignoredAnnStart,
            announcement_ends_at: _ignoredAnnEnd,
            menu_discounts: _ignoredMenuDiscounts,
            ...withoutNewBioHub
          } = safeUpdateData;

          const firstRetry = await client
            .from("profiles")
            .update(withoutNewBioHub)
            .eq("user_id", userId);

          if (firstRetry.error) {
            if (
              firstRetry.error.message?.includes("column") ||
              (firstRetry.error as any).code === "PGRST204"
            ) {
              const fallbackData = { ...withoutNewBioHub };
              delete fallbackData.vodafone_cash_number;
              delete fallbackData.instapay_account;
              delete fallbackData.payment_methods_allowed;
              delete fallbackData.bio_hub_enabled;
              delete fallbackData.social_instagram;
              delete fallbackData.social_facebook;
              delete fallbackData.social_tiktok;
              delete fallbackData.social_location;
              delete fallbackData.social_phone;
              delete fallbackData.allow_order_editing;
              delete fallbackData.order_edit_window_minutes;
              delete fallbackData.announcement_enabled;
              delete fallbackData.announcement_text;
              delete fallbackData.cashier_ordering_enabled;
              delete fallbackData.business_type;
              const retryRes = await client
                .from("profiles")
                .update(fallbackData)
                .eq("user_id", userId);
              if (retryRes.error) throw retryRes.error;
            } else {
              throw firstRetry.error;
            }
          }
        } else {
          throw error;
        }
      }

      profile.value = { ...profile.value, ...safeUpdateData };
      $toast.success(t("admin.settings_success"));
      return true;
    } catch (err: any) {
      console.error("Update Profile Error:", err);
      $toast.error(err?.message || "فشل تحديث الإعدادات");
      return false;
    } finally {
      loading.value = false;
    }
  };

  const compressLogoFile = async (file: File, maxDimension = 512): Promise<File> => {
    if (
      typeof window === "undefined" ||
      !file.type.startsWith("image/") ||
      file.type === "image/svg+xml"
    ) {
      return file;
    }

    const isAlreadySafe = file.type === "image/jpeg" || file.type === "image/png";

    try {
      const bitmap = await createImageBitmap(file);
      const scale = Math.min(1, maxDimension / Math.max(bitmap.width, bitmap.height));
      const targetWidth = Math.max(1, Math.round(bitmap.width * scale));
      const targetHeight = Math.max(1, Math.round(bitmap.height * scale));

      // Skip re-encoding if already WhatsApp-safe and small enough
      if (scale === 1 && file.size <= 150 * 1024 && isAlreadySafe) {
        bitmap.close();
        return file;
      }

      const usePng = file.type === "image/png" || file.type === "image/webp";
      let outMime = usePng ? "image/png" : "image/jpeg";
      let outExt = usePng ? "png" : "jpg";

      const canvas = document.createElement("canvas");
      canvas.width = targetWidth;
      canvas.height = targetHeight;
      const ctx = canvas.getContext("2d");
      if (!ctx) {
        bitmap.close();
        return file;
      }

      const encodeCanvas = (mime: string, quality?: number) =>
        new Promise<Blob | null>((resolve) => {
          canvas.toBlob((result) => resolve(result), mime, quality);
        });

      if (!usePng) {
        ctx.fillStyle = "#ffffff";
        ctx.fillRect(0, 0, targetWidth, targetHeight);
      }

      ctx.drawImage(bitmap, 0, 0, targetWidth, targetHeight);

      let blob = await encodeCanvas(outMime, usePng ? undefined : 0.86);

      // WhatsApp rejects preview images over 300 KB; fall back to crisp JPEG on white
      if (outMime === "image/png" && (!blob || blob.size > 180 * 1024)) {
        ctx.clearRect(0, 0, targetWidth, targetHeight);
        ctx.fillStyle = "#ffffff";
        ctx.fillRect(0, 0, targetWidth, targetHeight);
        ctx.drawImage(bitmap, 0, 0, targetWidth, targetHeight);
        outMime = "image/jpeg";
        outExt = "jpg";
        blob = await encodeCanvas(outMime, 0.85);
      }

      if (outMime === "image/jpeg" && blob && blob.size > 220 * 1024) {
        blob = await encodeCanvas("image/jpeg", 0.75);
      }

      bitmap.close();

      if (!blob || (isAlreadySafe && scale === 1 && blob.size >= file.size && file.size <= 180 * 1024)) {
        return file;
      }

      const baseName = file.name.replace(/\.[^.]+$/, "") || "logo";
      return new File([blob], `${baseName}.${outExt}`, { type: outMime });
    } catch {
      return file;
    }
  };

  const uploadLogo = async (file: File, userId: string) => {
    if (!file || !userId) return null;
    uploading.value = true;

    const preparedFile = await compressLogoFile(file);
    const fileExt = preparedFile.name.split(".").pop() || "jpg";
    const fileName = `${userId}-${Math.random()}.${fileExt}`;
    const filePath = `logos/${fileName}`;

    try {
      // Try 'menu-images' bucket which is public and standard
      const { error: uploadError } = await client.storage
        .from("menu-images")
        .upload(filePath, preparedFile);

      if (!uploadError) {
        const { data } = client.storage.from("menu-images").getPublicUrl(filePath);
        return data.publicUrl;
      }

      // Fallback to 'logos' bucket
      const { error: fallbackError } = await client.storage
        .from("logos")
        .upload(filePath, preparedFile);

      if (fallbackError) throw fallbackError;

      const { data } = client.storage.from("logos").getPublicUrl(filePath);
      return data.publicUrl;
    } catch (err: any) {
      console.error("Logo Upload Error:", err);
      $toast.error("فشل رفع الشعار");
      return null;
    } finally {
      uploading.value = false;
    }
  };

  const compressCoverFile = async (file: File, maxDimension = 1400): Promise<File> => {
    if (
      typeof window === "undefined" ||
      !file.type.startsWith("image/") ||
      file.type === "image/svg+xml"
    ) {
      return file;
    }

    try {
      const bitmap = await createImageBitmap(file);
      const scale = Math.min(1, maxDimension / Math.max(bitmap.width, bitmap.height));
      const targetWidth = Math.max(1, Math.round(bitmap.width * scale));
      const targetHeight = Math.max(1, Math.round(bitmap.height * scale));

      const canvas = document.createElement("canvas");
      canvas.width = targetWidth;
      canvas.height = targetHeight;
      const ctx = canvas.getContext("2d");
      if (!ctx) {
        bitmap.close();
        return file;
      }

      ctx.fillStyle = "#0f172a";
      ctx.fillRect(0, 0, targetWidth, targetHeight);
      ctx.drawImage(bitmap, 0, 0, targetWidth, targetHeight);
      bitmap.close();

      const blob = await new Promise<Blob | null>((resolve) => {
        canvas.toBlob((result) => resolve(result), "image/jpeg", 0.82);
      });

      if (!blob) return file;
      const baseName = file.name.replace(/\.[^.]+$/, "") || "cover";
      return new File([blob], `${baseName}.jpg`, { type: "image/jpeg" });
    } catch {
      return file;
    }
  };

  const uploadCoverImage = async (file: File, userId: string) => {
    if (!file || !userId) return null;
    coverUploading.value = true;

    const preparedFile = await compressCoverFile(file);
    const filePath = `covers/${userId}-cover.jpg`;
    const cacheBust = Date.now();

    try {
      const { error: uploadError } = await client.storage
        .from("menu-images")
        .upload(filePath, preparedFile, {
          contentType: "image/jpeg",
          upsert: true,
          cacheControl: "31536000",
        });

      if (!uploadError) {
        const { data } = client.storage.from("menu-images").getPublicUrl(filePath);
        return `${data.publicUrl}?v=${cacheBust}`;
      }

      const { error: fallbackError } = await client.storage
        .from("logos")
        .upload(filePath, preparedFile, {
          contentType: "image/jpeg",
          upsert: true,
          cacheControl: "31536000",
        });

      if (fallbackError) throw fallbackError;

      const { data } = client.storage.from("logos").getPublicUrl(filePath);
      return `${data.publicUrl}?v=${cacheBust}`;
    } catch (err: any) {
      console.error("Cover Upload Error:", err);
      $toast.error(t("admin.upload_failed"));
      return null;
    } finally {
      coverUploading.value = false;
    }
  };

  return {
    profile,
    loading,
    uploading,
    coverUploading,
    fetchProfile,
    updateProfile,
    uploadLogo,
    uploadCoverImage,
  };
};
