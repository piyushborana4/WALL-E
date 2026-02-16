
import React, { Suspense, useState, useCallback } from 'react';
import { Canvas } from '@react-three/fiber';
import { Stars } from '@react-three/drei';
import { GameState } from './types';
import { useGameLogic } from './store';
import { IntroUI, IntroCamera } from './components/CinematicIntro';
import World from './components/World';
import WallE from './components/WallE';
import MissionManager from './components/MissionManager';
import UIOverlay from './components/UIOverlay';

const Game: React.FC = () => {
  const { 
    store, 
    setGameState, 
    toggleCamera,
    completeMission, 
    collectEnergy, 
    collectTrash, 
    collectDronePart,
    updateTimer 
  } = useGameLogic();

  const [playerPos, setPlayerPos] = useState<[number, number, number]>([0, 0, 0]);
  const [interactFlag, setInteractFlag] = useState(false);

  const handleInteract = useCallback(() => {
    setInteractFlag(true);
    setTimeout(() => setInteractFlag(false), 200);
  }, []);

  return (
    <div className="relative w-full h-screen bg-black overflow-hidden">
      {/* Cinematic Overlays */}
      {store.gameState === GameState.INTRO && (
        <IntroUI onFinish={() => setGameState(GameState.PLAYING)} />
      )}

      {(store.gameState === GameState.PLAYING || 
        store.gameState === GameState.ENDING || 
        store.gameState === GameState.TRANSITION) && (
        <UIOverlay store={store} />
      )}

      {/* 3D Render Loop */}
      <Canvas 
        shadows="pcf-soft"
        camera={{ position: [0, 10, 25], fov: 45 }}
        gl={{ antialias: true }}
      >
        <Suspense fallback={null}>
          <World progress={store.recoveryProgress} />
          
          {store.gameState === GameState.INTRO && <IntroCamera />}

          <WallE 
            gameState={store.gameState} 
            cameraMode={store.cameraMode}
            position={[0, 0, 0]} 
            onUpdatePosition={setPlayerPos}
            onInteract={handleInteract}
            onToggleCamera={toggleCamera}
          />

          <MissionManager 
            currentMission={store.currentMission}
            energyCount={store.energyCells}
            trashCount={store.trashCubes}
            droneCount={store.droneParts}
            playerPos={playerPos}
            missionTimer={store.missionTimer}
            onEnergyCollect={collectEnergy}
            onTrashCollect={collectTrash}
            onDroneCollect={collectDronePart}
            onMissionComplete={completeMission}
            updateTimer={updateTimer}
            interactFlag={interactFlag}
            resetInteract={() => setInteractFlag(false)}
          />

          <Stars 
            radius={150} 
            depth={80} 
            count={8000} 
            factor={6} 
            saturation={0} 
            fade 
            speed={1.5} 
          />
        </Suspense>
      </Canvas>

      {/* Full screen cinematic fade */}
      {store.gameState === GameState.TRANSITION && (
        <div className="absolute inset-0 bg-black/40 pointer-events-none z-[45] animate-in fade-in duration-1000" />
      )}
    </div>
  );
};

export default Game;
