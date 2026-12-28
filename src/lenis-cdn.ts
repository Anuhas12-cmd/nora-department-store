// Only the prebuilt CDN edition needs this adapter. A regular Vite build bundles npm Lenis.
const library = new Promise<unknown>((resolve, reject) => {
  const script = document.createElement('script')
  script.src = 'https://unpkg.com/lenis@1.3.32/dist/lenis.min.js'
  script.async = true
  script.onload = () => resolve((window as Window & { Lenis?: unknown }).Lenis)
  script.onerror = () => reject(new Error('Lenis unavailable'))
  document.head.appendChild(script)
})
export default library
