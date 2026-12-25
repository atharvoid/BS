import React from 'react'
import '../styles/cursor.css'

const NATIVE = 'input, textarea, select, [contenteditable="true"], [data-cursor="native"], iframe'

export function Cursor() {
  const host = React.useRef<HTMLDivElement>(null)
  React.useEffect(() => {
    const el = host.current
    if (!el) return
    const fine = matchMedia('(hover: hover) and (pointer: fine)')
    const reduced = matchMedia('(prefers-reduced-motion: reduce)')
    const forced = matchMedia('(forced-colors: active)')
    const hide = () => { el.dataset.visible = 'false'; document.documentElement.classList.remove('has-custom-cursor') }
    const move = (event: PointerEvent) => {
      if (event.pointerType !== 'mouse' || !fine.matches || reduced.matches || forced.matches || (window.visualViewport?.scale ?? 1) !== 1 || (event.target instanceof Element && event.target.closest(NATIVE))) { hide(); return }
      el.style.transform = `translate3d(${event.clientX}px, ${event.clientY}px, 0)`
      el.dataset.visible = 'true'
      document.documentElement.classList.add('has-custom-cursor')
    }
    const down = (event: PointerEvent) => {
      if (event.pointerType !== 'mouse' || event.button !== 0 || el.dataset.visible !== 'true') return
      const box = el.querySelector<HTMLElement>('.cursor__box')
      box?.animate([{ transform: 'scale(1) rotate(0deg)' }, { transform: 'scale(.78) rotate(-12deg)', offset: .35 }, { transform: 'scale(1) rotate(0deg)' }], { duration: 320, easing: 'ease-out' })
    }
    window.addEventListener('pointermove', move, { passive: true })
    window.addEventListener('pointerdown', down, { passive: true })
    window.addEventListener('blur', hide)
    window.visualViewport?.addEventListener('resize', hide)
    document.addEventListener('pointerleave', hide)
    document.addEventListener('keydown', hide)
    return () => {
      window.removeEventListener('pointermove', move)
      window.removeEventListener('pointerdown', down)
      window.removeEventListener('blur', hide)
      window.visualViewport?.removeEventListener('resize', hide)
      document.removeEventListener('pointerleave', hide)
      document.removeEventListener('keydown', hide)
      hide()
    }
  }, [])
  return <div className="cursor" ref={host} data-visible="false" aria-hidden="true"><svg className="cursor__box" viewBox="0 0 32 32" fill="none"><path d="M4 10 16 4l12 6v13l-12 6L4 23V10Z" fill="#faf5ea" stroke="#241f19" strokeWidth="1.6" strokeLinejoin="round"/><path d="m4 10 12 6 12-6M16 16v13M10 7l12 6" stroke="#725c40" strokeWidth="1.4" strokeLinejoin="round"/><path d="M21 13v4l3-1.5v-4" fill="#c9a24a" stroke="#725c40" strokeWidth=".8"/></svg></div>
}
