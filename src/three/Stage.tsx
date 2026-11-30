import { useMotionWindow, useDeferred3D } from './render-budget'
import { useCompactLayout } from '../components/useCompactLayout'
import { webglAvailable } from './webgl'
import React from 'react'
import { introActive, isGlobeHeld, onIntroChange } from '../components/intro-state'
import { onVeilChange, veilActive } from '../components/veil-state'
import { SceneContext } from './SceneSession'
import { releasePerformance, useSceneStill, watchPerformance } from './performance'

/* ==========================================================================
   **This module must not import `@react-three/fiber` or `three`.**
   Both pages import `Stage` statically, so one import of the renderer here is
   enough to put the whole 918 kB three chunk in the entry bundle and fetch it
   on `/privacy` — a page with no 3D at all. Everything that needs the renderer
   lives below the boundary, in `StageCanvas`, `FrameReporting` or `StageScene`.

   Stage: the shell every 3D scene sits in.

   - the three.js bundle is imported lazily, so it never delays first paint
   - mounts only when the stage scrolls near the viewport
   - stops rendering entirely when off screen (frameloop="never")
   - holds a static frame when the device cannot animate smoothly
   - degrades to a styled still when WebGL is unavailable

   Illustrations can turn by dragging. Automatic motion can settle into
   an on-demand frame without removing the scene.
   ========================================================================== */

const loadStageCanvas = () => import('./StageCanvas')
const StageCanvas = React.lazy(loadStageCanvas)

type StageProps = {
  /** The scene. Omitted when `load` is given instead. */
  children?: React.ReactNode
  className?: string
  /** Camera distance; scenes are framed for this. */
  z?: number
  fov?: number
  fallback?: React.ReactNode
  style?: React.CSSProperties
  label: string
  /** Keep the exact scene/buffer across offscreen visits; pause rather than rebuild. */
  stableVisual?: boolean
  finiteMotion?: boolean
  continuous?: boolean
  /** Show `fallback` while the scene loads (true), or only when 3D is
   *  unavailable (false). Use false when the still cannot match the live
   *  scene exactly, so the hand-over is never a visible change of size. */
  posterWhileLoading?: boolean
}

/** How long a canvas may sit off screen before it is released. Browsers cap the
 *  number of live WebGL contexts, so a stage that is well out of view gives its
 *  context back; it is rebuilt from the already-loaded three.js bundle in a few
 *  milliseconds when it returns.
 *
 *  Two seconds, not immediately: scrolling past a stage and straight back is a
 *  common gesture, and rebuilding in between would show a blank frame at the
 *  exact moment the visitor is looking. Short enough that the contexts are back
 *  well before another stage wants one — the home page has two, and a page
 *  transition replaces both. */
const DORMANT_AFTER_MS = 2000

class Boundary extends React.Component<
  { fallback?: React.ReactNode; children: React.ReactNode; onError: () => void },
  { failed: boolean }
> {
  state = { failed: false }
  static getDerivedStateFromError() {
    return { failed: true }
  }
  componentDidCatch(err: unknown) {
    this.props.onError()
    if (import.meta.env.DEV) console.warn('[stage] falling back:', err)
  }
  render() {
    if (this.state.failed) return this.props.fallback ?? null
    return this.props.children
  }
}

/**
 * Renders a scene only while its stage is live.
 *
 * A stage is live while it is near the viewport, or for a couple of seconds
 * after it leaves. Pulling the scenes out through this boundary is what lets
 * the three bundle, the models and the generated textures load on demand
 * instead of with the first paint: the page's own markup, headings, links and
 * form controls are static imports and never wait for any of it.
 */
export function StageScene({ children }: { children: React.ReactNode }) {
  const live = React.useContext(LiveContext)
  if (!live) return null
  return (
    <React.Suspense fallback={null}>
      <StageCanvas
        visible={live.visible}
        still={live.still}
        z={live.z}
        fov={live.fov}
        onContextLost={live.onContextLost}
        onReady={live.onReady}
      >
        {children}
      </StageCanvas>
    </React.Suspense>
  )
}

type Live = {
  visible: boolean
  still: boolean
  z: number
  fov: number
  /** Told when the GPU drops the context, so the stage can rebuild. */
  onContextLost: () => void
  onReady: () => void
}

const LiveContext = React.createContext<Live | null>(null)

/** The scene content for a stage, loaded on demand. */
function LazyScene({ load, fallback }: { load: LiveLoader; fallback?: React.ReactNode }) {
  return (
    <React.Suspense fallback={fallback ?? null}>
      <LoadedScene load={load} />
    </React.Suspense>
  )
}

export type LiveLoader = () => Promise<{ default: React.ComponentType }>

function LoadedScene({ load }: { load: LiveLoader }) {
  const [Scene, setScene] = React.useState<React.ComponentType | null>(null)
  React.useEffect(() => {
    let alive = true
    Promise.all([load(), loadStageCanvas()]).then(([mod]) => {
      if (alive) setScene(() => mod.default)
    }).catch(() => {
      /* A scene that cannot load leaves its fallback in place; the stage is
         decoration over static markup that is already on screen. */
    })
    return () => {
      alive = false
    }
  }, [load])
  if (!Scene) return null
  return <Scene />
}

export function Stage({
  children,
  className,
  z = 6,
  fov = 38,
  fallback,
  style,
  label,
  load,
  stableVisual = false,
  finiteMotion = false,
  continuous = false,
  posterWhileLoading = true,
}: StageProps & { load?: LiveLoader }) {
  const host = React.useRef<HTMLDivElement>(null)
  const [near, setNear] = React.useState(false)
  const [visible, setVisible] = React.useState(false)
  const [capable] = React.useState(webglAvailable)
  const deferred = useDeferred3D()
  const ok = capable && !deferred
  const [mounted, setMounted] = React.useState(false)
  const [pageVisible, setPageVisible] = React.useState(!document.hidden)
  const compact = useCompactLayout()
  const openingHold = React.useSyncExternalStore(onIntroChange, continuous ? isGlobeHeld : introActive, () => false)
  /* The globe's first start waits until the logo has drawn itself. The
     drawing is animated on the main thread, and starting the scene there
     (running the three.js module, building the globe, compiling its shaders)
     took over 100 ms of it at a time, so the logo stuttered as it drew. The
     flight into the header and the reveal after it run off the main thread,
     so the scene can start under them without either one noticing. Once the
     scene has started it stays; a replayed opening only holds it still. */
  const [started, setStarted] = React.useState(false)
  const introHold = continuous && openingHold && !started
  // While the page-change veil covers the page, the scene waits (veil-state.ts).
  const veiled = React.useSyncExternalStore(onVeilChange, veilActive, () => false)
  const [drawn, setDrawn] = React.useState(false)
  /* The still image leaves by fading, not by vanishing. The live scene is
     drawn underneath first, so the hand-over is a short dissolve: if the
     live frame differs from the still by a pixel or a shade, the eye reads a
     settle, not a flicker. */
  const [posterGone, setPosterGone] = React.useState(false)
  React.useEffect(() => {
    if (!drawn) { setPosterGone(false); return }
    const t = window.setTimeout(() => setPosterGone(true), 420)
    return () => window.clearTimeout(t)
  }, [drawn])
  const onReady = React.useCallback(() => setDrawn(true), [])
  const [failed, setFailed] = React.useState(false)
  const onError = React.useCallback(() => { setDrawn(false); setFailed(true) }, [])
  const timedMotion = !continuous && (compact || finiteMotion)
  const settled = useMotionWindow(label, drawn && visible && pageVisible, timedMotion)
  const adaptiveStill = useSceneStill()
  const still = openingHold || (!continuous && (adaptiveStill || settled))
  const id = React.useId()
  const invalidate = React.useRef<() => void>(() => {})
  const session = React.useMemo(() => ({ id, still, invalidate }), [id, still])
  const dormant = React.useRef<number | undefined>(undefined)
  /* The observer callback below is built once and must not be rebuilt on every
     mount change, so it cannot read `mounted` from its closure — that copy is
     frozen at the value it had on the render that created the observer, and a
     stage that has since mounted would take the "was never mounted" branch and
     never schedule its release. The ref is the live value. */
  React.useEffect(() => { if (!mounted || !ok) setDrawn(false) }, [mounted, ok])
  const mountedRef = React.useRef(false)
  React.useEffect(() => {
    mountedRef.current = mounted
  }, [mounted])

  /* A lost context is the one failure the fallback cannot catch: the canvas
     stays in the DOM, keeps its size, and simply stops drawing, so the stage
     would sit there as a blank rectangle. Listening for the event means the
     stage can be torn down and rebuilt — which is what a restore needs anyway,
     because the React tree's GPU resources are gone with the context.
     `remount` is a key on the canvas, not a state flag. */
  const [remount, setRemount] = React.useState(0)
  const losses = React.useRef(0)
  const dead = React.useRef(false)
  const onContextLost = React.useCallback(() => {
    setDrawn(false)
    /* Rebuilding is not immediate. A lost context stays lost for the rest of the
       task that lost it — the renderer still holds the dead object, and any
       draw or shader upload against it throws (`shaderSource: parameter 1 is not
       of type WebGLShader`). Remounting on the next frame removes the canvas
       first, so React disposes the old renderer before a new one is built.
       Retry once for this stage instance. A second loss keeps the fallback
       rather than rebuilding a context repeatedly on an unstable device. */
    if (++losses.current > 1) {
      dead.current = true
      setMounted(false)
      return
    }
    window.requestAnimationFrame(() => setRemount((n) => n + 1))
  }, [])

  /* While this stage is mounted and near the viewport, its frames are what the
     quality sampler reads. The sampler is reference counted in performance.ts,
     so several stages can be open at once without one closing the measurement
     the others depend on. */
  React.useEffect(() => {
    /* Measure only while this stage is actually drawing. A sampler that keeps
       running over the footer would be reading the frame rate of nothing. */
    if (!near || !visible || !pageVisible || still) return
    watchPerformance()
    return () => releasePerformance()
  }, [near, visible, pageVisible, still])

  React.useEffect(() => {
    const update = () => setPageVisible(!document.hidden)
    document.addEventListener('visibilitychange', update)
    return () => document.removeEventListener('visibilitychange', update)
  }, [])

  /* Is the stage actually on screen right now?

     This is read directly from layout rather than trusted to the observer
     alone: an observer only reports *crossings*, so a stage that is scrolled
     into view, or that is already on screen when it mounts, can sit with a
     stale "not visible" and never draw. The observer is still what wakes a
     dormant stage up, and still the cheap path for the common case. */
  const measureVisibility = React.useCallback(() => {
    const el = host.current
    if (!el) return
    const r = el.getBoundingClientRect()
    const onScreen = r.bottom > -80 && r.top < window.innerHeight + 80 && r.bottom > 0
    setVisible(onScreen)
    if (r.top < window.innerHeight && r.bottom > 0) setNear(true)
  }, [])

  React.useEffect(() => {
    const el = host.current
    if (!el) return

    measureVisibility()

    /* A layout change can move a stage on or off screen without any scrolling
       (an image settling, a font swapping in, the intro clearing), so the
       rect is re-read on resize and whenever the page height changes. */
    const observer = new ResizeObserver(measureVisibility)
    observer.observe(el)
    observer.observe(document.body)
    window.addEventListener('resize', measureVisibility)

    const io = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setNear(true)
          window.clearTimeout(dormant.current)
          setMounted(true)
        } else if (mountedRef.current && (!stableVisual || compact)) {
          window.clearTimeout(dormant.current)
          dormant.current = window.setTimeout(() => setMounted(false), DORMANT_AFTER_MS)
        }
        measureVisibility()
      },
      { rootMargin: '320px 0px', threshold: 0 },
    )
    io.observe(el)
    return () => {
      io.disconnect()
      observer.disconnect()
      window.removeEventListener('resize', measureVisibility)
      window.clearTimeout(dormant.current)
    }
    // `mounted` is read through `mountedRef` so that this observer is built once.
  }, [measureVisibility, stableVisual, compact])

  /* Scrolling off screen must stop the drawing; scrolling back must resume it.
     Passive, because this only ever reads geometry. */
  React.useEffect(() => {
    let queued = false
    const onScroll = () => {
      if (queued) return
      queued = true
      requestAnimationFrame(() => {
        queued = false
        measureVisibility()
      })
    }
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [measureVisibility, stableVisual, compact])

  const sceneOn = ok && near && mounted && !veiled && !introHold
  React.useEffect(() => { if (sceneOn) setStarted(true) }, [sceneOn])

  return (
    <SceneContext.Provider value={session}>
      <div ref={host} className={className} style={style} data-webgl={ok}>
        {!posterGone && (posterWhileLoading || !ok || failed || dead.current) && <div className="scene-poster" data-leaving={drawn}>{fallback}</div>}
        {ok ? (
          sceneOn ? (
            <Boundary onError={onError}>
              <LiveContext.Provider value={{ visible: visible && pageVisible, still, z, fov, onContextLost, onReady }}>
                <React.Suspense fallback={null} key={remount}>
                  {load ? <LazyScene load={load} /> : children}
                </React.Suspense>
              </LiveContext.Provider>
            </Boundary>
          ) : null
        ) : null}
        {label ? <span className="visually-hidden" role="img" aria-label={ok ? label : label.replace("Interactive ", "Illustrative ").replace(" Drag to turn it.", "")} /> : null}
      </div>
    </SceneContext.Provider>
  )
}
