import {
  Group, Vector3, Matrix4, Mesh, MeshStandardMaterial, MeshPhysicalMaterial,
  CatmullRomCurve3, TubeGeometry, CylinderGeometry, TorusGeometry,
} from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { opticalPoint } from './shell.js'

function surfaceFrame(s, h, depth) {
  const p = opticalPoint(s, h, depth)
  const right = opticalPoint(s + .001, h, depth).sub(p).normalize()
  const up = opticalPoint(s, h + .001, depth).sub(p).normalize()
  const normal = new Vector3().crossVectors(right, up).normalize()
  right.crossVectors(up, normal)
  return new Matrix4().makeBasis(right, up, normal).setPosition(p)
}

export function createHardware() {
  const body = new Group()
  const platinum = new MeshStandardMaterial({ color: 0xc9d0d9, roughness: .21, metalness: .96 })
  const pearl = new MeshStandardMaterial({ color: 0xe2e6ee, roughness: .3, metalness: .48 })
  const dark = new MeshStandardMaterial({ color: 0x25303d, roughness: .33, metalness: .7 })
  const sapphire = new MeshPhysicalMaterial({
    color: 0x0c203b, metalness: .6, roughness: .17, clearcoat: 1,
    iridescence: .56, iridescenceIOR: 1.38,
  })
  const blue = new MeshStandardMaterial({ color: 0xcaeeff, emissive: 0x65cbff, emissiveIntensity: 1.3 })
  const groups = new Map()
  const part = (material, geometry) => {
    if (!groups.has(material)) groups.set(material, [])
    groups.get(material).push(geometry.index ? geometry.toNonIndexed() : geometry)
  }

  // Laminated optical edges with two polished inner filaments.
  function rail(material, start, end, h, d, lift, r) {
    const n = Math.max(18, Math.ceil(104 * Math.abs(end - start)))
    const points = Array.from({ length: n + 1 }, (_, i) =>
      opticalPoint(start + (end - start) * i / n, h, d, lift))
    const path = new CatmullRomCurve3(points)
    part(material, new TubeGeometry(path, n, r, 8, false))
  }
  for (const h of [0, 1]) {
    const sign = 2 * h - 1
    rail(platinum, -1, 1, h, -.069, .020 * sign, .023)
    rail(pearl, -1, 1, h, -.052, .029 * sign, .011)
    rail(platinum, -1, 1, h, .035, .039 * sign, .0075)
    rail(platinum, -1, 1, h, -.079, -.034 * sign, .006)
  }
  for (const side of [-1, 1]) {
    // Layered waveguide couplers recessed into the temples.
    let basis = surfaceFrame(side * .897, .5, -.026)
    function box(mat, x, y, z, w, h, d, r) {
      const g = new RoundedBoxGeometry(w, h, d, 2, r)
      part(mat, g.translate(x * side, y, z).applyMatrix4(basis))
    }
    function ring(mat, r, w, d) {
      part(mat, new TorusGeometry(r, w, 8, 48).translate(0, 0, d).applyMatrix4(basis))
    }
    function lens(mat, r, d) {
      part(mat, new CylinderGeometry(r, r, .018, 48).rotateX(Math.PI / 2)
        .translate(0, 0, d).applyMatrix4(basis))
    }
    box(platinum, .02, 0, -.032, .56, .405, .11, .055)
    box(pearl, .021, 0, .003, .546, .374, .082, .041)
    box(pearl, .02, 0, -.072, .545, .389, .087, .043)
    basis.multiply(new Matrix4().makeRotationY(Math.PI))
    lens(pearl, .129, .123)
    ring(platinum, .112, .012, .135)
    lens(dark, .078, .139)
    lens(sapphire, .049, .152)
    basis.multiply(new Matrix4().makeRotationY(-Math.PI))
    box(platinum, .132, .035, .046, .25, .27, .015, .007)
    for (let i = 0; i < 7; i++) box(dark, .059 + .024 * i, .035, .055, .007, .212, .004, .002)
    box(blue, .122, -.126, .05, .23, .017, .01, .005)
    for (let j = 0; j < 5; j++) {
      rail(j === 2 ? blue : platinum, side * .635, side * .852, .414 + j * .043,
        .0, 0, j === 2 ? .007 : .01)
    }
    for (const [s, h, scale] of [[.845, .5, 1], [.652, .505, .72], [.594, .509, .26]]) {
      basis = surfaceFrame(side * s, h, .017).scale(new Vector3(scale, scale, scale))
      lens(platinum, .133, 0)
      ring(pearl, .113, .014, .014)
      lens(dark, .099, .012)
      ring(platinum, .079, .006, .024)
      lens(sapphire, .072, .022)
      ring(dark, .048, .009, .029)
      lens(sapphire, .038, .03)
      box(blue, .019, .023, .042, .015, .012, .005, .002)
    }
    for (const h of [.05, .95]) {
      rail(pearl, side * .89, side * .58, h, -.04, 0, .028)
      rail(platinum, side * .89, side * .456, h, -.015, 0, .014)
      rail(blue, side * .887, side * .61, h, .004, 0, .006)
    }
  }
  for (const [material, geometries] of groups) {
    const mesh = new Mesh(mergeGeometries(geometries), material)
    body.add(mesh)
  }
  return { body, blue }
}
