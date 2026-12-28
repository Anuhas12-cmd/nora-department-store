import { useState } from 'react'
import { departmentPhotos as photos, departments, localImage, pretty } from './catalog'
import { href } from './routes'
import './styles/department-menu.css'

function categoryLabel(name: string, category: string) {
  if (name === 'Accessories' && category.endsWith('-watches'))
    return category === 'mens-watches' ? 'Men’s watches' : 'Women’s watches'
  return pretty(category.replace(/^(womens|mens)-/, ''))
}
const names = Object.keys(departments)
const indexLabel = (i: number) => String(i + 1).padStart(2, '0')
const departmentURL = (name: string) => href('/shop?dept=' + name)

export function DepartmentMenu({ department }: { department?: string }) {
  const [preview, setPreview] = useState(department ?? names[0])
  const [expanded, setExpanded] = useState('')
  const active = expanded || preview
  return (
    <nav className="directory" aria-label="Store navigation">
      <div className="directory-art">
        <img key={active} src={localImage(photos[active])} alt="" data-photo={photos[active]} />
        <a href={departmentURL(active)}>
          Shop {active} <span aria-hidden="true">↗</span>
        </a>
        <small>
          {indexLabel(names.indexOf(active))} / {indexLabel(names.length - 1)}
        </small>
      </div>
      <div className="directory-main">
        <a className="directory-logo" href={href('/')}>
          <img src="./nora.svg" alt="NŌRA & CO. home" />
        </a>
        <div className="directory-list">
          <h2>Departments</h2>
          {names.map((name, i) => {
            const open = expanded === name
            const id = 'menu-' + name
            return (
              <div className="directory-row" key={name} data-active={name === active}>
                <div
                  className="directory-heading"
                  onPointerEnter={(e) => {
                    if (e.pointerType === 'mouse') setPreview(name)
                  }}
                  onFocus={() => setPreview(name)}
                >
                  <a
                    href={departmentURL(name)}
                    aria-current={department === name ? 'page' : undefined}
                  >
                    <small aria-hidden="true">{indexLabel(i)}</small>
                    <span>{name}</span>
                  </a>
                  <button
                    aria-label={name + ' categories'}
                    aria-expanded={open}
                    aria-controls={id}
                    onClick={(e) => {
                      setPreview(name)
                      setExpanded(open ? '' : name)
                      if (!open) {
                        const row = e.currentTarget.closest('.directory-row')!
                        requestAnimationFrame(() => row.scrollIntoView({ block: 'nearest' }))
                      }
                    }}
                  >
                    <svg viewBox="0 0 24 24" aria-hidden="true">
                      <path d="M3 12H21" />
                      <path d="M12 3V21" />
                    </svg>
                  </button>
                </div>
                <div id={id} className="directory-categories" hidden={!open}>
                  {departments[name].map((category) => (
                    <a
                      key={category}
                      href={href('/shop?dept=' + name + '&cat=' + category) + '#catalogue'}
                    >
                      {categoryLabel(name, category)}
                    </a>
                  ))}
                </div>
              </div>
            )
          })}
        </div>
        <div className="directory-links">
          <a href={href('/shop')}>Shop All ↗</a>
          <a href={href('/') + '#arrivals'}>New Arrivals ↗</a>
          <a href={href('/wishlist')}>Wishlist ↗</a>
        </div>
      </div>
    </nav>
  )
}
