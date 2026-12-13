import { MeshPhysicalMaterial, ShaderChunk, Vector2 } from 'three'
import { makeEtching } from './etching.js'

// Keep Three's physical BRDF, IOR, dispersion and screen-space transmission.
// Perform the in-glass light pass before tone mapping, in linear colour.
const functions = /* glsl */ `
  varying vec3 vOptic;
  uniform vec2 uGaze;
  uniform sampler2D uEtching;
  uniform float uTime, uFocus, uScan, uNight;

  float shine(float x, float radius) {
    float d = x / radius;
    return exp(-d*d);
  }
  float hairline(float distance, float width, float aa) {
    return 1. - smoothstep(max(0., width-aa), width+aa, abs(distance));
  }
  float reticle(vec2 p, float r, float aa) {
    float angle = atan(p.y, p.x + .000001);
    float d = length(p);
    float large = abs(sin(2. * angle));
    float marks = smoothstep(.80, 1., cos(48. * angle));
    float rim = hairline(d-r, .0038, aa);
    float arcs = hairline(d-r*1.16, .007, aa) * smoothstep(.70,.78,large);
    float ticks = hairline(d-r*1.34, .009, aa) * marks;
    float center = 1.-smoothstep(.010,.022+aa,d);
    float dots = hairline(d-r*.68,.0025,aa) * step(.36,large);
    float axes = hairline(min(abs(p.x),abs(p.y)),.003,aa)
      * hairline(d-r*1.18,.036,aa);
    return rim+arcs+ticks*.8+dots*.64+center*1.7+axes;
  }

  // Two bundles of propagating light turn towards the current point of regard.
  vec2 waveguide(vec2 p, float aa) {
    float d = abs(p.x);
    float edge = 3.17 - sign(p.x) * uGaze.x;
    float f = smoothstep(.0, .88, d/edge);
    float mid = p.y + f * (uGaze.y - .08) - .048 * sin(d*4.) * (1.-f);
    // Lift the lower rays over the bridge when looking into a bottom corner.
    mid -= max(0.,mid-vOptic.y-.035) * shine(vOptic.x,.54);
    float pitch = .014 + .064 * smoothstep(.0,1.22,d);
    float line = mid / pitch;
    float along = d - abs(line)*.072;
    float k = 1.-smoothstep(3.8,4.2,abs(line));
    k *= smoothstep(.08,.34,d) * (1. - smoothstep(.84, .96, abs(vOptic.x/3.18)));
    float packet = fract(along * .65 + uTime*.45);
    float spark = smoothstep(.70,.98,packet)*(1.-smoothstep(.975,1.,packet));
    float core = hairline((fract(line+.5)-.5)*pitch,.0038,aa) * k;
    float halo = shine(mid, .13+pitch*1.8) * smoothstep(.0,.36,d);
    return vec2(core*(.30 + uScan*1.6*spark),halo*(.055+.2*uScan*spark));
  }
`

const lightPass = /* glsl */ `
  vec2 p = vOptic.xy - uGaze;
  float a = clamp(uFocus,0.,1.);
  float dist = length(p);
  float live = smoothstep(.14,.87,a);
  float aa = clamp(length(fwidth(vOptic.xy))*.52,.0005,.016);
  float edgeDist = min(vUv.y,1.-vUv.y);
  float edge = 1.-smoothstep(.0,.052,edgeDist);
  float face = smoothstep(.15,.9,vOptic.z) + .42*smoothstep(.15,.9,-vOptic.z);
  float incidence = clamp(dot(normal,geometryViewDir),0.,1.);
  vec3 ice = vec3(.018,.57,1.58);
  vec3 white = vec3(.56,1.52,2.3);

  // Cool absorption at grazing angles. Dark baffles enhance the clear bevels.
  float polish = pow(1.-incidence,2.);
  float fresnelMask = smoothstep(.0,.54,incidence);
  float bevel = max(edge,1.-fresnelMask);
  outgoingLight *= mix(vec3(1.),vec3(.14,.19,.22),min(1., polish*.9 + edge*.31));
  outgoingLight *= 1. - .16 * shine(vOptic.y+.37,.6);
  // The glass perimeter catches alternating softbox and black-flag reflections.
  vec3 reflected = inverseTransformDirection(reflect(-geometryViewDir, normal),viewMatrix);
  float flag = shine(reflected.y+.14,.095) + .55*shine(reflected.y-.45,.06);
  float strip = shine(reflected.y+.04,.027) + shine(reflected.y-.595,.043);
  outgoingLight *= 1. - flag*(.075+.55*bevel);
  outgoingLight += vec3(.67,.78,.88)*(strip*.9+.34*shine(incidence-.32,.049))*bevel;
  outgoingLight += vec3(.37,.39,.41)*shine(edgeDist-.017,.003);
  outgoingLight *= 1.-.42*shine(edgeDist-.011,.003);
  outgoingLight = mix(outgoingLight, min(outgoingLight, vec3(.16,.19,.21)),
    (1.-smoothstep(.02,.22,incidence))*.92);
  float breath = .5+.5*sin(uTime*1.12);
  vec2 etched = texture2D(uEtching,vUv).rg;
  vec2 bezel = texture2D(uEtching,vUv+vec2(.00042,.00142)).rg;
  float ink = dot(etched,vec2(.72,.29));
  float silver = dot(bezel,vec2(.64,.3));
  float clearZone = smoothstep(.04,.39,dist);
  ink *= mix(1.,clearZone,live);
  silver *= mix(1.,clearZone,live);
  float rimLight = .15+.27*breath+.46*a;
  outgoingLight *= 1. - face*ink*(.54+.12*a);
  outgoingLight += face*silver*(vec3(.28,.31,.34)+ice*.24*rimLight)*(1.-uNight*.51);
  float travel = fract(dist*.48 + uTime*.29);
  float pulse = uScan * smoothstep(.85,.996,travel);
  outgoingLight += face*ink*ice*(.016+.04*breath+live*(.08+1.38*pulse));

  float r = .187 + .034*a;
  vec2 guide = waveguide(p, aa);
  float halo = shine(dist-r,.032)*.36 + shine(dist,.30)*.26;
  float lock = reticle(p,r,aa);
  float field = shine(p.x,.66)*shine(p.y,.33);
  float effect = live * face;
  outgoingLight *= 1. - effect*(field*.52+.15*shine(dist-r,.018));
  outgoingLight *= 1. - effect*min(.45,guide.x*.82);
  outgoingLight += effect*(ice*(guide.y+halo)+white*(guide.x+lock*1.62));
  outgoingLight += effect*vec3(.014,.072,.153)*shine(dist,.67);
  // A moving internal caustic follows the focus with a small parallax offset.
  float caustic = shine(p.y+.13*reflected.y,.014)*shine(p.x,.41);
  outgoingLight += effect*(vec3(.26,.54,.79)*caustic+.5*white*shine(dist,.048));
  outgoingLight += ice*(.018+.04*breath+.12*a)*edge*face*.35;
`

export function createGlass(composite) {
  const uniforms = {
    uGaze: { value: new Vector2() },
    uTime: { value: 0 }, uFocus: { value: .72 },
    uScan: { value: 1 }, uNight: { value: 0 },
    uEtching: { value: makeEtching() },
  }
  const material = new MeshPhysicalMaterial({
    color: 0xf3f9fd, transmission: composite ? 0 : .99, ior: 1.51,
    thickness: .223, roughness: .022, dispersion: .37,
    attenuationColor: 0xa6b8c6, attenuationDistance: .88,
    clearcoat: .68, clearcoatRoughness: .045, envMapIntensity: 1.36,
    specularIntensity: 1, metalness: 0,
  })
  material.defines = { ...material.defines, USE_UV: '' }
  // Drive Three's own physical transmission shader with our shared linear
  // scene buffer. Without float targets, use the built-in transmission pass.
  if (composite) {
    material.defines.USE_TRANSMISSION = ''
    Object.assign(uniforms, {
      transmission: { value: .99 },
      transmissionSamplerMap: { value: composite.texture },
      transmissionSamplerSize: { value: composite.size },
      thickness: { value: material.thickness },
      attenuationDistance: { value: material.attenuationDistance },
      attenuationColor: { value: material.attenuationColor },
    })
  }
  material.onBeforeCompile = shader => {
    Object.assign(shader.uniforms, uniforms)
    shader.vertexShader = 'attribute vec3 optical; varying vec3 vOptic;\n' +
      shader.vertexShader.replace('#include <uv_vertex>', '#include <uv_vertex>\nvOptic=optical;')
    // A polished surface uses a sharp, single LOD lookup per dispersion channel.
    const transmission = ShaderChunk.transmission_pars_fragment
      .replace('textureBicubic( transmissionSamplerMap, fragCoord.xy, lod )',
        'textureLod( transmissionSamplerMap, fragCoord.xy, min(.14, lod) )')
    shader.fragmentShader = functions + shader.fragmentShader
      .replace('#include <transmission_pars_fragment>', transmission)
      .replace('#include <transmission_fragment>', ShaderChunk.transmission_fragment
        .replace('material.thickness = thickness;',
          'material.thickness = thickness * (1. + .35*uFocus*shine(length(vOptic.xy-uGaze),.36));'))
      .replace('#include <opaque_fragment>', lightPass + '\n#include <opaque_fragment>\ngl_FragColor.a = 1.;')
  }
  return { material, uniforms }
}
