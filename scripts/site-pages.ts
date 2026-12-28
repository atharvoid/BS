import { loadEnv, type Plugin } from 'vite'
import { ABOUT_BUSINESS, ABOUT_STANDARDS, ABOUT_VISION, BUSINESS, BUYER_FAQ, CTA, HERO, SOURCING_INTRO } from '../src/content.ts'
import { SECTIONS } from '../src/privacy.ts'
import { escapeHtml, publicRoutes, renderHead, routes, siteOrigin } from '../src/seo.ts'

// Keep the main information and a way to reach the business available without JS.
function fallback(path: string) {
  const heading = (text: string) => `<h1>${escapeHtml(text)}</h1>`
  const paragraph = (text: string) => `<p>${escapeHtml(text)}</p>`
  const section = (label: string, text: string[]) => `<h2>${escapeHtml(label)}</h2>${text.map(paragraph).join('')}`
  let body: string
  switch (path) {
    case '/':
      body = heading(HERO.titleLead + ' ' + HERO.titleAccent) + paragraph(HERO.lede) +
        paragraph(SOURCING_INTRO.overview) + paragraph(SOURCING_INTRO.detail) +
        BUYER_FAQ.map(item => section(item.question, [item.answer])).join('')
      break
    case '/about':
      body = heading(ABOUT_BUSINESS.title) + paragraph(ABOUT_BUSINESS.lede) +
        paragraph(ABOUT_BUSINESS.arrangements) + section(ABOUT_VISION.title, [ABOUT_VISION.statement, ABOUT_VISION.body]) +
        ABOUT_STANDARDS.map(item => section(item.title, [item.body])).join('')
      break
    case '/enquiry':
      body = heading(CTA.label) + paragraph('Enable JavaScript to use the enquiry form, or email us the product, quantity and destination.')
      break
    case '/privacy':
      body = heading('Privacy') + SECTIONS.map(item => section(item.t, item.d)).join('')
      break
    case '/enquiry/acknowledgement':
      body = heading('Enquiry status') + paragraph('Enable JavaScript to see your enquiry status in this tab.')
      break
    default:
      body = heading('Page not found')
  }
  return `<main class="shell"><nav><a href="/">BS EXIMNEXUS</a> · <a href="/about">About</a> · <a href="/enquiry">Get a quote</a> · <a href="/privacy">Privacy</a></nav>${body}<a href="mailto:${BUSINESS.email}">${BUSINESS.email}</a></main>`
}

// Share Vite's bundled assets across the clean URLs. Each HTML response carries
// its own metadata, including for link previews that never execute JavaScript.
export function sitePages(): Plugin {
  let origin: string
  let dev: boolean
  let preview: boolean
  const render = (html: string, path: string) => html
    .replace('<!-- page-head -->', () => renderHead(path, origin, preview))
    .replace('<!-- page-content -->', () => fallback(path))

  return {
    name: 'site-pages',
    config(_, env) {
      if (env.isPreview) return { appType: 'mpa' }
    },
    configResolved(config) {
      origin = siteOrigin(config.env.VITE_SITE_URL)
      dev = config.command === 'serve'
      preview = dev || loadEnv(config.mode, config.envDir, 'VERCEL_ENV').VERCEL_ENV === 'preview'
    },
    transformIndexHtml(html, ctx) {
      if (dev) return render(html, (ctx.originalUrl ?? '/').split('?')[0])
    },
    generateBundle: {
      order: 'post',
      handler(_, bundle) {
        const entry = bundle['index.html']
        if (entry?.type !== 'asset' || typeof entry.source !== 'string' || !entry.source.includes('<!-- page-head -->')) {
          this.error('Missing page template for static routes')
        }
        const template = entry.source
        for (const path of routes) {
          const source = render(template, path)
          if (path === '/') entry.source = source
          else this.emitFile({ type: 'asset', fileName: path.slice(1) + '.html', source })
        }
        const urls = publicRoutes.map(path => `  <url><loc>${escapeHtml(origin + path)}</loc></url>`)
        this.emitFile({
          type: 'asset', fileName: 'sitemap.xml',
          source: `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.join('\n')}\n</urlset>\n`,
        })
        this.emitFile({
          type: 'asset', fileName: 'robots.txt',
          source: `User-agent: *\nAllow: /\n\nSitemap: ${origin}/sitemap.xml\n`,
        })
      },
    },
  }
}
