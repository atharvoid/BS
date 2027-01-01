import React from 'react'
import { Link, useLocation } from 'react-router-dom'
import { BUSINESS, CTA, getCategory, whatsappLink, whatsappTextLink } from '../content'
import { Arrow } from './Nav'
import { WhatsAppIcon } from './WhatsAppIcon'
import { quoteHrefForCategory } from './enquiry-logic'

/* Two things that follow the visitor down every page:
   - the WhatsApp button (only once a number is set in content.ts). It opens a
     small card with a few ready-made first messages, each naming the category
     of the page it was pressed on, so the chat starts with context;
   - on a phone, a slim quote bar that rises once the page's own hero CTA has
     scrolled out of view. Not on the enquiry pages: the form is the CTA there. */

export { WhatsAppIcon }

/** The category a page is about, in words that fit "sourcing help with …". */
function usePageTopic() {
  const { pathname, search } = useLocation()
  if (pathname === '/enquiry') {
    const id = new URLSearchParams(search).get('category')
    if (id) return getCategory(id).label.replace('&', 'and').toLowerCase()
  }
  return undefined
}

export function useWhatsAppLink() {
  return whatsappLink(usePageTopic())
}

/** The first messages offered in the card. */
function starters(topic?: string): { label: string; text: string; to?: string }[] {
  const hi = `Hi ${BUSINESS.name},`
  return [
    { label: 'Get a free sourcing quote', text: '', to: '/enquiry?via=whatsapp' },
    { label: topic ? `Ask about ${topic}` : 'Ask about a product', text: `${hi} I have a question about sourcing ${topic ?? 'a product'} from India.` },
    { label: 'I am a supplier in India', text: `${hi} I'm a supplier in India and would like to talk about working with you.` },
  ]
}

function WhatsAppChat() {
  const topic = usePageTopic()
  const [open, setOpen] = React.useState(false)
  const root = React.useRef<HTMLDivElement>(null)
  const button = React.useRef<HTMLButtonElement>(null)
  const panelId = React.useId()
  const { pathname } = useLocation()

  // A new page closes the card.
  React.useEffect(() => setOpen(false), [pathname])

  const [tucked, setTucked] = React.useState(false)
  React.useEffect(() => {
    const busy = new Set<Element>()
    const observer = new IntersectionObserver(entries => {
      for (const entry of entries) {
        if (entry.isIntersecting) busy.add(entry.target)
        else busy.delete(entry.target)
      }
      setTucked(busy.size > 0)
    })
    document.querySelectorAll('.vats-section, .craft, .shade-card, .buyer-faq, .footer').forEach(el => observer.observe(el))
    return () => observer.disconnect()
  }, [pathname])

  React.useEffect(() => {
    if (!open) return
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return
      setOpen(false)
      button.current?.focus()
    }
    const onPointer = (event: PointerEvent) => {
      if (!root.current?.contains(event.target as Node)) setOpen(false)
    }
    document.addEventListener('keydown', onKey)
    document.addEventListener('pointerdown', onPointer)
    // Focus the first choice, so the keyboard lands inside the card.
    root.current?.querySelector<HTMLElement>('.wa-chat__option')?.focus({ preventScroll: true })
    return () => {
      document.removeEventListener('keydown', onKey)
      document.removeEventListener('pointerdown', onPointer)
    }
  }, [open])

  const link = (text: string) => whatsappTextLink(text) ?? undefined
  const arrow = <svg viewBox="0 0 14 14" fill="none" aria-hidden="true"><path d="M2 7h10M8 3l4 4-4 4" stroke="currentColor" strokeWidth="1.5" /></svg>

  return (
    <div ref={root} className="wa-chat" data-open={open} data-tucked={tucked}>
      <div className="wa-chat__panel" id={panelId} role="dialog" aria-label="Chat on WhatsApp" hidden={!open}>
        <div className="wa-chat__head">
          <span className="wa-chat__avatar" aria-hidden="true"><WhatsAppIcon /></span>
          <div>
            <p className="wa-chat__name">{BUSINESS.name}</p>
            <p className="wa-chat__sub">Chat with us on WhatsApp</p>
          </div>
          <button type="button" className="wa-chat__close" aria-label="Close" onClick={() => { setOpen(false); button.current?.focus() }}>
            <svg viewBox="0 0 14 14" fill="none" aria-hidden="true"><path d="M3 3l8 8M11 3l-8 8" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" /></svg>
          </button>
        </div>
        <div className="wa-chat__body">
          <p className="wa-chat__bubble">
            Welcome to BS EXIMNEXUS. What would you like to source from India?
          </p>
          <p className="wa-chat__prompt">Start with</p>
          <ul className="wa-chat__options">
            {starters(topic).map((s) => (
              <li key={s.label}>
                {s.to ? (
                  <Link className="wa-chat__option wa-chat__option--main" to={s.to} onClick={() => setOpen(false)}>
                    <span>{s.label}<small>Share your requirements and send your enquiry on WhatsApp</small></span>
                    {arrow}
                  </Link>
                ) : (
                  <a className="wa-chat__option" href={link(s.text)} target="_blank" rel="noopener noreferrer" onClick={() => setOpen(false)}>
                    {s.label}
                    {arrow}
                  </a>
                )}
              </li>
            ))}
          </ul>
        </div>
        <p className="wa-chat__foot">{BUSINESS.whatsappDisplay} · opens WhatsApp</p>
      </div>

      <button
        ref={button}
        type="button"
        className="wa-fab"
        aria-expanded={open}
        aria-controls={panelId}
        aria-label={open ? 'Close WhatsApp chat' : 'Chat with us on WhatsApp'}
        onClick={() => setOpen((v) => !v)}
      >
        <span className="wa-fab__icon" aria-hidden="true"><WhatsAppIcon /></span>
        <span className="wa-fab__label">WhatsApp</span>
      </button>
    </div>
  )
}

export function ContactDock() {
  const { pathname } = useLocation()
  const onEnquiry = pathname.startsWith('/enquiry')
  /* No floating quote bar where it would only sit over reading: the enquiry
     itself, and the privacy notice. */
  const noBar = onEnquiry || pathname === '/privacy'
  const [category, setCategory] = React.useState('')
  const [hasAction, setHasAction] = React.useState(false)
  React.useEffect(() => {
    const products = document.querySelector('#products')
    setCategory('')
    setHasAction(false)
    let visible = false
    const sync = () => setCategory(products && visible ? products.querySelector('.vat__tab[aria-expanded="true"]')?.id.slice(4) ?? '' : '')
    const actions = new Set<Element>()
    const observer = new IntersectionObserver(entries => {
      for (const e of entries) {
        if (products && e.target === products) visible = e.isIntersecting
        else if (e.isIntersecting) actions.add(e.target)
        else actions.delete(e.target)
      }
      sync()
      setHasAction(actions.size > 0)
    })
    document.querySelectorAll('#products, .hero__actions .btn, .vat__cta, .craft, .shade-card, .buyer-faq').forEach(el => observer.observe(el))
    const changes = products ? new MutationObserver(sync) : null
    if (products && changes) changes.observe(products, { subtree: true, attributes: true, attributeFilter: ['aria-expanded'] })
    return () => { observer.disconnect(); changes?.disconnect() }
  }, [pathname])
  const [shown, setShown] = React.useState(false)

  React.useEffect(() => {
    if (noBar) { setShown(false); return }
    const update = () => {
      /* Rise once the visitor is past the first screen, and step aside at the
         footer, which has its own CTA. */
      const footer = document.querySelector('.footer')
      const atFooter = footer ? footer.getBoundingClientRect().top < innerHeight : false
      setShown(scrollY > innerHeight * 0.7 && !atFooter)
    }
    update()
    addEventListener('scroll', update, { passive: true })
    addEventListener('resize', update)
    return () => {
      removeEventListener('scroll', update)
      removeEventListener('resize', update)
    }
  }, [noBar, pathname])

  return (
    <>
      {!noBar && (
        <div className="quote-bar" data-shown={shown && !hasAction} aria-hidden={!shown || hasAction}>
          <Link to={quoteHrefForCategory(category)} className="btn btn--cta" tabIndex={shown && !hasAction ? undefined : -1}>
            {CTA.label} <Arrow />
          </Link>
        </div>
      )}
      {/* The enquiry pages link WhatsApp beside the form; a floating button
          there would sit on the form's own Continue. */}
      {BUSINESS.whatsapp && !onEnquiry && <WhatsAppChat />}
    </>
  )
}
