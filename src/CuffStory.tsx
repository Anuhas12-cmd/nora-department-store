import { useEffect, useRef } from 'react'
import { href } from './routes'

export function CuffStory() {
  const ref = useRef<HTMLElement>(null)
  useEffect(() => {
    const host = ref.current!
    const motion = matchMedia('(prefers-reduced-motion: reduce)')
    let version = 0,
      cleanup: (() => void) | undefined
    function sync() {
      const id = ++version
      cleanup?.()
      cleanup = undefined
      host.classList.toggle('fallback', motion.matches)
      if (motion.matches) return
      const canvas = document.createElement('canvas')
      const context = canvas.getContext('webgl2', { alpha: true, antialias: true })
      if (!context) {
        host.classList.add('fallback')
        return
      }
      import('./cuff')
        .then(({ mountCuff }) => {
          if (id !== version) return
          cleanup = mountCuff(host, canvas, context)
          if (!cleanup) host.classList.add('fallback')
        })
        .catch(() => {
          if (id === version) host.classList.add('fallback')
        })
    }
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          observer.disconnect()
          motion.addEventListener('change', sync)
          sync()
        }
      },
      { rootMargin: matchMedia('(max-width: 800px)').matches ? '480px' : '1200px' },
    )
    observer.observe(host)
    return () => {
      version++
      observer.disconnect()
      motion.removeEventListener('change', sync)
      cleanup?.()
    }
  }, [])
  return (
    <section
      ref={ref}
      className={
        matchMedia('(prefers-reduced-motion: reduce)').matches
          ? 'cuff-story fallback'
          : 'cuff-story'
      }
      aria-label="Sculpted cuff"
    >
      <div className="cuff-frame">
        <div className="cuff-art" aria-hidden="true">
          <img src="./p13.webp" alt="" />
        </div>
        <div className="cuff-intro">
          <small>Jewellery</small>
          <h2>
            A study
            <br />
            in <em>gold</em>
          </h2>
        </div>
        <div className="cuff-offer">
          <small>Accessories</small>
          <h2>
            Sculpted
            <br />
            <em>Cuff</em>
          </h2>
          <a className="line" href={href('/shop?dept=Accessories&cat=womens-jewellery')}>
            Shop jewellery ↗
          </a>
        </div>
      </div>
    </section>
  )
}
