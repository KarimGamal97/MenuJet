import type { MaybeRefOrGetter } from 'vue'

export type BusinessType = 'products' | 'services'

/**
 * Resolves business-mode specific labels (`products` vs `services`) from a given
 * business_type source or the authenticated seller profile.
 */
export function useBusinessMode(source?: MaybeRefOrGetter<string | null | undefined>) {
  const { t } = useI18n()
  const authStore = useAuthStore()

  const businessType = computed<BusinessType>(() => {
    const raw = source !== undefined ? toValue(source) : authStore.profile?.business_type
    return raw === 'services' ? 'services' : 'products'
  })

  const isServices = computed(() => businessType.value === 'services')

  const labelKey = (key: string) => `business_modes.${businessType.value}.${key}`
  const label = (key: string) => t(labelKey(key))

  return {
    businessType,
    isServices,
    labelKey,
    label,
  }
}
