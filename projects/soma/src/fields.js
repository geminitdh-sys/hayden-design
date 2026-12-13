import * as THREE from 'three'
import { fleetSize } from './model.js'

const header = /* glsl */ `
  uniform float uTime, uSynthesis, uCare, uAutonomy, uHover, uOrder;
  const vec3 ice = vec3(.65, .89, 1.);
  const vec3 mint = vec3(.64, 1., .88);
`
const output = /* glsl */ `
  #include <colorspace_fragment>
}`

const flight = /* glsl */ `
  uniform vec4 uCraft[3]; // world position, then intake power
  uniform vec3 uVelocity[3], uLook;
  uniform float uInspect, uOpen;
`

// A flush panel sinks into the floor to expose three charging berths.
function createBerth(group, add) {
  const shape = new THREE.Shape()
  // Conceal the bay inside the continuous glazing sill.
  shape
    .moveTo(-6.16, -0.083)
    .lineTo(3.408, -0.083)
    .lineTo(3.408, 0.083)
    .lineTo(-6.16, 0.083)
    .closePath()
  const slot = new THREE.Path()
  slot
    .moveTo(-0.399, -0.061)
    .lineTo(-0.399, 0.061)
    .lineTo(0.399, 0.061)
    .lineTo(0.399, -0.061)
    .closePath()
  shape.holes.push(slot)
  const stone = new THREE.MeshStandardMaterial({ color: 0x887d6f, roughness: 0.68, metalness: 0.23 })
  function place(geometry, material, z) {
    const mesh = new THREE.Mesh(geometry, material)
    mesh.receiveShadow = true
    mesh.position.set(1.975, 0.083, z)
    group.add(mesh)
    return mesh
  }
  place(
    new THREE.ExtrudeGeometry(shape, {
      depth: 0.19,
      bevelEnabled: false,
    }),
    stone,
    -3.26,
  ).castShadow = true
  place(
    new THREE.BoxGeometry(0.81, 0.129, 0.008),
    new THREE.MeshBasicMaterial({ color: 0x263733 }),
    -3.255,
  )
  const door = place(new THREE.BoxGeometry(0.798, 0.122, 0.008), stone, -3.074)
  const pool = add(
    THREE.Mesh,
    new THREE.PlaneGeometry(1.95, 1.12),
    /* glsl */ `
      varying vec2 q;
      void main(){
        q = position.xy;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.);
      }`,
    flight +
      /* glsl */ `
      varying vec2 q;
      void main(){
        if (q.y > .15) discard;
        float edge = length(max(abs(q) - vec2(.47,.08), vec2(0.)));
        float shade = .6 * exp(-edge*14.);
        float light = uOpen * .56 * exp(-dot(q * vec2(6.,12.), q));
        gl_FragColor = vec4(mix(vec3(.025,.023,.022), mint, light*1.8), shade + light);
      `,
  )
  pool.rotation.x = -Math.PI / 2
  pool.position.set(1.975, 0.004, -3.15)
  return (value) => {
    door.position.z = -3.074 - 0.013 * THREE.MathUtils.smoothstep(value, 0, 0.23)
    door.position.y = 0.083 - 0.137 * THREE.MathUtils.smoothstep(value, 0.18, 1)
  }
}

const patrols = [
  // Inspect the lower boughs, move up the canopy and return via the sculpture.
  [
    [2.13, 1.51, -0.82],
    [2.29, 1.87, -0.64],
    [2.12, 2.22, -0.56],
    [1.92, 2.3, -0.72],
    [1.39, 1.96, -0.52],
    [0.99, 1.52, 0.4],
    [1.72, 1.04, 0.43],
    [2.09, 0.94, -0.45],
  ],
  // A high intake pass above the lounge and a low one over the plinth.
  [
    [0.15, 2.28, -0.91],
    [-1.36, 2.18, -0.6],
    [-1.87, 1.52, 0.11],
    [-1.53, 1.19, 0.92],
    [-0.55, 1.55, 1.18],
    [0.5, 1.92, 0.94],
    [1.44, 2.4, 0.37],
    [1.14, 2.58, -0.57],
  ],
  [
    [1.06, 0.78, -0.36],
    [1.45, 0.6, 0.42],
    [0.7, 0.58, 1.38],
    [-0.44, 0.59, 1.36],
    [-1.31, 0.71, 0.79],
    [-1.2, 0.94, -0.54],
    [-0.79, 1.13, -1.29],
    [0.31, 1.15, -1.2],
  ],
]

function createPilot(id) {
  const dock = new THREE.Vector3([2.238, 1.712, 1.975][id], 0.083, -3.162)
  const patrol = new THREE.CatmullRomCurve3(
    patrols[id].map((p) => new THREE.Vector3(...p)),
    true,
  )
  const length = patrol.getLength()
  const pos = dock.clone(),
    previous = dock.clone(),
    velocity = new THREE.Vector3()
  let route,
    delay,
    duration,
    commanded = false,
    progress = 0,
    phase = 0,
    cruise = 0
  // Plot a fresh approach from the current position when recalled. Fly around
  // the near side of the monolith before descending into the charging lane.
  function approach(target) {
    const via = [dock, new THREE.Vector3(dock.x, 0.083, -2.82)]
    if (target.z > -0.52 && target.x < 0.74) {
      const h = id === 1 ? 2.32 : 0.69
      via.push(new THREE.Vector3(1.1, h, -0.83), new THREE.Vector3(0.83, h, 0.72))
      if (target.x < -0.55) via.push(new THREE.Vector3(-0.39, h, 1.08))
    } else {
      via.push(new THREE.Vector3(0.58 * dock.x + 0.42 * target.x, 0.53 * target.y + 0.1, -1.97))
    }
    // Match the tangent of the patrol where the two paths meet.
    via.push(target.clone().addScaledVector(patrol.getTangentAt(phase), commanded ? 0.28 : -0.34))
    route = new THREE.CatmullRomCurve3([...via, target.clone()])
    duration = THREE.MathUtils.clamp(route.getLength() * 0.51, 1.6, 2.68)
  }
  return {
    pos,
    velocity,
    advance(dt, requested, together, autonomy, craft) {
      if (requested !== commanded) {
        // A reversal mid-flight simply retraces the current approach.
        if (requested && progress === 0) {
          phase = 0
          approach(patrol.points[0])
          duration = 2.32
          delay = 0.53 + (together ? 0.43 * id : 0)
        } else if (!requested && progress === 1) {
          approach(pos)
        }
        commanded = requested
      }
      previous.copy(pos)
      if (requested && progress === 1) {
        cruise = Math.min(1, cruise + dt * 2.5)
        phase = (phase + (dt * cruise * (0.34 + 0.46 * autonomy) * (id === 0 ? 0.74 : 1)) / length) % 1
        patrol.getPointAt(phase, pos)
      } else if (progress > 0 || requested) {
        cruise = 0
        if (requested && delay > 0) delay -= dt
        else {
          progress = THREE.MathUtils.clamp(progress + (requested ? dt : -dt) / duration, 0, 1)
          route.getPointAt(THREE.MathUtils.smoothstep(progress, 0, 1), pos)
          pos.y = Math.max(dock.y, pos.y)
        }
      }
      velocity.subVectors(pos, previous).divideScalar(Math.max(0.001, dt))
      craft.set(pos.x, pos.y, pos.z, THREE.MathUtils.smoothstep(progress, 0.3, 0.84))
      return requested ? progress < 0.35 : progress > 0 && progress < 0.68
    },
  }
}

// Analytically anti-aliased graticule with brighter junctions, including at
// grazing angles where a conventional wireframe would collapse to a solid.
const grid = /* glsl */ `
  float graticule(vec2 coord) {
    vec2 width = max(fwidth(coord), vec2(.0001));
    vec2 px = abs(fract(coord + .5) - .5) / width;
    vec2 axis = (1. - smoothstep(vec2(.1), vec2(.91), px))
              * (1. - smoothstep(vec2(.22), vec2(.9), width));
    return max(axis.x, axis.y) + .74 * (1. - smoothstep(.3, 1.95, length(px)));
  }
`

function addSurvey(add) {
  const vertex = /* glsl */ `
    varying vec3 p;
    void main() {
      p = (modelMatrix * vec4(position, 1.)).xyz;
      gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.);
    }`
  const fragment =
    grid +
    /* glsl */ `
    varying vec3 p;
    void main() {
      bool wall = p.y > .01;
      vec2 coord = vec2(p.x, wall ? p.z - p.y : p.z);
      float radius = length(coord);
      float pulse = abs(fract((radius - .89 * uTime) / 5.) - .5) * 5.;
      float wave = exp(-1.73 * pulse);
      float mask = (1. - smoothstep(4.2, 7., radius)) * smoothstep(.72, 1.1, radius);
      if (wall) mask *= 1. - smoothstep(4.71, 5.39, abs(p.x));
      float lines = graticule(coord * 2.5);
      float intensity = (.13 + .11 * uAutonomy + .33 * wave) * lines;
      intensity += .34 * (1. - smoothstep(0., .005 + fwidth(radius), pulse));
      gl_FragColor = vec4(mint, uCare * mask * (intensity + .065 * wave));
    `
  const floor = add(THREE.Mesh, new THREE.PlaneGeometry(10.8, 9.3), vertex, fragment)
  floor.rotation.x = -Math.PI / 2
  floor.position.set(0, 0.006, 1.35)
  const wall = new THREE.Mesh(new THREE.PlaneGeometry(10.8, 3.82), floor.material)
  wall.position.set(0, 1.91, -3.279)
  floor.parent.add(wall)
  return [floor, wall]
}

function addTopology(add) {
  const membrane = add(
    THREE.Mesh,
    new THREE.PlaneGeometry(6.5, 3.6, 112, 60),
    /* glsl */ `
      varying vec2 coord;
      void main() {
        coord = position.xy;
        float x = coord.x, z = coord.y;
        float ridge = sin(2.5*x - .49*uTime + sin(2.25*z)) * cos(1.6*z + .2*uTime);
        float y = 1.08 - .24*z + (.19 + .23*uAutonomy) * ridge
                  + .12 * sin(3.*z + .5*uTime) + .15*uHover;
        vec3 p = vec3(x, .23 + uSynthesis * (y - .23), z);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.);
      }`,
    grid +
      /* glsl */ `
      varying vec2 coord;
      void main() {
        float r = length(coord * vec2(1., 1.74));
        float mask = smoothstep(.72, 1.48, r) * (1. - smoothstep(2.17, 3.18, r));
        float sweep = pow(.5 + .5 * cos(5.*r - 1.8*uTime), 6.);
        float minor = graticule(coord * 12.0);
        float major = graticule(coord * 4.0);
        float line = max((.18 + .22*uAutonomy) * minor, .56 * major);
        float alpha = (.075 + line * (.84 + .36 * sweep)) * mask * uSynthesis;
        gl_FragColor = vec4(mix(vec3(.15, .47, .72), ice, min(1., 2.5*line)), alpha);
      `,
  )

  // Triangulated chains suspended above the surface. Edges and markers use
  // the same vertices so their endpoints stay registered throughout motion.
  const xyz = [],
    edges = [],
    levels = []
  for (const sign of [-1, 1]) {
    const base = levels.length
    for (let i = 0; i < 6; i++) {
      const a = i * 1.64 + sign * 0.89
      const x = sign * (1 + 0.33 * i)
      const y = 1.98 + 0.24 * Math.sin(a) + 0.13 * Math.cos(i - sign)
      const z = 0.43 * Math.cos(a)
      xyz.push(
        x,
        y,
        z,
        x + 0.16 * sign,
        y - 0.39,
        0.8 * Math.sin(a),
        x - 0.08 * sign,
        y + 0.32,
        -0.8 * Math.sin(a),
      )
      levels.push(0, 0.3, 0.76)
      const k = base + i * 3
      edges.push(k, k + 1, k, k + 2)
      if (i > 0) edges.push(k - 3, k, k - 2, k, k - 1, k, k - 2, k + 1, k - 1, k + 2)
    }
  }
  const points = new THREE.BufferGeometry()
  points.setAttribute('position', new THREE.Float32BufferAttribute(xyz, 3))
  points.setAttribute('level', new THREE.Float32BufferAttribute(levels, 1))
  // Fade an entire link in with its dimmer endpoint, avoiding loose strands.
  const connections = points.clone().setIndex(edges).toNonIndexed()
  const linkLevels = connections.attributes.level.array
  for (let i = 0; i < linkLevels.length; i += 2) {
    linkLevels[i] = linkLevels[i + 1] = Math.max(linkLevels[i], linkLevels[i + 1])
  }
  const vertex = /* glsl */ `
    attribute float level;
    varying float power, hub;
    void main() {
      vec3 p = position;
      float angle = .43*uTime + p.x + p.z;
      p += vec3(.093*cos(angle), .12*sin(angle + p.x), .15*sin(angle));
      p.y -= .93 * (1. - uSynthesis);
      power = uSynthesis * smoothstep(level - .23, level + .02, uAutonomy);
      hub = 1. - step(.1, level);
      vec4 eye = modelViewMatrix * vec4(p, 1.);
      gl_Position = projectionMatrix * eye;
      gl_PointSize = clamp((96. + 67.*hub) / max(.2, -eye.z), 8., 55.);
    }`
  const lines = add(
    THREE.LineSegments,
    connections,
    vertex,
    /* glsl */ `
      varying float power;
      void main() {
        gl_FragColor = vec4(ice, .58 * power);
      `,
  )
  const stars = add(
    THREE.Points,
    points,
    vertex,
    /* glsl */ `
      varying float power, hub;
      void main() {
        float r = 2. * length(gl_PointCoord - .5);
        float center = 1. - smoothstep(.17, .26, r);
        float ring = (1. - smoothstep(.012, .082, abs(r - .57))) * hub;
        vec3 c = mix(vec3(.13, .38, .55), vec3(.96, .99, 1.), center + ring);
        gl_FragColor = vec4(c, power * (center + .82*ring + .52*exp(-4.*r*r)));
      `,
  )
  return [membrane, lines, stars]
}

function addCraft(add) {
  // Turn a single precision-cut shell profile, in mm, around the sensor.
  const profile = [
    [0, -28],
    [19, -26],
    [30, -18],
    [57, -13],
    [70, -11],
    [74, -7],
    [74, 0],
    [76, 2],
    [75, 7],
    [70, 12],
    [45, 21],
    [22, 21],
    [15, 16],
    [0, 15],
  ].map(([r, h]) => new THREE.Vector2(r * 0.001, h * 0.001))
  const craft = add(
    THREE.InstancedMesh,
    new THREE.LatheGeometry(profile, 36),
    flight +
      /* glsl */ `
      varying vec3 n, viewDir, local;
      void main() {
        int id = gl_InstanceID;
        float bank = -.19 * clamp(uVelocity[id].x,-1.,1.);
        mat3 tilt = mat3(cos(bank),sin(bank),0., -sin(bank),cos(bank),0., 0.,0.,1.);
        local = position;
        n = tilt * normal;
        vec3 p = uCraft[id].xyz + tilt * position * vec3(1.46, 1.59, 1.02);
        viewDir = cameraPosition - p;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.);
      }`,
    /* glsl */ `
      varying vec3 n, viewDir, local;
      void main() {
        vec3 N = normalize(n), V = normalize(viewDir);
        vec3 reflection = reflect(-V, N);
        float shine = smoothstep(.26, .73, reflection.y);
        float side = smoothstep(-.6, .7, N.x);
        float rim = pow(1. - clamp(dot(N, V), 0., 1.), 3.);
        float radius = length(local.xz);
        vec3 c = vec3(.52, .59, .58) * (.28 + .54*N.y + .56*side) + .16*shine;
        if (local.y < .001 || radius < .022) c = vec3(.017, .035, .044) + .18*shine;
        if (abs(local.y + .0065) < .0039 || radius < .009) c = vec3(.75, 1., .96);
        if (radius > .035 && radius < .04 && local.y > .01) c = mint;
        gl_FragColor = vec4(c + .15*rim, 1.);
      `,
    3,
  )
  craft.material.transparent = false
  craft.material.side = THREE.FrontSide
  craft.material.depthWrite = true
  return craft
}

// The glowing rim is backed by a faint view-facing halo. Perspective quads
// preserve its scale on very different pixel densities.
function addHalo(add) {
  return add(
    THREE.InstancedMesh,
    new THREE.PlaneGeometry(0.49, 0.36),
    flight +
      /* glsl */ `
    varying vec2 q;
    varying float live;
    void main(){
      vec4 unit = uCraft[gl_InstanceID];
      live = smoothstep(-3.15, -2.95, unit.z) + .38*uOpen;
      vec4 eye = modelViewMatrix * vec4(unit.xyz, 1.);
      eye.xyz += vec3(position.x, position.y - .008, .104);
      gl_Position = projectionMatrix * eye;
      q = uv*2. - 1.;
    }`,
    /* glsl */ `
    varying vec2 q;
    varying float live;
    void main(){
      float glow = exp(-dot(q,q)*4.) * .29;
      float rim = .74 * exp(-q.y*q.y*167. - q.x*q.x*3.4);
      gl_FragColor = vec4(mix(mint, vec3(1.), .63), (glow + rim)*live);
    `,
    3,
  )
}

function addInspection(add) {
  // A thin sweeping fan terminates in a ring at the measured branch height.
  const fan = add(
    THREE.Mesh,
    new THREE.PlaneGeometry(1, 1, 24, 1),
    flight +
      /* glsl */ `
    varying vec2 q;
    void main(){
      q = uv;
      vec3 tip = uCraft[0].xyz - vec3(0.,.02,0.);
      vec3 end = uLook + vec3(0., .61*position.y, 0.);
      gl_Position = projectionMatrix * modelViewMatrix * vec4(mix(tip, end, q.x),1.);
    }`,
    flight +
      /* glsl */ `
    varying vec2 q;
    void main(){
      float d = abs(q.y - .5);
      float filament = 1. - smoothstep(.002, max(.003, fwidth(d)), d);
      float strength = .2 * (1. - smoothstep(.28,.5,d)) + .57*filament;
      gl_FragColor = vec4(mint, uInspect * strength);
    `,
  )
  const ring = add(
    THREE.Mesh,
    new THREE.RingGeometry(0.31, 0.321, 80),
    flight +
      /* glsl */ `
    void main(){
      vec3 p = uLook + vec3(position.x, -.11*position.y, position.y);
      gl_Position = projectionMatrix * modelViewMatrix * vec4(p,1.);
    }`,
    flight +
      /* glsl */ `
    void main(){
      gl_FragColor = vec4(mint, .86*uInspect);
    `,
  )
  return [fan, ring]
}

function addTrails(add) {
  // Short strips follow positions that were actually visited, so returning,
  // pausing and changing speed never break the trail or detach its head.
  const samples = 120,
    count = samples * 3
  const geo = new THREE.BufferGeometry()
  const vertex = new THREE.BufferAttribute(new Float32Array(count * 2 * 3), 3)
  const tangent = new THREE.BufferAttribute(new Float32Array(count * 2 * 3), 3)
  const param = new THREE.BufferAttribute(new Float32Array(count * 2 * 2), 2)
  const indices = []
  for (let i = 0; i < count; i++) {
    const k = 2 * i
    if (i % samples) indices.push(k - 2, k - 1, k, k, k - 1, k + 1)
  }
  geo.setIndex(indices)
  for (const [key, data] of [
    ['position', vertex],
    ['direction', tangent],
    ['uv', param],
  ]) {
    geo.setAttribute(key, data.setUsage(THREE.DynamicDrawUsage))
  }
  const mesh = add(
    THREE.Mesh,
    geo,
    /* glsl */ `
    attribute vec3 direction;
    varying vec2 q;
    void main(){
      q = uv;
      vec4 eye = modelViewMatrix * vec4(position,1.);
      vec3 a = mat3(modelViewMatrix) * direction;
      vec2 side = normalize(vec2(-a.y,a.x) + vec2(.000001));
      eye.xy += uv.x * side * .025;
      gl_Position = projectionMatrix * eye;
    }`,
    /* glsl */ `
    varying vec2 q;
    void main(){
      float tail = 1. - smoothstep(.07,1.,q.y);
      float light = exp(-q.x*q.x*38.) + .31*exp(-q.x*q.x*3.2);
      vec3 color = mix(vec3(.21,.86,.73),vec3(1.),exp(-q.x*q.x*24.));
      gl_FragColor = vec4(color, light * tail * (.84 + .16*cos(q.y*23.-uTime*2.)));
    `,
  )
  const histories = patrols.map(() => new Float32Array(samples * 4))
  function trace(id, t, p, autonomy) {
    const h = histories[id]
    if (!h[3] || t - h[3] > 0.36) {
      for (let n = 0; n < h.length; n += 4) {
        h[n] = p.x
        h[n + 1] = p.y
        h[n + 2] = p.z
        h[n + 3] = t - 3
      }
    }
    if (t - h[7] >= 0.021) h.copyWithin(4, 0, h.length - 4)
    h[0] = p.x
    h[1] = p.y
    h[2] = p.z
    h[3] = t
    for (let i = 0; i < samples; i++) {
      const n = i * 4,
        k = 2 * (samples * id + i)
      const a = Math.max(0, n - 4),
        b = Math.min(n + 4, h.length - 4)
      const age = h[n + 3] ? (t - h[n + 3]) / (1.04 + 1.26 * autonomy) : 1
      for (let j = 0; j < 2; j++) {
        vertex.setXYZ(k + j, h[n], h[n + 1], h[n + 2])
        tangent.setXYZ(k + j, h[a] - h[b], h[a + 1] - h[b + 1], h[a + 2] - h[b + 2])
        param.setXY(k + j, j * 2 - 1, age)
      }
    }
    vertex.needsUpdate = tangent.needsUpdate = param.needsUpdate = true
  }
  return { mesh, trace }
}

function addCurrents(add) {
  const wake = [],
    indices = []
  for (let id = 0; id < 3; id++) {
    for (let i = 0; i <= 100; i++) {
      const k = wake.length / 3
      wake.push(id, i / 100, 0)
      if (i) indices.push(k - 1, k)
    }
  }
  const geometry = new THREE.BufferGeometry().setIndex(indices)
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(wake, 3))
  return add(
    THREE.LineSegments,
    geometry,
    /* glsl */ `
      varying float opacity;
      void main() {
        float id = position.x, s = position.y;
        float a = id*2.4 + .29*uTime - s * (.97 + 2.81*uAutonomy);
        float r = .75 + .096 * id + .09 * sin(a*2.4 + uTime*.23);
        float lift = smoothstep(.4, 1., uAutonomy);
        float y = .19 + .075*sin(a*3. + id) + lift * (.56 + .46*id + .37*sin(2.*a));
        vec3 p = vec3(r*cos(a), y, r*sin(a));
        opacity = .66 * smoothstep(.36, .94, uAutonomy) * sin(3.14159*s);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(p,1.);
      }`,
    /* glsl */ `
      varying float opacity;
      void main() {
        gl_FragColor = vec4(mix(ice, mint, uCare), opacity);
      `,
  )
}

function addMotes(add) {
  const seeds = new Float32Array(1350 * 3)
  let seed = 197
  for (let i = 0; i < seeds.length; i++) {
    seed = (seed * 16807) % 2147483647
    seeds[i] = seed / 2147483647
  }
  const geometry = new THREE.BufferGeometry()
  geometry.setAttribute('position', new THREE.BufferAttribute(seeds, 3))
  return add(
    THREE.Points,
    geometry,
    flight +
      /* glsl */ `
      varying float opacity;
      void main() {
        int id = min(2, int(3. * position.x));
        float angle = position.y * 6.283 + .13*uTime;
        float drift = fract(.041*uTime + position.z);
        float r = .82 + 1.87*position.x;
        vec3 p = vec3(cos(angle)*r, .21 + drift*drift*2.29, sin(angle)*r*.7);
        float live = uSynthesis + uCare;
        float mist = (.024 + .28*uAutonomy*uAutonomy + .058*uHover + .34*live) * (1.-uOrder);
        opacity = (.74 + .19*live) * sin(3.14159 * drift) *
                  (1. - smoothstep(mist-.03, mist, fract(position.x*49.)));
        if (gl_VertexID >= 630) {
          // Dust spirals in and vanishes at the air intake.
          float age = fract(position.z + .29*uTime);
          float theta = angle * 4. + age * 4.;
          float width = (1. - age) * (.12 + .43 * fract(position.x*41.));
          p = uCraft[id].xyz - .45 * (1.-age) * uVelocity[id] + width*vec3(cos(theta), -1., sin(theta));
          opacity = uCare * uCraft[id].w * sin(3.14159 * age) * (.6 + .34*uAutonomy) * smoothstep(.0,.05,uAutonomy);
        }
        vec4 eye = modelViewMatrix * vec4(p, 1.);
        gl_Position = projectionMatrix * eye;
        gl_PointSize = clamp((21. + 41. * position.z) / max(.2, -eye.z), 3., 22.);
      }`,
    /* glsl */ `
      varying float opacity;
      void main() {
        vec2 q = gl_PointCoord - .5;
        float d = dot(q, q);
        float light = exp(-137.*d) + .23*exp(-19.*d);
        gl_FragColor = vec4(mix(ice, mint, uCare), opacity * light);
      `,
  )
}

export function createFields() {
  const group = new THREE.Group()
  group.name = 'Spatial fields'
  const pilots = patrols.map((_, id) => createPilot(id))
  const uniforms = {
    uTime: { value: 0 },
    uAutonomy: { value: 0 },
    uHover: { value: 0 },
    uCare: { value: 0 },
    uSynthesis: { value: 0 },
    uCraft: { value: patrols.map(() => new THREE.Vector4()) },
    uVelocity: { value: pilots.map((p) => p.velocity) },
    uInspect: { value: 0 },
    uLook: { value: new THREE.Vector3() },
    uOpen: { value: 0 },
    uOrder: { value: 0 },
  }
  function add(Type, geometry, vertex, fragment, count) {
    const material = new THREE.ShaderMaterial({
      uniforms,
      vertexShader: header + vertex,
      fragmentShader: header + fragment + output,
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      forceSinglePass: true,
    })
    const object = new Type(geometry, material, count)
    object.frustumCulled = false
    object.renderOrder = 10 + group.children.length
    group.add(object)
    return object
  }
  const maintenance = addSurvey(add)
  const moveDoor = createBerth(group, add)
  const craft = addCraft(add)
  const halos = addHalo(add)
  const beams = addInspection(add)
  const trails = addTrails(add)
  const synthesis = addTopology(add)
  const paths = addCurrents(add)
  const motes = addMotes(add)

  let lastTime = 0,
    deployed = false,
    fadeUntil = -1
  function update(t, syn, care, autonomy, hover, overview = 0, order = 0) {
    // Integrate speed to keep the formation continuous as permission changes.
    const dt = Math.max(0, t - lastTime)
    uniforms.uTime.value += dt * (0.53 + 0.86 * autonomy)
    lastTime = t
    uniforms.uAutonomy.value = autonomy
    uniforms.uHover.value = hover
    uniforms.uCare.value = care
    uniforms.uOrder.value = order
    const swarm = Math.max(care, overview) > 0.11
    const count = fleetSize(autonomy)
    if (deployed && !swarm) fadeUntil = t + 4.99
    let open = false
    for (const [id, pilot] of pilots.entries()) {
      const active = pilot.advance(
        dt,
        swarm && id < count,
        !deployed,
        autonomy,
        uniforms.uCraft.value[id],
      )
      open ||= active
      if (swarm || t < fadeUntil) trails.trace(id, t, pilot.pos, autonomy)
    }
    deployed = swarm
    const lift = (uniforms.uOpen.value = THREE.MathUtils.clamp(
      uniforms.uOpen.value + (open ? dt : -dt) / 0.48,
      0,
      1,
    ))
    moveDoor(lift)
    craft.visible = halos.visible = trails.mesh.visible = swarm || t < fadeUntil
    const lead = uniforms.uCraft.value[0]
    const scan =
      THREE.MathUtils.smoothstep(lead.w, 0.78, 1) *
      care *
      THREE.MathUtils.smoothstep(lead.x, 1.84, 2.12)
    uniforms.uInspect.value = scan
    uniforms.uLook.value.set(3.29, lead.y + 0.33 * Math.sin(t * 2.12), -1.62)
    for (const beam of beams) beam.visible = scan > 0.002
    uniforms.uSynthesis.value = syn
    for (const object of maintenance) object.visible = care > 0.002
    for (const object of synthesis) object.visible = syn > 0.002
    paths.visible = autonomy > 0.36
    motes.geometry.setDrawRange(0, care > 0.002 ? 1350 : 630)
    return !swarm && lift === 0 && uniforms.uCraft.value.every((p) => p.w === 0)
  }
  update(0, 0, 0, 0, 0)
  return { group, update }
}
