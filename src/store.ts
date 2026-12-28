import { BagMenu, SearchMenu, WishlistMenu, FilterMenu } from './ShoppingMenus'
import { DepartmentMenu } from './DepartmentMenu'
import { useSearchParams, useCatalogue } from './useCatalogue'
import { useStoreMotion, lockPanel } from './motion'
import { StoreFooter } from './StoreFooter'
import React, { useState, useEffect, useRef, useLayoutEffect } from 'react'
import { createRoot } from 'react-dom/client'
import { href } from './routes.ts'
import { createPortal } from 'react-dom'
import {
  pageUrl,
  edits,
  selectProducts,
  pretty,
  currency,
  browse,
  type Product,
} from './catalog.ts'

const h = React.createElement
export const money = (n: number) => currency.format(n)

const link = (label: React.ReactNode, to: string, cls = '') =>
  h('a', { href: href(to), className: cls }, label)
const button = (
  label: React.ReactNode,
  click: () => void,
  cls = '',
  aria?: string,
  disabled = false,
) =>
  h(
    'button',
    { type: 'button', className: cls, onClick: click, 'aria-label': aria, disabled },
    label,
  )
const img = (src: string, alt = '', cls = '', loading: 'eager' | 'lazy' = 'eager') =>
  h('img', {
    src,
    alt,
    className: cls,
    loading,
    onError: (e: React.SyntheticEvent<HTMLImageElement>) => {
      const el = e.currentTarget
      if (el.dataset.failed) return
      el.dataset.failed = 'true'
      el.src = './monogram.svg'
      el.alt = 'Product image unavailable'
    },
  })
const icon = (name: string, filled = false) =>
  h(
    'svg',
    {
      width: 23,
      height: 23,
      viewBox: '0 0 24 24',
      fill: filled ? 'currentColor' : 'none',
      stroke: 'currentColor',
      strokeWidth: 1.45,
      'aria-hidden': true,
    },
    h('path', {
      d: (
        {
          heart: 'M12 21C-10 6 6 -2 12 6C18 -2 34 6 12 21Z',
          menu: 'M1 8h22M1 16h16',
          close: 'M4 4L20 20M4 20L20 4',
          search: 'M16 16L22 22M18 10A8 8 0 1 1 2 10A8 8 0 1 1 18 10',
          bag: 'M4 8H20L21 21H3ZM8 9V6a4 4 0 0 1 8 0v3',
        } as Record<string, string>
      )[name],
    }),
  )
function persistent<T>(key: string, initial: T) {
  const pair = useState<T>(() => {
    try {
      const records = JSON.parse(
        localStorage.getItem(key + '.dummyjson') ?? localStorage.getItem(key) ?? 'null',
      )
      if (!Array.isArray(records)) return initial
      // Ignore retired studio records when restoring an existing bag or wishlist.
      return records.filter((row) =>
        (row.item ?? row).thumbnail?.startsWith('https://cdn.dummyjson.com/'),
      ) as T
    } catch {
      return initial
    }
  })
  useEffect(() => {
    try {
      localStorage.setItem(key + '.dummyjson', JSON.stringify(pair[0]))
    } catch {}
  }, [key, pair[0]])
  return pair
}
function Panel({
  close,
  label,
  kind,
  children,
}: {
  close: () => void
  label: string
  kind: string
  children?: React.ReactNode
}) {
  const ref = useRef<HTMLDialogElement>(null)
  useLayoutEffect(() => {
    const el = ref.current!
    el.setAttribute('data-lenis-prevent', '')
    el.showModal()
    if (kind === 'search') el.querySelector('input')?.focus({ preventScroll: true })
    lockPanel(true)
    document.body.style.overflow = 'hidden'
    return () => {
      el.close()
      document.body.style.overflow = ''
      lockPanel(false)
    }
  }, [])
  return h(
    'dialog',
    {
      ref,
      className: kind,
      'aria-label': label,
      onCancel: close,
      onClick: (e: React.MouseEvent<HTMLDialogElement>) => {
        if (e.target === ref.current) close()
      },
    },
    h('div', { className: 'inside' }, button(icon('close'), close, 'close', 'Close'), children),
  )
}
type Props = { p: Product; detail?: boolean }
function ProductInfo({
  p,
  detail,
  add,
  save,
  saved,
}: Props & { add: () => void; save: () => void; saved: boolean }) {
  const [index, setIndex] = useState(0)
  const [zoom, setZoom] = useState(false)
  const origin = useRef([0, 0])
  const swiped = useRef(false)
  return h(
    'div',
    { className: 'info' },
    h(
      'div',
      {
        className: 'product-photos',
        onTouchStart: (event: React.TouchEvent) => {
          const t = event.touches[0]
          origin.current = [t.clientX, t.clientY]
          swiped.current = false
        },
        onTouchEnd: (event: React.TouchEvent) => {
          const t = event.changedTouches[0],
            dx = origin.current[0] - t.clientX
          if (
            p.images.length < 2 ||
            Math.abs(dx) < 45 ||
            Math.abs(dx) < 1.4 * Math.abs(origin.current[1] - t.clientY)
          )
            return
          swiped.current = true
          setZoom(false)
          setIndex((i) => (i + Math.sign(dx) + p.images.length) % p.images.length)
        },
      },
      button(
        img(p.images[index], p.title),
        () => {
          if (!swiped.current) setZoom(!zoom)
          swiped.current = false
        },
        'gallery ' + (zoom ? 'zoom' : ''),
        'Toggle image zoom',
      ),
      p.images.length > 1 &&
        h(
          'div',
          { className: 'thumbs' },
          p.images.map((src, i) =>
            h(
              'button',
              {
                key: i,
                onClick: () => {
                  setIndex(i)
                  setZoom(false)
                },
                'aria-label': 'Photo ' + (i + 1),
                className: i === index ? 'selected' : '',
              },
              img(src),
            ),
          ),
        ),
    ),
    h(
      'section',
      null,
      h('small', null, pretty(p.category)),
      h(detail ? 'h1' : 'h2', null, p.title),
      h('p', { className: 'price' }, money(p.price)),
      h(
        'p',
        { className: 'availability' },
        h('span', null, '★ ' + p.rating + ' / 5'),
        h('span', null, p.stock ? p.stock + ' in stock' : 'Out of stock'),
      ),
      h('p', null, p.description),
      h(
        'div',
        { className: 'buy' },
        button(p.stock ? 'Add to bag   ↗' : 'Sold out', add, 'primary', undefined, !p.stock),
        button(
          icon('heart', saved),
          save,
          'square',
          saved ? 'Remove from wishlist' : 'Save to wishlist',
        ),
      ),
      detail
        ? h(
            'details',
            null,
            h('summary', null, 'Product information'),
            h('p', null, (p.brand || pretty(p.category)) + '  /  Item ' + p.id),
          )
        : link('View full details ↗', '/product/' + p.id, 'line'),
    ),
  )
}

/** Render an interactive component inside a specific element of the current document. */
export function slot(id: string, content: React.ReactNode) {
  const target = document.getElementById(id)
  if (!target) throw new Error('Missing page element #' + id)
  return createPortal(content, target, id)
}

export type Store = ReturnType<typeof useStore>
type PageProps = { Page: React.ComponentType<{ store: Store }>; department?: string }

export function mount(Page: PageProps['Page'], department?: string) {
  createRoot(document.getElementById('site-header')!).render(h(Storefront, { Page, department }))
}

function Storefront({ Page, department }: PageProps) {
  const store = useStore(department)
  useStoreMotion()
  return h(
    React.Fragment,
    null,
    store.nav,
    h(Page, { store }),
    slot('site-footer', store.footer),
    store.dialogs,
  )
}

function useStore(department?: string) {
  const { params, updateListing } = useSearchParams(department)
  const [panel, open] = useState(''),
    [quick, setQuick] = useState<Product>()
  const [wish, setWish] = persistent<Product[]>('nora.saved', [])
  const [bag, setBag] = persistent<{ item: Product; qty: number }[]>('nora.bag', [])
  const [draft, edit] = useState(new URLSearchParams())
  const [notice, tell] = useState('')
  const needsCatalogue = !!document.querySelector('#product-list,#campaigns')
  const home = document.body.classList.contains('home')
  const url = document.querySelector('#product-list') ? pageUrl(params) : null
  const productKey = document.querySelector('#product-details')
    ? 'product:' + (params.get('id') ?? '174')
    : null
  const page = useCatalogue(productKey ?? url)
  const term = document.querySelector('#product-list') ? params.get('q')?.trim() : ''
  const needsMatches = term && (!url || panel === 'filter')
  const full = useCatalogue(
    needsMatches
      ? 'matches:' + term
      : (needsCatalogue && !url) || panel === 'filter'
        ? 'all'
        : null,
  )
  const listing = productKey || url ? page : full
  const { remote: all, state } = listing
  const close = () => open('')

  useLayoutEffect(() => {
    close()
    if (home && ['#arrivals', '#trending'].includes(location.hash))
      document.getElementById(location.hash.slice(1))?.scrollIntoView()
    const sync = (e: PageTransitionEvent) => {
      if (e.persisted) location.reload()
    }
    window.addEventListener('pageshow', sync)
    return () => window.removeEventListener('pageshow', sync)
  }, [])
  useEffect(() => {
    if (!notice) return
    const id = setTimeout(() => tell(''), 1800)
    return () => clearTimeout(id)
  }, [notice])
  const saved = (p: Product) => wish.some((w) => w.id === p.id)
  function save(p: Product) {
    setWish(saved(p) ? wish.filter((w) => w.id !== p.id) : [p, ...wish])
    if (panel !== 'wishlist') tell(saved(p) ? 'Removed from wishlist' : 'Saved to wishlist')
  }
  function change(p: Product, n: number) {
    const rows = bag.filter((r) => r.item.id !== p.id)
    setBag(n > 0 ? [...rows, { item: p, qty: Math.min(n, p.stock) }] : rows)
  }
  function add(p: Product) {
    change(p, (bag.find((r) => r.item.id === p.id)?.qty || 0) + 1)
    open('bag')
  }
  const count = bag.reduce((n, r) => n + r.qty, 0)
  function view(p: Product) {
    setQuick(p)
    open('quick')
  }
  function info(p: Product, detail = false) {
    return h(ProductInfo, {
      key: p.id,
      p,
      detail,
      saved: saved(p),
      save: () => save(p),
      add: () => add(p),
    })
  }
  function card(p: Product) {
    return h(
      'article',
      { key: p.id, className: 'card' },
      h(
        'div',
        { className: 'picture' },
        link(
          h(
            React.Fragment,
            null,
            img(p.thumbnail, p.title, '', 'lazy'),
            p.images.length > 1 &&
              h('img', {
                src: p.images[1],
                alt: '',
                className: 'alternate',
                loading: 'lazy',
                onLoad: (event: React.SyntheticEvent<HTMLImageElement>) => {
                  event.currentTarget.dataset.ready = 'true'
                },
              }),
          ),
          '/product/' + p.id,
        ),
        button(
          icon('heart', saved(p)),
          () => save(p),
          'heart',
          saved(p) ? 'Unsave ' + p.title : 'Save ' + p.title,
        ),
        button('Quick view', () => view(p), 'quickbtn', 'Quick view ' + p.title),
      ),
      link(p.title, '/product/' + p.id, 'name'),
      h('div', { className: 'cost' }, money(p.price)),
      h(
        'small',
        { className: 'card-category' },
        pretty(p.category.replace(/^womens-/, '').replace(/^mens-/, '')),
      ),
    )
  }
  const grid = (items: Product[]) => h('div', { className: 'products' }, items.map(card))
  const nav = h(
    'header',
    { className: 'store-nav' },
    h(
      'div',
      null,
      button(
        h(React.Fragment, null, icon('menu'), h('span', null, 'Departments')),
        () => open('menu'),
        'navbutton',
        'Departments',
      ),
      h(
        'a',
        {
          href: href('/shop'),
          className: 'shop-link',
          'aria-current':
            location.pathname.endsWith('/shop.html') && !params.has('edit') ? 'page' : undefined,
        },
        'Shop All',
      ),
    ),
    link(h('img', { src: './nora.svg', alt: 'NŌRA & CO.', width: 837, height: 128 }), '/', 'logo'),
    h(
      'div',
      null,
      button(
        h(React.Fragment, null, icon('search'), h('span', null, 'Search')),
        () => {
          open('search')
        },
        'navsearch',
        'Search',
      ),
      button(
        icon('heart', !!wish.length),
        () => {
          tell('')
          open('wishlist')
        },
        'navwish',
        'Wishlist',
      ),
      button(
        h(
          React.Fragment,
          null,
          icon('bag'),
          h('span', null, 'Bag'),
          h('b', { className: 'bag-count', 'aria-hidden': true, 'data-empty': count === 0 }, count),
        ),
        () => open('bag'),
        'navbag',
        'Bag (' + count + ')',
      ),
    ),
  )
  const statusMessage = ({ state, retry }: typeof listing) =>
    state === 'live'
      ? null
      : h(
          'div',
          { className: 'status', role: 'status' },
          state === 'loading'
            ? 'Loading products…'
            : 'Could not load the catalogue. Check your connection and try again.',
          state === 'offline' && button('Retry', retry, 'line'),
        )
  const message = statusMessage(listing)
  function field(p: URLSearchParams, k: string, v: string) {
    const next = new URLSearchParams(p)
    if (v) next.set(k, v)
    else next.delete(k)
    if (k !== 'page') next.delete('page')
    return next
  }
  function apply(input: URLSearchParams) {
    close()
    const next = new URLSearchParams(input)
    const dept = next.get('dept') || undefined
    // Department changes have their own HTML entry. Land at the catalogue directly.
    if (dept !== department && !document.querySelector('#query')) {
      location.assign(href('/shop?' + next) + '#catalogue')
      return
    }
    if (department) next.delete('dept')
    updateListing(next)
    if (next.get('page') !== params.get('page')) {
      requestAnimationFrame(() =>
        document.querySelector('.bar')?.scrollIntoView({ behavior: 'instant' }),
      )
    }
  }
  function results(q: URLSearchParams, preview = false) {
    if (url && !preview) return all
    const key = q.get('edit') || ''
    const ids = Object.hasOwn(edits, key) ? edits[key] : null
    // DummyJSON also matches text outside the local title and brand fields.
    const filters = new URLSearchParams(q)
    if (needsMatches) filters.delete('q')
    return browse(ids ? selectProducts(full.remote, ids) : full.remote, filters)
  }
  function overlay() {
    if (panel === 'quick' && quick) return info(quick)
    if (panel === 'bag') return h(BagMenu, { bag, count, change })
    if (panel === 'menu') return h(DepartmentMenu, { department })
    if (panel === 'search') return h(SearchMenu, { statusMessage })
    if (panel === 'wishlist') return h(WishlistMenu, { wish, remove: save, add, bag })
    if (full.state !== 'live') return statusMessage(full)
    return h(FilterMenu, {
      draft,
      edit,
      department,
      products: full.remote,
      apply,
      count: results(draft, true).length,
      field,
    })
  }
  const footer = h(StoreFooter, {
    onSearch: () => {
      open('search')
    },
  })

  const dialogs = h(
    React.Fragment,
    null,
    panel &&
      h(
        Panel,
        {
          key: panel,
          kind: panel,
          label: panel === 'menu' ? 'Shop departments' : panel === 'bag' ? 'Shopping bag' : panel,
          close,
        },
        h(
          'div',
          {
            onClick: (e: React.MouseEvent) => {
              if ((e.target as Element).closest('a')) close()
            },
          },
          overlay(),
        ),
        notice && h('aside', null, notice),
      ),
    !panel && notice && h('aside', { role: 'status' }, notice),
  )
  return {
    nav,
    footer,
    dialogs,
    params,
    grid,
    pageTotal: url ? page.total : undefined,
    all,
    info,
    view,
    results,
    message,
    state,
    wish,
    bag,
    count,
    change,
    field,
    apply,
    setBag,
    showFilters: () => {
      edit(params)
      open('filter')
    },
  }
}
