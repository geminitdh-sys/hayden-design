import {
  BufferGeometry, CatmullRomCurve3, DataTexture, Float32BufferAttribute,
  LinearFilter, MathUtils, Mesh, Group, Vector3,
} from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'

const { PI, sin, cos } = Math
const spline = points => new CatmullRomCurve3(points.map(p => new Vector3(...p)))

// Corresponding points on two silhouette curves describe one cross-section.
// The third curve controls the depth independently of the projected outline.
function sections(outer, inner, depths) {
  const a = spline(outer), b = spline(inner)
  const depth = spline(depths.map((d, i) => [i, d, 0]))
  const left = new Vector3(), right = new Vector3()
  let previous, thickness
  return (t, angle) => {
    if (t !== previous) {
      a.getPoint(t, left)
      b.getPoint(t, right)
      thickness = depth.getPoint(t).y
      previous = t
    }
    const p = left.clone().lerp(right, .5 + .5 * cos(angle))
    p.z += thickness * sin(angle)
    return p
  }
}

// One continuous sweep from the tip of the foot to the leaf socket.
const stem = sections([
  [.715, .087, .055], [.603, .019, .05], [.323, 0, .045],
  [.004, 0, .03], [-.313, .012, 0], [-.631, .17, -.04],
  [-.842, .49, -.091], [-.952, .972, -.142], [-.964, 1.515, -.187],
  [-.888, 2.028, -.227], [-.735, 2.503, -.26], [-.484, 2.915, -.29],
  [-.226, 3.164, -.298], [-.103, 3.283, -.30], [-.034, 3.39, -.298],
  [.002, 3.39, -.298], [.057, 3.305, -.298], [.178, 3.196, -.299],
  [.394, 3.097, -.275], [.536, 3.017, -.219], [.564, 2.936, -.143],
], [
  [.715, .087, .055], [.606, .137, .05], [.345, .185, .044],
  [.069, .262, .031], [-.193, .384, .014], [-.404, .55, -.022],
  [-.57, .787, -.071], [-.705, 1.112, -.127], [-.774, 1.534, -.179],
  [-.753, 2.002, -.225], [-.625, 2.454, -.261], [-.4, 2.835, -.286],
  [-.144, 3.042, -.297], [-.04, 3.082, -.308], [.044, 3.084, -.319],
  [.089, 3.064, -.32], [.132, 3.022, -.325], [.186, 2.942, -.335],
  [.25, 2.822, -.312], [.422, 2.809, -.216], [.564, 2.936, -.143],
], [
  0, .247, .464, .541, .529, .441, .31, .198, .118, .081, .066,
  .06, .064, .076, .079, .08, .09, .123, .181, .108, 0,
])

const leaf = sections([
  [-.272, 1.219, .176], [-.19, 1.601, .122], [-.173, 1.955, .072],
  [-.177, 2.253, .026], [-.111, 2.538, -.016], [.077, 2.822, -.056],
  [.374, 3.015, -.09], [.689, 3.113, -.099], [.898, 3.116, -.083],
  [.998, 3.057, -.063],
], [
  [-.272, 1.219, .176], [-.158, 1.593, .137], [-.008, 1.874, .114],
  [.219, 2.079, .108], [.493, 2.252, .106], [.776, 2.464, .092],
  [.96, 2.663, .064], [1.046, 2.837, .018], [1.049, 2.972, -.029],
  [.998, 3.057, -.063],
], [0, .025, .098, .19, .279, .347, .356, .275, .138, 0])

// Shared poles and a welded periodic seam keep the specular highlights smooth.
function loft(sample, rows, sides) {
  const vertices = [], uvs = [], indices = []
  const last = (rows - 1) * sides + 1
  for (let i = 0; i <= rows; i++) {
    const pole = i === 0 || i === rows
    for (let j = 0; j < (pole ? 1 : sides); j++) {
      const a = j * 2 * PI / sides
      sample(i / rows, a).toArray(vertices, vertices.length)
      uvs.push(i / rows, pole ? .5 : .5 + .5 * cos(a))
    }
  }
  for (let j = 0; j < sides; j++) {
    const k = (j + 1) % sides
    indices.push(0, 1 + j, 1 + k)
    for (let i = 0; i < rows - 2; i++) {
      const a = 1 + i * sides + j, b = 1 + i * sides + k
      indices.push(a, a + sides, b, b, a + sides, b + sides)
    }
    indices.push(last - sides + j, last, last - sides + k)
  }
  const geometry = new BufferGeometry()
  geometry.setAttribute('position', new Float32BufferAttribute(vertices, 3))
  geometry.setAttribute('uv', new Float32BufferAttribute(uvs, 2))
  geometry.setIndex(indices)
  geometry.computeVertexNormals()
  // Slanted poles have an extremely narrow final ring. Use its centroid
  // to give the terminal vertex the direction of the local centreline.
  for (const [pole, ring] of [[0, 1], [last, last - sides]]) {
    const tip = new Vector3().fromArray(vertices, pole * 3)
    const center = new Vector3(), point = new Vector3()
    for (let j = 0; j < sides; j++) center.add(point.fromArray(vertices, (ring + j) * 3))
    tip.sub(center.multiplyScalar(1 / sides)).normalize()
    geometry.attributes.normal.setXYZ(pole, tip.x, tip.y, tip.z)
  }
  return geometry
}

// A tapered round gold wire following a curve on the actual loft.
function wire(path, radius, rows = 60, sides = 8) {
  const front = new Vector3(0, 0, 1)
  const normal = new Vector3(), binormal = new Vector3()
  let previous, center, r
  return loft((t, a) => {
    if (previous !== t) {
      const tangent = path(Math.min(1, t + .001)).sub(path(Math.max(0, t - .001))).normalize()
      normal.crossVectors(front, tangent).normalize()
      binormal.crossVectors(normal, tangent)
      r = t === 0 || t === 1 ? 0 : radius(t)
      center = path(t)
      previous = t
    }
    return center.clone().addScaledVector(normal, r * cos(a)).addScaledVector(binormal, r * sin(a))
  }, rows, sides)
}

// Simulate a denser opal layer near the rim and the pointed end of the shade.
function opalGradient() {
  const width = 256, height = 128, data = new Uint8Array(width * height * 4)
  for (let y = 0; y < height; y++) {
    const across = 2 * y / (height - 1) - 1
    for (let x = 0; x < width; x++) {
      const t = x / (width - 1)
      const edge = Math.pow(1 - across ** 2, .37)
      const length = MathUtils.smoothstep(t, .02, .61) * (1 - .58 * MathUtils.smoothstep(t, .75, 1))
      const v = .018 + .982 * (.2 + .8 * edge) * length
      const i = (y * width + x) * 4
      data[i] = 255 * v ** .68
      data[i + 1] = 255 * v
      data[i + 2] = 255 * v ** 1.28
      data[i + 3] = 255
    }
  }
  const map = new DataTexture(data, width, height)
  map.magFilter = map.minFilter = LinearFilter
  map.needsUpdate = true
  return map
}

export function createVein(kit) {
  const group = new Group()
  group.name = 'Vein'
  const gold = kit.surface('brass', { roughness: .25 })
  const satin = kit.surface('bronze', { color: 0xb38c64, roughness: .29, metalness: .83 })
  const glass = kit.glow(kit.surface('opal', {
    color: 0xe9d8b5, roughness: .39, emissiveMap: opalGradient(),
  }), 1.65)

  const body = loft((t, a) => {
    const p = stem(t, a)
    p.y = Math.max(0, p.y)
    return p
  }, 160, 40)
  group.add(new Mesh(body, satin), new Mesh(loft(leaf, 108, 64), glass))

  const trim = []
  for (const a of [0, PI]) {
    trim.push(wire(t => leaf(t, a), t => .011 + .013 * sin(PI * t), 108, 12))
  }
  for (const face of [1, -1]) {
    // The fillet changes direction as it flows from the foot into the neck.
    trim.push(wire(t => stem(t * .94, face * (1.12 + .97 * sin(t * PI))),
      t => .009 + .009 * (1 - MathUtils.smoothstep(t, .14, .44)), 152))
    const onLeaf = (t, across) => leaf(t, face * (1 - across) * PI / 2)
    const rib = (from, to, across, radius) => wire(u => {
      const t = MathUtils.lerp(from, to, u)
      return onLeaf(t, across(t))
    }, u => radius * (1 - .48 * u))
    const mid = t => .067 * sin(t * 2 * PI)
    trim.push(rib(.047, 1, mid, .014))
    for (const side of [-1, 1]) {
      const main = t => mid(t) + (side - mid(t)) * (.29 + .71 * MathUtils.smoothstep(t, .631, .933))
      const outer = t => mid(t) + (side - mid(t)) * (.56 + .44 * MathUtils.smoothstep(t, .434, .743))
      trim.push(rib(.056, .933, main, .0125), rib(.08, .743, outer, .011))
      trim.push(rib(.492, .818, t =>
        MathUtils.lerp(mid(t), main(t), MathUtils.smoothstep(t, .492, .818)), .008))
      trim.push(rib(.361, .667, t =>
        MathUtils.lerp(main(t), outer(t), MathUtils.smoothstep(t, .361, .667)), .0075))
    }
  }
  group.add(new Mesh(mergeGeometries(trim), gold))
  group.add(kit.light(.27, 2.34, .004, 1.12, 4), kit.light(-.117, 1.67, .094, .32, 2.9))
  group.add(kit.halo(.326, 2.44, .014, 2.68, .14))
  return group
}
