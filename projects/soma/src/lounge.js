import * as THREE from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'

const { sin, cos, PI, abs, exp, hypot } = Math
const TAU = 2 * PI
const point = (x, y, z) => new THREE.Vector3(x, y, z)
const plain = (color, roughness = 0.88) => new THREE.MeshStandardMaterial({ color, roughness })

function place(parent, geometry, material, x = 0, y = 0, z = 0) {
  const mesh = new THREE.Mesh(geometry, material)
  mesh.position.set(x, y, z)
  mesh.castShadow = mesh.receiveShadow = true
  parent.add(mesh)
  return mesh
}

// Closed parametric strips. Joining the first and last samples keeps the normals
// continuous around the upholstered sections, even when viewed at grazing angles.
function surface(around, rows, sample) {
  const positions = [],
    colors = [],
    faces = []
  for (let j = 0; j <= rows; j++) {
    for (let i = 0; i < around; i++) {
      const [p, shade] = sample((TAU * i) / around, j / rows)
      positions.push(p.x, p.y, p.z)
      colors.push(shade, shade, shade)
      if (j === rows) continue
      const a = j * around + i,
        b = j * around + ((i + 1) % around)
      faces.push(a, b, a + around, b, b + around, a + around)
    }
  }
  const geometry = new THREE.BufferGeometry()
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3))
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3))
  geometry.setIndex(faces)
  geometry.computeVertexNormals()
  return geometry
}

// A small mipmapped noise tile supplies the loops in the pile and the finer
// streaks in the walnut. Coordinates are in metres to keep thread sizes stable.
function grain() {
  const bytes = new Uint8Array(128 * 128 * 4)
  let seed = 947
  for (let i = 0; i < bytes.length; i++) {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
    bytes[i] = seed >>> 24
  }
  const texture = new THREE.DataTexture(bytes, 128, 128)
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping
  texture.generateMipmaps = texture.needsUpdate = true
  texture.minFilter = THREE.LinearMipmapLinearFilter
  texture.magFilter = THREE.LinearFilter
  return texture
}

function finish(noise, color, wood = false) {
  const material = plain(color, wood ? 0.39 : 0.97)
  material.vertexColors = !wood
  material.customProgramCacheKey = () => (wood ? 'walnut' : 'boucle')
  material.onBeforeCompile = (shader) => {
    shader.uniforms.uGrain = { value: noise }
    const varyings = 'varying vec3 localPt, localN;\n'
    shader.vertexShader =
      varyings +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        '#include <begin_vertex>\n localPt = position; localN = normal;',
      )
    shader.fragmentShader =
      varyings +
      'uniform sampler2D uGrain;\n' +
      shader.fragmentShader.replace(
        '#include <normal_fragment_maps>',
        wood
          ? `
        vec2 p = localPt.xz + localPt.y * vec2(0.1, 0.24);
        p.y += .02 * sin(3.1 * p.x + 6.0 * p.y) + .004 * sin(17.0 * p.x + 25.0 * p.y);
        vec2 grain = texture2D(uGrain, p * vec2(.045, 1.79)).rg;
        diffuseColor.rgb *= .72 + grain.r * .40 + texture2D(uGrain, p * vec2(.02, .29)).g * .16;
        diffuseColor.rgb *= .38 + .62 * smoothstep(0., .285, localPt.y);
        vec2 books = abs(localPt.xz - vec2(.26, -.08));
        float tray = length(localPt.xz - vec2(-.18, .103));
        float shelf = length(max(books - vec2(.145, .113), 0.0));
        diffuseColor.rgb *= 1. - .56 * exp(-16. * shelf) - .77 * exp(-14. * max(tray - .073, 0.));
      `
          : `
        vec3 weights = localN * localN;
        weights /= max(dot(weights, vec3(1.)), 0.001);
        vec3 p = localPt * 1.32;
        vec3 loops = texture2D(uGrain, p.yz).rgb * weights.x
                   + texture2D(uGrain, p.xz).rgb * weights.y
                   + texture2D(uGrain, p.xy).rgb * weights.z - .5;
        vec3 lint = texture2D(uGrain, (p.xz + p.y * vec2(.88, .53)) * 3.2).rgb - .5;
        float slub = texture2D(uGrain, (p.xz - p.y * vec2(.45, .9)) * .25).a - .5;
        diffuseColor.rgb *= 1.0 + .23 * loops.r + .52 * lint.r + .075 * slub;
        normal = normalize(normal + loops * .21 + lint * .39);
      `,
      )
  }
  return material
}

// Shared plan for the sectional, the loose cushions and their ambient shadows.
const radius = 2.4,
  cx = -1.746,
  cz = 1.06,
  length = 5
const angle = (s) => s / radius - 0.04
const arc = (s, q, y) => point(cx - (radius - q) * sin(angle(s)), y, cz - (radius - q) * cos(angle(s)))
const tableX = -2.25,
  tableZ = 1.2
const pillows = [
  // arc distance, depth, width, height, yaw, roll, fabric
  [0.78, -0.036, 0.55, 0.5, 0.14, -0.21, 0xc1ab90],
  [1.2, 0.107, 0.49, 0.38, -0.32, 0.26, 0x807669],
  [3.23, 0.03, 0.6, 0.48, -0.19, -0.16, 0xece1ce],
  [3.71, 0.115, 0.5, 0.39, 0.29, 0.14, 0xaa937d],
]

function superellipse(t, n) {
  const x = cos(t),
    y = sin(t)
  const scale = Math.pow(abs(x) ** n + abs(y) ** n, -1 / n)
  return [x * scale, y * scale]
}

function piping(parent, profile, material, thickness) {
  const path = new THREE.CatmullRomCurve3(
    Array.from({ length: 72 }, (_, i) => profile((TAU * i) / 72)),
    true,
  )
  place(parent, new THREE.TubeGeometry(path, 108, thickness, 5, true), material)
}

function sectional(group, noise) {
  const linen = finish(noise, 0xfff4e1)
  const cord = plain(0xe4d6c1)
  function section(start, end, back) {
    const middle = (start + end) / 2,
      half = (end - start) * 0.5
    const profile = (t, v) => {
      const inner = (cos(t) < 0 && start > 0.25) || (cos(t) > 0 && end < length - 0.5)
      const [u, w] = superellipse(t, inner ? 8.5 : back ? 4.6 : 5.3)
      const [r, h] = superellipse(PI * (v - 0.5), back ? 2.8 : 3.45)
      const s = middle + half * u * (1 - (1 - r) ** (inner ? 2.02 : 1.48))
      let q, y, shade
      if (back) {
        const rise = 0.24 + 0.036 * cos((4.6 * (s - 0.9)) / length) - 0.062 * exp(-s * 3)
        q = -0.4 + 0.2 * w * r - h * 0.04
        y = 0.315 + rise * (1 + h)
        shade = 0.98 - 0.71 * exp(-Math.max(0, y - 0.407) * 12)
      } else {
        q = 0.58 * w * r
        y = 0.243 + 0.196 * h + 0.013 * w * w * r * r
        shade =
          (0.98 - 0.57 * exp(-Math.max(0, y - 0.06) * 12)) *
          (1 - 0.75 * exp(-Math.max(0, q + 0.18) * 8))
      }
      for (const [pos, depth] of pillows) {
        const occlusion = exp(-((s - pos) ** 2 * 10 + (q - depth) ** 2 * 12 + (y - 0.51) ** 2 * 22))
        shade *= 1 - 0.87 * occlusion
        if (!back) y -= 0.019 * occlusion
      }
      if (inner) shade *= 1 - 0.44 * Math.pow(abs((s - middle) / half), 24)
      return [arc(s, q, y), shade]
    }
    place(group, surface(96, 24, profile), linen)
    piping(group, (t) => profile(t, back ? 0.59 : 0.58)[0], cord, 0.004)
  }
  const breaks = [0, 1.49, 3.25, length]
  for (let i = 0; i < 3; i++) section(breaks[i], breaks[i + 1], false)
  section(0.17, 2.39, true)
  section(2.39, length - 0.41, true)
  place(
    group,
    surface(96, 12, (t, v) => {
      const [u, w] = superellipse(t, 7)
      const [r, h] = superellipse(PI * (v - 0.5), 6)
      return [arc(length / 2 + u * r * 2.28, 0.438 * w * r, 0.068 + 0.053 * h), 1]
    }),
    plain(0x41362a),
  )
}

function cushion(group, noise, [s, depth, width, height, yaw, roll, color]) {
  const pillow = new THREE.Group()
  pillow.position.copy(arc(s, depth, 0.397 + height * 0.46))
  pillow.rotation.set(-0.35, angle(s) + yaw, roll, 'YXZ')
  group.add(pillow)
  function profile(t, v) {
    const [u, w] = superellipse(t, 7)
    const a = (v - 0.5) * PI
    const x = u * cos(a),
      y = w * cos(a)
    // Vary the compression along each edge. The cloth dents continue over
    // both sides of the cushion and terminate in the stitched rim.
    const tuck = exp(-(((x - 0.11 * y) * 5) ** 2))
    const folds =
      sin(19 * x + y * 2 + s) * sin(32 * x + y) * y ** 4 +
      0.68 * sin(18 * y + 4 * x) * cos(22 * y + s) * x ** 6
    const p = point(
      width * 0.5 * x * (0.94 + 0.06 * y * y) + 0.008 * sin(4 * y + s),
      height * 0.5 * y * (0.895 + 0.105 * x * x) - 0.028 * Math.max(y, 0) ** 3 * tuck,
      0.133 * sin(a) * (1 + 0.6 * folds - 0.47 * y ** 4 * tuck) + 0.026 * x * x - 0.017 * y * y,
    )
    return [p, 0.96 - 0.52 * Math.max(0, -y) ** 2 + 0.16 * folds]
  }
  place(pillow, surface(96, 28, profile), finish(noise, color))
  piping(pillow, (t) => profile(t, 0.5)[0], plain(color), 0.0038)
}

function occlusion(x, z) {
  const theta = THREE.MathUtils.clamp(Math.atan2(cx - x, cz - z), angle(0.34), angle(length - 0.34))
  const sofa = hypot(x - cx + radius * sin(theta), z - cz + radius * cos(theta))
  const table = hypot(x - tableX, z - tableZ)
  return (
    (1 - 0.87 * exp(-((sofa / 0.62) ** 4))) *
    (1 - 0.49 * exp(-((sofa / 0.82) ** 2))) *
    (1 - 0.92 * exp(-((table / 0.42) ** 4))) *
    (1 - 0.64 * exp(-((table / 0.78) ** 2)))
  )
}

function rug(group, noise) {
  // Flat-woven oval with a reverse-pile selvedge, trimmed around the plinth.
  const rings = [0.952, 0.955, 0.96, 0.963, 0.966, 0.982, 0.986, 0.992, 0.997, 1, 1.002]
  const border = [1, 0.76, 0.78, 1, 0.92, 0.92, 0.68, 0.93, 0.85, 0.62, 0.35]
  const rows = 36 + rings.length
  const geo = surface(144, rows, (t, v) => {
    const i = Math.round(v * rows) - 37
    const r = i < 0 ? v * rows * 0.026 : rings[i]
    let x = -3.22 + 1.87 * cos(t)
    let z = 0.93 + 3.24 * sin(t)
    const d = hypot(x, z)
    const clearance = 0.095 * Math.log1p(exp((1.68 - d) / 0.095))
    x = -3.22 + r * (x * (1 + clearance / d) + 3.22)
    z = 0.93 + r * (z * (1 + clearance / d) - 0.93)
    const shade = (i < 0 ? 1 : border[i]) * occlusion(x, z)
    return [point(x, i === rings.length - 1 ? 0.001 : 0.022, z), shade]
  })
  const mat = finish(noise, 0xd0c1ab)
  const carpet = place(group, geo, mat)
  carpet.castShadow = false
  // The sectional overhangs the woven area. Extend its contact shadow onto the stone.
  const floor = new THREE.PlaneGeometry(4.8, 6.7, 48, 67)
  floor.rotateX(-PI / 2).translate(-2.97, 0.003, 0.34)
  const shade = [],
    pos = floor.getAttribute('position')
  for (let i = 0; i < pos.count; i++) {
    const a = 1 - occlusion(pos.getX(i), pos.getZ(i))
    shade.push(0.032, 0.023, 0.018, a * a * 0.7)
  }
  floor.setAttribute('color', new THREE.Float32BufferAttribute(shade, 4))
  const shadow = place(
    group,
    floor,
    new THREE.MeshBasicMaterial({
      transparent: true,
      vertexColors: true,
      depthWrite: false,
    }),
  )
  shadow.castShadow = shadow.receiveShadow = false
}

function coffeeTable(group, noise) {
  const table = new THREE.Group()
  table.position.set(tableX, 0.022, tableZ)
  group.add(table)
  const lathe = (profile, material, x, y, z) =>
    place(
      table,
      new THREE.LatheGeometry(
        profile.map(([r, h]) => new THREE.Vector2(r, h)),
        96,
      ),
      material,
      x,
      y,
      z,
    )
  const walnut = finish(noise, 0x624836, true)
  lathe(
    [
      [0, 0],
      [0.315, 0],
      [0.337, 0.011],
      [0.338, 0.027],
      [0.318, 0.052],
      [0.263, 0.115],
      [0.243, 0.157],
      [0.239, 0.186],
      [0.25, 0.213],
      [0.3, 0.238],
      [0.515, 0.26],
      [0.7, 0.29],
      [0.757, 0.308],
      [0.769, 0.316],
      [0.768, 0.327],
      [0.765, 0.332],
      [0.755, 0.335],
      [0, 0.335],
    ],
    walnut,
  )
  const papers = plain(0xebe0cc)
  function book(x, y, z, w, h, d, turn, color) {
    const shell = new THREE.Group()
    shell.position.set(x, y, z)
    shell.rotation.y = turn
    table.add(shell)
    const cover = plain(color)
    const lid = new RoundedBoxGeometry(w, 0.004, d, 1, 0.0018)
    place(shell, lid, cover, 0, 0.002)
    place(shell, lid, cover, 0, h - 0.002)
    place(shell, new THREE.BoxGeometry(w - 0.012, h - 0.008, d - 0.012), papers, 0, h / 2)
    place(shell, new RoundedBoxGeometry(w, h, 0.009, 1, 0.004), cover, 0, h / 2, d / 2 - 0.004)
  }
  book(0.26, 0.335, -0.08, 0.334, 0.042, 0.255, -0.15, 0xb3a493)
  book(0.246, 0.377, -0.09, 0.289, 0.031, 0.209, 0.093, 0xe5dfcf)
  lathe(
    [
      [0, 0],
      [0.069, 0],
      [0.071, 0.012],
      [0.098, 0.02],
      [0.14, 0.038],
      [0.177, 0.065],
      [0.197, 0.092],
      [0.196, 0.097],
      [0.19, 0.098],
      [0.171, 0.082],
      [0.145, 0.066],
      [0.112, 0.051],
      [0.072, 0.041],
      [0, 0.035],
    ],
    plain(0xe6d5bb, 0.48),
    -0.18,
    0.335,
    0.103,
  )
}

export function createLounge() {
  const group = new THREE.Group()
  group.name = 'Lounge'
  const noise = grain()
  rug(group, noise)
  sectional(group, noise)
  pillows.forEach((p) => cushion(group, noise, p))
  coffeeTable(group, noise)
  return group
}
