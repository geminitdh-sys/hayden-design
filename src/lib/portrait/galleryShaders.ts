export const galleryVertexShader = /* glsl */`
  varying vec2 vUv;
  varying vec3 vWorld;
  varying vec4 vClip;

  void main() {
    vUv = uv;
    vec4 world = modelMatrix * vec4(position, 1.0);
    vWorld = world.xyz;
    gl_Position = projectionMatrix * viewMatrix * world;
    vClip = gl_Position;
  }
`;

export const galleryFragmentShader = /* glsl */`
  uniform sampler2D uMap;
  uniform vec3 uLight;
  uniform vec3 uBorder;
  uniform vec3 uGreen;
  uniform float uImageAspect;
  uniform float uCardAspect;
  uniform float uHover;
  uniform float uOpacity;
  uniform vec4 uTextExclusions[2];
  varying vec2 vUv;
  varying vec3 vWorld;
  varying vec4 vClip;

  float roundedRect(vec2 point, vec2 halfSize, float radius) {
    vec2 corner = abs(point) - halfSize + radius;
    return length(max(corner, 0.0)) + min(max(corner.x, corner.y), 0.0) - radius;
  }

  void main() {
    vec2 local = (vUv - 0.5) * vec2(uCardAspect, 1.0);
    float distanceToEdge = roundedRect(local, vec2(uCardAspect, 1.0) * 0.5 - 0.014, 0.032);
    float pixel = max(fwidth(distanceToEdge), 0.0001);
    float aa = pixel * 0.75;
    float shape = 1.0 - smoothstep(-aa, aa, distanceToEdge);
    float inside = 1.0 - smoothstep(-pixel * 1.1 - aa, -pixel * 1.1 + aa, distanceToEdge);
    float outline = clamp(shape - inside, 0.0, 1.0);
    float halo = exp(-max(distanceToEdge, 0.0) / 0.010) * (1.0 - shape) * uHover * 0.12;
    // Preserve the original left/right editorial labels without moving them or the wall.
    // A feathered local veil lets the gallery stay present rather than cutting hard holes.
    vec2 ndc = vClip.xy / vClip.w;
    float textVeil = 1.0;
    for (int i = 0; i < 2; i++) {
      vec4 region = uTextExclusions[i];
      if (region.z > 0.0 && region.w > 0.0) {
        float radius = min(0.025, min(region.z, region.w) * 0.4);
        float distanceToText = roundedRect(ndc - region.xy, region.zw, radius);
        textVeil *= mix(0.02, 1.0, smoothstep(-0.03, 0.045, distanceToText));
      }
    }
    float alpha = (shape + halo) * uOpacity * textVeil;
    if (alpha < 0.002) discard;

    // A cover crop keeps the same card shape for portraits, landscape images and Canvas placeholders.
    vec2 coverUv = vUv;
    if (uImageAspect > uCardAspect) {
      coverUv.x = (coverUv.x - 0.5) * uCardAspect / uImageAspect + 0.5;
    } else {
      coverUv.y = (coverUv.y - 0.5) * uImageAspect / uCardAspect + 0.5;
    }
    vec3 source = texture2D(uMap, coverUv).rgb;
    float luminance = dot(source, vec3(0.2126, 0.7152, 0.0722));
    vec3 ink = mix(vec3(luminance), source, mix(0.82, 1.0, uHover));
    ink *= mix(0.58, 1.0, uHover);
    vec3 lightDelta = uLight - vWorld;
    float illumination = 1.0 / (1.0 + dot(lightDelta, lightDelta) * 0.22);
    ink += uBorder * illumination * 0.014;
    vec3 borderColor = mix(uBorder, uGreen, uHover);
    ink = mix(ink, borderColor, outline * mix(0.14, 0.9, uHover));
    ink = mix(ink, uGreen * 0.5, halo);
    gl_FragColor = vec4(ink, alpha);
    #include <colorspace_fragment>
  }
`;
