/**
 * The enquiry as a set of choices. Every answer is picked from a list; "Other"
 * opens a short text box for anything the list does not cover. Only the
 * visitor's name, email and phone are typed from scratch.
 *
 * Which questions appear depends on two things chosen first: the product
 * category and who the visitor is (overseas buyer, buyer in India, Indian
 * supplier). Edit the words here; the form and the WhatsApp / email messages
 * follow automatically.
 *
 * House rule still applies: these are things a visitor can ask for, never
 * claims about what the business holds or has done.
 */
import { getCategory, type CategoryId } from './content'

export type RoleId = 'overseas-buyer' | 'buyer-in-india' | 'indian-supplier'

export type Question = {
  id: string
  label: string
  hint?: string
  /** Several answers allowed. */
  multi?: boolean
  options: readonly string[]
  /** Adds an "Other" chip that opens a text box. */
  other?: boolean
  /** Picking this answer clears the others (e.g. "None needed"). */
  exclusive?: string
  /** Options shown in labelled groups (one per chosen category). */
  groups?: readonly { label: string; options: readonly string[] }[]
  /** Shown as larger cards with a second line, instead of chips. */
  cards?: Readonly<Record<string, string>>
  /** Short name used in the summary and the messages. */
  short: string
}

/** An answer that only makes sense for some products or some visitors. A plain
 *  string is shown to everyone. `products`: shown only once one of these is
 *  picked in "What are you looking for?". `roles`: shown only to these
 *  visitors (export papers mean nothing to a buyer in India, and a supplier
 *  does not "hold" a per-shipment document). */
type Choice = string | { name: string; products?: readonly string[]; roles?: readonly RoleId[] }

type CategoryOptions = {
  products: readonly string[]
  /** One question that matters most for this kind of product (buyers only). */
  detail?: { label: string; short: string; options: readonly Choice[] }
  documents: readonly Choice[]
}

const OVERSEAS: readonly RoleId[] = ['overseas-buyer']
const EXPORT: readonly RoleId[] = ['overseas-buyer', 'indian-supplier']
const BUYERS: readonly RoleId[] = ['overseas-buyer', 'buyer-in-india']

const ORIGIN: Choice = { name: 'Certificate of origin', roles: OVERSEAS }
const INSPECTION: Choice = { name: 'Third-party inspection', roles: BUYERS }
const LAB = 'Lab test report'

const COTTON_BASED = ['Cotton fabric', 'Denim', 'Handloom fabric', 'Yarn', 'Home textiles', 'Garments & made-ups']

const CATEGORY_OPTIONS: Record<CategoryId, CategoryOptions> = {
  textiles: {
    products: ['Cotton fabric', 'Silk fabric', 'Linen', 'Denim', 'Blended & synthetic fabric', 'Handloom fabric', 'Yarn', 'Home textiles', 'Garments & made-ups'],
    detail: { label: 'What is it for?', short: 'Use', options: ['Apparel', 'Home furnishing', 'Upholstery', 'Hospitality', 'Technical / industrial'] },
    documents: [
      'OEKO-TEX',
      { name: 'GOTS (organic)', products: [...COTTON_BASED, 'Silk fabric', 'Linen'] },
      { name: 'Better Cotton (BCI)', products: COTTON_BASED },
      { name: 'Silk Mark', products: ['Silk fabric'] },
      { name: 'Handloom Mark', products: ['Handloom fabric'] },
      { name: 'GRS (recycled content)', products: ['Blended & synthetic fabric', 'Yarn'] },
      { name: 'Social compliance audit (BSCI / SEDEX)', products: ['Garments & made-ups', 'Home textiles'] },
      LAB,
      INSPECTION,
      ORIGIN,
    ],
  },
  handicrafts: {
    products: ['Pottery & ceramics', 'Woodwork', 'Brass & metal ware', 'Rugs & carpets', 'Embroidery & textile craft', 'Home decor', 'Tableware', 'Gifts & stationery'],
    detail: { label: 'Where will it be sold?', short: 'Sold through', options: ['Retail store', 'Online store', 'Hotel / hospitality', 'Corporate gifting', 'Wholesale'] },
    documents: [
      'GI tag',
      'Fair trade',
      { name: 'Food-contact safety test (lead, cadmium)', products: ['Pottery & ceramics', 'Tableware', 'Brass & metal ware'] },
      { name: 'GoodWeave (child-labour-free)', products: ['Rugs & carpets'] },
      { name: 'FSC', products: ['Woodwork'] },
      { name: 'Fumigation certificate (wood)', products: ['Woodwork'], roles: OVERSEAS },
      LAB,
      INSPECTION,
      ORIGIN,
    ],
  },
  'agriculture-food': {
    products: ['Rice', 'Wheat & grains', 'Pulses', 'Spices', 'Tea', 'Coffee', 'Fresh fruit & vegetables', 'Dry fruit & nuts', 'Processed & packaged food'],
    detail: {
      label: 'How should it be packed?',
      short: 'Packing',
      options: [
        { name: 'Bulk bags or sacks', products: ['Rice', 'Wheat & grains', 'Pulses', 'Spices', 'Tea', 'Coffee', 'Dry fruit & nuts'] },
        { name: 'Chilled cartons (reefer)', products: ['Fresh fruit & vegetables'] },
        'Retail packs',
        'Private label',
        'Advise me',
      ],
    },
    documents: [
      'FSSAI',
      { name: 'APEDA registration', products: ['Rice', 'Wheat & grains', 'Pulses', 'Fresh fruit & vegetables', 'Dry fruit & nuts', 'Processed & packaged food'], roles: EXPORT },
      { name: 'Spices Board registration', products: ['Spices'], roles: EXPORT },
      { name: 'Tea Board registration', products: ['Tea'], roles: EXPORT },
      { name: 'Coffee Board registration', products: ['Coffee'], roles: EXPORT },
      'Organic certificate',
      'Halal',
      { name: 'Phytosanitary certificate', products: ['Rice', 'Wheat & grains', 'Pulses', 'Spices', 'Tea', 'Coffee', 'Fresh fruit & vegetables', 'Dry fruit & nuts'], roles: OVERSEAS },
      'Lab test (pesticides, contaminants)',
      INSPECTION,
      ORIGIN,
    ],
  },
  'industrial-materials': {
    products: ['Steel & iron', 'Copper & brass', 'Aluminium', 'Machined components', 'Castings & forgings', 'Fasteners', 'Plastics & polymers', 'Chemicals'],
    detail: { label: 'Do you have a specification?', short: 'Specification', options: ['Drawing or spec sheet ready', 'Standard grade is fine', 'Need help specifying'] },
    documents: [
      'ISO 9001',
      { name: 'BIS certification', products: ['Steel & iron'] },
      { name: 'Mill test certificate', products: ['Steel & iron', 'Copper & brass', 'Aluminium', 'Machined components', 'Castings & forgings', 'Fasteners'] },
      { name: 'Safety data sheet (SDS)', products: ['Plastics & polymers', 'Chemicals'] },
      { name: 'RoHS / REACH', roles: EXPORT },
      LAB,
      INSPECTION,
      ORIGIN,
    ],
  },
  'organic-sustainable': {
    products: ['Organic cotton & textiles', 'Organic food & spices', 'Jute & natural fibres', 'Recycled materials', 'Eco-friendly packaging', 'Natural personal care'],
    /* Proof itself is asked in the certificates step; this asks what the buyer
       wants to say on their product, which decides which proof matters. */
    detail: {
      label: 'What claim do you need to make?',
      short: 'Claim',
      options: [
        { name: 'Certified organic', products: ['Organic cotton & textiles', 'Organic food & spices', 'Natural personal care'] },
        { name: 'Natural ingredients', products: ['Natural personal care'] },
        { name: 'Recycled content', products: ['Recycled materials', 'Eco-friendly packaging'] },
        { name: 'Plastic-free or compostable', products: ['Eco-friendly packaging', 'Jute & natural fibres'] },
        { name: 'Biodegradable', products: ['Jute & natural fibres', 'Eco-friendly packaging'] },
        'Fair trade or ethically made',
        'Not sure, advise me',
      ],
    },
    documents: [
      { name: 'India Organic (NPOP)', products: ['Organic cotton & textiles', 'Organic food & spices'] },
      { name: 'USDA Organic', products: ['Organic cotton & textiles', 'Organic food & spices'] },
      { name: 'EU Organic', products: ['Organic food & spices'] },
      { name: 'GOTS (organic)', products: ['Organic cotton & textiles'] },
      { name: 'Farm-level traceability (transaction certificate)', products: ['Organic cotton & textiles', 'Organic food & spices'] },
      { name: 'COSMOS / Ecocert', products: ['Natural personal care'] },
      { name: 'Ingredient list and safety data sheet', products: ['Natural personal care'] },
      { name: 'GRS / RCS (recycled content)', products: ['Recycled materials'] },
      { name: 'FSC', products: ['Eco-friendly packaging'] },
      { name: 'Compostable (EN 13432 / ASTM D6400)', products: ['Eco-friendly packaging'] },
      { name: 'Food-contact test', products: ['Eco-friendly packaging'] },
      { name: 'Fair trade', products: ['Organic cotton & textiles', 'Organic food & spices', 'Jute & natural fibres'] },
      LAB,
      INSPECTION,
      ORIGIN,
    ],
  },
  general: {
    products: ['Packaging materials', 'Leather goods', 'Furniture', 'Garments & accessories', 'Building materials', 'Consumer goods'],
    documents: [
      { name: 'FSC', products: ['Packaging materials', 'Furniture'] },
      { name: 'Food-contact test', products: ['Packaging materials'] },
      { name: 'Leather Working Group (LWG)', products: ['Leather goods'] },
      { name: 'OEKO-TEX', products: ['Garments & accessories'] },
      { name: 'Social compliance audit (BSCI / SEDEX)', products: ['Garments & accessories', 'Leather goods'] },
      { name: 'Fumigation certificate (wood)', products: ['Furniture'], roles: OVERSEAS },
      { name: 'BIS certification', products: ['Building materials', 'Consumer goods'] },
      { name: 'CE marking', products: ['Building materials'], roles: EXPORT },
      LAB,
      INSPECTION,
      ORIGIN,
    ],
  },
}

/** The answers in a list that fit this visitor and the products they picked. */
function fitting(list: readonly Choice[], role: RoleId, picked: readonly string[]) {
  return list.flatMap((c) => {
    if (typeof c === 'string') return [c]
    if (c.roles && !c.roles.includes(role)) return []
    if (c.products && !c.products.some((p) => picked.includes(p))) return []
    return [c.name]
  })
}

const NONE_NEEDED = 'None needed'
const NONE_YET = 'None yet'

/** The most categories one enquiry can cover. */
export const MAX_CATEGORIES = 3

const unique = (list: readonly string[]) => [...new Set(list)]

/** The questions for this visitor. `picked` is the answer to "What are you
 *  looking for?" (or "What do you supply?"): later questions offer only the
 *  answers that fit those products. */
export function questionsFor(categories: readonly CategoryId[], role: RoleId | '', picked: readonly string[] = []): Question[] {
  if (!role || !categories.length) return []
  const chosen = categories.map((id) => ({ id, label: getCategory(id).label, ...CATEGORY_OPTIONS[id] }))
  const several = chosen.length > 1
  const supplier = role === 'indian-supplier'
  const overseas = role === 'overseas-buyer'

  const products: Question = {
    id: 'products',
    label: supplier ? 'What do you supply?' : 'What are you looking for?',
    hint: 'Pick all that apply.',
    multi: true,
    other: true,
    options: unique(chosen.flatMap((c) => c.products)),
    groups: several ? chosen.map((c) => ({ label: c.label, options: c.products })) : undefined,
    short: supplier ? 'Supplies' : 'Looking for',
  }
  const documents = unique(chosen.flatMap((c) => fitting(c.documents, role, picked)))

  if (supplier) {
    return [
      products,
      {
        id: 'capacity',
        label: 'How much can you supply in a month?',
        options: ['Small batches', 'Up to 1 container', '1–5 containers', 'More than 5 containers', 'Not sure yet'],
        short: 'Monthly capacity',
      },
      {
        id: 'experience',
        label: 'Have you exported before?',
        options: ['Already exporting', 'Domestic sales only', 'New to trade'],
        short: 'Export experience',
      },
      {
        id: 'documents',
        label: 'Which certificates do you hold?',
        hint: 'Pick all that apply.',
        multi: true,
        other: true,
        options: [...documents, 'IEC (Import Export Code)', NONE_YET],
        exclusive: NONE_YET,
        short: 'Certificates',
      },
      {
        id: 'samples',
        label: 'Can you send samples?',
        options: ['Yes, free of charge', 'Yes, at cost', 'Not at the moment'],
        short: 'Samples',
      },
    ]
  }

  const list: Question[] = [products]
  /* The one question that matters most for each kind of product, asked once
     per chosen category, several answers allowed. */
  for (const c of chosen) {
    if (!c.detail) continue
    list.push({
      id: `detail-${c.id}`,
      label: several ? `${c.label}: ${c.detail.label.charAt(0).toLowerCase()}${c.detail.label.slice(1)}` : c.detail.label,
      hint: 'Pick all that apply.',
      multi: true,
      options: fitting(c.detail.options, role, picked),
      other: true,
      short: c.detail.short,
    })
  }
  list.push(
    overseas
      ? {
          id: 'quantity',
          label: 'Roughly how much?',
          options: ['Samples first', 'Trial order', 'Part container', 'Full container', 'Regular supply'],
          cards: {
            'Samples first': 'To check quality',
            'Trial order': 'A small first shipment',
            'Part container': 'Shared container (LCL)',
            'Full container': '20 ft or 40 ft (FCL)',
            'Regular supply': 'Repeat orders',
          },
          short: 'Quantity',
        }
      : {
          id: 'quantity',
          label: 'Roughly how much?',
          options: ['Samples first', 'Small batch', 'Bulk order', 'Regular supply'],
          cards: {
            'Samples first': 'To check quality',
            'Small batch': 'A first order',
            'Bulk order': 'A full truckload or more',
            'Regular supply': 'Repeat orders',
          },
          short: 'Quantity',
        },
    overseas
      ? {
          id: 'delivery',
          label: 'Where does our part end?',
          options: ['Ready at an Indian port', 'Delivered to my port', 'Delivered to my door', 'Not sure, advise me'],
          cards: {
            'Ready at an Indian port': 'You arrange the shipping (FOB)',
            'Delivered to my port': 'We arrange the sea freight (CIF)',
            'Delivered to my door': 'Shipping and import clearance (DDP)',
            'Not sure, advise me': 'We suggest the best option',
          },
          short: 'Delivery',
        }
      : {
          id: 'delivery',
          label: 'How should it reach you?',
          options: ['I collect from the supplier', 'Delivered to my city', 'Not sure, advise me'],
          short: 'Delivery',
        },
    {
      id: 'documents',
      label: 'Any certificates or documents needed?',
      hint: 'Pick all that apply.',
      multi: true,
      other: true,
      options: [...documents, NONE_NEEDED],
      exclusive: NONE_NEEDED,
      short: 'Documents',
    },
    {
      id: 'timeline',
      label: 'When do you need it?',
      options: ['Just exploring', 'Within a month', 'In 1–3 months', 'In 3+ months'],
      short: 'Timeline',
    },
  )
  return list
}

/** The location question, which is a search box rather than chips. */
export function locationQuestion(role: RoleId | '') {
  if (role === 'overseas-buyer')
    return { label: 'Where should the goods go?', hint: 'Start typing a city or country.', placeholder: 'e.g. Rotterdam', short: 'Destination', india: false }
  if (role === 'indian-supplier')
    return { label: 'Where is your unit?', hint: 'Start typing your city.', placeholder: 'e.g. Tiruppur', short: 'Based in', india: true }
  return { label: 'Which city are you in?', hint: 'Start typing your city.', placeholder: 'e.g. Mumbai', short: 'City', india: true }
}
