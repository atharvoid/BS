/* ==========================================================================
   Download the globe during the logo opening, without running it.

   **This module must not import `three` or `@react-three/fiber`** (see the
   note at the top of Stage.tsx): the page imports it statically.

   The globe's start still waits for the drawing to finish (Stage.tsx), because
   running the three.js module and building the sphere would stall the draw.
   Fetching is different: it happens off the main thread. So the bytes are
   requested as the opening starts, and by the time the scene is allowed to
   start, three.js and the geography are already here.

   - Code: `<link rel="modulepreload">` for each chunk listed by the build in
     `#globe-chunks` (vite.config.ts). The browser fetches and compiles them; it
     does not run them until `import()` asks.
   - Geography: fetched once here; geo.ts reads the same bytes through
     `geoBytes()`, so nothing is downloaded twice.
   ========================================================================== */

export const GEO_URLS = {
  json: new URL('./geo/land.json', import.meta.url).href,
  png: new URL('./geo/land.png', import.meta.url).href,
  mask: new URL('./geo/land.mask', import.meta.url).href,
} as const

const fetched = new Map<string, Promise<ArrayBuffer>>()

/** The bytes of one geography file: fetched once, shared by every reader. */
export function geoBytes(url: string): Promise<ArrayBuffer> {
  let bytes = fetched.get(url)
  if (!bytes) {
    bytes = fetch(url).then((res) => {
      if (!res.ok) throw new Error(`Could not load ${url}`)
      return res.arrayBuffer()
    })
    /* A failed prefetch must not poison the real load: forget it, so the
       globe's own request tries again. */
    bytes.catch(() => fetched.delete(url))
    fetched.set(url, bytes)
  }
  return bytes
}

let started = false

/** Start downloading the globe's code and geography. Safe to call repeatedly. */
export function prefetchGlobe() {
  if (started || typeof document === 'undefined') return
  started = true
  const list = document.getElementById('globe-chunks')?.textContent
  let chunks: string[] = []
  try { chunks = list ? JSON.parse(list) : [] } catch { /* no list: development */ }
  for (const href of chunks) {
    if (document.head.querySelector(`link[rel="modulepreload"][href="${href}"]`)) continue
    const link = document.createElement('link')
    link.rel = 'modulepreload'
    link.href = href
    document.head.appendChild(link)
  }
  for (const url of Object.values(GEO_URLS)) geoBytes(url).catch(() => {})
}
