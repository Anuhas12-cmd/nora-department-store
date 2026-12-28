import { backToTop } from './motion'

import BeamWordmarkFooter from './components/ui/beam-wordmark-footer'
import { href } from './routes.ts'
import { departments } from './catalog.ts'

const line = (d: string) => (
  <path
    d={d}
    fill="none"
    stroke="currentColor"
    strokeLinecap="round"
    strokeLinejoin="round"
    strokeWidth="1.5"
  />
)
const actions = [
  { label: 'Search', icon: line('M16 16l5 5 M18 10.5a7.5 7.5 0 1 1-15 0 7.5 7.5 0 0 1 15 0') },
  {
    label: 'Wishlist',
    href: href('/wishlist'),
    icon: line('M12 21C-10 6 6 -2 12 6C18 -2 34 6 12 21Z'),
  },
  {
    label: 'Shopping bag',
    href: href('/bag'),
    icon: line('M4 8H20L21 21H3ZM8 9V6a4 4 0 0 1 8 0v3'),
  },
  { label: 'Back to top', icon: line('M12 21V3M4 11l8-8 8 8') },
]
const columns = [
  {
    title: 'Departments',
    links: Object.keys(departments).map((label) => ({ label, href: href('/shop?dept=' + label) })),
  },
  {
    title: 'Collections',
    links: [
      { label: 'Shop All', href: href('/shop') },
      { label: 'The Signature Edit', href: href('/shop?edit=signature') },
      { label: 'The Everyday Edit', href: href('/shop?edit=everyday') },
      { label: 'The Beauty Edit', href: href('/shop?edit=beauty') },
      { label: 'New Arrivals', href: href('/') + '#arrivals' },
      { label: 'Most wanted', href: href('/') + '#trending' },
    ],
  },
]
export function StoreFooter({ onSearch }: { onSearch: () => void }) {
  return (
    <BeamWordmarkFooter
      className="store-end"
      brand="NŌRA & CO."
      company="NŌRA & CO."
      fontSans="Arial, sans-serif"
      wordWeight={400}
      cut={-0.012}
      background="#031a16"
      ink="#fffaf0"
      muted="#bfd3c5"
      accent="#a1d6ac"
      wordTop="#b2d6b9"
      wordFoot="#356154"
      columns={columns}
      socials={actions}
      credits={[{ label: 'NŌRA & CO.', href: href('/') }]}
      onLinkClick={(label) => {
        if (label === 'Search') onSearch()
        if (label === 'Back to top') {
          document.querySelector<HTMLElement>('header .logo')?.focus({ preventScroll: true })
          backToTop()
        }
      }}
    />
  )
}
