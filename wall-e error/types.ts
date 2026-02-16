
export enum GameState {
  INTRO = 'INTRO',
  TRANSITION = 'TRANSITION',
  PLAYING = 'PLAYING',
  ENDING = 'ENDING'
}

export enum CameraMode {
  THIRD_PERSON = 'THIRD_PERSON',
  FIRST_PERSON = 'FIRST_PERSON'
}

export enum MissionId {
  CLEAN_SECTOR = 0,
  PROTECT_PLANT = 1,
  RESTORE_POWER = 2,
  REPAIR_DRONE = 3,
  ACTIVATE_BEACON = 4,
  COMPLETE = 5
}

export interface MissionData {
  id: MissionId;
  title: string;
  description: string;
  target: number;
  current: number;
}

export interface GameStore {
  gameState: GameState;
  cameraMode: CameraMode;
  currentMission: MissionId;
  recoveryProgress: number; // 0 to 100
  score: number;
  energyCells: number;
  trashCubes: number;
  droneParts: number;
  missionTimer: number;
  isGameOver: boolean;
  storyMessage: string | null;
}
