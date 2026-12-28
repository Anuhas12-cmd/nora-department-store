import { useEffect, useRef, useState } from 'react'
import { localImage, type Product } from './catalog'
import { href } from './routes'

const campaigns = [
  {
    image: 'hero',
    alt: 'Ivory tailoring with an oxblood handbag',
    edit: 'signature',
    first: 'Soft',
    second: 'Structure',
    id: 174,
  },
  {
    image: 'still',
    alt: 'Headphones, amber fragrance and a leather folio',
    edit: 'everyday',
    first: 'Daily',
    second: 'Objects',
    id: 101,
  },
  {
    image: 'beauty',
    alt: 'Amber perfume and gold on burgundy silk',
    edit: 'beauty',
    first: 'Amber',
    second: '& Gold',
    id: 7,
  },
]

function Arrow() {
  return (
    <svg width="36" height="16" viewBox="0 0 36 16" fill="none" aria-hidden="true">
      <path d="M0 8h35m-7-7 7 7-7 7" stroke="currentColor" strokeWidth="1.3" />
    </svg>
  )
}

export function Hero({
  products,
  view,
}: {
  products: Product[]
  view: (product: Product) => void
}) {
  const [index, select] = useState(0)
  const [reducedMotion, setReducedMotion] = useState(
    () => matchMedia('(prefers-reduced-motion: reduce)').matches,
  )
  const [warm, setWarm] = useState([0])
  useEffect(() => {
    const remember = (slide: number) =>
      setWarm((loaded) => (loaded.includes(slide) ? loaded : [...loaded, slide]))
    remember(index)
    if (reducedMotion) return
    const timer = window.setTimeout(() => remember((index + 1) % campaigns.length), 1800)
    return () => clearTimeout(timer)
  }, [index, reducedMotion])
  const hero = useRef<HTMLElement>(null)
  useEffect(() => {
    const motion = matchMedia('(prefers-reduced-motion: reduce)')
    const update = () => setReducedMotion(motion.matches)
    motion.addEventListener('change', update)
    return () => motion.removeEventListener('change', update)
  }, [])
  useEffect(() => {
    if (reducedMotion) return
    const timer = window.setInterval(() => {
      const el = hero.current
      if (!el || document.hidden || document.querySelector('dialog[open], html[data-intro]')) return
      if (
        el.getBoundingClientRect().bottom <= 0 ||
        el.querySelector('.line:hover, .feature:hover, .line:focus-visible, .feature:focus-visible')
      )
        return
      select((i) => (i + 1) % campaigns.length)
    }, 3500)
    return () => window.clearInterval(timer)
  }, [reducedMotion, index])

  const touch = useRef([0, 0])
  const step = (delta: number) => select((i) => (i + delta + campaigns.length) % campaigns.length)
  const active = campaigns[index]
  const product = products.find((p) => p.id === active.id)
  return (
    <section
      ref={hero}
      className="hero stage"
      aria-label="Featured collections"
      aria-roledescription="carousel"
      onKeyDown={(e) => {
        if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
          e.preventDefault()
          step(e.key === 'ArrowRight' ? 1 : -1)
        }
      }}
      onTouchStart={(e) => {
        touch.current = [e.touches[0].clientX, e.touches[0].clientY]
      }}
      onTouchEnd={(e) => {
        const t = e.changedTouches[0],
          dx = touch.current[0] - t.clientX
        if (Math.abs(dx) > 48 && Math.abs(dx) > Math.abs(t.clientY - touch.current[1]) * 1.5)
          step(Math.sign(dx))
      }}
    >
      <div className="camera">
        {campaigns.map((c, i) => (
          <div className={'scene ' + c.image + '-photo'} key={c.image} aria-hidden={index !== i}>
            <img
              src={warm.includes(i) || i === index ? localImage(c.image) : undefined}
              alt={c.alt}
              draggable={false}
            />
          </div>
        ))}
      </div>
      <div className="heroText" aria-live={reducedMotion ? 'polite' : 'off'} aria-atomic="true">
        <h1 key={active.image}>
          <span>
            <em>{active.first}</em>
          </span>{' '}
          <span>
            <b>{active.second}</b>
          </span>
        </h1>
        <a className="line" href={href('/shop?edit=' + active.edit)}>
          Shop the collection <Arrow />
        </a>
      </div>
      <div className="folio">
        <button aria-label="Previous collection" onClick={() => step(-1)}>
          <Arrow />
        </button>
        <span>0{index + 1}</span>
        <i>
          <i style={{ translate: index * 100 + '%' }} />
        </i>
        03
        <button aria-label="Next collection" onClick={() => step(1)}>
          <Arrow />
        </button>
      </div>
      <a className="descend" href="#departments" aria-label="Browse departments">
        <svg width="22" height="38" viewBox="0 0 22 38" fill="none" aria-hidden="true">
          <path d="M11 1v35M2 27l9 9 9-9" stroke="currentColor" />
        </svg>
      </a>
      {product && (
        <button
          className="feature"
          onClick={() => view(product)}
          aria-label={'Quick view ' + product.title}
        >
          <img key={product.id} src={product.thumbnail} alt="" />
          <span>
            In focus<strong>{product.title}</strong>
          </span>
          <svg width="16" height="16" aria-hidden="true">
            <path d="M0 8h16M8 0v16" stroke="currentColor" />
          </svg>
        </button>
      )}
    </section>
  )
}
