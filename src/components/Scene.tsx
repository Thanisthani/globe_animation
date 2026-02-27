import { Suspense, useState, useCallback, useRef } from "react";
import { OrbitControls } from "@react-three/drei";
import Globe from "./Globe.tsx";
import Atmosphere from "./Atmosphere.tsx";
import CountryLayer from "./CountryLayer.tsx";
import StarField from "./StarField.tsx";
import CameraController from "./CameraController.tsx";
import PostProcessing from "./PostProcessing.tsx";
import type { FlyToTarget } from "../App.tsx";
import type { CameraPreset } from "../data/globeData.ts";

interface SceneProps {
  flyTo: FlyToTarget | null;
  onFlyComplete: () => void;
  onSelectCountry: (countryId: string | null) => void;
  onCountryFocus: (preset: CameraPreset) => void;
  selectedCountryId: string | null;
  autoRotate: boolean;
  loaded: boolean;
}

type OrbitControlsRef = React.ComponentRef<typeof OrbitControls>;

export default function Scene({
  flyTo,
  onFlyComplete,
  onSelectCountry,
  onCountryFocus,
  selectedCountryId,
  autoRotate,
  loaded,
}: SceneProps) {
  const [introComplete, setIntroComplete] = useState(false);
  const orbitRef = useRef<OrbitControlsRef>(null);

  const handleIntroComplete = useCallback(() => {
    setIntroComplete(true);
    if (orbitRef.current) {
      orbitRef.current.target.set(0, 0, 0);
      orbitRef.current.update();
    }
  }, []);

  return (
    <>
      <ambientLight intensity={0.05} />
      <directionalLight position={[5, 3, 5]} intensity={0.3} color="#ffffff" />

      <StarField count={2500} />

      <Suspense fallback={null}>
        <group>
          <Globe radius={1} />
          <Atmosphere radius={1} scale={1.08} />
          <CountryLayer
            selectedCountryId={selectedCountryId}
            onSelectCountry={onSelectCountry}
            onCountryFocus={onCountryFocus}
          />
        </group>
      </Suspense>

      <OrbitControls
        ref={orbitRef}
        enabled={introComplete}
        enablePan={false}
        enableZoom
        enableRotate
        autoRotate={autoRotate}
        autoRotateSpeed={0.2}
        minDistance={1.5}
        maxDistance={6}
        zoomSpeed={0.5}
        rotateSpeed={0.4}
        dampingFactor={0.05}
        enableDamping
      />

      <CameraController
        flyTo={flyTo}
        onFlyComplete={onFlyComplete}
        onIntroComplete={handleIntroComplete}
        loaded={loaded}
        orbitRef={orbitRef}
      />
      <PostProcessing />
    </>
  );
}
