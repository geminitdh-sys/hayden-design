import * as THREE from 'three'

// Suspended spun-glass shade, with a translucent lower lip and a fine winding.
export function pendant(scene, state, grain) {
  const lamp = new THREE.Group()
  lamp.position.set(-3.35, 2.071, -1.725)
  scene.add(lamp)
  const fixture = new THREE.MeshStandardMaterial({ color: 0x574739, metalness: 0.52, roughness: 0.54 })
  function stem(radius, length, y) {
    const piece = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, length, 20), fixture)
    piece.position.y = y
    lamp.add(piece)
  }
  stem(0.004, 1.72, 0.98)
  stem(0.041, 0.136, 0.18)
  stem(0.061, 0.026, 1.705)
  const shade = new THREE.ShaderMaterial({
    uniforms: { grain: { value: grain }, modes: state.modes },
    vertexShader: `
      varying vec3 p,n,eye;
      void main(){
        vec4 w=modelMatrix*vec4(position,1.);
        p=position; n=mat3(modelMatrix)*normal;
        eye=cameraPosition-w.xyz;
        gl_Position=projectionMatrix*viewMatrix*w;
      }`,
    fragmentShader: `
      varying vec3 p,n,eye;
      uniform sampler2D grain;
      uniform vec2 modes;
      void main(){
        float r=length(p.xz);
        float facing=max(0.,dot(normalize(n),normalize(eye)));
        float threads=pow(.5+.5*cos(p.y*385.),6.);
        float noise=texture2D(grain,p.xy*vec2(2.,1.)+p.z*.45).r-.5;
        vec3 milk=vec3(1.,.885,.682)+modes.x*vec3(-.29,.025,.318)+modes.y*vec3(-.15,.055,.19);
        vec3 c=milk*(.788+facing*.296+.115*exp(-abs(p.y)*17.)-.084*threads+.157*noise);
        c+=.147*exp(-abs(p.y+.05)*61.);
        c*=1.-.46*exp(-r*17.)*step(0.,p.y);
        gl_FragColor=sRGBTransferEOTF(vec4(c,1.));
        #include <colorspace_fragment>
      }`,
  })
  const curve = new THREE.SplineCurve(
    [
      [0, -0.099],
      [0.137, -0.105],
      [0.356, -0.075],
      [0.484, -0.028],
      [0.501, 0.007],
      [0.47, 0.054],
      [0.32, 0.109],
      [0.207, 0.142],
      [0.104, 0.16],
      [0, 0.164],
    ].map((p) => new THREE.Vector2(...p)),
  )
  lamp.add(new THREE.Mesh(new THREE.LatheGeometry(curve.getPoints(48), 80), shade))
  const glow = new THREE.Mesh(
    new THREE.PlaneGeometry(2.54, 1.67),
    new THREE.ShaderMaterial({
      uniforms: { modes: state.modes },
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      vertexShader: `varying vec2 coord;
      void main(){
        coord=uv-.5;
        vec4 p=modelViewMatrix*vec4(0.,0.,0.,1.);
        p.xy+=position.xy;
        gl_Position=projectionMatrix*p;
      }`,
      fragmentShader: `varying vec2 coord;
      uniform vec2 modes;
      void main(){
        float a=dot(coord,coord);
        gl_FragColor=vec4(1.,.75,.46,.34*exp(-a*30.)*(1.-modes.x*.85-modes.y*.52));
      }`,
    }),
  )
  lamp.add(glow)
  return lamp
}
