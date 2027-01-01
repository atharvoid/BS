import { BUSINESS } from './content.ts'

export const SECTIONS = [
  {
    id: 'collected',
    t: 'What information is collected',
    d: [
      'The enquiry form is a set of steps, most of them answered by picking from a list. It records: the product categories you choose (up to three), which description fits you (overseas buyer, buyer in India, or Indian supplier), your answers to the follow-up questions for those categories (for example the products, quantity and timeline you have in mind), the destination or the city you are based in, and anything you type after choosing “Other”.',
      'You then give your name and email address. You can also provide a phone number, company, quantity and units, specifications, a reference link and a note. The phone number is used only to contact you about the enquiry. Attachments are not accepted, so no documents are collected through the form.',
    ],
  },
  {
    id: 'why',
    t: 'How it is processed',
    d: [
      'Enquiry information is used to assess and respond to the business enquiry. That is its purpose. It is not used for advertising, and it is not sold.',
      'When you choose Send enquiry, your details go to Web3Forms, which processes form submissions on behalf of this site and may retain them under its own privacy policy. Correspondence is kept in the business inbox, and private exports may be retained for records.',
    ],
  },
  {
    id: 'services',
    t: 'Place search and WhatsApp',
    d: [
      'The location step suggests places as you type. To do that, the text you type in that box (at least two characters) is sent to Photon (photon.komoot.io), a place search service built on OpenStreetMap data, which returns matching city and country names. Nothing else from the form is sent to it. If the service does not answer, the text you typed is kept as it is.',
      `When you choose WhatsApp, the site passes a draft message to WhatsApp for the business number (${BUSINESS.whatsappDisplay}). The draft includes your answers and contact details if you filled in the form. We receive the message only when you press Send in WhatsApp. Opening a draft does not send an email. WhatsApp handles this information under its own privacy policy.`,
    ],
  },
  {
    id: 'storage',
    t: 'What is kept in your browser',
    d: [
      'The site does not save form entries in browser storage. Nothing you type into the enquiry is written to localStorage or cookies.',
      'When the email service accepts an enquiry or you prepare a WhatsApp draft, the site keeps the categories, visitor type, contact method and time in sessionStorage to display your enquiry status. It is cleared when the browser session ends, and it can be removed by closing the tab.',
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
