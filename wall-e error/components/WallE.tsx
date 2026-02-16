
import React, { useRef, useState, useEffect, useMemo } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { GameState, CameraMode } from '../types';
import { STATIC_BUILDINGS, getGroundHeight } from '../constants';

interface WallEProps {
  gameState: GameState;
  cameraMode: CameraMode;
  position?: [number, number, number];
  onUpdatePosition: (pos: [number, number, number]) => void;
  onInteract: () => void;
  onToggleCamera: () => void;
}

const createWeatheringTexture = () => {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#aaa';
  ctx.fillRect(0, 0, size, size);
  for (let i = 0; i < 200; i++) {
    ctx.strokeStyle = `rgba(255, 255, 255, ${Math.random() * 0.3})`;
    ctx.lineWidth = Math.random() * 3;
    ctx.beginPath();
    const x = Math.random() * size;
    const y = Math.random() * size;
    ctx.moveTo(x, y);
    ctx.lineTo(x + (Math.random() - 0.5) * 60, y + (Math.random() - 0.5) * 60);
    ctx.stroke();
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(2, 2);
  return texture;
};

const WallE: React.FC<WallEProps> = ({ 
  gameState, 
  cameraMode, 
  position = [0, 0, 0], 
  onUpdatePosition, 
  onInteract,
  onToggleCamera
}) => {
  const group = useRef<THREE.Group>(null);
  const headRef = useRef<THREE.Group>(null);
  const armLRef = useRef<THREE.Group>(null);
  const armRRef = useRef<THREE.Group>(null);
  const trackLRef = useRef<THREE.Mesh>(null);
  const trackRRef = useRef<THREE.Mesh>(null);
  const bodyRef = useRef<THREE.Mesh>(null);
  const lightTargetRef = useRef<THREE.Object3D>(new THREE.Object3D());
  const { camera } = useThree();
  
  const velocity = useRef(new THREE.Vector3());
  const rotation = useRef(0);
  const [keys, setKeys] = useState<Record<string, boolean>>({});

  // Double-tap logic
  const lastPressTime = useRef<number>(0);
  const [isHyperTurbo, setIsHyperTurbo] = useState(false);
  const turboTimeout = useRef<ReturnType<typeof setTimeout> | null>(null);

  const weatheringTex = useMemo(() => createWeatheringTexture(), []);

  // Collision Radius
  const WALL_E_RADIUS = 1.2;

  useEffect(() => {
    const handleDown = (e: KeyboardEvent) => {
      if (e.code === 'KeyW' || e.code === 'ArrowUp') {
        const now = Date.now();
        if (now - lastPressTime.current < 250) {
          setIsHyperTurbo(true);
          if (turboTimeout.current) clearTimeout(turboTimeout.current);
          turboTimeout.current = setTimeout(() => setIsHyperTurbo(false), 2000);
        }
        lastPressTime.current = now;
      }

      setKeys(k => ({ ...k, [e.code]: true }));
      if (e.code === 'KeyE') onInteract();
      if (e.code === 'KeyC' || e.code === 'KeyV') onToggleCamera();
    };

    const handleUp = (e: KeyboardEvent) => {
      setKeys(k => ({ ...k, [e.code]: false }));
      if (e.code === 'KeyW' || e.code === 'ArrowUp') {
        setIsHyperTurbo(false);
      }
    };

    window.addEventListener('keydown', handleDown);
    window.addEventListener('keyup', handleUp);
    return () => {
      window.removeEventListener('keydown', handleDown);
      window.removeEventListener('keyup', handleUp);
    };
  }, [onInteract, onToggleCamera]);

  /**
   * Checks if a point collides with static buildings
   */
  const checkCollisions = (x: number, z: number): boolean => {
    for (const b of STATIC_BUILDINGS) {
      // Simple AABB collision check with radius padding
      const halfW = b.w / 2 + WALL_E_RADIUS;
      if (
        x > b.x - halfW && x < b.x + halfW &&
        z > b.z - halfW && z < b.z + halfW
      ) {
        return true;
      }
    }
    // World boundary
    if (Math.abs(x) > 280 || Math.abs(z) > 280) return true;
    
    return false;
  };

  useFrame((state, delta) => {
    if (!group.current) return;

    if (gameState === GameState.PLAYING) {
      const isSprinting = keys['ShiftLeft'] || keys['ShiftRight'] || isHyperTurbo;
      const baseMoveSpeed = 14;
      const speedMult = isHyperTurbo ? 2.5 : (isSprinting ? 2.0 : 1.0);
      const moveSpeed = baseMoveSpeed * speedMult;
      
      const accel = isSprinting ? 22 : 16;
      const turnSpeed = isSprinting ? 5.5 : 4.0;

      let inputY = 0;
      if (keys['KeyW'] || keys['ArrowUp']) inputY += 1;
      if (keys['KeyS'] || keys['ArrowDown']) inputY -= 1;

      let inputX = 0;
      if (keys['KeyA'] || keys['ArrowLeft']) inputX += 1;
      if (keys['KeyD'] || keys['ArrowRight']) inputX -= 1;

      if (inputX !== 0) {
        rotation.current += inputX * turnSpeed * delta;
        group.current.rotation.y = rotation.current;
      }

      const targetVel = inputY * moveSpeed;
      velocity.current.z = THREE.MathUtils.lerp(velocity.current.z, targetVel, accel * delta);

      const dir = new THREE.Vector3(0, 0, 1).applyAxisAngle(new THREE.Vector3(0, 1, 0), rotation.current);
      
      // Calculate Next Potential Positions
      const nextX = group.current.position.x + dir.x * velocity.current.z * delta;
      const nextZ = group.current.position.z + dir.z * velocity.current.z * delta;

      // Obstacle Collision Handling
      // We check X and Z separately to allow sliding along walls
      let finalX = group.current.position.x;
      let finalZ = group.current.position.z;

      if (!checkCollisions(nextX, group.current.position.z)) {
        finalX = nextX;
      }
      if (!checkCollisions(group.current.position.x, nextZ)) {
        finalZ = nextZ;
      }

      group.current.position.x = finalX;
      group.current.position.z = finalZ;

      // DYNAMIC GROUND FOLLOWING
      const groundH = getGroundHeight(group.current.position.x, group.current.position.z);
      // Use vertical smoothing for a suspension-like feel
      group.current.position.y = THREE.MathUtils.lerp(group.current.position.y, groundH + 0.1, 0.2); 

      onUpdatePosition([group.current.position.x, group.current.position.y, group.current.position.z]);

      // Camera Logic
      if (cameraMode === CameraMode.THIRD_PERSON) {
        const camDistance = isSprinting ? -18 : -14;
        const camHeight = isSprinting ? 8 : 7;
        const idealOffset = new THREE.Vector3(0, camHeight, camDistance).applyAxisAngle(new THREE.Vector3(0, 1, 0), rotation.current);
        idealOffset.add(group.current.position);
        const idealLookat = new THREE.Vector3(0, 2.5, 4).applyAxisAngle(new THREE.Vector3(0, 1, 0), rotation.current);
        idealLookat.add(group.current.position);
        camera.position.lerp(idealOffset, 0.1);
        camera.lookAt(idealLookat);
      } else {
        const headWorldPos = new THREE.Vector3();
        headRef.current?.getWorldPosition(headWorldPos);
        const lookDir = new THREE.Vector3(0, 0.2, 6).applyAxisAngle(new THREE.Vector3(0, 1, 0), rotation.current);
        camera.position.lerp(headWorldPos.add(new THREE.Vector3(0, 0.4, 0.3).applyAxisAngle(new THREE.Vector3(0, 1, 0), rotation.current)), 0.25);
        camera.lookAt(headWorldPos.clone().add(lookDir));
      }

      if (lightTargetRef.current) {
        const lookDir = new THREE.Vector3(0, -1, 15).applyAxisAngle(new THREE.Vector3(0, 1, 0), rotation.current);
        lightTargetRef.current.position.copy(group.current.position).add(lookDir);
      }
    }

    const time = state.clock.getElapsedTime();
    const isMoving = Math.abs(velocity.current.z) > 0.1;
    const sprintingActive = (keys['ShiftLeft'] || keys['ShiftRight'] || isHyperTurbo) && isMoving;

    if (headRef.current) {
      headRef.current.position.y = 1.35 + Math.sin(time * (sprintingActive ? 3 : 1.5)) * 0.05;
      headRef.current.rotation.z = Math.sin(time * (sprintingActive ? 1.6 : 0.8)) * 0.08;
    }

    const bobFreq = isHyperTurbo ? 35 : (sprintingActive ? 28 : (isMoving ? 18 : 3));
    const bobAmp = isHyperTurbo ? 0.1 : (sprintingActive ? 0.06 : (isMoving ? 0.03 : 0.008));
    if (trackLRef.current) trackLRef.current.position.y = 0.35 + Math.sin(time * bobFreq) * bobAmp;
    if (trackRRef.current) trackRRef.current.position.y = 0.35 + Math.sin(time * bobFreq + 0.5) * bobAmp;
    if (bodyRef.current) bodyRef.current.position.y = 0.65 + Math.sin(time * bobFreq) * bobAmp * 0.5;
  });

  return (
    <group ref={group} position={position}>
      <primitive object={lightTargetRef.current} />
      
      <pointLight position={[0, 0.8, 0]} intensity={isHyperTurbo ? 15 : 8} distance={10} color={isHyperTurbo ? "#00e5ff" : "#ffd700"} />
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.05, 0]}>
        <ringGeometry args={[1.8, 2.0, 32]} />
        <meshBasicMaterial color={isHyperTurbo ? "#00e5ff" : "#ffd700"} transparent opacity={0.4} side={THREE.DoubleSide} />
      </mesh>

      <mesh ref={bodyRef} position={[0, 0.65, 0]} castShadow>
        <boxGeometry args={[1.4, 1.2, 1.4]} />
        <meshPhysicalMaterial 
          color="#d49e1a" 
          roughnessMap={weatheringTex} 
          metalness={0.9} 
          roughness={0.4} 
          envMapIntensity={2.0} 
        />
      </mesh>
      
      <group ref={headRef} position={[0, 1.35, 0]}>
        <spotLight 
          position={[0, 0.4, 0.3]} 
          intensity={25} 
          distance={40} 
          angle={0.8} 
          penumbra={0.5} 
          color="#fffaf0" 
          target={lightTargetRef.current} 
          castShadow 
        />
        <mesh position={[0, 0.35, 0]} castShadow>
          <boxGeometry args={[1.0, 0.5, 0.45]} />
          <meshPhysicalMaterial color="#d49e1a" roughnessMap={weatheringTex} metalness={0.9} roughness={0.4} />
        </mesh>
        <mesh position={[-0.32, 0.4, 0.25]} castShadow>
          <cylinderGeometry args={[0.18, 0.18, 0.15, 24]} rotation={[Math.PI / 2, 0, 0]} />
          <meshStandardMaterial color="#111" emissive="#4facfe" emissiveIntensity={10} metalness={1} />
        </mesh>
        <mesh position={[0.32, 0.4, 0.25]} castShadow>
          <cylinderGeometry args={[0.18, 0.18, 0.15, 24]} rotation={[Math.PI / 2, 0, 0]} />
          <meshStandardMaterial color="#111" emissive="#4facfe" emissiveIntensity={10} metalness={1} />
        </mesh>
      </group>

      <mesh ref={trackLRef} position={[-0.8, 0.35, 0]} castShadow>
        <boxGeometry args={[0.3, 0.7, 1.6]} />
        <meshStandardMaterial color="#1a1a1a" metalness={0.9} roughness={0.6} />
      </mesh>
      <mesh ref={trackRRef} position={[0.8, 0.35, 0]} castShadow>
        <boxGeometry args={[0.3, 0.7, 1.6]} />
        <meshStandardMaterial color="#1a1a1a" metalness={0.9} roughness={0.6} />
      </mesh>

      <group ref={armLRef} position={[-0.75, 1.0, 0.4]}>
        <mesh castShadow><boxGeometry args={[0.18, 0.18, 0.7]} /><meshPhysicalMaterial color="#555" metalness={1} /></mesh>
      </group>
      <group ref={armRRef} position={[0.75, 1.0, 0.4]}>
        <mesh castShadow><boxGeometry args={[0.18, 0.18, 0.7]} /><meshPhysicalMaterial color="#555" metalness={1} /></mesh>
      </group>
    </group>
  );
};

export default WallE;
