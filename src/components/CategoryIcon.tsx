import type { ReactNode } from 'react'
import type { CategoryId } from '../content'

/* One line icon per sourcing category, drawn on a 24px grid with the same
   stroke so the six read as a set. Colour comes from the card (currentColor). */
const PATHS: Record<CategoryId, ReactNode> = {
  // A spool of thread, its loose end trailing.
  textiles: (
    <>
      <path d="M6 3.5h12M6 20.5h12" />
      <path d="M8 3.5v17M16 3.5v17" />
      <path d="m8 7.5 8 1.6M8 11.2l8 1.6M8 14.9l8 1.6" />
      <path d="M16 16.5c2.2.2 3.4 1 3.4 2.2 0 1.4-1.6 1.8-1.6 1.8" />
    </>
  ),
  // A thrown pot.
  handicrafts: (
    <>
      <path d="M9 3.5h6" />
      <path d="M9.6 3.5c0 1.6-.6 2.4-1.6 3.4C6.2 8.6 5 10.6 5 13.4 5 17.6 8.1 20.5 12 20.5s7-2.9 7-7.1c0-2.8-1.2-4.8-3-6.5-1-1-1.6-1.8-1.6-3.4" />
      <path d="M5.6 11h12.8M5.4 15h13.2" />
    </>
  ),
  // An ear of wheat.
  'agriculture-food': (
    <>
      <path d="M12 21.5V7.5" />
      <path d="M12 7.5c-1.3-1.2-1.3-3.4 0-5 1.3 1.6 1.3 3.8 0 5Z" />
      <path d="M12 11.5C9.2 11.5 7.5 9.7 7.5 7c2.8 0 4.5 1.8 4.5 4.5Zm0 0c2.8 0 4.5-1.8 4.5-4.5-2.8 0-4.5 1.8-4.5 4.5Z" />
      <path d="M12 16.5c-2.8 0-4.5-1.8-4.5-4.5 2.8 0 4.5 1.8 4.5 4.5Zm0 0c2.8 0 4.5-1.8 4.5-4.5-2.8 0-4.5 1.8-4.5 4.5Z" />
    </>
  ),
  // A gear.
  'industrial-materials': (
    <>
      <circle cx="12" cy="12" r="3" />
      <path d="M10.3 3.5h3.4l.5 2.3 1.6.9 2.2-.8 1.7 3-1.8 1.5v1.8l1.8 1.5-1.7 3-2.2-.8-1.6.9-.5 2.3h-3.4l-.5-2.3-1.6-.9-2.2.8-1.7-3 1.8-1.5v-1.8L4.3 8.9l1.7-3 2.2.8 1.6-.9Z" />
    </>
  ),
  // A leaf with its vein.
  'organic-sustainable': (
    <>
      <path d="M5 19c0-8.5 5.5-14 15-14 0 9.5-5.5 15-14 15" />
      <path d="M4 20 15 9" />
    </>
  ),
  // A parcel.
  general: (
    <>
      <path d="m12 3 8 4v10l-8 4-8-4V7Z" />
      <path d="m4 7 8 4 8-4M12 11v10" />
      <path d="m8 5 8 4" />
    </>
  ),
}

export function CategoryIcon({ id }: { id: CategoryId }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {PATHS[id]}
    </svg>
  )
}
