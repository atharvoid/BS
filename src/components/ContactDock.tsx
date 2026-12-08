import React from 'react'
import { Link, useLocation } from 'react-router-dom'
import { CTA, getCategory, whatsappLink } from '../content'
import { Arrow } from './Nav'

/* Two things that follow the visitor down every page:
   - the WhatsApp button (only once a number is set in content.ts), whose
     opening line names the category of the page it was pressed on;
   - on a phone, a slim quote bar that rises once the page's own hero CTA has
     scrolled out of view. Not on the enquiry pages: the form is the CTA there. */

export function WhatsAppIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M12 2.2a9.7 9.7 0 0 0-8.4 14.6L2.2 21.8l5.1-1.3A9.7 9.7 0 1 0 12 2.2Zm0 17.7a8 8 0 0 1-4.1-1.1l-.3-.2-3 .8.8-2.9-.2-.3A8 8 0 1 1 12 19.9Zm4.4-6c-.2-.1-1.4-.7-1.7-.8-.2-.1-.4-.1-.5.1l-.8 1c-.1.2-.3.2-.5.1a6.6 6.6 0 0 1-3.3-2.9c-.2-.4.2-.4.7-1.3.1-.2 0-.3 0-.4l-.8-1.8c-.2-.5-.4-.4-.5-.4h-.5a.9.9 0 0 0-.7.3 2.8 2.8 0 0 0-.9 2.1 4.9 4.9 0 0 0 1 2.6 11.2 11.2 0 0 0 4.3 3.8c1.6.7 2.2.7 3 .6a2.6 2.6 0 0 0 1.7-1.2 2.1 2.1 0 0 0 .2-1.2c-.1-.1-.2-.2-.4-.3Z" />
    </svg>
  )
}

/** The category a page is about, in words that fit "sourcing help with …". */
function usePageTopic() {
  const { pathname, search } = useLocation()
  if (pathname === '/textiles') return 'textiles and fabrics'
  if (pathname === '/enquiry') {
    const id = new URLSearchParams(search).get('category')
    if (id) return getCategory(id).label.replace('&', 'and').toLowerCase()
  }
  return undefined
}

export function useWhatsAppLink() {
  return whatsappLink(usePageTopic())
}

export function ContactDock() {
  const { pathname } = useLocation()
  const wa = useWhatsAppLink()
  const onEnquiry = pathname.startsWith('/enquiry')
  const [shown, setShown] = React.useState(false)

  React.useEffect(() => {
    if (onEnquiry) { setShown(false); return }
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
  }, [onEnquiry, pathname])

  return (
    <>
      {!onEnquiry && (
        <div className="quote-bar" data-shown={shown} aria-hidden={!shown}>
          <Link to="/enquiry" className="btn btn--cta" tabIndex={shown ? undefined : -1}>
            {CTA.label} <Arrow />
          </Link>
        </div>
      )}
      {wa && (
        <a className="wa-fab" href={wa} target="_blank" rel="noopener noreferrer" aria-label="Chat with us on WhatsApp (opens WhatsApp)">
          <WhatsAppIcon />
          <span className="wa-fab__label">WhatsApp</span>
        </a>
      )}
    </>
  )
}
