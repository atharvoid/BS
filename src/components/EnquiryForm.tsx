import { createReceiptStore } from './receipt-store'
import { enquiryAccessKey, enquiryContact } from './enquiry-config'
import React from 'react'
import { useNavigate } from 'react-router-dom'
import { BUSINESS, CATEGORIES, ENQUIRY_FIELDS, getCategory, whatsappTextLink, type CategoryId } from '../content'
import { MAX_CATEGORIES, locationQuestion, questionsFor, type Question, type RoleId } from '../enquiry-options'
import { PlaceSearch } from './PlaceSearch'
import { CategoryTag } from './CategoryTag'
import { WhatsAppIcon } from './WhatsAppIcon'

const ENDPOINT = 'https://api.web3forms.com/submit'
const UNCONFIRMED = 'We couldn’t confirm your submission. Check before sending it again.'
const REJECTED = 'The enquiry service could not accept your request. Please try again later.'
const OTHER = 'Other'
/** Pause between picking a single answer and moving on: long enough to see
 *  the tick land, short enough to feel immediate. */
const AUTO_NEXT_MS = 320

type SubmissionResponse = { success?: boolean; message?: unknown; body?: { message?: unknown } }

function rejectionMessage(status: number, data: SubmissionResponse | null) {
  if (status === 429) return 'Too many requests. Please wait before trying again.'
  const message = [data?.message, data?.body?.message]
    .filter((value): value is string => typeof value === 'string')
    .join(' ')
  const local = ['localhost', '127.0.0.1', '[::1]'].includes(window.location.hostname)
  if (!local) return REJECTED

  // Report known causes without exposing provider messages or echoed form data.
  if (/captcha|turnstile/i.test(message))
    return 'Web3Forms rejected the security check. Check the form’s required CAPTCHA setting in the dashboard.'
  if (/access[_ -]?key|form id/i.test(message))
    return 'The Web3Forms access key was rejected. Check the key and rebuild the preview.'
  return `${REJECTED} (Web3Forms HTTP ${status})`
}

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
  quick: false, specs: '', company: '', amount: '', reference: '',
  note: '',
  name: '',
  email: '',
  phone: '',
}

/** What the acknowledgement page echoes back after a send: the reply address
 *  and the brief. Held in memory only (gone on reload), never written to
 *  storage, so form entries are still not persisted. */
export type SentEcho = {
  email: string
  requirement: string
  /** wa.me link carrying the whole enquiry, for forwarding it on WhatsApp. */
  whatsapp: string | null
}

type EnquiryContextValue = {
  draft: EnquiryDraft
  setDraft: React.Dispatch<React.SetStateAction<EnquiryDraft>>
  sending: boolean
  setSending: React.Dispatch<React.SetStateAction<boolean>>
  sent: SentEcho | null
  setSent: React.Dispatch<React.SetStateAction<SentEcho | null>>
}

const EnquiryContext = React.createContext<EnquiryContextValue | null>(null)

export function EnquiryProvider({ children }: { children: React.ReactNode }) {
  const [draft, setDraft] = React.useState<EnquiryDraft>(EMPTY)
  const [sending, setSending] = React.useState(false)
  const [sent, setSent] = React.useState<SentEcho | null>(null)
  return (
    <EnquiryContext.Provider value={{ draft, setDraft, sending, setSending, sent, setSent }}>
      {children}
    </EnquiryContext.Provider>
  )
}

export function useEnquiryDraft() {
  const context = React.useContext(EnquiryContext)
  if (!context) throw new Error('EnquiryProvider is required')
  return context
}

type Errors = Record<string, string | undefined>

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/

const STORE_KEY = 'bs.enquiry.receipt'

// Keep the channel on reload. A WhatsApp draft is never proof of delivery.
type Receipt = { channel: 'email' | 'whatsapp'; subjects: EnquirySubject[]; role: string; at: string }
const receiptStore = createReceiptStore<Receipt>(STORE_KEY, () => sessionStorage, (raw) => {
  if (!raw || typeof raw !== 'object') return null
  const { channel, subjects, role, at } = raw as Partial<Receipt>
  if ((channel !== 'email' && channel !== 'whatsapp') ||
      !Array.isArray(subjects) || !subjects.length || subjects.length > MAX_CATEGORIES ||
      !subjects.every(id => CATEGORIES.some(category => category.id === id)) ||
      typeof role !== 'string' || !ENQUIRY_FIELDS.role.options.some(option => option.value === role) ||
      typeof at !== 'string' || !Number.isFinite(Date.parse(at))) return null
  return { channel, subjects, role, at }
})
export const readReceipt = receiptStore.read
const writeReceipt = receiptStore.write

const ROLE_LABEL = Object.fromEntries(
  ENQUIRY_FIELDS.role.options.map((o) => [o.value, o.label]),
) as Record<string, string>

/** The answers to a question that still fit it (a category or role change can
 *  leave old picks behind; they are ignored rather than deleted). */
function picks(d: EnquiryDraft, q: Question) {
  return (d.answers[q.id] ?? []).filter((v) => q.options.includes(v) || (q.other && v === OTHER))
}

/** One answer in words: the picks, with "Other" replaced by what was typed. */
function answerText(d: EnquiryDraft, q: Question) {
  return picks(d, q)
    .map((v) => (v === OTHER ? d.other[q.id]?.trim() || OTHER : v))
    .join(', ')
}

type BriefItem = { step: string; label: string; value: string }

const categoryLabels = (d: EnquiryDraft) => d.subjects.map((id) => getCategory(id).label).join(', ')

/** The whole enquiry, in form order, each row tied to the step that asks it.
 *  Used for the side summary, the review step, the email and the WhatsApp
 *  message, so they never disagree. */
function briefItems(d: EnquiryDraft): BriefItem[] {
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

function whatsappText(d: EnquiryDraft) {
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

/* ---- Validation, per step ---------------------------------------------------- */

const subjectError = (d: EnquiryDraft) => (d.subjects.length ? undefined : 'Pick at least one to continue.')

const roleError = (d: EnquiryDraft) =>
  ENQUIRY_FIELDS.role.options.some((o) => o.value === d.role) ? undefined : 'Choose the one that fits you best.'

const questionError = (d: EnquiryDraft, q: Question) => {
  const chosen = picks(d, q)
  if (!chosen.length) return q.multi ? 'Pick at least one to continue.' : 'Pick one to continue.'
  if (chosen.includes(OTHER) && (d.other[q.id] ?? '').trim().length < 2) return 'Tell us what “Other” means.'
  return undefined
}

function contactErrors(d: EnquiryDraft): Errors {
  const e: Errors = {}
  if (d.name.trim().length < 2) e.name = 'Please add your name.'
  if (!EMAIL_PATTERN.test(d.email.trim())) e.email = 'Please check the email address. That is where the reply goes.'
  // At least 7 digits; digits, spaces, + ( ) . - only; starts with + or a digit.
  if (d.phone.trim() && ((d.phone.match(/\d/g) ?? []).length < 7 || !/^[+\d][\d\s().-]{5,24}$/.test(d.phone.trim())))
    e.phone = 'Please add a phone number with its country code, for example +91 98765 43210.'
  if (d.note.length > 1000) e.note = 'Please keep the note under 1,000 characters.'
  return e
}

/* ---- Small parts ----------------------------------------------------------- */

function Tick() {
  return (
    <span className="chip__tick" aria-hidden="true">
      <svg viewBox="0 0 12 12" fill="none"><path d="M2.5 6.2 5 8.6l4.6-5" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" /></svg>
    </span>
  )
}

/** The enquiry so far, for the side of the page. Read-only. */
export function BriefSummary() {
  const { draft } = useEnquiryDraft()
  const items = briefItems(draft)
  return (
    <div className="brief-summary" aria-live="polite">
      <p className="brief-summary__title">Your enquiry</p>
      {items.length ? (
        <dl>
          {items.map((item) => (
            <div key={item.label} className="brief-summary__row"><dt>{item.label}</dt><dd>{item.value}</dd></div>
          ))}
        </dl>
      ) : (
        <p className="brief-summary__empty">Your answers will collect here as you go.</p>
      )}
    </div>
  )
}

/* ---- The form ------------------------------------------------------------- */

type FormProps = {
  /** Ask for the category as the first step (the enquiry page). */
  chooseCategory?: boolean
  viaWhatsApp?: boolean
  /** A heading above the steps (the textiles page); the enquiry page has its own. */
  title?: string
  intro?: React.ReactNode
}

type Step = {
  id: string
  /** Short name for the step list ("Step 3 of 9 · Quantity"). */
  name: string
  title: string
  hint?: string
}

export function EnquiryForm({ chooseCategory = false, viaWhatsApp = false, title, intro }: FormProps) {
  const navigate = useNavigate()
  const { draft, setDraft, sending, setSending, setSent } = useEnquiryDraft()
  const [errors, setErrors] = React.useState<Errors>({})
  const [submitError, setSubmitError] = React.useState('')
  const [noteOpen, setNoteOpen] = React.useState(false)
  const [stepId, setStepId] = React.useState(chooseCategory ? 'subject' : 'role')
  const [direction, setDirection] = React.useState<'forward' | 'back'>('forward')
  const [autoNext, setAutoNext] = React.useState(0)
  /** Back from the review screen after an edit: straight back to review. */
  const [returnToReview, setReturnToReview] = React.useState(false)
  const request = React.useRef<AbortController | null>(null)
  const form = React.useRef<HTMLFormElement>(null)
  const heading = React.useRef<HTMLHeadingElement>(null)
  const moved = React.useRef(false)

  React.useEffect(() => () => {
    request.current?.abort()
    request.current = null
    setSending(false)
  }, [setSending])

  const questions = draft.quick ? [] : questionsFor(draft.subjects, draft.role, draft.answers.products ?? [])
  const place = locationQuestion(draft.role)

  const steps: Step[] = [
    ...(chooseCategory ? [{ id: 'subject', name: 'Category', title: 'What are you sourcing?', hint: `Pick up to ${MAX_CATEGORIES}. You can add detail later.` }] : []),
    { id: 'role', name: 'About you', title: ENQUIRY_FIELDS.role.label },
    ...questions.map((q) => ({ id: q.id, name: q.short, title: q.label, hint: q.hint })),
    ...(draft.role ? [
      { id: 'location', name: place.short, title: place.label, hint: place.hint },
      { id: 'contact', name: 'Your details', title: 'How should we reach you?', hint: 'We reply by email, and may call or message about the details.' },
      { id: 'review', name: 'Review', title: 'Check and send', hint: 'Tap Edit beside anything you want to change.' },
    ] : []),
  ]
  const index = Math.max(0, steps.findIndex((s) => s.id === stepId))
  const step = steps[index]
  const question = questions.find((q) => q.id === step.id)
  /** Until the role is chosen the total is not known; show the usual length. */
  const total = draft.role ? steps.length : steps.length + (draft.quick ? 3 : 8)

  const errorsFor = (id: string, d: EnquiryDraft): Errors => {
    if (id === 'subject') return { subject: subjectError(d) }
    if (id === 'role') return { role: roleError(d) }
    if (id === 'location' && d.quick && d.specs.trim().length < 3) return { specs: 'Describe the product you need or supply.' }
    if (id === 'location' && d.reference.trim() && !/^https?:\/\/[^\s/]+(?:\/[^\s]*)?$/i.test(d.reference.trim())) return { reference: 'Enter a full link starting with https:// or http://.' }
    if (id === 'location') return { location: d.location.trim().length < 2 ? 'Pick a place from the list, or type a city or country.' : undefined }
    if (id === 'contact') return contactErrors(d)
    const q = questionsFor(d.subjects, d.role, d.answers.products ?? []).find((item) => item.id === id)
    return q ? { [id]: questionError(d, q) } : {}
  }
  const clean = (e: Errors) => Object.fromEntries(Object.entries(e).filter(([, v]) => v)) as Errors

  const goTo = (id: string, dir: 'forward' | 'back') => {
    setDirection(dir)
    setErrors({})
    setSubmitError('')
    moved.current = true
    setStepId(id)
  }

  const next = () => {
    const found = clean(errorsFor(step.id, draft))
    if (Object.keys(found).length) {
      setErrors(found)
      focusFirstError(Object.keys(found)[0])
      return
    }
    if (returnToReview) {
      /* A changed category or role can bring new questions: walk through any
         that are still unanswered before going back to the review. */
      const gap = steps.slice(index + 1).find((s) => s.id !== 'review' && Object.keys(clean(errorsFor(s.id, draft))).length)
      if (gap) { goTo(gap.id, 'forward'); return }
      setReturnToReview(false)
      goTo('review', 'forward')
      return
    }
    const following = steps[index + 1]
    if (following) goTo(following.id, 'forward')
  }

  const back = () => {
    if (returnToReview) { setReturnToReview(false); goTo('review', 'back'); return }
    const previous = steps[index - 1]
    if (previous) goTo(previous.id, 'back')
  }

  /* Move on after a single answer is picked, once the new answer has rendered. */
  React.useEffect(() => {
    if (!autoNext) return
    const timer = window.setTimeout(next, AUTO_NEXT_MS)
    return () => window.clearTimeout(timer)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [autoNext])

  /* A new step: put focus on its question, and bring the card's top into view
     if it has scrolled off (a long list on a phone). Not on first load. */
  React.useEffect(() => {
    if (!moved.current) return
    heading.current?.focus({ preventScroll: true })
    const top = form.current?.getBoundingClientRect().top ?? 0
    if (top < 70) {
      const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches
      window.scrollBy({ top: top - 90, behavior: reduce ? 'instant' : 'smooth' })
    }
  }, [stepId])

  const clear = (key: string) => setErrors((prev) => (prev[key] ? { ...prev, [key]: undefined } : prev))

  const setText = (k: 'amount' | 'specs' | 'company' | 'reference' | 'location' | 'note' | 'name' | 'email' | 'phone') => (value: string) => {
    setDraft((d) => ({ ...d, [k]: value }))
    clear(k)
  }

  const pick = (q: Question, value: string) => {
    setDraft((d) => {
      const current = picks(d, q)
      let chosen: string[]
      if (!q.multi) chosen = [value]
      else if (current.includes(value)) chosen = current.filter((v) => v !== value)
      else if (q.exclusive && value === q.exclusive) chosen = [value]
      else chosen = [...current.filter((v) => v !== q.exclusive), value]
      return { ...d, answers: { ...d.answers, [q.id]: chosen } }
    })
    clear(q.id)
    if (!q.multi && value !== OTHER) setAutoNext((n) => n + 1)
  }

  const setOther = (id: string, text: string) => {
    setDraft((d) => ({ ...d, other: { ...d.other, [id]: text } }))
    clear(id)
  }

  const toggleSubject = (id: CategoryId) => {
    setDraft((d) => {
      if (d.subjects.includes(id)) return { ...d, subjects: d.subjects.filter((s) => s !== id) }
      if (d.subjects.length >= MAX_CATEGORIES) return d
      return { ...d, subjects: [...d.subjects, id] }
    })
    clear('subject')
  }

  const chooseRole = (role: RoleId) => {
    setDraft((d) => ({ ...d, role }))
    clear('role')
    setAutoNext((n) => n + 1)
  }

  const focusFirstError = (key: string) => {
    window.requestAnimationFrame(() => {
      const field = form.current?.querySelector<HTMLElement>(`[data-field="${key}"]`)
      const el = field?.querySelector<HTMLElement>('input:not([type="radio"]):not([type="checkbox"]), textarea') ?? field?.querySelector<HTMLElement>('input')
      el?.focus({ preventScroll: true })
      field?.scrollIntoView({ block: 'center', behavior: 'instant' })
    })
  }

  const edit = (id: string) => {
    setReturnToReview(true)
    goTo(id, 'back')
  }

  const submit = (e: React.FormEvent) => {
    e.preventDefault()
    // Enter in a text box on any step but the last means "Continue".
    if (step.id !== 'review') { next(); return }
    void send(viaWhatsApp ? 'whatsapp' : 'email')
  }

  const send = async (channel: 'email' | 'whatsapp') => {
    if (request.current || sending) return
    if (channel === 'email' && !enquiryAccessKey) return
    // Only an automated form-filler ticks the hidden trap box; send nothing.
    if (form.current?.querySelector<HTMLInputElement>('input[name="botcheck"]')?.checked) return
    setSubmitError('')
    // Every step once more, in order; any gap sends the visitor back to it.
    for (const s of steps) {
      if (s.id === 'review') continue
      const found = clean(errorsFor(s.id, draft))
      if (Object.keys(found).length) {
        goTo(s.id, 'back')
        setErrors(found)
        return
      }
    }

    const snapshot = { ...draft }
    const rows = briefRows(snapshot)
    const wa = whatsappTextLink(whatsappText(snapshot))
    const finish = () => {
      writeReceipt({ channel, subjects: snapshot.subjects, role: snapshot.role, at: new Date().toISOString() })
      setSent({ email: snapshot.email.trim(), requirement: rows.slice(2).map(([l, v]) => `${l}: ${v}`).join('\n'), whatsapp: wa })
      setDraft({ ...EMPTY, subjects: snapshot.subjects })
      navigate('/enquiry/acknowledgement')
    }

    if (channel === 'whatsapp') {
      if (!wa) return
      // A draft can be abandoned. Never email the buyer’s details in the background.
      window.open(wa, '_blank', 'noopener,noreferrer')
      finish()
      return
    }

    const controller = new AbortController()
    request.current = controller
    setSending(true)

    const payload: Record<string, string> = {
      access_key: enquiryAccessKey,
      subject: `[${BUSINESS.name}] ${categoryLabels(snapshot)} enquiry: ${ROLE_LABEL[snapshot.role] ?? snapshot.role}`,
      from_name: BUSINESS.name,
      replyto: snapshot.email.trim(),
      'Visitor type': ROLE_LABEL[snapshot.role] ?? snapshot.role,
      message: rows.map(([label, value]) => `${label}: ${value}`).join('\n'),
      'Destination or business location': snapshot.location.trim(),
      name: snapshot.name.trim(),
      email: snapshot.email.trim(),
      ...(snapshot.phone.trim() ? { Phone: snapshot.phone.trim() } : {}),
      'Enquiry subject': categoryLabels(snapshot),
    }
    for (const [label, value] of rows) if (!(label in payload)) payload[label] = value

    const timeout = window.setTimeout(() => controller.abort(), 20_000)
    try {
      const body = new FormData()
      for (const [field, value] of Object.entries(payload)) body.set(field, value)
      const res = await fetch(ENDPOINT, {
        method: 'POST',
        headers: { Accept: 'application/json' },
        body,
        signal: controller.signal,
      })
      const data = await res.json().catch(() => null) as SubmissionResponse | null
      if (request.current !== controller) return
      if (!res.ok || data?.success === false) {
        setSubmitError(rejectionMessage(res.status, data))
        return
      }
      if (data?.success !== true) {
        setSubmitError(UNCONFIRMED)
        return
      }
      finish()
    } catch {
      if (request.current === controller) setSubmitError(UNCONFIRMED)
    } finally {
      window.clearTimeout(timeout)
      if (request.current === controller) {
        request.current = null
        setSending(false)
      }
    }
  }

  const replyTo = EMAIL_PATTERN.test(draft.email.trim()) ? draft.email.trim() : ''
  const describe = (...ids: (string | false | undefined)[]) => ids.filter(Boolean).join(' ') || undefined
  const usesWhatsApp = !!BUSINESS.whatsapp
  const hintId = `step-${step.id}-hint`
  const isReview = step.id === 'review'
  /* Single answers move on by themselves, so Continue only appears once an
     answer is already there (coming back with Back, or editing from review). */
  const autoStep = step.id === 'role' || (!!question && !question.multi)
  const showContinue = !autoStep || !Object.keys(clean(errorsFor(step.id, draft))).length

  /* ---- Step bodies ---- */

  const renderQuestion = (q: Question) => {
    const chosen = picks(draft, q)
    const error = errors[q.id]
    const renderChip = (option: string) => {
      const on = chosen.includes(option)
      return (
        <label key={option} className={`chip ${on ? 'is-on' : ''} ${option === OTHER ? 'chip--other' : ''}`}>
          <input type={q.multi ? 'checkbox' : 'radio'} name={`q-${q.id}`} value={option} checked={on} onChange={() => pick(q, option)}
            onClick={() => { if (on && !q.multi && option !== OTHER) setAutoNext((n) => n + 1) }} />
          <Tick />
          <span className="chip__text">
            {option}
            {q.cards?.[option] && <small>{q.cards[option]}</small>}
          </span>
        </label>
      )
    }
    const groupProps = {
      role: q.multi ? 'group' : 'radiogroup',
      'aria-labelledby': 'step-title',
      'aria-describedby': describe(q.hint && hintId, error && 'step-error'),
      'aria-invalid': !!error,
    }
    return (
      <div data-field={q.id}>
        {q.groups ? (
          /* Several categories: one labelled block each, Other at the end. */
          <div className="chip-groups" {...groupProps}>
            {q.groups.map((group) => (
              <div key={group.label} className="chip-group">
                <p className="chip-group__label">{group.label}</p>
                <div className="chips chips--grid">{group.options.map(renderChip)}</div>
              </div>
            ))}
            {q.other && <div className="chips chips--grid">{renderChip(OTHER)}</div>}
          </div>
        ) : (
          <div className={`chips ${q.cards ? 'chips--cards' : 'chips--grid'}`} {...groupProps}>
            {(q.other ? [...q.options, OTHER] : q.options).map(renderChip)}
          </div>
        )}
        {chosen.includes(OTHER) && (
          <input
            className="chip-other"
            type="text"
            maxLength={160}
            autoFocus
            aria-label="Describe “Other”"
            placeholder="Tell us in a few words"
            value={draft.other[q.id] ?? ''}
            onChange={(event) => setOther(q.id, event.target.value)}
            aria-invalid={!!error}
          />
        )}
      </div>
    )
  }

  const renderBody = () => {
    if (step.id === 'subject') {
      return (
        <div data-field="subject">
          <div className="wizard__tools">
            <button type="button" className="tlink" onClick={() => setDraft(d => ({ ...d, quick: !d.quick }))}>
              {draft.quick ? 'Use guided questions' : 'Switch to quick enquiry'}
            </button>
          </div>
          <div className="chips chips--category" role="group" aria-labelledby="step-title" aria-describedby={describe(hintId, errors.subject && 'step-error')}>
            {CATEGORIES.map((item, index) => {
              const on = draft.subjects.includes(item.id)
              const full = !on && draft.subjects.length >= MAX_CATEGORIES
              return (
                <label key={item.id} className={`chip chip--category chip--tag ${on ? 'is-on' : ''} ${full ? 'is-full' : ''}`} data-dye={item.id}>
                  <input type="checkbox" name="subject" value={item.id} checked={on} disabled={full} onChange={() => toggleSubject(item.id)} />
                  <CategoryTag item={item} index={index} />
                  <Tick />
                </label>
              )
            })}
          </div>
          {draft.subjects.length >= MAX_CATEGORIES && <p className="wizard__aside">That is the most for one enquiry. Untick one to swap it.</p>}
        </div>
      )
    }

    if (step.id === 'role') {
      return (
        <div data-field="role">
          <div className="chips chips--roles" role="radiogroup" aria-labelledby="step-title" aria-invalid={!!errors.role} aria-describedby={errors.role ? 'step-error' : undefined}>
            {ENQUIRY_FIELDS.role.options.map((o) => (
              <label key={o.value} className={`chip chip--role ${draft.role === o.value ? 'is-on' : ''}`}>
                <input type="radio" name="role" value={o.value} checked={draft.role === o.value} onChange={() => chooseRole(o.value as RoleId)}
                  onClick={() => { if (draft.role === o.value) setAutoNext((n) => n + 1) }} />
                <Tick />
                <span className="chip__text">{o.label}<small>{o.hint}</small></span>
              </label>
            ))}
          </div>
        </div>
      )
    }

    if (question) return renderQuestion(question)

    if (step.id === 'location') {
      return (
        <div className="step-contact">
        <div className="field step-field" data-field="location">
          <label className="visually-hidden" htmlFor="location">{place.label}</label>
          <PlaceSearch
            id="location"
            value={draft.location}
            onChange={setText('location')}
            india={place.india}
            placeholder={place.placeholder}
            invalid={!!errors.location}
            describedBy={describe(hintId, errors.location && 'step-error')}
          />
        </div>
        <div className="field" data-field="amount">
          <label className="field__label" htmlFor="amount">Quantity and units (optional)</label>
          <input id="amount" maxLength={80} placeholder="e.g. 5,000 metres or 20 tonnes" value={draft.amount} onChange={e => setText('amount')(e.target.value)} />
        </div>
        <div className="field" data-field="specs">
          <label className="field__label" htmlFor="specs">Product and specifications{!draft.quick && ' (optional)'}</label>
          <textarea id="specs" rows={3} maxLength={700} required={draft.quick} placeholder="Product, grade, size, finish or packing" value={draft.specs} onChange={e => setText('specs')(e.target.value)} />
        </div>
        <div className="field" data-field="reference">
          <label className="field__label" htmlFor="reference">Reference link (optional)</label>
          <input id="reference" type="url" placeholder="https://" maxLength={500} value={draft.reference} onChange={e => setText('reference')(e.target.value)} />
        </div>
        </div>
      )
    }

    if (step.id === 'contact') {
      return (
        <div className="step-contact">
          <div className="field" data-field="name">
            <label className="field__label" htmlFor="name">{ENQUIRY_FIELDS.name.label}</label>
            <input id="name" aria-required="true" maxLength={120} type="text" value={draft.name}
              onChange={(event) => setText('name')(event.target.value)} placeholder={ENQUIRY_FIELDS.name.placeholder}
              aria-invalid={!!errors.name} aria-describedby={describe(errors.name && 'name-error')} autoComplete="name" />
            {errors.name && <p className="field__error" id="name-error">{errors.name}</p>}
          </div>
          <div className="field" data-field="email">
            <label className="field__label" htmlFor="email">{ENQUIRY_FIELDS.email.label}</label>
            <input id="email" aria-required="true" maxLength={254} type="email" value={draft.email}
              onChange={(event) => setText('email')(event.target.value)} placeholder="you@company.com"
              aria-invalid={!!errors.email} aria-describedby={describe(errors.email && 'email-error')} autoComplete="email" inputMode="email" />
            {errors.email && <p className="field__error" id="email-error">{errors.email}</p>}
          </div>
          <div className="field" data-field="company">
            <label className="field__label" htmlFor="company">Company (optional)</label>
            <input id="company" autoComplete="organization" maxLength={120} value={draft.company} onChange={e => setText('company')(e.target.value)} />
          </div>
          <div className="field" data-field="phone">
            <label className="field__label" htmlFor="phone">{usesWhatsApp ? 'Phone / WhatsApp number' : ENQUIRY_FIELDS.phone.label} (optional)</label>
            <input id="phone" maxLength={25} type="tel" value={draft.phone}
              onChange={(event) => setText('phone')(event.target.value)} placeholder={ENQUIRY_FIELDS.phone.placeholder}
              aria-invalid={!!errors.phone} aria-describedby={describe('phone-hint', errors.phone && 'phone-error')} autoComplete="tel" inputMode="tel" />
            <p className="field__hint field__hint--after" id="phone-hint">Include the country code.</p>
            {errors.phone && <p className="field__error" id="phone-error">{errors.phone}</p>}
          </div>
          <div className="field" data-field="note">
            {noteOpen || draft.note ? (
              <>
                <label className="field__label" htmlFor="note">Anything else? <span className="field__optional">Optional</span></label>
                <textarea id="note" rows={3} maxLength={1000} autoFocus={noteOpen && !draft.note} value={draft.note}
                  onChange={(event) => setText('note')(event.target.value)}
                  placeholder="Sizes, colours, a reference product, a target price…" aria-invalid={!!errors.note} />
                {errors.note && <p className="field__error">{errors.note}</p>}
              </>
            ) : (
              <button type="button" className="brief__add-note" onClick={() => setNoteOpen(true)}>
                <span aria-hidden="true">+</span> Add a note <span className="field__optional">Optional</span>
              </button>
            )}
          </div>
        </div>
      )
    }

    // Review
    return (
      <div className="step-review">
        <dl className="review">
          {briefItems(draft).map((item) => (
            <div key={item.label} className="review__row">
              <dt>{item.label}</dt>
              <dd>{item.value}</dd>
              <button type="button" className="review__edit" onClick={() => edit(item.step)} aria-label={`Edit ${item.label}`}>Edit</button>
            </div>
          ))}
          <div className="review__row">
            <dt>Contact</dt>
            <dd>{draft.name.trim()}<br />{draft.email.trim()}<br />{draft.phone.trim()}</dd>
            <button type="button" className="review__edit" onClick={() => edit('contact')} aria-label="Edit contact details">Edit</button>
          </div>
        </dl>
        <p className={`form__note ${replyTo ? 'form__note--reply' : ''}`}>
          {viaWhatsApp && usesWhatsApp
            ? <>Review your message in WhatsApp and press Send to share it with us.</>
            : replyTo
              ? <>Our team will reply to <strong className="form__reply-to">{replyTo}</strong>.</>
              : 'Our team will review your enquiry and reply by email.'}
        </p>
      </div>
    )
  }

  const stepError = step.id === 'contact' ? undefined : Object.values(errors).find(Boolean)

  return (
    <form ref={form} className="form wizard" data-category={draft.subjects[0] ?? ''} onSubmit={submit} noValidate aria-labelledby="step-title">
      {title && (
        <div className="form__head">
          <h2 className="form__title">{title}</h2>
          {intro && <p className="form__intro">{intro}</p>}
        </div>
      )}

      <div className="wizard__meter">
        <p className="wizard__count">
          Step {index + 1} <span>of {total}</span>
        </p>
        <p className="wizard__name">{step.name}</p>
        <div className="wizard__track" aria-hidden="true">
          <span style={{ transform: `scaleX(${(index + 1) / total})` }} />
        </div>
      </div>

      {index > 0 && <div className="wizard__tools">
        <button type="button" className="tlink" disabled={sending} onClick={() => {
          if (!window.confirm('Clear these answers and start a new enquiry?')) return
          setDraft(EMPTY)
          setAutoNext(0)
          setReturnToReview(false)
          setNoteOpen(false)
          goTo('subject', 'back')
        }}>Start over</button>
      </div>}
      <fieldset disabled={sending} className="form__body">
        <div className="wizard__step" key={step.id} data-dir={direction}>
          <h3 className="wizard__title" id="step-title" ref={heading} tabIndex={-1}>{step.title}</h3>
          {step.hint && <p className="wizard__hint" id={hintId}>{step.hint}</p>}
          <div className="wizard__body">{renderBody()}</div>
          {stepError && <p className="field__error wizard__error" id="step-error" role="alert">{stepError}</p>}
        </div>

        {/* Spam trap: hidden from people and assistive technology, but a bot
            filling in every field will tick it. Web3Forms knows the name. */}
        <input type="checkbox" name="botcheck" className="visually-hidden" tabIndex={-1} autoComplete="off" aria-hidden="true" />

        <div className="wizard__nav">
          {index > 0 || returnToReview ? (
            <button type="button" className="wizard__back" onClick={back}>
              <svg viewBox="0 0 14 14" fill="none" aria-hidden="true"><path d="M12 7H2M6 3 2 7l4 4" stroke="currentColor" strokeWidth="1.5" /></svg>
              {returnToReview ? 'Back to review' : 'Back'}
            </button>
          ) : <span />}

          {isReview && viaWhatsApp && usesWhatsApp ? (
            <button className="btn btn--cta btn--submit btn--wa" type="submit" disabled={sending}>
              <WhatsAppIcon /> Open WhatsApp
            </button>
          ) : isReview ? (
            <div className="wizard__send">
              {usesWhatsApp && (
                <button type="button" className="wizard__wa" onClick={() => void send('whatsapp')} disabled={sending}>
                  <WhatsAppIcon /> Or open WhatsApp
                </button>
              )}
              <button className="btn btn--cta btn--submit" type="submit" disabled={sending || !enquiryAccessKey}>
                {sending ? 'Sending…' : 'Send enquiry'}
                {!sending && (
                  <svg className="btn__arrow" viewBox="0 0 14 14" fill="none" aria-hidden="true">
                    <path d="M2 12 12 2M5 2h7v7" stroke="currentColor" strokeWidth="1.6" strokeLinecap="square" />
                  </svg>
                )}
              </button>
            </div>
          ) : showContinue ? (
            <button key="continue" type="button" className="btn wizard__next" onClick={next}>
              {returnToReview ? 'Save' : 'Continue'}
              <svg className="btn__arrow" viewBox="0 0 14 14" fill="none" aria-hidden="true"><path d="M2 7h10M8 3l4 4-4 4" stroke="currentColor" strokeWidth="1.5" /></svg>
            </button>
          ) : (
            <p className="wizard__tap">Tap an answer to continue</p>
          )}
        </div>
      </fieldset>

      <div aria-live="polite" className="form__status">
        {isReview && !viaWhatsApp && !enquiryAccessKey && (
          <p className="notice">
            Online submission is unavailable. <a href={`mailto:${enquiryContact}`}>Email us directly</a>{usesWhatsApp && ' or use WhatsApp'}.
          </p>
        )}
        {submitError && (
          <p className="notice notice--error">
            {submitError}{' '}
            <a href={`mailto:${enquiryContact}`}>Email us</a>
          </p>
        )}
      </div>
    </form>
  )
}
