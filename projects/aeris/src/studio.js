import {
  DataTexture, RGBAFormat, HalfFloatType, DataUtils, EquirectangularReflectionMapping,
  LinearFilter, DirectionalLight, HemisphereLight, Mesh, PlaneGeometry, ShaderMaterial,
  Vector2, Vector3, Color, MathUtils,
} from 'three'

// Radiance from a studio cyclorama with rectangular luminaires and black flags.
// The renderer prefilters this environment once, for every surface roughness.
function studioMap() {
  const w = 1024, h = 512
  const data = new Uint16Array(w * h * 4)
  const { sin, cos, PI, abs } = Math
  const panels = [
    // azimuth, elevation, half-width and height (tangent), energy, softness, roll
    [-.78, .57, .8, .36, 7.2, .028, -.14],
    [.05, .3, .073, 1.2, 4.8, .015, .30],
    [.4, .92, .74, .092, 8, .025, -.4],
    [1.43, .1, .28, 1.45, 4.5, .045, -.23],
    [1.83, .02, .045, 1.3, 10, .012, -.22],
    [-1.96, .14, .30, 1.15, 5.25, .035, .22],
    [3.1, .31, .75, .087, 9, .03, 0],
    [-.18, -.58, .95, .105, 2.6, .045, 0],
    [-.67, 1.47, 1.27, .63, 2.6, .08, 0],
  ].map(([az, el, x, y, power, feather, roll]) => {
    const n = new Vector3(sin(az)*cos(el), sin(el), cos(az)*cos(el))
    const r = new Vector3(cos(az), 0, -sin(az)).applyAxisAngle(n, roll)
    return { n, r, u: new Vector3().crossVectors(n, r), x, y, power, feather }
  })
  const dir = new Vector3()
  for (let row = 0; row < h; row++) {
    const lat = (row / h - .5) * PI
    for (let col = 0; col < w; col++) {
      const lon = (col / w - .5) * PI * 2
      dir.set(cos(lat)*cos(lon), sin(lat), cos(lat)*sin(lon))
      let luma = .04 + .34 * MathUtils.smoothstep(dir.y, -.1, .7)
        + .38 * MathUtils.smoothstep(-dir.y, .18, .8)
      for (const p of panels) {
        const z = dir.dot(p.n)
        if (z < .2) continue
        const x = abs(dir.dot(p.r) / z), y = abs(dir.dot(p.u) / z)
        const border = Math.min(p.x - x, p.y - y)
        if (border < -p.feather) continue
        luma += p.power * MathUtils.smoothstep(border, -p.feather, p.feather)
      }
      const i = (row * w + col) * 4
      data[i] = DataUtils.toHalfFloat(luma * .942)
      data[i+1] = DataUtils.toHalfFloat(luma * .978)
      data[i+2] = DataUtils.toHalfFloat(luma * 1.025)
      data[i+3] = DataUtils.toHalfFloat(1)
    }
  }
  const tex = new DataTexture(data, w, h, RGBAFormat, HalfFloatType)
  tex.mapping = EquirectangularReflectionMapping
  tex.magFilter = tex.minFilter = LinearFilter
  tex.needsUpdate = true
  return tex
}

function backdrop(scene) {
  const uniforms = {
    uNight: { value: 0 }, uWear: { value: 0 }, uBackdropAlpha: { value: 1 },
    uCenter: { value: new Vector2(.45, .52) },
    uSize: { value: new Vector2(.58, .92) },
  }
  const screen = new Mesh(new PlaneGeometry(2, 2), new ShaderMaterial({
    uniforms,
    depthTest: false, depthWrite: false, toneMapped: false,
    vertexShader: /* glsl */ `
      varying vec2 screenUv;
      void main() {
        screenUv = uv;
        gl_Position = vec4(position.xy, .999, 1.);
      }
    `,
    fragmentShader: /* glsl */ `
      varying vec2 screenUv;
      uniform float uNight, uWear, uBackdropAlpha;
      uniform vec2 uCenter, uSize;
      float gaussian(vec2 p, vec2 radius) {
        vec2 a = p / radius;
        return exp(-dot(a,a));
      }
      void main() {
        vec2 v = screenUv;
        vec2 p = (v-uCenter) / uSize;
        vec3 day = mix(vec3(.763,.794,.827),vec3(.934,.949,.967),v.y);
        vec3 night = mix(vec3(.0018,.003,.007),vec3(.009,.016,.031),v.y);
        float light = gaussian(v-vec2(.49,.36),vec2(.55,.46));
        day += vec3(.105,.107,.098)*light;
        night += vec3(.009,.021,.043)*light;
        vec3 col = mix(day,night,uNight);
        float shadow = .226*gaussian(p + vec2(.04,.322), vec2(.32,.051))
                     + .128*gaussian(p + vec2(.04,.309), vec2(.39,.089))
                     + .14*gaussian(p + vec2(.119,.339), vec2(.18,.025));
        float foot = .27*gaussian(p-vec2(.174,-.866),vec2(.24,.029))
                   + .112*gaussian(p-vec2(.135,-.877),vec2(.41,.074));
        col *= 1. - mix(shadow,foot,uWear) * (1.+.57*uNight);
        col *= 1. - uWear * (.056+.14*gaussian(v-vec2(.61,.75),vec2(.51,.65)));
        gl_FragColor = vec4(col, uBackdropAlpha);
        #include <colorspace_fragment>
      }
    `,
  }))
  screen.frustumCulled = false
  screen.renderOrder = -100
  scene.add(screen)
  return uniforms
}

export function createStudio(scene) {
  const floor = backdrop(scene)
  scene.environment = studioMap()
  const fill = new HemisphereLight(0xf5f9ff, 0xdae3f3, .26)
  const key = new DirectionalLight(0xfffdfa)
  key.position.set(-3.2, 6.7, 2.2)
  const rim = new DirectionalLight(0xd7ebff)
  rim.position.set(2.7, 1.52, -4.6)
  const ice = new Color(0x9cc8ff), white = key.color.clone()
  scene.add(fill, key, rim)
  function illuminate(night) {
    key.intensity = 1.28 - .91*night
    key.color.copy(white).lerp(ice, night)
    rim.intensity = .69 + .66*night
    fill.intensity = .15 - .12*night
    scene.environmentIntensity = .355 - .24*night
    floor.uNight.value = night
  }
  return { floor, illuminate }
}
