import { Link } from 'react-router-dom'
import { useCompactLayout } from '../components/useCompactLayout'
import { BUSINESS } from '../content'

const SECTIONS = [
  {
    id: 'collected',
    t: 'What information is collected',
    d: [
      'The enquiry form is a set of steps, most of them answered by picking from a list. It records: the product categories you choose (up to three), which description fits you (overseas buyer, buyer in India, or Indian supplier), your answers to the follow-up questions for those categories (for example the products, quantity, timeline, documents or certificates you have in mind), the destination or the city you are based in, and anything you type after choosing “Other”.',
      'You then give your name, your email address and your phone number, and you may add an optional note. The phone number is used only to contact you about the enquiry. Attachments are not accepted, so no documents are collected through the form.',
    ],
  },
  {
    id: 'why',
    t: 'How it is processed',
    d: [
      'Enquiry information is used to assess and respond to the business enquiry. That is its purpose. It is not used for advertising, and it is not sold.',
      'When you send the enquiry, it goes to Web3Forms, which processes form submissions on behalf of this site and may retain them under its own privacy policy. Correspondence is kept in the business inbox, and private exports may be retained for records.',
    ],
  },
  {
    id: 'services',
    t: 'Place search and WhatsApp',
    d: [
      'The location step suggests places as you type. To do that, the text you type in that box (at least two characters) is sent to Photon (photon.komoot.io), a place search service built on OpenStreetMap data, which returns matching city and country names. Nothing else from the form is sent to it. If the service does not answer, the text you typed is kept as it is.',
      `Sending the enquiry also opens WhatsApp with the same enquiry written out, ready for you to send to the business number (${BUSINESS.whatsappDisplay}). Nothing is sent on WhatsApp until you press send there. The WhatsApp button on the site works the same way: it only opens a chat with a suggested first message. Messages you send on WhatsApp are handled by WhatsApp under its own privacy policy, and the business receives them on that number.`,
    ],
  },
  {
    id: 'storage',
    t: 'What is kept in your browser',
    d: [
      'The site does not save form entries in browser storage. Nothing you type into the enquiry is written to localStorage or cookies.',
      'After a submission is accepted, a small receipt (the enquiry subject, the visitor type and the time) is held in sessionStorage so the acknowledgement page can show what was handed over. It is cleared when the browser session ends, and it can be removed by closing the tab.',
      'If browser storage is unavailable, the current page keeps that receipt in memory instead. This fallback is lost when the page is reloaded or closed.',
    ],
  },
  {
    id: 'care',
    t: 'What not to send',
    d: [
      'Please share relevant business information only. Do not send passwords, payment details, or sensitive personal documents through the enquiry form.',
    ],
  },
  {
    id: 'rights',
    t: 'Corrections and questions',
    d: [
      'To request a correction to enquiry information, or to ask a question about how it is handled, write to the address below. Include enough detail to identify the enquiry: the email address it was sent from and roughly when.',
    ],
  },
]

export default function Privacy() {
  const compact = useCompactLayout()

  return (
    <>
      <section className="page-hero page-hero--plain">
        <div className="shell page-hero__inner">
          <h1 className="page-hero__title">Privacy</h1>
          <p className="page-hero__lede">
            How the details you send through the enquiry form are used. There are no accounts or
            payments on this website.
          </p>
        </div>
      </section>

      <section className="privacy">
        <div className="shell">
          <div className="privacy__grid">
            <details className="privacy__toc reveal" open={!compact}>
              <summary>On this page</summary>
              <nav aria-label="On this page">
                <ul>
                  {SECTIONS.map(section => (
                    <li key={section.id}><Link to={`/privacy#${section.id}`}>{section.t}</Link></li>
                  ))}
                  <li><Link to="/privacy#contact">Contact</Link></li>
                </ul>
              </nav>
            </details>

            <div className="privacy__body">
              {SECTIONS.map((s, i) => (
                <article key={s.id} id={s.id} className="privacy__section reveal" style={{ ['--reveal-delay' as string]: `${i * 50}ms` }}>
                  <h2>
                    <span className="privacy__num">{String(i + 1).padStart(2, '0')}</span>
                    {s.t}
                  </h2>
                  {s.d.map((p) => (
                    <p key={p}>{p}</p>
                  ))}
                </article>
              ))}

              <article id="contact" className="privacy__section privacy__section--contact reveal">
                <h2>
                  <span className="privacy__num">{String(SECTIONS.length + 1).padStart(2, '0')}</span>
                  Contact
                </h2>
                <p>Write to the business directly for anything relating to an enquiry:</p>
                <a href={`mailto:${BUSINESS.email}`} className="privacy__mail">
                  {BUSINESS.email}
                </a>
                <p className="small">
                  This notice describes current practice for this site. Where a third-party processor
                  is involved, its own privacy policy also applies to the data it handles.
                </p>
              </article>

              <div className="privacy__foot reveal">
                <Link to="/enquiry" className="tlink">
                  Return to the enquiry
                </Link>
                <Link to="/" className="tlink">
                  Back to the overview
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>
    </>
  )
}
