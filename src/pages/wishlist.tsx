import { useLayoutEffect } from 'react'
import { mount, slot, type Store } from '../store'

function WishlistPage({ store }: { store: Store }) {
  const { wish, grid } = store
  useLayoutEffect(() => {
    document.getElementById('empty-wishlist')!.hidden = wish.length > 0
    document.title = 'Wishlist (' + wish.length + ') | NŌRA & CO.'
  }, [wish])
  return (
    <>
      {slot('item-count', '(' + wish.length + ')')}
      {slot('saved-products', wish.length > 0 && grid(wish))}
    </>
  )
}
mount(WishlistPage)
