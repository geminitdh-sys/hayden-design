import {
  AdditiveBlending, BufferGeometry, DataTexture, DoubleSide, Float32BufferAttribute,
  LinearFilter, Mesh, MeshBasicMaterial, MeshStandardMaterial, Sprite, SpriteMaterial,
} from 'three'

// A small alpha mask for light scattered by the lens, without a screen-wide
// bloom pass. The glow is depth tested so it disappears behind the bodywork.
function falloff(radial) {
  const w = radial ? 64 : 1
  const pixels = new Uint8Array(4 * w * 64).fill(255)
  for (let y = 0; y < 64; y++) {
    for (let x = 0; x < w; x++) {
      const r = Math.hypot((x + 0.5) / w - 0.5, (y + 0.5) / 64 - 0.5) * 2
      const a = radial
        ? 0.35 * Math.exp(-r * r * 21) + 0.65 * Math.exp(-r * r * 6)
        : 0.6 * Math.exp(-r * r * 33) + 0.4 * Math.exp(-r * r * 5)
      pixels[4 * (x + w * y) + 3] = Math.round(255 * a)
    }
  }
  const texture = new DataTexture(pixels, w, 64)
  texture.magFilter = texture.minFilter = LinearFilter
  texture.needsUpdate = true
  return texture
}

const glowOptions = {
  transparent: true, depthWrite: false, blending: AdditiveBlending, toneMapped: false,
}

function addSpill(root) {
  // Measured in the original GLB coordinate system, before centring the car.
  const axis = 0.095647
  const front = new SpriteMaterial({ ...glowOptions, map: falloff(true), color: 0xbadfff })
  for (const side of [-1, 1]) {
    for (const x of [-0.043, 0.043]) {
      for (const y of [-0.032, 0.032]) {
        const halo = new Sprite(front)
        halo.name = 'DRL lens glow'
        halo.position.set(axis + side * 0.68685 + x, 0.5381 + y, 1.644)
        halo.scale.setScalar(0.16)
        halo.renderOrder = 5
        root.add(halo)
      }
    }
  }

  // Follow the curved polycarbonate cover of the rear light bar. Mirror one
  // measured half across the original centreline, including the wrapped ends.
  const half = [
    [0, 0.627, -2.131], [0.147, 0.626, -2.124], [0.221, 0.626, -2.117],
    [0.295, 0.625, -2.107], [0.368, 0.624, -2.092], [0.439, 0.623, -2.071],
    [0.503, 0.622, -2.043], [0.556, 0.620, -2.013], [0.596, 0.619, -1.983],
    [0.626, 0.618, -1.954], [0.653, 0.617, -1.922], [0.674, 0.616, -1.894],
    [0.696, 0.615, -1.86], [0.709, 0.614, -1.83],
  ]
  const path = half.slice(1).reverse().map(([x, y, z]) => [-x, y, z]).concat(half)
  const positions = [], uvs = [], indices = []
  path.forEach(([x, y, z], i) => {
    positions.push(axis + x, y - 0.038, z, axis + x, y + 0.038, z)
    uvs.push(0, 0, 0, 1)
    const j = i * 2
    if (i) indices.push(j - 2, j - 1, j, j, j - 1, j + 1)
  })
  const ribbon = new BufferGeometry()
  ribbon.setAttribute('position', new Float32BufferAttribute(positions, 3))
  ribbon.setAttribute('uv', new Float32BufferAttribute(uvs, 2))
  ribbon.setIndex(indices)
  const rear = new MeshBasicMaterial({
    ...glowOptions, side: DoubleSide, map: falloff(false), color: 0xff1420,
  })
  rear.forceSinglePass = true
  const spill = new Mesh(ribbon, rear)
  spill.name = 'Rear lens glow'
  spill.renderOrder = 5
  root.add(spill)
  return { front, rear }
}

// The clear projector mesh contains the centre beam plus four smaller LED
// lenses on each side. Reuse only the latter, preserving the exact lens shape.
function addDiodes(projectors) {
  const surface = new BufferGeometry()
  surface.setAttribute('position', projectors.geometry.attributes.position)
  const index = projectors.geometry.index.array
  // Centre beam triangles occupy [3192, 5304) and [11688, 13800).
  surface.setIndex([
    ...index.subarray(0, 3192), ...index.subarray(5304, 11688), ...index.subarray(13800),
  ])
  const material = new MeshBasicMaterial({
    ...glowOptions, color: 0xe5f5ff, polygonOffset: true, polygonOffsetUnits: -1,
  })
  const leds = new Mesh(surface, material)
  leds.renderOrder = 4
  leds.name = 'Daytime running light lenses'
  projectors.add(leds)
  return material
}

export function createLamps(root, meshes) {
  // Glass, wheel and body meshes share source materials. Only replace the
  // materials on the lamp instances, never mutate the imported shared ones.
  function finish(ids, color, metalness, roughness, options = {}) {
    const material = new MeshStandardMaterial({ color, metalness, roughness, ...options })
    for (const id of ids) {
      if (!meshes[id]) continue
      meshes[id].material = material
      if (options.transparent) meshes[id].renderOrder = 3
    }
    return material
  }

  const glass = { transparent: true, depthWrite: false }
  finish([263, 267, 269], 0x16191c, 0.36, 0.32)
  finish([270, 272, 274], 0x343940, 0.66, 0.23)
  finish([1, 271, 273, 277], 0xb5b9bd, 0.92, 0.16)
  finish([264, 314], 0x858a8c, 0.82, 0.24)
  finish([276, 278], 0x768088, 0.58, 0.065, { ...glass, opacity: 0.19 })
  const projectors = finish([221], 0x343d48, 0.78, 0.11, { emissive: 0x91c9ff })
  const drl = finish([220], 0x92989f, 0.55, 0.2, { emissive: 0xd0e8ff, side: DoubleSide })

  finish([265, 268], 0x68111b, 0.38, 0.25)
  finish([8, 266, 289], 0x8a101a, 0.48, 0.2)
  finish([222, 225], 0x351a20, 0.36, 0.1, { ...glass, opacity: 0.21 })
  const diffuser = finish([0, 7], 0xac0010, 0.22, 0.15, {
    ...glass, opacity: 0.15, emissive: 0xee0514,
  })
  const tail = finish([302], 0x980614, 0.28, 0.19, { emissive: 0xff1220, side: DoubleSide })
  const diodes = addDiodes(meshes[221])
  const spill = addSpill(root)

  function setIntensity(value) {
    drl.emissiveIntensity = 5.5 * value
    projectors.emissiveIntensity = 0.12 * value
    tail.emissiveIntensity = 3.2 * value
    diffuser.emissiveIntensity = 1.2 * value
    diodes.opacity = 0.89 * value
    spill.front.opacity = 0.9 * value
    spill.rear.opacity = 0.39 * value
    diodes.visible = spill.front.visible = spill.rear.visible = value > 0.001
  }
  setIntensity(0)
  return setIntensity
}
