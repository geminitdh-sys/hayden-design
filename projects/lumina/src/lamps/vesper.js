import { BufferGeometry, CatmullRomCurve3, Float32BufferAttribute, Group, Mesh, Vector3 } from 'three'

// A family of asymmetric, tilted sections. The waist rolls away from the
// viewer and the two mouths turn in opposite directions as they open.
// cx, y, cz, radiusX, radiusZ, slopeX, slopeZ, saddle, light leakage
const sections = [
  [-.044,.000, .01, .002, .002, 0, 0, 0, 0],
  [-.044,.000, .01, .50, .45, 0, 0, 0, 0],
  [-.044,.000, .01, .710, .60, 0, 0, 0, 0],
  [-.044,.014, .01, .777, .65, -.003, 0, 0, 0],
  [-.044,.055, .01, .840, .71, -.013, 0, 0, 0],
  [-.044,.162, .01, .914, .773, -.056, -.009, .002, 0],
  [-.044,.373, .02, .988, .83, -.165, -.041, .010, 0],
  [-.043,.598, .03, 1.008,.869, -.290, -.076, .019, 0],
  [-.042,.725, .04, .993, .881, -.364, -.094, .029, 0],
  [-.042,.769, .04, .978, .877, -.383, -.099, .034, .003],
  [-.042,.782, .04, .966, .862, -.389, -.100, .034, .085],
  [-.042,.787, .037,.946, .832, -.391, -.101, .034, .22],
  [-.056,.803, .017,.854, .747, -.388, -.096, .032, .46],
  [-.080,.871,-.04, .674, .608, -.369, -.061, .029, .55],
  [-.107,1.010,-.11, .486, .454, -.310, -.028, .022, .35],
  [-.125,1.214,-.18, .351, .343, -.227, -.004, .016, .138],
  [-.073,1.458,-.21, .267, .289, -.156, .023, .008, .073],
  [ .052,1.702,-.23, .228, .256, -.101, .019, 0, .10],
  [ .144,1.924,-.21,.243, .282, -.075,-.012,-.009, .235],
  [ .159,2.112,-.17,.324, .371, -.086,-.019,-.020, .49],
  [ .127,2.274,-.11,.464, .516, -.114, .006,-.034, .83],
  [ .082,2.394,-.055,.674,.691, -.156, .058,-.048, 1.06],
  [ .052,2.454,-.01,.880, .827, -.201,.105,-.060, .81],
  [ .039,2.471, 0, .984, .897, -.221,.135,-.065, .51],
  [ .035,2.471, 0,1.022, .928, -.228,.146,-.067, .35],
  [ .035,2.472, 0,1.041, .946, -.23, .15,-.067, .10],
  [ .035,2.486, 0,1.052, .957, -.23, .15,-.067, .016],
  [ .035,2.527, 0,1.049, .953, -.223,.146,-.065, .005],
  [ .028,2.664, 0,1.012, .911, -.204,.124,-.052, .001],
  [ .013,2.861, 0, .923, .832, -.172,.091,-.038, 0],
  [-.011,3.060, 0, .770, .692, -.13, .062,-.021, 0],
  [-.048,3.211, 0, .585, .518, -.073,.039,-.011, 0],
  [-.08,3.310, 0, .375, .334, -.035, .018,-.004, 0],
  [-.106,3.355,0, .19,  .169, -.01, .008,0, 0],
  [-.125,3.366,0, .076, .068, -.002,.002,0, 0],
  [-.132,3.368,0, .001, .001, 0, 0,0, 0]
]

function loft() {
  const segments = 160, steps = 5, rows = (sections.length - 1) * steps, stride = rows + 1
  const pos = [], uv = [], leak = [], indices = []
  for (let i = 0; i <= segments; i++) {
    const phi = 2 * Math.PI * i / segments, c = Math.cos(phi), s = Math.sin(phi)
    const rings = sections.map(([x, y, z, rx, rz, dx, dz, warp]) =>
      new Vector3(x + c * rx + warp * s * 1.7,
        y + dx * c + dz * s + warp * Math.sin(2 * phi), z + s * rz))
    const curve = new CatmullRomCurve3(rings, false, 'centripetal')
    let v = 0
    const p = new Vector3(), prev = rings[0].clone()
    for (let j = 0; j <= rows; j++) {
      curve.getPoint(j / rows, p)
      v += p.distanceTo(prev)
      prev.copy(p)
      const k = Math.min(sections.length - 2, Math.floor(j / steps))
      const t = j / steps - k
      let flux = sections[k][8] * (1-t) + sections[k+1][8] * t
      // Grazing light rolls off as the two lips turn away from each other.
      flux *= 1 + .32 * c * Math.tanh((p.y - 1.61) * 2.9) - .17 * s
      p.y = Math.max(0,p.y)
      pos.push(p.x, p.y, p.z)
      uv.push(i / segments * 3, v * .55)
      leak.push(flux)
      if (i < segments && j < rows) {
        const a = i * stride + j, b = a + stride
        indices.push(a, a + 1, b, a + 1, b + 1, b)
      }
    }
  }
  for (let i = 1; i < segments - 1; i++) {
    indices.push(0, i * stride, (i + 1) * stride,
      rows, (i + 1) * stride + rows, i * stride + rows)
  }
  const g = new BufferGeometry()
  g.setAttribute('position', new Float32BufferAttribute(pos, 3))
  g.setAttribute('leak', new Float32BufferAttribute(leak, 1))
  g.setAttribute('uv', new Float32BufferAttribute(uv, 2))
  g.setIndex(indices)
  g.computeVertexNormals()
  const n = g.getAttribute('normal')
  for (let j = 0; j <= rows; j++) {
    const end = segments * stride + j
    const smooth = new Vector3().fromBufferAttribute(n, j)
      .add(new Vector3().fromBufferAttribute(n, end)).normalize()
    smooth.toArray(n.array, j * 3)
    smooth.toArray(n.array, end * 3)
  }
  return g
}

export function createVesper(kit) {
  const lamp = new Group()
  const ceramic = kit.glow(kit.surface('porcelain', {
    color: 0xdbcab4, roughness: .81, bumpScale: .34, sheen: .075, sheenRoughness: .86
  }))
  // The polished opal lining joins the matte body continuously at the lips.
  // Local thickness controls scattered light without a full refraction pass.
  ceramic.onBeforeCompile = shader => {
    shader.vertexShader = 'attribute float leak; varying vec2 vBody;\n' + shader.vertexShader
      .replace('#include <begin_vertex>', '#include <begin_vertex>\n vBody = vec2(leak, position.y);')
    shader.fragmentShader = 'varying vec2 vBody;\n' + shader.fragmentShader
      .replace('#include <emissivemap_fragment>', `
        float opal = smoothstep(.04,.16,vBody.x);
        roughnessFactor = mix(roughnessFactor, .44, opal);
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.79,.735,.65), opal);
        float grain = texture2D(bumpMap, vBumpMapUv).r - .5;
        float flux = vBody.x * (1. + .16 * grain);
        float warm = max(totalEmissiveRadiance.r - totalEmissiveRadiance.b,0.);
        vec3 amber = mix(vec3(1.),vec3(1.08,.70,.47), min(1.,warm));
        totalEmissiveRadiance *= flux * mix(amber, vec3(1.), smoothstep(.15,1.4,flux));
        diffuseColor.rgb *= (.58 + .42 * smoothstep(0., .22, vBody.y)) * (1. + .19 * grain);
      `)
  }
  lamp.add(new Mesh(loft(), ceramic))
  lamp.add(kit.light(-.40, 2.14, .22, .40, 2.3), kit.light(.39, 1.0, .25, .33, 1.8))
  return lamp
}
