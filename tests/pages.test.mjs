import { test } from 'node:test'
import assert from 'node:assert/strict'
import { existsSync, readFileSync } from 'node:fs'
import { href } from '../src/routes.ts'
import { departments } from '../src/catalog.ts'
const pages = [
  'index',
  'shop',
  'product',
  'search',
  'wishlist',
  'bag',
  'checkout',
  ...Object.keys(departments).map((d) => d.toLowerCase()),
]
test('Every page has a separate HTML document and TypeScript entry', () => {
  for (const name of pages) {
    for (const url of ['../html/' + name + '.html', '../src/pages/' + name + '.tsx'])
      assert.ok(existsSync(new URL(url, import.meta.url)), url)
  }
})
test('Deep links retain search and filters', () => {
  assert.equal(href('/product/174'), './product.html?id=174')
  assert.equal(href('/shop?dept=Tech&sort=price-desc'), './tech.html?sort=price-desc')
  assert.equal(href('/shop?q=bag&page=2'), './search.html?q=bag&page=2')
  assert.equal(href('/'), './index.html')
})
test('Campaign artwork exists', () => {
  for (const photo of ['hero', 'woman', 'man', 'beauty', 'leather', 'tech', 'room', 'still', 'p13'])
    assert.ok(existsSync(new URL('../public/' + photo + '.webp', import.meta.url)))
})

const read = (path) => readFileSync(new URL('../' + path, import.meta.url), 'utf8')

test('Pages own their main markup and import their own React modules', () => {
  const seen = new Set()
  for (const name of pages) {
    const html = read('html/' + name + '.html')
    const body = html.match(/<main[^>]*>([\s\S]*?)<\/main>/)?.[1]
    assert.ok(body && body.includes('<section'), name)
    assert.ok(!seen.has(body), name)
    seen.add(body)
    assert.ok(html.includes('/src/pages/' + name + '.tsx'))
    assert.ok(!html.includes('id="root"'))
    assert.ok(!html.includes('http-equiv="refresh"'))
  }
})

test('Department links and categories match the catalogue', () => {
  for (const [name, categories] of Object.entries(departments)) {
    const page = name.toLowerCase() + '.html'
    const html = read('html/' + page)
    for (const key of categories) assert.ok(html.includes(page + '?cat=' + key), key)
    for (const id of ['sort-products', 'product-list', 'open-filters', 'pagination']) {
      assert.ok(html.includes('id="' + id + '"'), page + ' ' + id)
    }
  }
})
