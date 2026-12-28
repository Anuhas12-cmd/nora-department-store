import { useLayoutEffect, useState, useRef } from 'react'
import { featured, selectProducts, type Product } from './catalog'
import { slot, type Store } from './store'

const number = (n: number) => String(n).padStart(2, '0')

export function FeaturedProducts({ store }: { store: Store }) {
  const items = selectProducts(store.all, featured)
  if (items.length < 6) return slot('trend-products', store.message ?? store.grid(items))
  return <Carousel store={store} items={items} />
}
function Carousel({ store, items }: { store: Store; items: Product[] }) {
  const wrap = (index: number) => (index + items.length) % items.length
  const [start, setStart] = useState(0)
  const previous = useRef(0)
  const advance = (direction: number) => setStart((i) => wrap(i + direction))
  // One extra card at either edge lets the track slide across the wrap point.
  const cards = Array.from({ length: 6 }, (_, i) => items[wrap(start + i - 1)])
  useLayoutEffect(() => {
    const viewport = document.getElementById('trend-products')!
    const track = viewport.querySelector<HTMLElement>('.products')!
    const compact = matchMedia('(max-width:800px)')
    function update() {
      Array.from(track.children).forEach((card, i) => {
        ;(card as HTMLElement).inert = i === 0 || i > (compact.matches ? 2 : 4)
      })
    }
    update()
    compact.addEventListener('change', update)
    const delta = wrap(start - previous.current)
    previous.current = start
    let animation: Animation | undefined
    if (delta && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
      const distance =
        track.children[1].getBoundingClientRect().left -
        track.children[0].getBoundingClientRect().left
      animation = track.animate(
        [{ translate: (delta === 1 ? distance : -distance) + 'px' }, { translate: '0px' }],
        { duration: 400, easing: 'cubic-bezier(.22,.7,.26,1)' },
      )
    }
    return () => {
      animation?.cancel()
      compact.removeEventListener('change', update)
    }
  }, [start])

  useLayoutEffect(() => {
    const section = document.getElementById('trending')!
    const products = document.getElementById('trend-products')!
    const reduced = matchMedia('(prefers-reduced-motion: reduce)')
    let visible = false,
      hover = false,
      touch: Touch | undefined
    let timer: number | undefined
    function schedule() {
      window.clearTimeout(timer)
      if (
        !visible ||
        hover ||
        touch ||
        document.hidden ||
        reduced.matches ||
        section.querySelector(':focus-visible')
      )
        return
      timer = window.setTimeout(() => {
        if (!document.querySelector('dialog[open]')) advance(1)
        schedule()
      }, 2500)
    }
    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting
      schedule()
    })
    observer.observe(section)
    const controller = new AbortController()
    const options = { signal: controller.signal, passive: true }
    products.addEventListener(
      'pointerenter',
      (e) => {
        hover = e.pointerType === 'mouse'
        schedule()
      },
      options,
    )
    products.addEventListener(
      'pointerleave',
      () => {
        hover = false
        schedule()
      },
      options,
    )
    section.addEventListener('focusin', schedule, options)
    section.addEventListener('focusout', () => queueMicrotask(schedule), options)
    section.addEventListener(
      'touchstart',
      (e) => {
        touch = e.touches[0]
        schedule()
      },
      options,
    )
    section.addEventListener(
      'touchcancel',
      () => {
        touch = undefined
        schedule()
      },
      options,
    )
    section.addEventListener(
      'touchend',
      (e) => {
        if (!touch) return
        const dx = touch.clientX - e.changedTouches[0].clientX
        const dy = touch.clientY - e.changedTouches[0].clientY
        if (Math.abs(dx) > Math.max(45, Math.abs(dy))) advance(Math.sign(dx))
        touch = undefined
        schedule()
      },
      options,
    )
    reduced.addEventListener('change', schedule, options)
    document.addEventListener('visibilitychange', schedule, options)
    return () => {
      controller.abort()
      observer.disconnect()
      window.clearTimeout(timer)
    }
  }, [])
  return (
    <>
      {slot(
        'trend-controls',
        <>
          <button aria-label="Previous product" onClick={() => advance(-1)}>
            ←
          </button>
          <small>
            {number(start + 1)} / {number(items.length)}
          </small>
          <button aria-label="Next product" onClick={() => advance(1)}>
            →
          </button>
        </>,
      )}
      {slot('trend-products', store.grid(cards))}
    </>
  )
}
