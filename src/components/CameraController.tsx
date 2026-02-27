import { useRef, useEffect } from "react";
import { useThree, useFrame } from "@react-three/fiber";
import * as THREE from "three";
import type { OrbitControls } from "@react-three/drei";
import type { FlyToTarget } from "../App.tsx";

type OrbitControlsRef = React.ComponentRef<typeof OrbitControls>;

const INTRO_DURATION = 1.8;

interface CameraControllerProps {
  flyTo?: FlyToTarget | null;
  onFlyComplete?: (() => void) | null;
  onIntroComplete?: (() => void) | null;
  loaded?: boolean;
  orbitRef?: React.RefObject<OrbitControlsRef | null> | null;
}

export default function CameraController({
  flyTo = null,
  onFlyComplete = null,
  onIntroComplete = null,
  loaded = false,
  orbitRef = null,
}: CameraControllerProps) {
  const { camera } = useThree();
  const targetPosition = useRef(new THREE.Vector3(0, 0, 3.5));
  const targetLookAt = useRef(new THREE.Vector3(0, 0, 0));
  const isFlying = useRef(false);
  const flyProgress = useRef(0);
  const startPosition = useRef(new THREE.Vector3());
  const startLookAt = useRef(new THREE.Vector3());

  const introActive = useRef(false);
  const introStarted = useRef(false);
  const introElapsed = useRef(0);
  const introStart = useRef(new THREE.Vector3(0, 1.8, 2.0));
  const introEnd = useRef(new THREE.Vector3(0, 0, 3.0));
  const introLookStart = useRef(new THREE.Vector3(0, 1.8, 0));
  const introLookEnd = useRef(new THREE.Vector3(0, 0, 0));

  useEffect(() => {
    if (loaded && !introStarted.current) {
      introStarted.current = true;
      introActive.current = true;
      introElapsed.current = 0;
      camera.position.set(0, 1.8, 2.0);
      camera.lookAt(0, 1.8, 0);
    }
  }, [loaded, camera]);

  useEffect(() => {
    if (flyTo) {
      introActive.current = false;
      startPosition.current.copy(camera.position);
      startLookAt.current.set(0, 0, 0);
      targetPosition.current.set(...flyTo.position);
      targetLookAt.current.set(...flyTo.target);
      flyProgress.current = 0;
      isFlying.current = true;
      if (orbitRef?.current) orbitRef.current.enabled = false;
    }
  }, [flyTo, camera, orbitRef]);

  useFrame((_state, delta) => {
    if (introActive.current) {
      introElapsed.current += delta;
      const t = Math.min(introElapsed.current / INTRO_DURATION, 1);
      const eased = 1 - Math.pow(1 - t, 3);

      camera.position.lerpVectors(introStart.current, introEnd.current, eased);

      const lookAt = new THREE.Vector3().lerpVectors(
        introLookStart.current,
        introLookEnd.current,
        eased,
      );
      camera.lookAt(lookAt);

      if (t >= 1) {
        introActive.current = false;
        if (onIntroComplete) onIntroComplete();
      }
      return;
    }

    if (isFlying.current) {
      flyProgress.current += delta * 0.8;
      const t = Math.min(flyProgress.current, 1);
      const eased = t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;

      camera.position.lerpVectors(
        startPosition.current,
        targetPosition.current,
        eased,
      );

      const currentLookAt = new THREE.Vector3().lerpVectors(
        startLookAt.current,
        targetLookAt.current,
        eased,
      );
      camera.lookAt(currentLookAt);

      if (t >= 1) {
        isFlying.current = false;
        if (orbitRef?.current) {
          orbitRef.current.target.set(0, 0, 0);
          orbitRef.current.update();
          orbitRef.current.enabled = true;
        }
        if (onFlyComplete) onFlyComplete();
      }
    }
  });

  return null;
}
