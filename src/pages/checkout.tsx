import { useEffect, useState, type FormEvent } from 'react'
import { mount, slot, money, type Store } from '../store'
import '../styles/checkout.css'

const api = './api/payhere/'
const order = new URLSearchParams(location.search).get('order')
const cancelled = new URLSearchParams(location.search).has('cancelled')
const messages: Record<string, string> = {
  paid: 'Test payment confirmed',
  pending: 'Waiting for PayHere',
  failed: 'Test payment failed',
  reversed: 'Test payment reversed',
  cancelled: 'Payment cancelled',
  unknown: 'Unable to check payment',
}
function Receipt({ store }: { store: Store }) {
  const [state, setState] = useState('pending')
  const [amount, setAmount] = useState('')
  const setBag = store.setBag
  useEffect(() => {
    let active = true,
      timer = 0,
      attempts = 0
    async function check() {
      try {
        const response = await fetch(api + 'status?order=' + encodeURIComponent(order!))
        const data = await response.json()
        if (!active) return
        if (!response.ok) throw Error()
        setState(data.status)
        setAmount(data.amount)
        if (data.status === 'paid') {
          const snapshot = sessionStorage.getItem('nora.order.' + order)
          setBag((current) =>
            JSON.stringify(current.map(({ item, qty }) => ({ id: item.id, qty }))) === snapshot
              ? []
              : current,
          )
          sessionStorage.removeItem('nora.order.' + order)
        }
        if (data.status === 'pending' && ++attempts < 15) timer = window.setTimeout(check, 2500)
      } catch {
        if (active) setState('unknown')
      }
    }
    void check()
    return () => {
      active = false
      clearTimeout(timer)
    }
  }, [setBag])
  return (
    <div className="receipt" aria-live="polite">
      <small>PayHere Sandbox</small>
      <h1>{messages[state]}</h1>
      {amount && <p>USD {amount}</p>}
      <p>Order {order}</p>
      <p>This is a test. No money will be charged or items shipped.</p>
      {state === 'pending' || state === 'unknown' ? (
        <button className="primary" onClick={() => location.reload()}>
          Check status
        </button>
      ) : (
        <a className="primary" href={state === 'paid' ? './shop.html' : './checkout.html'}>
          {state === 'paid' ? 'Continue shopping' : 'Back to checkout'} ↗
        </a>
      )}
    </div>
  )
}

function Checkout({ store }: { store: Store }) {
  const [mode, setMode] = useState<'checking' | 'sandbox' | 'preview' | 'offline'>('checking')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [preview, setPreview] = useState(false)
  const { bag, count } = store
  const total = bag.reduce((sum, { item, qty }) => sum + Math.round(item.price * 100) * qty, 0)
  useEffect(() => {
    fetch(api + 'config')
      .then((r) => r.json())
      .then((data) => setMode(data.enabled ? 'sandbox' : 'preview'))
      .catch(() => setMode('offline'))
  }, [])
  async function start(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    if (busy) return
    setBusy(true)
    setError('')
    const customer = Object.fromEntries(new FormData(e.currentTarget))
    const lines = bag.map(({ item, qty }) => ({ id: item.id, qty }))
    try {
      const response = await fetch(api + 'create', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ lines, total, customer: mode === 'sandbox' ? customer : undefined }),
      })
      const data = await response.json()
      if (!response.ok) {
        setError(data.error)
        return
      }
      if (data.preview) {
        setPreview(true)
        return
      }
      if (mode !== 'sandbox' || data.endpoint !== 'https://sandbox.payhere.lk/pay/checkout')
        throw Error()
      sessionStorage.setItem('nora.order.' + data.fields.order_id, JSON.stringify(lines))
      const form = document.createElement('form')
      form.method = 'post'
      form.action = data.endpoint
      for (const [name, value] of Object.entries(data.fields)) {
        const input = document.createElement('input')
        input.type = 'hidden'
        input.name = name
        input.value = String(value)
        form.append(input)
      }
      document.body.append(form)
      form.submit()
    } catch {
      setError('Checkout is unavailable. Your bag is saved. Please try again.')
    } finally {
      setBusy(false)
    }
  }
  if (!count)
    return (
      <div className="receipt">
        <h1>Your bag is empty</h1>
        <a className="primary" href="./shop.html">
          Shop all ↗
        </a>
      </div>
    )
  return (
    <>
      <h1>
        Check<em>out</em>
      </h1>
      {cancelled && <p role="status">You left PayHere. Your items are still in your bag.</p>}
      <div className="checkout-grid">
        <form className="delivery" onSubmit={start}>
          <h2>Contact</h2>
          <label>
            Email
            <input type="email" name="email" autoComplete="email" required maxLength={200} />
          </label>
          <label>
            Phone
            <input
              type="tel"
              name="phone"
              autoComplete="tel"
              required
              pattern="[+]?[0-9]{7,15}"
              placeholder="+94771234567"
              title="Use 7 to 15 digits, optionally starting with +"
            />
          </label>
          <h2>Delivery</h2>
          <label>
            First name
            <input name="first_name" autoComplete="given-name" required maxLength={80} />
          </label>
          <label>
            Last name
            <input name="last_name" autoComplete="family-name" required maxLength={80} />
          </label>
          <label className="wide">
            Street address
            <input name="address" autoComplete="street-address" required maxLength={200} />
          </label>
          <label>
            City
            <input name="city" autoComplete="address-level2" required maxLength={100} />
          </label>
          <label>
            Country
            <input
              name="country"
              autoComplete="country-name"
              required
              maxLength={80}
              defaultValue="Sri Lanka"
            />
          </label>
          <div className="wide method">
            <h2>Payment</h2>
            <strong>PayHere Sandbox</strong>
            <p>
              {mode === 'sandbox'
                ? 'Enter test payment details on PayHere. No real charges or shipments.'
                : mode === 'preview'
                  ? 'Local preview only. PayHere is not configured. Use sample details. No payment or order will be sent.'
                  : mode === 'offline'
                    ? 'Checkout server unavailable. Please reload to retry.'
                    : 'Checking availability…'}
            </p>
            {error && <p role="alert">{error}</p>}
            {preview && (
              <p className="preview-result" role="status">
                Order preview verified for {money(total / 100)} USD. No payment was made. Your bag
                is unchanged.
              </p>
            )}
            <button
              type="submit"
              className="primary"
              disabled={busy || mode === 'checking' || mode === 'offline'}
            >
              {busy
                ? 'Checking order…'
                : mode === 'sandbox'
                  ? 'Continue to PayHere ↗'
                  : 'Preview order →'}
            </button>
          </div>
        </form>
        <section className="review">
          <div className="row">
            <h2>
              Your order <em>({count})</em>
            </h2>
            <a href="./bag.html" className="line">
              Edit bag
            </a>
          </div>
          {bag.map(({ item, qty }) => (
            <div className="order-item" key={item.id}>
              <img src={item.thumbnail} alt="" />
              <div>
                {item.title}
                <span>Qty {qty}</span>
              </div>
              <span>{money((Math.round(item.price * 100) * qty) / 100)}</span>
            </div>
          ))}
          <div className="row">
            <span>Delivery</span>
            <span>Included</span>
          </div>
          <div className="row due">
            <span>
              Total <small>USD</small>
            </span>
            <span>{money(total / 100)}</span>
          </div>
        </section>
      </div>
    </>
  )
}

function Page({ store }: { store: Store }) {
  return slot('checkout', order ? <Receipt store={store} /> : <Checkout store={store} />)
}
mount(Page)
