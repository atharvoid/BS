import { defineConfig, type Plugin } from 'vite'
import react from '@vitejs/plugin-react'
import { sitePages } from './scripts/site-pages.ts'

/* Lists the globe's code chunks (HeroScene, StageCanvas and everything they
   import that the entry does not) in a JSON data block in index.html, so
   `prefetchGlobe()` can start downloading them during the logo opening without
   running them. A data block is not a script, so the CSP and its hash test are
   untouched. Build only: in development the list is absent and nothing is
   prefetched. */
function globeChunkList(): Plugin {
  let base = '/'
  return {
    name: 'globe-chunk-list',
    apply: 'build',
    configResolved(config) { base = config.base },
    transformIndexHtml: {
      order: 'post',
      handler(_html, ctx) {
        const bundle = ctx.bundle
        if (!bundle) return
        const chunks = Object.values(bundle).filter((c) => c.type === 'chunk')
        const entryLoaded = new Set<string>()
        for (const c of chunks) if (c.isEntry) { entryLoaded.add(c.fileName); c.imports.forEach((i) => entryLoaded.add(i)) }
        const files = new Set<string>()
        const visit = (fileName: string) => {
          if (files.has(fileName) || entryLoaded.has(fileName)) return
          files.add(fileName)
          const c = bundle[fileName]
          if (c?.type === 'chunk') c.imports.forEach(visit)
        }
        for (const c of chunks) {
          if (/src\/three\/(HeroScene|StageCanvas)\.tsx$/.test(c.facadeModuleId ?? '')) visit(c.fileName)
        }
        if (!files.size) return
        return [{
          tag: 'script',
          attrs: { type: 'application/json', id: 'globe-chunks' },
          children: JSON.stringify([...files].map((f) => base + f)),
          injectTo: 'head',
        }]
      },
    },
  }
}

export default defineConfig({
  plugins: [react(), globeChunkList(), sitePages()],
  server: { port: 5173, strictPort: true },
  preview: { port: 4173 },
  build: {
    target: 'es2020',
    assetsInlineLimit: 2048,
    // The `three` chunk (~920 kB, ~245 kB gzipped) is only fetched when a 3D
    // stage mounts, never on first paint, so the default 500 kB warning is
    // noise. Kept just above it so real growth still shows up.
    chunkSizeWarningLimit: 1000,
    rollupOptions: {
      output: {
        manualChunks(id: string) {
          if (id.includes('node_modules')) {
            if (
              id.includes('three') ||
              id.includes('@react-three') ||
              id.includes('zustand') ||
              id.includes('suspend-react') ||
              id.includes('its-fine')
            ) {
              return 'three'
            }
            if (id.includes('react-router') || id.includes('react-dom') || id.includes('/react/')) {
              return 'react'
            }
          }
          return undefined
        },
      },
    },
  },
})
