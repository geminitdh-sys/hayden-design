import * as THREE from 'three'

// A rounded, slightly tapered superellipsoid. Use the same surface for the GPU
// displacement and the CPU hit test, so a gesture also works from the back.
function bodyGeometry(steps) {
  const geometry = new THREE.SphereGeometry(1, steps, Math.round(steps * 0.63))
  const points = geometry.attributes.position
  for (let i = 0; i < points.count; i++) {
    let x = points.getX(i),
      y = points.getY(i),
      z = points.getZ(i)
    const norm = Math.pow(
      Math.pow(Math.abs(x), 2.53) + Math.pow(Math.abs(y), 2.53) + Math.pow(Math.abs(z), 2.53),
      1 / 2.53,
    )
    x /= norm
    y /= norm
    z /= norm
    const a = 1 - 0.07 * y + 0.041 * x * y
    points.setXYZ(
      i,
      1.044 * x * a + 0.067 * y * y - 0.057 * y,
      1.236 * y + 0.04 * x,
      0.449 * z * (1 - 0.077 * y) + 0.022 * x * y,
    )
  }
  geometry.computeVertexNormals()
  // Average the normals of coincident vertices at the seam and poles.
  const normals = geometry.attributes.normal
  const n = new THREE.Vector3(),
    m = new THREE.Vector3()
  for (let j = 0; j < points.count; j += steps + 1) {
    n.fromBufferAttribute(normals, j)
      .add(m.fromBufferAttribute(normals, j + steps))
      .normalize()
    if (!j || j + steps === points.count - 1) {
      for (let i = j; i <= j + steps; i++) normals.setXYZ(i, 0, j ? -1 : 1, 0)
    } else {
      normals.setXYZ(j, n.x, n.y, n.z)
      normals.setXYZ(j + steps, n.x, n.y, n.z)
    }
  }
  return geometry
}

const common = /* glsl */ `
varying vec3 vP, vN, vWorld;
uniform vec3 touch;
uniform vec2 modes;
uniform float time, wake, autonomy, pulse, roof, dusk, night, frost;
float sq(float v){return v*v;}
`
const vertexShader =
  common +
  /* glsl */ `
float lift(vec3 p){
  float d=distance(p,touch);
  float wave=sin(p.y*6.+time*.67 + 1.5*sin(p.x*3.2-time*.38))+.45*sin(p.x*5.2+p.z*4.-time*.75);
  float swell=.009*wave+.004*sin(p.y*12.+p.x*4.+time*.4);
  float ripples=.027*cos(32.*d-time*3.1)*exp(-2.9*d)+.069*exp(-sq(d*5.));
  ripples+=.006*sin(d*67.-time*4.2)*exp(-sq(d*1.76));
  float ring=.029*exp(-sq(10.*(d-pulse*.83)))*sin(56.*(d-pulse*.83))*exp(-1.28*pulse);
  float relief=.009*sin(24.*p.x-time)*sin(24.*p.y+time)*modes.x;
  // A soft shoulder travels up the meniscus as the opening above it widens.
  float unfurl=.027*roof*exp(-sq((p.y-1.53*roof+.46)*2.7))*(.78+.22*wave);
  return swell+ring+wake*ripples+relief*(.44+.7*autonomy)+unfurl;
}
void main(){
  vP=position;
  float h=lift(position);
  vec3 e=vec3(.005,0.,0.);
  vec3 gradient=(vec3(lift(position+e.xyy),lift(position+e.yxy),lift(position+e.yyx))-h)/e.x;
  vec3 norm=normalize(normal-gradient+normal*dot(gradient,normal));
  vN=(vec4(normalMatrix*norm,0.)*viewMatrix).xyz;
  vec4 world=modelMatrix*vec4(position+normal*h,1.);
  vWorld=world.xyz;
  gl_Position=projectionMatrix*viewMatrix*world;
}
`

const fragmentShader =
  common +
  /* glsl */ `
uniform samplerCube roomMap;
uniform sampler2D grain;
float line(float d,float w){return 1.-smoothstep(w,w+max(.0001,fwidth(d)),abs(d));}
float band(float x,float y,float s){return exp(-sq((x-y)*s));}
float cloud(vec2 uv){return texture2D(grain,uv).r-.5;}
vec3 environment(vec3 dir,float bias){
  return sRGBTransferOETF(textureCube(roomMap,dir,bias)).rgb;
}
float ticks(vec2 q, float r) {
  float d=length(q);
  float angle=atan(q.y,q.x)/6.2831853;
  float scale=angle*80.;
  float major = abs(fract(scale*.125+.5)-.5)*8.;
  float minor = abs(fract(scale+.5)-.5);
  float w = clamp(fwidth(scale),.01,.86);
  float marks=max((1.-smoothstep(.065,.064+w,minor))*line(d-r,.007),
                  (1.-smoothstep(.128,.127+w,major))*line(d-r,.019));
  return marks;
}
float silk(vec2 p,float t,float index){
  float x=p.x;
  float flow=.139*sin(3.34*x-t*.56+index*.48)+.08*sin(5.*x+t*.38+index)+.21*x;
  flow+=.164*sin(x*2.-t*.25)*index-.092*index;
  float breadth=.12+.077*cos(2.9*x+t*.44+index);
  float d=(p.y-flow)/breadth;
  float filament=sin(d*33.+index*14.+t*.53)*.5+.5;
  float fade=1.-smoothstep(1.,4.,fwidth(d*33.));
  return (pow(filament,7.)*.39*fade+.21)*exp(-d*d*1.37)
    +.37*band(d,.04,12.)+.19*band(d,.069,4.);
}
void main(){
  vec3 n=normalize(vN), v=normalize(cameraPosition-vWorld);
  float facing=clamp(dot(v,n),0.,1.);
  vec3 refracted=refract(-v,n,.72);
  vec3 reflected=reflect(-v,n);
  // Chromatic dispersion through the outer meniscus.
  float scatter=3.3+frost*1.9;
  vec3 trans=environment(refracted,scatter);
  trans.r=environment(refract(-v,n,.712),scatter).r;
  trans.b=environment(refract(-v,n,.734),scatter).b;
  vec3 env=environment(reflected,1.36);
  vec2 uv=vP.xy+vP.z*vec2(.53,.27);
  float mottling=cloud(uv*.45)+.56*cloud(uv*.9);
  float fleck=cloud(uv*3.71);
  float rim=pow(1.-facing,2.3);
  float t=time*.79;
  vec3 inside=vP+refracted*(.19+.17*facing);
  vec2 q=inside.xy+vec2(.03,-.055)*inside.z;
  float ice=cloud(uv*.073)+.41*cloud(uv*.17)+.26*mottling;
  float light=dot(n,normalize(vec3(1.,.86,.26)));
  float depth=.286+.253*light+.164*vP.y+.064*ice;
  vec3 base=mix(vec3(.039,.146,.206),vec3(.852,.959,.978),depth);
  base=mix(base,mix(vec3(.109,.22,.368),vec3(.738,.875,.981),depth),modes.x);
  base=mix(base,mix(vec3(.117,.317,.295),vec3(.828,.984,.862),depth),modes.y);
  float amber=dusk*(1.-night);
  vec3 pearl=mix(vec3(.895,.977,1.),vec3(1.,.821,.656),amber);
  base=mix(base,base*vec3(1.047,.882,.815)+vec3(.113,.032,.016),amber);
  base=mix(base,base*vec3(.39,.56,.79)+vec3(.01,.027,.081),night);
  float glass=.117+band(facing,.48,4.1)*.47;
  vec3 c=mix(base, trans*vec3(.848,.995,1.026),glass);
  c+=ice*.043 + fleck*.065+.028*mottling;
  // Reflections in the thin crystal shell fragment as it turns through the light.
  float angle=atan(vP.y,vP.x);
  float edgeFlow=sin(angle*4.+t*.41+facing*7.)*.52+sin(angle*8.-t*.31)*.18;
  float contour=facing+.04*edgeFlow;
  float shell=pow(.5+.5*cos(contour*106.+ice*.51),12.);
  c-=vec3(.027,.021,.016)*pow(1.-facing,.45);
  c+=vec3(.83,.98,1.)*(.042+.054*max(0.,light))*shell*band(contour,.68,4.);
  // A slowly travelling internal caustic; its 3 layers have different parallax.
  // Separate the optical layers into a fan, opening from the middle first.
  float open=smoothstep(0.,1.,roof);
  float rise=open*(.37+.18*cos(2.56*q.x+.27*sin(t)))+.051*sin(t*.49)-.038;
  vec2 flow=vec2(q.x,q.y-rise);
  float fan=open*(.25+.085*sin(t*.54+q.x*2.));
  float lightField=silk(flow,t,0.)+.74*silk(flow+refracted.xy*.15+vec2(0.,fan),t,1.2)
                +(.31+.38*autonomy)*silk(flow+refracted.xy*.28-vec2(0.,fan*.73),t,-.78);
  float aura=exp(-sq(q.x*.98)-sq((flow.y-.22*q.x)*(2.21-.43*open)))*(.85+.14*cos(time*1.12));
  float atten=smoothstep(.26,.94,facing);
  vec3 beam=mix(vec3(.733,.99,1.),vec3(.48,.936,1.),modes.x);
  beam=mix(beam,vec3(1.,.865,.734),amber*(.92-.42*modes.x));
  beam=mix(beam,vec3(.612,.878,1.),night*.72);
  c+=beam*(lightField*(.52+.055*wake+.093*night)+aura*(.19+.052*night))*atten;
  // A pool of skylight follows the real aperture. Blue backscatter remains
  // visible through the darker, grazing side of the glass at night.
  float skylight=exp(-sq((q.x+.12)*1.87)-sq((q.y-.87)*2.37));
  c+=pearl*skylight*(.19*roof+.091*night)*atten;
  c+=vec3(.18,.46,.75)*night*band(contour,.72,6.8)*(.16+.08*sin(2.*angle+t));
  // Tiny mineral inclusions suspended at the depth of the internal wave.
  vec2 cell=(inside.xy+.013*refracted.xy)*vec2(63.,55.);
  float speck=fract(52.982*fract(dot(floor(cell),vec2(.06711,.005837))));
  float dust=1.-smoothstep(.025,.08+min(.25,fwidth(cell.x)*.54),length(fract(cell)-.5));
  c+=beam*dust*smoothstep(.87-.164*autonomy,1.,speck)*(.37+.35*sin(41.*speck+time))*aura;
  c+=vec3(.839,.946,1.)*pow(.5+.5*cos(contour*268.+.2*sin(vP.x*7.)),4.)
      *band(facing,.826,7.)*.026;
  c+=mix(vec3(.52,.81,.91),pearl,amber)*band(vP.y,-1.18,7.)*(.31+.17*night);
  // Optically polished edge surrounding the frosted interior.
  vec3 clearGlass=trans*.54+env*.43;
  c=mix(c,clearGlass*vec3(.785,.91,.937),.86*band(facing,.395,5.38));
  c+=env*(.044+.37*rim)*(.72+.33*light);
  c+=band(contour,.62+.024*ice,41.)*(.073+.12*env);
  c-=band(contour,.48+.015*ice,16.)*.136;
  c+=band(contour,.254,27.)*env*.29;
  c+=pearl*(band(facing,.104,29.)*.33+(.19+.14*night)*rim);
  c+=pow(max(0.,dot(reflected,normalize(vec3(.93,.46,-.04)))),27.)*pearl*.51;
  c+=pow(max(0.,dot(reflected,normalize(vec3(-.64,.82,.35)))),57.)*pearl*(.41+.22*night);

  // Inside the ceramic layer, a fine matrix appears where the hand approaches.
  float dist=distance(touch,vP);
  vec3 normalHint=touch*vec3(.97,.7,4.86);
  vec3 plane=normalize(normalHint*sqrt(abs(normalHint))+.0001);
  vec3 axis=abs(plane.x)>.8?vec3(0.,1.,0.):vec3(1.,0.,0.);
  vec3 bit=normalize(cross(axis,plane));
  vec3 tanX=cross(plane,bit);
  vec2 proj=vec2(dot(vP-touch,tanX),dot(vP-touch,bit));
  vec2 grid=vP.xy+vP.z*vec2(.44,.08);
  vec2 pore=fract(grid*109.)-.5;
  float detail=1.-smoothstep(.22,1.03,length(fwidth(grid*109.)));
  float pores=detail*line(length(pore),.122);
  c-=pores*.085;
  if(wake>.002 || pulse<2.){
    float reach=wake*exp(-2.3*dist);
    c*=1.-reach*.24;
    float radius=.286+.026*autonomy+.008*sin(time*2.);
    float engraving=line(dist-radius,.0012)*.47+ticks(proj,radius+.03)*.78;
    engraving+=line(dist-.092,.002)+line(dist-.014,.004)+.32*line(dist-.152,.0008);
    float crests=pow(max(0.,cos(31.9*dist-time*3.1)),8.);
    float echo=band(dist,pulse*.83,51.)*max(0.,1.-pulse*.61);
    c+=beam*(.35*echo+reach*(.16+.31*crests+.25*pores));
    c+=vec3(.85,.99,1.)*engraving*wake*smoothstep(.02,.56,facing)*step(dist,.456);
  }

  // Project a local optical grid onto the actual curved surface.
  if(modes.x>.001){
    vec2 g=grid*vec2(9.,9.)+vec2(sin(grid.y*6.+t)*.14,cos(grid.x*7.+t)*.18);
    vec2 a=abs(fract(g+.5)-.5);
    vec2 aa=a/max(fwidth(g),vec2(.0001));
    float mesh=1.-smoothstep(.15,.98,min(aa.x,aa.y))+1.25*(1.-smoothstep(.7,1.85,length(aa)));
    c+=beam*mesh*(.16+.24*autonomy)*modes.x;
  }
  if(modes.y>.001){
    float s=fract(vP.y*.46-t*.19);
    float scan=1.-smoothstep(.001,.001+fwidth(vP.y*.46),abs(s-.5));
    c+=beam*(.37*scan+.13*band(s,.46,21.))*modes.y;
  }
  // Gently roll off the bright core to leave headroom for approaching hands.
  c=min(c,vec3(.843))+.157*(1.-exp(-max(c-.843,vec3(0.))/.157));
  gl_FragColor=vec4(c,1.);
}
`
export function createMatter(renderer, scene, state, grain, compact) {
  // The same probe is reused at rest after changes to the architecture.
  const target = new THREE.WebGLCubeRenderTarget(compact ? 128 : 256, {
    minFilter: THREE.LinearMipmapLinearFilter,
    generateMipmaps: true,
  })
  const probe = new THREE.CubeCamera(0.04, 95, target)
  const centre = 1.47
  probe.position.set(0, centre, 0)
  const material = new THREE.ShaderMaterial({
    vertexShader,
    fragmentShader,
    uniforms: { ...state, roomMap: { value: target.texture }, grain: { value: grain } },
  })
  const body = new THREE.Mesh(bodyGeometry(compact ? 164 : 232), material)
  // Let the main light transmit through the optical body. Its contact pool is
  // shaded in local coordinates on the stone instead of casting an opaque disk.
  body.castShadow = false
  scene.add(body)
  const proxy = new THREE.Mesh(bodyGeometry(72), material)
  // Both meshes keep the original local units so the wave phase, touch radius
  // and optical cues remain aligned under the new half-scale world transform.
  proxy.matrixAutoUpdate = false
  function refresh() {
    const visible = body.visible
    body.visible = false
    try {
      probe.update(renderer, scene)
    } finally {
      body.visible = visible
    }
  }
  function contact(raycaster) {
    const hit = raycaster.intersectObject(proxy, false)[0]
    return hit ? proxy.worldToLocal(hit.point) : null
  }
  function update(t) {
    const roof = state.roof?.value ?? 0
    const breath = Math.sin(roof * Math.PI)
    body.position.y = centre + 0.012 * Math.sin(t * 0.79) + 0.021 * breath
    body.rotation.set(-0.065 * roof, -0.28 + 0.018 * Math.sin(t * 0.41) + 0.12 * roof, 0.044 * breath)
    body.scale.set(0.5 + 0.014 * breath, 0.5 - 0.008 * breath, 0.5 - 0.006 * breath)
    body.updateMatrixWorld()
    proxy.matrix.copy(body.matrixWorld)
    proxy.updateMatrixWorld(true)
  }
  update(0)
  refresh()
  return { body, update, contact, refresh }
}
