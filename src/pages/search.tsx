import { mount, slot, type Store } from '../store'
import { Listing } from '../Listing'

function SearchPage({ store }: { store: Store }) {
  const term = store.params.get('q')?.trim()
  return (
    <>
      {slot('search-heading', term ? '“' + term + '”' : '')}
      <Listing store={store} rows={store.results(store.params)} />
    </>
  )
}

mount(SearchPage)
