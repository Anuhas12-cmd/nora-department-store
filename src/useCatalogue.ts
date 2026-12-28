import { useState, useEffect } from 'react'
import { fetchPage, fetchProducts, type Product } from './catalog'

export function useSearchParams(department?: string) {
  const [search, setSearch] = useState(location.search)
  const params = new URLSearchParams(search)
  function updateListing(next: URLSearchParams) {
    const url = new URL(location.href)
    url.search = next.toString()
    url.hash = ''
    if (url.href !== location.href) history.pushState(null, '', url)
    setSearch(url.search)
  }
  useEffect(() => {
    const restore = () => setSearch(location.search)
    window.addEventListener('popstate', restore)
    return () => window.removeEventListener('popstate', restore)
  }, [])
  useEffect(() => {
    const input = document.querySelector<HTMLInputElement>('#query')
    if (input) input.value = new URLSearchParams(search).get('q') || ''
  }, [search])
  useEffect(() => {
    const input = document.querySelector<HTMLInputElement>('.page-search #query')
    if (!input) return
    function restoreCatalogue() {
      if (input!.value.trim()) return
      const url = new URL(location.href)
      const sort = url.searchParams.get('sort')
      url.search = ''
      if (sort) url.searchParams.set('sort', sort)
      history.replaceState(history.state, '', url)
      setSearch(url.search)
    }
    input.addEventListener('input', restoreCatalogue)
    return () => input.removeEventListener('input', restoreCatalogue)
  }, [])
  if (department) params.set('dept', department)

  return { params, updateListing }
}

export function useCatalogue(key: string | null, delay = 0) {
  const [data, setData] = useState<{ key: string; items: Product[]; total: number }>()
  const [state, setStatus] = useState('loading'),
    [attempt, retry] = useState(0)

  useEffect(() => {
    if (!key) return
    const controller = new AbortController()
    const timeout = setTimeout(() => controller.abort(), 8500)
    let current = true
    setStatus('loading')
    if (key === 'all')
      try {
        const data = JSON.parse(sessionStorage.getItem('nora.live') || 'null')
        if (data?.items && Date.now() - data.at < 300000) {
          setData({ key, items: data.items, total: data.items.length })
          setStatus('live')
          clearTimeout(timeout)
          return
        }
      } catch {}
    const load = () => {
      const request =
        key === 'all' || key.startsWith('matches:')
          ? fetchProducts(
              controller.signal,
              key === 'all' ? '' : key.slice('matches:'.length),
            ).then((items) => ({ items, total: items.length }))
          : fetchPage(key, controller.signal)
      request
        .then(({ items, total }) => {
          if (current) {
            setData({ key, items, total })
            setStatus('live')
            if (key === 'all')
              try {
                sessionStorage.setItem('nora.live', JSON.stringify({ items, at: Date.now() }))
              } catch {}
          }
        })
        .catch(() => {
          if (current) setStatus('offline')
        })
        .finally(() => clearTimeout(timeout))
    }
    const timer = setTimeout(load, delay)
    return () => {
      current = false
      clearTimeout(timer)
      clearTimeout(timeout)
      controller.abort()
    }
  }, [attempt, key, delay])

  return {
    remote: data?.key === key ? data.items : [],
    total: data?.key === key ? data.total : 0,
    state: state === 'live' && data?.key !== key ? 'loading' : state,
    retry: () => retry((i) => i + 1),
  }
}
