import { DepartmentHero, CollectionLinks } from './DepartmentHero'
import { useLayoutEffect } from 'react'
import { mount, slot, type Store } from './store'
import { pageNumber, pageSize, pretty, type Product } from './catalog'

export function Listing({ store, rows }: { store: Store; rows: Product[] }) {
  const { params, field, apply, showFilters } = store
  const section = document.getElementById('department-hero')?.dataset.section
  const count = store.pageTotal ?? rows.length
  const total = Math.ceil(count / pageSize)
  const page = Math.max(1, Math.min(total, pageNumber(params)))
  const tags = Array.from(params).filter(([key]) =>
    ['cat', 'stock', 'rating', 'max', 'q', 'edit'].includes(key),
  )
  const labels: Record<string, string> = {
    stock: 'In stock',
    rating: '4 stars & up',
    max: 'Up to $' + params.get('max'),
  }

  useLayoutEffect(() => {
    const open = document.getElementById('open-filters')!
    const sort = document.querySelector<HTMLSelectElement>('#sort-products')!
    sort.value = params.get('sort') || ''
    const nav = document.getElementById('catalogue')
    function navigate(event: MouseEvent) {
      if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey)
        return
      const link = (event.target as HTMLElement).closest<HTMLAnchorElement>('.category-links a')
      if (!link || link.pathname !== location.pathname) return
      event.preventDefault()
      const target = new URL(link.href).searchParams
      if (params.has('dept')) target.set('dept', params.get('dept')!)
      if (params.has('sort')) target.set('sort', params.get('sort')!)
      apply(target)
    }
    nav?.addEventListener('click', navigate)
    const change = () => apply(field(params, 'sort', sort.value))
    open.addEventListener('click', showFilters)
    sort.addEventListener('change', change)
    document.getElementById('empty-results')!.hidden = !!rows.length || store.state !== 'live'
    document
      .querySelectorAll<HTMLAnchorElement>('.category-links:not(.collection-links) a')
      .forEach((a) => {
        a.removeAttribute('aria-current')
        const cat = new URL(a.href).searchParams.get('cat')
        if (cat === params.get('cat') && !params.has('edit')) a.setAttribute('aria-current', 'page')
      })
    return () => {
      nav?.removeEventListener('click', navigate)
      open.removeEventListener('click', showFilters)
      sort.removeEventListener('change', change)
    }
  }, [store])

  return (
    <>
      {section &&
        slot(
          'department-hero',
          <DepartmentHero products={store.all} section={section} edit={params.get('edit')} />,
        )}
      {section === 'shop' &&
        slot('collection-switcher', <CollectionLinks edit={params.get('edit')} />)}
      {slot('catalogue-status', store.message)}
      {slot(
        'result-count',
        store.state === 'live' && count + (count === 1 ? ' product' : ' products'),
      )}
      {slot(
        'active-filters',
        tags.length > 0 && (
          <div className="tags">
            {tags.map(([key, value]) => (
              <button key={key} onClick={() => apply(field(params, key, ''))}>
                {labels[key] || pretty(value)} ×
              </button>
            ))}
            <button
              className="line"
              onClick={() =>
                apply(new URLSearchParams(params.has('dept') ? { dept: params.get('dept')! } : {}))
              }
            >
              Clear all
            </button>
          </div>
        ),
      )}
      {slot(
        'product-list',
        rows.length > 0 &&
          store.grid(
            store.pageTotal === undefined
              ? rows.slice((page - 1) * pageSize, page * pageSize)
              : rows,
          ),
      )}
      {slot(
        'pagination',
        total > 1 && (
          <div className="pages">
            <button
              aria-label="Previous page"
              disabled={page === 1}
              onClick={() => apply(field(params, 'page', String(page - 1)))}
            >
              ←
            </button>
            {page} / {total}
            <button
              aria-label="Next page"
              disabled={page === total}
              onClick={() => apply(field(params, 'page', String(page + 1)))}
            >
              →
            </button>
          </div>
        ),
      )}
    </>
  )
}

export function mountDepartment(name: string, highlights: number[]) {
  function Department({ store }: { store: Store }) {
    const items = store.results(store.params)
    if (store.params.has('sort')) return <Listing store={store} rows={items} />
    const byId = new Map(items.map((item) => [item.id, item]))
    const selected = highlights.flatMap((id) => byId.get(id) ?? [])
    const rest = items.filter((item) => !highlights.includes(item.id))
    return <Listing store={store} rows={[...selected, ...rest]} />
  }
  mount(Department, name)
}
