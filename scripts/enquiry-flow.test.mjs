import test from 'node:test'
import assert from 'node:assert/strict'
import {
  EMPTY,
  briefRows,
  contactErrors,
  emailPayload,
  locationErrors,
  quoteHrefForCategory,
  resetDraftForCategory,
  whatsappText,
} from '../src/components/enquiry-logic.ts'

test('phone is optional on contact step, validated when provided', () => {
  const base = { ...EMPTY, name: 'Test Buyer', email: 'buyer@example.com' }
  assert.deepEqual(contactErrors({ ...base, phone: '' }), {})
  assert.deepEqual(contactErrors({ ...base, phone: '   ' }), {})
  assert.deepEqual(contactErrors({ ...base, phone: '+91 98765 43210' }), {})
  assert.ok(contactErrors({ ...base, phone: '12345' }).phone)
  assert.ok(contactErrors({ ...base, phone: 'call me maybe' }).phone)
})

test('quick enquiry skips guided answers and serializes custom fields in email and WhatsApp', () => {
  const draft = {
    ...EMPTY,
    subjects: ['handicrafts'],
    role: 'overseas-buyer',
    answers: { products: ['Pottery & ceramics'], quantity: ['Full container'] },
    quick: true,
    location: 'Rotterdam',
    amount: '500 pieces',
    specs: 'Hand-painted ceramic bowls, boxed',
    reference: 'https://example.com/ref-bowls',
    company: 'Example Trading Co',
    note: 'Mock note only',
    name: 'Test Buyer',
    email: 'buyer@example.com',
    phone: '',
  }

  const rows = briefRows(draft)
  const labels = rows.map(([l]) => l)
  assert.equal(labels.includes('Looking for'), false)
  assert.equal(labels.includes('Quantity'), false)
  assert.equal(labels.includes('Quantity and units'), true)
  assert.equal(labels.includes('Specifications'), true)
  assert.equal(labels.includes('Reference'), true)
  assert.equal(labels.includes('Company'), true)

  const wa = whatsappText(draft)
  assert.match(wa, /\*Quantity and units:\* 500 pieces/)
  assert.match(wa, /\*Specifications:\* Hand-painted ceramic bowls, boxed/)
  assert.match(wa, /\*Reference:\* https:\/\/example\.com\/ref-bowls/)
  assert.match(wa, /\*Company:\* Example Trading Co/)
  assert.doesNotMatch(wa, /\*Phone:\*/)
  assert.doesNotMatch(wa, /Pottery & ceramics/)

  const email = emailPayload(draft, 'mock-key')
  assert.equal(email.access_key, 'mock-key')
  assert.equal(email['Quantity and units'], '500 pieces')
  assert.equal(email.Specifications, 'Hand-painted ceramic bowls, boxed')
  assert.equal(email.Reference, 'https://example.com/ref-bowls')
  assert.equal(email.Company, 'Example Trading Co')
  assert.equal(Object.hasOwn(email, 'Phone'), false)
  assert.match(email.message, /Quantity and units: 500 pieces/)
  assert.doesNotMatch(email.message, /Pottery & ceramics/)
})

test('guided enquiry keeps category answers and optional phone when supplied', () => {
  const draft = {
    ...EMPTY,
    subjects: ['textiles'],
    role: 'overseas-buyer',
    answers: { products: ['Cotton fabric'], quantity: ['Full container'] },
    location: 'Hamburg',
    name: 'Test Buyer',
    email: 'buyer@example.com',
    phone: '+49 40 1234567',
  }

  const rows = briefRows(draft)
  assert.deepEqual(rows.find(([l]) => l === 'Looking for'), ['Looking for', 'Cotton fabric'])
  assert.deepEqual(rows.find(([l]) => l === 'Quantity'), ['Quantity', 'Full container'])
  assert.match(whatsappText(draft), /\*Phone:\* \+49 40 1234567/)
  assert.equal(emailPayload(draft, 'mock-key').Phone, '+49 40 1234567')
})

test('location step validates place, quick specs, and reference link together', () => {
  const errs = locationErrors({
    ...EMPTY,
    quick: true,
    location: '',
    specs: '',
    reference: 'not-a-url',
  })
  assert.ok(errs.location)
  assert.ok(errs.specs)
  assert.ok(errs.reference)

  assert.deepEqual(
    locationErrors({
      ...EMPTY,
      quick: false,
      location: 'Pune',
      specs: '',
      reference: 'https://example.com/spec',
    }),
    {},
  )
  assert.ok(locationErrors({ ...EMPTY, location: 'Pune', reference: 'ftp://example.com/file' }).reference)
})

test('category deep-link resets draft when changing or re-entering with extra categories', () => {
  const dirty = {
    ...EMPTY,
    subjects: ['textiles', 'handicrafts'],
    role: 'overseas-buyer',
    quick: true,
    specs: 'old specs',
    name: 'Old Name',
  }

  const switched = resetDraftForCategory(dirty, 'agriculture-food')
  assert.deepEqual(switched, { ...EMPTY, subjects: ['agriculture-food'] })

  const reentered = resetDraftForCategory(dirty, 'textiles')
  assert.deepEqual(reentered, { ...EMPTY, subjects: ['textiles'] })

  const single = { ...EMPTY, subjects: ['textiles'], role: 'overseas-buyer' }
  assert.equal(resetDraftForCategory(single, 'textiles'), single)

  assert.equal(resetDraftForCategory(dirty, 'nonexistent-category'), dirty)
  assert.equal(resetDraftForCategory(dirty, null), dirty)
})

test('mobile quote bar link carries active category when present', () => {
  assert.equal(quoteHrefForCategory(''), '/enquiry')
  assert.equal(quoteHrefForCategory('handicrafts'), '/enquiry?category=handicrafts')
})
