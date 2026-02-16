
import { useState, useCallback } from 'react';
import { GameState, MissionId, GameStore, CameraMode } from './types';
import { STORY_MESSAGES } from './constants';

export const useGameLogic = () => {
  const [store, setStore] = useState<GameStore>({
    gameState: GameState.INTRO,
    cameraMode: CameraMode.THIRD_PERSON,
    currentMission: MissionId.CLEAN_SECTOR,
    recoveryProgress: 0,
    score: 0,
    energyCells: 0,
    trashCubes: 0,
    droneParts: 0,
    missionTimer: 0,
    isGameOver: false,
    storyMessage: STORY_MESSAGES[0],
  });

  const toggleCamera = useCallback(() => {
    setStore(prev => ({
      ...prev,
      cameraMode: prev.cameraMode === CameraMode.THIRD_PERSON ? CameraMode.FIRST_PERSON : CameraMode.THIRD_PERSON
    }));
  }, []);

  const setGameState = useCallback((state: GameState) => {
    setStore(prev => ({ ...prev, gameState: state }));
  }, []);

  const completeMission = useCallback(() => {
    setStore(prev => {
      const nextMission = prev.currentMission + 1;
      const nextProgress = Math.min(100, (nextMission / 5) * 100);
      
      if (nextMission === MissionId.COMPLETE) {
        return { 
          ...prev, 
          currentMission: nextMission, 
          recoveryProgress: 100, 
          gameState: GameState.ENDING,
          storyMessage: STORY_MESSAGES[MissionId.COMPLETE]
        };
      }

      return { 
        ...prev, 
        currentMission: nextMission, 
        recoveryProgress: nextProgress,
        missionTimer: 0,
        storyMessage: STORY_MESSAGES[nextMission] || null,
        gameState: GameState.TRANSITION 
      };
    });

    setTimeout(() => {
      setStore(prev => ({ ...prev, gameState: GameState.PLAYING }));
    }, 4500);
  }, []);

  const collectEnergy = useCallback(() => {
    setStore(prev => ({ ...prev, energyCells: prev.energyCells + 1, score: prev.score + 100 }));
  }, []);

  const collectTrash = useCallback(() => {
    setStore(prev => ({ ...prev, trashCubes: prev.trashCubes + 1, score: prev.score + 50 }));
  }, []);

  const collectDronePart = useCallback(() => {
    setStore(prev => ({ ...prev, droneParts: prev.droneParts + 1, score: prev.score + 200 }));
  }, []);

  const updateTimer = useCallback((delta: number) => {
    setStore(prev => ({ ...prev, missionTimer: prev.missionTimer + delta }));
  }, []);

  return { 
    store, 
    setGameState, 
    toggleCamera,
    completeMission, 
    collectEnergy, 
    collectTrash, 
    collectDronePart,
    updateTimer 
  };
};
