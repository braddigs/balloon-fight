// Native NES-inspired 16:10 resolution (scales cleanly 2x/3x)
export const SCREEN_W = 384;
export const SCREEN_H = 240;
export const TILE_SIZE = 16;

// Fixed timestep (60 Hz)
export const STEP_DT = 1 / 60;

// Level dimensions
export const LEVEL_WIDTH = 7200;
export const BOSS_ARENA_X = 6784; // Camera locks here for the Storm Baron
export const BASE_WATER_Y = 224;

// Physics constants (tuned for 60Hz deterministic feel)
export const PHYSICS = {
  GRAVITY_2_BALLOON: 0.145,
  GRAVITY_1_BALLOON: 0.185,
  GRAVITY_FALLING: 0.28,
  FLAP_IMPULSE_2: -2.45,
  FLAP_IMPULSE_1: -1.95,
  AUTO_FLAP_INTERVAL: 9, // frames between auto-flaps
  MAX_RISE_SPEED: -2.8,
  MAX_FALL_SPEED_2: 2.3,
  MAX_FALL_SPEED_1: 2.8,
  MAX_FALL_SPEED_0: 4.5,
  AIR_ACCEL: 0.16,
  GROUND_ACCEL: 0.26,
  AIR_DRAG: 0.965,
  GROUND_FRICTION: 0.82,
  MAX_RUN_SPEED: 1.9,
  MAX_AIR_SPEED: 2.25,
  BOUNCE_RESTITUTION: 0.85,
  POP_BOUNCE_VY: -2.1,
  INVULN_FRAMES: 90,
};

// Authentic NES-inspired color palette
export const PALETTE = {
  BLACK: '#08080e',
  WHITE: '#fcfcfc',
  CREAM: '#f8e8c8',
  SKY_NIGHT: '#0c1028',
  SKY_TWILIGHT: '#161c42',
  SKY_CANYON: '#1b1438',
  SKY_STORM: '#100c1e',
  SKY_CITADEL: '#1e0e1c',
  WATER_TOP: '#3cbcfc',
  WATER_DEEP: '#0058f8',
  GRASS: '#00a800',
  GRASS_DARK: '#006800',
  DIRT: '#884800',
  DIRT_DARK: '#502800',
  STONE: '#7c7c7c',
  STONE_LIGHT: '#bcbcbc',
  STONE_DARK: '#3c3c3c',
  CITADEL: '#6844fc',
  CITADEL_DARK: '#381898',
  PLAYER_SUIT: '#0078f8',
  PLAYER_SKIN: '#fca044',
  BALLOON_RED: '#f83800',
  BALLOON_HIGHLIGHT: '#fc9880',
  ENEMY_PINK: '#f85898',
  ENEMY_GREEN: '#00b800',
  ENEMY_RED: '#d82800',
  SPARK_YELLOW: '#f8d800',
  SPARK_ORANGE: '#f87800',
  SHIELD_CYAN: '#58f8f8',
  GOLD: '#f8b800',
  HUD_BG: '#000000',
};

export const ZONES = [
  { name: 'TWILIGHT ARCHIPELAGO', startX: 0, endX: 1800, sky: PALETTE.SKY_TWILIGHT },
  { name: 'GALE CANYONS', startX: 1800, endX: 3600, sky: PALETTE.SKY_CANYON },
  { name: 'THUNDER SPIRE', startX: 3600, endX: 5600, sky: PALETTE.SKY_STORM },
  { name: 'SKY CITADEL', startX: 5600, endX: 7200, sky: PALETTE.SKY_CITADEL },
];

export const POWERUP_TYPES = {
  EXTRA_BALLOON: 'extra_balloon',
  BUBBLE_SHIELD: 'bubble_shield',
  THUNDER_POP: 'thunder_pop',
};

export const GAME_STATES = {
  TITLE: 'TITLE',
  PLAYING: 'PLAYING',
  PAUSED: 'PAUSED',
  BOSS_INTRO: 'BOSS_INTRO',
  VICTORY: 'VICTORY',
  GAME_OVER: 'GAME_OVER',
};
