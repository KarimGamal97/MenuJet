import { toValue, type MaybeRefOrGetter } from "vue";

export const useFavorites = (restaurantKey: MaybeRefOrGetter<string | null | undefined>) => {
  const favoriteIds = ref<string[]>([]);
  const favoritesLoaded = ref(false);

  const storageKey = computed(() => {
    const raw = String(toValue(restaurantKey) || "").trim().toLowerCase();
    return raw ? `menujet_favorites_${raw}` : "";
  });

  const saveFavorites = () => {
    if (typeof window === "undefined") return;
    const key = storageKey.value;
    if (!key) return;
    try {
      localStorage.setItem(key, JSON.stringify(favoriteIds.value));
    } catch {
      // Ignore storage quota or privacy restrictions
    }
  };

  const loadFavorites = () => {
    if (typeof window === "undefined") return;
    const key = storageKey.value;
    if (!key) {
      favoriteIds.value = [];
      favoritesLoaded.value = true;
      return;
    }
    try {
      const saved = localStorage.getItem(key);
      if (!saved) {
        favoriteIds.value = [];
      } else {
        const parsed = JSON.parse(saved);
        favoriteIds.value = Array.isArray(parsed)
          ? [...new Set(parsed.map((id) => String(id).trim()).filter(Boolean))]
          : [];
      }
    } catch {
      favoriteIds.value = [];
    } finally {
      favoritesLoaded.value = true;
    }
  };

  const isFavorite = (id: string | number | null | undefined): boolean => {
    if (id === null || id === undefined || id === "") return false;
    return favoriteIds.value.includes(String(id));
  };

  const toggleFavorite = (id: string | number | null | undefined): boolean => {
    if (id === null || id === undefined || id === "") return false;
    const normalized = String(id);
    const idx = favoriteIds.value.indexOf(normalized);
    let added = false;
    if (idx > -1) {
      favoriteIds.value.splice(idx, 1);
    } else {
      favoriteIds.value.unshift(normalized);
      added = true;
    }
    saveFavorites();
    return added;
  };

  const pruneMissingFavorites = (validIds: Array<string | number>) => {
    if (!favoritesLoaded.value || !favoriteIds.value.length || !validIds.length) return;
    const validSet = new Set(validIds.map((id) => String(id)));
    const filtered = favoriteIds.value.filter((id) => validSet.has(id));
    if (filtered.length !== favoriteIds.value.length) {
      favoriteIds.value = filtered;
      saveFavorites();
    }
  };

  if (import.meta.client) {
    watch(storageKey, () => {
      loadFavorites();
    });
  }

  return {
    favoriteIds,
    favoritesLoaded,
    loadFavorites,
    saveFavorites,
    isFavorite,
    toggleFavorite,
    pruneMissingFavorites,
  };
};
