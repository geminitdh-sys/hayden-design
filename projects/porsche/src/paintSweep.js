import { Color, Vector2, Vector4, MathUtils } from 'three'

// Retain the moving colour fronts when the user changes swatches in quick
// succession. Only the paint material participates; the clearcoat and the
// existing vertex occlusion still run on the blended surface.
const capacity = 12
const duration = 1580
const declarations = `
  varying vec3 vPanel;
  uniform int uWaveCount;
  uniform vec4 uPaint[${capacity}];
  uniform vec2 uFinish[${capacity}];

  float softBand(float x, float width) {
    float d = x / width;
    return exp(-d*d);
  }
`
const blendPaint = `
  if (uWaveCount > 0) {
    // +Z is the nose. Use a single coordinate across the hood, doors, roof
    // and wing, with the upper shoulder leading the lower sill slightly.
    float side = abs(vPanel.x);
    float line = vPanel.y + .36 * side * side;
    float station = 2.24 - vPanel.z + .14*side*side - .39*(vPanel.y-.36)
                    + .032*sin(8.*line - 1.25*vPanel.z);
    float aa = clamp(fwidth(station),.001,.055);
    float flow = line + .045*sin(2.4*vPanel.z + 3.2*side);
    float filaments = .5 + .5*sin(flow * 87. + 1.3*sin(flow*35.));
    float taper = .78 + .19*sin(flow*26.) + .12*sin(flow*51.);
    vec3 sheen = vec3(0.);
    for (int i=0; i<${capacity}; i++) {
      if (i >= uWaveCount) break;
      float d = uPaint[i].w - station;
      if (d <= -.28) continue;
      vec3 nextColor = uPaint[i].rgb;
      float streak = d / taper;
      float wake = smoothstep(.01,.25,d) * (1.-smoothstep(.22,1.28,streak));
      float cover = smoothstep(-.28,.38,d) *
                    (1. - wake * (.12 + .10*filaments));
      diffuseColor.rgb = mix(diffuseColor.rgb, nextColor, cover);
      roughnessFactor = mix(roughnessFactor, uFinish[i].x, cover);
      metalnessFactor = mix(metalnessFactor, uFinish[i].y, cover);

      // A soft reflected edge, a fainter second pass and tapered streaks
      // travel over the lacquer. Fade the older pass beneath a new one.
      float edge = softBand(d, .022 + aa);
      float fold = softBand(d-.155-.04*sin(9.*flow),.025+aa);
      float echo = softBand(d-.35-.076*sin(6.*flow),.046+aa);
      float glint = edge*.52 + fold*.20 + echo*.086;
      float glow = .32*softBand(d-.06,.165) + .26*wake*(.4+filaments*filaments);
      vec3 tint = nextColor / max(.3, max(nextColor.r, max(nextColor.g, nextColor.b)));
      sheen = sheen * (1.-cover) + mix(tint,vec3(1.),.64)*glint + tint*glow;
    }
    totalEmissiveRadiance += sheen;
  }
`

export function createPaintSweep(material) {
  const layers = []
  const groundTint = new Color()
  const uniforms = {
    uWaveCount: { value: 0 },
    uPaint: { value: Array.from({length:capacity}, () => new Vector4()) },
    uFinish: { value: Array.from({length:capacity}, () => new Vector2()) },
  }
  const occlude = material.onBeforeCompile
  material.onBeforeCompile = (shader, renderer) => {
    occlude.call(material, shader, renderer)
    Object.assign(shader.uniforms, uniforms)
    shader.vertexShader = 'varying vec3 vPanel;\n' + shader.vertexShader.replace(
      '#include <project_vertex>',
      '#include <project_vertex>\nvPanel = (modelMatrix * vec4(transformed, 1.)).xyz;'
    )
    shader.fragmentShader = declarations + shader.fragmentShader.replace(
      '#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\n' + blendPaint
    )
  }

  function setBase(finish) {
    material.color.copy(finish.color)
    material.roughness = finish.roughness
    material.metalness = finish.metalness
  }
  function start(finish, now) {
    // If the user exceeds the layer budget, merge the two closest fronts.
    if (layers.length === capacity) {
      let index = 0
      for (let i=1; i<layers.length-1; i++) {
        if (layers[i+1].time - layers[i].time < layers[index+1].time - layers[index].time) index = i
      }
      layers.splice(index,1)
    }
    layers.push({ finish, time: now })
  }
  function tick(now) {
    while (layers.length && now - layers[0].time >= duration) setBase(layers.shift().finish)
    uniforms.uWaveCount.value = layers.length
    groundTint.copy(material.color)
    for (let i=0; i<layers.length; i++) {
      const {finish, time} = layers[i]
      const t = MathUtils.clamp((now-time)/duration, 0, 1)
      const front = MathUtils.lerp(-.32, 6.15, .76*t + .24*t*t*(3-2*t))
      const { r, g, b } = finish.color
      uniforms.uPaint.value[i].set(r,g,b,front)
      uniforms.uFinish.value[i].set(finish.roughness, finish.metalness)
      groundTint.lerp(finish.color, MathUtils.smoothstep(front, 0, 4.6))
    }
    return layers.length > 0
  }
  return { start, tick, groundTint }
}
