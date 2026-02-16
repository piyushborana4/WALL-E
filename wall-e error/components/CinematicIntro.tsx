
import React, { useState, useEffect } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';

// This component must be rendered inside <Canvas>
export const IntroCamera: React.FC = () => {
  const { camera } = useThree();
  const [startTime] = useState(() => Date.now());

  useFrame(() => {
    const elapsed = (Date.now() - startTime) / 1000;

    if (elapsed < 10) {
      const angle = elapsed * 0.1;
      camera.position.set(Math.cos(angle) * 30, 15, Math.sin(angle) * 30);
      camera.lookAt(0, 5, 0);
    } else if (elapsed < 18) {
      const t = (elapsed - 10) / 8;
      const startPos = new THREE.Vector3(camera.position.x, camera.position.y, camera.position.z);
      const targetPos = new THREE.Vector3(0, 3, 10);
      camera.position.lerpVectors(startPos, targetPos, 0.01);
      camera.lookAt(0, 1, 0);
    }
  });

  return null;
};

// This component can be rendered outside <Canvas>
export const IntroUI: React.FC<{ onFinish: () => void }> = ({ onFinish }) => {
  const [showTitle, setShowTitle] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => setShowTitle(true), 2000);
    const endTimer = setTimeout(onFinish, 20000);
    return () => {
      clearTimeout(timer);
      clearTimeout(endTimer);
    };
  }, [onFinish]);

  return (
    <div className="absolute inset-0 pointer-events-none z-50 flex flex-col items-center justify-center">
      {showTitle && (
        <div className="text-center animate-pulse transition-opacity duration-1000 opacity-100">
          <h1 className="text-white text-4xl md:text-5xl font-orbitron font-bold tracking-widest mb-4 px-4">
            WALL-E: LAST LIGHT OF EARTH
          </h1>
          <p className="text-orange-200 text-lg md:text-xl tracking-wide opacity-80 px-4">
            Year 2805 – Humanity Left. Hope Remains.
          </p>
        </div>
      )}
    </div>
  );
};
