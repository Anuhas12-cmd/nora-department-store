import { useLayoutEffect } from 'react'
import { mount, slot, type Store } from '../store'

function ProductPage({ store }: { store: Store }) {
  const { all, wish, bag, params } = store
  const id = Number(params.get('id') ?? 174)
  const product = [...all, ...wish, ...bag.map((row) => row.item)].find((item) => item.id === id)

  useLayoutEffect(() => {
    document.getElementById('missing-product')!.hidden = !!product || store.state !== 'live'
    document.getElementById('related')!.hidden = !product
    if (product) document.title = product.title + ' | NŌRA & CO.'
  }, [product, store.state])

  if (!product) return slot('product-details', store.message)
  const related = all
    .filter((item) => item.id !== id)
    .sort(
      (a, b) => Number(b.category === product.category) - Number(a.category === product.category),
    )
    .slice(0, 4)
  return (
    <>
      {slot('product-details', store.info(product, true))}
      {slot('recommendations', store.grid(related))}
    </>
  )
}

document.getElementById('go-back')!.onclick = () => {
  if (document.referrer && new URL(document.referrer).origin === location.origin) history.back()
  else location.assign('./shop.html')
}
mount(ProductPage)
