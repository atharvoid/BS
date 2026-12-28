/**
 * Single source of truth for the words on this site.
 *
 * House rule: nothing here may assert a fact the business has not confirmed.
 * No prices, minimums, lead times, stock levels, certifications, customer
 * counts or shipment history. Imagery is described as representative wherever
 * it appears. Scope is always "discussed per enquiry".
 */

export const BUSINESS = {
  name: 'BS EXIMNEXUS',
  wordmark: 'BS',
  wordmarkRest: 'EXIMNEXUS',
  email: 'bsexim.nexus@gmail.com',
  descriptor: 'Merchant trading & sourcing in India',
  status: 'Developing business',
  location: 'India',
  /** WhatsApp number in international format, digits only (e.g. '919876543210').
   *  Empty hides every WhatsApp button until the client supplies it. */
  whatsapp: '919146847711',
  /** The same number as people write it. */
  whatsappDisplay: '+91 91468 47711',
} as const

/** The one primary call to action. Same words everywhere it appears. */
export const CTA = {
  label: 'Get a Free Sourcing Quote',
  /** For the nav bar, where the full label does not fit beside the links. */
  short: 'Free Sourcing Quote',
} as const

export const HERO = {
  titleLead: 'Sourcing from India,',
  titleAccent: 'without the guesswork.',
  lede: 'BS EXIMNEXUS is a merchant trading company based in India. We connect international buyers with Indian manufacturers, growers and artisans.',
} as const

export const SOURCING_INTRO = {
  title: 'How we help',
  accent: 'international buyers',
  overview: 'We source textiles, handicrafts, food, industrial materials and sustainable products for importers, retailers and manufacturers.',
  detail: 'Buy directly from BS EXIMNEXUS or work with us to select an Indian supplier. We compare offers, arrange samples and quality checks, and coordinate export documents and shipping.',
} as const

export const BUYER_FAQ = [
  {
    question: 'Can I request a sample before ordering?',
    answer: 'Yes. Include the product and specifications in your enquiry. We’ll check sample availability and discuss costs and delivery with you.',
  },
  {
    question: 'What is the minimum order quantity?',
    answer: 'Minimums vary by product and supplier. Share your estimated quantity and we’ll confirm the minimum for your order.',
  },
  {
    question: 'How do you arrange shipping?',
    answer: 'Share your destination and preferred delivery date. We’ll discuss freight options, timing and which shipping costs your quote covers.',
  },
  {
    question: 'What are the payment terms?',
    answer: 'After you enquire, you can discuss payment options directly with the owner of BS EXIMNEXUS. We’ll confirm the agreed method and schedule in writing.',
  },
] as const

/** A wa.me link to the business number with `text` ready to send, or null
 *  while no number is set. */
export function whatsappTextLink(text: string) {
  if (!BUSINESS.whatsapp) return null
  return `https://wa.me/${BUSINESS.whatsapp}?text=${encodeURIComponent(text)}`
}

/** Pre-filled WhatsApp opening line. `topic` is the category on the page, if any. */
export function whatsappLink(topic?: string) {
  return whatsappTextLink(topic
    ? `Hi ${BUSINESS.name}, I'm looking for sourcing help with ${topic}.`
    : `Hi ${BUSINESS.name}, I'm looking for sourcing help.`)
}

export const CATEGORIES = [
  { id: 'textiles', hs: 'HS 50–63', label: 'Textiles & fabrics', scope: 'Fabrics, yarns, made-ups', hint: 'Tell us the fabric, intended use and finish. Include a sample reference or approximate quantity if you have one.' },
  { id: 'handicrafts', hs: 'HS by product', label: 'Handicrafts & home decor', scope: 'Pottery, woodwork, decor', hint: 'Describe the item, material, dimensions and finish. Mention any reference images you have.' },
  { id: 'agriculture-food', hs: 'HS 01–24', label: 'Agriculture & food', scope: 'Grains, spices, produce', hint: 'Name the crop or food product. Include the grade, quantity and packing if known.' },
  { id: 'industrial-materials', hs: 'HS by product', label: 'Industrial materials', scope: 'Metals and components', hint: 'Name the material or component. Include its grade, specification or reference if available.' },
  { id: 'organic-sustainable', hs: 'HS by product', label: 'Organic & sustainable products', scope: 'Organic, natural, recycled', hint: 'Name the product and what makes it organic or sustainable for you.' },
  { id: 'general', hs: 'HS any chapter', label: 'Other sourcing requests', scope: 'Anything else you need', hint: 'Tell us what you need or supply, how it will be used and where it is going.' },
] as const

export type CategoryId = (typeof CATEGORIES)[number]['id']

export function getCategory(id: string | null | undefined) {
  // No category given (or an unknown one): the first in the list.
  return CATEGORIES.find((category) => category.id === id) ?? CATEGORIES[0]
}

/** The six required answers. Kept in one place so the form and its copy cannot drift. */
export const ENQUIRY_FIELDS = {
  role: {
    label: 'Which best describes you?',
    options: [
      { value: 'overseas-buyer', label: 'Overseas buyer', hint: 'Sourcing from India' },
      { value: 'buyer-in-india', label: 'Buyer in India', hint: 'Looking for materials or products' },
      { value: 'indian-supplier', label: 'Indian supplier', hint: 'Describing what you supply' },
    ],
  },
  requirement: {
    label: 'What do you need or supply?',
    hint: 'A short description is enough.',
    placeholder: 'Describe what you need or supply.',
  },
  location: {
    label: 'Destination or business location',
    hint: 'Where the goods are going, or where your business is based.',
    placeholder: 'For example: Rotterdam, or Coimbatore',
  },
  name: { label: 'Your name', placeholder: 'Full name' },
  email: { label: 'Email address', hint: 'Replies come from bsexim.nexus@gmail.com.' },
  phone: {
    label: 'Phone number',
    hint: 'Include the country code, so we can call or message you about the enquiry.',
    placeholder: '+91 98765 43210',
  },
} as const

/**
 * One picture per category, shown on a sample card inside the open swatch
 * strip and in the larger view. To use a real photograph, put the file in
 * public/photos/ and change `src`, `alt` and `kind` here; nothing else needs
 * touching. Every image is captioned as representative, because none of them
 * is a photograph of supplier stock.
 */
/* Most photographs are AI-generated (arena.ai, prompts in docs/redesign/IMAGE-PROMPTS.md).
   Industrial and general are real photographs from Unsplash (free licence;
   credits in docs/redesign/IMAGE-CREDITS.md). All are
   saved at 1600px with an 800px `-small` version beside each. */
/** `focus` is the CSS object-position: which part of the photo stays in view
 * when a vat crops it. Defaults to the centre. */
export const CATEGORY_IMAGES: Record<CategoryId, { src: string; alt: string; kind: 'render' | 'photo'; focus?: string }> = {
  textiles: { src: '/photos/textiles.webp', alt: 'A roll of indigo cotton twill with a folded swatch beside it', kind: 'photo' },
  handicrafts: { src: '/photos/handicrafts.webp', alt: 'A blue-pottery vase painted with indigo flowers, beside a small carved wooden box', kind: 'photo' },
  'agriculture-food': { src: '/photos/agriculture.webp', alt: 'Wheat ears and grain spilling from a jute sack, with turmeric root in a brass bowl', kind: 'photo' },
  'industrial-materials': { src: '/photos/industrial.webp', alt: 'A close coil of bright copper wire filling the frame', kind: 'photo' },
  'organic-sustainable': { src: '/photos/organic.webp', alt: 'Open cotton bolls on a dried stem', kind: 'photo' },
  general: { src: '/photos/general.webp', alt: 'A wall of stacked shipping containers in red, yellow and green', kind: 'photo' },
}

/** The 800px version of a photo saved beside it, for srcset. */
export const smallPhoto = (src: string) => src.replace(/\.webp$/, '-small.webp')

/** srcset over the copies saved beside a photo: the small one (800px, or half
 *  the original), the 1200px "-md" one and the original. With the middle size a
 *  phone at 3x picks 1200px for a full-width picture instead of the original. */
export const photoSrcSet = (src: string, width = 1600, smallWidth = 800) =>
  `${smallPhoto(src)} ${smallWidth}w, ${src.replace(/\.webp$/, '-md.webp')} 1200w, ${src} ${width}w`

export const IMAGE_CAPTION = 'Representative image, not a photograph of supplier stock.'

export const CATEGORY_JOURNEY = CATEGORIES.map(category => ({
  ...category,
  image: CATEGORY_IMAGES[category.id],
}))

/**
 * "Craft, up close": four photographs on the home page of the kind of
 * goods buyers ask about. Taken by the business in Indian retail; they are
 * representative only (each says so), and the titles name kinds of goods,
 * never a material, maker or stock. `width`/`height` are the files' own.
 */
export const CRAFT = {
  title: 'Craft, up close',
  items: [
    { id: 'rugs', src: '/photos/craft-rugs-hd.webp', width: 1600, height: 1200, category: 'textiles', tone: '#b4532a', title: 'Printed rugs and runners', line: 'Palm groves on rust, ikat on deep green: floor pieces in print and weave.', alt: 'Printed rugs hung on a rack: palm trees on rust, and ikat-style motifs on deep green' },
    { id: 'tray', src: '/photos/craft-tray-hd.webp', width: 1330, height: 1182, category: 'handicrafts', tone: '#c23a4a', title: 'Painted and printed trays', line: 'Pichwai cows on madder red, held in a lacquer-blue rim.', alt: 'A round blue-rimmed tray printed with Pichwai-style cows on a red ground' },
    { id: 'vessels', src: '/photos/craft-vessels-hd.webp', width: 1600, height: 1315, category: 'handicrafts', tone: '#6f6a62', title: 'Vessels and vases', line: 'Ribbed clay forms in matte ash and charcoal.', alt: 'Matte grey and black clay-finish jars with ribbed sides' },
    { id: 'tableware', src: '/photos/craft-tableware-hd.webp', width: 1600, height: 1200, category: 'handicrafts', tone: '#2c4a7a', title: 'Printed tableware', line: 'Tumblers and bowls in flower, bird and palm prints, lined in brass.', alt: 'Stacked tumblers and bowls printed with flowers, birds and palms, brass inside, in front of wooden stands holding printed trays' },
  ],
} as const satisfies {
  title: string
  items: readonly { id: string; src: string; width: number; height: number; category: CategoryId; tone: string; title: string; line: string; alt: string }[]
}

export const ABOUT_BUSINESS = {
  eyebrow: 'About',
  title: 'Your sourcing partner in India',
  lede: 'BS EXIMNEXUS is a diversified merchant trading company based in India. We source goods for buyers in India and overseas, from woven cotton and hand-painted ceramics to spices and machined components.',
  arrangements: 'When you buy from us, we quote for the goods and manage your order. If you prefer to buy directly from a supplier, we can help you compare offers, assess samples and arrange delivery.',
} as const

export const LEADERSHIP = { name: 'Bhupendra Sain', role: 'CEO' } as const

/**
 * The company's vision and goals. Kept to what the business can stand behind:
 * no figures, no track record, no certification claims, terms in writing.
 */
export const ABOUT_VISION = {
  title: 'Our vision',
  statement: 'To connect India’s finest producers with buyers worldwide.',
  body: 'We aim to earn lasting trust as a trading partner by sourcing with care, acting with integrity and upholding international standards of quality.',
  signedBy: LEADERSHIP,
} as const

export const ABOUT_STANDARDS = [
  {
    num: '01',
    title: 'Supplier selection',
    body: 'We shortlist suppliers against your specifications, quantity and timeline. Whether it’s the weight of a fabric or the grade of a spice, we agree on what to check before dispatch.',
  },
  {
    num: '02',
    title: 'Clear terms',
    body: 'Your quote sets out the product specifications, price, packing and delivery terms. For overseas orders, we confirm who will arrange inspections, prepare export documents and book freight.',
  },
  {
    num: '03',
    title: 'Dedicated support',
    body: 'Our team keeps you informed from the first sample through to dispatch. For repeat orders, we use your feedback to refine specifications and keep quality consistent across shipments.',
  },
] as const
