import { mount, type Store } from '../store'
import { Listing } from '../Listing'

function ShopPage({ store }: { store: Store }) {
  return <Listing store={store} rows={store.results(store.params)} />
}

mount(ShopPage)
