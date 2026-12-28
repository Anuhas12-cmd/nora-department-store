import test from 'node:test'
import assert from 'node:assert/strict'
import { pageUrl, fetchPage, fetchProducts, fetchProduct } from '../src/catalog.ts'
test('detail requests fetch only the selected product and normalize its gallery', async (t) => {
  const signal = new AbortController().signal
  t.mock.method(globalThis, 'fetch', async (url, options) => {
    assert.equal(url, 'https://dummyjson.com/products/104')
    assert.equal(options.signal, signal)
    return Response.json({
      id: 104,
      title: 'Charger',
      category: 'mobile-accessories',
      price: 19.99,
      thumbnail: 'photo',
    })
  })
  assert.deepEqual((await fetchProduct('104', signal)).images, ['photo'])
})
test('missing products are distinct from retryable failures', async (t) => {
  const signal = new AbortController().signal
  const mock = t.mock.method(globalThis, 'fetch', async () => new Response(null, { status: 404 }))
  assert.equal(await fetchProduct('bad-id', signal), null)
  assert.equal(mock.mock.callCount(), 0)
  assert.equal(await fetchProduct('99999', signal), null)
  mock.mock.mockImplementation(async () => new Response(null, { status: 503 }))
  await assert.rejects(fetchProduct('104', signal), /unavailable/)
})
test('search sends encoded keywords, sort and offset to the search endpoint', () => {
  const url = new URL(
    pageUrl(new URLSearchParams({ q: '  A&B + watch ', page: '2', sort: 'title-asc' })),
  )
  assert.equal(url.pathname, '/products/search')
  assert.deepEqual(Object.fromEntries(url.searchParams), {
    q: 'A&B + watch',
    limit: '12',
    skip: '12',
    sortBy: 'title',
    order: 'asc',
  })
  assert.equal(new URL(pageUrl(new URLSearchParams({ q: ' ' }))).pathname, '/products')
})
test('combined filters allow empty API searches without treating them as failures', async (t) => {
  t.mock.method(globalThis, 'fetch', async (url) => {
    assert.equal(new URL(url).pathname, '/products/search')
    assert.equal(new URL(url).searchParams.get('q'), 'no matches')
    return Response.json({ total: 0, products: [] })
  })
  assert.deepEqual(await fetchProducts(new AbortController().signal, 'no matches'), [])
})
test('category sorting and page offsets are sent to DummyJSON', () => {
  const url = new URL(pageUrl(new URLSearchParams('cat=laptops&page=3&sort=price-desc')))
  assert.equal(url.pathname, '/products/category/laptops')
  assert.deepEqual(Object.fromEntries(url.searchParams), {
    limit: '12',
    skip: '24',
    sortBy: 'price',
    order: 'desc',
  })
  assert.equal(pageUrl(new URLSearchParams('cat=laptops&rating=4')), null)
})
test('stale page links recover the final partial page', async (t) => {
  const skips = []
  t.mock.method(globalThis, 'fetch', async (url) => {
    const skip = Number(new URL(url).searchParams.get('skip'))
    skips.push(skip)
    return Response.json({ total: 13, products: skip === 12 ? [{ id: 13, thumbnail: 'a' }] : [] })
  })
  const page = await fetchPage(pageUrl(new URLSearchParams('page=4')), new AbortController().signal)
  assert.deepEqual(skips, [36, 12])
  assert.equal(page.items[0].id, 13)
})
test('cross-page filters use all bounded batches in order', async (t) => {
  t.mock.method(globalThis, 'fetch', async (url) => {
    const params = new URL(url).searchParams
    const skip = Number(params.get('skip'))
    assert.equal(params.get('limit'), '100')
    return Response.json({
      total: 203,
      products: Array.from({ length: Math.min(100, 203 - skip) }, (_, i) => ({ id: skip + i + 1 })),
    })
  })
  const products = await fetchProducts(new AbortController().signal)
  assert.equal(products.length, 203)
  assert.equal(products[202].id, 203)
})
