import { globeYaw, globeUserYaw } from './globe-pose'
import { globeFrame, CAPTURE_RADIUS } from './globe-frame'
import { useSceneDrag } from './useSceneDrag'
import { onIntroChange, isGlobeHeld, introPhase, claimGlobeEntrance, setGlobeEntrance } from '../components/intro-state'
import { createGlobeGate } from './globe-gate'
import { useSceneSession } from './SceneSession'
import { globeSegments, PHONE_GLOBE_QUERY } from './render-policy'
import React from 'react'
import * as THREE from 'three'
import { useFrame, useThree } from '@react-three/fiber'
import { Studio } from './objects'
import { createDrag } from './drag'
import { reducedMotion } from './motion'
import { raycastGlobe } from './globe-raycast'
import {
  carveVertex,
  decodeRings,
  getLandMask,
  greatCircle,
  loadGeo,
  llToVec,
  ringsToGeometry,
  loadMaskPixels,
  sampleMask,
  subdivideLL,
} from './geo'

/* ==========================================================================
   GlobeScene — a real Earth, built from real geography.

   Everything here is driven by Natural Earth 1:5-m coastline data: the mask
   gives the land its fill, the vectors give it a crisp edge, and the shader
   carves the continents so they stand proud of the sea. Fixed points are true
   coordinates; routes are true great circles.

   Cost: one sphere, two line meshes, one marker mesh. All animation is
   uniform-driven, so a frame costs a handful of writes.
   ========================================================================== */

/* -------------------------------------------------------------------------- */
/* Geography the business actually cares about                                 */
/* -------------------------------------------------------------------------- */

/** Textile centres in the two initial sourcing areas. Exact coordinates. */
export const ORIGINS = [
  { name: 'Tamil Nadu', lon: 77.34, lat: 11.1 },
  { name: 'Gujarat', lon: 72.57, lat: 23.02 },
] as const

/**
 * Where material goes. Each is a real destination market, not decoration, and
 * the pairs are the routes a sourcing business would actually quote.
 */
export const ROUTES: { to: [number, number]; hue: 'saffron' | 'madder' | 'verdigris' }[] = [
  { to: [78.47, 17.38], hue: 'madder' }, // Hyderabad, inland
  { to: [80.27, 13.08], hue: 'verdigris' }, // Chennai, coast
  { to: [106.66, 10.76], hue: 'saffron' }, // Ho Chi Minh City
  { to: [77.21, 28.61], hue: 'madder' }, // Delhi
  { to: [55.27, 25.2], hue: 'verdigris' }, // Dubai
  { to: [4.9, 52.37], hue: 'saffron' }, // Amsterdam
  { to: [-0.13, 51.51], hue: 'madder' }, // London
  { to: [9.19, 45.46], hue: 'verdigris' }, // Milan
  { to: [79.86, 6.93], hue: 'madder' }, // Colombo
  { to: [90.41, 23.81], hue: 'verdigris' }, // Dhaka
  { to: [103.82, 1.35], hue: 'saffron' }, // Singapore
  { to: [151.21, -33.87], hue: 'verdigris' }, // Sydney
  { to: [-74.0, 40.71], hue: 'saffron' }, // New York
  { to: [72.88, 19.08], hue: 'madder' }, // Mumbai
]

/** Camera direction in the globe's own frame, shared by every line shader. */
function useMemoCam() {
  return React.useMemo(() => ({ uCam: { value: new THREE.Vector3(0, 0, 8) } }), [])
}

/* -------------------------------------------------------------------------- */
/* Shaders                                                                     */
/* -------------------------------------------------------------------------- */

/* Dye-house palette: the sea is the indigo vat, the land is undyed cotton.
   (Was navy and tan, which read as gold on the light hero.) */
const OCEAN = '#263454'
const OCEAN_DEEP = '#162038'
const LAND_LOW = '#c9bda5'
const LAND_HIGH = '#f2ebdd'
const COAST_LIGHT = '#faf5ea'

const globeVert = /* glsl */ `
  varying vec2 vUv;
  varying vec3 vNormalW;
  varying vec3 vViewDir;
  void main() {
    vUv = uv;
    vec4 world = modelMatrix * vec4(position, 1.0);
    vNormalW = normalize(mat3(modelMatrix) * normal);
    vViewDir = normalize(cameraPosition - world.xyz);
    gl_Position = projectionMatrix * viewMatrix * world;
  }
`

const globeFrag = /* glsl */ `
  precision highp float;
  uniform sampler2D uMask;
  uniform vec2 uMaskSize;
  /* The mask is an equirectangular image with u = 0 at 180W. three's sphere
     UVs start a quarter turn earlier, so the lookup is shifted rather than
     the whole world being rotated. */
  const float MASK_SHIFT = 0.25;
  uniform vec3 uOcean;
  uniform vec3 uOceanDeep;
  uniform vec3 uLandLow;
  uniform vec3 uLandHigh;
  uniform vec3 uCoast;
  uniform float uTime;
  uniform vec3 uSunDir;

  varying vec2 vUv;
  varying vec3 vNormalW;
  varying vec3 vViewDir;

  /* A soft, wide sample of the mask, used as a height field for the bevel. */
  float maskAt(vec2 uv) {
    return texture2D(uMask, vec2(fract(uv.x + MASK_SHIFT), uv.y)).r;
  }

  void main() {
    float land = maskAt(vUv);

    /* Slope of the coverage: zero inland, non-zero only near a coast. That is
       all the information needed to fake a raised plateau without a real
       elevation dataset. */
    vec2 px = 1.0 / uMaskSize;
    float l = maskAt(vUv - vec2(px.x * 2.0, 0.0));
    float r = maskAt(vUv + vec2(px.x * 2.0, 0.0));
    float d = maskAt(vUv - vec2(0.0, px.y * 2.0));
    float u = maskAt(vUv + vec2(0.0, px.y * 2.0));
    vec2 slope = vec2(r - l, u - d);

    /* Bevel: land lifts toward its interior, coasts sit a touch lower. */
    float inland = smoothstep(0.55, 0.92, land);
    float height = land * (0.55 + 0.45 * inland);

    /* Perturb the normal along the slope, so coasts catch the light like a
       carved relief rather than a printed map. */
    vec3 n = normalize(vNormalW);
    vec3 tangentX = normalize(cross(n, vec3(0.0, 1.0, 0.0)) + vec3(1e-5));
    vec3 tangentY = normalize(cross(n, tangentX));
    n = normalize(n - (tangentX * slope.x + tangentY * slope.y) * 0.12 * land);

    float diff = clamp(dot(n, normalize(uSunDir)), 0.0, 1.0);
    float terminator = smoothstep(-0.45, 0.55, dot(normalize(vNormalW), normalize(uSunDir)));
    float rim = 1.0 - clamp(dot(normalize(vNormalW), normalize(vViewDir)), 0.0, 1.0);

    /* Sea: two tones and a faint banding so it never reads as flat paint. */
    float seaBand = 0.5 + 0.5 * sin(vUv.y * 90.0 + vUv.x * 26.0);
    vec3 sea = mix(uOceanDeep, uOcean, 0.45 + 0.3 * seaBand);
    /* A faint sheen toward the limb, so the ocean reads as a surface with a
       horizon rather than a flat panel. */
    sea += vec3(0.1, 0.16, 0.24) * pow(rim, 2.0) * 0.5;

    /* Land: elevation ramp, warm in the light, cooler in shadow. */
    vec3 ground = mix(uLandLow, uLandHigh, clamp(height * (0.55 + diff * 0.75), 0.0, 1.0));

    /* A bright hairline where land meets sea, following the mask edge. */
    float edge = smoothstep(0.05, 0.0, abs(land - 0.5));
    ground = mix(ground, uCoast, edge * 0.45);

    vec3 color = mix(sea, ground, smoothstep(0.42, 0.58, land));

    /* Shade: a fixed sun, plus a soft ambient so the night side stays legible
       rather than going black. */
    color *= 0.76 + 0.34 * diff;
    /* Night side stays readable: a cool ambient rather than a black hole. */
    color += vec3(0.055, 0.075, 0.11) * (1.0 - terminator) * 0.85;

    /* Atmosphere: a thin cool halo at the limb. */
    color += vec3(0.32, 0.46, 0.62) * pow(rim, 3.2) * 0.55;

    /* Very slight grain, so large flat areas do not band. */
    float grain = fract(sin(dot(vUv * uMaskSize, vec2(12.9898, 78.233))) * 43758.5453);
    color += (grain - 0.5) * 0.012;

    gl_FragColor = vec4(color, 1.0);
  }
`

/* -------------------------------------------------------------------------- */
/* Routes: great circles with a travelling comet                               */
/* -------------------------------------------------------------------------- */

const ROUTE_HEX: Record<string, string> = {
  saffron: '#f0b26a',
  madder: '#e0705a',
  verdigris: '#79c4a8',
}

/**
 * Routes as thin ribbons with a travelling comet.
 *
 * A WebGL line is one pixel wide and cannot be widened, which reads as a
 * hairline sketch. A ribbon is a real strip of geometry, so it can carry a
 * colour, a glow and a gradient along its length: the head of the comet is
 * bright, the tail trails off behind it, and the whole thing fades as it turns
 * away from the camera so nothing shows through the ocean.
 */
function RouteLines({ uniforms }: { uniforms: { uTime: THREE.IUniform<number> } }) {
  const group = React.useRef<THREE.Group>(null)
  const camera = useThree((st) => st.camera)

  /* All 28 ribbons in one geometry, so the whole network is one draw call.
     What used to be per-route uniforms (colour, comet offset) is carried on
     the vertices instead; the shader is otherwise unchanged. */
  const geo = React.useMemo(() => {
    const positions: number[] = []
    const alongs: number[] = []
    const normals: number[] = []
    const colors: number[] = []
    const offsets: number[] = []
    const indices: number[] = []
    let n = 0
    for (const from of ORIGINS) {
      for (const route of ROUTES) {
        const pts = greatCircle([from.lon, from.lat], route.to, 1.006, 140)
        const width = 0.0055
        const color = new THREE.Color(ROUTE_HEX[route.hue])
        const offset = (n += 0.19) % 1
        const base = positions.length / 3
        const tan = new THREE.Vector3()
        const nor = new THREE.Vector3()
        const side = new THREE.Vector3()

        for (let i = 0; i < pts.length; i++) {
          const prev = pts[Math.max(0, i - 1)]
          const next = pts[Math.min(pts.length - 1, i + 1)]
          tan.subVectors(next, prev).normalize()
          nor.copy(pts[i]).normalize()
          side.crossVectors(tan, nor).normalize().multiplyScalar(width)
          positions.push(pts[i].x - side.x, pts[i].y - side.y, pts[i].z - side.z)
          positions.push(pts[i].x + side.x, pts[i].y + side.y, pts[i].z + side.z)
          const along = i / (pts.length - 1)
          for (let k = 0; k < 2; k++) {
            alongs.push(along)
            normals.push(nor.x, nor.y, nor.z)
            colors.push(color.r, color.g, color.b)
            offsets.push(offset)
          }
        }
        for (let i = 0; i + 1 < pts.length; i++) {
          const a = base + i * 2
          indices.push(a, a + 1, a + 2, a + 1, a + 3, a + 2)
        }
      }
    }
    const geo = new THREE.BufferGeometry()
    geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3))
    geo.setAttribute('aAlong', new THREE.Float32BufferAttribute(alongs, 1))
    geo.setAttribute('aNormal', new THREE.Float32BufferAttribute(normals, 3))
    geo.setAttribute('aColor', new THREE.Float32BufferAttribute(colors, 3))
    geo.setAttribute('aOffset', new THREE.Float32BufferAttribute(offsets, 1))
    geo.setIndex(indices)
    geo.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1.3)
    return geo
  }, [])

  const material = React.useMemo(
    () =>
      new THREE.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
        uniforms: {
          uTime: uniforms.uTime,
          uCam: { value: new THREE.Vector3(0, 0, 8) },
        },
        vertexShader: /* glsl */ `
          attribute float aAlong;
          attribute vec3 aNormal;
          attribute vec3 aColor;
          attribute float aOffset;
          varying float vAlong;
          varying float vFacing;
          varying vec3 vColor;
          varying float vOffset;
          uniform vec3 uCam;
          void main() {
            vAlong = aAlong;
            vColor = aColor;
            vOffset = aOffset;
            /* Camera direction expressed in the globe's own frame, supplied
               from the CPU so no matrix inverse is needed in the shader. */
            vFacing = dot(normalize(aNormal), normalize(uCam));
            gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
          }
        `,
        fragmentShader: /* glsl */ `
          precision highp float;
          uniform float uTime;
          varying float vAlong;
          varying float vFacing;
          varying vec3 vColor;
          varying float vOffset;
          void main() {
            /* The path itself is a hint; the comet is the message. */
            float base = 0.1;

            float head = 0.0;
            for (int i = 0; i < 2; i++) {
              float p = fract(uTime * 0.055 + vOffset + float(i) * 0.5);
              float d = vAlong - p;
              if (d < 0.0) d += 1.0;
              /* sharp head, long fading tail */
              head += exp(-d * 34.0) * 1.1 + exp(-d * 8.0) * 0.28;
            }

            float a = base + head;
            /* Nothing on the far hemisphere. */
            a *= smoothstep(0.015, 0.30, vFacing);
            vec3 c = vColor * (0.55 + head * 1.5);
            gl_FragColor = vec4(c, clamp(a, 0.0, 1.0));
          }
        `,
      }),
    [uniforms.uTime],
  )

  React.useEffect(() => () => {
    material.dispose()
    geo.dispose()
  }, [geo, material])

  useFrame(() => {
    const host = group.current
    if (!host) return
    host.updateWorldMatrix(true, false)
    const cam = material.uniforms.uCam.value as THREE.Vector3
    cam.copy(camera.position)
    host.worldToLocal(cam)
  })

  return (
    <group ref={group}>
      <mesh geometry={geo} material={material} frustumCulled={false} renderOrder={4} />
    </group>
  )
}

/* -------------------------------------------------------------------------- */
/* Marker: a precise point on the surface, with a pulse                       */
/* -------------------------------------------------------------------------- */

function OriginMarker({
  lon,
  lat,
  uniforms,
  phase,
}: {
  lon: number
  lat: number
  uniforms: { uTime: THREE.IUniform<number> }
  phase: number
}) {
  const pos = React.useMemo(() => llToVec(lon, lat, 1.006), [lon, lat])
  const mat = React.useMemo(
    () =>
      new THREE.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        uniforms: { uTime: uniforms.uTime, uPhase: { value: phase } },
        vertexShader: /* glsl */ `
          varying vec2 vP;
          void main() {
            vP = position.xy * 2.0;
            gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
          }
        `,
        fragmentShader: /* glsl */ `
          precision highp float;
          uniform float uTime;
          uniform float uPhase;
          varying vec2 vP;
          void main() {
            float d = length(vP);
            float core = smoothstep(0.30, 0.0, d);
            float ring = 0.0;
            for (int i = 0; i < 2; i++) {
              float t = fract(uTime * 0.28 + uPhase + float(i) * 0.5);
              float r = t * 0.92;
              ring += smoothstep(0.06, 0.0, abs(d - r)) * (1.0 - t) * 0.55;
            }
            float a = core * 0.95 + ring;
            vec3 warm = vec3(1.0, 0.82, 0.58);
            gl_FragColor = vec4(warm, clamp(a, 0.0, 1.0));
          }
        `,
      }),
    [uniforms.uTime, phase],
  )

  React.useEffect(() => () => mat.dispose(), [mat])

  return (
    <mesh position={pos} material={mat}>
      <planeGeometry args={[0.058, 0.058]} />
    </mesh>
  )
}

/* -------------------------------------------------------------------------- */

// One stable promise: geometry, outlines and texture are ready together.
const globeAssets = Promise.all([loadGeo(), loadMaskPixels(), getLandMask()])

function Earth({ uniforms }: { uniforms: { uTime: THREE.IUniform<number>; uSun: THREE.IUniform<THREE.Vector3> } }) {
  const [, px, mask] = React.use(globeAssets)

  /* Carve the sphere itself: every vertex is displaced by the land coverage,
     so continents are real relief rather than a painted-on patch. 256x160 is
     about 41k vertices, which is nothing, and fine enough that the bevel reads
     at hero size. The same mask drives the shading, so the two agree. */
  const geometry = React.useMemo(() => {
    const nav = navigator as Navigator & { deviceMemory?: number }
    const [wide, high] = globeSegments(matchMedia(PHONE_GLOBE_QUERY).matches, nav.hardwareConcurrency, nav.deviceMemory)
    const geometry = new THREE.SphereGeometry(1, wide, high)
    const pos = geometry.attributes.position as THREE.BufferAttribute
    const uv = geometry.attributes.uv as THREE.BufferAttribute
    const v = new THREE.Vector3()
    for (let i = 0; i < pos.count; i++) {
      const lon = uv.getX(i) * 360 - 180
      const lat = 90 - uv.getY(i) * 180
      const r = carveVertex(sampleMask(px.data, px.width, px.height, lon, lat))
      v.fromBufferAttribute(pos, i).normalize().multiplyScalar(r)
      pos.setXYZ(i, v.x, v.y, v.z)
    }
    geometry.computeVertexNormals()
    geometry.computeBoundingSphere()
    return geometry
  }, [px])
  React.useEffect(() => () => geometry.dispose(), [geometry])
  const mat = React.useMemo(
    () =>
      new THREE.ShaderMaterial({
        uniforms: {
          uMask: { value: mask },
          uMaskSize: { value: new THREE.Vector2(1024, 512) },
          uOcean: { value: new THREE.Color(OCEAN) },
          uOceanDeep: { value: new THREE.Color(OCEAN_DEEP) },
          uLandLow: { value: new THREE.Color(LAND_LOW) },
          uLandHigh: { value: new THREE.Color(LAND_HIGH) },
          uCoast: { value: new THREE.Color(COAST_LIGHT) },
          uTime: uniforms.uTime,
          uSunDir: uniforms.uSun,
        },
        vertexShader: globeVert,
        fragmentShader: globeFrag,
      }),
    [mask, uniforms.uTime, uniforms.uSun],
  )

  React.useEffect(() => () => mat.dispose(), [mat])

  return <mesh material={mat} geometry={geometry} />
}

/**
 * Vector coastlines and borders.
 *
 * Built once, then never touched. Occlusion is decided per fragment instead:
 * each vertex carries its own surface normal, the vertex shader dots that
 * against the camera direction expressed in the globe's own frame, and
 * anything pointing away is discarded. A line drawn outside the sphere is
 * never occluded by it, so this is the only way to keep the far hemisphere's
 * coastlines from showing through the ocean, and it costs nothing per frame.
 */
function GeoLines() {
  const [geo] = React.use(globeAssets)
  const state = React.useMemo(() => {
      const coast = ringsToGeometry(
        decodeRings(geo.coast, geo.meta.quantum).map((r) => subdivideLL(r, 0.45)),
      )
      const border = ringsToGeometry(
        decodeRings(geo.border, geo.meta.quantum).map((r) => subdivideLL(r, 0.3)),
      )
      // Normals are just the normalised position: it is a sphere.
      for (const g of [coast, border]) {
        const p = g.getAttribute('position')
        const n = new Float32Array(p.count * 3)
        for (let i = 0; i < p.count; i++) {
          const x = p.getX(i)
          const y = p.getY(i)
          const z = p.getZ(i)
          const l = Math.hypot(x, y, z) || 1
          n[i * 3] = x / l
          n[i * 3 + 1] = y / l
          n[i * 3 + 2] = z / l
        }
        g.setAttribute('normal', new THREE.BufferAttribute(n, 3))
        g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1.2)
      }
      return { coast, border }
  }, [geo])

  React.useEffect(
    () => () => {
      state?.coast.dispose()
      state?.border.dispose()
    },
    [state],
  )

  const uniforms = useMemoCam()

  const mat = React.useCallback(
    (radius: number, opacity: number) =>
      new THREE.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        uniforms: {
          uCam: uniforms.uCam,
          uRadius: { value: radius },
          uOpacity: { value: opacity },
          uTint: { value: new THREE.Color('#f7eeda') },
        },
        vertexShader: /* glsl */ `
          uniform float uRadius;
          uniform vec3 uCam;
          varying float vFacing;
          void main() {
            vFacing = dot(normalize(normal), normalize(uCam));
            vec3 p = normalize(position) * uRadius;
            gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
          }
        `,
        fragmentShader: /* glsl */ `
          precision highp float;
          uniform float uOpacity;
          uniform vec3 uTint;
          varying float vFacing;
          void main() {
            if (vFacing < 0.015) discard;
            /* Fade in over the limb so the outline does not end abruptly. */
            float a = uOpacity * smoothstep(0.015, 0.22, vFacing);
            gl_FragColor = vec4(uTint, a);
          }
        `,
      }),
    [uniforms.uCam],
  )

  const coastMat = React.useMemo(() => mat(1.0105, 0.85), [mat])
  const borderMat = React.useMemo(() => mat(1.0102, 0.2), [mat])
  React.useEffect(
    () => () => {
      coastMat.dispose()
      borderMat.dispose()
    },
    [coastMat, borderMat],
  )

  const group = React.useRef<THREE.Group>(null)
  const camera = useThree((st) => st.camera)

  useFrame(() => {
    // The camera direction has to be re-expressed every frame: the globe turns.
    const host = group.current
    if (!host) return
    host.updateWorldMatrix(true, false)
    const cam = camera.position.clone()
    host.worldToLocal(cam)
    uniforms.uCam.value.copy(cam)
  })

  if (!state) return null

  return (
    <group ref={group}>
      <lineSegments geometry={state.coast} material={coastMat} frustumCulled={false} renderOrder={3} />
      <lineSegments geometry={state.border} material={borderMat} frustumCulled={false} renderOrder={3} />
    </group>
  )
}

/* -------------------------------------------------------------------------- */

export function Globe() {
  const uniforms = React.useMemo(
    () => ({
      uTime: { value: 0 },
      uSun: { value: new THREE.Vector3(-0.62, 0.46, 0.86).normalize() },
    }),
    [],
  )
  /* A static state is decided by the site, not by this scene: a device that
     cannot hold the frame rate is told to hold a still image (performance.ts),
     and reduced motion is honoured the same way. */
  const session = useSceneSession()
  const still = session?.still ?? reducedMotion()
  const drag = React.useMemo(() => createDrag(0.5), [])

  /* Frame the globe on India from the first frame. This has to seed the drag
     state rather than the JSX rotation, because the per-frame loop owns the
     rotation and would overwrite a prop immediately. */
  const startY = React.useMemo(() => {
    // Aim India (78°E, 20°N) directly at the camera.
    const v = llToVec(78, 20, 1)
    return -Math.atan2(v.x, v.z)
  }, [])
  React.useMemo(() => {
    drag.current.y = startY
    drag.target.y = startY
    return null
  }, [drag, startY])

  // Start at India and release the drift as the logo lifts into the header.
  const gate = React.useMemo(() => createGlobeGate(startY), [startY])

  React.useEffect(() => {
    const rewind = () => {
      gate.rewind()
      drag.target.x = 0
      drag.target.y = startY
      drag.current.x = 0
      drag.current.y = startY
      drag.velocity.x = 0
      drag.velocity.y = 0
      uniforms.uTime.value = 0
    }
    /* A fresh page load always starts facing India, whatever the intro is doing
       at this instant, and whatever angle any earlier mount left behind. */
    gate.intro(isGlobeHeld())
    rewind()
    return onIntroChange(() => {
      const held = isGlobeHeld()
      if (held === gate.held()) return
      gate.intro(held)
      if (held) rewind()
      session?.invalidate.current()
    })
  }, [drag, gate, session?.invalidate, startY, uniforms])

  useFrame((_, delta) => {
    const d = Math.min(delta, 1 / 30)
    /* The clock advances whenever the globe is animating. A drag changes the
       angle, never the motion: the comets keep running while the visitor pulls
       the surface around, which is the whole point of a globe you can turn. */
    if (still) return
    gate.advance(d, still, drag.dragging)
    if (!gate.held()) uniforms.uTime.value += d
  })

  const root = React.useRef<THREE.Group>(null)
  useFrame((_, delta) => {
    const d = Math.min(delta, 1 / 30)
    const g = root.current
    if (!g) return
    if (!drag.dragging) drag.target.y += drag.velocity.y * d
    const decay = Math.exp(-3.4 * d)
    drag.velocity.y *= decay
    /* The spin is absolute rather than proportional to the visitor's angle, so
       a drag offsets the globe and the drift carries on from where they left
       it instead of stopping dead. */
    const yaw = globeYaw(drag.target.y, gate.drift())
    drag.current.y = THREE.MathUtils.lerp(drag.current.y, yaw, 1 - Math.exp(-5.6 * d))
    g.rotation.y = drag.current.y
    drag.current.x = THREE.MathUtils.lerp(drag.current.x, drag.target.x, 1 - Math.exp(-5.6 * d))
    g.rotation.x = drag.current.x * 0.55
    g.rotation.z = 0.06
    if (still && (Math.abs(drag.current.y - yaw) > .001 || Math.abs(drag.current.x - drag.target.x) > .001 || Math.abs(drag.velocity.y) > .001)) session?.invalidate.current()
  })

  const bind = useSceneDrag(drag, root, { initialYaw: startY, tilt: 0.5, pitchScale: 0.55, resetPhase: () => {},
    sync: () => {
      const g = root.current
      if (!g) return
      // Store only the user offset. The frame loop adds drift exactly once.
      drag.target.y = globeUserYaw(g.rotation.y, gate.drift())
      drag.current.y = g.rotation.y
      drag.current.x = drag.target.x = g.rotation.x / 0.55
      drag.velocity.x = drag.velocity.y = 0
    },
  })

  return (
    <group
      ref={root}
      raycast={raycastGlobe}
      rotation={[0, startY, 0.04]}
      {...bind}
    >
      <Earth uniforms={uniforms} />
      <GeoLines />
      <RouteLines uniforms={uniforms} />
      {ORIGINS.map((o, i) => (
        <OriginMarker key={o.name} lon={o.lon} lat={o.lat} uniforms={uniforms} phase={i * 0.5} />
      ))}
    </group>
  )
}

/**
 * Places the globe in the hero.
 *
 * The composition is the earlier one: the canvas is the full width of the hero,
 * the globe is drawn large, and its right edge runs past the viewport so it is
 * cropped by the hero rather than sitting politely inside it. A narrow
 * right-hand canvas was what had made the globe small — enlarging the sphere
 * inside a 64%-wide canvas could not have fixed that.
 *
 * Three rules, in this order:
 *
 * 1. size. Diameter is a share of the canvas: 72% of its height, capped at 68%
 *    of its width so a short, wide window cannot make it huge.
 * 2. clearance. The copy column is where the headline and the enquiry action
 *    live. The globe's left edge is kept to the right of it — computed, not
 *    guessed, from the copy's own maximum width — even if that means a smaller
 *    globe on a narrow window.
 * 3. crop. The centre is placed 0.8 of a radius from the right edge, so
 *    roughly a fifth of the sphere is off screen at every desktop size.
 *
 * Below 980px the hero stacks and the globe is centred under the words, at most
 * of the stage's width. That breakpoint is the same one the layout and the
 * navigation use, so the globe no longer shrinks on its own between 900 and
 * 980px while everything around it has already gone compact.
 */
/* The entrance. While the logo draws, the globe waits off-screen to the right.
   When the cover starts to fade it flies in, spinning fast, slows, and lands
   facing India exactly where it rests; the slow drift takes over from there.
   Only on a first load that plays the opening: a later visit to the page, a
   reduced-motion setting, or a still-frame device shows it at rest. */
const ENTRY_S = 1.7
const ENTRY_TURNS = 1.25
const easeOutCubic = (t: number) => 1 - Math.pow(1 - t, 3)
const easeOutQuart = (t: number) => 1 - Math.pow(1 - t, 4)

function Frame({ children, compact = false, capture = false }: { children: React.ReactNode; compact?: boolean; capture?: boolean }) {
  const size = useThree((s) => s.size)
  const viewport = useThree((s) => s.viewport)
  const camera = useThree((s) => s.camera)
  const session = useSceneSession()
  /* The arithmetic lives in globe-frame.ts so the still image can use exactly
     the same numbers and land in exactly the same place. */
  const frame = capture
    ? { radius: CAPTURE_RADIUS, x: 0, y: 0 }
    : globeFrame(size.width, size.height, compact)

  const outer = React.useRef<THREE.Group>(null)
  const spin = React.useRef<THREE.Group>(null)
  /* waiting: parked off-screen; running: flying in (t = start time); done: at rest.
     The entrance is claimed from intro-state, so it plays whenever this scene
     arrives: during the opening (it waits for the cover to lift), or after it
     (it flies in at once). A late scene never pops in at rest. */
  const entry = React.useRef<{ state: 'waiting' | 'running' | 'done'; t: number }>({ state: 'done', t: 0 })
  const claimed = React.useRef(false)
  if (!claimed.current) {
    claimed.current = true
    if (!capture && !reducedMotion() && claimGlobeEntrance('live')) {
      const phase = introPhase()
      entry.current = phase === 'drawing' || phase === 'settling'
        ? { state: 'waiting', t: 0 }
        : { state: 'running', t: performance.now() }
    }
  }

  React.useEffect(() => onIntroChange(() => {
    const phase = introPhase()
    /* The logo was clicked and the opening is replaying: take the entrance again. */
    if (entry.current.state === 'done' && !capture && (phase === 'drawing') && claimGlobeEntrance('live')) {
      entry.current = { state: 'waiting', t: 0 }
      session?.invalidate.current()
    }
    if (entry.current.state === 'waiting' && (phase === 'revealing' || phase === 'idle')) {
      entry.current = { state: 'running', t: performance.now() }
      session?.invalidate.current()
    }
  }), [session, capture])

  useFrame(() => {
    const g = outer.current, r = spin.current
    if (!g || !r) return
    const e = entry.current
    let p = 1
    if (e.state === 'waiting') p = 0
    else if (e.state === 'running') {
      /* Wall-clock time, so a slow device lands on time rather than late. */
      p = Math.min(1, (performance.now() - e.t) / 1000 / ENTRY_S)
      if (p >= 1) {
        e.state = 'done'
        setGlobeEntrance('none')
      }
      session?.invalidate.current()
    }
    /* Off to the right by the width of the view plus the globe, so it starts
       fully out of sight whatever the window shape. */
    const away = viewport.width * 0.5 + frame.radius * 1.2 + Math.max(0, -frame.x)
    g.position.x = frame.x + (1 - easeOutCubic(p)) * away
    g.position.y = frame.y
    /* "Facing India" means facing the camera from where the globe actually
       sits. The globe rests right of centre, so a globe that faced straight
       down the axis showed India near its right-hand edge, while the still
       image (captured centred) showed it in the middle: the swap from still
       to live looked like a different globe. Turning toward the camera makes
       the two the same view. */
    const camZ = camera.position.z
    const aimY = Math.atan2(-frame.x, camZ)
    const aimX = Math.atan2(frame.y, Math.hypot(frame.x, camZ))
    /* Fast spin that slows to nothing, ending on the India-facing angle. */
    r.rotation.y = (1 - easeOutQuart(p)) * ENTRY_TURNS * Math.PI * 2 + aimY
    r.rotation.x = aimX
  })

  return (
    <group ref={outer} scale={frame.radius} position={[frame.x, frame.y, 0]}>
      <group ref={spin}>{children}</group>
    </group>
  )
}

export function GlobeScene({ compact = false, capture = false }: {compact?: boolean; capture?: boolean}) {
  React.use(globeAssets)
  return (
    <>
      <Studio />
      <Frame compact={compact} capture={capture}>
        <Globe />
      </Frame>
    </>
  )
}
