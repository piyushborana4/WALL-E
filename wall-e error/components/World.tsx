
import React, { useMemo, useRef, useEffect } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { Sky, Stars, ContactShadows } from '@react-three/drei';
import { COLORS, STATIC_BUILDINGS, getGroundHeight } from '../constants';

interface WorldProps {
  progress: number; // 0 to 100
}

/**
 * Procedural Audio System for Ambient Atmosphere
 */
const AmbientAudio: React.FC<{ progress: number }> = ({ progress }) => {
  const audioCtxRef = useRef<AudioContext | null>(null);
  const windGainRef = useRef<GainNode | null>(null);

  useEffect(() => {
    const AudioContextClass = window.AudioContext || (window as any).webkitAudioContext;
    const ctx = new AudioContextClass();
    audioCtxRef.current = ctx;

    const bufferSize = 2 * ctx.sampleRate;
    const noiseBuffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const output = noiseBuffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      output[i] = Math.random() * 2 - 1;
    }

    const noiseSource = ctx.createBufferSource();
    noiseSource.buffer = noiseBuffer;
    noiseSource.loop = true;

    const windFilter = ctx.createBiquadFilter();
    windFilter.type = 'lowpass';
    windFilter.frequency.value = 450;
    windFilter.Q.value = 5;

    const windGain = ctx.createGain();
    windGain.gain.value = 0.05; 
    windGainRef.current = windGain;

    const gustOsc = ctx.createOscillator();
    const gustGain = ctx.createGain();
    gustOsc.frequency.value = 0.15; 
    gustGain.gain.value = 150; 
    gustOsc.connect(gustGain);
    gustGain.connect(windFilter.frequency);

    noiseSource.connect(windFilter);
    windFilter.connect(windGain);
    windGain.connect(ctx.destination);
    
    noiseSource.start();
    gustOsc.start();

    const humOsc = ctx.createOscillator();
    const humGain = ctx.createGain();
    const humFilter = ctx.createBiquadFilter();

    humOsc.type = 'triangle';
    humOsc.frequency.value = 55; 
    humFilter.type = 'lowpass';
    humFilter.frequency.value = 120;
    humGain.gain.value = 0.02; 

    humOsc.connect(humFilter);
    humFilter.connect(humGain);
    humGain.connect(ctx.destination);
    humOsc.start();

    const resumeAudio = () => {
      if (ctx.state === 'suspended') {
        ctx.resume();
      }
    };
    window.addEventListener('mousedown', resumeAudio);
    window.addEventListener('keydown', resumeAudio);

    return () => {
      ctx.close();
      window.removeEventListener('mousedown', resumeAudio);
      window.removeEventListener('keydown', resumeAudio);
    };
  }, []);

  useEffect(() => {
    if (windGainRef.current && audioCtxRef.current) {
      const dustStormFactor = 1 - progress / 100;
      const targetGain = 0.04 + dustStormFactor * 0.18;
      windGainRef.current.gain.setTargetAtTime(targetGain, audioCtxRef.current.currentTime, 1.5);
    }
  }, [progress]);

  return null;
};

/**
 * Creates high-fidelity procedural textures with more contrast and detail.
 */
const createGroundTextures = (size = 1024) => {
  const diffuseCanvas = document.createElement('canvas');
  diffuseCanvas.width = diffuseCanvas.height = size;
  const dCtx = diffuseCanvas.getContext('2d')!;

  const normalCanvas = document.createElement('canvas');
  normalCanvas.width = normalCanvas.height = size;
  const nCtx = normalCanvas.getContext('2d')!;

  const roughCanvas = document.createElement('canvas');
  roughCanvas.width = roughCanvas.height = size;
  const rCtx = roughCanvas.getContext('2d')!;

  dCtx.fillStyle = '#665544';
  dCtx.fillRect(0, 0, size, size);
  for (let i = 0; i < 50000; i++) {
    const x = Math.random() * size;
    const y = Math.random() * size;
    const s = Math.random() * 2 + 0.5;
    const c = Math.random() * 80 + 80;
    dCtx.fillStyle = `rgb(${c},${c * 0.9},${c * 0.8})`;
    dCtx.fillRect(x, y, s, s);
  }

  rCtx.fillStyle = '#999'; 
  rCtx.fillRect(0, 0, size, size);
  for (let i = 0; i < 300; i++) {
    const x = Math.random() * size;
    const y = Math.random() * size;
    const rad = Math.random() * 80 + 10;
    const grad = rCtx.createRadialGradient(x, y, 0, x, y, rad);
    const v = Math.random() * 200 + 20;
    grad.addColorStop(0, `rgba(${v},${v},${v}, 0.7)`);
    grad.addColorStop(1, 'rgba(0,0,0,0)');
    rCtx.fillStyle = grad;
    rCtx.fillRect(x - rad, y - rad, rad * 2, rad * 2);
  }

  nCtx.fillStyle = 'rgb(128, 128, 255)';
  nCtx.fillRect(0, 0, size, size);
  for (let i = 0; i < 3000; i++) {
    const x = Math.random() * size;
    const y = Math.random() * size;
    const s = Math.random() * 5 + 1;
    const r = Math.floor(Math.random() * 40 + 108);
    const g = Math.floor(Math.random() * 40 + 108);
    nCtx.fillStyle = `rgb(${r}, ${g}, 255)`;
    nCtx.beginPath();
    nCtx.arc(x, y, s, 0, Math.PI * 2);
    nCtx.fill();
  }

  const diffuse = new THREE.CanvasTexture(diffuseCanvas);
  diffuse.wrapS = diffuse.wrapT = THREE.RepeatWrapping;
  
  const roughness = new THREE.CanvasTexture(roughCanvas);
  roughness.wrapS = roughness.wrapT = THREE.RepeatWrapping;

  const normal = new THREE.CanvasTexture(normalCanvas);
  normal.wrapS = normal.wrapT = THREE.RepeatWrapping;

  return { diffuse, roughness, normal };
};

const World: React.FC<WorldProps> = ({ progress }) => {
  const p = progress / 100;

  const currentFogColor = useMemo(() => {
    const desolate = new THREE.Color('#887766'); 
    const recovered = new THREE.Color('#77aaff'); 
    return desolate.clone().lerp(recovered, p);
  }, [p]);

  const dirLightColor = useMemo(() => {
    const warm = new THREE.Color('#fff0dd'); 
    const white = new THREE.Color('#ffffff'); 
    return warm.clone().lerp(white, p);
  }, [p]);

  const ambientIntensity = 0.8 + p * 0.4; 
  const dirLightIntensity = 2.5 + p * 1.5;

  const skyParams = useMemo(() => ({
    turbidity: THREE.MathUtils.lerp(10, 0.1, p),
    rayleigh: THREE.MathUtils.lerp(6, 1.5, p),
    mieCoefficient: THREE.MathUtils.lerp(0.005, 0.001, p),
    mieDirectionalG: THREE.MathUtils.lerp(0.85, 0.7, p),
  }), [p]);

  const groundData = useMemo(() => {
    const size = 600;
    const segments = 150; 
    const geometry = new THREE.PlaneGeometry(size, size, segments, segments);
    
    const vertices = geometry.attributes.position.array;
    const colors = new Float32Array(vertices.length);
    
    const desolateCol = new THREE.Color('#5c4a3d');
    const desolateVar = new THREE.Color('#7a6654');
    const recoveredCol = new THREE.Color('#2d4f29');
    const recoveredVar = new THREE.Color('#4e7a48');
    
    const finalBase = desolateCol.clone().lerp(recoveredCol, p);
    const finalVar = desolateVar.clone().lerp(recoveredVar, p);

    for (let i = 0; i < vertices.length; i += 3) {
      const x = vertices[i];
      const z = vertices[i + 1]; 
      const h = getGroundHeight(x, z);
      vertices[i + 2] = h;

      const noise = (Math.sin(x * 0.2) + Math.cos(z * 0.2)) * 0.5 + 0.5;
      const mixFactor = THREE.MathUtils.clamp(noise + (h * 0.1), 0, 1);
      const c = finalBase.clone().lerp(finalVar, mixFactor);
      
      colors[i] = c.r;
      colors[i + 1] = c.g;
      colors[i + 2] = c.b;
    }
    
    geometry.computeVertexNormals();
    return { geometry, colors };
  }, [p]);

  const textures = useMemo(() => {
    const t = createGroundTextures();
    const repeat = 96; 
    t.diffuse.repeat.set(repeat, repeat);
    t.roughness.repeat.set(repeat, repeat);
    t.normal.repeat.set(repeat, repeat);
    return t;
  }, []);

  return (
    <>
      <AmbientAudio progress={progress} />
      <color attach="background" args={[currentFogColor.getStyle()]} />
      <fog attach="fog" args={[currentFogColor.getStyle(), 10, 180]} />
      
      <Sky 
        distance={450000} 
        sunPosition={[25, 40, 15]} 
        inclination={0.5} 
        azimuth={0.25} 
        {...skyParams}
      />
      
      <ambientLight intensity={ambientIntensity} />
      <directionalLight 
        position={[40, 80, 40]} 
        intensity={dirLightIntensity} 
        castShadow 
        shadow-mapSize={[2048, 2048]}
        shadow-camera-left={-150}
        shadow-camera-right={150}
        shadow-camera-top={150}
        shadow-camera-bottom={-150}
        shadow-bias={-0.0005}
        color={dirLightColor}
      />

      <AtmosphericWeather progress={progress} />

      <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow position={[0, 0, 0]} geometry={groundData.geometry}>
        <bufferAttribute
          attach="geometry-attributes-color"
          count={groundData.colors.length / 3}
          array={groundData.colors}
          itemSize={3}
        />
        <meshStandardMaterial 
          vertexColors 
          map={textures.diffuse}
          roughnessMap={textures.roughness}
          normalMap={textures.normal}
          normalScale={new THREE.Vector2(1.2, 1.2)}
          roughness={0.8} 
          metalness={0.15} 
          envMapIntensity={1.5 + p * 1.5}
        />
      </mesh>
      
      <Pebbles progress={progress} />
      <ScrapDebris progress={progress} />
      
      <ContactShadows 
        position={[0, 0.02, 0]} 
        opacity={0.25} 
        scale={300} 
        blur={4.0} 
        far={30} 
        resolution={1024} 
        color="#000" 
      />

      {STATIC_BUILDINGS.map(b => (
        <mesh key={b.id} position={[b.x, b.h / 2, b.z]} rotation={[0, b.rotation, 0]} castShadow receiveShadow>
          <boxGeometry args={[b.w, b.h, b.w]} />
          <meshStandardMaterial color="#333" roughness={0.9} metalness={0.1} />
        </mesh>
      ))}

      {progress > 25 && <Nature progress={progress} />}
      
      <Stars 
        radius={200} 
        depth={100} 
        count={12000} 
        factor={7} 
        saturation={0} 
        fade 
        speed={1.5} 
      />
    </>
  );
};

/**
 * Atmospheric Weather System
 */
const AtmosphericWeather: React.FC<{ progress: number }> = ({ progress }) => {
  const count = 1500;
  const mesh = useRef<THREE.Points>(null);
  const p = progress / 100;

  const dustFactor = Math.max(0, 1 - p * 1.5); 
  const rainFactor = Math.max(0, (p - 0.6) * 2.5); 
  const opacity = 0.15 + (dustFactor * 0.4) + (rainFactor * 0.4);

  const particles = useMemo(() => {
    const pos = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      pos[i * 3] = (Math.random() - 0.5) * 200;
      pos[i * 3 + 1] = Math.random() * 50;
      pos[i * 3 + 2] = (Math.random() - 0.5) * 200;
    }
    return { pos };
  }, []);

  useFrame((state, delta) => {
    if (!mesh.current) return;
    const positions = mesh.current.geometry.attributes.position.array as Float32Array;
    const time = state.clock.getElapsedTime();

    for (let i = 0; i < count; i++) {
      const i3 = i * 3;
      
      const dustX = Math.sin(time * 0.5 + i) * 2 * delta;
      const dustY = Math.cos(time * 0.3 + i) * 1 * delta;
      const dustZ = 15 * delta; 
      
      const rainY = -40 * delta;
      
      positions[i3] += dustX * dustFactor;
      positions[i3 + 1] += (dustY * dustFactor) + (rainY * rainFactor);
      positions[i3 + 2] += dustZ * dustFactor;

      if (positions[i3 + 1] < 0) positions[i3 + 1] = 50;
      if (positions[i3 + 1] > 50) positions[i3 + 1] = 0;
      if (positions[i3] < -100) positions[i3] = 100;
      if (positions[i3] > 100) positions[i3] = -100;
      if (positions[i3 + 2] < -100) positions[i3 + 2] = 100;
      if (positions[i3 + 2] > 100) positions[i3 + 2] = -100;
    }
    mesh.current.geometry.attributes.position.needsUpdate = true;
  });

  const weatherColor = useMemo(() => {
    const dust = new THREE.Color("#e6b38c"); 
    const rain = new THREE.Color("#cceeff");
    return dust.clone().lerp(rain, rainFactor > 0 ? p : 0);
  }, [p, rainFactor]);

  return (
    <points ref={mesh}>
      <bufferGeometry>
        <bufferAttribute 
          attach="attributes-position" 
          count={count} 
          array={particles.pos} 
          itemSize={3} 
        />
      </bufferGeometry>
      <pointsMaterial 
        size={rainFactor > 0.1 ? 0.12 : 0.25} 
        color={weatherColor} 
        transparent 
        opacity={opacity} 
        sizeAttenuation 
        blending={THREE.AdditiveBlending}
        depthWrite={false}
      />
    </points>
  );
};

const ScrapDebris: React.FC<{ progress: number }> = ({ progress }) => {
  const count = 200;
  const mesh = useRef<THREE.InstancedMesh>(null);
  const tempObject = new THREE.Object3D();

  const colorDesolate = new THREE.Color('#777');
  const colorRecovered = new THREE.Color('#444');
  const currentColor = useMemo(() => colorDesolate.clone().lerp(colorRecovered, progress / 100), [progress]);

  React.useEffect(() => {
    if (!mesh.current) return;
    for (let i = 0; i < count; i++) {
      const x = (Math.random() - 0.5) * 300;
      const z = (Math.random() - 0.5) * 300;
      const dist = Math.sqrt(x*x + z*z);
      
      if (dist < 40) {
        tempObject.position.set(0, -100, 0); 
      } else {
        const s = 0.3 + Math.random() * 0.8;
        tempObject.position.set(x, s * 0.1, z);
        tempObject.rotation.set(Math.random() * Math.PI, Math.random() * Math.PI, Math.random() * Math.PI);
        tempObject.scale.set(s, s, s);
      }
      tempObject.updateMatrix();
      mesh.current.setMatrixAt(i, tempObject.matrix);
    }
    mesh.current.instanceMatrix.needsUpdate = true;
  }, []);

  return (
    <instancedMesh ref={mesh} args={[undefined, undefined, count]} castShadow receiveShadow>
      <boxGeometry args={[1, 0.1, 0.5]} />
      <meshStandardMaterial color={currentColor} roughness={0.3} metalness={0.8} />
    </instancedMesh>
  );
};

const Pebbles: React.FC<{ progress: number }> = ({ progress }) => {
  const count = 800;
  const mesh = useRef<THREE.InstancedMesh>(null);
  const tempObject = new THREE.Object3D();

  const colorA = new THREE.Color('#6b4c34');
  const colorB = new THREE.Color('#3d6b34');
  const currentColor = useMemo(() => colorA.clone().lerp(colorB, progress / 100), [progress]);

  React.useEffect(() => {
    if (!mesh.current) return;
    for (let i = 0; i < count; i++) {
      const x = (Math.random() - 0.5) * 350;
      const z = (Math.random() - 0.5) * 350;
      if (Math.sqrt(x*x + z*z) < 35) {
        tempObject.position.set(0, -10, 0);
      } else {
        const s = 0.05 + Math.random() * 0.25;
        tempObject.position.set(x, s * 0.5, z);
        tempObject.rotation.set(Math.random() * Math.PI, Math.random() * Math.PI, Math.random() * Math.PI);
        tempObject.scale.set(s, s, s);
      }
      tempObject.updateMatrix();
      mesh.current.setMatrixAt(i, tempObject.matrix);
    }
    mesh.current.instanceMatrix.needsUpdate = true;
  }, []);

  return (
    <instancedMesh ref={mesh} args={[undefined, undefined, count]} castShadow receiveShadow>
      <dodecahedronGeometry args={[1, 0]} />
      <meshStandardMaterial color={currentColor} roughness={1} />
    </instancedMesh>
  );
};

const Nature: React.FC<{ progress: number }> = ({ progress }) => {
  const count = Math.floor((progress - 20) * 8);
  const plants = useMemo(() => {
    const items = [];
    for (let i = 0; i < count; i++) {
      items.push({
        x: (Math.random() - 0.5) * 200,
        z: (Math.random() - 0.5) * 200,
        scale: 0.5 + Math.random() * 1.5,
        rot: Math.random() * Math.PI,
        id: i
      });
    }
    return items;
  }, [count]);

  return (
    <group>
      {plants.map(p => (
        <mesh key={p.id} position={[p.x, 0.2, p.z]} scale={p.scale} rotation={[0, p.rot, 0]} castShadow>
          <coneGeometry args={[0.3, 1.2, 6]} />
          <meshStandardMaterial color="#3d7536" roughness={0.6} metalness={0.1} />
        </mesh>
      ))}
    </group>
  );
};

export default World;
