// Selected country border vertex shader — elevates borders above globe surface
export const selectedBorderVertexShader = /* glsl */ `
  attribute float aSegmentProgress;

  uniform float uTime;
  uniform float uElevation;

  varying float vProgress;
  varying float vFresnel;

  void main() {
    vProgress = aSegmentProgress;

    // Push position outward along normal direction for elevation
    vec3 elevated = position;
    vec3 dir = normalize(position);
    elevated += dir * uElevation;

    vec4 worldPos = modelMatrix * vec4(elevated, 1.0);
    vec3 viewDir = normalize(cameraPosition - worldPos.xyz);
    vFresnel = 1.0 - max(dot(viewDir, dir), 0.0);

    gl_Position = projectionMatrix * viewMatrix * worldPos;
  }
`;
