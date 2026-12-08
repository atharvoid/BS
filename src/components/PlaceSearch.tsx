import React from 'react'

/* A city / country search box. Suggestions come from Photon, a free,
   key-free place search built on OpenStreetMap (photon.komoot.io). If the
   service is slow or down, whatever the visitor typed is still accepted, so
   the form never depends on it.

   Keyboard: arrows move through suggestions, Enter picks, Escape closes. */

const ENDPOINT = 'https://photon.komoot.io/api/'
/** Roughly India, for buyers in India and suppliers. */
const INDIA_BBOX = '68.1,6.5,97.4,35.7'
const LAYERS = ['city', 'district', 'county', 'state', 'country']

type Feature = { properties: { name?: string; city?: string; state?: string; country?: string; countrycode?: string } }

function labelOf(p: Feature['properties']) {
  const parts = [p.name, p.city !== p.name ? p.city : undefined, p.state !== p.name ? p.state : undefined, p.country !== p.name ? p.country : undefined]
  return [...new Set(parts.filter(Boolean))].join(', ')
}

type Props = {
  id: string
  value: string
  onChange: (value: string) => void
  india: boolean
  placeholder?: string
  invalid?: boolean
  describedBy?: string
}

export function PlaceSearch({ id, value, onChange, india, placeholder, invalid, describedBy }: Props) {
  const [items, setItems] = React.useState<string[]>([])
  const [open, setOpen] = React.useState(false)
  const [active, setActive] = React.useState(-1)
  const [loading, setLoading] = React.useState(false)
  const picked = React.useRef('')
  const listId = `${id}-list`

  React.useEffect(() => {
    const q = value.trim()
    if (q.length < 2 || q === picked.current) { setItems([]); setLoading(false); return }
    const controller = new AbortController()
    const timer = window.setTimeout(async () => {
      setLoading(true)
      try {
        const url = new URL(ENDPOINT)
        url.searchParams.set('q', q)
        url.searchParams.set('limit', '6')
        url.searchParams.set('lang', 'en')
        for (const layer of LAYERS) url.searchParams.append('layer', layer)
        if (india) url.searchParams.set('bbox', INDIA_BBOX)
        const res = await fetch(url, { signal: controller.signal })
        const data = (await res.json()) as { features?: Feature[] }
        const found = [...new Set((data.features ?? [])
          .filter((f) => !india || f.properties.countrycode === 'IN')
          .map((f) => labelOf(f.properties))
          .filter(Boolean))]
        setItems(found)
        setActive(-1)
        setOpen(found.length > 0)
      } catch {
        /* Offline or aborted: keep the typed text, show no list. */
        if (!controller.signal.aborted) setItems([])
      } finally {
        if (!controller.signal.aborted) setLoading(false)
      }
    }, 280)
    return () => { window.clearTimeout(timer); controller.abort() }
  }, [value, india])

  const pick = (label: string) => {
    picked.current = label
    onChange(label)
    setOpen(false)
    setItems([])
  }

  const onKeyDown = (event: React.KeyboardEvent<HTMLInputElement>) => {
    if (!open || !items.length) return
    if (event.key === 'ArrowDown') { event.preventDefault(); setActive((i) => (i + 1) % items.length) }
    else if (event.key === 'ArrowUp') { event.preventDefault(); setActive((i) => (i <= 0 ? items.length - 1 : i - 1)) }
    else if (event.key === 'Enter' && active >= 0) { event.preventDefault(); pick(items[active]) }
    else if (event.key === 'Escape') { event.preventDefault(); setOpen(false) }
  }

  return (
    <div className="place" data-loading={loading}>
      <svg className="place__pin" viewBox="0 0 16 16" fill="none" aria-hidden="true">
        <path d="M8 14.5s4.8-4.3 4.8-8.1a4.8 4.8 0 0 0-9.6 0c0 3.8 4.8 8.1 4.8 8.1Z" stroke="currentColor" strokeWidth="1.3" />
        <circle cx="8" cy="6.4" r="1.7" stroke="currentColor" strokeWidth="1.3" />
      </svg>
      <input
        id={id}
        type="text"
        role="combobox"
        aria-autocomplete="list"
        aria-expanded={open}
        aria-controls={listId}
        aria-activedescendant={open && active >= 0 ? `${listId}-${active}` : undefined}
        aria-required="true"
        aria-invalid={invalid}
        aria-describedby={describedBy}
        autoComplete="off"
        maxLength={160}
        value={value}
        placeholder={placeholder}
        onChange={(event) => { picked.current = ''; onChange(event.target.value) }}
        onKeyDown={onKeyDown}
        onFocus={() => items.length && setOpen(true)}
        onBlur={() => window.setTimeout(() => setOpen(false), 120)}
      />
      {open && (
        <ul className="place__list" id={listId} role="listbox">
          {items.map((label, index) => (
            <li
              key={label}
              id={`${listId}-${index}`}
              role="option"
              aria-selected={index === active}
              className="place__option"
              onMouseDown={(event) => { event.preventDefault(); pick(label) }}
            >
              {label}
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
