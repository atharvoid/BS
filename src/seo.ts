import { BUSINESS, LEADERSHIP } from './content.ts'

const pages = {
  '/': {
    title: 'BS EXIMNEXUS | Product Sourcing & Merchant Trading in India',
    description: 'Source textiles, handicrafts, food and industrial materials from India. Buy from BS EXIMNEXUS or get help with suppliers, samples, inspections and shipping.',
  },
  '/about': {
    title: 'About BS EXIMNEXUS | Your Sourcing Partner in India',
    description: 'Learn how BS EXIMNEXUS helps international buyers compare Indian suppliers, agree on specifications, check samples and coordinate export shipments.',
  },
  '/enquiry': {
    title: 'Get a Free Sourcing Quote from India | BS EXIMNEXUS',
    description: 'Tell BS EXIMNEXUS what you need, your target quantity and destination. Discuss samples, pricing and delivery with our team by email or WhatsApp.',
  },
  '/privacy': {
    title: 'Enquiry Privacy Notice | BS EXIMNEXUS',
    description: 'Find out how BS EXIMNEXUS uses your contact details and sourcing requirements, what stays in your browser and how to request a correction.',
  },
  '/enquiry/acknowledgement': {
    title: 'Enquiry Status | BS EXIMNEXUS',
    description: 'Review the status of your enquiry in this browser tab.',
  },
  '/404': {
    title: 'Page Not Found | BS EXIMNEXUS',
    description: 'This page could not be found. Visit BS EXIMNEXUS to explore products or request a sourcing quote.',
  },
}

export const routes = Object.keys(pages)
export const publicRoutes = routes.filter(path => path !== '/404' && path !== '/enquiry/acknowledgement')

export function siteOrigin(configured?: string) {
  if (configured) {
    const url = new URL(configured)
    if (!/^https?:$/.test(url.protocol)) throw new Error('VITE_SITE_URL must be an HTTP or HTTPS origin')
    return url.origin
  }
  return 'https://bs-eximnexus.vercel.app'
}

// The build and in-app navigation use the same route data. Never include a
// visitor’s query string, receipt or fragment in a share URL or search result.
export function pageMetadata(pathname: string, origin: string, preview = false) {
  const path = pathname.split(/[?#]/, 1)[0].toLowerCase().replace(/\/+$/, '') || '/'
  const { title, description } = routes.includes(path) ? pages[path as keyof typeof pages] : pages['/404']
  const isPublic = publicRoutes.includes(path)
  const canonical = isPublic ? origin + path : null
  const image = origin + '/og-image.png'
  const alt = 'BS EXIMNEXUS logo beside a globe centred on India'
  const meta: Record<string, string> = {
    description,
    robots: isPublic && !preview ? 'index,follow,max-image-preview:large' : 'noindex,follow',
    'og:type': 'website',
    'og:site_name': BUSINESS.name,
    'og:title': title,
    'og:description': description,
    'og:image': image,
    'og:image:type': 'image/png',
    'og:image:width': '1200',
    'og:image:height': '630',
    'og:image:alt': alt,
    'twitter:card': 'summary_large_image',
    'twitter:title': title,
    'twitter:description': description,
    'twitter:image': image,
    'twitter:image:alt': alt,
  }
  if (canonical) meta['og:url'] = canonical
  const company = origin + '/#organization'
  const site = origin + '/#website'
  const schema = canonical && {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'Organization', '@id': company, name: BUSINESS.name,
        url: origin + '/', logo: origin + '/icon-512.png', email: BUSINESS.email,
        description: 'Indian merchant trading company offering product sourcing and export coordination.',
        address: { '@type': 'PostalAddress', addressCountry: 'IN' },
        employee: { '@type': 'Person', name: LEADERSHIP.name, jobTitle: LEADERSHIP.role },
      },
      { '@type': 'WebSite', '@id': site, name: BUSINESS.name, url: origin + '/', publisher: { '@id': company } },
      {
        '@type': path === '/about' ? 'AboutPage' : path === '/enquiry' ? 'ContactPage' : 'WebPage',
        url: canonical, name: title, description, inLanguage: 'en', isPartOf: { '@id': site },
        about: { '@id': company },
      },
    ],
  }
  return { title, canonical, meta, schema }
}

export function escapeHtml(value: string) {
  return value.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;')
}

export function renderHead(path: string, origin: string, preview: boolean) {
  const { title, meta, canonical, schema } = pageMetadata(path, origin, preview)
  const tags = [`<title data-seo>${escapeHtml(title)}</title>`]
  for (const [key, value] of Object.entries(meta)) {
    const attr = key.startsWith('og:') ? 'property' : 'name'
    tags.push(`<meta data-seo ${attr}="${key}" content="${escapeHtml(value)}">`)
  }
  if (canonical) tags.push(`<link data-seo rel="canonical" href="${escapeHtml(canonical)}">`)
  if (schema) tags.push(`<script data-seo type="application/ld+json">${JSON.stringify(schema).replaceAll('<', '\\u003c')}</script>`)
  return tags.join('')
}
