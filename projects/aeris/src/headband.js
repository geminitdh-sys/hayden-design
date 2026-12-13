import * as THREE from 'three'

const { smoothstep, lerp } = THREE.MathUtils
const TAU = 2 * Math.PI
const straight = 0.66
const radius = 2.55
const length = 2 * straight + Math.PI * radius
const joint = 1.54
const pivot = 0.386

// The rigid temples and soft back share a tangent at each join. The section
// stays upright while its outward normal turns along the elliptical headform.
function frame(s) {
  const d = Math.min(s, length - s)
  const y = 0.13 + 0.222 * smoothstep(d, 0.11, joint) + 0.145 * smoothstep(d, joint, 3.83)
  if (s <= straight) return { x: 2.1, y, z: 0.64 - s, nx: 1, nz: 0 }
  const a = (s - straight) / radius
  const c = Math.cos(a), t = Math.sin(a)
  const norm = Math.hypot(radius * c, 2.1 * t)
  return { x: 2.1 * c, y, z: -0.02 - radius * t, nx: radius * c / norm, nz: -2.1 * t / norm }
}

// Sweep a softly crowned section. Use real relief for the ribs so the knit
// silhouette and highlights survive both grazing angles and close inspection.
function shell(knit) {
  const from = knit ? joint - 0.035 : 0
  const to = knit ? length - from : joint
  const ribs = 72
  const steps = knit ? ribs * 8 : 96
  const cap = knit ? 9 : 17
  const wall = 12, quarter = (cap - 1) / 2
  const ring = 2 * (cap + wall)
  const pos = [], uv = [], color = [], indices = []
  for (let i = 0; i <= steps; i++) {
    const u = i / steps
    const s = lerp(from, to, u)
    const { x, y, z, nx, nz } = frame(s)
    const d = Math.min(s, length - s)
    const taper = smoothstep(d, 0.09, 1.36)
    const hem = smoothstep(d, joint - 0.038, joint)
    const rise = smoothstep(d, joint, 3.24)
    const halfHeight = knit ? 0.27 + 0.29 * rise : 0.44 - 0.155 * taper - 0.006 * hem
    const halfWidth = knit ? 0.067 + 0.023 * rise : 0.12 - 0.027 * taper - 0.011 * hem
    const edge = knit ? 0.046 + 0.018 * rise : 0.096 - 0.031 * taper - 0.003 * hem
    const flat = halfHeight - edge
    const crown = knit ? 0.012 : 0.014 * smoothstep(d, 0, 0.24)
    const phase = u * ribs * TAU
    const rib = (0.5 - 0.5 * Math.cos(phase)) ** 2
    const stitch = 0.5 + 0.5 * Math.cos(phase * 2)
    // Concentrate knit samples along the welt to hold a narrow stitched
    // channel while the central ribbed section widens across the back.
    const rows = knit && [flat, flat - 0.014, flat - 0.027, flat - 0.052,
      (flat - 0.052) * 2 / 3, (flat - 0.052) / 3, 0]
    for (let j = 0; j < ring; j++) {
      // Keep the very first two corner arcs identical to the glass cut.
      const front = j < wall + cap
      const k = j % (wall + cap)
      const sign = front ? 1 : -1
      const angle = Math.max(0, k - wall - (k > wall + quarter ? 1 : 0)) * Math.PI / (2 * quarter)
      let v = sign * (k <= wall ? flat * (k / wall * 2 - 1) : flat + edge * Math.sin(angle))
      if (knit && k <= wall) v = sign * (k < wall / 2 ? -rows[k] : rows[wall - k])
      const side = sign * Math.cos(angle)
      const lip = halfWidth - crown - edge
      let radial = k <= wall
        ? (halfWidth - crown * (v / flat) ** 2) * sign
        : side * edge + sign * (k > wall + quarter ? -lip : lip)
      let ao = 1 - 0.17 * (1 - side) * 0.5
      if (knit) {
        const border = smoothstep(Math.abs(v), flat - 0.054, flat - 0.014)
        const seam = k === 1 || k === wall - 1
        const relief = seam ? -0.004 : 0.002 + 0.0015 * stitch
        radial += side * lerp(0.006 - 0.015 * rib, relief, border)
        ao *= lerp(0.98 - 0.24 * rib, seam ? 0.55 + 0.17 * stitch : 0.92 + 0.07 * stitch, border)
          * (0.68 + 0.32 * smoothstep(d, joint, joint + 0.16))
        // Follow the curved return with the yarn instead of projecting it vertically.
        const across = k <= wall ? v : sign * (flat + edge * Math.min(angle, Math.PI - angle))
        uv.push(u * ribs / 3, across / 0.32)
      } else {
        const dist = Math.hypot(s - pivot, v)
        if (side > 0) ao *= 0.76 + 0.24 * smoothstep(dist, 0.253, 0.298)
        ao *= 1 - 0.2 * hem
        uv.push(side > 0 ? (s - 0.69) / 0.72 : 0, 0.5 + v / 0.18)
      }
      pos.push(x + nx * radial, y + v, z + nz * radial)
      color.push(ao, ao, ao)
      if (i) {
        const a = (i - 1) * ring + j, b = (i - 1) * ring + (j + 1) % ring
        indices.push(a, a + ring, b + ring, a, b + ring, b)
      }
    }
  }
  // Separate end vertices keep cap normals out of the polished perimeter.
  for (const start of [0, steps * ring]) {
    const center = pos.length / 3
    const end = frame(start ? to : from)
    pos.push(end.x, end.y, end.z + (!knit && !start ? 0.002 : 0))
    color.push(0.78, 0.78, 0.78)
    uv.push(0, 0)
    pos.push(...pos.slice(start * 3, (start + ring) * 3))
    color.push(...color.slice(start * 3, (start + ring) * 3))
    for (let j = 0; j < ring; j++) {
      uv.push(0, 0)
      const a = center + 1 + j, b = center + 1 + (j + 1) % ring
      if (start) indices.push(center, b, a)
      else indices.push(center, a, b)
    }
  }
  const geometry = new THREE.BufferGeometry()
  geometry.setIndex(indices)
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3))
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2))
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(color, 3))
  geometry.computeVertexNormals()
  return geometry
}

// A tile of interlocking yarn loops. Derive the tangent-space normals from
// the same periodic height field as the albedo, before mipmap filtering.
function jersey() {
  const n = 256
  const h = new Float32Array(n * n)
  const diffuse = new Uint8Array(n * n * 4), normals = new Uint8Array(n * n * 4)
  for (let y = 0; y < n; y++) {
    for (let x = 0; x < n; x++) {
      const a = x / n * 12, b = y / n * 14
      const course = b + 0.76 * Math.abs(a % 1 - 0.5)
      const strand = a * 2 + 0.16 * Math.cos(course * TAU)
      h[y * n + x] = 0.57 - 0.24 * Math.cos(TAU * strand)
        + 0.16 * Math.cos(TAU * course) + 0.03 * Math.sin(TAU * (strand * 3 + b))
    }
  }
  const at = (x, y) => h[((y + n) % n) * n + ((x + n) % n)]
  for (let y = 0; y < n; y++) {
    for (let x = 0; x < n; x++) {
      const dx = (at(x - 1, y) - at(x + 1, y)) * 2.7
      const dy = (at(x, y - 1) - at(x, y + 1)) * 2.7
      const scale = 127 / Math.hypot(dx, dy, 1)
      const idx = (y * n + x) * 4
      const shade = 152 + 102 * h[y * n + x]
      normals.set([128 + dx * scale, 128 + dy * scale, 128 + scale, 255], idx)
      diffuse.set([shade, shade, shade, 255], idx)
    }
  }
  function tile(bytes) {
    const map = new THREE.DataTexture(bytes, n, n)
    map.wrapS = map.wrapT = THREE.RepeatWrapping
    map.magFilter = THREE.LinearFilter
    map.minFilter = THREE.LinearMipmapLinearFilter
    map.generateMipmaps = true
    map.anisotropy = 4
    map.needsUpdate = true
    return map
  }
  return { map: tile(diffuse), normalMap: tile(normals) }
}

function mark() {
  if (typeof document === 'undefined') return null
  const canvas = document.createElement('canvas')
  canvas.width = 512
  canvas.height = 128
  const ctx = canvas.getContext('2d')
  if (!ctx) return null
  ctx.fillStyle = 'white'
  ctx.fillRect(0, 0, 512, 128)
  ctx.fillStyle = '#8b959e'
  ctx.font = 'bold 76px Arial, sans-serif'
  ctx.textAlign = 'center'
  Array.from('AERIS').forEach((letter, i) => ctx.fillText(letter, 96 + i * 80, 91))
  const map = new THREE.CanvasTexture(canvas)
  map.colorSpace = THREE.SRGBColorSpace
  map.anisotropy = 4
  return map
}

function hinge() {
  // Radius, protrusion from the arm, linear reflectance. Spinning the whole
  // profile in one pass keeps the fine polished chamfers and dark reveal.
  const profile = [
    [0.265, -0.055, 0.34], [0.265, -0.006, 0.54], [0.262, -0.002, 0.79],
    [0.257, 0, 0.8], [0.254, -0.001, 0.18], [0.251, -0.004, 0.06],
    [0.244, -0.004, 0.06], [0.242, 0.001, 0.32], [0.242, 0.022, 0.52],
    [0.241, 0.023, 0.78], [0.233, 0.031, 1], [0.231, 0.032, 0.81],
    [0.215, 0.032, 0.82], [0.212, 0.031, 0.34], [0.211, 0.03, 0.5],
    [0.208, 0.032, 0.97], [0.204, 0.033, 0.83], [0.199, 0.033, 0.83],
    [0.193, 0.032, 0.6], [0.18, 0.029, 0.66], [0.14, 0.024, 0.78],
    [0.1, 0.021, 0.87], [0.06, 0.019, 0.9], [0.02, 0.018, 0.86], [0, 0.018, 0.78],
  ]
  const geometry = new THREE.LatheGeometry(profile.map(([r, h]) => new THREE.Vector2(r, h)), 112)
  geometry.normalizeNormals()
  const shades = [], tangents = []
  for (let i = 0; i < geometry.attributes.position.count; i++) {
    const shade = profile[i % profile.length][2]
    shades.push(shade, shade, shade)
    // Analytic circumferential tangent avoids faceting in the spun finish.
    const phi = geometry.attributes.uv.getX(i) * TAU
    tangents.push(Math.cos(phi), 0, -Math.sin(phi), 1)
  }
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(shades, 3))
  geometry.setAttribute('tangent', new THREE.Float32BufferAttribute(tangents, 4))
  const dial = new THREE.Mesh(geometry, new THREE.MeshPhysicalMaterial({
    color: 0xe6edf3, vertexColors: true, metalness: 0.78, roughness: 0.33, anisotropy: 0.76,
  }))
  dial.name = 'Brushed hinge'
  dial.rotation.z = -Math.PI / 2
  dial.position.set(2.22, frame(pivot).y, 0.64 - pivot)
  return dial
}

export function createHeadband() {
  const assembly = new THREE.Group()
  assembly.name = 'Headband'
  const textile = new THREE.MeshStandardMaterial({
    color: 0xe4e9ed, roughness: 0.93, vertexColors: true, ...jersey(),
  })
  const band = new THREE.Mesh(shell(true), textile)
  band.name = 'Rib knit halo'
  const arm = new THREE.Mesh(shell(false), new THREE.MeshStandardMaterial({
    color: 0xe8ecf0, roughness: 0.44, metalness: 0.075, vertexColors: true, map: mark(),
  }))
  arm.name = 'Ceramic temple R'
  arm.add(hinge())
  const left = arm.clone()
  left.name = 'Ceramic temple L'
  left.scale.x = -1
  left.geometry = arm.geometry.clone()
  const uv = left.geometry.attributes.uv
  for (let i = 0; i < uv.count; i++) uv.setX(i, 1 - uv.getX(i))
  assembly.add(arm, left, band)
  return assembly
}
