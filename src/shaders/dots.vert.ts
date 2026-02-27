export const dotsVertexShader = /* glsl */ `
  uniform float uTime;
  uniform float uWaveFrequency;
  uniform float uWaveSpeed;
  uniform float uPointSize;

  attribute float aPhase;

  varying float vBrightness;

  void main() {
    vec3 dir = normalize(position);

    // dir.y: +1 at north pole, -1 at south pole
    // Subtract time so the bright band travels north → south
    float wave = sin(dir.y * uWaveFrequency + uTime * uWaveSpeed + aPhase * 0.15);

    // Remap -1..1 to 0.2..1.0
    vBrightness = 0.2 + 0.8 * (wave * 0.5 + 0.5);

    vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
    gl_Position = projectionMatrix * mvPosition;

    gl_PointSize = uPointSize * (100.0 / -mvPosition.z);
    gl_PointSize *= 0.85 + 0.15 * vBrightness;
  }
`;
