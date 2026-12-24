// Loads the Razorpay Checkout script on demand (payment pages only)
// instead of on every page via index.html.
let loadPromise: Promise<boolean> | null = null

export function loadRazorpayCheckout(): Promise<boolean> {
  if (typeof window !== 'undefined' && typeof window.Razorpay === 'function') {
    return Promise.resolve(true)
  }
  if (loadPromise) return loadPromise

  loadPromise = new Promise<boolean>((resolve) => {
    const script = document.createElement('script')
    script.src = 'https://checkout.razorpay.com/v1/checkout.js'
    script.async = true
    script.onload = () =>
      resolve(typeof window.Razorpay === 'function')
    script.onerror = () => {
      loadPromise = null
      resolve(false)
    }
    document.head.appendChild(script)
  })
  return loadPromise
}
