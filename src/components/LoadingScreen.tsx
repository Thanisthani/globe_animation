import { useState, useEffect } from "react";

interface LoadingScreenProps {
  onComplete: () => void;
}

export default function LoadingScreen({ onComplete }: LoadingScreenProps) {
  const [progress, setProgress] = useState(0);
  const [hidden, setHidden] = useState(false);

  useEffect(() => {
    let frame: number;
    let start: number | null = null;
    const duration = 2500;

    function animate(ts: number) {
      if (!start) start = ts;
      const elapsed = ts - start;
      const p = Math.min((elapsed / duration) * 100, 100);
      setProgress(p);

      if (p < 100) {
        frame = requestAnimationFrame(animate);
      } else {
        setTimeout(() => {
          setHidden(true);
          if (onComplete) onComplete();
        }, 400);
      }
    }

    frame = requestAnimationFrame(animate);
    return () => cancelAnimationFrame(frame);
  }, [onComplete]);

  return (
    <div className={`loading-screen ${hidden ? "hidden" : ""}`}>
      <div className="loading-spinner" />
      <div className="loading-text">Initializing Globe</div>
      <div className="loading-bar-container">
        <div className="loading-bar" style={{ width: `${progress}%` }} />
      </div>
    </div>
  );
}
