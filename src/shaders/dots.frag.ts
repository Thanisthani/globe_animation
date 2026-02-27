export const dotsFragmentShader = /* glsl */ `
  uniform vec3 uBaseColor;
  uniform vec3 uHighColor;
  uniform float uOpacity;

  varying float vBrightness;

  void main() {
    // Hard circle from point coord — sharp edge with 1px anti-alias
    vec2 center = gl_PointCoord - vec2(0.5);
    float dist = length(center);
    float edge = smoothstep(0.5, 0.45, dist);
    if (edge < 0.01) discard;

    vec3 color = mix(uBaseColor, uHighColor, vBrightness);
    float alpha = uOpacity * (0.3 + 0.7 * vBrightness) * edge;

    gl_FragColor = vec4(color * vBrightness, alpha);
  }
`;
