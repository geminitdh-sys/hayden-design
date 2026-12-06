export const headRotation = /* glsl */ `
  mat3 rotX(float a) {
    float s = sin(a), c = cos(a);
    return mat3(1., 0., 0., 0., c, s, 0., -s, c);
  }
  mat3 rotY(float a) {
    float s = sin(a), c = cos(a);
    return mat3(c, 0., -s, 0., 1., 0., s, 0., c);
  }
  mat3 headTurn(vec3 p, vec2 headAngle) {
    float head = smoothstep(-1.3, -.6, p.y);
    return rotY(headAngle.x * (.25 + .75 * head)) * rotX(headAngle.y * head);
  }
`;

export const portraitVertexShader = /* glsl */ `
  attribute float aRand;
  attribute float aPart;
  attribute vec2 aShade;
  attribute float aFrameAccent;
  uniform float uTime;
  uniform float uAssemble;
  uniform float uSize;
  uniform float uGlint;
  uniform float uShine;
  uniform vec2 uHead;
  uniform vec3 uLight;
  uniform vec3 uRingCenter;
  uniform float uRingRadius;
  uniform float uModelScale;
  uniform float uModelYOffset;
  uniform float uVisorYOffset;
  uniform float uVisorWidth;
  varying float vBrightness;
  varying float vAlpha;
  varying float vGlint;
  varying float vShine;
  varying float vLens;
  varying float vFrame;
  varying float vFrameAccent;
  varying float vVisorSignal;

  ${headRotation}
  void main() {
    mat3 turn = headTurn(position, uHead);
    vec3 pivot = vec3(0., -1., 0.);
    vec3 home = turn * (position - pivot) + pivot;
    vec3 n = normalize(turn * normal);
    vec3 breathing = home + n * sin(uTime * 1.4 + aRand * 60.) * .002;

    float r2 = fract(sin(aRand * 91.7) * 43758.5453);
    float t = clamp((uAssemble - aRand * .45) / .55, 0., 1.);
    float e = t < .5 ? 4. * t * t * t : 1. - pow(-2. * t + 2., 3.) / 2.;
    float angle = 1.57079632679 - aRand * 6.28318530718;
    float radius = uRingRadius * (1. + (r2 - .5) * .06);
    vec3 start = uRingCenter + vec3(cos(angle), sin(angle), 0.) * radius;
    vec3 p = mix(start, breathing, e);
    p += vec3(sin(aRand * 40. + uTime * .3), cos(aRand * 31.), .9 + r2 * 1.4)
       * sin(e * 3.14159265359) * .45;

    vec3 toLight = uLight - p;
    float lit = max(dot(n, normalize(toLight)), 0.) / (1. + dot(toLight, toLight) * .32);
    float key = max(dot(n, normalize(vec3(-.5, .6, .7))), 0.);
    float facing = normalize(normalMatrix * n).z;
    float rim = pow(max(0., 1. - abs(facing)), 2.4);
    vFrame = 1. - step(.25, abs(aPart - 3.));
    vLens = 1. - step(.25, abs(aPart - 4.));
    float visor = max(vFrame, vLens);
    vFrameAccent = clamp(aFrameAccent, 0., 1.) * (1. - visor);
    float b = .11 + key * .22 + lit * 1.5 + rim * .95;
    b *= mix(.55, 1., smoothstep(-.3, .25, facing));
    b *= 1. + aShade.x * .7;
    b += aShade.y * (.26 + key * .3);
    b *= mix(1., .78, visor);
    b *= mix(1., .7, vLens);
    b *= .7 + r2 * .5;

    // The light filament and two soft eye accents live on the existing lens.
    // Calculate in unturned model space so they remain attached to the visor.
    vec3 modelPosition = (position - vec3(0., uModelYOffset, 0.)) / max(uModelScale, .001);
    float lensX = modelPosition.x / max(uVisorWidth, .001);
    float lensY = modelPosition.y - (.33 + uVisorYOffset);
    float wave = sin(lensX * 4.8 + uTime * .65) * .006
               + sin(lensX * 8.1 - uTime * .3) * .002;
    float filament = exp(-pow((lensY - wave) / .0045, 2.))
                   * (1. - smoothstep(.78, 1., abs(lensX)));
    vec2 leftEye = vec2((lensX + .57) / .15, lensY / .015);
    vec2 rightEye = vec2((lensX - .57) / .15, lensY / .015);
    float eyeGlow = exp(-dot(leftEye, leftEye)) + exp(-dot(rightEye, rightEye));
    vVisorSignal = vLens * (filament * .60 + eyeGlow * .90);
    b += vVisorSignal;

    vGlint = visor * (1. - smoothstep(0., .09, abs(position.x - uGlint)));
    b += vGlint * 1.2;
    float band = home.y - home.x * .5 - uShine;
    vShine = exp(-band * band * 4.);
    b += vShine * .65;
    b += .12 * vFrameAccent;
    vBrightness = b;
    vAlpha = mix(.75, 1., e) * mix(1., .34 + vVisorSignal * .30, vLens);

    vec4 view = modelViewMatrix * vec4(p, 1.);
    gl_Position = projectionMatrix * view;
    float size = .62 + r2 * r2 * .62;
    size *= mix(1., 1.25, vFrame);
    size *= 1. + vVisorSignal * .45;
    gl_PointSize = uSize * size * (1. + vShine * .18) / max(.1, -view.z);
  }
`;

export const portraitFragmentShader = /* glsl */ `
  uniform vec3 uInk;
  uniform vec3 uBlue;
  uniform vec3 uCream;
  varying float vBrightness;
  varying float vAlpha;
  varying float vGlint;
  varying float vShine;
  varying float vLens;
  varying float vFrame;
  varying float vFrameAccent;
  varying float vVisorSignal;
  void main() {
    float r = length(gl_PointCoord - .5);
    if (r > .5) discard;
    float alpha = exp(-16. * r * r) * vAlpha;
    vec3 ink = mix(uInk, uCream, vShine * .6);
    // Keep the generated visor styling independent from the original frame accent.
    ink = mix(ink, uBlue, max(vFrame, vLens * .85));
    ink += uBlue * vVisorSignal * .35;
    ink = mix(ink, uBlue, .70 * vFrameAccent);
    gl_FragColor = vec4(ink * vBrightness, alpha);
  }
`;

export const lightVertexShader = /* glsl */ `
  uniform float uDpr;
  uniform float uOn;
  uniform float uFocus;
  void main() {
    vec4 view = modelViewMatrix * vec4(position, 1.);
    gl_Position = projectionMatrix * view;
    gl_PointSize = max(0., 240. * uDpr * uOn * uFocus / max(.1, -view.z));
  }
`;

export const lightFragmentShader = /* glsl */ `
  uniform float uOn;
  void main() {
    float r = length(gl_PointCoord - .5) * 2.;
    if (r > 1.) discard;
    float core = 1. - smoothstep(.08, .14, r);
    float glow = exp(-4. * r) * .45 + exp(-12. * r) * .7;
    gl_FragColor = vec4(vec3(1.), (core + glow) * uOn);
  }
`;

export const dustVertexShader = /* glsl */ `
  attribute float aRand;
  uniform float uTime;
  uniform float uDpr;
  uniform float uOn;
  varying float vBrightness;
  void main() {
    vec3 p = position;
    p.y = mod(p.y + 6. + uTime * (.03 + aRand * .05), 12.) - 6.;
    p.x += sin(uTime * .2 + aRand * 40.) * .15;
    vec4 view = modelViewMatrix * vec4(p, 1.);
    gl_Position = projectionMatrix * view;
    gl_PointSize = 13. * uDpr * (.5 + aRand) / max(.1, -view.z);
    vBrightness = (.035 + aRand * .065) * uOn;
  }
`;

export const dustFragmentShader = /* glsl */ `
  uniform vec3 uInk;
  varying float vBrightness;
  void main() {
    float r = length(gl_PointCoord - .5);
    if (r > .5) discard;
    gl_FragColor = vec4(uInk * vBrightness, exp(-16. * r * r));
  }
`;
