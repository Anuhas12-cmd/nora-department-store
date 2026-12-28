import { fetchProducts } from './catalog.ts'

export function check(valid, message = 'Invalid payment request.') {
  if (!valid) throw new InputError(message)
}
export class InputError extends Error {}

export async function priceBag(rows, load = fetchProducts) {
  check(
    Array.isArray(rows) && rows.length > 0 && rows.length <= 100,
    'Review the items in your bag.',
  )
  const ids = new Set()
  for (const row of rows) {
    check(
      Number.isSafeInteger(row?.id) &&
        row.id > 0 &&
        !ids.has(row.id) &&
        Number.isSafeInteger(row.qty) &&
        row.qty > 0,
    )
    ids.add(row.id)
  }
  const products = await load(AbortSignal.timeout(10000))
  return rows.reduce((sum, { id, qty }) => {
    const product = products.find((p) => p.id === id)
    check(
      product && qty <= product.stock && product.price > 0,
      'An item is unavailable. Please review your bag.',
    )
    return sum + Math.round(product.price * 100) * qty
  }, 0)
}
