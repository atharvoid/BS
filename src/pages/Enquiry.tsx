import { ContactLinks } from '../components/ContactLinks'
import React from 'react'
import { Link, useLocation, useSearchParams } from 'react-router-dom'
import { BriefSummary, EnquiryForm, useEnquiryDraft } from '../components/EnquiryForm'
import { resetDraftForCategory } from '../components/enquiry-logic'
import { useWhatsAppLink } from '../components/ContactDock'
import { CATEGORIES, CTA } from '../content'

export default function Enquiry() {
  const [params] = useSearchParams()
  const location = useLocation()
  const { setDraft } = useEnquiryDraft()
  /* A link from a category ("Get a quote" on a dye vat) opens with that
     category already ticked; a plain link opens with nothing chosen. */
  const linked = params.get('category')
  const wa = useWhatsAppLink()
  const viaWhatsApp = !!wa && params.get('via') === 'whatsapp'

  React.useEffect(() => {
    if (!CATEGORIES.some((item) => item.id === linked)) return
    setDraft((current) => resetDraftForCategory(current, linked))
  }, [linked, location.key, setDraft])

  return (
    <>
      <section className="enquiry-hero">
        <div className="shell">
          <h1 className="enquiry-hero__title">{CTA.label}</h1>
          <p className="enquiry-hero__lede">Tell us what you need or supply. We’ll tailor the questions to your enquiry.</p>
        </div>
      </section>
      <section className="enquiry-body">
        <div className="shell">
          <div className="enquiry-body__grid">
            <div className="enquiry-body__form">
              <EnquiryForm key={linked} chooseCategory viaWhatsApp={viaWhatsApp} />
            </div>
            <aside className="enquiry-body__side" aria-label="About this enquiry">
              <BriefSummary />
              <div className="side-card">
                <h2 className="side-card__title">What happens next</h2>
                <ol className="side-steps">
                  <li><span>1</span>Our team reviews your enquiry.</li>
                  <li><span>2</span>We contact you to discuss specifications, quantities and timing.</li>
                  <li><span>3</span>We confirm availability, sample arrangements and agreed terms in writing.</li>
                </ol>
                <div className="side-card__alt">
                  <p className="side-card__label">{wa ? 'Prefer email or WhatsApp?' : 'Prefer email?'}</p>
                  <ContactLinks />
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
