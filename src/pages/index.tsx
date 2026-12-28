import { FeaturedProducts } from '../FeaturedProducts'
import { CuffStory } from '../CuffStory'
import { useState, useLayoutEffect } from 'react'
import { Hero } from '../Hero'
import { arrivals, selectProducts, localImage } from '../catalog'
import { mount, slot, type Store } from '../store'

const links = Array.from(document.querySelectorAll<HTMLAnchorElement>('a[data-photo]'))
const number = (i: number) => String(i + 1).padStart(2, '0')

function HomePage({ store }: { store: Store }) {
  const [position, setPosition] = useState(0)
  useLayoutEffect(() => {
    const track = links[0].parentElement!
    const media = matchMedia('(max-width: 760px)')
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue
          const link = entry.target as HTMLAnchorElement
          const image = link.querySelector('img')!
          image.fetchPriority = 'low'
          image.src = localImage(link.dataset.photo!)
          observer.unobserve(link)
        }
      },
      { rootMargin: '240px 120px' },
    )
    const prepare = () => {
      if (media.matches) links.forEach((link) => observer.observe(link))
    }
    function update() {
      const step = links[1].offsetLeft - links[0].offsetLeft
      if (step > 0) setPosition(Math.round(track.scrollLeft / step))
    }
    prepare()
    media.addEventListener('change', prepare)
    track.addEventListener('scroll', update, { passive: true })
    return () => {
      observer.disconnect()
      media.removeEventListener('change', prepare)
      track.removeEventListener('scroll', update)
    }
  }, [])
  function shift(direction: number) {
    const track = links[0].parentElement!
    track.scrollTo({
      left: (position + direction) * (links[1].offsetLeft - links[0].offsetLeft),
      behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth',
    })
  }
  const [nearDepartments, preload] = useState(false)
  useLayoutEffect(() => {
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          preload(true)
          observer.disconnect()
        }
      },
      { rootMargin: '300px' },
    )
    observer.observe(document.getElementById('department-preview')!)
    return () => observer.disconnect()
  }, [])
  const [active, choose] = useState(3)
  const department = links[active]
  const title = department.textContent?.replace(/^\s*\d+|→/g, '').trim()
  useLayoutEffect(() => {
    const listeners = links.map((link, i) => {
      const activate = () => choose(i)
      link.addEventListener('mouseenter', activate)
      link.addEventListener('focus', activate)
      return () => {
        link.removeEventListener('mouseenter', activate)
        link.removeEventListener('focus', activate)
      }
    })
    return () => listeners.forEach((clean) => clean())
  }, [])
  useLayoutEffect(
    () => links.forEach((link, i) => link.classList.toggle('active', i === active)),
    [active],
  )

  function spot(id: number, x: number, y: number) {
    const item = store.all.find((p) => p.id === id)
    if (!item) return null
    return (
      <button
        className="spot"
        style={{ left: x + '%', top: y + '%' }}
        aria-label={'Explore ' + item.title}
        onClick={() => store.view(item)}
      >
        +
      </button>
    )
  }

  return (
    <>
      {slot(
        'department-controls',
        <>
          <button
            aria-label="Previous department"
            disabled={position === 0}
            onClick={() => shift(-1)}
          >
            ←
          </button>
          <button
            aria-label="Next department"
            disabled={position >= links.length - 1}
            onClick={() => shift(1)}
          >
            →
          </button>
        </>,
      )}
      {slot('campaigns', <Hero products={store.all} view={store.view} />)}
      {slot(
        'department-preview',
        <>
          <div className="dep stage">
            <img
              loading="lazy"
              key={active}
              src={nearDepartments ? localImage(department.dataset.photo!) : undefined}
              alt={title}
            />
            {department.dataset.photo === 'room' && (
              <>
                {spot(12, 29, 62)}
                {spot(45, 92, 42)}
              </>
            )}
          </div>
          <div className="row caption">
            <span>
              {number(active)} / 06　The {title} Edit
            </span>
            <a className="line" href={department.href}>
              Explore {title} ↗
            </a>
          </div>
        </>,
      )}
      {slot('object-study', <CuffStory />)}
      {slot('new-products', store.message ?? store.grid(selectProducts(store.all, arrivals)))}
      {slot('beauty-hotspots', spot(7, 60, 47))}
      <FeaturedProducts store={store} />
    </>
  )
}
mount(HomePage)
