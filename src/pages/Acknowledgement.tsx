import React from 'react'
import { Link } from 'react-router-dom'
import { readReceipt, useEnquiryDraft } from '../components/EnquiryForm'
import { CTA, ENQUIRY_FIELDS, getCategory, whatsappLink } from '../content'
import { WhatsAppIcon } from '../components/ContactDock'
import { enquiryContact } from '../components/enquiry-config'
import { Arrow } from '../components/Nav'

export default function Acknowledgement() {
  const [receipt] = React.useState(readReceipt)
  /* In memory only: present straight after sending, gone after a reload. */
  const { sent } = useEnquiryDraft()
  const role = ENQUIRY_FIELDS.role.options.find((option) => option.value === receipt?.role)
  const isWhatsApp = receipt?.channel === 'whatsapp'
  const categories = receipt?.subjects.map(id => getCategory(id).label).join(', ')
  const wa = sent?.whatsapp ?? whatsappLink(categories?.replaceAll('&', 'and').toLowerCase())

  return (
    <section className="ack">
      <div className="shell ack__inner" style={{ gridTemplateColumns: '1fr' }}>
        <div className="ack__text">
          {receipt ? (
            <>
              <h1 className="ack__title">{isWhatsApp ? 'Your WhatsApp draft' : 'Thank you, your enquiry was submitted'}</h1>
              <div className="ack__notice">
                {isWhatsApp ? (
                  sent?.whatsapp ? (
                    <>Press <strong>Send</strong> in WhatsApp to share your enquiry. If WhatsApp didn’t open, use the button below.</>
                  ) : (
                    <>If you already pressed Send in WhatsApp, there’s nothing more to do. Otherwise, check your chat or start a new message below. Your answers aren’t saved after a reload.</>
                  )
                ) : sent ? (
                  <>
                    Our team will review your enquiry and reply to <strong>{sent.email}</strong>. If that address is incorrect,
                    or you do not hear back, write to{' '}<a href={`mailto:${enquiryContact}`}>{enquiryContact}</a>.
                  </>
                ) : (
                  <>
                    Our team will review your enquiry and reply by email. If you do not hear back, write to{' '}
                    <a href={`mailto:${enquiryContact}`}>{enquiryContact}</a>.
                  </>
                )}
              </div>
              <dl className="ack__receipt">
                {sent && <div><dt>You asked for</dt><dd className="ack__asked">{sent.requirement}</dd></div>}
                <div><dt>{receipt.subjects.length > 1 ? 'Categories' : 'Category'}</dt><dd>{categories}</dd></div>
                <div><dt>You are</dt><dd>{role?.label ?? receipt.role}</dd></div>
                <div><dt>{isWhatsApp ? 'Prepared' : 'Submitted'}</dt><dd>{new Date(receipt.at).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' })}</dd></div>
              </dl>
            </>
          ) : (
            <>
              <h1 className="ack__title">No enquiry recorded in this tab</h1>
              <p className="ack__no-receipt">Tell us your requirement to get a free sourcing quote.</p>
            </>
          )}
          <div className="ack__actions">
            <Link to={receipt ? '/' : '/enquiry'} className="btn">
              {receipt ? 'Back to the home page' : CTA.label}<Arrow />
            </Link>
            {receipt && wa && (
              <a href={wa} className="btn btn--wa" target="_blank" rel="noopener noreferrer">
                <WhatsAppIcon />
                {isWhatsApp ? 'Open WhatsApp' : sent?.whatsapp ? 'Forward your answers on WhatsApp' : 'Follow up on WhatsApp'}
              </a>
            )}
          </div>
        </div>
      </div>
    </section>
  )
}
