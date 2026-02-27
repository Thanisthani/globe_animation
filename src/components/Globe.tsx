import { useRef, useMemo } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { globeVertexShader } from "../shaders/globe.vert.ts";
import { globeFragmentShader } from "../shaders/globe.frag.ts";

interface GlobeProps {
  radius?: number;
}

export default function Globe({ radius = 1 }: GlobeProps) {
  const meshRef = useRef<THREE.Mesh>(null);
  const materialRef = useRef<THREE.ShaderMaterial>(null);

  const uniforms = useMemo(
    () => ({
      uBaseColor: { value: new THREE.Color("#080808") },
      uRimIntensity: { value: 1.0 },
    }),
    [],
  );

  useFrame(() => {
    if (meshRef.current) {
      meshRef.current.rotation.y += 0.0004;
    }
  });

  return (
    <mesh ref={meshRef}>
      <sphereGeometry args={[radius, 128, 64]} />
      <shaderMaterial
        ref={materialRef}
        vertexShader={globeVertexShader}
        fragmentShader={globeFragmentShader}
        uniforms={uniforms}
      />
    </mesh>
  );
}
