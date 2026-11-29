import React from 'react'
import { flushSync } from 'react-dom'

/* Light / dark switch, top right.
 *
 * The theme is set on <html data-theme> by a tiny script in index.html before
 * first paint (stored choice, else the system setting), so there is no flash
 * of the wrong theme. This button only flips it and remembers the choice.
 *
 * The change spreads out as a circle from the button using a view
 * transition; browsers without it, and visitors who prefer reduced motion,
 * get an instant switch. The icon itself morphs: the sun's rays retract and a
 * shadow slides across to leave a crescent.
 *
 * Two things keep the switch from flickering:
 * - While it runs, <html data-theme-switching> turns off every colour fade
 *   on the page (see dyehouse.css). Otherwise buttons, borders and fields
 *   would fade in from the old theme's colours inside the new circle.
 * - One circle at a time. Presses while a circle plays (and for a moment
 *   after) are ignored: the circle always finishes, and no second one starts
 *   on its heels, which is when the browser can blink the whole screen. While
 *   a view transition runs the browser sends every click to <html>, not the
 *   button, so those clicks are caught at the document and matched to the
 *   button by position (and ignored like the rest). */

type Theme = 'light' | 'dark'
const KEY = 'bs-theme'

const current = (): Theme =>
  document.documentElement.dataset.theme === 'dark' ? 'dark' : 'light'

function applyTheme(theme: Theme) {
  const root = document.documentElement
  root.dataset.theme = theme
  document.querySelector('meta[name="theme-color"]')
    ?.setAttribute('content', theme === 'dark' ? '#14110d' : '#f2ebdd')
}

function remember(theme: Theme) {
  try { localStorage.setItem(KEY, theme) } catch { /* storage blocked */ }
}

/* True while a circle plays and for a short rest after it. */
let busy = false
const REST = 500

const freezeFades = () => { document.documentElement.dataset.themeSwitching = '' }
const releaseFades = () => { delete document.documentElement.dataset.themeSwitching }

/* One press of the toggle, however it arrives. */
function press(button: HTMLElement, setTheme: (theme: Theme) => void) {
  if (busy) return
  const next: Theme = current() === 'dark' ? 'light' : 'dark'
  setTheme(next)
  remember(next)
  reveal(button, next)
}

function reveal(button: HTMLElement, next: Theme) {
  const commit = () => {
    freezeFades()
    applyTheme(next)
  }

  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches
  const doc = document as Document & { startViewTransition?: (cb: () => void) => ViewTransition }
  if (reduce || !doc.startViewTransition) {
    commit()
    // Let the new colours land before fades come back.
    requestAnimationFrame(() => requestAnimationFrame(releaseFades))
    return
  }

  const box = button.getBoundingClientRect()
  const x = box.left + box.width / 2
  const y = box.top + box.height / 2
  const radius = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y))
  const root = document.documentElement.style
  root.setProperty('--vt-x', `${x}px`)
  root.setProperty('--vt-y', `${y}px`)
  root.setProperty('--vt-r', `${radius}px`)
  /* The page takes the circle as one layer, except the globe. The circle
     reveals a live new page over a frozen picture of the old one, so a globe
     left in the page would stand still outside the circle until it finished.
     The globe is lifted out as a layer of its own instead (dyehouse.css): the
     old picture of it is dropped and the live canvas keeps turning, never
     clipped by the circle. It is transparent and the same in both themes, so
     nothing about it needs to change colour. The nav stays in the page layer:
     Safari/iOS dropped its semi-transparent links and icons from a lifted
     layer. */
  busy = true
  const rootEl = document.documentElement
  rootEl.dataset.themeLift = ''
  const transition = doc.startViewTransition(() => flushSync(commit))
  transition.ready.catch(() => { /* skipped: the page is already in the new theme */ })
  transition.finished.finally(() => {
    delete rootEl.dataset.themeLift
    releaseFades()
    setTimeout(() => { busy = false }, REST)
  })
}

export function ThemeToggle() {
  const [theme, setTheme] = React.useState<Theme>(current)
  const button = React.useRef<HTMLButtonElement>(null)

  /* Clicks on the button made mid-switch, or pressed mid-switch and released
     after, arrive at <html> (see above). */
  React.useEffect(() => {
    const onButton = (event: MouseEvent) => {
      const el = button.current
      if (!el) return false
      const r = el.getBoundingClientRect()
      return event.clientX >= r.left && event.clientX <= r.right && event.clientY >= r.top && event.clientY <= r.bottom
    }
    const onStrayClick = (event: MouseEvent) => {
      if (event.target !== document.documentElement || !onButton(event)) return
      press(button.current!, setTheme)
    }
    /* Quick repeated presses count as a double or triple click, which would
       select the nearby headline; stop that selection on the button. */
    const onRepeatPress = (event: MouseEvent) => {
      if (event.detail > 1 && onButton(event)) event.preventDefault()
    }
    document.addEventListener('click', onStrayClick)
    document.addEventListener('mousedown', onRepeatPress)
    return () => {
      document.removeEventListener('click', onStrayClick)
      document.removeEventListener('mousedown', onRepeatPress)
    }
  }, [])

  // Follow the system setting until the visitor makes a choice of their own.
  React.useEffect(() => {
    const query = matchMedia('(prefers-color-scheme: dark)')
    const onChange = () => {
      let stored: string | null = null
      try { stored = localStorage.getItem(KEY) } catch { /* storage blocked */ }
      if (stored) return
      const next: Theme = query.matches ? 'dark' : 'light'
      applyTheme(next)
      setTheme(next)
    }
    query.addEventListener('change', onChange)
    return () => query.removeEventListener('change', onChange)
  }, [])

  const toggle = (event: React.MouseEvent<HTMLButtonElement>) => press(event.currentTarget, setTheme)

  const dark = theme === 'dark'
  return (
    <button
      type="button"
      className="theme-toggle"
      data-mode={theme}
      ref={button}
      onClick={toggle}
      aria-pressed={dark}
      title={dark ? 'Switch to light mode' : 'Switch to dark mode'}
    >
      <span className="visually-hidden">Dark mode</span>
      <svg className="theme-toggle__icon" viewBox="0 0 24 24" aria-hidden="true">
        <mask id="theme-toggle-moon">
          <rect x="0" y="0" width="24" height="24" fill="white" />
          <circle className="theme-toggle__shadow" cx="24" cy="4" r="7" fill="black" />
        </mask>
        <circle className="theme-toggle__body" cx="12" cy="12" r="5" mask="url(#theme-toggle-moon)" />
        <g className="theme-toggle__rays">
          {[0, 45, 90, 135, 180, 225, 270, 315].map((a) => (
            <line key={a} x1="12" y1="2.2" x2="12" y2="4.4" transform={`rotate(${a} 12 12)`} />
          ))}
        </g>
      </svg>
    </button>
  )
}
