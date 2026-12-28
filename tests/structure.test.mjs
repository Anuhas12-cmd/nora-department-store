import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { departments } from '../src/catalog.ts'

const read = (path) => readFileSync(new URL('../' + path, import.meta.url), 'utf8')

test('Pages own their main markup and import their own React modules', () => {
  const seen = new Set()
  for (const name of [
    'index',
    'shop',
    'search',
    'product',
    'wishlist',
    'bag',
    'checkout',
    'women',
    'men',
    'beauty',
    'living',
    'tech',
    'accessories',
  ]) {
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
