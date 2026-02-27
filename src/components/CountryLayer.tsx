import {
  useEffect,
  useState,
  useMemo,
  useCallback,
  useRef,
} from "react";
import { useFrame, type ThreeEvent } from "@react-three/fiber";
import * as THREE from "three";
import { feature } from "topojson-client";
import type { Topology, GeometryCollection } from "topojson-specification";
import { latLngToVector3 } from "../data/globeData.ts";
import { selectedBorderVertexShader } from "../shaders/selectedBorder.vert.ts";
import { selectedBorderFragmentShader } from "../shaders/selectedBorder.frag.ts";
import { dotsVertexShader } from "../shaders/dots.vert.ts";
import { dotsFragmentShader } from "../shaders/dots.frag.ts";
import type { CameraPreset } from "../data/globeData.ts";

type Position = [number, number];
type Ring = Position[];

interface GeoFeature {
  id: string;
  geometry: {
    type: "Polygon" | "MultiPolygon";
    coordinates: number[][][] | number[][][][];
  };
}

const GEO_URL =
  "https://cdn.jsdelivr.net/npm/world-atlas@2/countries-110m.json";

function vector3ToLatLng(point: THREE.Vector3): { lat: number; lng: number } {
  const r = point.length();
  const lat = 90 - Math.acos(point.y / r) * (180 / Math.PI);
  const sinPhi = Math.sin(Math.acos(point.y / r));
  if (Math.abs(sinPhi) < 1e-6) return { lat, lng: 0 };
  const theta = Math.atan2(point.z / (r * sinPhi), -point.x / (r * sinPhi));
  let lng = theta * (180 / Math.PI) - 180;
  if (lng < -180) lng += 360;
  if (lng > 180) lng -= 360;
  return { lat, lng };
}

function pointInRing(lng: number, lat: number, ring: Ring): boolean {
  let inside = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [xi, yi] = ring[i];
    const [xj, yj] = ring[j];
    if (
      yi > lat !== yj > lat &&
      lng < ((xj - xi) * (lat - yi)) / (yj - yi) + xi
    )
      inside = !inside;
  }
  return inside;
}

function pointInFeature(lng: number, lat: number, feat: GeoFeature): boolean {
  const { type, coordinates } = feat.geometry;
  if (type === "Polygon") return pointInRing(lng, lat, coordinates[0] as Ring);
  if (type === "MultiPolygon")
    for (const poly of coordinates as number[][][][])
      if (pointInRing(lng, lat, poly[0] as Ring)) return true;
  return false;
}

function computeBBox(feat: GeoFeature): [number, number, number, number] {
  let minLng = Infinity,
    minLat = Infinity,
    maxLng = -Infinity,
    maxLat = -Infinity;
  const process = (ring: Ring) => {
    for (const [lng, lat] of ring) {
      if (lng < minLng) minLng = lng;
      if (lng > maxLng) maxLng = lng;
      if (lat < minLat) minLat = lat;
      if (lat > maxLat) maxLat = lat;
    }
  };
  const { type, coordinates } = feat.geometry;
  if (type === "Polygon") (coordinates as Ring[]).forEach(process);
  else if (type === "MultiPolygon")
    (coordinates as Ring[][]).forEach((p) => p.forEach(process));
  return [minLng, minLat, maxLng, maxLat];
}

function buildBorderSegments(feat: GeoFeature, radius: number): number[] {
  const positions: number[] = [];
  const processRing = (ring: Ring) => {
    for (let i = 0; i < ring.length - 1; i++) {
      const a = latLngToVector3(ring[i][1], ring[i][0], radius);
      const b = latLngToVector3(ring[i + 1][1], ring[i + 1][0], radius);
      positions.push(a.x, a.y, a.z, b.x, b.y, b.z);
    }
  };
  const { type, coordinates } = feat.geometry;
  if (type === "Polygon") (coordinates as Ring[]).forEach(processRing);
  else if (type === "MultiPolygon")
    (coordinates as Ring[][]).forEach((p) => p.forEach(processRing));
  return positions;
}

function buildBorderWithProgress(feat: GeoFeature, radius: number): THREE.BufferGeometry {
  const positions: number[] = [];
  const progressValues: number[] = [];

  const processRing = (ring: Ring) => {
    const totalSegments = ring.length - 1;
    for (let i = 0; i < totalSegments; i++) {
      const a = latLngToVector3(ring[i][1], ring[i][0], radius);
      const b = latLngToVector3(ring[i + 1][1], ring[i + 1][0], radius);
      positions.push(a.x, a.y, a.z, b.x, b.y, b.z);
      const p1 = i / totalSegments;
      const p2 = (i + 1) / totalSegments;
      progressValues.push(p1, p2);
    }
  };

  const { type, coordinates } = feat.geometry;
  if (type === "Polygon") (coordinates as Ring[]).forEach(processRing);
  else if (type === "MultiPolygon")
    (coordinates as Ring[][]).forEach((p) => p.forEach(processRing));

  const geom = new THREE.BufferGeometry();
  geom.setAttribute(
    "position",
    new THREE.BufferAttribute(new Float32Array(positions), 3),
  );
  geom.setAttribute(
    "aSegmentProgress",
    new THREE.BufferAttribute(new Float32Array(progressValues), 1),
  );
  return geom;
}

function buildAllBorders(features: GeoFeature[], radius: number): Float32Array {
  const positions: number[] = [];
  for (const f of features) positions.push(...buildBorderSegments(f, radius));
  return new Float32Array(positions);
}

function buildDotsForFeatures(features: GeoFeature[], radius: number): Float32Array {
  const dots: number[] = [];
  const STEP = 2;
  for (const feat of features) {
    const [minLng, minLat, maxLng, maxLat] = computeBBox(feat);
    for (let lat = minLat; lat <= maxLat; lat += STEP) {
      for (let lng = minLng; lng <= maxLng; lng += STEP) {
        const jLat = lat + (Math.random() - 0.5) * STEP * 0.7;
        const jLng = lng + (Math.random() - 0.5) * STEP * 0.7;
        if (pointInFeature(jLng, jLat, feat)) {
          const v = latLngToVector3(jLat, jLng, radius);
          dots.push(v.x, v.y, v.z);
        }
      }
    }
    const addRing = (ring: Ring) => {
      for (let i = 0; i < ring.length; i += 2) {
        const [lng, lat] = ring[i];
        const v = latLngToVector3(lat, lng, radius);
        dots.push(v.x, v.y, v.z);
      }
    };
    const { type, coordinates } = feat.geometry;
    if (type === "Polygon") (coordinates as Ring[]).forEach(addRing);
    else if (type === "MultiPolygon")
      (coordinates as Ring[][]).forEach((p) => p.forEach(addRing));
  }
  return new Float32Array(dots);
}

function createCircleTexture(): THREE.CanvasTexture {
  const size = 64;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d")!;
  const half = size / 2;
  const gradient = ctx.createRadialGradient(half, half, 0, half, half, half);
  gradient.addColorStop(0, "rgba(255,255,255,1)");
  gradient.addColorStop(0.6, "rgba(255,255,255,0.9)");
  gradient.addColorStop(0.8, "rgba(255,255,255,0.4)");
  gradient.addColorStop(0.95, "rgba(255,255,255,0.05)");
  gradient.addColorStop(1, "rgba(255,255,255,0)");
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, size, size);
  return new THREE.CanvasTexture(canvas);
}

function computeCentroid(feat: GeoFeature): { lat: number; lng: number } {
  let sumLng = 0, sumLat = 0, count = 0;
  const process = (ring: Ring) => {
    for (const [lng, lat] of ring) {
      sumLng += lng;
      sumLat += lat;
      count++;
    }
  };
  const { type, coordinates } = feat.geometry;
  if (type === "Polygon") (coordinates as Ring[]).forEach(process);
  else if (type === "MultiPolygon")
    (coordinates as Ring[][]).forEach((p) => p.forEach(process));
  return { lat: sumLat / count, lng: sumLng / count };
}

const ELEVATION_MAX = 0.014;
const LERP_SPEED = 6;

interface CountryLayerProps {
  selectedCountryId: string | null;
  onSelectCountry: (id: string | null) => void;
  onCountryFocus: (preset: CameraPreset) => void;
  radius?: number;
}

export default function CountryLayer({
  selectedCountryId,
  onSelectCountry,
  onCountryFocus,
  radius = 1.002,
}: CountryLayerProps) {
  const [features, setFeatures] = useState<GeoFeature[]>([]);
  const [hoveredCountryId, setHoveredCountryId] = useState<string | null>(null);
  useMemo(createCircleTexture, []);

  const hoverMatRef = useRef<THREE.ShaderMaterial>(null);
  const hoverGlowMatRef = useRef<THREE.ShaderMaterial>(null);
  const selectedMatRef = useRef<THREE.ShaderMaterial>(null);
  const selectedGlowMatRef = useRef<THREE.ShaderMaterial>(null);

  const hoverElevation = useRef(0);
  const selectedElevation = useRef(0);
  const prevHoveredId = useRef<string | null>(null);
  const prevSelectedId = useRef<string | null>(null);

  useEffect(() => {
    fetch(GEO_URL)
      .then((r) => r.json())
      .then((topology: Topology<{ countries: GeometryCollection }>) => {
        const countries = feature(topology, topology.objects.countries);
        setFeatures(
          (countries.features as unknown as GeoFeature[]).filter((f) => f.id !== "010"),
        );
      })
      .catch((err) => console.error("Failed to load country data:", err));
  }, []);

  useEffect(() => {
    if (hoveredCountryId !== prevHoveredId.current) {
      hoverElevation.current = 0;
      prevHoveredId.current = hoveredCountryId;
    }
  }, [hoveredCountryId]);

  useEffect(() => {
    if (selectedCountryId && features.length && onCountryFocus) {
      const feat = features.find((f) => f.id === selectedCountryId);
      if (feat) {
        const { lat, lng } = computeCentroid(feat);
        const point = latLngToVector3(lat, lng, 1);
        const dir = point.clone().normalize();
        const camDist = 2.8;
        onCountryFocus({
          position: [dir.x * camDist, dir.y * camDist, dir.z * camDist],
          target: [0, 0, 0],
        });
      }
    }
  }, [selectedCountryId, features, onCountryFocus]);

  useEffect(() => {
    if (selectedCountryId !== prevSelectedId.current) {
      selectedElevation.current = 0;
      prevSelectedId.current = selectedCountryId;
    }
  }, [selectedCountryId]);

  const handlePointerMove = useCallback(
    (event: ThreeEvent<PointerEvent>) => {
      event.stopPropagation();
      const { lat, lng } = vector3ToLatLng(event.point);
      for (const feat of features) {
        if (pointInFeature(lng, lat, feat)) {
          if (feat.id !== hoveredCountryId) {
            setHoveredCountryId(feat.id);
            document.body.style.cursor = "pointer";
          }
          return;
        }
      }
      if (hoveredCountryId !== null) {
        setHoveredCountryId(null);
        document.body.style.cursor = "auto";
      }
    },
    [features, hoveredCountryId],
  );

  const handlePointerLeave = useCallback(() => {
    setHoveredCountryId(null);
    document.body.style.cursor = "auto";
  }, []);

  const handleClick = useCallback(
    (event: ThreeEvent<MouseEvent>) => {
      event.stopPropagation();
      const { lat, lng } = vector3ToLatLng(event.point);
      for (const feat of features) {
        if (pointInFeature(lng, lat, feat)) {
          onSelectCountry(feat.id);
          return;
        }
      }
      onSelectCountry(null);
    },
    [features, onSelectCountry],
  );

  const allBorderGeom = useMemo(() => {
    if (!features.length) return null;
    const positions = buildAllBorders(features, radius);
    const geom = new THREE.BufferGeometry();
    geom.setAttribute("position", new THREE.BufferAttribute(positions, 3));
    return geom;
  }, [features, radius]);

  const hoverBorderGeom = useMemo(() => {
    if (!hoveredCountryId || !features.length) return null;
    if (hoveredCountryId === selectedCountryId) return null;
    const feat = features.find((f) => f.id === hoveredCountryId);
    if (!feat) return null;
    return buildBorderWithProgress(feat, radius + 0.001);
  }, [hoveredCountryId, selectedCountryId, features, radius]);

  const hoverGlowGeom = useMemo(() => {
    if (!hoveredCountryId || !features.length) return null;
    if (hoveredCountryId === selectedCountryId) return null;
    const feat = features.find((f) => f.id === hoveredCountryId);
    if (!feat) return null;
    return buildBorderWithProgress(feat, radius + 0.0005);
  }, [hoveredCountryId, selectedCountryId, features, radius]);

  const selectedBorderGeom = useMemo(() => {
    if (!selectedCountryId || !features.length) return null;
    const feat = features.find((f) => f.id === selectedCountryId);
    if (!feat) return null;
    return buildBorderWithProgress(feat, radius + 0.001);
  }, [selectedCountryId, features, radius]);

  const selectedGlowGeom = useMemo(() => {
    if (!selectedCountryId || !features.length) return null;
    const feat = features.find((f) => f.id === selectedCountryId);
    if (!feat) return null;
    return buildBorderWithProgress(feat, radius + 0.0005);
  }, [selectedCountryId, features, radius]);

  const hoverUniforms = useMemo(
    () => ({
      uTime: { value: 0 },
      uElevation: { value: 0 },
      uOpacity: { value: 0.85 },
      uGradientMix: { value: 0.0 },
      uColor1: { value: new THREE.Color("#ffffff") },
      uColor2: { value: new THREE.Color("#ffffff") },
      uColor3: { value: new THREE.Color("#ffffff") },
    }),
    [],
  );

  const hoverGlowUniforms = useMemo(
    () => ({
      uTime: { value: 0 },
      uElevation: { value: 0 },
      uOpacity: { value: 0.4 },
      uGradientMix: { value: 0.0 },
      uColor1: { value: new THREE.Color("#ffffff") },
      uColor2: { value: new THREE.Color("#ffffff") },
      uColor3: { value: new THREE.Color("#ffffff") },
    }),
    [],
  );

  const selectedUniforms = useMemo(
    () => ({
      uTime: { value: 0 },
      uElevation: { value: 0 },
      uOpacity: { value: 0.95 },
      uGradientMix: { value: 1.0 },
      uColor1: { value: new THREE.Color("#ffffff") },
      uColor2: { value: new THREE.Color("#ff8c00") },
      uColor3: { value: new THREE.Color("#ffd700") },
    }),
    [],
  );

  const selectedGlowUniforms = useMemo(
    () => ({
      uTime: { value: 0 },
      uElevation: { value: 0 },
      uOpacity: { value: 0.4 },
      uGradientMix: { value: 1.0 },
      uColor1: { value: new THREE.Color("#ffaa44") },
      uColor2: { value: new THREE.Color("#ff6600") },
      uColor3: { value: new THREE.Color("#ffcc00") },
    }),
    [],
  );

  const dotsMatRef = useRef<THREE.ShaderMaterial>(null);
  const dotsGeom = useMemo(() => {
    if (!features.length) return null;
    const positions = buildDotsForFeatures(features, radius);
    const dotCount = positions.length / 3;
    const phases = new Float32Array(dotCount);
    for (let i = 0; i < dotCount; i++) {
      phases[i] = Math.random() * Math.PI * 2;
    }
    const geom = new THREE.BufferGeometry();
    geom.setAttribute("position", new THREE.BufferAttribute(positions, 3));
    geom.setAttribute("aPhase", new THREE.BufferAttribute(phases, 1));
    return geom;
  }, [features, radius]);

  const dotsUniforms = useMemo(
    () => ({
      uTime: { value: 0 },
      uWaveFrequency: { value: 4.0 },
      uWaveSpeed: { value: 1.2 },
      uPointSize: { value: 0.1 },
      uBaseColor: { value: new THREE.Color("#6a6050") },
      uHighColor: { value: new THREE.Color("#fffae6") },
      uOpacity: { value: 0.85 },
    }),
    [],
  );

  useFrame((state, delta) => {
    const t = state.clock.elapsedTime;
    const lerpFactor = Math.min(delta * LERP_SPEED, 1);

    const hoverTarget =
      hoveredCountryId && hoveredCountryId !== selectedCountryId
        ? ELEVATION_MAX
        : 0;
    hoverElevation.current += (hoverTarget - hoverElevation.current) * lerpFactor;

    const selectTarget = selectedCountryId ? ELEVATION_MAX : 0;
    selectedElevation.current += (selectTarget - selectedElevation.current) * lerpFactor;

    if (hoverMatRef.current) {
      hoverMatRef.current.uniforms.uTime.value = t;
      hoverMatRef.current.uniforms.uElevation.value = hoverElevation.current;
    }

    if (hoverGlowMatRef.current) {
      hoverGlowMatRef.current.uniforms.uTime.value = t;
      hoverGlowMatRef.current.uniforms.uElevation.value =
        hoverElevation.current * 0.5;
    }

    if (selectedMatRef.current) {
      selectedMatRef.current.uniforms.uTime.value = t;
      selectedMatRef.current.uniforms.uElevation.value = selectedElevation.current;
    }

    if (selectedGlowMatRef.current) {
      selectedGlowMatRef.current.uniforms.uTime.value = t;
      selectedGlowMatRef.current.uniforms.uElevation.value =
        selectedElevation.current * 0.5;
    }

    if (dotsMatRef.current) {
      dotsMatRef.current.uniforms.uTime.value = t;
    }
  });

  if (!features.length) return null;

  return (
    <group>
      <mesh
        onClick={handleClick}
        onPointerMove={handlePointerMove}
        onPointerLeave={handlePointerLeave}
      >
        <sphereGeometry args={[radius + 0.01, 64, 32]} />
        <meshBasicMaterial visible={false} />
      </mesh>

      {allBorderGeom && (
        <lineSegments geometry={allBorderGeom}>
          <lineBasicMaterial
            color="#333333"
            transparent
            opacity={0.35}
            depthWrite={false}
          />
        </lineSegments>
      )}

      {hoverGlowGeom && (
        <lineSegments geometry={hoverGlowGeom}>
          <shaderMaterial
            ref={hoverGlowMatRef}
            vertexShader={selectedBorderVertexShader}
            fragmentShader={selectedBorderFragmentShader}
            uniforms={hoverGlowUniforms}
            transparent
            blending={THREE.AdditiveBlending}
            depthWrite={false}
          />
        </lineSegments>
      )}

      {hoverBorderGeom && (
        <lineSegments geometry={hoverBorderGeom}>
          <shaderMaterial
            ref={hoverMatRef}
            vertexShader={selectedBorderVertexShader}
            fragmentShader={selectedBorderFragmentShader}
            uniforms={hoverUniforms}
            transparent
            blending={THREE.AdditiveBlending}
            depthWrite={false}
          />
        </lineSegments>
      )}

      {selectedGlowGeom && (
        <lineSegments geometry={selectedGlowGeom}>
          <shaderMaterial
            ref={selectedGlowMatRef}
            vertexShader={selectedBorderVertexShader}
            fragmentShader={selectedBorderFragmentShader}
            uniforms={selectedGlowUniforms}
            transparent
            blending={THREE.AdditiveBlending}
            depthWrite={false}
          />
        </lineSegments>
      )}

      {selectedBorderGeom && (
        <lineSegments geometry={selectedBorderGeom}>
          <shaderMaterial
            ref={selectedMatRef}
            vertexShader={selectedBorderVertexShader}
            fragmentShader={selectedBorderFragmentShader}
            uniforms={selectedUniforms}
            transparent
            blending={THREE.AdditiveBlending}
            depthWrite={false}
          />
        </lineSegments>
      )}

      {dotsGeom && (
        <points geometry={dotsGeom}>
          <shaderMaterial
            ref={dotsMatRef}
            vertexShader={dotsVertexShader}
            fragmentShader={dotsFragmentShader}
            uniforms={dotsUniforms}
            transparent
            blending={THREE.AdditiveBlending}
            depthWrite={false}
          />
        </points>
      )}
    </group>
  );
}
