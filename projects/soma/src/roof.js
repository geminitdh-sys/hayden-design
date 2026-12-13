import * as THREE from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'

const count = 8,
  start = -3.1,
  end = 5.75
const pitch = (end - start) / count
const edge = 0.012

// The front leaf is on the lowest track. Each following leaf rises just
// enough to let it pass. All positions depend only on travel, even in reverse.
export function panelPose(index, travel) {
  const t = THREE.MathUtils.clamp(travel, 0, 1)
  const lift = THREE.MathUtils.smoothstep(t, 0, 0.17)
  const sliding = THREE.MathUtils.smoothstep(t, 0.135, 1)
  const initial = start + (index + 0.5) * pitch
  const slot = end + 0.5 * pitch + index * 0.041
  return { z: THREE.MathUtils.lerp(initial, slot, sliding), y: 3.875 + index * 0.088 * lift }
}
export function createRoof(scene, state, stone, grain) {
  const root = new THREE.Group()
  root.name = '天穹 · 八段式硬顶'
  scene.add(root)
  const satin = new THREE.MeshStandardMaterial({ color: 0x6b675d, metalness: 0.24, roughness: 0.48 })
  const steel = new THREE.MeshStandardMaterial({ color: 0xc6baa4, metalness: 0.25, roughness: 0.38 })
  const lumen = new THREE.MeshBasicMaterial({ color: 0xffefd3 })
  const reveal = new THREE.MeshBasicMaterial({ color: 0x2d302f })
  function piece(g, geometry, mat, x, y, z) {
    const mesh = new THREE.Mesh(geometry, mat)
    mesh.position.set(x, y, z)
    g.add(mesh)
    return mesh
  }
  function beam(w, h, d, x, y, z, mat, r = 0.0) {
    return piece(
      root,
      r ? new RoundedBoxGeometry(w, h, d, 3, r) : new THREE.BoxGeometry(w, h, d),
      mat,
      x,
      y,
      z,
    )
  }
  // Recessed rails, fixed over the pendant, and a deep storage pocket aft.
  beam(2.63, 0.42, 10.94, -4.158, 4.001, 2.11, stone, 0.062)
  beam(0.86, 0.42, 10.94, 5.077, 4.001, 2.11, stone, 0.062)
  beam(7.5, 0.268, 0.236, 0.9, 3.94, -3.219, stone, 0.037)
  beam(7.5, 0.168, 1.826, 0.9, 3.736, 6.663, stone, 0.038)
  beam(7.5, 0.085, 1.826, 0.9, 4.6, 6.663, stone)
  beam(7.5, 0.86, 0.068, 0.9, 4.214, 7.49, satin)
  for (const x of [-2.85, 4.65]) {
    const s = x < 0 ? 1 : -1
    beam(0.103, 0.218, 8.9, x, 3.902, 1.326, satin, 0.013)
    beam(0.023, 0.021, 8.92, x + 0.022 * s, 3.785, 1.327, lumen)
    beam(0.021, 0.021, 8.88, x - 0.139 * s, 3.785, 1.327, reveal)
    beam(0.027, 0.042, 8.9, x + 0.055 * s, 3.846, 1.326, steel)
  }
  beam(7.44, 0.016, 0.022, 0.9, 3.806, -3.153, lumen)
  beam(7.45, 0.016, 0.024, 0.9, 3.65, 5.865, lumen)
  const skin = new THREE.ShaderMaterial({
    uniforms: { ...state, grain: { value: grain } },
    vertexShader: `varying vec3 p,n,W;
      void main(){
        p=position;n=mat3(modelMatrix)*normal;
        vec4 w=modelMatrix*vec4(position,1.);W=w.xyz;
        gl_Position=projectionMatrix*viewMatrix*w;
      }`,
    fragmentShader: `varying vec3 p,n,W;
      uniform sampler2D grain;
      uniform float night,dusk,roof;
      uniform vec2 modes;
      void main(){
        float rim=abs(p.z);
        float brushed=texture2D(grain,p.xz*vec2(.051,1.7)).r-.5;
        float x=abs(p.x);
        float shade=.472+.066*smoothstep(-2.5,3.7,p.x)-.034*p.z-.024*W.z;
        shade+=.113*(1.-abs(n.y))+.18*max(0.,n.y);
        float falloff=exp(-abs(rim-.545)*31.);
        vec3 tint=mix(vec3(1.,.974,.914),vec3(.984,.798,.652),dusk);
        tint=mix(tint,vec3(.248,.322,.43),night);
        vec3 c=tint*(shade-.105*falloff+brushed*.086);
        c-=.058*exp(-abs(x-3.7)*6.);
        c+=vec3(.976,.855,.657)*(.053+.163*roof)*exp(-abs(x-3.7)*3.);
        c+=vec3(.951,.921,.861)*(.042+.086*roof)*smoothstep(.529,.549,rim);
        c+=vec3(-.048,.005,.036)*modes.x;
        gl_FragColor=sRGBTransferEOTF(vec4(c,1.));
        #include <colorspace_fragment>
      }`,
  })
  const geometry = new RoundedBoxGeometry(7.404, 0.073, pitch - edge, 2, 0.015)
  const leadingEdge = new THREE.BoxGeometry(7.294, 0.011, 0.016)
  const tracks = new THREE.BoxGeometry(0.086, 0.085, 0.236)
  const panels = Array.from({ length: count }, (_, i) => {
    const panel = new THREE.Group()
    panel.name = '天穹面板 ' + (i + 1)
    root.add(panel)
    panel.position.x = 0.9
    piece(panel, geometry, skin, 0, 0, 0)
    piece(panel, leadingEdge, i === 0 ? lumen : steel, 0, -0.031, -pitch * 0.5 + 0.022)
    for (const side of [-1, 1]) piece(panel, tracks, satin, 3.726 * side, 0, 0)
    return panel
  })
  function update() {
    const v = state.travel.value
    for (let i = 0; i < count; i++) {
      const pose = panelPose(i, v)
      panels[i].position.set(0.9, pose.y, pose.z)
    }
    state.roof.value = THREE.MathUtils.smoothstep(v, 0.135, 1)
    lumen.color
      .setRGB(1, 0.873, 0.67)
      .multiplyScalar(0.94 - 0.34 * state.night.value - 0.17 * state.roof.value)
  }
  update()
  return { root, update }
}
