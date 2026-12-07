import type { MenuItem } from "~/types";
import { sortMenuItems } from "~/utils/menuSort";

export const useMenu = () => {
  const client = useSupabaseClient<any>();
  const { $toast } = useNuxtApp();
  const { t } = useI18n();
  const items = ref<MenuItem[]>([]);
  const pending = ref(false);
  const loading = ref(false);
  const uploading = ref(false);
  const reordering = ref(false);

  const fetchMenuItems = async (userId: string) => {
    if (!userId) return;
    pending.value = true;
    try {
      const { data, error } = await client
        .from("menu_items")
        .select("*")
        .eq("user_id", userId);

      if (error) throw error;
      items.value = sortMenuItems(data || []);
    } catch (err: any) {
      console.error("Fetch Menu Error Details:", {
        message: err.message,
        details: err.details,
        hint: err.hint,
        userId: userId,
      });
      $toast.error("Failed to load menu items");
    } finally {
      pending.value = false;
    }
  };

  const addItemToMenu = async (item: any, userId: string) => {
    if (!userId) return false;
    loading.value = true;
    try {
      let { data, error } = await client
        .from("menu_items")
        .insert([{ ...item, user_id: userId }])
        .select()
        .single();

      if (
        error &&
        (error.message?.includes("column") || (error as { code?: string }).code === "PGRST204")
      ) {
        const { old_price: _ignoredOldPrice, sort_order: _ignoredSortOrder, ...fallbackItem } = item;
        const retry = await client
          .from("menu_items")
          .insert([{ ...fallbackItem, user_id: userId }])
          .select()
          .single();
        data = retry.data;
        error = retry.error;
      }

      if (error) throw error;
      if (typeof (data as MenuItem)?.sort_order === "number") {
        items.value = sortMenuItems([...items.value, data as MenuItem]);
      } else {
        items.value.unshift(data as MenuItem);
      }
      $toast.success(t("admin.item_added_successfully"));
      return data;
    } catch (err: any) {
      console.error("Add Menu Item Error:", err);
      $toast.error(t("admin.item_added_error"));
      return false;
    } finally {
      loading.value = false;
    }
  };

  const updateMenuItem = async (id: string | number, updates: any) => {
    if (!id) return false;
    loading.value = true;
    try {
      let { data, error } = await client
        .from("menu_items")
        .update(updates)
        .eq("id", id)
        .select()
        .single();

      if (
        error &&
        (error.message?.includes("column") || (error as { code?: string }).code === "PGRST204")
      ) {
        const { old_price: _ignored, ...fallbackUpdates } = updates;
        const retry = await client
          .from("menu_items")
          .update(fallbackUpdates)
          .eq("id", id)
          .select()
          .single();
        data = retry.data;
        error = retry.error;
      }

      if (error) throw error;

      const idx = items.value.findIndex((m) => m.id === id);
      if (idx !== -1) items.value[idx] = data as MenuItem;

      $toast.success(t("admin.item_updated_successfully"));
      return data;
    } catch (err: any) {
      console.error("Update Menu Item Error:", err);
      $toast.error(t("admin.item_updated_error"));
      return false;
    } finally {
      loading.value = false;
    }
  };

  const deleteMenuItem = async (id: string | number) => {
    if (!id) return false;
    loading.value = true;
    try {
      const { error } = await client.from("menu_items").delete().eq("id", id);

      if (error) throw error;

      const idx = items.value.findIndex((m) => m.id === id);
      if (idx !== -1) items.value.splice(idx, 1);

      $toast.success(t("admin.item_deleted_successfully") || "Item deleted successfully");
      return true;
    } catch (err: any) {
      console.error("Delete Menu Item Error:", err);
      $toast.error(t("admin.item_deleted_error") || "Failed to delete menu item");
      return false;
    } finally {
      loading.value = false;
    }
  };

  const reorderMenuItems = async (
    updates: Array<{ id: string | number; sort_order: number }>,
    rollbackSnapshot?: MenuItem[],
  ): Promise<boolean> => {
    if (!updates.length) return true;
    reordering.value = true;
    try {
      const results = await Promise.all(
        updates.map(({ id, sort_order }) =>
          client.from("menu_items").update({ sort_order }).eq("id", id),
        ),
      );
      const failed = results.find((res) => res.error);
      if (failed?.error) throw failed.error;

      $toast.success(t("admin.reorder_saved"), { id: "reorder-save" });
      return true;
    } catch (err: any) {
      console.error("Reorder Menu Items Error:", err);
      if (rollbackSnapshot) {
        items.value = rollbackSnapshot;
      }
      $toast.error(t("admin.reorder_error"), { id: "reorder-save" });
      return false;
    } finally {
      reordering.value = false;
    }
  };

  const deleteItemsByCategory = async (category: string, userId: string) => {
    if (!category || !userId) return false;
    try {
      const { error } = await client
        .from("menu_items")
        .delete()
        .eq("user_id", userId)
        .eq("category", category);

      if (error) throw error;

      // Remove from local state
      items.value = items.value.filter((m) => m.category !== category);
      return true;
    } catch (err: any) {
      console.error("Delete Items By Category Error:", err);
      return false;
    }
  };

  const updateItemsCategory = async (
    oldCategory: string,
    newCategory: string,
    userId: string,
  ) => {
    if (!oldCategory || !newCategory || !userId) return false;
    try {
      const { error } = await client
        .from("menu_items")
        .update({ category: newCategory })
        .eq("user_id", userId)
        .eq("category", oldCategory);

      if (error) throw error;

      // Update local state
      items.value = items.value.map((m) =>
        m.category === oldCategory ? { ...m, category: newCategory } : m,
      );
      return true;
    } catch (err: any) {
      console.error("Update Items Category Error:", err);
      return false;
    }
  };

  const uploadMenuImage = async (file: File, userId: string) => {
    if (!file || !userId) return null;

    // Validate size (max 2MB)
    const maxSize = 2 * 1024 * 1024;
    if (file.size > maxSize) {
      $toast.error("حجم الصورة كبير جداً، الحد الأقصى 2 ميجابايت");
      return null;
    }

    // Validate mime type
    const validTypes = ["image/jpeg", "image/png", "image/webp", "image/jpg"];
    if (file.type && !validTypes.includes(file.type.toLowerCase())) {
      $toast.error("صيغة الصورة غير مدعومة");
      return null;
    }

    uploading.value = true;

    const fileExt = file.name.split(".").pop();
    const fileName = `${userId}-${Math.random()}.${fileExt}`;
    const filePath = `items/${fileName}`;

    try {
      const { error: uploadError } = await client.storage
        .from("menu-images")
        .upload(filePath, file);

      if (uploadError) throw uploadError;

      const { data } = client.storage
        .from("menu-images")
        .getPublicUrl(filePath);
      return data.publicUrl;
    } catch (err: any) {
      console.error("Image Upload Error:", err);
      $toast.error("Failed to upload image");
      return null;
    } finally {
      uploading.value = false;
    }
  };

  return {
    items,
    pending,
    loading,
    uploading,
    reordering,
    fetchMenuItems,
    addItemToMenu,
    updateMenuItem,
    deleteMenuItem,
    reorderMenuItems,
    deleteItemsByCategory,
    updateItemsCategory,
    uploadMenuImage,
  };
};
