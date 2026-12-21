import React from 'react'
import * as THREE from 'three'
import { useFrame, useThree } from '@react-three/fiber'
import { reportFrame, reportStall, useQuality } from './performance'

/* Before the first frame, everything the scene will ever draw is prepared:
   every texture uploaded and every material's shaders compiled.

   - Compiled in parallel, off the main thread (three.js compileAsync, using
     the browser's parallel shader compilation where it has it). Linking the
     shaders the ordinary way blocked the page for about 440 ms on arrival at
     Textiles, just after the page-change cloth had lifted.
   - All of it, including what is out of view at first: the globe is parked
     off screen until its entrance, so without this its first frame of flight
     compiled its shaders and stuttered.

   Until it is done the scene draws nothing and its still image stays up. */
async function prepareGpu(gl: THREE.WebGLRenderer, scene: THREE.Object3D, camera: THREE.Camera) {
  try {
    const seen = new Set<THREE.Texture>()
    scene.traverse((object) => {
      const material = (object as THREE.Mesh).material as THREE.Material | THREE.Material[] | undefined
      if (!material) return
      for (const m of Array.isArray(material) ? material : [material]) {
        for (const value of Object.values(m)) {
          if (value instanceof THREE.Texture && !seen.has(value)) { seen.add(value); gl.initTexture(value) }
        }
        const uniforms = (m as THREE.ShaderMaterial).uniforms
        if (uniforms) for (const u of Object.values(uniforms)) {
          const value = (u as { value?: unknown })?.value
          if (value instanceof THREE.Texture && !seen.has(value)) { seen.add(value); gl.initTexture(value) }
        }
      }
    })
    if (typeof gl.compileAsync === 'function') await gl.compileAsync(scene, camera)
    else gl.compile(scene, camera)
  } catch {
    /* Preparation is only an optimisation; drawing prepares what it needs. */
  }
}

/** Own the actual draw, so sampled frames are rendered frames, including 30Hz. */
export function SceneFrames({ prepared = true, animated, redrawOn, onReady }: {
  prepared?: boolean
  animated: boolean
  redrawOn?: string
  onReady?: () => void
}) {
  const { gl, scene, camera, invalidate, viewport, size } = useThree()
  const quality = useQuality()
  const last = React.useRef(0)
  const frames = React.useRef(0)
  const pending = React.useRef(0)
  const layoutChanged = React.useRef(false)
  const ready = React.useRef(onReady)
  ready.current = onReady
  const gpu = React.useRef<'idle' | 'preparing' | 'ready'>('idle')
  React.useLayoutEffect(() => {
    last.current = 0
    if (prepared) invalidate()
  }, [animated, prepared, quality, invalidate, viewport.dpr, size.width, size.height])
  React.useEffect(() => () => cancelAnimationFrame(pending.current), [])
  React.useLayoutEffect(() => {
    if (!redrawOn) return
    const redraw = () => {
      layoutChanged.current = true
      invalidate()
    }
    window.addEventListener(redrawOn, redraw)
    return () => window.removeEventListener(redrawOn, redraw)
  }, [redrawOn, invalidate])
  useFrame(() => {
    if (!prepared) return
    const now = performance.now()
    const target = quality === 'high' ? 60 : 30
    if (!layoutChanged.current && animated && last.current && now - last.current < 1000 / target - 2) { invalidate(); return }
    if (gpu.current !== 'ready') {
      if (gpu.current === 'idle') {
        gpu.current = 'preparing'
        void prepareGpu(gl, scene, camera).then(() => {
          gpu.current = 'ready'
          invalidate()
        })
      }
      return
    }
    layoutChanged.current = false
    gl.render(scene, camera)
    if (animated && last.current) {
      reportFrame(now - last.current, target)
      reportStall(now - last.current)
    }
    last.current = now
    if (++frames.current === 2) pending.current = requestAnimationFrame(() => ready.current?.())
    if (animated || frames.current < 2) invalidate()
  }, 1)
  return null
}
