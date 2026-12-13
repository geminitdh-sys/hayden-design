import {
  BufferGeometry, CatmullRomCurve3, DataTexture, Float32BufferAttribute, Group,
  LatheGeometry, LinearFilter, MathUtils, Mesh, Vector2, Vector3,
} from 'three'

const { sin, cos, PI } = Math
const { lerp, smoothstep } = MathUtils
const TAU = 2 * PI
const COLUMNS = 9, ROWS = 4, EDGE = 8
const SIDES = 6 * EDGE

// Radius and height along one meridian. Arc length determines the spacing
// between cell centres, even where the shoulder flares out almost horizontally.
const meridian = new CatmullRomCurve3([
  [.235, .097], [.284, .207], [.424, .468], [.697, .844],
  [.982, 1.223], [1.069, 1.489], [1.036, 1.687], [.905, 1.944],
  [.654, 2.289], [.466, 2.63], [.358, 2.876], [.273, 3.014],
  [.185, 3.099], [.105, 3.133],
].map(([r, y]) => new Vector3(r, y, 0)))

// Cache one meridian. Interpolating here avoids a fresh spline search and
// finite difference for each vertex on the shell and diffuser.
const SAMPLES = 512
const profile = Array.from({ length: SAMPLES + 1 }, (_, i) => {
  const p = meridian.getPointAt(i / SAMPLES)
  const tangent = meridian.getTangentAt(i / SAMPLES)
  return { r: p.x, y: p.y, dr: -tangent.y, dy: tangent.x }
})

function shellPoint(u, t, depth) {
  const a = TAU * (u - .16) / COLUMNS + .72 * (t - .5)
  const w = sin(PI * t)
  const s = (t + .027 * w * w * sin(2 * a + 4.1 * t)) * SAMPLES
  const i = Math.min(Math.floor(s), SAMPLES - 1)
  const p = profile[i], q = profile[i + 1]
  // Offset along the section normal to maintain wall thickness on the slopes.
  const r = lerp(p.r + p.dr * depth, q.r + q.dr * depth, s - i) + w * .023 * cos(3 * a - 4 * t)
  const y = lerp(p.y + p.dy * depth, q.y + q.dy * depth, s - i)
  const x = .06 * smoothstep(t, 0, 1) + .119 * w * sin(TAU * t)
  return [x + r * sin(a), y, r * cos(a)]
}

// A separate UV channel carries the fraction of light scattered through each
// part of the glaze. The regular UVs remain available for the microtexture.
function lightRamp() {
  const pixels = new Uint8Array(256 * 4)
  for (let i = 0; i < 256; i++) pixels.set([i, i, i, 255], i * 4)
  const map = new DataTexture(pixels, 256, 1)
  map.magFilter = map.minFilter = LinearFilter
  map.channel = 1
  map.needsUpdate = true
  return map
}

function meshBuilder() {
  const positions = [], uvs = [], emission = [], indices = []

  function vertex([x, y, z], light) {
    positions.push(x, y, z)
    uvs.push(.66 * (x + .41 * z), .66 * (y + .27 * z))
    emission.push(light, .5)
    return positions.length / 3 - 1
  }

  function distanceSq(i, j) {
    let d = 0
    for (let axis = 0; axis < 3; axis++) {
      d += (positions[3 * i + axis] - positions[3 * j + axis]) ** 2
    }
    return d
  }

  function join(a, b) {
    for (let i = 0; i < a.length; i++) {
      const j = (i + 1) % a.length
      // Split across the shorter diagonal where the grid skews at the tip.
      if (distanceSq(a[i], b[j]) < distanceSq(b[i], a[j])) {
        indices.push(a[i], b[i], b[j], b[j], a[j], a[i])
      } else {
        indices.push(a[i], b[i], a[j], a[j], b[i], b[j])
      }
    }
  }

  function cap(ring, pole) {
    for (let i = 0; i < ring.length; i++) {
      indices.push(pole, ring[i], ring[(i + 1) % ring.length])
    }
  }

  function finish() {
    const g = new BufferGeometry()
    g.setAttribute('position', new Float32BufferAttribute(positions, 3))
    g.setAttribute('uv', new Float32BufferAttribute(uvs, 2))
    g.setAttribute('uv1', new Float32BufferAttribute(emission, 2))
    g.setIndex(indices)
    g.computeVertexNormals()
    return g
  }

  return { vertex, join, cap, finish }
}

// A closed section from one hexagonal cell boundary, over its rounded lip,
// back to the corresponding inside boundary. [inset fraction, depth, light].
const section = [
  [0, 0, 0], [.18, .001, 0], [.36, .003, 0], [.51, .006, 0],
  [.65, .011, .002], [.76, .018, .009], [.85, .027, .023],
  [.92, .038, .052], [.966, .051, .105], [.992, .064, .188],
  [1, .078, .302], [.99, .091, .416], [.955, .103, .53],
  [.89, .114, .61], [.79, .122, .66], [.63, .127, .68],
  [.43, .13, .68], [.22, .132, .68], [0, .133, .68],
]

function porcelainShell() {
  const { vertex, join, cap, finish } = meshBuilder()
  // Weld the neighbours by their lattice coordinates, including the turn seam.
  // The surface is continuous across the three-way junctions between apertures.
  const weld = new Map()
  const bottom = [[], []], crown = [[], []]
  function edgePoint(u, t, depth, light, side) {
    const x = Math.round((COLUMNS + u) * EDGE * 2) % (COLUMNS * EDGE * 2)
    const key = side + ':' + x + ':' + Math.round(1e5 * t)
    if (!weld.has(key)) {
      const id = vertex(shellPoint(u, t, depth), light)
      weld.set(key, id)
      if (t < .00001) bottom[side][x] = id
      if (t > .99999) crown[side][x] = id
    }
    return weld.get(key)
  }

  for (let row = 0; row < ROWS; row++) {
    // Half-cell stagger. Flatten only the two polar seams for the end caps.
    const hi = row === ROWS - 1 ? 2 / 3 : 1 / 3
    const lo = row === 0 ? -2 / 3 : -1 / 3
    const hex = [[0, 2 / 3], [.5, hi], [.5, lo], [0, -2 / 3], [-.5, lo], [-.5, hi]]

    for (let col = 0; col < COLUMNS; col++) {
      const u = col + .5 * (row % 2)
      const phase = TAU * u / COLUMNS + 1.8 * row
      const width = (row === 1 || row === 2 ? .316 : .36) + .017 * sin(phase)
      const height = .49 + .015 * cos(phase)
      const taper = [.20, .085, -.092, -.19][row]
      const rings = section.map(() => [])

      for (let i = 0; i < SIDES; i++) {
        const k = Math.floor(i / EDGE)
        const q = (i % EDGE) / EDGE
        const start = hex[k], end = hex[(k + 1) % 6]
        const bu = lerp(start[0], end[0], q)
        const bv = lerp(start[1], end[1], q)
        const a = TAU * i / SIDES
        const ru = width * sin(a) * (1 + taper * cos(a))
        const rv = height * cos(a)
        for (let m = 0; m < section.length; m++) {
          const [f, depth, light] = section[m]
          const x = u + lerp(bu, ru, f)
          const t = (row + 2 / 3 + lerp(bv, rv, f)) / (ROWS + 1 / 3)
          const id = f === 0
            ? edgePoint(x, t, depth, light, m === 0 ? 0 : 1)
            : vertex(shellPoint(x, t, depth), light)
          rings[m].push(id)
        }
      }
      for (let m = 1; m < rings.length; m++) join(rings[m - 1], rings[m])
    }
  }

  const polarRing = (ring, top, r, y, light) => ring.map((_, i) => {
    const a = TAU * (i / ring.length - .16 / COLUMNS) + (top ? .36 : -.36)
    return vertex([(top ? .06 : 0) + r * sin(a), y, r * cos(a)], light)
  })
  const edge = polarRing(bottom[0], false, .19, .061, 0)
  const fold = polarRing(bottom[0], false, .123, .079, .68)
  join(bottom[0], edge)
  join(edge, fold)
  join(fold, bottom[1])
  for (let side = 0; side < 2; side++) {
    const rim = crown[side]
    const y = side ? 3.017 : 3.15
    const light = side ? .68 : 0
    const inner = polarRing(rim, true, side ? .028 : .053, y - .004, light)
    if (side) join(rim, inner)
    else join(inner, rim)
    cap(side ? inner.reverse() : inner, vertex([.06, y, 0], light))
  }
  return finish()
}

function opalCore() {
  const { vertex, join, cap, finish } = meshBuilder()
  let previous
  for (let j = 0; j <= 64; j++) {
    const t = .027 + .947 * j / 64
    const ring = []
    // The lower edge of each aperture casts a curved pool of light. Follow
    // the half-cell offset so the pools never form a continuous bright band.
    const v = t * (ROWS + 1 / 3) - 2 / 3
    for (let i = 0; i < COLUMNS * 10; i++) {
      const u = i / 10
      const drift = .076 * sin(TAU * u / 3 + t * 8) - .064 * cos(TAU * u) * cos(PI * v)
      const pool = (1 + cos(TAU * (v + .27 + drift))) * .5
      const light = .061 + .13 * (1 - sin(PI * t)) + .76 * pool ** 1.67 + .027 * sin(TAU * u / 3 + t * 5)
      ring.push(vertex(shellPoint(u, t, .139), light))
    }
    if (previous) join(ring, previous)
    else cap(ring.slice().reverse(), vertex([0, .195, 0], .32))
    previous = ring
  }
  cap(previous, vertex([.06, 2.998, 0], .32))
  return finish()
}

export function createNacre(kit) {
  const lamp = new Group()
  lamp.name = 'Nacre'
  const emissiveMap = lightRamp()
  const pearl = kit.glow(kit.surface('pearl', {
    emissiveMap, roughness: .38, clearcoat: .24, clearcoatRoughness: .31,
  }), .68)
  const opal = kit.glow(kit.surface('opal', { emissiveMap, roughness: .62, color: 0xbeb0a0 }), 1.22)
  lamp.add(new Mesh(porcelainShell(), pearl), new Mesh(opalCore(), opal))

  // A small turned foot in two finishes, with a shadow gap below the shoulder.
  function turned(points, finish) {
    const profile = points.map(([x, y]) => new Vector2(x, y))
    const geometry = new LatheGeometry(profile, 96)
    geometry.normalizeNormals()
    lamp.add(new Mesh(geometry, kit.surface(finish)))
  }
  turned([[0, 0], [.463, 0], [.481, .004], [.487, .013], [.487, .037],
    [.484, .044], [.476, .048], [.45, .048], [.445, .068], [0, .068]], 'bronze')
  turned([[.442, .06], [.485, .06], [.491, .064], [.492, .073],
    [.487, .081], [.47, .086], [.332, .095], [.282, .101], [.257, .112],
    [.248, .127], [.228, .141], [0, .141]], 'brass')

  lamp.add(kit.light(0, .72, 0, .63, 2.8), kit.light(.02, 2.34, 0, .32, 2.15))
  return lamp
}
