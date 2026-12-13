import * as T from 'three'

// An HDR light tent. Radiance is baked once, so the light strips are visible
// in all glossy surfaces without adding lights or reflection passes per frame.
function lightTent(renderer) {
  const studio = new T.Scene()
  const tent = new T.Mesh(new T.BoxGeometry(10, 10, 10), new T.ShaderMaterial({
    side: T.BackSide,
    vertexShader: `
      varying vec3 v;
      void main() {
        v = position;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.);
      }`,
    fragmentShader: `
      varying vec3 v;
      float box(vec2 uv, vec2 size, float penumbra) {
        vec2 edges = smoothstep(-penumbra, penumbra, size - abs(uv));
        return edges.x * edges.y;
      }
      void main() {
        vec3 d = normalize(v);
        vec3 sky = vec3(.065,.072,.082);
        float floorLight = smoothstep(.00, .53, -d.y);
        sky += floorLight * vec3(.56,.57,.59);
        vec2 roof = d.xz / max(.02,d.y);
        vec2 end = d.xy / max(.01,abs(d.z));
        vec2 wall = d.zy / max(.01,abs(d.x));
        // Ceiling silks, long strip lights down both flanks and a rear cove.
        sky += vec3(.54,.57,.59) * box(roof, vec2(1.4,1.8), .8);
        sky += vec3(.96,.98,1.) * box(roof-vec2(-.6,.12),vec2(.24,1.45),.085) * 3.55;
        sky += vec3(1.,.985,.957) * box(roof-vec2(.58,-.17),vec2(.11,1.75),.058)*4.8;
        sky += vec3(.92,.97,1.) * box(wall-vec2(0.,.52),vec2(1.72,.071),.056) * (d.x>0. ? 4.8 : 6.3);
        sky += vec3(.88,.94,1.) * box(wall-vec2(-.7,.19),vec2(.85,.23),.28) * 1.08;
        sky += vec3(.96,.975,1.) * box(end-vec2(.12,.76),vec2(1.52,.19),.18) * (d.z>0. ? 2.1 : 3.3);
        sky += vec3(1.,.98,.97) * box(wall-vec2(.63,.005),vec2(.6,.041),.048)*1.82;
        sky += vec3(1.,.99,.95) * box(wall-vec2(.53,-.27),vec2(.072,.22),.082)*1.08;
        sky += vec3(1.,.98,.965) * box(end-vec2(-.58,.29),vec2(.14,.57),.09) * 2.45;
        gl_FragColor = vec4(sky,1.);
      }`,
  }))
  studio.add(tent)
  const pmrem = new T.PMREMGenerator(renderer)
  const texture = pmrem.fromScene(studio, 0, .1, 20, { size: 256 }).texture
  tent.geometry.dispose()
  tent.material.dispose()
  pmrem.dispose()
  return texture
}

// A continuous radial cyclorama with a contact field in world units. The
// background stays seamless over all azimuths, even in the low front view.
function cyclorama() {
  const mat = new T.ShaderMaterial({
    uniforms: {
      darkness: { value: 0 }, lamps: { value: 0 },
      paint: { value: new T.Color() },
    },
    side: T.BackSide, depthWrite: false, toneMapped: false,
    vertexShader: `
      varying vec3 world;
      varying vec3 clip;
      void main(){
        world = (modelMatrix * vec4(position,1.)).xyz;
        gl_Position = projectionMatrix * viewMatrix * vec4(world,1.);
        clip = gl_Position.xyw;
      }`,
    fragmentShader: `
      varying vec3 world;
      varying vec3 clip;
      uniform float darkness;
      uniform float lamps;
      uniform vec3 paint;
      float rectangle(vec2 p, vec2 size, float radius) {
        vec2 delta = abs(p)-size+radius;
        return min(max(delta.x,delta.y),0.) + length(max(delta,0.))-radius;
      }
      float gaussian(float x, float width) {
        return exp(-x*x/(width*width));
      }
      void main() {
        vec3 ray = normalize(world-cameraPosition);
        float distanceToFloor = cameraPosition.y / max(0.00001,-ray.y);
        vec2 p = cameraPosition.xz + distanceToFloor*ray.xz;
        float r = length(p);
        float y = clip.y / clip.z;
        float x = clip.x / clip.z;
        float wash = gaussian(x-.18,1.1)*gaussian(y-.14,.85);
        float cove = 1.-smoothstep(3.,14.,r);
        float key = gaussian(p.x+.65,4.6)*gaussian(p.y-.2,4.);
        vec3 wall = vec3(.853,.866,.879)+wash*.142+vec3(.028)*smoothstep(.0,1.,y);
        vec3 floorColor = vec3(.816,.828,.84)+.087*key+smoothstep(.23,1.,-y)*.09;
        vec3 white = mix(wall,floorColor,cove);
        vec3 nightWall = vec3(.043,.05,.063)+vec3(.177,.189,.21)*wash;
        vec3 nightFloor = vec3(.086,.094,.11)+vec3(.17,.18,.20)*key;
        vec3 rgb = mix(white,mix(nightWall,nightFloor,cove),darkness);
        float body = rectangle(p,vec2(.858,2.106),.55);
        float haze = gaussian(max(body,0.),.83);
        float penumbra = gaussian(max(body+.17,0.),.31);
        float under = gaussian(max(body+.112,0.),.13);
        float tire = rectangle(abs(p)-vec2(.78,1.19),vec2(.142,.093),.047);
        float contact = gaussian(max(tire,0.),.066);
        vec2 pool = abs(p)-vec2(.787,1.19);
        float wheels = exp(-dot(pool*vec2(3.8,2.15),pool*vec2(3.8,2.15)));
        vec3 tint = (sqrt(paint) - vec3(.6))*.056;
        rgb += tint * gaussian(max(body,0.),.52);
        rgb *= (1.-.21*haze)*(1.-.41*penumbra)*(1.-.82*under)*(1.-.7*wheels)*(1.-.91*contact);
        rgb += darkness * lamps * (
          vec3(.34,.014,.021)*gaussian(p.y+2.37,.54)*gaussian(p.x,1.1)
          + vec3(.22,.255,.31)*gaussian(p.y-2.96,.85)*gaussian(abs(p.x)-.74,.62));
        float noise = fract(52.982 * fract(dot(gl_FragCoord.xy, vec2(.06711,.005837))));
        gl_FragColor=vec4(rgb+(noise-.5)*.006,1.);
      }`,
  })
  const surround = new T.Mesh(new T.SphereGeometry(65, 40, 24), mat)
  surround.renderOrder = -10
  return surround
}

export function createStudio(scene, renderer) {
  const surround = cyclorama()
  scene.add(surround)
  scene.environment = lightTent(renderer)
  const key = new T.DirectionalLight(0xfffcf8)
  key.position.set(4, 6, 3)
  const edge = new T.DirectionalLight(0xd6e7ff)
  edge.position.set(-3, 3, -4)
  scene.add(key, edge)
  return (amount, lamps, paint) => {
    const uniforms = surround.material.uniforms
    uniforms.darkness.value = amount
    uniforms.lamps.value = lamps
    uniforms.paint.value.copy(paint)
    scene.environmentIntensity = .61 - .35 * amount
    key.intensity = 1.28 - amount * 1.03
    edge.intensity = .72 + amount * 1.36
  }
}
