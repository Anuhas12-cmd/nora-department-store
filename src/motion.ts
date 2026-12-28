import { useLayoutEffect } from 'react'

type ScrollEngine = {
  start(): void
  stop(): void
  destroy(): void
  resize(): void
  scrollTo(target: number | HTMLElement, options?: { duration?: number; immediate?: boolean }): void
}
type EngineClass = new (config: {
  autoRaf: boolean
  smoothWheel: boolean
  syncTouch: boolean
  lerp: number
  wheelMultiplier: number
  prevent: (node: HTMLElement) => boolean
}) => ScrollEngine

const root = document.documentElement
const reduced = matchMedia('(prefers-reduced-motion: reduce)')
let engine: ScrollEngine | undefined

export function backToTop() {
  if (engine) engine.scrollTo(0, { duration: 1.05 })
  else window.scrollTo({ top: 0, behavior: reduced.matches ? 'instant' : 'smooth' })
}

export function lockPanel(locked: boolean) {
  if (locked) engine?.stop()
  else if (!root.hasAttribute('data-intro')) engine?.start()
}

function setupScrolling() {
  let generation = 0
  async function sync() {
    const id = ++generation
    engine?.destroy()
    engine = undefined
    root.dataset.scrollEngine = 'native'
    if (reduced.matches || matchMedia('(pointer: coarse)').matches) return
    try {
      const module = await import('lenis')
      const Lenis = (await module.default) as unknown as EngineClass
      if (id !== generation) return
      engine = new Lenis({
        autoRaf: true,
        smoothWheel: true,
        syncTouch: false,
        lerp: 0.085,
        wheelMultiplier: 0.94,
        prevent: (node) => node.matches?.('dialog,select,textarea,[data-lenis-prevent]') ?? false,
      })
      root.dataset.scrollEngine = 'lenis'
      if (document.querySelector('dialog[open]') || root.hasAttribute('data-intro')) engine.stop()
    } catch {
      // Wheel, keyboard and touch retain their browser behaviour without the library.
      if (id === generation) root.dataset.scrollEngine = 'native'
    }
  }
  function anchors(e: MouseEvent) {
    if (e.defaultPrevented || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey || e.button !== 0)
      return
    const a = (e.target as Element).closest<HTMLAnchorElement>('a[href*="#"]')
    if (
      !a ||
      a.origin !== location.origin ||
      a.search !== location.search ||
      a.pathname.replace(/index\.html$/, '') !== location.pathname.replace(/index\.html$/, '')
    )
      return
    const dest = document.getElementById(a.hash.slice(1))
    if (!dest) return
    e.preventDefault()
    if (location.hash !== a.hash) history.pushState(null, '', a.hash)
    dest.tabIndex = -1
    dest.focus({ preventScroll: true })
    if (engine) engine.scrollTo(dest, { duration: 1 })
    else dest.scrollIntoView({ behavior: reduced.matches ? 'instant' : 'smooth' })
  }
  void sync()
  reduced.addEventListener('change', sync)
  document.addEventListener('click', anchors)
  return () => {
    generation++
    reduced.removeEventListener('change', sync)
    document.removeEventListener('click', anchors)
    engine?.destroy()
    engine = undefined
  }
}

function startIntro() {
  const cover = document.getElementById('opening')
  if (!cover || !root.hasAttribute('data-intro')) return
  const main = document.querySelector('main')!
  const header = document.getElementById('site-header')!
  const footer = document.getElementById('site-footer')!
  const regions = [header, main, footer]
  const started = Number(root.dataset.intro) || performance.now()
  let finished = false
  let timer = 0
  function finish() {
    if (finished) return
    finished = true
    clearTimeout(timer)
    clearTimeout(limit)
    regions.forEach((el) => (el.inert = false))
    cover!.classList.add('depart')
    delete root.dataset.intro
    engine?.resize()
    if (!document.querySelector('dialog[open]')) engine?.start()
    removeEventListener('keydown', skip)
    reduced.removeEventListener('change', finish)
    setTimeout(
      () => {
        cover!.hidden = true
      },
      reduced.matches ? 0 : 650,
    )
  }
  function skip(e: KeyboardEvent) {
    if (['Escape', 'Tab', 'Enter', ' '].includes(e.key)) finish()
  }
  const limit = window.setTimeout(finish, Math.max(0, 3200 - (performance.now() - started)))
  regions.forEach((el) => (el.inert = true))
  addEventListener('keydown', skip)
  reduced.addEventListener('change', finish)
  cover.addEventListener('click', finish, { once: true })
  const leadImage = document.querySelector<HTMLImageElement>(
    '.hero-photo img, .cover-photo img, .search-mast img, .gallery img, .picture img',
  )
  const ready = leadImage?.decode().catch(() => {}) ?? Promise.resolve()
  const minimum = reduced.matches ? 0 : document.body.classList.contains('home') ? 700 : 420
  Promise.all([ready, document.fonts.ready]).then(() => {
    if (!finished)
      timer = window.setTimeout(finish, Math.max(0, minimum - (performance.now() - started)))
  })
  return finish
}

function watchSections() {
  const main = document.querySelector('main')!
  if (!('IntersectionObserver' in window)) return
  const seen = new WeakSet<Element>()
  const observer = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue
        const el = entry.target as HTMLElement
        observer.unobserve(el)
        if (reduced.matches || entry.boundingClientRect.bottom < 0) continue
        const siblings = el.parentElement?.children
        const column = siblings ? Array.from(siblings).indexOf(el) % (innerWidth <= 800 ? 2 : 4) : 0
        el.style.setProperty(
          '--stagger',
          (el.matches('.card,[data-photo]') ? column * 62 : 0) + 'ms',
        )
        el.classList.add('in-view')
      }
    },
    { rootMargin: '0px 0px -3% 0px' },
  )
  function scan() {
    main
      .querySelectorAll(
        '.personal .empty,.index h2,.card:not(#trend-products *),.index [data-photo],#department-preview,.blockpad>.row,.campaign>div,.inner>h1,.category-links,.info,.bagrow',
      )
      .forEach((el) => {
        if (seen.has(el)) return
        seen.add(el)
        observer.observe(el)
      })
  }
  scan()
  const changes = new MutationObserver(scan)
  changes.observe(main, { childList: true, subtree: true })
  return () => {
    changes.disconnect()
    observer.disconnect()
  }
}

function watchNavigation() {
  const header = document.querySelector<HTMLElement>('.store-nav')!
  let reference = 0
  function update() {
    // Ignore elastic overscroll and small reversals on touchpads.
    const y = Math.max(0, Math.min(scrollY, root.scrollHeight - innerHeight))
    const delta = y - reference
    if (y <= 8) {
      if (root.dataset.nav) delete root.dataset.nav
    } else {
      if (Math.abs(delta) < 10) return
      if (delta < 0) {
        if (root.dataset.nav !== 'shown') root.dataset.nav = 'shown'
      } else if (root.dataset.nav !== 'hidden' && y >= header.offsetHeight) {
        root.dataset.nav = 'hidden'
      }
    }
    reference = y
  }
  update()
  window.addEventListener('scroll', update, { passive: true })
  return () => {
    window.removeEventListener('scroll', update)
    delete root.dataset.nav
  }
}

export function useStoreMotion() {
  useLayoutEffect(() => {
    const cleanup = [startIntro(), setupScrolling(), watchNavigation(), watchSections()]
    return () => cleanup.forEach((stop) => stop?.())
  }, [])
}
