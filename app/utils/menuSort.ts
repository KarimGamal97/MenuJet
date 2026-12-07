export interface SortableMenuItem {
  id?: string | number;
  sort_order?: number | null;
  available?: boolean | null;
  created_at?: string | null;
}

export interface SortMenuItemsOptions {
  moveUnavailableToEnd?: boolean;
}

export function sortMenuItems<T extends SortableMenuItem>(
  list: T[],
  options: SortMenuItemsOptions = {},
): T[] {
  const { moveUnavailableToEnd = false } = options;

  return [...list].sort((a, b) => {
    if (moveUnavailableToEnd) {
      const aAvail = a.available !== false ? 0 : 1;
      const bAvail = b.available !== false ? 0 : 1;
      if (aAvail !== bAvail) return aAvail - bAvail;
    }

    const aOrder =
      typeof a.sort_order === "number" && Number.isFinite(a.sort_order)
        ? a.sort_order
        : Number.MAX_SAFE_INTEGER;
    const bOrder =
      typeof b.sort_order === "number" && Number.isFinite(b.sort_order)
        ? b.sort_order
        : Number.MAX_SAFE_INTEGER;
    if (aOrder !== bOrder) return aOrder - bOrder;

    const aTime = a.created_at ? Date.parse(a.created_at) || 0 : 0;
    const bTime = b.created_at ? Date.parse(b.created_at) || 0 : 0;
    if (aTime !== bTime) return aTime - bTime;

    return String(a.id ?? "").localeCompare(String(b.id ?? ""));
  });
}
