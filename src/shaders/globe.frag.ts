// Simplified dark globe fragment shader
export const globeFragmentShader = /* glsl */ `
  uniform vec3 uBaseColor;
  uniform float uRimIntensity;

  varying vec3 vNormal;
  varying float vFresnel;

  void main() {
    vec3 color = uBaseColor;
    // Very subtle gray rim glow
    color += vec3(0.12, 0.12, 0.14) * vFresnel * uRimIntensity;
    gl_FragColor = vec4(color, 1.0);
  }
`;
