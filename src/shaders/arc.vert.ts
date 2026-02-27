// Arc Vertex Shader - animated data connection arcs
export const arcVertexShader = /* glsl */ `
  attribute float aProgress;

  uniform float uTime;
  uniform float uSpeed;
  uniform float uDashLength;
  uniform float uGapLength;

  varying float vProgress;
  varying float vAlpha;

  void main() {
    vProgress = aProgress;

    // Animated dash pattern using time
    float animatedOffset = fract(uTime * uSpeed);
    float dashPattern = fract((aProgress - animatedOffset) / (uDashLength + uGapLength));
    float dashAlpha = smoothstep(0.0, 0.1, dashPattern) * smoothstep(1.0, 0.5, dashPattern);

    // Fade at endpoints for smooth appearance
    float endFade = smoothstep(0.0, 0.08, aProgress) * smoothstep(1.0, 0.92, aProgress);

    // Traveling head glow
    float head = fract(uTime * uSpeed * 0.5);
    float headGlow = exp(-30.0 * pow(aProgress - head, 2.0));

    vAlpha = max(dashAlpha * 0.6, headGlow) * endFade;

    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    gl_PointSize = mix(1.5, 4.0, headGlow);
  }
`;
