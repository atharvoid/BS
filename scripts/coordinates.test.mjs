import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { decodeRings, sphereLongitude } from '../src/three/coordinates.ts'

test('signed coordinate deltas use sign and magnitude, including negative steps', () => {
  const data = btoa(String.fromCharCode(6, 5, 3, 4))
  assert.deepEqual(decodeRings({ counts: [2], data, points: 2 }, 1), [[[3, -2], [2, 0]]])
})

test('the shipped coastline stays within the map and all rings close', () => {
  const { coast, meta } = JSON.parse(readFileSync(new URL('../src/three/geo/land.json', import.meta.url)))
  const rings = decodeRings(coast, meta.quantum)
  assert.equal(rings.length, 491)
  for (const ring of rings) {
    assert.deepEqual(ring.at(-1), ring[0])
    assert.ok(ring.every(([lon, lat]) => Math.abs(lon) <= 180 && Math.abs(lat) <= 90))
  }
})

test('all Natural Earth land boundaries survive packing, including short and enclosed borders', () => {
  const { border, meta } = JSON.parse(readFileSync(new URL('../src/three/geo/land.json', import.meta.url)))
  const lines = decodeRings(border, meta.borderQuantum)
  assert.equal(lines.length, 393)
  assert.ok(lines.some(line => line.length === 2))
  for (const line of lines) {
    assert.ok(line.some(([x, y]) => x !== line[0][0] || y !== line[0][1]))
    for (const [i, [x, y]] of line.entries()) {
      assert.ok(Math.abs(x) <= 180 && Math.abs(y) <= 90)
      if (i) assert.ok(Math.abs(x - line[i - 1][0]) < 2, 'no chord across the map')
    }
  }
})

test('the displaced sphere and the colour map agree at Greenwich and the seam', () => {
  assert.deepEqual([0, .25, .5, .75, 1].map(sphereLongitude), [-90, 0, 90, -180, -90])
})
