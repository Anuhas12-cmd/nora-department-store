import { useLayoutEffect } from 'react'
import { mount, slot, type Store } from '../store'
import { pageUrl } from '../catalog'
import { useCatalogue } from '../useCatalogue'

function ProductPage({ store }: { store: Store }) {
  const product = store.all[0]
  const suggestions = useCatalogue(
    product ? pageUrl(new URLSearchParams({ cat: product.category }), 5) : null,
  )
  const related = suggestions.remote.filter((item) => item.id !== product?.id).slice(0, 4)

  useLayoutEffect(() => {
    document.getElementById('missing-product')!.hidden = !!product || store.state !== 'live'
    document.getElementById('related')!.hidden = !related.length
    if (product) document.title = product.title + ' | NŌRA & CO.'
  }, [product, store.state, related.length])

  if (!product) return slot('product-details', store.message)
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
