// Border fragment shader — supports both solid (hover) and gradient (selected) modes
export const selectedBorderFragmentShader = /* glsl */ `
  uniform float uTime;
  uniform float uOpacity;
  uniform float uGradientMix;  // 0.0 = solid color1, 1.0 = animated gradient
  uniform vec3 uColor1;  // white (base / hover color)
  uniform vec3 uColor2;  // orange
  uniform vec3 uColor3;  // yellow

  varying float vProgress;
  varying float vFresnel;

  void main() {
    // Animated color cycling along the border
    float wave = fract(vProgress * 2.0 - uTime * 0.3);

    // Three-color gradient: white → orange → yellow → white
    vec3 gradientColor;
    if (wave < 0.33) {
      gradientColor = mix(uColor1, uColor2, wave / 0.33);
    } else if (wave < 0.66) {
      gradientColor = mix(uColor2, uColor3, (wave - 0.33) / 0.33);
    } else {
      gradientColor = mix(uColor3, uColor1, (wave - 0.66) / 0.34);
    }

    // Blend between solid color (hover) and gradient (selected)
    vec3 color = mix(uColor1, gradientColor, uGradientMix);

    // Brightness pulse (only when gradient is active)
    float pulse = 0.85 + sin(uTime * 2.0 + vProgress * 6.2831) * 0.15;
    float activePulse = mix(1.0, pulse, uGradientMix);
    color *= activePulse;

    // Edge glow boost
    float edgeGlow = 1.0 + vFresnel * 0.3;
    color *= edgeGlow;

    float alpha = uOpacity * activePulse;

    gl_FragColor = vec4(color, alpha);
  }
`;
