// Atmosphere Fragment Shader - Fresnel-based outer glow
export const atmosphereFragmentShader = /* glsl */ `
  uniform vec3 uColor;
  uniform float uIntensity;
  uniform float uPower;

  varying vec3 vNormal;
  varying vec3 vWorldPosition;

  void main() {
    vec3 viewDir = normalize(cameraPosition - vWorldPosition);
    float fresnel = 1.0 - max(dot(viewDir, vNormal), 0.0);
    fresnel = pow(fresnel, uPower);

    float alpha = fresnel * uIntensity;

    // Soft falloff on edges
    alpha *= smoothstep(0.0, 0.4, fresnel);

    gl_FragColor = vec4(uColor, alpha);
  }
`;
