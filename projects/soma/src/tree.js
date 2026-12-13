import * as THREE from 'three'

// The same spatial wind field deforms the bark and the bases of the leaves.
// A hinged rotation about each petiole changes how the blades catch the light.
const wind = /* glsl */ `
uniform float breezeTime, aperture;
vec3 sway(vec3 p) {
  float high = smoothstep(.45,3.3,p.y);
  float reach = smoothstep(.12,1.25,length(p.xz));
  float gust = sin(breezeTime*1.09 + p.x*.65 - p.y*.38);
  float flutter = sin(breezeTime*2.27 + dot(p,vec3(2.8,1.6,-2.1)));
  float bend = (.029*high + .023*reach) * (.32 + .68*aperture);
  return bend * vec3(.71*gust + .29*flutter - .38,
                    reach*(.26*flutter+.12*gust), .34*gust - .22*flutter);
}
#ifdef OLEA_LEAF
  attribute vec4 hinge;
  mat3 rocking(vec4 h) {
    float wave = sin(breezeTime*3.7 + dot(h.xyz,vec3(4.9,2.6,-3.2)));
    float flex = sin(breezeTime*(5.1+1.7*h.w)+h.w*78.7);
    float angle = (.31 + .69*aperture) * (.12*wave + .078*flex);
    float c = cos(angle), s = sin(angle);
    return mat3(c,s,0., -s,c,0., 0.,0.,1.);
  }
#endif
`

function breeze(material, geometry, state, leaf) {
  if (leaf) {
    // Each seven-vertex blade starts at the petiole.
    const pos = geometry.attributes.position
    const pivots = new Float32Array(pos.count * 4)
    for (let i = 0; i < pos.count; i += 7) {
      const pivot = [pos.getX(i), pos.getY(i), pos.getZ(i), (i * 0.618034) % 1]
      for (let j = i; j < i + 7; j++) pivots.set(pivot, j * 4)
    }
    geometry.setAttribute('hinge', new THREE.BufferAttribute(pivots, 4))
    material.defines = { ...material.defines, OLEA_LEAF: 1 }
  }
  material.onBeforeCompile = (shader) => {
    shader.uniforms.breezeTime = state.time
    shader.uniforms.aperture = state.roof ?? { value: 0 }
    shader.vertexShader =
      wind +
      shader.vertexShader
        .replace(
          '#include <beginnormal_vertex>',
          `
        #include <beginnormal_vertex>
        #ifdef OLEA_LEAF
          mat3 turn = rocking(hinge);
          objectNormal = turn * objectNormal;
        #endif
      `,
        )
        .replace(
          '#include <begin_vertex>',
          `
        #include <begin_vertex>
        #ifdef OLEA_LEAF
          transformed = hinge.xyz + sway(hinge.xyz) + turn * (position - hinge.xyz);
        #else
          transformed += sway(position);
        #endif
      `,
        )
  }
}

// A single batch for the timber and another for the folded blades. All the
// variation is seeded so that the silhouette and shadows survive camera cuts.
export function createOlive(state) {
  let seed = 41186
  function random() {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
    return seed / 4294967296
  }
  const range = (a, b) => a + (b - a) * random()
  const v = (x, y, z) => new THREE.Vector3(x, y, z)
  const up = v(0, 1, 0)
  const axisX = v(1, 0, 0)
  const tau = Math.PI * 2
  const olive = new THREE.Group()
  olive.name = 'Olea'

  function batch() {
    const position = [],
      color = [],
      indices = []
    return {
      vertex({ x, y, z }, tint, k = 1) {
        // Small bends are sampled in tree space, keeping all forks connected.
        position.push(
          x + 0.008 * Math.sin(17 * y + 3 * z) + 0.003 * Math.sin(37 * y + 13 * z),
          y + 0.006 * Math.cos(13 * x + 3 * z) + 0.002 * Math.cos(28 * x + 5 * z),
          z + 0.006 * Math.sin(11 * y + 9 * x),
        )
        color.push(tint.r * k, tint.g * k, tint.b * k)
        return position.length / 3 - 1
      },
      indices,
      add(name, material) {
        const geo = new THREE.BufferGeometry()
        geo.setAttribute('position', new THREE.Float32BufferAttribute(position, 3))
        geo.setAttribute('color', new THREE.Float32BufferAttribute(color, 3))
        geo.setIndex(indices)
        geo.computeVertexNormals()
        if (state?.time) breeze(material, geo, state, this === blades)
        const mesh = new THREE.Mesh(geo, material)
        mesh.name = name
        mesh.castShadow = true
        olive.add(mesh)
      },
    }
  }
  const wood = batch(),
    blades = batch()
  const bark = new THREE.Color(0x73624e)
  const twig = new THREE.Color(0x928360)
  const greens = [0x525c3a, 0x68754e, 0x737e53, 0x889762, 0xb4b685, 0xa3a890].map(
    (hex) => new THREE.Color(hex),
  )

  // Parallel transport keeps the ribs of the bark continuous through bends.
  function limb(path, radii, sides) {
    let normal
    const rib = Array.from({ length: sides }, () => range(-1, 1))
    const phase = range(0, tau)
    for (let i = 0; i < path.length; i++) {
      const pos = path[i]
      const tangent = path[Math.min(i + 1, path.length - 1)]
        .clone()
        .sub(path[Math.max(0, i - 1)])
        .normalize()
      if (!normal) normal = (Math.abs(tangent.y) < 0.92 ? up : axisX).clone()
      const side = tangent.clone().cross(normal).normalize()
      normal = side.clone().cross(tangent)
      const radius = radii[i]
      const tint = bark.clone().lerp(twig, Math.max(0, 1 - radius * 150))
      const fluting = Math.min(1, radius * 60)
      for (let j = 0; j < sides; j++) {
        const a = (tau * j) / sides + phase + Math.sin(pos.y * 3.5) * 0.32 * fluting
        const grain = (rib[j] + 0.4 * Math.cos(5 * a)) * fluting
        const r = radius * (1 + 0.12 * grain + range(-0.035, 0.035))
        const p = pos
          .clone()
          .addScaledVector(normal, Math.cos(a) * r)
          .addScaledVector(side, Math.sin(a) * r)
        const ao = 0.54 + 0.46 * Math.min(1, Math.max(0, pos.y * 5))
        const k = wood.vertex(p, tint, ao * (1 + 0.32 * grain + range(-0.14, 0.14)))
        if (i > 0) {
          const next = j === sides - 1 ? k - j : k + 1
          wood.indices.push(k - sides, next - sides, k, k, next - sides, next)
        }
      }
    }
  }

  // Opposite, decussate leaf pairs along the young wood. Each blade has a
  // raised midrib, two curved margins and a tip bending under its own weight.
  function leaves(origin, dir, pairs, size, light) {
    const a = dir
      .clone()
      .cross(Math.abs(dir.y) < 0.94 ? up : axisX)
      .normalize()
    const b = dir.clone().cross(a)
    let angle = random() * tau
    for (let i = 0; i < pairs; i++) {
      angle += range(1.1, 1.9)
      const radial = a.clone().multiplyScalar(Math.cos(angle)).addScaledVector(b, Math.sin(angle))
      for (const sign of [-1, 1]) {
        const base = origin[i]
        const length = range(0.062, 0.104) * size
        const width = length * range(0.083, 0.133)
        const axis = radial.clone().multiplyScalar(sign).addScaledVector(dir, range(0.42, 1.5))
        axis.y += range(-0.58, 0.25)
        axis.normalize()
        const across = axis.clone().cross(up).normalize().applyAxisAngle(axis, range(-1.18, 1.18))
        const fold = across.clone().cross(axis)
        const tint = greens[Math.floor(random() * greens.length)]
        const k = light * range(0.78, 1.25)
        const p = (t, w, h) =>
          base
            .clone()
            .addScaledVector(axis, t * length)
            .addScaledVector(across, w * width)
            .addScaledVector(fold, h * width)
        const start = blades.vertex(base, tint, k * 0.5)
        blades.vertex(p(0.31, -0.89, 0.12), tint, k * 0.81)
        blades.vertex(p(0.69, -1, 0.1), tint, k)
        blades.vertex(p(1, range(-0.21, 0.21), range(-1.55, -0.21)), tint, k * 1.19)
        blades.vertex(p(0.67, 0.86, -0.08), tint, k)
        blades.vertex(p(0.35, 1, 0.17), tint, k * 0.77)
        blades.vertex(p(0.49, 0, 0.48), tint, k * 1.15)
        for (let j = 0; j < 6; j++) blades.indices.push(start + 6, start + j, start + ((j + 1) % 6))
      }
    }
  }

  function shoot(base, dir, size, light) {
    const interval = dir.clone().multiplyScalar(size * range(0.16, 0.29))
    const arc = range(-0.04, 0.061)
    const bend = (t) =>
      base
        .clone()
        .addScaledVector(interval, t)
        .addScaledVector(up, arc * t * t)
    limb([base, bend(0.5), bend(1)], [0.0017, 0.001, 0.00032], 3)
    const pairs = Math.floor(range(7, 12))
    const nodes = Array.from({ length: pairs }, (_, i) => bend((i + 1) / pairs))
    leaves(nodes, dir, pairs, size, light)
  }

  function spray(base, heading, size) {
    const reach = heading.clone().multiplyScalar(size * range(0.16, 0.32))
    const stem = [base]
    const light = range(0.69, 1) * (0.75 + base.y * 0.11)
    const phase = random() * tau
    for (let i = 1; i <= 4; i++) {
      const node = base.clone().addScaledVector(reach, i * 0.25)
      node.y += 0.02 * Math.sin(i * 1.2)
      stem.push(node)
      const a = phase + i * 2.4
      const twigDir = v(Math.cos(a), range(-0.36, 1.02), Math.sin(a))
        .addScaledVector(heading, i === 4 ? 2.6 : 0.77)
        .normalize()
      shoot(node, twigDir, size, light)
    }
    limb(stem, [0.0042, 0.0035, 0.0028, 0.002, 0.0011], 4)
  }

  // Anchor local forks by knot rather than by height. Spread sprays along the
  // last few internodes, leaving the older, lower limbs open to the light.
  function branch(knots, count, size = 1, sides = 8, steps = 3) {
    const curve = new THREE.CatmullRomCurve3(knots.map(([x, y, z]) => v(x, y, z)))
    const path = curve.getPoints(steps * (knots.length - 1))
    const radii = path.map((_, i) => {
      const j = Math.floor(i / steps)
      return THREE.MathUtils.lerp(knots[j][3], knots[j + 1]?.[3] ?? knots[j][3], i / steps - j)
    })
    limb(path, radii, sides)
    let a = random() * tau
    for (let j = 0; j < count; j++) {
      const t = 1 - (0.43 * j) / count
      const look = curve.getTangent(t)
      a += range(1.7, 2.7)
      const heading = v(Math.cos(a), range(-0.27, 0.83), Math.sin(a))
        .addScaledVector(look, j === 0 ? 2.7 : 0.85)
        .normalize()
      spray(curve.getPoint(t), heading, size * range(0.88, 1.09))
    }
  }

  for (let i = 0; i < 8; i++) {
    const a = (i * tau) / 8
    const out = v(Math.cos(a), 0, Math.sin(a))
    limb(
      [
        v(0, 0.17, 0),
        out.clone().multiplyScalar(0.057).setY(0.041),
        out.clone().multiplyScalar(range(0.14, 0.22)).setY(-0.017),
      ],
      [0.029, 0.043, 0.009],
      8,
    )
  }
  const trunk = [
    [0, -0.025, 0, 0.104],
    [-0.008, 0.18, 0, 0.065],
    [-0.057, 0.45, -0.022, 0.052],
    [-0.083, 0.76, 0.023, 0.046],
    [-0.041, 0.97, 0.038, 0.041],
    [0.049, 1.17, 0.01, 0.035],
    [0.061, 1.32, -0.046, 0.031],
    [-0.035, 1.56, -0.091, 0.027],
    [-0.13, 1.77, -0.069, 0.023],
    [-0.157, 1.94, 0.005, 0.019],
    [-0.116, 2.16, 0.06, 0.016],
    [-0.028, 2.34, 0.08, 0.012],
    [-0.057, 2.51, 0.115, 0.009],
    [0.063, 2.64, 0.073, 0.006],
    [0.066, 2.75, 0.01, 0.003],
  ]
  branch(trunk, 7, 0.89, 26, 8)
  const fork = (k, r) => [...trunk[k].slice(0, 3), r]
  const lowLeft = [
    fork(3, 0.029),
    [-0.19, 0.98, 0.013, 0.023],
    [-0.36, 1.14, -0.022, 0.016],
    [-0.62, 1.28, -0.12, 0.011],
    [-0.8, 1.32, -0.16, 0.008],
    [-0.91, 1.47, -0.114, 0.003],
  ]
  const lowRight = [
    fork(5, 0.026),
    [0.23, 1.31, 0.06, 0.02],
    [0.41, 1.49, 0.11, 0.016],
    [0.62, 1.54, 0.04, 0.012],
    [0.82, 1.61, 0.058, 0.008],
    [0.94, 1.74, 0.17, 0.003],
  ]
  branch(lowLeft, 6, 0.89, 12)
  branch(
    [lowLeft[2], [-0.42, 1.27, 0.15, 0.009], [-0.53, 1.34, 0.38, 0.006], [-0.57, 1.48, 0.47, 0.003]],
    5,
    0.86,
  )
  branch([lowLeft[3], [-0.63, 1.45, -0.33, 0.007], [-0.72, 1.52, -0.58, 0.003]], 5, 0.92)
  branch(lowRight, 7, 0.91, 12)
  branch(
    [lowRight[2], [0.43, 1.59, 0.32, 0.011], [0.61, 1.72, 0.5, 0.007], [0.65, 1.75, 0.68, 0.003]],
    5,
  )
  branch([lowRight[3], [0.73, 1.75, -0.18, 0.009], [0.83, 1.93, -0.32, 0.003]], 5)
  branch(
    [fork(6, 0.016), [0.1, 1.46, -0.28, 0.012], [0.23, 1.55, -0.61, 0.008], [0.2, 1.72, -0.9, 0.003]],
    6,
  )
  branch(
    [fork(7, 0.014), [0.06, 1.72, 0.17, 0.012], [0.1, 1.79, 0.41, 0.008], [-0.01, 1.96, 0.67, 0.003]],
    5,
    0.87,
  )
  const highLeft = [
    fork(8, 0.018),
    [-0.31, 1.94, -0.04, 0.015],
    [-0.5, 2.05, -0.12, 0.011],
    [-0.66, 2.14, -0.081, 0.007],
    [-0.77, 2.33, -0.15, 0.003],
  ]
  const highRight = [
    fork(9, 0.016),
    [0.08, 2.08, -0.11, 0.014],
    [0.28, 2.13, -0.09, 0.011],
    [0.45, 2.28, -0.02, 0.009],
    [0.64, 2.34, -0.12, 0.006],
    [0.74, 2.49, -0.14, 0.003],
  ]
  branch(highLeft, 6)
  branch([highLeft[2], [-0.49, 2.26, 0.018, 0.009], [-0.59, 2.49, 0.22, 0.003]], 5)
  branch(
    [highLeft[1], [-0.34, 2.12, -0.32, 0.01], [-0.4, 2.25, -0.45, 0.006], [-0.36, 2.49, -0.61, 0.003]],
    5,
  )
  branch(highRight, 6)
  branch([highRight[2], [0.38, 2.36, -0.24, 0.008], [0.37, 2.58, -0.42, 0.003]], 5)
  branch([highRight[3], [0.39, 2.35, 0.21, 0.007], [0.48, 2.43, 0.46, 0.003]], 5, 0.95)
  branch(
    [fork(10, 0.012), [-0.29, 2.34, 0.21, 0.009], [-0.4, 2.4, 0.39, 0.006], [-0.4, 2.57, 0.51, 0.003]],
    4,
  )
  branch([fork(11, 0.009), [-0.16, 2.52, -0.06, 0.006], [-0.25, 2.68, -0.19, 0.003]], 4, 0.9)

  wood.add('Olea · bark', new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.91 }))
  blades.add(
    'Olea · canopy',
    new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }),
  )
  return olive
}

// A volume of slowly circulating dust. Trace the sun ray from each mote back
// to the sliding roof to reveal it only as daylight reaches that part of the room.
export function createDust({ time, roof, dusk, night }) {
  let seed = 717
  const sample = () => (seed = (seed * 16807) % 2147483647) / 2147483647
  const geometry = new THREE.BufferGeometry()
  geometry.setAttribute(
    'position',
    new THREE.BufferAttribute(Float32Array.from({ length: 960 * 3 }, sample), 3),
  )
  const material = new THREE.ShaderMaterial({
    uniforms: { time, roof, dusk, night, heightPx: { value: 960 } },
    transparent: true,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    vertexShader: /* glsl */ `
      uniform float time, roof, night, heightPx;
      varying float opacity;
      void main(){
        if (roof < .001 || night > .999) {
          gl_Position = vec4(2.,2.,2.,1.);
          gl_PointSize = 1.;
          opacity = 0.;
          return;
        }
        float seed = fract(dot(position, vec3(12.41,8.13,5.94)));
        float phase = 6.28318*seed;
        float cycle = time*(.29+.27*position.z) + phase;
        vec3 p = position * vec3(8.4,3.48,7.5) + vec3(-4.15,.18,-2.8);
        p += vec3(.145*sin(cycle), .095*cos(cycle*.83+phase), .1*sin(cycle*.55+phase));
        vec2 hit = p.xz + vec2(.375,-.25) * (3.85-p.y);
        float edge = min(min(hit.x+2.85,4.65-hit.x),min(hit.y+3.1,mix(-3.1,5.75,roof)-hit.y));
        float sunlight = smoothstep(0.,.26,edge) * (1.-night);
        vec2 shaft = hit - vec2(.92,-.7);
        float beam = exp(-dot(shaft*shaft,vec2(.55,.31)));
        float glint = .5 + .5*sin(phase+time*(.76+position.x));
        vec4 eye = modelViewMatrix * vec4(p,1.);
        float depth = max(.1,-eye.z);
        opacity = sunlight * (.22+.78*beam) * (.16+.56*glint*glint)
                  * smoothstep(.75,2.5,depth);
        gl_Position = projectionMatrix * eye;
        gl_PointSize = clamp((.011+.027*seed)*heightPx/depth,1.8,9.);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float dusk;
      varying float opacity;
      void main(){
        vec2 delta = gl_PointCoord-.5;
        float r2 = dot(delta,delta);
        float falloff = .77*exp(-37.*r2) + .23*exp(-14.*r2);
        vec3 sun = mix(vec3(1.,.92,.74),vec3(1.,.58,.26),dusk);
        gl_FragColor = vec4(sun, opacity*falloff);
        #include <colorspace_fragment>
      }
    `,
  })
  const cloud = new THREE.Points(geometry, material)
  cloud.name = 'Daylight · motes'
  cloud.frustumCulled = false
  cloud.onBeforeRender = (renderer) => {
    material.uniforms.heightPx.value = renderer.domElement.height
  }
  return cloud
}
