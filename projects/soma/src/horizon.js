import * as THREE from 'three'
import lake from './lake.webp'
import galaxy from './galaxy.webp'

// Read just the skyline of the supplied panorama. Each column's strongest
// luminance edge near the traced ridge separates rock from sky for all 3 skies.
function ridgeMap(image) {
  const { width: w, height: h } = image
  const canvas = document.createElement('canvas')
  canvas.width = w
  canvas.height = h
  const ctx = canvas.getContext('2d')
  ctx.drawImage(image, 0, 0)
  const pixels = ctx.getImageData(0, 0, w, h).data
  const controls = [
    [0, 147],
    [50, 140],
    [106, 157],
    [145, 181],
    [158, 197],
    [215, 218],
    [284, 258],
    [332, 253],
    [364, 258],
    [412, 257],
    [462, 245],
    [491, 253],
    [516, 247],
    [581, 263],
    [641, 268],
    [707, 249],
    [748, 237],
    [795, 258],
    [833, 256],
    [873, 250],
    [969, 290],
    [992, 291],
    [1051, 320],
    [1101, 323],
    [1153, 306],
    [1193, 311],
    [1212, 306],
    [1326, 353],
    [1360, 341],
    [1387, 341],
    [1415, 337],
    [1433, 329],
    [1495, 299],
    [1561, 288],
    [1648, 268],
    [1715, 282],
    [1762, 278],
    [1828, 260],
    [1930, 284],
    [1983, 279],
  ]
  const data = new Float32Array(w)
  let j = 1
  const gray = (x, y) => {
    const i = (x + y * w) * 4
    return pixels[i] * 0.4 + pixels[i + 1] * 0.4 + pixels[i + 2] * 0.2
  }
  for (let x = 0; x < w; x++) {
    const u = (x / w) * 1983
    while (u > controls[j][0]) j++
    const [a, b] = controls[j - 1],
      [c, d] = controls[j]
    const estimate = Math.round(((b + ((d - b) * (u - a)) / (c - a)) * h) / 793)
    let best = -Infinity,
      edge = estimate
    for (let y = estimate - 9; y <= estimate + 9; y++) {
      const score =
        gray(x, y - 1) + gray(x, y - 2) - gray(x, y + 1) - gray(x, y) - Math.abs(y - estimate) * 0.65
      if (score > best) {
        best = score
        edge = y
      }
    }
    // Faint backlit peaks near the sun can contain much stronger secondary ridges.
    const nearSun =
      THREE.MathUtils.smoothstep(u, 1290, 1350) * (1 - THREE.MathUtils.smoothstep(u, 1440, 1510))
    data[x] = 1 - THREE.MathUtils.lerp(edge, estimate, 0.8 * nearSun) / h
  }
  // Suppress isolated edge picks on a sunlit face and interpolate smoothly.
  const contour = new Uint16Array(w)
  for (let i = 0; i < w; i++) {
    const left = Math.max(0, i - 6),
      right = Math.min(w, i + 7)
    const local = Array.from(data.subarray(left, right)).sort((a, b) => a - b)
    const mid = local[local.length >> 1]
    const smooth = local.slice(3, -3).reduce((sum, x) => sum + x, 0) / (local.length - 6)
    contour[i] = THREE.DataUtils.toHalfFloat(
      Math.abs(mid - data[i]) > 0.004 ? mid : 0.35 * data[i] + 0.65 * smooth,
    )
  }
  const tex = new THREE.DataTexture(contour, w, 1, THREE.RedFormat, THREE.HalfFloatType)
  tex.magFilter = tex.minFilter = THREE.LinearFilter
  tex.wrapS = THREE.MirroredRepeatWrapping
  tex.needsUpdate = true
  return tex
}
function noiseMap() {
  let n = 783
  const bytes = Uint8Array.from(
    { length: 256 * 256 },
    () => (n = (Math.imul(n, 1664525) + 1013904223) >>> 0) >>> 24,
  )
  const tex = new THREE.DataTexture(bytes, 256, 256, THREE.RedFormat)
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping
  tex.magFilter = THREE.LinearFilter
  tex.minFilter = THREE.LinearMipmapLinearFilter
  tex.generateMipmaps = true
  tex.needsUpdate = true
  return tex
}

const vertexShader = /* glsl */ `
varying vec3 world;
void main(){
  world=(modelMatrix*vec4(position,1.)).xyz;
  gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);
}
`
const skyShader = /* glsl */ `
varying vec3 world;
uniform sampler2D image,stars,ridge,randomMap;
uniform float time,dusk,night,roof,screenAspect;
uniform vec2 modes;

float noiseAt(vec2 p){return texture2D(randomMap,p/256.).r;}
float sq(float x){return x*x;}
float billow(vec2 p){
  mat2 r=mat2(1.63,1.19,-1.19,1.63);
  float f=.49*noiseAt(p);
  p=r*p; f+=.256*noiseAt(p);
  p=r*p; f+=.135*noiseAt(p);
  p=r*p; f+=.073*noiseAt(p);
  p=r*p; f+=.035*noiseAt(p);
  return f;
}
vec3 heavens(vec3 d,float sunDist){
  // Two different altitudes of advecting cloud, in world coordinates.
  vec2 p=d.xz/(.17+max(0.,d.y));
  p=p*vec2(2.3,3.15)+vec2(.031,-.004)*time;
  float f=billow(p)+.23*billow(p*1.53+vec2(-.022*time,0.));
  float cirrus=smoothstep(.53,.85,f);
  float alt=smoothstep(.035,.67,d.y);
  vec3 daylight=mix(vec3(1.,.946,.858),vec3(.406,.635,.792),pow(alt,.52));
  daylight=mix(daylight,vec3(1.,.982,.949),cirrus*.81);
  daylight+=vec3(.17,.147,.09)*exp(-9.*sq(sunDist));
  vec3 sunset=mix(vec3(1.,.714,.432),vec3(.221,.295,.426),pow(alt,.55));
  sunset=mix(sunset,mix(vec3(1.,.798,.543),vec3(.727,.493,.419),alt),cirrus);
  sunset+=vec3(.438,.271,.117)*exp(-14.*sq(sunDist));
  sunset+=vec3(.352,.291,.165)*exp(-37.*sunDist);
  sunset+=vec3(.09,.202,.48)*(1.-smoothstep(.011,.014,sunDist));
  vec3 c=mix(daylight,sunset,dusk);
  if(night>.001){
    // Stereographic sampling keeps the galactic band continuous over the zenith.
    vec3 w=vec3(d.x, .80*d.y+.60*d.z, .60*d.y-.80*d.z);
    vec2 uv=vec2(.5,.47)+w.xy*vec2(.798,1.23)/(1.+max(-.28,w.z));
    vec3 galaxy=texture2D(stars,uv).rgb;
    float twinkle=.933+.1*sin(32.*noiseAt(uv*755.)+time*1.41);
    vec3 velvet=galaxy*vec3(.865,.895,1.01)*twinkle;
    velvet+=vec3(.09,.138,.192)*exp(-max(0.,d.y)*4.6);
    velvet+=vec3(.041,.037,.073)*cirrus;
    c=mix(c,velvet,night);
  }
  return c;
}

void main(){
  vec3 d=normalize(world-cameraPosition);
  float lon=atan(d.x,-d.z);
  float u=.508+lon*.814;
  float v=.406+asin(d.y)*1.831;
  float ridgeY=texture2D(ridge,vec2(u,.5)).r;
  float sky=smoothstep(ridgeY-.0021,ridgeY+.0042,v);
  float water=1.-smoothstep(.35,.362,v);
  float sunX=mix(.161,.209,smoothstep(.49,1.25,screenAspect));
  float glow=length(d-normalize(vec3(sunX,.133,-1.)));
  vec3 c=vec3(0.);
  if(v<.87){
    vec2 coord=vec2(u,v);
    float glint=0.;
    if(water>.001){
      vec2 q=vec2(u*97.,v*782.);
      float wind=.17+.83*roof;
      float windSpeed=time*.77;
      float ripple=noiseAt(q+vec2(-windSpeed,.37*time))*.56+noiseAt(q*.61+vec2(time*.37,-time*.4))*.44;
      coord.y+=water*wind*(ripple-.5)*.0047;
      coord.x+=water*wind*(ripple-.5)*.0036;
      if(coord.y<0.)coord.y=abs(mod(coord.y+.113,.226)-.113);
      float streak=exp(-sq((lon-sunX)/(.059+(.34-v)*.29)));
      glint=water*(.17+.83*wind)*smoothstep(.49,.81,ripple)*(.094+.442*streak+.403*streak*dusk);
    }
    vec3 plate=texture2D(image,coord).rgb;
    float l=dot(plate,vec3(.299,.587,.114));
    vec3 morning=mix(plate,vec3(.93,.952,.97),.131+.067*exp(-sq((v-.37)*11.)));
    morning+=vec3(.062,.049,.027)*exp(-24.*glow*glow);
    vec3 gold=mix(plate,vec3(l),.43)*vec3(.883,.638,.526) + vec3(.076,.043,.055);
    gold+=vec3(.351,.163,.04)*exp(-11.*sq(glow));
    gold+=water*vec3(.33,.174,.043)*exp(-sq((lon-sunX)*7.5));
    vec3 blue=vec3(.029,.054,.093)+l*vec3(.123,.148,.219);
    blue+=water*vec3(.078,.093,.137)*exp(-sq((lon-.15)*4.));
    c=mix(mix(morning,gold,dusk),blue,night);
    c+=glint*mix(vec3(1.,.934,.76),vec3(.365,.58,.94),night);
    c*=1.-.164*smoothstep(.09,.42,-d.y);
  }
  if(sky>.0001)c=mix(c,heavens(d,glow),sky);
  c*=vec3(1.)-vec3(.168,.076,.002)*modes.x-vec3(.108,.029,.056)*modes.y;
  gl_FragColor=sRGBTransferEOTF(vec4(c,1.));
  #include <colorspace_fragment>
}
`

const glassShader = /* glsl */ `
uniform float frost, time, night, dusk;
uniform sampler2D image, randomMap;
varying vec3 world;
void main(){
  vec3 d=normalize(world-cameraPosition);
  vec2 p=vec2(world.x+world.z,world.y);
  float v=world.y/3.85;
  float speck=texture2D(randomMap,p*1.63).r-.5;
  float cloudy=texture2D(randomMap,p*.026).r-.5;
  float amount=smoothstep(.0,1.,clamp(frost*1.55-v*.51+cloudy*.04,0.,1.));
  vec2 uv=vec2(.508+atan(d.x,-d.z)*.814,.406+asin(d.y)*1.831);
  vec3 blur=texture2D(image,uv+vec2(speck*.032),5.86).rgb;
  vec3 opal=mix(vec3(.791,.779,.726),vec3(.943,.936,.888),v);
  opal+=dusk*vec3(.11,-.065,-.143);
  opal=mix(opal,vec3(.191,.222,.281)+v*.095,night);
  opal=mix(opal,blur,.095*(1.-night));
  opal+=cloudy*.019+speck*.039;
  opal+=vec3(.12,.099,.068)*exp(-abs(p.x+6.9)*.89);
  opal-=.121*exp(-v*12.)+.106*exp(-abs(1.-v)*13.);
  float joins=abs(fract((p.x+.32)/3.16)-.5);
  float seam=1.-smoothstep(.07,.87,joins/max(.00001,fwidth(p.x/3.16)));
  vec3 c=opal+seam*.05;
  gl_FragColor=sRGBTransferEOTF(vec4(c,min(1.,.014+amount*.986+seam*.135)));
  #include <colorspace_fragment>
}
`

export async function addHorizon(scene, state) {
  const loader = new THREE.TextureLoader()
  const [image, stars] = await Promise.all([loader.loadAsync(lake), loader.loadAsync(galaxy)])
  image.wrapS = stars.wrapS = stars.wrapT = THREE.MirroredRepeatWrapping
  // Both sky shaders grade the source photographs in display space.
  const uniforms = {
    ...state,
    image: { value: image },
    stars: { value: stars },
    randomMap: { value: noiseMap() },
    ridge: { value: ridgeMap(image.image) },
  }
  uniforms.screenAspect = { value: innerWidth / innerHeight }
  const dome = new THREE.Mesh(
    new THREE.SphereGeometry(69, 44, 32),
    new THREE.ShaderMaterial({
      uniforms,
      side: THREE.BackSide,
      vertexShader,
      fragmentShader: skyShader,
    }),
  )
  dome.onBeforeRender = () => {
    uniforms.screenAspect.value = innerWidth / innerHeight
  }
  dome.renderOrder = 4
  scene.add(dome)
  const glass = new THREE.ShaderMaterial({
    uniforms,
    vertexShader,
    fragmentShader: glassShader,
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    forceSinglePass: true,
  })
  const front = new THREE.Mesh(new THREE.PlaneGeometry(10.8, 3.85), glass)
  front.position.set(0, 1.925, -3.289)
  const side = front.clone()
  side.rotation.y = -Math.PI / 2
  side.position.set(5.385, 1.925, 2.1)
  front.renderOrder = side.renderOrder = -1
  scene.add(front, side)
}
