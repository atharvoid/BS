/* Whether the page-change veil is covering the page (RouteVeil.tsx).
 *
 * A 3D stage waits for it before starting its scene: starting a scene can
 * keep the browser busy for a second, and a veil lifted during that second
 * either stalls or uncovers a page that has not painted its words yet. With
 * the scene held back, the veil lifts over a calm page showing the still
 * poster, and the live scene takes over just after. */

let active = false
const listeners = new Set<() => void>()

export const veilActive = () => active

export function setVeilActive(next: boolean) {
  if (active === next) return
  active = next
  listeners.forEach((listener) => listener())
}

export function onVeilChange(listener: () => void) {
  listeners.add(listener)
  return () => { listeners.delete(listener) }
}
