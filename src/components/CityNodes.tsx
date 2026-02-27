import { useRef, useMemo, useState, useCallback } from "react";
import { useFrame, type ThreeEvent } from "@react-three/fiber";
import * as THREE from "three";
import { type City, CITIES, latLngToVector3, REGION_COLORS } from "../data/globeData.ts";

interface CityNodeProps {
  city: City;
  radius?: number;
  onSelect?: (city: City) => void;
}

function CityNode({ city, radius = 1, onSelect }: CityNodeProps) {
  const groupRef = useRef<THREE.Group>(null);
  const ringRef = useRef<THREE.Mesh>(null);
  const pulseRef = useRef<THREE.Mesh>(null);
  const [hovered, setHovered] = useState(false);

  const position = useMemo((): [number, number, number] => {
    const vec = latLngToVector3(city.lat, city.lng, radius);
    return [vec.x, vec.y, vec.z];
  }, [city.lat, city.lng, radius]);

  const color = useMemo(() => {
    return REGION_COLORS[city.region] || new THREE.Color("#22d3ee");
  }, [city.region]);

  useFrame((state) => {
    if (ringRef.current) {
      ringRef.current.rotation.z += 0.01;
    }
    if (pulseRef.current) {
      const scale = 1 + Math.sin(state.clock.elapsedTime * 2 + city.lat) * 0.3;
      pulseRef.current.scale.setScalar(scale);
      (pulseRef.current.material as THREE.MeshBasicMaterial).opacity = 0.3 - (scale - 1) * 0.3;
    }
  });

  const handlePointerOver = useCallback((e: ThreeEvent<PointerEvent>) => {
    e.stopPropagation();
    setHovered(true);
    document.body.style.cursor = "pointer";
  }, []);

  const handlePointerOut = useCallback(() => {
    setHovered(false);
    document.body.style.cursor = "auto";
  }, []);

  const handleClick = useCallback(
    (e: ThreeEvent<MouseEvent>) => {
      e.stopPropagation();
      if (onSelect) onSelect(city);
    },
    [city, onSelect],
  );

  return (
    <group ref={groupRef} position={position}>
      <mesh
        onPointerOver={handlePointerOver}
        onPointerOut={handlePointerOut}
        onClick={handleClick}
      >
        <sphereGeometry args={[hovered ? 0.015 : 0.01, 16, 16]} />
        <meshBasicMaterial
          color={color}
          transparent
          opacity={hovered ? 1 : 0.9}
        />
      </mesh>

      <mesh ref={ringRef}>
        <ringGeometry
          args={[hovered ? 0.025 : 0.018, hovered ? 0.03 : 0.022, 32]}
        />
        <meshBasicMaterial
          color={color}
          transparent
          opacity={hovered ? 0.8 : 0.4}
          side={THREE.DoubleSide}
        />
      </mesh>

      <mesh ref={pulseRef}>
        <ringGeometry args={[0.02, 0.025, 32]} />
        <meshBasicMaterial
          color={color}
          transparent
          opacity={0.3}
          side={THREE.DoubleSide}
          blending={THREE.AdditiveBlending}
          depthWrite={false}
        />
      </mesh>

      <mesh>
        <sphereGeometry args={[hovered ? 0.04 : 0.025, 16, 16]} />
        <meshBasicMaterial
          color={color}
          transparent
          opacity={hovered ? 0.2 : 0.08}
          blending={THREE.AdditiveBlending}
          depthWrite={false}
        />
      </mesh>
    </group>
  );
}

interface CityNodesProps {
  onSelectCity?: (city: City) => void;
}

export default function CityNodes({ onSelectCity }: CityNodesProps) {
  return (
    <group>
      {CITIES.map((city) => (
        <CityNode key={city.id} city={city} onSelect={onSelectCity} />
      ))}
    </group>
  );
}
