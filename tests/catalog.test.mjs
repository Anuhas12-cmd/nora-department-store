import test from 'node:test'
import assert from 'node:assert/strict'
import { browse, selectProducts } from '../src/catalog.ts'
const products = [
  { id: 174, category: 'womens-bags', title: 'Prada Women Bag', stock: 75, price: 599.99 },
  { id: 154, category: 'sunglasses', title: 'Black Sun Glasses', stock: 60, price: 29.99 },
  {
    id: 94,
    category: 'mens-watches',
    title: 'Longines Master Collection',
    stock: 100,
    price: 1499.99,
  },
  { id: 7, category: 'fragrances', title: 'Chanel Coco Noir Eau De', stock: 58, price: 129.99 },
]
test('Missing campaign IDs are omitted and ordering is preserved', () => {
  assert.deepEqual(selectProducts(products, [7, 999, 174]), [products[3], products[0]])
})
const select = (params) => browse(products, new URLSearchParams(params))
test('clearing the search restores all rows', () => {
  assert.equal(new Set(products.map((p) => p.category)).size, 4)
  assert.equal(select('q=').length, products.length)
  assert.equal(select('q=missing-123').length, 0)
  assert.ok(select('q=PRADA').some((p) => p.id === 174))
})
test('all four sorts work on filtered results without mutating the source', () => {
  for (const k of ['price', 'title'])
    for (const dir of ['asc', 'desc']) {
      const rows = select('dept=Accessories&sort=' + k + '-' + dir)
      assert.ok(rows.length > 2)
      rows.slice(1).forEach((p, i) => {
        const diff = k === 'price' ? p.price - rows[i].price : p.title.localeCompare(rows[i].title)
        assert.ok(dir === 'asc' ? diff >= 0 : diff <= 0)
      })
    }
  assert.equal(products[0].id, 174)
})
test('price, category and stock intersect', () => {
  const rows = select('cat=womens-bags&max=600&stock=1')
  assert.deepEqual(
    rows.map((p) => p.title),
    ['Prada Women Bag'],
  )
})
