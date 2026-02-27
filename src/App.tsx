import { useState, useCallback } from "react";
import { Canvas } from "@react-three/fiber";
import * as THREE from "three";
import Scene from "./components/Scene.tsx";
import UIOverlay from "./components/UIOverlay.tsx";
import LoadingScreen from "./components/LoadingScreen.tsx";
import type { CameraPreset } from "./data/globeData.ts";
import "./index.css";

export interface FlyToTarget extends CameraPreset {
  _ts: number;
}

export default function App() {
  const [selectedCountryId, setSelectedCountryId] = useState<string | null>(null);
  const [flyTo, setFlyTo] = useState<FlyToTarget | null>(null);
  const [autoRotate, setAutoRotate] = useState(true);
  const [loaded, setLoaded] = useState(false);

  const handleSelectCountry = useCallback((countryId: string | null) => {
    setSelectedCountryId(countryId);
    if (countryId) setAutoRotate(false);
  }, []);

  const handleCountryFocus = useCallback((preset: CameraPreset) => {
    setFlyTo({ ...preset, _ts: Date.now() });
    setAutoRotate(false);
  }, []);

  const handleFlyComplete = useCallback(() => { }, []);

  const handleLoaded = useCallback(() => {
    setLoaded(true);
  }, []);

  return (
    <div className="app-container">
      <LoadingScreen onComplete={handleLoaded} />

      <div className="canvas-container">
        <Canvas
          camera={{
            position: [0, 1.8, 2.0],
            fov: 45,
            near: 0.1,
            far: 100,
          }}
          gl={{
            antialias: true,
            alpha: false,
            powerPreference: "high-performance",
            toneMapping: THREE.ACESFilmicToneMapping,
            toneMappingExposure: 1.0,
          }}
          dpr={[1, 2]}
          style={{ background: "#000000" }}
          onCreated={({ gl }) => {
            gl.setClearColor("#000000");
          }}
        >
          <Scene
            flyTo={flyTo}
            onFlyComplete={handleFlyComplete}
            onSelectCountry={handleSelectCountry}
            onCountryFocus={handleCountryFocus}
            selectedCountryId={selectedCountryId}
            autoRotate={autoRotate}
            loaded={loaded}
          />
        </Canvas>
      </div>

      <UIOverlay
        selectedCountryId={selectedCountryId}
        onSelectCountry={handleSelectCountry}
      />
    </div>
  );
}
