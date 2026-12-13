import {
  BufferGeometry, CustomBlending, Float32BufferAttribute, MathUtils, Mesh, MeshBasicMaterial,
  MeshStandardMaterial, OneFactor, OneMinusSrcAlphaFactor, SrcAlphaFactor,
} from 'three'
import headData from './mannequin.bin?url'

const { lerp, smootherstep, degToRad } = MathUtils
export const duration = 5.8

// Adapted from the MakeHuman hm08 base mesh (CC0). The compact little-endian
// buffer contains a vertex count, fixed-point positions, triangles and baked
// ambient occlusion sampled against the head, temples and strap.
export function readHead(bytes) {
  const n = new DataView(bytes).getUint32(0,true)
  const vertices = new Int16Array(bytes, 4, 3*n)
  const indices = new Uint16Array(bytes, 4+6*n, (bytes.byteLength-4-7*n)/2)
  const occlusion = new Uint8Array(bytes, bytes.byteLength-n)
  const colors = new Float32Array(3*n)
  for (let i=0; i<n; i++) {
    const y = vertices[3*i+1]/5000, z = vertices[3*i+2]/5000
    // Soft contact shadow from the otherwise clear optical shell.
    const proximity = Math.exp(-(((y+.045)/.99)**4))*MathUtils.smoothstep(z,.15,1.38)
    const underJaw = MathUtils.smoothstep(-y,1.9,2.92)*(1-MathUtils.smoothstep(-y,3.0,4.4))
    const shade = (1 - .89*occlusion[i]/255) * (1-.19*proximity) * (1-.18*underJaw)
    colors.set([shade,shade,shade],3*i)
  }
  const g = new BufferGeometry()
  g.setAttribute('position', new Float32BufferAttribute(Float32Array.from(vertices,v=>v/5000),3))
  g.setAttribute('color', new Float32BufferAttribute(colors,3))
  g.setIndex(Array.from(indices))
  g.computeVertexNormals()
  return g
}

export async function createWearingShot(scene) {
  const response = await fetch(headData)
  if (!response.ok) throw new Error('Unable to load the fitting model')
  const geometry = readHead(await response.arrayBuffer())
  const opacity = { value: 1 }
  const matte = new MeshStandardMaterial({
    color: 0xe0dfdc, roughness: .79, vertexColors: true,
    blending: CustomBlending, blendSrc: SrcAlphaFactor, blendDst: OneMinusSrcAlphaFactor,
    blendSrcAlpha: OneFactor, blendDstAlpha: OneMinusSrcAlphaFactor,
  })
  // Keep the bust in the opaque transmission input through the entire dissolve.
  // A depth prepass prevents the inside of the mouth and eyes showing through.
  matte.onBeforeCompile = shader => {
    shader.uniforms.uWearOpacity = opacity
    shader.fragmentShader = 'uniform float uWearOpacity;\n'+shader.fragmentShader
      .replace('#include <opaque_fragment>', '#include <opaque_fragment>\ngl_FragColor.a=uWearOpacity;')
  }
  const head = new Mesh(geometry,matte)
  const depth = new Mesh(geometry,new MeshBasicMaterial({colorWrite:false}))
  depth.renderOrder = 4
  head.renderOrder = 5
  head.name = 'Porcelain fitting form'
  scene.add(head,depth)

  function expose(value) {
    head.visible = value > 0
    depth.visible = value > 0 && value < 1
    opacity.value = value
  }
  expose(0)
  return { expose }
}

// Animate only the camera, keeping the head and headset registered in 3D.
export function shotAt(time, width, height, frame, reduced) {
  const turn = reduced ? .64 : smootherstep(time, -.55, 4.6)
  const exit = reduced ? (time >= duration ? 1 : 0) : smootherstep(time, 4.22, duration)
  const alpha = reduced ? 1-exit : 1-smootherstep(time,4.2,5.28)
  const portrait = width < height * 1.06
  const mobile = width < 720 && portrait
  const pxPerUnit = Math.min(width*.18, height*(portrait ? .084 : lerp(.137,.144,turn)))
  const eyeY = portrait ? (mobile ? .497 : .475) : .465
  return {
    alpha, exit,
    distance: lerp(height / (2 * Math.tan(degToRad(17/2)) * pxPerUnit), frame.distance, exit),
    azimuth: degToRad(lerp(lerp(63,32,turn),45,exit)),
    polar: degToRad(90-lerp(lerp(1.7,5.4,turn),13.4,exit)),
    x: lerp(portrait ? .50 : .533, frame.x, exit),
    y: lerp(eyeY,frame.y,exit),
    focus: reduced ? .72 : lerp(.25,.72,smootherstep(time,.45,2.85)),
  }
}
