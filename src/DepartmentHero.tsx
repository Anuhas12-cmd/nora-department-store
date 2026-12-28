import { useState, useEffect } from 'react'
import { type Product, localImage, currency } from './catalog'
import { href } from './routes'

const covers = {
  women: {
    title: 'Women',
    photo: 'woman',
    alt: 'Ivory tailoring and a sculpted gold earring',
    product: 174,
  },
  men: {
    title: 'Men',
    photo: 'man',
    alt: 'Forest green knit polo against sunlit stone',
    product: 86,
  },
  accessories: {
    title: 'Accessories',
    photo: 'leather',
    alt: 'Tortoiseshell sunglasses and a gold cuff on oxblood leather',
    product: 154,
  },
  tech: {
    title: 'Tech',
    photo: 'tech',
    alt: 'Brushed metal headphones on green velvet',
    product: 101,
  },
  living: {
    title: 'Living',
    photo: 'room',
    alt: 'Bordeaux lounge chair and an amber vase in afternoon light',
    product: 12,
  },
  beauty: { title: 'Beauty', photo: 'beauty', alt: 'Amber perfume on burgundy satin', product: 7 },
  shop: {
    title: 'Shop All',
    photo: 'still',
    alt: 'Fragrance, headphones and a leather watch',
    product: 101,
  },
  signature: {
    title: 'Signature',
    photo: 'hero',
    alt: 'Ivory suit with a structured burgundy handbag',
    product: 174,
  },
  everyday: {
    title: 'Everyday',
    photo: 'still',
    alt: 'Headphones beside a leather folio and a watch',
    product: 94,
  },
}

const edits = ['signature', 'everyday', 'beauty'] as const

export function CollectionLinks({ edit }: { edit: string | null }) {
  if (!edits.some((key) => key === edit)) return null
  return (
    <nav className="category-links collection-links" aria-label="Collections">
      <a href={href('/shop')}>All products</a>
      {edits.map((key) => (
        <a
          key={key}
          href={href('/shop?edit=' + key)}
          aria-current={edit === key ? 'page' : undefined}
        >
          {covers[key].title}
        </a>
      ))}
    </nav>
  )
}

export function DepartmentHero({
  products,
  section,
  edit,
}: {
  products: Product[]
  section: string
  edit: string | null
}) {
  const isEdit =
    section === 'shop' && (edit === 'signature' || edit === 'everyday' || edit === 'beauty')
  const key = isEdit ? edit : section
  const cover = covers[key as keyof typeof covers]
  const [featured, setFeatured] = useState<Product>()
  const id = section === 'shop' && !edit ? cover.product : null
  useEffect(() => {
    if (!id) return
    const controller = new AbortController()
    fetch('https://dummyjson.com/products/' + id, { signal: controller.signal })
      .then((response) => (response.ok ? response.json() : undefined))
      .then(setFeatured)
      .catch(() => {})
    return () => controller.abort()
  }, [id])
  const item =
    products.find((p) => p.id === cover.product) ??
    (featured?.id === cover.product ? featured : undefined)
  return (
    <section className={'department-cover cover-' + key} aria-labelledby="department-title">
      <div className="cover-photo">
        <img decoding="async" src={localImage(cover.photo)} alt={cover.alt} />
      </div>
      <div className="cover-copy">
        <h1 id="department-title">
          {isEdit && <em>The </em>}
          {cover.title}
          {isEdit && <em> Edit</em>}
        </h1>
        <div className="cover-caption">
          <a className="cover-browse" href="#catalogue">
            Browse products <span aria-hidden="true">↓</span>
          </a>
          {item && (
            <a className="cover-item" href={href('/product/' + item.id)}>
              <img src={item.thumbnail} alt="" />
              <span className="cover-name">
                <small>In focus</small>
                {item.title}
              </span>
              <span>{currency.format(item.price)}</span>
              <svg width="20" height="20" viewBox="0 0 20 20" fill="none" aria-hidden="true">
                <path d="M3 17 17 3M3 3h14v14" stroke="currentColor" strokeWidth="1.4" />
              </svg>
            </a>
          )}
        </div>
      </div>
    </section>
  )
}
