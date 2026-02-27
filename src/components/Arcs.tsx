import { useRef, useMemo, useEffect } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { arcVertexShader } from "../shaders/arc.vert.ts";
import { arcFragmentShader } from "../shaders/arc.frag.ts";
import {
  CONNECTIONS,
  getCityById,
  createArcCurve,
  REGION_COLORS,
} from "../data/globeData.ts";

interface ArcLineProps {
  from: string;
  to: string;
  color: THREE.Color;
  speed?: number;
  index?: number;
}

function ArcLine({ from, to, color, speed = 0.3, index = 0 }: ArcLineProps) {
  const lineObj = useRef<THREE.Line | null>(null);
  const materialRef = useRef<THREE.ShaderMaterial | null>(null);

  const data = useMemo(() => {
    const fromCity = getCityById(from);
    const toCity = getCityById(to);
    if (!fromCity || !toCity) return null;

    const curve = createArcCurve(
      { lat: fromCity.lat, lng: fromCity.lng },
      { lat: toCity.lat, lng: toCity.lng },
      1,
      0.3,
    );

    const points = curve.getPoints(100);
    const geometry = new THREE.BufferGeometry().setFromPoints(points);

    const progressArr = new Float32Array(points.length);
    for (let i = 0; i < points.length; i++) {
      progressArr[i] = i / (points.length - 1);
    }
    geometry.setAttribute(
      "aProgress",
      new THREE.BufferAttribute(progressArr, 1),
    );

    const material = new THREE.ShaderMaterial({
      vertexShader: arcVertexShader,
      fragmentShader: arcFragmentShader,
      uniforms: {
        uTime: { value: index * 2.0 },
        uSpeed: { value: speed + Math.random() * 0.2 },
        uDashLength: { value: 0.15 },
        uGapLength: { value: 0.1 },
        uColor: { value: color.clone() },
        uOpacity: { value: 0.85 },
      },
      transparent: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });

    const line = new THREE.Line(geometry, material);
    return { line, material };
  }, [from, to, color, speed, index]);

  useFrame((state) => {
    if (materialRef.current) {
      materialRef.current.uniforms.uTime.value =
        state.clock.elapsedTime + index * 2.0;
    }
  });

  useEffect(() => {
    if (data) {
      lineObj.current = data.line;
      materialRef.current = data.material;
    }
  }, [data]);

  if (!data) return null;

  return <primitive object={data.line} />;
}

export default function Arcs() {
  return (
    <group>
      {CONNECTIONS.map((conn, i) => {
        const fromCity = getCityById(conn.from);
        const color = fromCity
          ? REGION_COLORS[fromCity.region] || new THREE.Color("#22d3ee")
          : new THREE.Color("#22d3ee");

        return (
          <ArcLine
            key={`${conn.from}-${conn.to}`}
            from={conn.from}
            to={conn.to}
            color={color}
            speed={0.2 + conn.bandwidth / 400}
            index={i}
          />
        );
      })}
    </group>
  );
}
