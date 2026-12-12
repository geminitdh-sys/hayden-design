import { memo, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { ContactShadows, Environment, Lightformer } from '@react-three/drei'
import { MathUtils } from 'three'

const Softboxes = memo(function Softboxes() {
  return (
    <>
      <Environment resolution={256} frames={1}>
        <color attach="background" args={['#05080F']} />
        <Lightformer position={[0, 6, 1]} scale={[4.2, 12]} intensity={1.05} />
        <Lightformer position={[5, 2.8, 1]} scale={[12, 1.1]} intensity={4.0} color="#effaff" />
        <Lightformer position={[-5, 4, -0.8]} scale={[12, 1.55]} intensity={3.5} />
        <Lightformer position={[-6, 1.1, 1]} scale={[11, 0.48]} intensity={2} color="#9adaff" />
        <Lightformer position={[0, 4, -6]} scale={[9, 1.7]} intensity={3.15} />
        <Lightformer position={[0, 2, 7]} scale={[11, 1.5]} intensity={4.5} color="#b3e4ff" />
      </Environment>
      <hemisphereLight intensity={0.62} color="#e7f5ff" groundColor="#334963" />
      <directionalLight position={[2, 6, -4]} intensity={1.05} />
      <ContactShadows position={[0, 0.006, 0]} frames={1} scale={7} opacity={0.95}
        resolution={512} far={0.88} blur={2.15} />
    </>
  )
})

// A shadow and soft light pools fixed to the car. Compositing over the
// backdrop keeps the floor continuous even at very shallow orbit angles.
const floorFragment = /* glsl */ `
  varying vec2 p;
  uniform float lighting, parking;
  float pool(vec2 point, vec2 scale) {
    vec2 q = point / scale;
    return exp(-dot(q, q));
  }
  void main() {
    vec2 q = abs(p);
    float ambient = pool(p, vec2(4.0, 5.2));
    float rim = pool(vec2(q.x - .87, max(q.y - 1.23, 0.)), vec2(.63, .93));
    float shade = pool(max(q - vec2(.53, 1.5), 0.), vec2(.6,.86));
    float glow = pool(vec2(q.x-.80, p.y+2.94), vec2(.54, 1.12));
    float tire = pool(vec2(q.x-.84,q.y-1.45), vec2(.23,.42));
    vec3 c = vec3(.032,.049,.084) + vec3(.078,.126,.183) * ambient;

    // Project the floor ray onto three virtual heights. Broad gaussian
    // lobes approximate a satin reflection without a second scene render.
    vec2 ray = (p - cameraPosition.xz) / max(.45, cameraPosition.y);
    vec2 wheel = abs(p + ray * .22) - vec2(.83, 1.45);
    vec2 sill = abs(p + ray * .25);
    vec2 light = p + ray * .60;
    float lamp = pool(vec2(abs(light.x)-.71, light.y+2.12), vec2(.32,.46));
    c += vec3(.008,.074,.116) * pool(sill-vec2(.94,0.), vec2(.24,1.36));
    c *= 1. - .52 * pool(wheel, vec2(.38,.445));
    const vec3 ice = vec3(56., 200., 255.) / 255.;
    c += lighting * ice * (glow * .32 + rim * .112 + lamp * .145);
    c *= 1. - clamp(shade * 1.12 + tire * .78, 0., .97);
    float grain = fract(52.982 * fract(dot(gl_FragCoord.xy,vec2(.06711,.00584))));
    c += (grain-.5)*.012;
    gl_FragColor = vec4(c, parking*min(1., ambient*1.18));
  }
`

export default function Studio({ lights, drive, progressRef }) {
  const plane = useRef()
  const fill = useRef()
  const uniforms = useMemo(() => ({ lighting: { value: 1 }, parking: { value: 1 } }), [])
  useFrame(({ invalidate }, dt) => {
    const { lighting, parking } = plane.current.material.uniforms
    parking.value = 1 - progressRef.current
    plane.current.visible = parking.value > 0.001
    const target = lights || drive ? 1 : 0
    lighting.value = MathUtils.damp(lighting.value, target, 7, Math.min(dt, 0.07))
    fill.current.color.setRGB(1 - 0.5 * lighting.value, 0.8, 0.66 + 0.34 * lighting.value)
    fill.current.intensity = 0.4 + lighting.value * 0.85
    if (Math.abs(target - lighting.value) > 0.001) invalidate()
  })
  return (
    <>
      <Softboxes />
      <directionalLight ref={fill} position={[-6, 3, -5]} />
      <mesh ref={plane} rotation-x={-Math.PI / 2} renderOrder={-5}>
        <planeGeometry args={[34, 34]} />
        <shaderMaterial transparent depthWrite={false} uniforms={uniforms}
          vertexShader={`varying vec2 p;
            void main() {
              p = vec2(position.x,-position.y);
              gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.);
            }`}
          fragmentShader={floorFragment} />
      </mesh>
    </>
  )
}
