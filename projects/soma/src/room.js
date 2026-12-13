import * as THREE from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { createOlive, createDust } from './tree.js'
import { createLounge } from './lounge.js'
import { pendant } from './pendant.js'
import { addHorizon } from './horizon.js'
import { createRoof } from './roof.js'

// World-space textures let the floor, cove and rounded returns share a grain size.
const vertexShader = /* glsl */ `
#include <common>
#include <shadowmap_pars_vertex>
varying vec3 W;
varying vec3 N;
void main(){
  vec4 worldPosition = modelMatrix * vec4(position, 1.);
  W = worldPosition.xyz;
  vec3 transformedNormal = normalMatrix * normal;
  N = inverseTransformDirection(transformedNormal, viewMatrix);
  gl_Position = projectionMatrix * viewMatrix * worldPosition;
  #include <shadowmap_vertex>
}
`
const fragmentShader = /* glsl */ `
#include <common>
#include <packing>
#include <bsdfs>
#include <lights_pars_begin>
#include <shadowmap_pars_fragment>
#include <shadowmask_pars_fragment>
varying vec3 W;
varying vec3 N;
uniform vec2 modes;
uniform float time;
uniform float wake, roof, night, dusk, frost;
uniform sampler2D grain;
uniform int kind;

float textureN(vec2 p){ return texture2D(grain,p).r - .5; }
float sq(float v){return v*v;}
float line(float d, float w){ return 1.-smoothstep(w,w+fwidth(d),abs(d)); }
vec3 room(){
  vec3 v=normalize(cameraPosition-W);
  vec2 p = abs(N.y)>.6 ? W.xz : vec2(W.x-W.z,W.y);
  vec2 w = p * vec2(.52,2.);
  float dust = textureN(p*2.3);
  float vein = textureN(w*.077) + textureN(w*.15)*.6 + textureN(w*.33)*.4;
  float chalk = textureN(p*.18)+textureN(p*.56)*.6+textureN(p*.97)*.35;
  float mineral = dust*.095+chalk*.069+vein*.046+textureN(p*.011)*.025;
  float x=W.x,y=W.y,z=W.z;
  float right=smoothstep(-3.7,3.7,x);
  float r=length(W.xz);
  float shadow=getShadowMask();
  vec2 proj=W.xz+vec2(.375,-.25)*(3.85-y);
  float distanceEdge=min(min(proj.x+2.85,4.65-proj.x),min(proj.y+3.1,mix(-3.1,5.75,roof)-proj.y));
  float skylight=smoothstep(-.21,.21,distanceEdge)*smoothstep(.0,.08,roof);
  float litWindow=(1.-.77*frost);
  vec3 c;
  vec3 cream=vec3(1.,.953,.884);
  vec3 sun=vec3(1.,.891,.715);
  if(kind==0){
    // Polished limestone. Diffuse daylight and a broad, rough window reflection.
    float pool=smoothstep(-1.55,-1.26,x-.26*z)*(.42+.58*smoothstep(-2.,.77,x));
    float bar=z-.43*x;
    pool*=1.-.82*exp(-sq((bar+2.29)*7.5))-.78*exp(-sq((bar-1.5)*7.5));
    float edge=min(min(5.4-abs(x),z+3.3),7.5-z);
    float window = smoothstep(1.,1.8,x+.6*z);
    float bounce=smoothstep(-.22,.6,v.y);
    c=vec3(.364,.355,.34) + cream*(right*.209 + window*.057);
    c+=sun*(pool*.233+.03)*shadow*litWindow;
    c+=vec3(.23,.221,.204)*skylight*shadow + .038*roof;
    float reflected=exp(-sq((x-1.62)*.754))*(1.-smoothstep(-2.6,2.,z));
    c+=vec3(1.,.732,.394)*reflected*dusk*.235*litWindow;
    c+=vec3(.082,.108,.13)*exp(-sq((z+2.5)*.66))*shadow*litWindow;
    c+=cream*.14*smoothstep(1.2,3.,x+.03*mineral)* (1.-bounce);
    c*=1.-.34*exp(-max(0.,edge)*4.);
    c*=1.-.114*exp(-max(0.,r-.44)*16.);
    c*=1.-.76*exp(-max(0.,length(W.xz-vec2(3.35,-1.65))-.87)*5.1);
    c*=1.-.24*exp(-sq((x+3.5)*.44)-sq((z+.4)*.52));
    c+=vec3(.67,.88,1.)*.076*exp(-sq(x*2.33)-sq((z-.64)*1.6));
    vec2 joint=abs(fract((W.xz+vec2(1.4,1.35))/2.8)-.5);
    c-=.062*line(min(joint.x,joint.y),.00044);
    c+=mineral*.8;
  }else if(kind==1){
    // Deep relief around the plaster and the indirect strip lighting.
    float distToLight=max(0.,3.843-y);
    float arch=x-1.22*y;
    float lit=smoothstep(-2.86,-2.46,arch)*smoothstep(-1.4,2.9,x+2.39);
    float wall=.287+right*.273+N.x*.12+.02*y;
    c=cream*wall;
    float filtered=.75+.25*shadow;
    c+=sun*(lit*.32*filtered+.193*exp(-abs(x-2.23)*2.46));
    c-=.115*exp(-sq((arch+1.34)*7.6))*lit;
    c*=1.-.31*exp(-sq((x+3.26)*.575)-sq((y-.42)*1.28));
    c-=.115*exp(-max(0.,y)*6.);
    c-=.081*exp(-abs(x+2.91)*2.5);
    c+=sun*(.274*exp(-distToLight*6.5)+.19*exp(-distToLight*23.));
    c+=sun*.12*exp(-abs(x+2.99)*9.);
    c+=mineral*.73;
    c-=.038*line(abs(fract((x+.11)*.627)-.5),.0008);
    c+=vec3(.72,.97,1.)*exp(-sq(x*.76)-sq((y-1.78)*.7))*(.025+wake*.08);
  }else if(kind==2){
    float edge=min(min(5.4-abs(x),z+3.3),7.5-z);
    c=cream*(.319+.174*right+.065*abs(N.z)+.052*abs(N.x));
    c*=1.-.26*exp(-sq((z+2.79)*7.));
    c+=sun*.22*exp(-sq((edge-.17)*7.));
    c+=mineral*.46;
  }else if(kind==3){
    float theta=atan(N.z,N.x);
    float flute=sin((x-z+theta*.15)*89.);
    float tone=.188+.12*right+.053*(N.x+N.z)+.027*y;
    c=vec3(1.,.788,.618)*(tone+.084*flute-.109*smoothstep(.26,1.,-flute));
    c+=textureN(p*vec2(1.6,.032))*.18 + textureN(p*vec2(.6,.03))*.19;
    c*=.39+.52*smoothstep(0.,1.78,y);
    c+=sun*.14*exp(-sq((y-1.95)*1.85)-sq((x+3.6)*1.37));
    c+=sun*.124*exp(-abs(y-3.84)*5.);
  }else if(kind==4){
    // Flush ceramic induction ring, with the well of light under the body.
    c=mix(cream,vec3(.81,.933,.946),.31)*(.51+.095*N.x+.14*N.y+.222*skylight*shadow+.074*x);
    c*=1.-.29*exp(-sq(r*2.14));
    c+=mineral*.6 + dust*.04;
    c-=.089*exp(-sq((r-.457)*116.));
    c+=vec3(.643,.877,.94)*(.169+.45*wake)*exp(-sq((r-.339)*128.));
    }else{
    c=cream*(.505+.185*N.x+.14*N.y+.132*shadow);
    c*=.79+.205*smoothstep(0.,.2,y);
    c+=mineral;
  }
  c=mix(c,c*vec3(.64,.754,.865)+vec3(.013,.032,.052),modes.x);
  c=mix(c,c*vec3(.73,.866,.857)+vec3(.014,.029,.028),modes.y);
  c*=1.+dusk*vec3(.097,-.118,-.254);
  vec3 nightColor=c*vec3(.242,.31,.42);
  nightColor+=vec3(.54,.359,.183)*exp(-sq((x+3.35)*.69)-sq((z+1.66)*.74)-sq(y*.24));
  nightColor+=vec3(.076,.108,.156)*skylight*shadow;
  c=mix(c,nightColor,night);
  if(kind==4){
    c+=vec3(.618,.944,1.)*(.542+.155*sin(time*1.1)+.16*wake)*exp(-sq(x*3.68)-sq(z*5.91));
    c+=vec3(.72,.933,1.)*.56*exp(-sq((r-.485)*152.));
  }
  return c;
}
void main(){
  vec3 c = room();
  gl_FragColor = sRGBTransferEOTF(vec4(clamp(c,0.,1.),1.));
  #include <colorspace_fragment>
}
`

// One tile, with a continuous wrap and a full mip chain for distant surfaces.
function stoneGrain() {
  const n = 512,
    pixels = new Uint8Array(n * n)
  let seed = 106
  const rng = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
  const data = new Float32Array(pixels.length)
  for (let size = 4; size <= n; size *= 2) {
    const field = Float32Array.from({ length: size * size }, rng)
    const step = n / size,
      gain = 0.32 * Math.pow(0.85, Math.log2(size / 4))
    for (let y = 0; y < n; y++)
      for (let x = 0; x < n; x++) {
        let a = (x / step) | 0,
          b = (y / step) | 0,
          c = (a + 1) % size,
          d = (b + 1) % size
        let u = x / step - a,
          v = y / step - b
        u = u * u * (3 - 2 * u)
        v = v * v * (3 - 2 * v)
        const t0 = field[a + b * size] * (1 - u) + field[c + b * size] * u
        const t1 = field[a + d * size] * (1 - u) + field[c + d * size] * u
        data[x + y * n] += ((1 - v) * t0 + v * t1 - 0.5) * gain
      }
  }
  for (let i = 0; i < data.length; i++)
    pixels[i] = Math.max(0, Math.min(255, 125 + data[i] * 236 + (rng() - 0.5) * 67))
  const tex = new THREE.DataTexture(pixels, n, n, THREE.RedFormat)
  tex.magFilter = THREE.LinearFilter
  tex.minFilter = THREE.LinearMipmapLinearFilter
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping
  tex.generateMipmaps = true
  tex.needsUpdate = true
  return tex
}

export async function createRoom(scene, state) {
  const grain = stoneGrain()
  const lamp = pendant(scene, state, grain)
  const stone = Array.from(
    { length: 6 },
    (_, i) =>
      new THREE.ShaderMaterial({
        lights: true,
        vertexShader,
        fragmentShader,
        uniforms: {
          ...THREE.UniformsUtils.clone(THREE.UniformsLib.lights),
          ...state,
          grain: { value: grain },
          kind: { value: i },
        },
      }),
  )
  function add(geometry, material, x, y, z) {
    const m = new THREE.Mesh(geometry, material)
    m.position.set(x, y, z)
    m.receiveShadow = true
    scene.add(m)
    return m
  }
  const box = (sx, sy, sz, x, y, z, mat, rad = 0) =>
    add(
      rad ? new RoundedBoxGeometry(sx, sy, sz, 5, rad) : new THREE.BoxGeometry(sx, sy, sz),
      mat,
      x,
      y,
      z,
    )
  const plain = (color) => new THREE.MeshBasicMaterial({ color })
  const metal = new THREE.MeshStandardMaterial({ color: 0x635a4d, metalness: 0.3, roughness: 0.57 })
  const light = plain(0xfff5de)

  const sky = new THREE.HemisphereLight(0xfff6e5, 0xd9cdc1, 1.62)
  const key = new THREE.DirectionalLight(0xfff1d8, 2)
  key.position.set(6.35, 4.4, 2.76)
  key.castShadow = true
  key.shadow.mapSize.set(2048, 2048)
  Object.assign(key.shadow.camera, { left: -6, right: 6, top: 6, bottom: -6, near: 0.1, far: 20 })
  key.shadow.bias = -0.00022
  key.shadow.normalBias = 0.008
  key.shadow.radius = 2.8
  key.shadow.intensity = 0.72
  scene.add(sky, key)

  // The overhead light has its own cached shadow. The moving aperture is
  // projected analytically onto the stone, so neither map needs per-frame baking.
  const top = new THREE.DirectionalLight(0xfff8ed, 0)
  top.position.set(3, 8, -2)
  top.castShadow = true
  top.shadow.mapSize.set(1024, 1024)
  Object.assign(top.shadow.camera, { left: -5.4, right: 5.4, top: 5, bottom: -5, near: 0.1, far: 18 })
  top.shadow.bias = -0.00032
  top.shadow.normalBias = 0.012
  top.shadow.radius = 4.6
  top.shadow.intensity = 0
  const warm = new THREE.PointLight(0xffcd8f, 0.32, 5.5)
  warm.position.set(-3.35, 1.957, -1.72)
  scene.add(top, warm)
  await addHorizon(scene, state)

  box(10.82, 0.22, 10.84, 0, -0.11, 2.11, stone[0])
  box(0.29, 4.52, 11, -5.545, 2.04, 2.1, stone[3])
  // Only a narrow fluted return remains around the corner of the sofa.
  box(1.28, 4.18, 0.43, -4.811, 1.98, -3.326, stone[3], 0.13)
  box(0.019, 3.84, 0.036, -4.175, 1.92, -3.218, light)
  box(10.8, 4.26, 0.25, 0, 2.06, 7.65, stone[1])
  const ceiling = createRoof(scene, state, stone[2], grain)
  for (const y of [0.014, 3.846]) {
    box(9.53, 0.026, 0.042, 0.61, y, -3.274, metal)
    box(0.045, 0.026, 10.78, 5.366, y, 2.11, metal)
  }
  const dust = createDust(state)
  scene.add(dust)

  // Planter, recessed soil, olive tree and rounded base.
  const cylinder = (x, z, r1, r2, h, y, mat) =>
    add(new THREE.CylinderGeometry(r1, r2, h, 128), mat, x, y, z)
  const rim = (x, z, r, y, radius, mat) => {
    const ring = add(new THREE.TorusGeometry(r, radius, 10, 180), mat, x, y, z)
    ring.rotation.x = -Math.PI / 2
  }
  cylinder(3.35, -1.65, 0.965, 0.86, 0.22, 0.11, stone[5]).castShadow = true
  rim(3.35, -1.65, 0.937, 0.217, 0.03, stone[5])
  cylinder(3.35, -1.65, 0.91, 0.91, 0.012, 0.222, new THREE.MeshStandardMaterial({ color: 0x594c3a }))
  // Basalt aggregate in the shallow well; a single instanced draw for the bed.
  const gravel = new THREE.InstancedMesh(
    new THREE.IcosahedronGeometry(1, 0),
    new THREE.MeshStandardMaterial({ roughness: 1 }),
    1320,
  )
  let seed = 71
  const sample = () => (seed = (seed * 16807) % 2147483647) / 2147483647
  const pebble = new THREE.Object3D()
  for (let i = 0; i < gravel.count; i++) {
    const a = i * 2.39996,
      r = Math.sqrt((i + 0.5) / gravel.count) * 0.88
    pebble.position.set(3.35 + Math.cos(a) * r, 0.224 + sample() * 0.014, -1.65 + Math.sin(a) * r)
    pebble.scale.set(0.027 + 0.024 * sample(), 0.009 + 0.008 * sample(), 0.019 + 0.013 * sample())
    pebble.rotation.set(0, sample() * 3, 0.3 * sample())
    pebble.updateMatrix()
    gravel.setMatrixAt(i, pebble.matrix)
    gravel.setColorAt(i, new THREE.Color(0x8e8275).multiplyScalar(0.33 + sample() * 0.62))
  }
  gravel.receiveShadow = true
  scene.add(gravel)
  const tree = createOlive(state)
  tree.scale.set(0.94, 0.94, 0.94)
  tree.position.set(3.35, 0.225, -1.65)
  scene.add(tree, createLounge())

  cylinder(0, 0, 0.495, 0.5, 0.009, 0.0045, stone[4])
  rim(0, 0, 0.489, 0.01, 0.0029, plain(0xc8efff))

  function update(camera) {
    const cut = camera.position.y < 3.736
    ceiling.root.visible = cut
    lamp.visible = cut
    ceiling.update()
    const { x: s, y: c } = state.modes.value
    const r = state.roof.value,
      e = state.dusk.value,
      n = state.night.value,
      f = state.frost.value
    dust.visible = r > 0.001 && n < 0.999
    sky.color.setRGB(
      1 - 0.19 * s - 0.15 * c - 0.6 * n,
      0.92 + 0.05 * c - 0.154 * e - 0.34 * n,
      0.844 + 0.13 * s + 0.064 * c - 0.254 * e + 0.135 * n,
    )
    sky.intensity = (1.07 - 0.102 * s - 0.085 * c + 0.193 * r) * (1 - 0.757 * n)
    key.color.setRGB(
      1 - 0.35 * s - 0.2 * c - 0.46 * n,
      0.88 - 0.314 * e - 0.207 * n,
      0.69 + 0.31 * s + 0.19 * c - 0.389 * e + 0.29 * n,
    )
    key.intensity = (1.67 - 0.58 * s - 0.49 * c + 0.25 * e) * (1 - 0.85 * n) * (1 - 0.64 * f)
    key.shadow.intensity = 0.71 - 0.28 * f
    top.intensity = r * (1.024 - 0.194 * s - 0.598 * n)
    top.color.setRGB(1 - 0.481 * n, 0.97 - 0.177 * e - 0.218 * n, 0.899 - 0.38 * e + 0.098 * n)
    top.shadow.intensity = 0.65 * r
    warm.intensity = 0.37 + 0.72 * e + 2.82 * n
    light.color.setRGB(1, 0.87, 0.69).multiplyScalar(0.94 - 0.49 * n)
  }
  return { update, grain }
}
