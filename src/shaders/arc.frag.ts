// Arc Fragment Shader - colored data arcs with glow
export const arcFragmentShader = /* glsl */ `
  uniform vec3 uColor;
  uniform float uOpacity;

  varying float vProgress;
  varying float vAlpha;

  void main() {
    // Color gradient along the arc - shift hue slightly from start to end
    vec3 startColor = uColor;
    vec3 endColor = uColor * vec3(0.7, 1.2, 1.4);
    vec3 color = mix(startColor, endColor, vProgress);

    float finalAlpha = vAlpha * uOpacity;

    // Discard nearly invisible fragments for performance
    if (finalAlpha < 0.01) discard;

    gl_FragColor = vec4(color, finalAlpha);
  }
`;
