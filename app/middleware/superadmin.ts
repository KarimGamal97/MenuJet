// middleware/superadmin.ts
export default defineNuxtRouteMiddleware(async (to, from) => {
  const user = useSupabaseUser();
  let uid: string | null = (user.value as any)?.id || (user.value as any)?.sub || null;

  if (import.meta.server) {
    const { auth } = useSupabaseClient();
    const {
      data: { session },
    } = await auth.getSession();
    if (!session) return navigateTo("/login");
    uid = uid || session.user.id;
  } else {
    if (!user.value) return navigateTo("/login");
  }

  const authStore = useAuthStore();
  const profileMatches =
    authStore.profile &&
    (authStore.profile.user_id === uid || authStore.profile.id === uid);

  if (!profileMatches) {
    await authStore.fetchUserProfile(uid || undefined);
  }

  if (!authStore.isPlatformOwner) {
    return navigateTo("/admin");
  }
});
