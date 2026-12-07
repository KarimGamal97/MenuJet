export function useMetaPixel() {
  const trackEvent = (eventName: string, params?: Record<string, unknown>) => {
    if (!import.meta.client || typeof window.fbq !== 'function') return
    if (params) {
      window.fbq('track', eventName, params)
    } else {
      window.fbq('track', eventName)
    }
  }

  return {
    trackEvent,
  }
}
