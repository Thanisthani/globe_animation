import * as THREE from "three";

export function latLngToVector3(lat: number, lng: number, radius = 1): THREE.Vector3 {
  const phi = (90 - lat) * (Math.PI / 180);
  const theta = (lng + 180) * (Math.PI / 180);
  return new THREE.Vector3(
    -(radius * Math.sin(phi) * Math.cos(theta)),
    radius * Math.cos(phi),
    radius * Math.sin(phi) * Math.sin(theta),
  );
}

export function createArcCurve(
  start: { lat: number; lng: number },
  end: { lat: number; lng: number },
  radius = 1,
  altitude = 0.35,
): THREE.QuadraticBezierCurve3 {
  const startVec = latLngToVector3(start.lat, start.lng, radius);
  const endVec = latLngToVector3(end.lat, end.lng, radius);

  const midPoint = new THREE.Vector3()
    .addVectors(startVec, endVec)
    .multiplyScalar(0.5);

  const dist = startVec.distanceTo(endVec);
  const arcHeight = radius + altitude * dist;
  midPoint.normalize().multiplyScalar(arcHeight);

  return new THREE.QuadraticBezierCurve3(startVec, midPoint, endVec);
}

export interface City {
  id: string;
  name: string;
  lat: number;
  lng: number;
  region: string;
  population: string;
  connections: number;
}

export interface Connection {
  from: string;
  to: string;
  bandwidth: number;
  latency: number;
}

export const CITIES: City[] = [
  { id: "nyc", name: "New York", lat: 40.7128, lng: -74.006, region: "Americas", population: "8.3M", connections: 847 },
  { id: "london", name: "London", lat: 51.5074, lng: -0.1278, region: "Europe", population: "9.0M", connections: 923 },
  { id: "tokyo", name: "Tokyo", lat: 35.6762, lng: 139.6503, region: "Asia Pacific", population: "13.9M", connections: 1205 },
  { id: "sydney", name: "Sydney", lat: -33.8688, lng: 151.2093, region: "Oceania", population: "5.3M", connections: 412 },
  { id: "dubai", name: "Dubai", lat: 25.2048, lng: 55.2708, region: "Middle East", population: "3.4M", connections: 678 },
  { id: "singapore", name: "Singapore", lat: 1.3521, lng: 103.8198, region: "Asia Pacific", population: "5.7M", connections: 891 },
  { id: "mumbai", name: "Mumbai", lat: 19.076, lng: 72.8777, region: "South Asia", population: "12.4M", connections: 534 },
  { id: "saopaulo", name: "São Paulo", lat: -23.5505, lng: -46.6333, region: "Americas", population: "12.3M", connections: 398 },
  { id: "sf", name: "San Francisco", lat: 37.7749, lng: -122.4194, region: "Americas", population: "0.9M", connections: 756 },
  { id: "berlin", name: "Berlin", lat: 52.52, lng: 13.405, region: "Europe", population: "3.6M", connections: 623 },
  { id: "seoul", name: "Seoul", lat: 37.5665, lng: 126.978, region: "Asia Pacific", population: "9.7M", connections: 945 },
  { id: "nairobi", name: "Nairobi", lat: -1.2921, lng: 36.8219, region: "Africa", population: "4.4M", connections: 267 },
  { id: "lagos", name: "Lagos", lat: 6.5244, lng: 3.3792, region: "Africa", population: "15.4M", connections: 312 },
  { id: "moscow", name: "Moscow", lat: 55.7558, lng: 37.6173, region: "Europe", population: "12.5M", connections: 543 },
  { id: "shanghai", name: "Shanghai", lat: 31.2304, lng: 121.4737, region: "Asia Pacific", population: "24.8M", connections: 1087 },
  { id: "la", name: "Los Angeles", lat: 34.0522, lng: -118.2437, region: "Americas", population: "3.9M", connections: 689 },
  { id: "paris", name: "Paris", lat: 48.8566, lng: 2.3522, region: "Europe", population: "2.2M", connections: 812 },
  { id: "toronto", name: "Toronto", lat: 43.6532, lng: -79.3832, region: "Americas", population: "2.9M", connections: 521 },
  { id: "bangkok", name: "Bangkok", lat: 13.7563, lng: 100.5018, region: "Asia Pacific", population: "10.5M", connections: 634 },
  { id: "cairo", name: "Cairo", lat: 30.0444, lng: 31.2357, region: "Africa", population: "20.9M", connections: 389 },
];

export const CONNECTIONS: Connection[] = [
  { from: "nyc", to: "london", bandwidth: 95, latency: 75 },
  { from: "nyc", to: "sf", bandwidth: 88, latency: 45 },
  { from: "london", to: "tokyo", bandwidth: 72, latency: 180 },
  { from: "london", to: "dubai", bandwidth: 81, latency: 110 },
  { from: "london", to: "berlin", bandwidth: 93, latency: 20 },
  { from: "london", to: "paris", bandwidth: 97, latency: 12 },
  { from: "tokyo", to: "sydney", bandwidth: 67, latency: 120 },
  { from: "tokyo", to: "seoul", bandwidth: 91, latency: 30 },
  { from: "tokyo", to: "shanghai", bandwidth: 85, latency: 45 },
  { from: "tokyo", to: "singapore", bandwidth: 78, latency: 70 },
  { from: "dubai", to: "mumbai", bandwidth: 74, latency: 55 },
  { from: "dubai", to: "singapore", bandwidth: 69, latency: 85 },
  { from: "dubai", to: "nairobi", bandwidth: 58, latency: 65 },
  { from: "singapore", to: "sydney", bandwidth: 71, latency: 90 },
  { from: "singapore", to: "bangkok", bandwidth: 86, latency: 25 },
  { from: "saopaulo", to: "nyc", bandwidth: 63, latency: 130 },
  { from: "saopaulo", to: "lagos", bandwidth: 42, latency: 170 },
  { from: "sf", to: "tokyo", bandwidth: 76, latency: 110 },
  { from: "sf", to: "la", bandwidth: 94, latency: 10 },
  { from: "berlin", to: "moscow", bandwidth: 68, latency: 35 },
  { from: "nairobi", to: "cairo", bandwidth: 53, latency: 55 },
  { from: "lagos", to: "nairobi", bandwidth: 47, latency: 80 },
  { from: "shanghai", to: "seoul", bandwidth: 83, latency: 25 },
  { from: "la", to: "tokyo", bandwidth: 71, latency: 115 },
  { from: "paris", to: "dubai", bandwidth: 75, latency: 90 },
  { from: "toronto", to: "london", bandwidth: 79, latency: 85 },
  { from: "toronto", to: "nyc", bandwidth: 92, latency: 20 },
  { from: "mumbai", to: "singapore", bandwidth: 66, latency: 50 },
  { from: "cairo", to: "paris", bandwidth: 61, latency: 60 },
  { from: "moscow", to: "shanghai", bandwidth: 55, latency: 95 },
  { from: "bangkok", to: "mumbai", bandwidth: 59, latency: 40 },
];

export const REGION_COLORS: Record<string, THREE.Color> = {
  Americas: new THREE.Color("#22d3ee"),
  Europe: new THREE.Color("#818cf8"),
  "Asia Pacific": new THREE.Color("#34d399"),
  "South Asia": new THREE.Color("#fbbf24"),
  "Middle East": new THREE.Color("#f97316"),
  Africa: new THREE.Color("#fb7185"),
  Oceania: new THREE.Color("#a78bfa"),
};

export const REGION_HEX_COLORS: Record<string, string> = {
  Americas: "#22d3ee",
  Europe: "#818cf8",
  "Asia Pacific": "#34d399",
  "South Asia": "#fbbf24",
  "Middle East": "#f97316",
  Africa: "#fb7185",
  Oceania: "#a78bfa",
};

export function getCityById(id: string): City | undefined {
  return CITIES.find((c) => c.id === id);
}

export function getConnectionsForCity(cityId: string): Connection[] {
  return CONNECTIONS.filter((c) => c.from === cityId || c.to === cityId);
}

export interface CameraPreset {
  position: [number, number, number];
  target: [number, number, number];
}

export const CAMERA_PRESETS: Record<string, CameraPreset> = {
  overview: { position: [0, 0, 3.5], target: [0, 0, 0] },
  americas: { position: [-2.5, 0.8, 2.0], target: [0, 0, 0] },
  europe: { position: [0.5, 1.5, 2.5], target: [0, 0, 0] },
  asia: { position: [2.5, 0.5, 1.5], target: [0, 0, 0] },
  africa: { position: [0.8, -0.3, 2.8], target: [0, 0, 0] },
};
