import {
  ACESFilmicToneMapping, HalfFloatType, LinearMipmapLinearFilter,
  ShaderMaterial, UnsignedByteType, Vector2, WebGLRenderTarget
} from 'three'
import { FullScreenQuad } from 'three/addons/postprocessing/Pass.js'

const vertexShader = `
  varying vec2 vUv;
  void main() { vUv = uv; gl_Position = vec4(position.xy,0.,1.); }
`

// Isolate the bright areas at quarter size and let the GPU build a blur pyramid.
const extract = `
  varying vec2 vUv;
  uniform sampler2D frame;
  uniform vec2 pixel;
  void main() {
    vec2 d = pixel;
    vec3 c = (texture2D(frame,vUv+d).rgb + texture2D(frame,vUv-d).rgb
      + texture2D(frame,vUv+vec2(d.x,-d.y)).rgb
      + texture2D(frame,vUv+vec2(-d.x,d.y)).rgb) * .25;
    float l = dot(c,vec3(.32,.58,.10));
    gl_FragColor = vec4(min(c,vec3(5.)) * smoothstep(.49,1.25,l),1.);
  }
`

const composite = `
  varying vec2 vUv;
  uniform sampler2D frame;
  uniform sampler2D bloom;
  uniform float gain;

  vec3 diffuseGlow(float lod, vec2 d) {
    return (textureLod(bloom,vUv+d,lod).rgb + textureLod(bloom,vUv-d,lod).rgb
          + textureLod(bloom,vUv+vec2(d.x,-d.y),lod).rgb
          + textureLod(bloom,vUv+vec2(-d.x,d.y),lod).rgb) * .25;
  }
  void main() {
    vec3 color = texture2D(frame, vUv).rgb;
    if (gain > .0001) {
      vec2 stepSize = .52 / vec2(textureSize(bloom,0));
      color += gain * (diffuseGlow(1.2,stepSize*2.)*.22 +
               diffuseGlow(2.7,stepSize*6.)*.37 + diffuseGlow(4.3,stepSize*15.)*.41);
    }
    gl_FragColor = vec4(color,1.);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
    // A little photographic grain also eliminates banding in the dark grey.
    float grain = fract(52.982 * fract(dot(gl_FragCoord.xy,vec2(.06711,.005837))));
    gl_FragColor.rgb += (grain - .5) * .014;
  }
`

export function createOptics(renderer) {
  const type = renderer.extensions.has('EXT_color_buffer_float') ? HalfFloatType : UnsignedByteType
  renderer.toneMapping = ACESFilmicToneMapping
  renderer.toneMappingExposure = .95
  const sceneColor = new WebGLRenderTarget(1,1, { type, samples: 4, resolveDepthBuffer: false })
  const highlights = new WebGLRenderTarget(1,1, {
    type, generateMipmaps: true, minFilter: LinearMipmapLinearFilter, depthBuffer: false
  })
  const uniforms = {
    frame: { value: sceneColor.texture }, bloom: { value: highlights.texture },
    gain: { value: .19 }, pixel: { value: new Vector2() }
  }
  function pass(fragmentShader) {
    return new FullScreenQuad(new ShaderMaterial({
      vertexShader, fragmentShader, uniforms, depthTest: false, depthWrite: false
    }))
  }
  const bright = pass(extract), output = pass(composite)
  return {
    resize(w,h) {
      const width = Math.floor(w), height = Math.floor(h)
      renderer.setSize(width,height,false)
      sceneColor.setSize(width,height)
      highlights.setSize(Math.max(1,width >> 2), Math.max(1,height >> 2))
      uniforms.pixel.value.set(1/width,1/height)
    },
    draw(scene, camera, level) {
      renderer.setRenderTarget(sceneColor)
      renderer.render(scene, camera)
      uniforms.gain.value = .185 * Math.min(level, 1.25)
      if (level > .0006) {
        renderer.setRenderTarget(highlights)
        bright.render(renderer)
      }
      renderer.setRenderTarget(null)
      output.render(renderer)
    },
    dispose() {
      sceneColor.dispose()
      highlights.dispose()
      for (const p of [bright, output]) { p.material.dispose(); p.dispose() }
    }
  }
}
