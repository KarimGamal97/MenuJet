declare global {
  interface Window {
    fbq?: (...args: unknown[]) => void
    _fbq?: unknown
  }
}

export default defineNuxtPlugin(() => {
  const pixelId = String(useRuntimeConfig().public.metaPixelId || '').trim()
  if (!/^\d{5,25}$/.test(pixelId)) return

  if (!window.fbq) {
    const fbqFn = function (...args: unknown[]) {
      if (fbqFn.callMethod) {
        fbqFn.callMethod(...args)
      } else {
        fbqFn.queue.push(args)
      }
    } as ((...args: unknown[]) => void) & {
      callMethod?: (...args: unknown[]) => void
      queue: unknown[][]
      push: (...args: unknown[]) => void
      loaded: boolean
      version: string
    }
    fbqFn.queue = []
    fbqFn.push = fbqFn
    fbqFn.loaded = true
    fbqFn.version = '2.0'
    window.fbq = fbqFn
    if (!window._fbq) window._fbq = fbqFn

    const script = document.createElement('script')
    script.async = true
    script.src = 'https://connect.facebook.net/en_US/fbevents.js'
    const firstScript = document.getElementsByTagName('script')[0]
    if (firstScript?.parentNode) {
      firstScript.parentNode.insertBefore(script, firstScript)
    } else {
      document.head.appendChild(script)
    }
  }

  window.fbq('init', pixelId)
  window.fbq('track', 'PageView')

  let lastTrackedPath = useRoute().fullPath
  useRouter().afterEach((to) => {
    if (to.fullPath === lastTrackedPath) return
    lastTrackedPath = to.fullPath
    window.fbq?.('track', 'PageView')
  })
})
