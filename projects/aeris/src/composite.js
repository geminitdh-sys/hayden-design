import {
  AlwaysDepth, DepthTexture, HalfFloatType, Mesh, PlaneGeometry, ShaderMaterial,
  Vector2, WebGLRenderTarget,
} from 'three'

// Cache the linear colour and depth of everything except the glass. Camera,
// lighting and emitter changes invalidate both, but the moving HUD costs only
// one glass draw and one fullscreen triangle pair. Depth still hides the visor
// behind the strap when the user orbits around to the back.
export function createComposite(renderer, scene, camera) {
  const gl = renderer.getContext()
  const samples = gl.getInternalformatParameter(gl.RENDERBUFFER, gl.RGBA16F, gl.SAMPLES)
  const target = new WebGLRenderTarget(1, 1, {
    type: HalfFloatType,
    samples: samples.find(n => n <= 4) ?? 0,
    depthTexture: new DepthTexture(1, 1),
    generateMipmaps: false,
  })
  const size = new Vector2()
  const plate = new Mesh(new PlaneGeometry(2,2), new ShaderMaterial({
    uniforms: {
      uImage: { value: target.texture },
      uDepth: { value: target.depthTexture },
    },
    depthFunc: AlwaysDepth,
    vertexShader: /* glsl */ `
      varying vec2 tex;
      void main() {
        tex = uv;
        gl_Position = vec4(position.xy, 0., 1.);
      }
    `,
    fragmentShader: /* glsl */ `
      varying vec2 tex;
      uniform sampler2D uImage, uDepth;
      void main() {
        gl_FragDepth = texture2D(uDepth, tex).r;
        gl_FragColor = texture2D(uImage, tex);
        // Antialiased coverage also fades the tone-mapping contribution.
        // The background is already in display range.
        vec3 base = gl_FragColor.rgb;
        #include <tonemapping_fragment>
        gl_FragColor = vec4(mix(base,gl_FragColor.rgb,gl_FragColor.a),1.);
        #include <colorspace_fragment>
      }
    `,
  }))
  plate.layers.set(1)
  plate.renderOrder = -2
  plate.frustumCulled = false
  scene.add(plate)
  scene.traverse(obj => { if (obj.isLight) obj.layers.enable(1) })

  let invalid = true
  return {
    texture: target.texture,
    size,
    invalidate() { invalid = true },
    draw() {
      renderer.getDrawingBufferSize(size)
      if (invalid || target.width !== size.x || target.height !== size.y) {
        target.setSize(size.x, size.y)
        camera.layers.set(0)
        renderer.setRenderTarget(target)
        renderer.render(scene, camera)
        renderer.setRenderTarget(null)
        invalid = false
      }
      camera.layers.set(1)
      renderer.render(scene, camera)
    },
  }
}
