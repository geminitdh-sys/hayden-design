import { useLayoutEffect, useRef } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import { OrbitControls } from '@react-three/drei'
import * as THREE from 'three'

// Off-axis projection keeps the orbit pivot on the car, clear of the controls.
function preset(mode, aspect) {
  const compact = aspect < 1.18
  const width = Math.min(1.83, Math.max(aspect, 0.4))
  const fit = compact ? 1.13 / Math.min(width, 0.92) : 1.6 / width
  const poses = {
    overview: [[-7.02, 2.03, -5.14], [0, 0.61, 0]],
    sensor: [[-2.65, 2.62, -2.7], [0, 1.13, -0.38]],
    ride: [[-4.16, 0.85, -1.32], [-0.87, 0.55, -1.31]],
    lights: [[-2.23, 1.05, -4.22], [-0.41, 0.63, -2.03]],
    drive: [[0, 4.95, 11.55], [0, 0.25, -6.25]],
  }
  const [offset, aim] = poses[mode]
  const driving = mode === 'drive'
  const target = new THREE.Vector3(...aim)
  const position = new THREE.Vector3(...offset)
  if (!driving) position.multiplyScalar(fit).add(target)
  return {
    position, target,
    fov: driving ? 37 : 30,
    x: compact ? 0 : driving ? 0.073 : 0.142,
    y: compact && !driving ? (aspect < 0.85 ? 0.176 : 0.215) : driving ? 0.044 : 0.036,
  }
}

function project(camera, size, x, y) {
  camera.setViewOffset(size.width, size.height, -size.width * x, size.height * y, size.width, size.height)
}

export default function CameraRig({ drive, view, revision, progressRef }) {
  const controls = useRef()
  const shot = useRef()
  const offset = useRef({ x: 0, y: 0 })
  const ready = useRef(false)
  const { camera, size, invalidate } = useThree()

  useLayoutEffect(() => {
    const next = preset(drive ? 'drive' : view, size.width / size.height)
    const orbit = controls.current
    if (!ready.current) {
      ready.current = true
      camera.position.copy(next.position)
      orbit.target.copy(next.target)
      camera.fov = next.fov
      offset.current = { x: next.x, y: next.y }
      project(camera, size, next.x, next.y)
      orbit.update()
    }
    const a = new THREE.Spherical().setFromVector3(camera.position.clone().sub(orbit.target))
    const b = new THREE.Spherical().setFromVector3(next.position.clone().sub(next.target))
    // Choose the short arc, so the camera never flies through the cabin.
    b.theta = a.theta + Math.atan2(Math.sin(b.theta - a.theta), Math.cos(b.theta - a.theta))
    shot.current = {
      a, b, start: orbit.target.clone(), next, xy: offset.current,
      fov: camera.fov, progress: progressRef.current, time: 0,
      duration: Math.abs(b.theta - a.theta) > 1.35 ? 1.5 : 0.95,
    }
    invalidate()
  }, [camera, size, view, drive, revision, invalidate, progressRef])

  useFrame((_, delta) => {
    const move = shot.current
    if (!move) return
    const { a, b, start, next, xy } = move
    const t = Math.min(1, (move.time += Math.min(delta, 0.08)) / move.duration)
    const ease = t * t * (3 - 2 * t)
    const mix = (from, to) => THREE.MathUtils.lerp(from, to, ease)
    const orbit = controls.current
    orbit.target.lerpVectors(start, next.target, ease)
    camera.position.setFromSphericalCoords(
      mix(a.radius, b.radius), mix(a.phi, b.phi), mix(a.theta, b.theta)
    ).add(orbit.target)
    camera.fov = mix(move.fov, next.fov)
    const x = mix(xy.x, next.x)
    const y = mix(xy.y, next.y)
    offset.current = { x, y }
    project(camera, size, x, y)
    orbit.update()
    progressRef.current = mix(move.progress, drive ? 1 : 0)
    if (t >= 1) shot.current = null
    invalidate()
  }, -0.8)

  function interrupt() {
    shot.current = null
    progressRef.current = drive ? 1 : 0
  }

  return (
    <OrbitControls ref={controls} enablePan={false} enableDamping dampingFactor={0.085}
      minDistance={view === 'overview' ? 3.1 : 2.2} maxDistance={36} minPolarAngle={0.15}
      maxPolarAngle={Math.PI * 0.493} onStart={interrupt} rotateSpeed={0.64} zoomSpeed={0.65} />
  )
}
