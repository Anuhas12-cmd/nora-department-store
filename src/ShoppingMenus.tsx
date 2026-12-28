import { useState, type ReactNode } from 'react'
import {
  arrivals,
  departments,
  departmentPhotos,
  pageUrl,
  currency,
  localImage,
  pretty,
  selectProducts,
  type Product,
} from './catalog'
import { href } from './routes'
import { useCatalogue } from './useCatalogue'
import './styles/shopping-menus.css'

function MenuLayout({
  photo,
  children,
  department,
}: {
  photo: string
  children: ReactNode
  department?: string
}) {
  const edition = photo === 'hero' ? 'Signature' : photo === 'beauty' ? 'Beauty' : 'Everyday'
  const target = department ? '/shop?dept=' + department : '/shop?edit=' + edition.toLowerCase()
  return (
    <div className="shopping-layout">
      <div className="shopping-art">
        <img key={photo} data-image={photo} src={localImage(photo)} alt="" />
        <a href={href(target)}>
          {department ? 'Shop ' + department : 'The ' + edition + ' Edit'}{' '}
          <span aria-hidden="true">↗</span>
        </a>
      </div>
      <div className="shopping-main">
        <a className="shopping-logo" href={href('/')}>
          <img src="./nora.svg" alt="NŌRA & CO. home" />
        </a>
        {children}
      </div>
    </div>
  )
}

export function SearchMenu({
  statusMessage,
}: {
  statusMessage: (data: ReturnType<typeof useCatalogue>) => ReactNode
}) {
  const [term, setTerm] = useState('')
  const [edited, setEdited] = useState(false)
  const query = term.trim()
  const data = useCatalogue(
    query ? pageUrl(new URLSearchParams({ q: query }), 6) : 'all',
    query ? 220 : 0,
  )
  const products = data.remote
  const message = statusMessage(data)
  const list = query || edited ? products : selectProducts(products, arrivals)
  const destination = href(query ? '/shop?q=' + encodeURIComponent(query) : '/shop')
  return (
    <MenuLayout photo="still">
      <h2>Search</h2>
      <form
        role="search"
        onSubmit={(e) => {
          e.preventDefault()
          location.assign(destination)
        }}
      >
        <input
          value={term}
          onChange={(e) => {
            setEdited(true)
            setTerm(e.target.value)
          }}
          type="search"
          placeholder="Search all departments"
          aria-label="Search products"
        />
        <button type="submit" aria-label="Show results">
          →
        </button>
      </form>
      <div className="shopping-scroll" key={query}>
        {message ?? (
          <>
            <p className="shopping-label" role="status">
              {query
                ? data.total + (data.total === 1 ? ' match' : ' matches')
                : edited
                  ? 'All products (' + products.length + ')'
                  : 'New arrivals'}
            </p>
            {list.length ? (
              list.map((p) => (
                <a className="suggest" key={p.id} href={href('/product/' + p.id)}>
                  <img loading="lazy" src={p.thumbnail} alt="" />
                  <span>{p.title}</span>
                  <span>{currency.format(p.price)}</span>
                </a>
              ))
            ) : (
              <p>No matches. Try another keyword.</p>
            )}
          </>
        )}
      </div>
      <div className="shopping-actions">
        <a className="shop-action" href={destination}>
          {query ? 'View all results' : 'Shop all products'}
          <span>↗</span>
        </a>
      </div>
    </MenuLayout>
  )
}

type BagProps = {
  bag: { item: Product; qty: number }[]
  count: number
  change: (item: Product, qty: number) => void
}
export function BagMenu({ bag, count, change }: BagProps) {
  const subtotal =
    bag.reduce((total, { item, qty }) => total + Math.round(item.price * 100) * qty, 0) / 100
  return (
    <MenuLayout photo="hero">
      <h2>
        Shopping <em>bag</em> <sup>({count})</sup>
      </h2>
      {count ? (
        <>
          <div className="shopping-scroll">
            {bag.map(({ item, qty }) => (
              <article className="shopping-line" key={item.id}>
                <a href={href('/product/' + item.id)}>
                  <img src={item.thumbnail} alt={item.title} />
                </a>
                <div>
                  <p className="shopping-label">{pretty(item.category)}</p>
                  <a href={href('/product/' + item.id)}>{item.title}</a>
                  <div className="shopping-quantity">
                    <button aria-label="Decrease quantity" onClick={() => change(item, qty - 1)}>
                      −
                    </button>
                    <span>{qty}</span>
                    <button
                      aria-label="Increase quantity"
                      disabled={qty >= item.stock}
                      onClick={() => change(item, qty + 1)}
                    >
                      +
                    </button>
                  </div>
                </div>
                <div className="shopping-cost">
                  <span>{currency.format(item.price * qty)}</span>
                  <button onClick={() => change(item, 0)}>Remove</button>
                </div>
              </article>
            ))}
          </div>
          <div className="shopping-actions">
            <div className="shopping-subtotal" aria-live="polite">
              Subtotal <span>{currency.format(subtotal)}</span>
            </div>
            <p>Sandbox checkout · No real charges</p>
            <a className="shop-action" href={href('/checkout')}>
              Checkout <span>↗</span>
            </a>
            <a className="full-bag" href={href('/bag')}>
              View shopping bag ↗
            </a>
          </div>
        </>
      ) : (
        <div className="shopping-empty">
          <p>Your bag is empty.</p>
          <a className="shop-action" href={href('/shop')}>
            Explore the collection <span>↗</span>
          </a>
          <a className="full-bag" href={href('/wishlist')}>
            View wishlist ↗
          </a>
        </div>
      )}
    </MenuLayout>
  )
}

type WishlistProps = {
  wish: Product[]
  bag: BagProps['bag']
  remove: (item: Product) => void
  add: (item: Product) => void
}
export function WishlistMenu({ wish, bag, remove, add }: WishlistProps) {
  return (
    <MenuLayout photo="beauty">
      <h2>
        My <em>wishlist</em> <sup>({wish.length})</sup>
      </h2>
      {wish.length ? (
        <>
          <div className="shopping-scroll">
            {wish.map((item) => {
              const qty = bag.find((row) => row.item.id === item.id)?.qty ?? 0
              const url = href('/product/' + item.id)
              return (
                <article key={item.id} className="shopping-line">
                  <a href={url}>
                    <img loading="lazy" src={item.thumbnail} alt={item.title} />
                  </a>
                  <div>
                    <p className="shopping-label">{pretty(item.category)}</p>
                    <a href={url}>{item.title}</a>
                    <button
                      className="wish-add"
                      disabled={qty >= item.stock}
                      onClick={() => add(item)}
                    >
                      {!item.stock ? 'Sold out' : qty >= item.stock ? 'All in bag' : 'Add to bag +'}
                    </button>
                  </div>
                  <div className="shopping-cost">
                    <span>{currency.format(item.price)}</span>
                    <button onClick={() => remove(item)}>Remove</button>
                  </div>
                </article>
              )
            })}
          </div>
          <div className="shopping-actions">
            <a className="shop-action" href={href('/wishlist')}>
              View full wishlist <span>↗</span>
            </a>
          </div>
        </>
      ) : (
        <div className="shopping-empty">
          <p>Your wishlist is empty.</p>
          <a className="shop-action" href={href('/shop')}>
            Explore the collection <span>↗</span>
          </a>
        </div>
      )}
    </MenuLayout>
  )
}

type FilterProps = {
  products: Product[]
  draft: URLSearchParams
  edit: (next: URLSearchParams) => void
  field: (params: URLSearchParams, key: string, value: string) => URLSearchParams
  department?: string
  count: number
  apply: (params: URLSearchParams) => void
}
export function FilterMenu({
  products,
  draft,
  edit,
  field,
  department,
  count,
  apply,
}: FilterProps) {
  const selected = draft.get('dept') || ''
  const categories =
    departments[selected] ?? Array.from(new Set(products.map((item) => item.category))).sort()
  function update(key: string, value: string) {
    const next = field(draft, key, value)
    if (key === 'dept') {
      next.delete('cat')
      next.delete('edit')
    }
    edit(next)
  }
  return (
    <MenuLayout photo={departmentPhotos[selected] || 'still'} department={selected}>
      <h2>Filters</h2>
      <div className="shopping-scroll filter-options">
        <label>
          Department
          <select
            aria-label="Department"
            value={selected}
            onChange={(e) => update('dept', e.target.value)}
          >
            <option value="">All departments</option>
            {Object.keys(departments).map((name) => (
              <option key={name}>{name}</option>
            ))}
          </select>
        </label>
        <label>
          Category
          <select
            aria-label="Category"
            value={draft.get('cat') || ''}
            onChange={(e) => update('cat', e.target.value)}
          >
            <option value="">All categories</option>
            {categories.map((cat) => (
              <option key={cat} value={cat}>
                {pretty(cat)}
              </option>
            ))}
          </select>
        </label>
        <label>
          Price
          <select
            aria-label="Price"
            value={draft.get('max') || ''}
            onChange={(e) => update('max', e.target.value)}
          >
            <option value="">Any price</option>
            {[50, 100, 250, 500].map((price) => (
              <option key={price} value={price}>
                Up to ${price}
              </option>
            ))}
          </select>
        </label>
        {['stock', 'rating'].map((key) => (
          <label key={key}>
            {key === 'stock' ? 'In stock only' : '4 stars & up'}
            <input
              type="checkbox"
              checked={draft.has(key)}
              onChange={(e) => update(key, e.target.checked ? '1' : '')}
            />
          </label>
        ))}
      </div>
      <div className="shopping-actions">
        <button className="shop-action primary" onClick={() => apply(draft)}>
          <span aria-live="polite">
            Show {count} {count === 1 ? 'product' : 'products'}
          </span>
          <span aria-hidden="true">→</span>
        </button>
        <button
          className="full-bag"
          onClick={() => edit(new URLSearchParams(department ? { dept: department } : {}))}
        >
          Clear all
        </button>
      </div>
    </MenuLayout>
  )
}
