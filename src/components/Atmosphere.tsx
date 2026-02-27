import { useRef, useMemo } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { atmosphereVertexShader } from "../shaders/atmosphere.vert.ts";
import { atmosphereFragmentShader } from "../shaders/atmosphere.frag.ts";

interface AtmosphereProps {
  radius?: number;
  scale?: number;
}

export default function Atmosphere({ radius = 1, scale = 1.12 }: AtmosphereProps) {
  const meshRef = useRef<THREE.Mesh>(null);
  const uniforms = useMemo(
    () => ({
      uColor: { value: new THREE.Color("#555555") },
      uIntensity: { value: 0.5 },
      uPower: { value: 3.5 },
    }),
    [],
  );

  useFrame(() => {
    if (meshRef.current) meshRef.current.rotation.y += 0.0004;
  });

  return (
    <mesh ref={meshRef} scale={scale}>
      <sphereGeometry args={[radius, 64, 32]} />
      <shaderMaterial
        vertexShader={atmosphereVertexShader}
        fragmentShader={atmosphereFragmentShader}
        uniforms={uniforms}
        transparent
        side={THREE.BackSide}
        blending={THREE.AdditiveBlending}
        depthWrite={false}
      />
    </mesh>
  );
}
