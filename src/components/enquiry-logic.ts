import { BUSINESS, CATEGORIES, ENQUIRY_FIELDS, getCategory, type CategoryId } from '../content.ts'
import { locationQuestion, questionsFor, type Question, type RoleId } from '../enquiry-options.ts'

export type EnquirySubject = CategoryId

export type EnquiryDraft = {
  /** One to three categories, the first being the main one. */
  subjects: EnquirySubject[]
  role: RoleId | ''
  /** Chosen options per question id. */
  answers: Record<string, string[]>
  /** The text typed after picking "Other", per question id. */
  other: Record<string, string>
  location: string
  quick: boolean
  specs: string
  company: string
  amount: string
  reference: string
  note: string
  name: string
  email: string
  phone: string
}

export const EMPTY: EnquiryDraft = {
  subjects: [],
  role: '',
  answers: {},
  other: {},
  location: '',
  quick: false,
  specs: '',
  company: '',
  amount: '',
  reference: '',
  note: '',
  name: '',
  email: '',
  phone: '',
}

export const OTHER = 'Other'
export const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/
export const REFERENCE_URL_PATTERN = /^https?:\/\/[^\s/]+(?:\/[^\s]*)?$/i

export type Errors = Record<string, string | undefined>
export type BriefItem = { step: string; label: string; value: string }

const ROLE_LABEL = Object.fromEntries(
  ENQUIRY_FIELDS.role.options.map((o) => [o.value, o.label]),
) as Record<string, string>

export const categoryLabels = (d: EnquiryDraft) => d.subjects.map((id) => getCategory(id).label).join(', ')

/** The answers to a question that still fit it (a category or role change can
 *  leave old picks behind; they are ignored rather than deleted). */
export function picks(d: EnquiryDraft, q: Question) {
  return (d.answers[q.id] ?? []).filter((v) => q.options.includes(v) || (q.other && v === OTHER))
}

/** One answer in words: the picks, with "Other" replaced by what was typed. */
function answerText(d: EnquiryDraft, q: Question) {
  return picks(d, q)
    .map((v) => (v === OTHER ? d.other[q.id]?.trim() || OTHER : v))
    .join(', ')
}

/** The whole enquiry, in form order, each row tied to the step that asks it.
 *  Used for the side summary, the review step, the email and the WhatsApp
 *  message, so they never disagree. */
export function briefItems(d: EnquiryDraft): BriefItem[] {
  const items: BriefItem[] = []
  if (d.subjects.length) items.push({ step: 'subject', label: d.subjects.length > 1 ? 'Categories' : 'Category', value: categoryLabels(d) })
  if (d.role) items.push({ step: 'role', label: 'I am', value: ROLE_LABEL[d.role] ?? d.role })
  for (const q of d.quick ? [] : questionsFor(d.subjects, d.role, d.answers.products ?? [])) {
    const text = answerText(d, q)
    if (text) items.push({ step: q.id, label: q.short, value: text })
  }
  if (d.role && d.location.trim()) items.push({ step: 'location', label: locationQuestion(d.role).short, value: d.location.trim() })
  if (d.amount.trim()) items.push({ step: 'location', label: 'Quantity and units', value: d.amount.trim() })
  if (d.specs.trim()) items.push({ step: 'location', label: 'Specifications', value: d.specs.trim() })
  if (d.reference.trim()) items.push({ step: 'location', label: 'Reference', value: d.reference.trim() })
  if (d.company.trim()) items.push({ step: 'contact', label: 'Company', value: d.company.trim() })
  if (d.note.trim()) items.push({ step: 'contact', label: 'Note', value: d.note.trim() })
  return items
}

export function briefRows(d: EnquiryDraft): [string, string][] {
  return briefItems(d).map((item) => [item.label, item.value])
}

export function whatsappText(d: EnquiryDraft) {
  return [
    `New enquiry for ${BUSINESS.name}`,
    '',
    ...briefRows(d).map(([label, value]) => `*${label}:* ${value}`),
    '',
    `*Name:* ${d.name.trim()}`,
    `*Email:* ${d.email.trim()}`,
    ...(d.phone.trim() ? [`*Phone:* ${d.phone.trim()}`] : []),
  ].join('\n')
}

export function emailPayload(d: EnquiryDraft, accessKey: string): Record<string, string> {
  const rows = briefRows(d)
  const payload: Record<string, string> = {
    access_key: accessKey,
    subject: `[${BUSINESS.name}] ${categoryLabels(d)} enquiry: ${ROLE_LABEL[d.role] ?? d.role}`,
    from_name: BUSINESS.name,
    replyto: d.email.trim(),
    'Visitor type': ROLE_LABEL[d.role] ?? d.role,
    message: rows.map(([label, value]) => `${label}: ${value}`).join('\n'),
    'Destination or business location': d.location.trim(),
    name: d.name.trim(),
    email: d.email.trim(),
    ...(d.phone.trim() ? { Phone: d.phone.trim() } : {}),
    'Enquiry subject': categoryLabels(d),
  }
  for (const [label, value] of rows) if (!(label in payload)) payload[label] = value
  return payload
}

export function locationErrors(d: EnquiryDraft): Errors {
  const e: Errors = {}
  if (d.location.trim().length < 2) e.location = 'Pick a place from the list, or type a city or country.'
  if (d.quick && d.specs.trim().length < 3) e.specs = 'Describe the product you need or supply.'
  if (d.reference.trim() && !REFERENCE_URL_PATTERN.test(d.reference.trim()))
    e.reference = 'Enter a full link starting with https:// or http://.'
  return e
}

export function contactErrors(d: EnquiryDraft): Errors {
  const e: Errors = {}
  if (d.name.trim().length < 2) e.name = 'Please add your name.'
  if (!EMAIL_PATTERN.test(d.email.trim())) e.email = 'Please check the email address. That is where the reply goes.'
  // At least 7 digits; digits, spaces, + ( ) . - only; starts with + or a digit.
  if (d.phone.trim() && ((d.phone.match(/\d/g) ?? []).length < 7 || !/^[+\d][\d\s().-]{5,24}$/.test(d.phone.trim())))
    e.phone = 'Please add a phone number with its country code, for example +91 98765 43210.'
  if (d.note.length > 1000) e.note = 'Please keep the note under 1,000 characters.'
  return e
}

/** Reset draft to a single deep-linked category whenever the linked category is valid
 *  and the draft does not already contain that category alone. */
export function resetDraftForCategory(current: EnquiryDraft, linked: string | null): EnquiryDraft {
  if (!CATEGORIES.some((item) => item.id === linked)) return current
  const id = linked as CategoryId
  if (current.subjects.length === 1 && current.subjects[0] === id) return current
  return { ...EMPTY, subjects: [id] }
}

/** Build the floating mobile quote CTA href carrying the active product category if valid. */
export function quoteHrefForCategory(category: string): string {
  return category ? `/enquiry?category=${category}` : '/enquiry'
}
