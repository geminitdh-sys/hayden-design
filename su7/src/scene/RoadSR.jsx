import { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { roadFragment, roadVertex } from './roadShaders'

// Cross-sections go from the front bumper to the trunk. Flat face colours keep
// the SR silhouettes legible without additional light sources or texture maps.
function trafficShell() {
  const vertices = []
  const colors = []
  const color = new THREE.Color()
  function triangle(a, b, c, tint) {
    vertices.push(...a, ...b, ...c)
    color.set(tint)
    for (let i = 0; i < 3; i++) colors.push(color.r, color.g, color.b)
  }
  function quad(a, b, c, d, tint) {
    triangle(a, b, c, tint)
    triangle(a, c, d, tint)
  }

  const sections = [
    [-2.15, .81, .68, .72], [-1.98, .93, .79, .84],
    [-1.12, .95, .87, .95], [-.32, .95, .89, 1.41],
    [.68, .95, .91, 1.42], [1.56, .95, .97, 1.05],
    [2.02, .93, .92, 1.], [2.15, .86, .85, .91],
  ].map(([z, w, sill, roof]) => [
    [-w * .84, .18, z], [-w, .32, z], [-w, sill - .12, z],
    [-w * .94, sill, z], [-w * .74, roof, z],
    [w * .74, roof, z], [w * .94, sill, z],
    [w, sill - .12, z], [w, .32, z], [w * .84, .18, z],
  ])
  sections.slice(1).forEach((next, i) => {
    const current = sections[i]
    const window = i >= 2 && i <= 4 ? '#40566d' : '#94b0c4'
    const top = i === 2 || i === 4 ? '#506b80' : '#c2d8e9'
    const paint = ['#304156', '#66839b', '#b0c9df', window, top, window,
      '#b0c9df', '#66839b', '#304156', '#182530']
    current.forEach((point, j) => {
      const k = (j + 1) % current.length
      quad(point, next[j], next[k], current[k], paint[j])
    })
  })
  const rear = sections.at(-1).slice().reverse()
  for (const end of [sections[0], rear]) {
    for (let i = 1; i < end.length - 1; i++) {
      triangle(end[0], end[i], end[i + 1], '#566e85')
    }
  }
  for (const side of [-1, 1]) {
    const x = side * .59
    quad([x - .21, .61, 2.16], [x + .21, .61, 2.16],
      [x + .21, .71, 2.16], [x - .21, .71, 2.16], '#e8bec4')
    for (const z of [-1.35, 1.32]) {
      const rim = (angle, depth) => [side * depth, .32 + Math.cos(angle)*.32, z + Math.sin(angle)*.32]
      for (let i = 0; i < 12; i++) {
        const a = side * i * Math.PI / 6
        const b = side * (i + 1) * Math.PI / 6
        triangle([side * .96, .32, z], rim(a, .96), rim(b, .96), '#253344')
        quad(rim(b, .96), rim(a, .96), rim(a, .69), rim(b, .69), '#192533')
      }
    }
  }
  quad([-.79, .31, 2.16], [.79, .31, 2.16], [.79, .36, 2.16], [-.79, .36, 2.16], '#34495b')
  return { position: new Float32Array(vertices), color: new Float32Array(colors) }
}

const shell = trafficShell()

function spawnTraffic() {
  // Separate ranges leave space for the obstacle, even at maximum drift.
  return [[-3.75, 12, 4], [3.75, 6.4, 3], [0, 33, 5], [3.75, 47, 6]]
    .map(([x, distance, drift]) => ({
      x, distance, drift,
      phase: Math.random() * Math.PI * 2,
      rate: .16 + Math.random() * .11,
      height: .97 + Math.random() * .19,
    }))
}

function Obstacle({ pulseRef }) {
  return (
    <group position={[0, .58, -11.8]}>
      <mesh>
        <boxGeometry args={[2.84, 1.06, .56]} />
        <meshBasicMaterial color="#b93717" toneMapped={false} />
      </mesh>
      <mesh position={[0, 0, .281]}>
        <planeGeometry args={[2.74, .96]} />
        <meshBasicMaterial color="#521d19" toneMapped={false} />
      </mesh>
      <group ref={pulseRef}>
        {[-1, -.5, 0, .5, 1].map((x) => (
          <mesh key={x} position={[x, 0, .286]} rotation-z={-.45}>
            <planeGeometry args={[.24, .87]} />
            <meshBasicMaterial color="#ffb53e" toneMapped={false} transparent />
          </mesh>
        ))}
        {[-.49, .49].map((y) => (
          <mesh key={y} position={[0, y, .29]}>
            <planeGeometry args={[2.8, .07]} />
            <meshBasicMaterial color="#ffba44" toneMapped={false} transparent />
          </mesh>
        ))}
      </group>
    </group>
  )
}

export default function RoadSR({ drive, zen, alert, speedRef, progressRef }) {
  const root = useRef()
  const asphalt = useRef()
  const cars = useRef()
  const stripes = useRef()
  const traffic = useMemo(spawnTraffic, [])
  const uniforms = useMemo(() => ({
    ...THREE.UniformsUtils.clone(THREE.UniformsLib.fog),
    travel: { value: 0 }, elapsed: { value: 0 }, fade: { value: 0 },
    warning: { value: 0 }, night: { value: 0 },
    trafficXZ: { value: traffic.map(({ x }) => new THREE.Vector2(x, 0)) },
  }), [traffic])

  useFrame((_, dt) => {
    const amount = THREE.MathUtils.smoothstep(progressRef.current, .12, .96)
    root.current.visible = amount > 0
    if (!root.current.visible) return

    const { fade, travel, elapsed, night, warning } = asphalt.current.uniforms
    fade.value = amount
    travel.value = (travel.value + speedRef.current * dt / 3.6) % 9
    elapsed.value += dt
    night.value = THREE.MathUtils.damp(night.value, zen && !alert ? 1 : 0, 5, dt)
    warning.value = alert ? 1 : 0

    cars.current.children.forEach((car, i) => {
      const data = traffic[i]
      const phase = elapsed.value * data.rate + data.phase
      car.position.z = -data.distance + data.drift * Math.sin(phase)
      asphalt.current.uniforms.trafficXZ.value[i].y = -car.position.z
      car.material.opacity = amount * (.72 - .54 * night.value)
    })
    if (stripes.current) {
      const pulse = .84 + .16 * Math.sin(elapsed.value * 6.28)
      for (const strip of stripes.current.children) strip.material.opacity = pulse
    }
  })

  return (
    <group ref={root} visible={false}>
      <mesh rotation-x={-Math.PI / 2} position={[0, .001, -51]} renderOrder={-4}>
        <planeGeometry args={[28, 150]} />
        <shaderMaterial ref={asphalt} vertexShader={roadVertex} fragmentShader={roadFragment}
          uniforms={uniforms} transparent depthWrite={false} toneMapped={false} fog />
      </mesh>
      <group ref={cars}>
        {traffic.map(({ x, height }, i) => (
          <mesh key={i} position-x={x} scale-y={height}>
            <bufferGeometry>
              <bufferAttribute attach="attributes-position" args={[shell.position, 3]} />
              <bufferAttribute attach="attributes-color" args={[shell.color, 3]} />
            </bufferGeometry>
            <meshBasicMaterial vertexColors transparent toneMapped={false} />
          </mesh>
        ))}
      </group>
      {drive && alert && <Obstacle pulseRef={stripes} />}
    </group>
  )
}
