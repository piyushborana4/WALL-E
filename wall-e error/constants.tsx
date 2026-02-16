
import * as THREE from 'three';
import { MissionId, MissionData } from './types';

export const MISSIONS: Record<MissionId, MissionData> = {
  [MissionId.CLEAN_SECTOR]: {
    id: MissionId.CLEAN_SECTOR,
    title: "Clean the Sector",
    description: "Compact and collect 5 blocks of radioactive waste.",
    target: 5,
    current: 0
  },
  [MissionId.PROTECT_PLANT]: {
    id: MissionId.PROTECT_PLANT,
    title: "Protect the Plant",
    description: "The sprout is fragile. Keep it safe from falling debris.",
    target: 30,
    current: 0
  },
  [MissionId.RESTORE_POWER]: {
    id: MissionId.RESTORE_POWER,
    title: "Restore Power",
    description: "Locate 5 Energy Cells and return them to the station.",
    target: 5,
    current: 0
  },
  [MissionId.REPAIR_DRONE]: {
    id: MissionId.REPAIR_DRONE,
    title: "Repair the Scout",
    description: "Find 3 spare parts to repair the scanning drone.",
    target: 3,
    current: 0
  },
  [MissionId.ACTIVATE_BEACON]: {
    id: MissionId.ACTIVATE_BEACON,
    title: "Signal the Sky",
    description: "Reach the Spire and broadcast the signal of life.",
    target: 1,
    current: 0
  },
  [MissionId.COMPLETE]: {
    id: MissionId.COMPLETE,
    title: "Journey Complete",
    description: "Hope has returned to Earth.",
    target: 1,
    current: 1
  }
};

export const STORY_MESSAGES: Record<number, string> = {
  0: "Centuries of silence... but your work begins today.",
  1: "A small spark of green. It must survive the falling sky.",
  2: "The grid is cold. Bring back the light, little one.",
  3: "You're not alone. Fix the scout to see what lies beyond.",
  4: "One final signal. Tell them we are ready to come home.",
  5: "The last light of Earth burns bright once more."
};

export const COLORS = {
  desolate: '#d27c3c',
  recovered: '#4facfe',
  energy: '#ffff00',
  trash: '#5d4037',
  beacon: '#ffffff'
};

/**
 * Procedural Ground Height Calculation
 */
export const getGroundHeight = (x: number, z: number) => {
  const dist = Math.sqrt(x * x + z * z);
  let h = Math.sin(x * 0.05) * Math.cos(z * 0.05) * 1.5;
  h += Math.sin(x * 0.02 + z * 0.01) * 3.0;
  
  // Keep the center play area relatively flat
  const flattenFactor = THREE.MathUtils.smoothstep(dist, 50, 150);
  return h * flattenFactor;
};

/**
 * Deterministic building generator for collision consistency
 */
const generateDeterministicBuildings = () => {
  const items = [];
  // Use a simple LCG or just a repeatable pseudo-random sequence
  let seed = 12345;
  const pseudoRandom = () => {
    seed = (seed * 9301 + 49297) % 233280;
    return seed / 233280;
  };

  for (let i = 0; i < 60; i++) {
    const x = (pseudoRandom() - 0.5) * 250;
    const z = (pseudoRandom() - 0.5) * 250;
    const h = 15 + pseudoRandom() * 45;
    const w = 8 + pseudoRandom() * 12;
    // Push buildings further out
    if (Math.sqrt(x * x + z * z) < 60) continue;
    items.push({ x, z, h, w, id: i, rotation: pseudoRandom() * Math.PI });
  }
  return items;
};

export const STATIC_BUILDINGS = generateDeterministicBuildings();
