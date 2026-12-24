/**
 * useAuthUser
 * -----------
 * Centralized composable to get the current authenticated user, their ID,
 * role, and effective owner ID (for admin users sharing a restaurant).
 *
 * Usage:
 *   const { userId, ownerId, userRole } = useAuthUser();
 *
 * - ownerId: if the user has an owner_id (admin under a super_admin), use that for data fetching.
 *            Otherwise falls back to their own userId.
 * - userRole: 'super_admin' | 'admin' | 'user' — fetched from profiles table.
 */
export const useAuthUser = () => {
  const user = useSupabaseUser();
  const client = useSupabaseClient();

  const userId = computed(() => user.value?.id || user.value?.sub || null);

  // useState = shared state across all components (survives page navigation & refresh)
  const resolvedUserId = useState<string | null>('auth_resolved_uid', () => null);
  const ownerId = useState<string | null>('auth_owner_id', () => null);
  const userRole = useState<string | null>('auth_user_role', () => null);

  const resetAuthUser = () => {
    resolvedUserId.value = null;
    ownerId.value = null;
    userRole.value = null;
  };

  const resolveAuthUser = async (targetUid?: string | null) => {
    const uid = targetUid ?? userId.value;
    if (!uid) {
      resetAuthUser();
      return;
    }

    if (resolvedUserId.value === uid && ownerId.value) return;

    // Reset immediately when switching accounts so stale ownerId never leaks to queries
    if (resolvedUserId.value && resolvedUserId.value !== uid) {
      ownerId.value = null;
      userRole.value = null;
    }

    resolvedUserId.value = uid;

    const { data } = await client
      .from('profiles')
      .select('owner_id, role')
      .eq('user_id', uid)
      .maybeSingle();

    // Abort if session changed again while request was in flight
    if (userId.value && userId.value !== uid) return;

    userRole.value = data?.role || null;
    ownerId.value = data?.owner_id || uid;
  };

  watch(
    userId,
    (uid) => {
      void resolveAuthUser(uid);
    },
    { immediate: true }
  );

  const isPlatformOwner = computed(() => isPlatformOwnerRole(userRole.value));
  const canManageRestaurant = computed(() =>
    canManageRestaurantRole(userRole.value),
  );

  return {
    user,
    userId,
    ownerId,
    userRole,
    isPlatformOwner,
    canManageRestaurant,
    resolveAuthUser,
    resetAuthUser,
  };
};
