import { BUSINESS } from '../content'
import { WhatsAppIcon, useWhatsAppLink } from './ContactDock'

/* Email and WhatsApp as two matching rows, icon then text, one under the
   other. Used by the enquiry side card and the footer, so the two cannot
   drift apart (the footer once set them side by side as bare inline links). */
export function ContactLinks({ className = '' }: { className?: string }) {
  const wa = useWhatsAppLink()
  return (
    <ul className={`contact-links ${className}`.trim()}>
      <li>
        <a href={`mailto:${BUSINESS.email}`} className="contact-links__mail">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true"><rect x="3" y="5" width="18" height="14" rx="2" /><path d="m3.5 6.5 8.5 6.5 8.5-6.5" /></svg>
          <span>{BUSINESS.email}</span>
        </a>
      </li>
      {wa && (
        <li>
          <a href={wa} className="wa-link" target="_blank" rel="noopener noreferrer"><WhatsAppIcon /><span>WhatsApp</span></a>
        </li>
      )}
    </ul>
  )
}
