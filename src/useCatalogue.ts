import { useState, useEffect } from 'react'
import { fetchProducts, type Product } from './catalog'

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

export function useCatalogue(needsCatalogue: boolean) {
  const [remote, setRemote] = useState<Product[]>([])
  const [state, setStatus] = useState('loading'),
    [attempt, retry] = useState(0)

  useEffect(() => {
    if (!needsCatalogue) return
    const controller = new AbortController()
    const timeout = setTimeout(() => controller.abort(), 8500)
    let current = true
    setStatus('loading')
    try {
      const data = JSON.parse(sessionStorage.getItem('nora.live') || 'null')
      if (data?.items && Date.now() - data.at < 300000) {
        setRemote(data.items)
        setStatus('live')
        clearTimeout(timeout)
        return
      }
    } catch {}
    fetchProducts(controller.signal)
      .then((items) => {
        if (current) {
          setRemote(items)
          setStatus('live')
          try {
            sessionStorage.setItem('nora.live', JSON.stringify({ items, at: Date.now() }))
          } catch {}
        }
      })
      .catch(() => {
        if (current) setStatus('offline')
      })
      .finally(() => clearTimeout(timeout))
    return () => {
      current = false
      clearTimeout(timeout)
      controller.abort()
    }
  }, [attempt, needsCatalogue])

  return { remote, state, retry: () => retry((i) => i + 1) }
}
