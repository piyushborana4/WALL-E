
import React, { useEffect, useState } from 'react';
import { GameStore, MissionId, GameState, CameraMode } from '../types';
import { MISSIONS } from '../constants';
import { Trophy, Battery, Trash2, Sprout, Radiation, Zap, CheckCircle, Cpu, Camera } from 'lucide-react';

interface UIOverlayProps {
  store: GameStore;
}

const UIOverlay: React.FC<UIOverlayProps> = ({ store }) => {
  const [showSuccess, setShowSuccess] = useState(false);
  const currentMissionData = MISSIONS[store.currentMission];

  useEffect(() => {
    if (store.gameState === GameState.TRANSITION) {
      setShowSuccess(true);
      const timer = setTimeout(() => setShowSuccess(false), 4000);
      return () => clearTimeout(timer);
    }
  }, [store.gameState]);

  if (store.gameState === GameState.ENDING) {
    return (
      <div className="absolute inset-0 flex flex-col items-center justify-center bg-black/90 text-white z-50 p-6 text-center backdrop-blur-xl">
        <h1 className="text-5xl md:text-8xl font-orbitron font-bold text-blue-400 mb-8 animate-pulse tracking-tighter">LIFE RETURNS</h1>
        <p className="text-xl md:text-3xl opacity-80 max-w-3xl font-light mb-12 leading-relaxed">
          The signal reached the Axiom. The clouds are breaking. Earth remembers how to breathe.
        </p>
        <div className="bg-white/5 border border-white/10 p-10 rounded-3xl backdrop-blur-xl">
          <div className="text-4xl font-orbitron font-bold flex items-center justify-center gap-4 mb-4">
            <Trophy className="text-yellow-400 w-12 h-12" /> {store.score}
          </div>
          <div className="text-sm opacity-40 uppercase tracking-[0.4em]">Final Restoration Index</div>
        </div>
        <button 
          onClick={() => window.location.reload()}
          className="mt-16 px-12 py-5 bg-blue-600 hover:bg-blue-500 rounded-full font-bold text-xl transition-all hover:scale-110 active:scale-95 shadow-[0_0_30px_rgba(37,99,235,0.4)]"
        >
          START OVER
        </button>
      </div>
    );
  }

  return (
    <div className="absolute inset-0 pointer-events-none p-6 md:p-10 flex flex-col justify-between text-white z-40">
      
      {/* Cinematic Transition Layer */}
      {store.gameState === GameState.TRANSITION && (
        <div className="absolute inset-0 flex flex-col items-center justify-center bg-black/60 backdrop-blur-md transition-all duration-1000">
          <div className="h-px w-64 bg-gradient-to-r from-transparent via-white/50 to-transparent mb-8" />
          <h3 className="text-blue-400 font-orbitron text-2xl tracking-[0.5em] mb-4 animate-bounce">MISSION COMPLETE</h3>
          <p className="text-white/80 text-xl font-light italic max-w-lg text-center px-4 animate-in fade-in slide-in-from-bottom-4 duration-1000">
            "{store.storyMessage}"
          </p>
          <div className="h-px w-64 bg-gradient-to-r from-transparent via-white/50 to-transparent mt-8" />
        </div>
      )}

      {/* HUD Header */}
      <div className="flex justify-between items-start w-full transition-opacity duration-500" style={{ opacity: store.gameState === GameState.TRANSITION ? 0 : 1 }}>
        <div className="w-64 md:w-80 bg-black/40 backdrop-blur-md p-4 rounded-2xl border border-white/5 shadow-xl">
          <div className="flex items-center gap-3 mb-3">
            <div className="p-2 bg-blue-500/20 rounded-lg">
              <Radiation className="w-5 h-5 text-blue-400 animate-spin-slow" />
            </div>
            <div className="flex flex-col">
              <span className="font-orbitron text-[10px] tracking-[0.2em] opacity-60 uppercase">EVE-S Protocol</span>
              <span className="font-bold text-xl text-blue-400">{Math.round(store.recoveryProgress)}% Restoration</span>
            </div>
          </div>
          <div className="h-1.5 w-full bg-white/10 rounded-full overflow-hidden">
            <div 
              className="h-full bg-gradient-to-r from-blue-600 to-blue-400 shadow-[0_0_15px_rgba(59,130,246,0.5)] transition-all duration-1000 ease-in-out" 
              style={{ width: `${store.recoveryProgress}%` }}
            />
          </div>
        </div>

        <div className="flex flex-col items-end gap-2">
          <div className="bg-black/40 backdrop-blur-md px-6 py-3 rounded-2xl border border-white/5 flex items-center gap-4 shadow-xl">
             <div className="text-right">
               <div className="text-[10px] opacity-40 font-orbitron tracking-widest uppercase">Score</div>
               <div className="text-2xl font-orbitron font-bold text-yellow-400 tabular-nums">{store.score}</div>
             </div>
             <Trophy className="text-yellow-500/80 w-6 h-6" />
          </div>
          
          <div className="bg-black/40 backdrop-blur-md px-4 py-2 rounded-xl border border-white/5 flex items-center gap-3 mt-2 shadow-lg">
             <Camera className="w-4 h-4 text-blue-400" />
             <span className="text-[10px] font-orbitron tracking-widest uppercase opacity-70">
               {store.cameraMode === CameraMode.THIRD_PERSON ? 'Third Person' : 'First Person'}
             </span>
          </div>
        </div>
      </div>

      {/* Objective Tracker */}
      <div className="flex justify-center w-full mb-6 transition-transform duration-700" style={{ transform: store.gameState === GameState.TRANSITION ? 'translateY(100px)' : 'translateY(0)' }}>
        <div className="bg-black/60 backdrop-blur-2xl p-6 md:p-8 rounded-[2rem] border border-white/10 max-w-xl w-full flex items-center gap-6 shadow-2xl relative overflow-hidden group">
          <div className="absolute top-0 left-0 w-1 h-full bg-blue-500/50" />
          
          <div className="p-5 bg-gradient-to-br from-white/10 to-transparent rounded-3xl border border-white/10 group-hover:scale-110 transition-transform duration-500">
            {store.currentMission === MissionId.CLEAN_SECTOR && <Trash2 className="w-8 h-8 text-orange-400" />}
            {store.currentMission === MissionId.PROTECT_PLANT && <Sprout className="w-8 h-8 text-green-400" />}
            {store.currentMission === MissionId.RESTORE_POWER && <Battery className="w-8 h-8 text-yellow-400" />}
            {store.currentMission === MissionId.REPAIR_DRONE && <Cpu className="w-8 h-8 text-cyan-400" />}
            {store.currentMission === MissionId.ACTIVATE_BEACON && <Radiation className="w-8 h-8 text-white" />}
          </div>

          <div className="flex-1">
            <h2 className="text-2xl font-orbitron font-bold tracking-tight mb-1 text-white/95">{currentMissionData.title}</h2>
            <p className="text-sm text-white/50 font-light mb-4 leading-snug">{currentMissionData.description}</p>
            
            <div className="flex items-center gap-4">
               <div className="flex-1 h-2 bg-white/5 rounded-full overflow-hidden border border-white/5">
                  <div 
                    className={`h-full transition-all duration-700 ease-out ${store.currentMission === MissionId.PROTECT_PLANT ? 'bg-green-500' : 'bg-blue-400'}`}
                    style={{ 
                      width: `${(
                        store.currentMission === MissionId.CLEAN_SECTOR ? (store.trashCubes / 5) * 100 : 
                        store.currentMission === MissionId.PROTECT_PLANT ? (store.missionTimer / 30) * 100 : 
                        store.currentMission === MissionId.RESTORE_POWER ? (store.energyCells / 5) * 100 : 
                        store.currentMission === MissionId.REPAIR_DRONE ? (store.droneParts / 3) * 100 : 
                        store.currentMission === MissionId.ACTIVATE_BEACON ? 0 : 0
                      )}%` 
                    }}
                  />
               </div>
               <div className="min-w-[60px] text-right">
                 <span className="text-sm font-mono font-bold text-white/90">
                   {store.currentMission === MissionId.CLEAN_SECTOR ? `${store.trashCubes}/5` : 
                    store.currentMission === MissionId.PROTECT_PLANT ? `${Math.floor(store.missionTimer)}s` : 
                    store.currentMission === MissionId.RESTORE_POWER ? `${store.energyCells}/5` : 
                    store.currentMission === MissionId.REPAIR_DRONE ? `${store.droneParts}/3` : '0/1'}
                 </span>
               </div>
            </div>
          </div>
        </div>
      </div>

      {/* Input Guide */}
      <div className="absolute bottom-10 left-10 flex flex-col gap-2 opacity-30 hover:opacity-100 transition-opacity">
        <div className="flex gap-2">
          <kbd className="px-2 py-1 bg-white/10 rounded border border-white/20 text-[10px]">W</kbd>
          <kbd className="px-2 py-1 bg-white/10 rounded border border-white/20 text-[10px]">A</kbd>
          <kbd className="px-2 py-1 bg-white/10 rounded border border-white/20 text-[10px]">S</kbd>
          <kbd className="px-2 py-1 bg-white/10 rounded border border-white/20 text-[10px]">D</kbd>
          <span className="text-[10px] self-center ml-2">NAVIGATE</span>
        </div>
        <div className="flex gap-2">
          <kbd className="px-2 py-1 bg-white/10 rounded border border-white/20 text-[10px]">SHIFT</kbd>
          <span className="text-[10px] self-center ml-2">TURBO / SPRINT</span>
        </div>
        <div className="flex gap-2">
          <kbd className="px-2 py-1 bg-white/10 rounded border border-white/20 text-[10px]">E</kbd>
          <span className="text-[10px] self-center ml-2">INTERACT</span>
          <kbd className="px-2 py-1 bg-white/10 rounded border border-white/20 text-[10px] ml-4">V</kbd>
          <span className="text-[10px] self-center ml-2">TOGGLE CAMERA</span>
        </div>
      </div>
    </div>
  );
};

export default UIOverlay;
