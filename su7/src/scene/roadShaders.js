export const roadVertex = /* glsl */ `
  #include <fog_pars_vertex>
  varying vec2 road;

  void main() {
    vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
    // Lateral offset and forward distance, in the same metres as the car.
    road = (modelMatrix * vec4(position, 1.0)).xz * vec2(1., -1.);
    gl_Position = projectionMatrix * mvPosition;
    #include <fog_vertex>
  }
`

export const roadFragment = /* glsl */ `
  #include <fog_pars_fragment>
  varying vec2 road;
  uniform float travel, elapsed, night, warning, fade;
  uniform vec2 trafficXZ[4];

  // Use projected pixel width to avoid flickering lines near the horizon.
  float strip(float d, float halfWidth, float aa) {
    return 1.0 - smoothstep(halfWidth - aa, halfWidth + aa, abs(d));
  }

  void main() {
    float x = abs(road.x);
    float z = road.y;
    float dx = clamp(fwidth(road.x) * 0.6, 0.002, 0.16);
    float dz = clamp(fwidth(z) * 0.6, 0.01, 2.0);
    float side = smoothstep(5.65, 7.25, x);
    float depth = smoothstep(20., 85., z);
    float paint = 1.0 - smoothstep(20., 75., z);
    vec3 c = mix(vec3(.048,.091,.15), vec3(.02,.031,.059), side);
    c += vec3(.018,.041,.070) * depth;
    c += .012 * exp(-1.6 * abs(x - 1.13));

    // 3.2 m paint marks on a 9 m repeat. Travel grows as the car moves forward.
    float along = mod(z + travel, 9.);
    float dash = strip(along - 4.5, 1.6, dz);
    float divider = strip(x - 1.875, .062, dx) * dash;
    float shoulder = strip(x - 5.625, .057, dx);
    float rail = strip(x - 6.07, .027, dx);
    float stud = strip(x - 6.07, .065, dx) * strip(along - 4.5, .3, dz);
    c += paint * (vec3(.53,.60,.66) * (divider + .62 * shoulder)
       + vec3(.36,.56,.74) * (.35 * rail + .83 * stud));
    c += vec3(.025,.052,.085) * exp(-1.8 * abs(x - 6.07));

    // Two overlapping headlight cones emerge from the front of the SU7.
    float headlight = smoothstep(1.8, 4., z) * (1. - smoothstep(5., 30., z));
    float beam = (x - .8) / max(.4, .22 * z);
    c = mix(c, c * vec3(.49,.45,.42), night);
    c += mix(vec3(.039,.14,.18), vec3(.09,.12,.15), night)
      * headlight * exp(-beam * beam) * (.43 + night);

    float pulse = .5 + .5 * sin(6.28 * elapsed);
    // The road is authored in sRGB. Keep the more muted guide at night.
    vec3 ice = mix(vec3(0.,184.,255.) / 255., vec3(.15,.73,1.), night);
    vec3 rim = mix(vec3(92.,225.,255.) / 255., vec3(.37,.86,1.), night);
    ice = mix(ice, vec3(.95,.19,.08), warning);
    rim = mix(rim, vec3(1.,.62,.07), warning);
    float route = smoothstep(.1, 3., z) * (1. - smoothstep(21., 36., z));
    route *= mix(1., 1. - smoothstep(10., 11.85, z), warning);
    float edge = abs(x - 1.28);
    float carpet = .24 + .34 * pow(min(x / 1.28, 1.), 3.);
    float intensity = mix(1. - .32 * night, .74 + .53 * pulse, warning);
    c += route * intensity * (
      ice * (strip(x, 1.28, dx) * carpet + .27 * exp(-4. * edge))
      + rim * .68 * strip(edge, .028, dx)
    );

    // Soft forward-running chevrons with the same vanishing point as the lanes.
    float ahead = z + x * .79;
    float arrow = strip(mod(ahead - elapsed * 2.2, 3.25) - 1.625, .21, dz);
    float arrows = arrow * strip(x, .58, dx) * smoothstep(4., 8., z)
                       * (1. - smoothstep(9., 15., z));
    c += rim * arrows * .57 * route * (1. - warning);
    c += warning * intensity * vec3(.66,.19,.045)
       * exp(-.22 * (z - 11.6) * (z - 11.6) - .37 * x*x);

    vec2 shadow = max(vec2(x, abs(z)) - vec2(.63, 1.7), 0.) / vec2(.66, .79);
    c *= 1. - .94 * exp(-dot(shadow, shadow));
    c += vec3(.18, .008, .012) * exp(-2. * x*x - 3.9 * (z+2.5)*(z+2.5));
    for (int i = 0; i < 4; i++) {
      vec2 car = (road - trafficXZ[i]) / vec2(1.1, 2.45);
      c *= 1. - .62 * exp(-dot(car, car));
    }

    float alpha = smoothstep(-18., -6., z) * (1. - smoothstep(7., 13., x))
                * (1. - smoothstep(25., 78., z));
    gl_FragColor = sRGBTransferEOTF(vec4(c, fade * alpha));
    #include <colorspace_fragment>
    #include <fog_fragment>
  }
`
