/** Renderer-free policy: page content never imports Three through this file. */
export const PHONE_MOTION_MS = 4500
export const COMPACT_QUERY = '(max-width: 980px), (max-height: 479px)'
export function productYaw(seconds: number, speed: number) {
  return .7 + seconds * speed
}
export function mobileMotionDone(start: number, now: number) { return now - start >= PHONE_MOTION_MS }
export function drawingDpr(desired: number, width: number, height: number, budget: number, compact: boolean) {
  return Math.min(desired, compact ? 2 : desired, Math.sqrt(budget / Math.max(1, width * height)))
}
export function motionOwner(entries: { id: string; score: number }[]) {
  return entries.filter(e => e.score > 0).sort((a, b) => b.score - a.score)[0]?.id ?? null
}
export function horizontalIntent(dx: number, dy: number): 'pending' | 'scroll' | 'rotate' {
  if (Math.max(Math.abs(dx), Math.abs(dy)) < 7) return 'pending'
  return Math.abs(dx) > Math.abs(dy) * 1.2 ? 'rotate' : 'scroll'
}

/** Sphere segments for the carved globe. The full 256x160 mesh (41k vertices)
 *  is carved vertex by vertex on the CPU before the first frame; on a phone
 *  screen the globe is small enough that 176x110 (19k) reads the same, and a
 *  low-end device (four cores or fewer, or 4 GB or less) gets it at any size. */
export const PHONE_GLOBE_QUERY = '(max-width: 760px)'
export function globeSegments(phone: boolean, cores = 8, memoryGb = 8): [number, number] {
  return phone || cores <= 4 || memoryGb <= 4 ? [176, 110] : [256, 160]
}
