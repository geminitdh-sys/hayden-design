import * as THREE from 'three'

function paintedMap(width, height, draw) {
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  draw(canvas.getContext('2d'))
  const map = new THREE.CanvasTexture(canvas)
  map.colorSpace = THREE.SRGBColorSpace
  map.anisotropy = 4
  return map
}

// The supplied SSR rims have open barrels with no brake hardware behind them.
// Use one shared texture for the rotor machining, drill pattern and carrier.
function discTexture() {
  return paintedMap(1024, 1024, ctx => {
    ctx.translate(512, 512)
    const circle = (x, y, radius, fill) => {
      ctx.fillStyle = fill
      ctx.beginPath()
      ctx.arc(x, y, radius, 0, 2 * Math.PI)
      ctx.fill()
    }
    circle(0, 0, 730, '#414144')
    ctx.lineWidth = 2
    for (let r = 502; r >= 265; r--) {
      const gray = 86 + 9 * Math.sin(r * 4.31) + 4 * Math.sin(r * 72.47)
      ctx.strokeStyle = `rgb(${gray}, ${gray}, ${gray - 2})`
      ctx.beginPath()
      ctx.arc(0, 0, r, 0, 2 * Math.PI)
      ctx.stroke()
    }
    circle(0, 0, 263, '#1c1d20')
    circle(0, 0, 252, '#49494a')
    for (let i = 0; i < 36; i++) {
      for (let j = 0; j < 4; j++) {
        const r = 288 + 53 * j + (i % 2) * 23
        const a = 0.022 * j + 0.007 * j * j
        const x = r * Math.cos(a), y = r * Math.sin(a)
        circle(x, y + 1.2, 8.5, '#b6b7b3')
        circle(x, y, 7.7, '#202123')
      }
      if (i % 3 === 0) {
        circle(230, 0, 13, '#131313')
        circle(230, 0, 10, '#a5a4a0')
        circle(230, 0, 5, '#505050')
      }
      ctx.rotate(Math.PI / 18)
    }
  })
}

function brakeAssembly(caliper, artwork) {
  // Local +Z points toward the observer looking straight at the wheel.
  const group = new THREE.Group()
  const rotor = new THREE.Mesh(
    new THREE.CylinderGeometry(.192, .192, .03, 96).rotateX(Math.PI / 2),
    new THREE.MeshStandardMaterial({
      map: discTexture(), roughness: .44, metalness: .57,
    }),
  )
  rotor.position.z = .039
  const hub = new THREE.Mesh(
    new THREE.CylinderGeometry(.076, .078, .045, 56).rotateX(Math.PI / 2),
    new THREE.MeshStandardMaterial({ color: 0x35363a, metalness: .63, roughness: .42 }),
  )
  hub.position.z = .075

  const outline = new THREE.Shape()
  outline.moveTo(.128, -.097)
  outline.lineTo(.151, -.097)
  outline.quadraticCurveTo(.166, -.096, .175, -.081)
  outline.bezierCurveTo(.207, -.033, .207, .033, .175, .081)
  outline.quadraticCurveTo(.166, .096, .151, .097)
  outline.lineTo(.128, .097)
  outline.quadraticCurveTo(.113, .093, .114, .068)
  outline.quadraticCurveTo(.131, 0, .114, -.068)
  outline.quadraticCurveTo(.113, -.093, .128, -.097)
  const housing = new THREE.Mesh(new THREE.ExtrudeGeometry(outline, {
    depth: .023, bevelThickness: .007, bevelSize: .006, bevelSegments: 3,
  }), caliper)
  housing.position.z = .06

  // Crop the wordmark and GT3 glyphs from the supplied rear decal atlas.
  const mark = paintedMap(512, 80, ctx => {
    if (artwork) {
      ctx.drawImage(artwork, 0, 72, 1024, 96, 0, 0, 512, 80)
      return
    }
    ctx.font = 'bold 78px Arial, sans-serif'
    ctx.fillStyle = 'white'
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillText('PORSCHE', 256, 43)
  })
  const decal = new THREE.Mesh(
    new THREE.PlaneGeometry(.114, .017),
    new THREE.MeshBasicMaterial({ map: mark, transparent: true, depthWrite: false }),
  )
  decal.name = 'caliperMark'
  decal.rotation.z = Math.PI / 2
  decal.position.set(.155, 0, .0904)
  const caliperGroup = new THREE.Group()
  caliperGroup.name = 'caliper'
  caliperGroup.add(housing, decal)
  group.add(rotor, hub, caliperGroup)

  const capMap = paintedMap(256, 256, ctx => {
    ctx.fillStyle = '#c8c9cb'
    ctx.fillRect(0, 0, 256, 256)
    ctx.fillStyle = '#16171b'
    ctx.beginPath()
    ctx.arc(128, 128, 119, 0, 2 * Math.PI)
    ctx.fill()
    if (artwork) ctx.drawImage(artwork, 50, 210, 552, 103, 30, 109, 196, 38)
  })
  const cap = new THREE.Mesh(
    new THREE.CircleGeometry(.023, 40),
    new THREE.MeshStandardMaterial({ map: capMap, metalness: .38, roughness: .28 }),
  )
  cap.position.z = .123
  group.add(cap)
  return group
}

// The wheel faces are authored on the barrel's centre plane. Bring their
// existing spokes and lugs out together, leaving the tyre seats unchanged.
function fitWheel(mesh, toRoot, hardware) {
  const geo = mesh.geometry.clone()
  const positions = geo.getAttribute('position')
  const frame = new THREE.Matrix4().multiplyMatrices(toRoot, mesh.matrixWorld)
  const local = frame.clone().invert()
  const point = new THREE.Vector3()
  const bounds = new THREE.Box3()
  for (let i = 0; i < positions.count; i++) {
    bounds.expandByPoint(point.fromBufferAttribute(positions, i).applyMatrix4(frame))
  }
  const centre = bounds.getCenter(new THREE.Vector3())
  const side = Math.sign(centre.x)
  const axle = Math.sign(centre.z)
  const scale = axle > 0 ? 1 : 1.053
  const normal = new THREE.Vector3(side, .051, 0).normalize()
  for (let i = 0; i < positions.count; i++) {
    point.fromBufferAttribute(positions, i).applyMatrix4(frame)
    if (Math.abs(point.x - centre.x) < .07) {
      point.addScaledVector(normal, .105 * scale).applyMatrix4(local)
      positions.setXYZ(i, point.x, point.y, point.z)
    }
  }
  geo.computeBoundingBox()
  geo.computeBoundingSphere()
  mesh.geometry = geo
  hardware.position.copy(centre)
  hardware.scale.setScalar(scale)
  hardware.quaternion.setFromRotationMatrix(
    new THREE.Matrix4().lookAt(normal, new THREE.Vector3(), THREE.Object3D.DEFAULT_UP),
  )
  // Calipers are on the inboard side of each axle, facing the cabin.
  if (side !== axle) hardware.getObjectByName('caliper').rotateZ(Math.PI)
}

export function createWheels(root, meshes) {
  const source = meshes[2].material
  const rim = new THREE.MeshPhysicalMaterial({
    color: 0xc3c5c7, metalness: .8, roughness: .26,
    clearcoat: .32, clearcoatRoughness: .22,
    normalMap: source.normalMap, aoMap: source.aoMap, aoMapIntensity: .58,
    side: THREE.DoubleSide,
  })
  const rubber = new THREE.MeshStandardMaterial({
    color: 0x222225, roughness: .78, normalMap: meshes[92].material.normalMap,
    normalScale: new THREE.Vector2(1.15, 1.15), side: THREE.DoubleSide,
  })
  const caliper = new THREE.MeshPhysicalMaterial({
    color: 0xffbf08, metalness: .18, roughness: .29, clearcoat: .4, clearcoatRoughness: .18,
  })
  const brakes = brakeAssembly(caliper, meshes[21]?.material.map?.image)
  root.updateWorldMatrix(true, true)
  const toRoot = root.matrixWorld.clone().invert()
  for (const i of [2, 3, 4, 5]) {
    const mesh = meshes[i]
    mesh.material = rim
    meshes[i + 90].material = rubber
    const hardware = brakes.clone()
    fitWheel(mesh, toRoot, hardware)
    const decal = hardware.getObjectByName('caliperMark')
    decal.onBeforeRender = () => {
      decal.material.color.setHex(caliper.color.r > .18 ? 0x121214 : 0xe3e3e3)
    }
    root.add(hardware)
  }
  return { rims: [rim], calipers: [caliper] }
}
