import * as T from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js'
import { createWheels } from './wheels'
import { createLamps } from './lamps'

// The intake screens are untextured shells. A local hexagonal perforation
// follows their curvature, fading to a uniform average at subpixel sizes.
function intakeScreen() {
  const mat = new T.MeshStandardMaterial({
    color: 0x262729, metalness: .38, roughness: .54, side: T.DoubleSide,
  })
  mat.onBeforeCompile = shader => {
    shader.vertexShader = 'varying vec3 grille;\n' + shader.vertexShader.replace(
      '#include <begin_vertex>',
      '#include <begin_vertex>\ngrille=(modelMatrix*vec4(position,1.)).xyz;'
    )
    shader.fragmentShader = 'varying vec3 grille;\n' + shader.fragmentShader.replace(
      '#include <opaque_fragment>', `
      vec2 p = vec2(grille.x + 0.85*grille.z*sign(grille.x)*smoothstep(.51,.88,abs(grille.x)),grille.y) * 76.0;
      vec2 cell = vec2(1.0,1.73205);
      vec2 a = mod(p,cell)-cell*.5;
      vec2 b = mod(p+cell*.5,cell)-cell*.5;
      vec2 q = dot(a,a)<dot(b,b) ? a : b;
      float dist = max(abs(q.x),dot(abs(q),vec2(.5,.866025)));
      float aa = clamp(length(fwidth(p))*.24,.02,.24);
      float rim = smoothstep(.405-aa,.405+aa,dist);
      float glint = rim * (.80 - q.y*.59);
      glint = mix(glint,.26,smoothstep(.46,1.2,length(fwidth(p))));
      outgoingLight = (outgoingLight+.048*envMapIntensity)*(.064+glint*1.45);
      #include <opaque_fragment>`)
  }
  return mat
}

function addOcclusion(meshes, data) {
  let offset = 0
  const seen = new Set()
  for (const { geometry, material } of meshes) {
    const count = geometry.attributes.position.count
    const bytes = data.subarray(offset, offset + count)
    offset += count
    geometry.setAttribute('occlusion', new T.BufferAttribute(bytes, 1, true))
    if (seen.has(material) || !bytes.some(v => v < 255) || material === meshes[223].material) continue
    seen.add(material)
    material.onBeforeCompile = shader => {
      shader.vertexShader = 'attribute float occlusion; varying float vAO;\n' +
        shader.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
          float aboveFloor = (modelMatrix * vec4(position, 1.)).y;
          vAO = occlusion * mix(.28,1.,smoothstep(.04,.705,aboveFloor));`)
      shader.fragmentShader = 'varying float vAO;\n' + shader.fragmentShader.replace(
        '#include <opaque_fragment>', 'outgoingLight *= mix(.12,1.,vAO);\n#include <opaque_fragment>')
    }
  }
  if (offset !== data.byteLength) throw Error('模型与环境光遮蔽数据不匹配')
}

export async function loadCar(onProgress) {
  const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder)
  const base = import.meta.env.BASE_URL + 'porsche/'
  const [gltf, ao] = await Promise.all([
    loader.loadAsync(base + 'gt3.glb', e => onProgress(e.loaded / (e.total || 29899468))),
    fetch(base + 'occlusion.bin').then(r => {
      if (!r.ok) throw new Error('Missing ambient occlusion data')
      return r.arrayBuffer()
    }),
  ])
  const root = gltf.scene
  const meshes = []
  root.traverse(obj => {
    if (!obj.isMesh) return
    const index = gltf.parser.associations.get(obj).meshes
    obj.userData.materialIndex = gltf.parser.json.meshes[index].primitives[0].material
    meshes[index] = obj
  })
  const wheels = createWheels(root, meshes)
  const lamps = createLamps(root, meshes)
  const paint = new T.MeshPhysicalMaterial({
    color: 0x0666cc, clearcoat: .87, clearcoatRoughness: .058, specularIntensity: .58,
    roughness: .25, metalness: .23, side: T.DoubleSide,
  })
  const carbon = new T.MeshPhysicalMaterial({
    color: 0x202124, metalness: .45, roughness: .46, clearcoat: .29, clearcoatRoughness: .28,
    normalMap: meshes[280].material.normalMap, normalScale: new T.Vector2(.15, .15), side: T.DoubleSide,
  })
  const black = new T.MeshStandardMaterial({ color: 0x151618, metalness: .27, roughness: .4, side: T.DoubleSide })
  const windows = new T.MeshPhysicalMaterial({
    color: 0x0c1721, roughness: .12, metalness: .38, clearcoat: .18, specularIntensity: .48,
    clearcoatRoughness: .08, transparent: true, opacity: .785, depthWrite: false,
    side: T.DoubleSide, forceSinglePass: true,
  })
  const replace = (ids, mat) => ids.forEach(i => { meshes[i].material = mat })
  replace([234, 242, 248, 279], paint)
  replace([226, 280, 281, 282, 283, 284, 291, 292], carbon)
  replace([223], intakeScreen())
  replace([227, 228, 229, 230, 231, 232, 235, 236, 237, 243, 244, 249, 250, 251, 252,
    253, 254, 255, 256, 257, 258, 261, 262, 285, 286, 287, 288, 294, 306, 307], black)
  replace([218, 239, 245, 309, 310, 311], windows)
  // The source has coincident inner glass shells and a white RS side graphic.
  for (const i of [18, 219, 240, 246]) meshes[i].visible = false
  for (const i of [12, 21, 233]) {
    const source = meshes[i].material
    meshes[i].material = new T.MeshStandardMaterial({
      map: source.map, metalness: .23, roughness: .38, side: T.DoubleSide,
      transparent: i === 21, depthWrite: i !== 21,
    })
  }
  addOcclusion(meshes, new Uint8Array(ao))
  root.position.set(-.095647, .0604, 0)
  root.updateMatrixWorld(true)
  return { root, lamps, materials: { paint: [paint], ...wheels } }
}
