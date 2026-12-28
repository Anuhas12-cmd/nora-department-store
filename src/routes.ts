export function href(to: string) {
  const [path, query = ''] = to.split('?')
  const params = new URLSearchParams(query)
  if (path === '/') return './index.html'
  if (path.startsWith('/product/')) return './product.html?id=' + encodeURIComponent(path.slice(9))
  if (path === '/shop') {
    const dept = params.get('dept')
    if (dept && ['Women', 'Men', 'Beauty', 'Living', 'Tech', 'Accessories'].includes(dept)) {
      params.delete('dept')
      return './' + dept.toLowerCase() + '.html' + (params.size ? '?' + params : '')
    }
    if (params.has('q')) return './search.html?' + params
  }
  return '.' + path + '.html' + (query ? '?' + query : '')
}
