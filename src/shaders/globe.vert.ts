// Simplified dark globe vertex shader
export const globeVertexShader = /* glsl */ `
  varying vec3 vNormal;
  varying float vFresnel;

  void main() {
    vNormal = normalize(normalMatrix * normal);
    vec4 worldPos = modelMatrix * vec4(position, 1.0);
    vec3 viewDir = normalize(cameraPosition - worldPos.xyz);
    vec3 worldNormal = normalize((modelMatrix * vec4(normal, 0.0)).xyz);
    vFresnel = 1.0 - max(dot(viewDir, worldNormal), 0.0);
    vFresnel = pow(vFresnel, 4.0);
    gl_Position = projectionMatrix * viewMatrix * worldPos;
  }
`;
