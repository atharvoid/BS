export type PackedLines = {
  counts: number[]
  data: string
  points: number
}

/** Decode one packed line set into rings of lon/lat degrees. */
export function decodeRings(packed: PackedLines, q: number): number[][][] {
  const bytes = Uint8Array.from(atob(packed.data), (c) => c.charCodeAt(0))
  const rings: number[][][] = []
  let i = 0
  let x = 0
  let y = 0

  const readVarint = () => {
    let shift = 0
    let value = 0
    for (;;) {
      const b = bytes[i++]
      value |= (b & 0x7f) << shift
      if (!(b & 0x80)) break
      shift += 7
    }
    // build-geo.mjs stores the sign in bit zero and the magnitude above it.
    return value & 1 ? -(value >>> 1) : value >>> 1
  }

  for (const count of packed.counts) {
    const ring: number[][] = []
    for (let k = 0; k < count; k++) {
      x += readVarint()
      y += readVarint()
      ring.push([x / q, y / q])
    }
    rings.push(ring)
  }
  return rings
}

/** Three's sphere starts at 90°W. Its V coordinate increases northward. */
export function sphereLongitude(u: number) {
  return ((u + 0.25) % 1) * 360 - 180
}
