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
  const wa = whatsappLink(receipt ? getCategory(receipt.subject).label.replace('&', 'and').toLowerCase() : undefined)

  return (
    <section className="ack">
      <div className="shell ack__inner" style={{ gridTemplateColumns: '1fr' }}>
        <div className="ack__text">
          {receipt ? (
            <>
              <h1 className="ack__title">Thank you, your enquiry is with us</h1>
              <div className="ack__notice">
                {sent?.channel === 'whatsapp' ? (
                  <>
                    WhatsApp opened with your answers written out. Press send there and it reaches us. If it did not
                    open, use the button below.
                  </>
                ) : sent ? (
                  <>
                    A person will read it and reply to <strong>{sent.email}</strong>. If that address is wrong,
                    or you do not hear back, write to{' '}<a href={`mailto:${enquiryContact}`}>{enquiryContact}</a>.
                  </>
                ) : (
                  <>
                    A person will read it and reply by email. If you do not hear back, write to{' '}
                    <a href={`mailto:${enquiryContact}`}>{enquiryContact}</a>.
                  </>
                )}
              </div>
              <dl className="ack__receipt">
                {sent && <div><dt>You asked for</dt><dd className="ack__asked">{sent.requirement}</dd></div>}
                <div><dt>Category</dt><dd>{getCategory(receipt.subject).label}</dd></div>
                <div><dt>You are</dt><dd>{role?.label ?? receipt.role}</dd></div>
                <div><dt>Submitted</dt><dd>{new Date(receipt.at).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' })}</dd></div>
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
            {receipt && (sent?.whatsapp ?? wa) && (
              /* The whole brief, ready to send to the business number. */
              <a href={sent?.whatsapp ?? wa ?? undefined} className="btn btn--wa" target="_blank" rel="noopener noreferrer">
                <WhatsAppIcon />
                {sent?.channel === 'whatsapp' ? 'Open WhatsApp again' : sent?.whatsapp ? 'Forward your answers on WhatsApp' : 'Follow up on WhatsApp'}
              </a>
            )}
          </div>
        </div>
      </div>
    </section>
  )
}
