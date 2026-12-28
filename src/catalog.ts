export type Product = {
  id: number
  title: string
  category: string
  description: string
  rating: number
  stock: number
  price: number
  images: string[]
  thumbnail: string
  brand?: string
}
export const departments: Record<string, string[]> = {
  Women: [
    'womens-dresses',
    'tops',
    'womens-bags',
    'womens-shoes',
    'womens-jewellery',
    'womens-watches',
  ],
  Men: ['mens-shirts', 'mens-shoes', 'mens-watches'],
  Beauty: ['fragrances', 'beauty', 'skin-care'],
  Living: ['furniture', 'home-decoration', 'kitchen-accessories'],
  Tech: ['laptops', 'smartphones', 'tablets', 'mobile-accessories'],
  Accessories: ['womens-jewellery', 'sunglasses', 'womens-bags', 'mens-watches', 'womens-watches'],
}
export const departmentPhotos: Record<string, string> = {
  Women: 'woman',
  Men: 'man',
  Beauty: 'beauty',
  Living: 'room',
  Tech: 'tech',
  Accessories: 'leather',
}
export const localImage = (name: string) => './' + name + '.webp'
// Curate by DummyJSON IDs only. Missing products drop out of the selection.
export const arrivals = [174, 94, 47, 7]
export const featured = [154, 90, 101, 173, 182, 95, 8, 177]
export const edits: Record<string, number[]> = {
  signature: [174, 177, 186, 182, 193, 154, 181, 173],
  everyday: [101, 94, 47, 100, 90, 78, 159, 103],
  beauty: [7, 8, 10, 6, 4, 1, 2, 120],
}
export function selectProducts(products: Product[], ids: number[]) {
  const byId = new Map(products.map((p) => [p.id, p]))
  return ids.flatMap((id) => byId.get(id) ?? [])
}
export const pretty = (s: string) => s.replace(/-/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase())
export const currency = new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: 'USD',
  minimumFractionDigits: 2,
})
export function browse(items: Product[], params: URLSearchParams) {
  const read = (k: string) => params.get(k) || ''
  const categories = Object.hasOwn(departments, read('dept')) ? departments[read('dept')] : null
  const q = read('q').trim().toLowerCase()
  const order = read('sort')
  const result = items.filter(
    (p) =>
      (!categories || categories.includes(p.category)) &&
      (!read('cat') || read('cat') === p.category) &&
      (!read('stock') || p.stock > 0) &&
      (!read('max') || p.price <= Number(read('max'))) &&
      (!read('rating') || p.rating >= 4) &&
      (p.title + ' ' + pretty(p.category) + ' ' + (p.brand || '')).toLowerCase().includes(q),
  )
  if (order)
    result.sort(
      (a, b) =>
        (order.startsWith('price') ? a.price - b.price : a.title.localeCompare(b.title)) *
        (order.endsWith('desc') ? -1 : 1),
    )
  return result
}

export const pageSize = 12
const endpoint = 'https://dummyjson.com/products'
export function pageNumber(params: URLSearchParams) {
  return Math.max(1, parseInt(params.get('page') || '1', 10) || 1)
}
export function pageUrl(params: URLSearchParams, limit = pageSize) {
  // These filters need cross-category matches or NORA's own ranking.
  if (['dept', 'edit', 'stock', 'rating', 'max'].some((key) => params.get(key))) return null
  const query = params.get('q')?.trim()
  const category = params.get('cat')
  if (query && category) return null
  if (category && !/^[a-z0-9-]+$/.test(category)) return null
  const url = new URL(endpoint + (query ? '/search' : category ? '/category/' + category : ''))
  if (query) url.searchParams.set('q', query)
  url.searchParams.set('limit', String(limit))
  url.searchParams.set('skip', String((pageNumber(params) - 1) * limit))
  const sort = params.get('sort') || ''
  if (/^(price|title)-(asc|desc)$/.test(sort)) {
    const [field, order] = sort.split('-')
    url.searchParams.set('sortBy', field)
    url.searchParams.set('order', order)
  }
  return url.href
}
function normalize(p: Product) {
  return {
    ...p,
    thumbnail: p.images?.[0] || p.thumbnail,
    images: p.images?.length ? p.images : [p.thumbnail],
  }
}
export async function fetchProduct(id: string, signal: AbortSignal): Promise<Product | null> {
  if (!/^[1-9]\d*$/.test(id) || !Number.isSafeInteger(Number(id))) return null
  const response = await fetch(endpoint + '/' + id, { signal })
  if (response.status === 404) return null
  if (!response.ok) throw Error('Product unavailable')
  const product = await response.json()
  if (
    product?.id !== Number(id) ||
    typeof product.title !== 'string' ||
    typeof product.price !== 'number' ||
    typeof product.category !== 'string'
  )
    throw Error('Invalid product')
  return normalize(product)
}
export async function fetchPage(
  url: string,
  signal: AbortSignal,
): Promise<{ items: Product[]; total: number }> {
  const res = await fetch(url, { signal })
  if (!res.ok) throw Error('Catalogue unavailable')
  const { products, total } = await res.json()
  if (!Array.isArray(products) || !Number.isSafeInteger(total) || total < 0)
    throw Error('Invalid catalogue')
  const request = new URL(url)
  const skip = Number(request.searchParams.get('skip'))
  if (total && skip >= total) {
    const limit = Number(request.searchParams.get('limit'))
    if (limit > 0) {
      request.searchParams.set('skip', String(Math.floor((total - 1) / limit) * limit))
      return fetchPage(request.href, signal)
    }
  }
  if (total && !products.length) throw Error('Incomplete catalogue')
  return { items: products.map(normalize) as Product[], total: total as number }
}
export async function fetchProducts(signal: AbortSignal, query = ''): Promise<Product[]> {
  const limit = 100
  const batch = (skip: number) =>
    fetchPage(
      endpoint +
        (query ? '/search?q=' + encodeURIComponent(query) + '&' : '?') +
        'limit=' +
        limit +
        '&skip=' +
        skip +
        '&select=id,title,category,description,rating,stock,price,images,thumbnail,brand',
      signal,
    )
  const first = await batch(0)
  if (!first.total && !query) throw Error('Empty catalogue')
  const rest = []
  for (let skip = limit; skip < first.total; skip += limit) rest.push(batch(skip))
  return first.items.concat(...(await Promise.all(rest)).map((page) => page.items))
}
