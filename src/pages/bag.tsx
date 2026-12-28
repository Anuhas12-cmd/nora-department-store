import { useLayoutEffect } from 'react'
import { mount, slot, money, type Store } from '../store'
import { href } from '../routes'

function BagPage({ store }: { store: Store }) {
  const { bag, change } = store
  const total = bag.reduce((sum, row) => sum + row.qty * row.item.price, 0)
  useLayoutEffect(() => {
    document.getElementById('summary')!.hidden = !bag.length
    document.getElementById('empty-bag')!.hidden = bag.length > 0
  }, [bag])
  return (
    <>
      {slot('item-count', '(' + store.count + ')')}
      {slot(
        'bag-items',
        bag.map(({ item, qty }) => (
          <article className="bagrow" key={item.id}>
            <img src={item.thumbnail} alt={item.title} />
            <div>
              <a href={href('/product/' + item.id)}>{item.title}</a>
              <p>{money(qty * item.price)}</p>
              <button
                className="square"
                aria-label="Decrease quantity"
                onClick={() => change(item, qty - 1)}
              >
                −
              </button>{' '}
              {qty}{' '}
              <button
                className="square"
                aria-label="Increase quantity"
                disabled={qty >= item.stock}
                onClick={() => change(item, qty + 1)}
              >
                +
              </button>
              <button className="line" onClick={() => change(item, 0)}>
                Remove
              </button>
            </div>
          </article>
        )),
      )}
      {slot('subtotal', money(total))}
    </>
  )
}
mount(BagPage)
