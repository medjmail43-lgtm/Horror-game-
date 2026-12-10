export type GraphicsQuality = 'low' | 'medium' | 'high';

export interface GameSettings {
  graphicsQuality: GraphicsQuality;
  renderScale: number;
  flashlightShadows: boolean;
  cameraSensitivity: number;
  invertY: boolean;
  headBobbing: boolean;
  masterVolume: number;
  musicVolume: number;
  sfxVolume: number;
  joystickSize: number;
  joystickOffsetX: number;
  joystickOffsetY: number;
  buttonOpacity: number;
  subtitles: boolean;
}

export const DEFAULT_SETTINGS: GameSettings = {
  graphicsQuality: 'medium',
  renderScale: 0.85,
  flashlightShadows: true,
  cameraSensitivity: 1.0,
  invertY: false,
  headBobbing: true,
  masterVolume: 0.85,
  musicVolume: 0.7,
  sfxVolume: 0.9,
  joystickSize: 120,
  joystickOffsetX: 28,
  joystickOffsetY: 26,
  buttonOpacity: 0.82,
  subtitles: true,
};

export const GRAPHICS_PRESETS: Record<
  GraphicsQuality,
  {
    renderScale: number;
    maxDpr: number;
    shadows: boolean;
    shadowMapSize: number;
    flashlightShadows: boolean;
    particlesCount: number;
    fogDensity: number;
  }
> = {
  low: {
    renderScale: 0.75,
    maxDpr: 1.0,
    shadows: false,
    shadowMapSize: 512,
    flashlightShadows: false,
    particlesCount: 40,
    fogDensity: 0.032,
  },
  medium: {
    renderScale: 0.88,
    maxDpr: 1.35,
    shadows: true,
    shadowMapSize: 768,
    flashlightShadows: true,
    particlesCount: 80,
    fogDensity: 0.026,
  },
  high: {
    renderScale: 1.0,
    maxDpr: 1.75,
    shadows: true,
    shadowMapSize: 1024,
    flashlightShadows: true,
    particlesCount: 130,
    fogDensity: 0.022,
  },
};

export const PLAYER_CONFIG = {
  radius: 0.36,
  standingEyeHeight: 1.68,
  crouchEyeHeight: 1.05,
  walkSpeed: 3.1,
  runSpeed: 5.2,
  crouchSpeed: 1.85,
  acceleration: 14.0,
  deceleration: 12.0,
  gravity: 18.0,
  interactDistance: 2.8,
  maxBattery: 100,
  batteryDrainPerSec: 0.85,
  batteryPerCell: 45,
};

export const MONSTER_CONFIG = {
  patrolSpeed: 1.65,
  investigateSpeed: 2.35,
  chaseSpeed: 4.35,
  visionRange: 15.5,
  visionHalfAngleRad: (52 * Math.PI) / 180,
  proximityDetectRange: 2.4,
  hearingWalkRange: 6.5,
  hearingRunRange: 14.0,
  hearingDoorRange: 11.0,
  searchDuration: 9.0,
  attackDistance: 1.35,
  detectGraceTime: 0.45,
};
