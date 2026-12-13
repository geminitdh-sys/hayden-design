import {
  CanvasTexture, DirectionalLight, LatheGeometry, Mesh, PlaneGeometry,
  PMREMGenerator, ShaderMaterial, Vector2, Vector3, Color
} from 'three'
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js'

// Project low slices of each sculpture once. The penumbra widens with height,
// so a fine contact line and the shadow cast by the body have different edges.
export function contactMap(lamp) {
  const size = 512
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = size
  const ctx = canvas.getContext('2d')
  ctx.fillStyle = '#fff'
  ctx.fillRect(0, 0, size, size)
  const p = new Vector3(), points = []
  lamp.updateMatrixWorld()
  lamp.traverse(mesh => {
    if (!mesh.isMesh) return
    const vertices = mesh.geometry.getAttribute('position')
    for (let i = 0; i < vertices.count; i++) {
      p.fromBufferAttribute(vertices, i).applyMatrix4(mesh.matrixWorld)
      if (p.y < 1.25) points.push(p.clone())
    }
  })
  for (const [height, blur, density] of [[1.25, 34, .5], [.36, 16, .65], [.12, 6, .78], [.036, 1.7, .96]]) {
    const hull = Array(96).fill(null)
    for (const {x, y, z} of points) {
      if (y > height) continue
      const u = x + y * .4, v = z + y * .21
      const i = Math.floor((Math.atan2(v, u) + Math.PI) * 48 / Math.PI) % 96
      if (!hull[i] || hull[i].r < u*u + v*v) hull[i] = { u, v, r: u*u + v*v }
    }
    ctx.filter = 'blur(' + blur + 'px)'
    ctx.fillStyle = 'rgba(0,0,0,' + density + ')'
    ctx.beginPath()
    for (const pt of hull) if (pt) ctx.lineTo((.5 + pt.u / 5) * size, (.5 - pt.v / 5) * size)
    ctx.closePath()
    ctx.fill()
  }
  return new CanvasTexture(canvas)
}

const shared = `
  uniform sampler2D grain;
  uniform float day;
  uniform vec3 radiance;
`

const wallShader = `
  varying vec2 vUv;
  uniform vec2 framing;
  uniform float aspect;
  ${shared}
  void main() {
    vec2 q = vUv - framing;
    q.x *= aspect;
    vec2 p = q + vec2(-.07,.015);
    float shade = smoothstep(-.58,.82, q.y + q.x * .52);
    float spill = exp(-4.1 * dot(p,p));
    float vignette = exp(-1.28 * dot(q,q));
    float softBox = smoothstep(-.72,.54,q.x + q.y * .69);
    vec2 t = q * vec2(.92,.77);
    float plaster = texture2D(grain,t).g - .5;
    plaster += (texture2D(grain,t * 3.).g - .5) * .26;
    vec3 dark = vec3(.0053,.0049,.0046) +
      vec3(.033,.030,.027) * vignette * (.19 + shade * .54 + softBox * .45);
    vec3 light = vec3(.21,.197,.17) + vec3(.36,.34,.31) * (.25 + shade * .6 + softBox * .48) * vignette;
    vec3 col = mix(dark, light, day) * (1. + plaster * .13);
    col += radiance * (.046 + .04 * day) * spill * (.88 + .24 * softBox);
    gl_FragColor = vec4(col,1.);
  }
`

const pedestalShader = `
  varying vec3 p;
  varying vec3 n;
  uniform sampler2D contact;
  ${shared}
  void main() {
    vec3 N = normalize(n);
    float up = smoothstep(.2, .99, N.y);
    float dist = length(p.xz);
    vec2 topUv = p.xz * .46;
    vec2 sideUv = vec2(atan(p.z,p.x) * 1.114085, p.y * .97);
    vec2 coord = mix(sideUv, topUv, up);
    vec3 t = texture2D(grain, coord).rgb - vec3(.5,.5,0.);
    vec3 s = texture2D(grain, coord * vec2(4.,2.9)).rgb - vec3(.5,.5,0.);
    float graininess = 1. + t.g * .52 + t.r * .24 + s.g * .26 + .15 * s.r - t.b * .6 - s.b * .38;
    float key = max(0., dot(N, normalize(vec3(-.68,.64,.33))));
    float edge = max(0., dot(N, normalize(vec3(1.,.31,-.46))));
    vec3 stone = mix(vec3(.021,.019,.017),vec3(.28,.245,.211),day);
    vec3 col = stone * (.29 + .84 * key + .47 * edge + up * .39) * smoothstep(-1.9,.1, p.y);
    vec3 eye = normalize(cameraPosition - p);
    float highlight = pow(max(0.,dot(reflect(-eye,N), normalize(vec3(-.5,.46,-.71)))),9.);
    col += vec3(.018,.017,.016) * highlight;
    float falloff = exp(-.91 * dist * dist);
    float reflected = exp(-1.2 * pow(length(p.xz - eye.xz * .75), 2.));
    col += radiance * (.56 * falloff + .074 * reflected) * up;
    float ao = texture2D(contact,p.xz * .2 + .5).r;
    col *= graininess * (.029 + .971 * ao);
    gl_FragColor = vec4(col,1.);
  }
`

export function createStudio(renderer, scene, grain) {
  const pmrem = new PMREMGenerator(renderer)
  const room = new RoomEnvironment()
  const env = pmrem.fromScene(room, .035)
  scene.environment = env.texture
  scene.environmentRotation.y = -.84
  room.dispose()
  pmrem.dispose()

  const key = new DirectionalLight(0xfff2df)
  key.position.set(-5.5, 5.6, 2.5)
  const edge = new DirectionalLight(0xffe4c5)
  edge.position.set(3.2, 2.2,-3.9)
  scene.add(key, edge)

  const uniforms = {
    grain: { value: grain }, day: { value: 0 }, contact: { value: null },
    framing: { value: new Vector2() }, aspect: { value: 1 },
    radiance: { value: new Color() }
  }
  const wall = new Mesh(new PlaneGeometry(2,2), new ShaderMaterial({
    uniforms, depthWrite: false,
    vertexShader: `varying vec2 vUv;
      void main(){ vUv = uv; gl_Position = vec4(position.xy,1.,1.); }`,
    fragmentShader: wallShader
  }))
  // Draw the far plane last to skip fragments already covered by the display.
  wall.renderOrder = 100
  wall.frustumCulled = false
  const profile = [[0,-9],[2.34,-9],[2.34,-.024],[2.339,-.014],
    [2.336,-.007],[2.33,-.002],[2.322,0],[2.28,0],[0,0]].map(a => new Vector2(...a))
  const podium = new Mesh(new LatheGeometry(profile, 192), new ShaderMaterial({
    uniforms,
    vertexShader: `varying vec3 p; varying vec3 n;
      void main(){ p = position; n = normal;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }`,
    fragmentShader: pedestalShader
  }))
  scene.add(wall, podium)
  return {
    update(color, level, day, contact, view) {
      uniforms.framing.value.set(view.x, 1 - view.y)
      uniforms.aspect.value = view.aspect
      uniforms.radiance.value.copy(color).multiplyScalar(level)
      uniforms.day.value = day
      uniforms.contact.value = contact
      scene.environmentIntensity = .245 + day * .28
      key.intensity = 1.18 + day * .56
      edge.intensity = 1.42 + day * .19
    },
    dispose() { env.dispose() }
  }
}
