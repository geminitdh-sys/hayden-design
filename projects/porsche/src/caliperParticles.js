import * as T from 'three'

// Positions use the caliper group's frame from wheels.js. +Z faces out of
// the rim and the curved enamel face sits at z = .090, just behind the spokes.
function grains(seed) {
  const count = 68
  const source = new Float32Array(count * 3)
  const target = new Float32Array(count * 3)
  const motion = new Float32Array(count * 4)
  const random = () => (seed = Math.imul(seed, 1664525) + 1013904223 >>> 0) / 4294967296
  for (let i = 0; i < count; i++) {
    // Two shallow fans follow the upper and lower lips of the wheel.
    const side = i % 2 ? 1 : -1
    const angle = side * (.18 + 1.94 * random())
    const radius = .19 + .108 * random()
    source.set([radius * Math.cos(angle), radius * Math.sin(angle), .174 + .106 * random()], i * 3)
    const y = side * (.109 * random() - .021)
    const width = .061 - 4.8 * y * y
    target.set([.128 + width * random(), y, .091], i * 3)
    motion.set([
      .39 * random(), .43 + .17 * random(),
      side * (.12 + .15 * random()), .61 + .56 * random(),
    ], i * 4)
  }
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.BufferAttribute(source, 3))
  geo.setAttribute('landing', new T.BufferAttribute(target, 3))
  geo.setAttribute('motion', new T.BufferAttribute(motion, 4))
  geo.boundingSphere = new T.Sphere(new T.Vector3(.06, 0, .18), .4)
  return geo
}

// Deposit colour from the curved outer edge inwards. The noise is fixed in
// housing coordinates so individual grains stay put even during a camera move.
function coatHousing(housing, uniforms) {
  housing.onBeforeCompile = shader => {
    shader.uniforms.enamel = uniforms.enamel
    shader.uniforms.previousCoat = uniforms.previousCoat
    shader.uniforms.progress = uniforms.progress
    shader.vertexShader = 'varying vec2 vHousing;\n' + shader.vertexShader.replace(
      '#include <begin_vertex>', '#include <begin_vertex>\nvHousing = position.xy;'
    )
    shader.fragmentShader = `
      uniform vec3 enamel, previousCoat;
      uniform float progress;
      varying vec2 vHousing;
      float pigmentNoise(vec2 cell) {
        vec3 p = fract(vec3(cell.xyx)*.1031);
        p += dot(p, p.yzx+33.33);
        return fract((p.x+p.y)*p.z);
      }
    ` + shader.fragmentShader.replace('#include <color_fragment>', `
      #include <color_fragment>
      if (progress > 0. && progress < 1.) {
        vec2 uv = vHousing;
        float curve = clamp((.198 - uv.x - 2.15*uv.y*uv.y)/.078,0.,1.);
        float grain = pigmentNoise(floor(uv*340.));
        float arrival = .34 + .33*curve + .22*grain + .025*sin(uv.y*96.);
        float deposit = smoothstep(arrival-.055,arrival+.055,progress);
        float soft = smoothstep(.27,.89,progress);
        float blend = mix(soft, deposit, .74);
        diffuseColor.rgb = mix(previousCoat, enamel, blend);
        totalEmissiveRadiance += (enamel+.085)*deposit*(1.-deposit)*.65;
      }`)
  }
}

export function createCaliperParticles(root, housing) {
  const uniforms = {
    progress: { value: 0 },
    enamel: { value: new T.Color() },
    previousCoat: { value: new T.Color() },
    pixelRatio: { value: 1 },
    screenSize: { value: new T.Vector2() },
  }
  coatHousing(housing, uniforms)
  const material = new T.ShaderMaterial({
    uniforms, transparent: true, depthTest: true, depthWrite: false, toneMapped: false,
    vertexShader: /* glsl */ `
      uniform float progress, pixelRatio;
      uniform vec2 screenSize;
      attribute vec3 landing;
      attribute vec4 motion;
      varying float opacity, grainSize;
      varying vec2 direction;
      void main() {
        float t = clamp((progress - motion.x) / motion.y, 0., 1.);
        float u = t * (.55 + t * (1.45 - t));
        vec3 delta = landing - position;
        vec3 bend = vec3(motion.z * vec2(-delta.y, delta.x), .022);
        vec3 p = position + delta * u + bend * (4. * u * (1. - u));
        vec4 view = modelViewMatrix * vec4(p, 1.);
        gl_Position = projectionMatrix * view;
        vec3 tangent = mat3(modelViewMatrix) * (delta + 4. * (1. - 2. * u) * bend);
        direction = normalize(tangent.xy + vec2(.00001, 0.));
        float facing = dot(normalize(modelViewMatrix[2].xyz), normalize(-view.xyz));
        opacity = smoothstep(0., .16, t) * (1. - smoothstep(.83, 1., t))
                * smoothstep(-.15, .48, facing);
        float pxPerMetre = screenSize.y * projectionMatrix[1][1] / (-2. * view.z);
        grainSize = clamp(.012 * pxPerMetre, 3.2 * pixelRatio, 6.8 * pixelRatio)
                  * motion.w * (1. - .34 * smoothstep(.68, 1., t));
        gl_PointSize = grainSize * 1.85;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform vec3 enamel;
      varying float opacity, grainSize;
      varying vec2 direction;
      void main() {
        vec2 q = (gl_PointCoord - .5) * vec2(2., -2.);
        vec2 along = vec2(dot(direction, q), dot(vec2(-direction.y, direction.x), q));
        // The highlight leads a very short tail aligned to the 3D tangent.
        vec2 tip = vec2(along.x-.32, along.y);
        float r = length(tip * vec2(1.84, 2.42));
        float tail = length(vec2(min(tip.x,0.)*.88, tip.y*3.5));
        float alpha = 1. - smoothstep(1. - 1.8 / grainSize, 1., r);
        alpha += .54 * (1.-smoothstep(.0,1.,tail))*smoothstep(.0,.43,-tip.x);
        alpha = opacity * min(1.,alpha);
        if (alpha < .01) discard;
        // Reflected strip light on a satin flake. Black keeps a silver edge.
        float dark = 1. - smoothstep(.04, .22, max(enamel.r, enamel.g));
        float edge = smoothstep(.31, .78, r) * (1.-smoothstep(1.,1.5,r));
        float shine = smoothstep(-.1, .64, dot(q, vec2(-.55, .84)));
        vec3 pigment = enamel * (1.18 - .35 * r);
        vec3 c = mix(pigment, vec3(.8, .84, .89), edge * (.05 + .32 * dark + .41 * shine));
        gl_FragColor = vec4(c, alpha);
        #include <colorspace_fragment>
      }
    `,
  })
  function setViewport(renderer) {
    uniforms.pixelRatio.value = renderer.getPixelRatio()
    renderer.getDrawingBufferSize(uniforms.screenSize.value)
  }
  const clouds = root.getObjectsByProperty('name', 'caliper').map((group, i) => {
    const points = new T.Points(grains(911 + 53 * i), material)
    points.onBeforeRender = setViewport
    points.visible = false
    group.add(points)
    return points
  })
  return (progress, color, from) => {
    const active = progress > 0 && progress < 1
    for (let i = 0; i < clouds.length; i++) clouds[i].visible = active
    uniforms.progress.value = progress
    if (!active) return
    uniforms.enamel.value.copy(color)
    uniforms.previousCoat.value.copy(from)
  }
}
