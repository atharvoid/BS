import React from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { BriefSummary, EnquiryForm, useEnquiryDraft } from '../components/EnquiryForm'
import { WhatsAppIcon, useWhatsAppLink } from '../components/ContactDock'
import { BUSINESS, CATEGORIES, CTA, type CategoryId } from '../content'
import { MAX_CATEGORIES } from '../enquiry-options'

export default function Enquiry() {
  const [params] = useSearchParams()
  const { setDraft, setViaWhatsApp } = useEnquiryDraft()
  /* A link from a category ("Get a quote" on a dye vat) opens with that
     category already ticked; a plain link opens with nothing chosen. */
  const linked = params.get('category')
  const wa = useWhatsAppLink()

  /* Arrived from the WhatsApp button: the last step sends on WhatsApp. */
  React.useEffect(() => {
    if (params.get('via') === 'whatsapp') setViaWhatsApp(true)
  }, [params, setViaWhatsApp])

  React.useEffect(() => {
    if (!CATEGORIES.some((item) => item.id === linked)) return
    const id = linked as CategoryId
    setDraft((current) => current.subjects.includes(id)
      ? current
      : { ...current, subjects: [id, ...current.subjects].slice(0, MAX_CATEGORIES) })
  }, [linked, setDraft])


  return (
    <>
      <section className="enquiry-hero">
        <div className="shell">
          <h1 className="enquiry-hero__title">{CTA.label}</h1>
          <p className="enquiry-hero__lede">Tap through a few quick choices. It takes about a minute.</p>
        </div>
      </section>
      <section className="enquiry-body">
        <div className="shell">
          <div className="enquiry-body__grid">
            <div className="enquiry-body__form">
              <EnquiryForm chooseCategory />
            </div>
            <aside className="enquiry-body__side" aria-label="About this enquiry">
              <BriefSummary />
              <div className="side-card">
                <h2 className="side-card__title">What happens next</h2>
                <ol className="side-steps">
                  <li><span>1</span>A person reads your requirement.</li>
                  <li><span>2</span>We reply by email to discuss details and anything missing.</li>
                  <li><span>3</span>Availability, samples and terms are agreed case by case, in writing.</li>
                </ol>
                <div className="side-card__alt">
                  <p className="side-card__label">{wa ? 'Prefer email or WhatsApp?' : 'Prefer email?'}</p>
                  <ul className="side-card__contact">
                    <li>
                      <a href={`mailto:${BUSINESS.email}`} className="side-card__mail">
                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true"><rect x="3" y="5" width="18" height="14" rx="2" /><path d="m3.5 6.5 8.5 6.5 8.5-6.5" /></svg>
                        <span>{BUSINESS.email}</span>
                      </a>
                    </li>
                    {wa && (
                      <li>
                        <a href={wa} className="wa-link" target="_blank" rel="noopener noreferrer"><WhatsAppIcon /><span>Chat on WhatsApp</span></a>
                      </li>
                    )}
                  </ul>
                </div>
                <Link to="/privacy" className="tlink">How we handle your details</Link>
              </div>
            </aside>
          </div>
        </div>
      </section>
    </>
  )
}
