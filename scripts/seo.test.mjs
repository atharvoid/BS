import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { pageMetadata, publicRoutes, renderHead, siteOrigin } from '../src/seo.ts'

const origin = siteOrigin('https://example.org/')

test('public pages have distinct search and share metadata on the configured origin', () => {
  assert.deepEqual(publicRoutes, ['/', '/about', '/enquiry', '/privacy'])
  const titles = new Set()
  const descriptions = new Set()
  for (const path of publicRoutes) {
    const { canonical, title, meta, schema } = pageMetadata(path, origin)
    assert.equal(canonical, origin + path)
    assert.equal(meta['og:url'], canonical)
    assert.equal(meta['og:title'], title)
    assert.equal(meta['twitter:title'], title)
    assert.equal(meta['twitter:description'], meta.description)
    assert.equal(meta['og:description'], meta.description)
    assert.equal(meta['twitter:image'], origin + '/og-image.png')
    assert.equal(meta['og:image'], meta['twitter:image'])
    assert.equal(schema['@graph'].at(-1).url, canonical)
    assert.match(meta.robots, /^index,/)
    assert.match(pageMetadata(path, origin, true).meta.robots, /^noindex,/)
    titles.add(title)
    descriptions.add(meta.description)
  }
  assert.equal(titles.size, publicRoutes.length)
  assert.equal(descriptions.size, publicRoutes.length)
})

test('share links omit enquiry choices, fragments and trailing slashes', () => {
  assert.equal(renderHead('/enquiry/?via=whatsapp&category=textiles#review', origin, false),
    renderHead('/enquiry', origin, false))
})

test('status and missing pages remain outside search and never publish user paths', () => {
  for (const path of ['/404', '/enquiry/acknowledgement', '/unrecognised-path']) {
    const html = renderHead(path, origin, false)
    assert.match(html, /noindex,follow/)
    assert.doesNotMatch(html, /canonical|og:url|application\/ld\+json|unrecognised-path/)
  }
})

test('the shared image matches the advertised dimensions', () => {
  const png = readFileSync(new URL('../public/og-image.png', import.meta.url))
  const { meta } = pageMetadata('/', origin)
  assert.equal(png.readUInt32BE(16), Number(meta['og:image:width']))
  assert.equal(png.readUInt32BE(20), Number(meta['og:image:height']))
})
