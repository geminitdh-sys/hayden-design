import { BufferGeometry, Float32BufferAttribute, MathUtils, Vector3 } from 'three'

const { sin, cos, PI, exp, abs } = Math
const { smoothstep } = MathUtils
export const ARC = 3.18

// A rounded optical blank swept over the face. s ∈ [-1,1] runs temple to temple.
// h ∈ [0,1] measures height between the lower and upper edge fillets.
export function section(s) {
  const t = s * PI * .5 - .09 * sin(s * PI)
  const a = sin(t), b = cos(t)
  const x = 2.1 * a * (1 + .17 * b * b)
  const z = .64 + 1.63 * b * (1 + .13 * a * a)
  const dx = 2.1 * b * (1 + .17 * (1 - 3 * a * a))
  const dz = -1.63 * a * (1 + .13 * (1 - 3 * b * b))
  const norm = Math.hypot(dx, dz)
  const end = smoothstep(abs(s), .54, 1)
  const top = 1.074 - .115 * a * a - .389 * end
  const bottom = -1.09 + .135 * a * a + .645 * end + .656 * exp(-((x / .492) ** 2))
  return {
    x, z, top, bottom, nx: -dz / norm, nz: dx / norm,
    crown: .156 * (1 - end),
    radius: .079 + .017 * end,
    depth: .109 + .011 * end,
  }
}

function shape(profile, h, radial, lift = 0) {
  const { x, z, top, bottom, nx, nz, crown, radius } = profile
  const y = bottom + radius + (top - bottom - 2 * radius) * h + lift
  const d = radial - crown * ((y - .12) ** 2 + .13 * y)
  return new Vector3(x + d * nx, y, z + d * nz)
}

export function opticalPoint(s, h, radial = 0, lift = 0) {
  return shape(section(s), h, radial, lift)
}

// Project the reticle onto the usable aperture, including during a fast sweep
// across the raised nose bridge. Its outer tick ring is about .30 units wide in radius.
export function constrainGaze(point) {
  point.x = MathUtils.clamp(point.x, -2.48, 2.48)
  const radius = .32
  for (let i = 0; i <= 12; i++) {
    const angle = Math.PI * i / 12
    const q = section((point.x + radius * cos(angle)) / ARC)
    const clearance = q.radius + radius * sin(angle)
    point.y = MathUtils.clamp(point.y, q.bottom + clearance, q.top - clearance)
  }
  return point
}

// Rounded, closed profile, with separate UV space for optical etchings.
export function visorGeometry(segments = 192) {
  const positions = [], uvs = [], indices = [], optical = []
  let count
  for (let i = 0; i <= segments; i++) {
    const s = i * 2 / segments - 1
    const p = section(s)
    const { depth, radius } = p
    const first = positions.length / 3
    function sample(h, d, lift = 0, face = 0) {
      const q = shape(p, h, d, lift)
      positions.push(q.x, q.y, q.z)
      uvs.push((s + 1) / 2, h)
      optical.push(s * ARC, q.y, face)
    }
    function corner(h, side, start) {
      for (let j = 0; j <= 8; j++) {
        const angle = PI * .5 * (start + j / 8)
        sample(h, side * (depth - radius) + radius * cos(angle),
          radius * sin(angle), cos(angle))
      }
    }
    for (let j = 1; j < 32; j++) sample(j / 32, depth, 0, 1)
    corner(1, 1, 0)
    corner(1, -1, 1)
    for (let j = 31; j > 0; j--) sample(j / 32, -depth, 0, -1)
    corner(0, -1, 2)
    corner(0, 1, 3)
    count = positions.length / 3 - first
    if (i) {
      for (let j = 0; j < count; j++) {
        const k = first + j, l = first + (j + 1) % count
        indices.push(k - count, k, l, l, l - count, k - count)
      }
    }
  }
  for (const side of [0, segments]) {
    const start = count * side
    const center = positions.length / 3
    const end = side ? 1 : -1
    const q = opticalPoint(end, .5)
    positions.push(q.x, q.y, q.z)
    uvs.push(side ? 1 : 0, .5)
    optical.push(ARC * end, q.y, 0)
    for (let j = 0; j < count; j++) {
      const a = start + j, b = start + (j + 1) % count
      if (side) indices.push(center, b, a)
      else indices.push(center, a, b)
    }
  }
  const g = new BufferGeometry()
  g.setIndex(indices)
  g.setAttribute('position', new Float32BufferAttribute(positions, 3))
  g.setAttribute('uv', new Float32BufferAttribute(uvs, 2))
  g.setAttribute('optical', new Float32BufferAttribute(optical, 3))
  g.computeVertexNormals()
  return g
}
