
import React, { useMemo, useState, useEffect, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { MissionId } from '../types';

/** 
 * Persistent Audio Context to prevent lag from repeated context creation
 */
let sharedAudioCtx: AudioContext | null = null;

const playSound = (type: 'collect' | 'success') => {
  if (!sharedAudioCtx) {
    const AudioContextClass = window.AudioContext || (window as any).webkitAudioContext;
    if (!AudioContextClass) return;
    sharedAudioCtx = new AudioContextClass();
  }
  
  if (sharedAudioCtx.state === 'suspended') {
    sharedAudioCtx.resume();
  }

  const ctx = sharedAudioCtx;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();

  osc.connect(gain);
  gain.connect(ctx.destination);

  if (type === 'collect') {
    osc.type = 'square';
    osc.frequency.setValueAtTime(440, ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(880, ctx.currentTime + 0.1);
    gain.gain.setValueAtTime(0.05, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.1);
    osc.start();
    osc.stop(ctx.currentTime + 0.1);
  } else if (type === 'success') {
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(523.25, ctx.currentTime); 
    osc.frequency.setValueAtTime(659.25, ctx.currentTime + 0.1); 
    osc.frequency.setValueAtTime(783.99, ctx.currentTime + 0.2); 
    osc.frequency.setValueAtTime(1046.50, ctx.currentTime + 0.3); 
    gain.gain.setValueAtTime(0.1, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.6);
    osc.start();
    osc.stop(ctx.currentTime + 0.6);
  }
};

interface MissionManagerProps {
  currentMission: MissionId;
  onEnergyCollect: () => void;
  onTrashCollect: () => void;
  onDroneCollect: () => void;
  onMissionComplete: () => void;
  energyCount: number;
  trashCount: number;
  droneCount: number;
  playerPos: [number, number, number];
  missionTimer: number;
  updateTimer: (d: number) => void;
  interactFlag: boolean;
  resetInteract: () => void;
}

const MissionItem: React.FC<{
  position: THREE.Vector3;
  type: 'energy' | 'trash' | 'dronePart';
  playerPos: [number, number, number];
  onCollect: () => void;
}> = ({ position, type, playerPos, onCollect }) => {
  const meshRef = useRef<THREE.Group>(null);
  const lightRef = useRef<THREE.PointLight>(null);
  const pPosVec = new THREE.Vector3(...playerPos);

  useFrame((state) => {
    if (!meshRef.current) return;
    const dist = pPosVec.distanceTo(position);
    const time = state.clock.getElapsedTime();

    const proximity = THREE.MathUtils.smoothstep(20 - dist, 0, 20);
    const isClose = dist < 6;
    const closeProximity = THREE.MathUtils.smoothstep(6 - dist, 0, 6);
    
    const pulseSpeed = isClose ? 10 : 5;
    const pulse = Math.sin(time * pulseSpeed) * 0.4 + 1.2;
    
    if (lightRef.current) {
      lightRef.current.intensity = (isClose ? 20 : 6) * proximity * pulse;
      lightRef.current.distance = isClose ? 20 : 10;
    }

    if (type === 'energy') {
      meshRef.current.rotation.y = time * (isClose ? 6 : 3);
      meshRef.current.position.y = position.y + Math.sin(time * 5) * 0.3;
      meshRef.current.scale.setScalar(1.0 + proximity * 0.6 * pulse + closeProximity * 0.4);
    } else if (type === 'trash') {
      meshRef.current.rotation.x = Math.sin(time * 0.8) * 0.15;
      meshRef.current.scale.setScalar(1.2 + proximity * 0.4 + closeProximity * 0.3);
    } else if (type === 'dronePart') {
      meshRef.current.rotation.y = time * (isClose ? 8 : 4);
      meshRef.current.rotation.z = Math.cos(time * 3);
      meshRef.current.position.y = position.y + Math.cos(time * 4) * 0.3;
      meshRef.current.scale.setScalar(1.2 + proximity * 0.8 * pulse + closeProximity * 0.5);
    }

    if (dist < 3.0) {
      playSound('collect');
      onCollect();
    }
  });

  return (
    <group ref={meshRef} position={position}>
      {type === 'energy' && (
        <>
          <mesh>
            <octahedronGeometry args={[1.0, 2]} />
            <meshStandardMaterial color="#ffff00" emissive="#ffff00" emissiveIntensity={15} transparent opacity={0.7} metalness={1} roughness={0} />
          </mesh>
          <mesh>
            <octahedronGeometry args={[0.5, 0]} />
            <meshBasicMaterial color="#ffffff" />
          </mesh>
          <pointLight ref={lightRef} color="#ffff00" intensity={10} distance={12} />
        </>
      )}
      {type === 'trash' && (
        <>
          <mesh castShadow>
            <boxGeometry args={[1.5, 1.5, 1.5]} />
            <meshStandardMaterial color="#4a382e" roughness={0.8} metalness={0.2} />
          </mesh>
          <mesh>
            <boxGeometry args={[1.6, 1.6, 1.6]} />
            <meshStandardMaterial color="#e6a15c" emissive="#e6a15c" emissiveIntensity={3} wireframe transparent opacity={0.4} />
          </mesh>
          <pointLight ref={lightRef} color="#e6a15c" intensity={3} distance={8} />
        </>
      )}
      {type === 'dronePart' && (
        <>
          <mesh castShadow>
            <torusKnotGeometry args={[0.5, 0.18, 64, 16]} />
            <meshStandardMaterial color="#00e5ff" emissive="#00e5ff" emissiveIntensity={10} metalness={1} roughness={0.1} />
          </mesh>
          <pointLight ref={lightRef} color="#00e5ff" intensity={12} distance={15} />
        </>
      )}
    </group>
  );
};

const MissionManager: React.FC<MissionManagerProps> = ({
  currentMission,
  onEnergyCollect,
  onTrashCollect,
  onDroneCollect,
  onMissionComplete,
  energyCount,
  trashCount,
  droneCount,
  playerPos,
  missionTimer,
  updateTimer,
  interactFlag,
  resetInteract
}) => {
  const pPos = useRef(new THREE.Vector3());
  const [cells, setCells] = useState<{ id: number, pos: THREE.Vector3 }[]>([]);
  const [trash, setTrash] = useState<{ id: number, pos: THREE.Vector3 }[]>([]);
  const [droneParts, setDroneParts] = useState<{ id: number, pos: THREE.Vector3 }[]>([]);
  const [debris, setDebris] = useState<{ id: number, pos: THREE.Vector3, vel: number }[]>([]);
  const lastMissionRef = useRef(currentMission);

  useEffect(() => {
    if (currentMission !== lastMissionRef.current) {
      playSound('success');
      lastMissionRef.current = currentMission;
    }
  }, [currentMission]);

  useEffect(() => {
    if (currentMission === MissionId.RESTORE_POWER && cells.length === 0) {
      setCells(Array.from({ length: 5 }, (_, i) => ({ id: i, pos: new THREE.Vector3((Math.random() - 0.5) * 160, 1.2, (Math.random() - 0.5) * 160) })));
    }
    if (currentMission === MissionId.CLEAN_SECTOR && trash.length === 0) {
      setTrash(Array.from({ length: 5 }, (_, i) => ({ id: i, pos: new THREE.Vector3((Math.random() - 0.5) * 160, 0.8, (Math.random() - 0.5) * 160) })));
    }
    if (currentMission === MissionId.REPAIR_DRONE && droneParts.length === 0) {
      setDroneParts(Array.from({ length: 3 }, (_, i) => ({ id: i, pos: new THREE.Vector3((Math.random() - 0.5) * 160, 1.2, (Math.random() - 0.5) * 160) })));
    }
  }, [currentMission, cells.length, trash.length, droneParts.length]);

  useFrame((state, delta) => {
    pPos.current.set(...playerPos);
    if (currentMission === MissionId.CLEAN_SECTOR && trashCount >= 5) onMissionComplete();
    if (currentMission === MissionId.PROTECT_PLANT) {
      updateTimer(delta);
      if (missionTimer >= 30) onMissionComplete();
      if (Math.random() < 0.08 && debris.length < 20) {
        setDebris(prev => [...prev, {
          id: Math.random(),
          pos: new THREE.Vector3((Math.random() - 0.5) * 60, 60, (Math.random() - 0.5) * 60),
          vel: 15 + Math.random() * 20
        }]);
      }
      setDebris(prev => prev
        .map(d => ({ ...d, pos: new THREE.Vector3(d.pos.x, d.pos.y - d.vel * delta, d.pos.z) }))
        .filter(d => d.pos.y > 0)
      );
    }
    if (currentMission === MissionId.RESTORE_POWER) {
      const stationPos = new THREE.Vector3(35, 0, 35);
      if (energyCount >= 5 && pPos.current.distanceTo(stationPos) < 6 && interactFlag) {
        onMissionComplete();
        resetInteract();
      }
    }
    if (currentMission === MissionId.REPAIR_DRONE && droneCount >= 3) onMissionComplete();
    if (currentMission === MissionId.ACTIVATE_BEACON) {
      const beaconPos = new THREE.Vector3(0, 0, 80);
      if (pPos.current.distanceTo(beaconPos) < 6 && interactFlag) {
        onMissionComplete();
        resetInteract();
      }
    }
  });

  return (
    <group>
      {currentMission === MissionId.RESTORE_POWER && (
        <group position={[35, 0, 35]}>
          <mesh position={[0, 2.0, 0]}>
            <cylinderGeometry args={[4, 4.5, 4, 16]} />
            <meshStandardMaterial color={energyCount >= 5 ? "#4facfe" : "#222"} emissive={energyCount >= 5 ? "#4facfe" : "#000"} emissiveIntensity={12} metalness={1} />
          </mesh>
          <pointLight position={[0, 4, 0]} color="#4facfe" intensity={energyCount >= 5 ? 20 : 0} />
        </group>
      )}

      {cells.map(c => (
        <MissionItem key={c.id} position={c.pos} type="energy" playerPos={playerPos} onCollect={() => {
          onEnergyCollect();
          setCells(prev => prev.filter(item => item.id !== c.id));
        }} />
      ))}
      {trash.map(t => (
        <MissionItem key={t.id} position={t.pos} type="trash" playerPos={playerPos} onCollect={() => {
          onTrashCollect();
          setTrash(prev => prev.filter(item => item.id !== t.id));
        }} />
      ))}
      {droneParts.map(p => (
        <MissionItem key={p.id} position={p.pos} type="dronePart" playerPos={playerPos} onCollect={() => {
          onDroneCollect();
          setDroneParts(prev => prev.filter(item => item.id !== p.id));
        }} />
      ))}

      {(currentMission >= MissionId.PROTECT_PLANT) && (
        <group position={[0, 0, 0]}>
          <mesh position={[0, 0.7, 0]}>
            <sphereGeometry args={[1.0, 32, 32, 0, Math.PI * 2, 0, Math.PI * 0.5]} />
            <meshStandardMaterial color="#4caf50" emissive="#4caf50" emissiveIntensity={5} transparent opacity={0.6} />
          </mesh>
          <pointLight color="#4caf50" intensity={10} distance={20} />
          {debris.map(d => (
            <mesh key={d.id} position={d.pos.toArray()} castShadow>
              <dodecahedronGeometry args={[1.5]} />
              <meshStandardMaterial color="#111" roughness={1} />
            </mesh>
          ))}
        </group>
      )}

      {currentMission === MissionId.ACTIVATE_BEACON && (
        <group position={[0, 0, 80]}>
          <mesh position={[0, 15, 0]} castShadow>
            <cylinderGeometry args={[0.8, 1.8, 30, 24]} />
            <meshStandardMaterial color="#0a0a0a" metalness={1} />
          </mesh>
          <mesh position={[0, 31, 0]}>
            <sphereGeometry args={[2.5, 32, 32]} />
            <meshStandardMaterial color="#fff" emissive="#fff" emissiveIntensity={20} />
          </mesh>
          <pointLight position={[0, 31, 0]} color="#fff" intensity={40} distance={150} />
        </group>
      )}
    </group>
  );
};

export default MissionManager;
