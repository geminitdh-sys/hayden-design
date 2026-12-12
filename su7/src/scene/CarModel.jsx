import { memo, useEffect, useMemo, useRef } from 'react'
import { useGLTF } from '@react-three/drei'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import carUrl from '../../xiaomi_su7.glb?url'

useGLTF.preload(carUrl, false)

const wheels = new Set(['Mesh1Mtl', 'Mesh2Mtl', 'Mesh3Mtl', 'Mesh4Mtl'])
export const pins = [
  { id: 'sensor', name: '车顶激光雷达', at: [0, 1.39, -0.19] },
  { id: 'ride', name: '空气悬架', at: [-0.968, 0.36, -1.45] },
  { id: 'lights', name: '前大灯', at: [-0.69, 0.622, -2.16] },
]

function prepareCar(source) {
  const body = new THREE.Group()
  const tires = new THREE.Group()
  const car = new THREE.Group()
  car.add(body, tires)
  const materials = new Map()
  source.updateWorldMatrix(true, true)
  // Flatten the static OBJ hierarchy, preserving the GLB's axis transform.
  source.traverse((node) => {
    if (!node.isMesh) return
    const mesh = node.clone(false)
    node.matrixWorld.decompose(mesh.position, mesh.quaternion, mesh.scale)
    const name = node.material.name
    if (!materials.has(name)) {
      // The GLB's untextured black paint gets a separate glossy clearcoat.
      const finish = name === 'Paint1Mtl'
        ? new THREE.MeshPhysicalMaterial({
            name, side: node.material.side, color: '#3FA9D5',
            metalness: 0.51, roughness: 0.26,
            clearcoat: 0.52, clearcoatRoughness: 0.18,
          })
        : node.material.clone()
      materials.set(name, finish)
    }
    mesh.material = materials.get(name)
    const material = mesh.material
    if (name === 'Mesh26Mtl') {
      material.color.set('#071421')
      material.metalness = 0.36
      material.roughness = 0.17
      material.opacity = 0.94
      material.depthWrite = false
      material.envMapIntensity = 0.24
    } else if (['Mesh16Mtl', 'Mesh24Mtl', 'Mesh25Mtl'].includes(name)) {
      material.color.set('#767d83')
      material.metalness = 0.25
      material.roughness = 0.36
    } else if (name === 'Mesh3Mtl') {
      material.color.set('#b0b8bf')
      material.metalness = 0.36
      material.roughness = 0.28
    } else if (name === 'Mesh2Mtl' || name === 'Mesh4Mtl') {
      material.color.set('#586068')
      material.metalness = 0.24
    } else if (name === 'Mesh19Mtl') {
      material.color.set('#390309')
      material.emissive.set('#ff1c2e')
      material.toneMapped = false
    } else if (name === 'Mesh62Mtl') {
      material.color.set('#343b42')
    } else if (name === 'Mesh68Mtl') {
      material.color.set('#777e83')
    } else if (name === 'Mesh17Mtl') {
      material.color.set('#5b2423')
    } else if (material.transparent && !material.opacity) {
      mesh.visible = false
    }
    const group = wheels.has(name) ? tires : body
    group.add(mesh)
  })
  const box = new THREE.Box3().setFromObject(car, true)
  const size = box.getSize(new THREE.Vector3())
  const scale = 4.8 / Math.max(size.x, size.z)
  car.scale.setScalar(scale)
  box.setFromObject(car, true)
  const center = box.getCenter(new THREE.Vector3())
  car.position.set(-center.x, -box.min.y, -center.z)
  return { car, body, scale, materials }
}

function Headlights({ enabled, drop }) {
  const lamps = useRef()
  useFrame(({ camera }) => {
    lamps.current.position.y = 0.605 - drop.current
    lamps.current.visible = enabled && camera.position.z < -1.75
    for (const lamp of lamps.current.children) {
      const facing = camera.position.x * Math.sign(lamp.position.x) - camera.position.z
      lamp.visible = facing > 1.6
    }
  })
  return (
    <group ref={lamps}>
      {[-1, 1].map(side => (
        <mesh key={side} position={[side * 0.72, 0, -2.18]} renderOrder={2}>
          <planeGeometry args={[1.05, 0.63]} />
          <shaderMaterial transparent blending={THREE.AdditiveBlending} depthWrite={false}
            vertexShader={`
              varying vec2 p;
              void main() {
                p = uv * 2. - 1.;
                vec4 center = modelViewMatrix * vec4(0.,0.,0.,1.);
                center.xy += position.xy;
                gl_Position = projectionMatrix * center;
              }
            `}
            fragmentShader={`
              varying vec2 p;
              void main() {
                float glow = exp(-5.*dot(p,p)) * .29 + .24 * exp(-9.*p.x*p.x-94.*p.y*p.y);
                gl_FragColor = vec4(vec3(56., 200., 255.) / 255., glow);
              }
            `} />
        </mesh>
      ))}
    </group>
  )
}

function CarModel({ drive, view, low, lights, markers, setLoaded }) {
  const point = useMemo(() => new THREE.Vector3(), [])
  const { scene } = useGLTF(carUrl, false)
  const { car, body, scale, materials } = useMemo(() => prepareCar(scene), [scene])
  const drop = useRef(0)
  useEffect(() => { setLoaded(true) }, [setLoaded])
  useEffect(() => () => materials.forEach((m) => m.dispose()), [materials])
  useFrame(({ invalidate }, dt) => {
    const delta = Math.min(dt, 0.06)
    const target = low ? 0.04 : 0
    drop.current = THREE.MathUtils.damp(drop.current, target, 6, delta)
    body.position.y = -drop.current / scale
    const front = materials.get('Mesh62Mtl')
    const rear = materials.get('Mesh19Mtl')
    if (front) {
      front.emissive.set(lights || drive ? '#aeeaff' : '#475361')
      front.emissiveIntensity = lights || drive ? 5 : 0.3
    }
    if (rear) rear.emissiveIntensity = drive ? 1.7 : lights ? 1.15 : 0.07
    if (Math.abs(drop.current - target) > 0.00005) invalidate()
  }, -0.4)
  // Project into the existing HUD tree so pins and canvas share a lifecycle.
  useFrame(({ camera, size }) => {
    if (drive) return
    camera.updateMatrixWorld()
    for (const pin of pins) {
      const marker = markers.current[pin.id]
      if (!marker) continue
      const facing = pin.id === 'sensor' ? camera.position.y > 1.25 :
        pin.id === 'ride' ? camera.position.x < -1.2 : camera.position.z < -2.1
      point.fromArray(pin.at)
      if (pin.id !== 'ride') point.y -= drop.current
      point.project(camera)
      const visible = (view === 'overview' || view === pin.id) && facing &&
        Math.abs(point.x) < .98 && Math.abs(point.y) < .98 && Math.abs(point.z) < 1
      marker.hidden = !visible
      if (visible) {
        const x = (1 + point.x) * size.width * .5
        const y = (1 - point.y) * size.height * .5
        marker.style.translate = `calc(${x}px - 50%) calc(${y}px - 50%)`
      }
    }
  })
  return (
    <>
      <primitive object={car} />
      <Headlights enabled={drive || lights} drop={drop} />
    </>
  )
}

export default memo(CarModel)
