export const PLAYER = {
  radius: 0.35,
  height: 1.6,
  walkSpeed: 3.4,
  runSpeed: 7,
  acceleration: 14,
  airControl: 0.35,
  jumpVelocity: 7,
  gravity: 22,
  turnSpeed: 12,
  stepUp: 0.4,
} as const;

export const DIFFICULTY = {
  easy: { name: 'Лёгкая', hurt: 0.6, score: 0.75 },
  normal: { name: 'Обычная', hurt: 1, score: 1 },
  hard: { name: 'Сложная', hurt: 1.5, score: 1.5 },
} as const;

export const CAMERA = {
  fov: 60,
  distance: 5,
  minDistance: 2.2,
  maxDistance: 9,
  minPitch: -0.25,
  maxPitch: 1.15,
  sensitivity: 0.0025,
  targetHeight: 1.15,
  followLerp: 12,
} as const;

export const COMBAT = {
  maxHp: 100,
  combo: [12, 12, 20],
  comboWindow: 0.7,
  swingTime: 0.38,
  range: 2,
  arc: 100,
  frostDamage: 15,
  frostRange: 4.5,
  frostArc: 360,
  frostCost: 15,
  frostCooldown: 1.5,
  frostFreeze: 2.5,
  dodgeSpeed: 12,
  dodgeTime: 0.35,
  dodgeCooldown: 0.7,
  regenDelay: 5,
  regenRate: 5,
} as const;

export const SNOW = {
  max: 100,
  gatherRate: 35,
  wallCost: 20,
  meltTime: 6,
} as const;

export const MOUSE = {
  hp: 30,
  damage: 6,
  attackCooldown: 1.5,
  attackRange: 1.9,
  biteReach: 2.4,
  speed: 4.2,
  sight: 12,
  radius: 0.5,
  stagger: 0.4,
} as const;

export const CAPTAIN = {
  hp: 100,
  damage: 10,
  size: 1.4,
} as const;

export const KING = {
  hp: 300,
  speed: 2.2,
  radius: 0.7,
  reach: 2.6,
  swingDamage: 9,
  swingTime: 1,
  poise: 40,
  castTime: 1.1,
  castEvery: 7,
  summonEvery: 22,
  fireball: { speed: 8, damage: 7, spread: 0.2 },
  ring: { speed: 4.5, reach: 15, damage: 10 },
} as const;
