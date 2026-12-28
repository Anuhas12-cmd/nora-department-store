import { test } from 'node:test'
import assert from 'node:assert/strict'
import { existsSync } from 'node:fs'
import { href } from '../src/routes.ts'
import { departments } from '../src/catalog.ts'
test('Every page has a separate HTML document and TypeScript entry', () => {
  for (const name of [
    'index',
    'shop',
    'product',
    'search',
    'wishlist',
    'bag',
    'checkout',
    ...Object.keys(departments).map((d) => d.toLowerCase()),
  ]) {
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
