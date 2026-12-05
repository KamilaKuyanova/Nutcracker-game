import assetFiles from 'virtual:asset-list';

export const ASSET_FILES: ReadonlySet<string> = new Set(assetFiles);

export function hasAsset(path: string): boolean {
  return ASSET_FILES.has(path);
}

const MODEL_EXT = /\.(glb|gltf)$/i;

export function findVariants(dir: string, name: string): string[] {
  const re = new RegExp(`^${escapeRe(name)}([-_ ]?\\d+)?\\.(glb|gltf)$`, 'i');
  return [...ASSET_FILES].filter((f) => f.startsWith(dir) && re.test(f.slice(dir.length)));
}

export function filesIn(dir: string): string[] {
  return [...ASSET_FILES].filter((f) => f.startsWith(dir) && !f.slice(dir.length).includes('/') && MODEL_EXT.test(f));
}

export function unconvertedModels(): string[] {
  return [...ASSET_FILES].filter((f) => /\.(fbx|obj|blend|dae|3ds|max|ma|mb|stl|usdz?)$/i.test(f));
}

function escapeRe(s: string): string {
  return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

export function assetUrl(path: string): string {
  return import.meta.env.BASE_URL + path;
}

export type AnimState = 'idle' | 'walk' | 'run' | 'jump' | 'attack' | 'special' | 'hit' | 'death';

export interface CharacterAssetDef {
  url: string;
  animationDir?: string;
  clipMap: Partial<Record<AnimState, string[]>>;
  height: number;
}

export const CHARACTERS = {
  nutcracker: {
    url: 'assets/characters/nutcracker.glb',
    animationDir: 'assets/animations/nutcracker/',
    clipMap: {
      idle: ['idle'],
      walk: ['walk'],
      run: ['run', 'sprint'],
      jump: ['jump'],
      attack: ['attack', 'slash', 'sword'],
      special: ['special', 'spin', 'cast'],
      hit: ['hit', 'damage', 'react'],
      death: ['death', 'die', 'dying'],
    },
    height: 1.8,
  },
  marie: {
    url: 'assets/characters/marie.glb',
    animationDir: 'assets/animations/marie/',
    clipMap: { idle: ['idle'], walk: ['walk'] },
    height: 2.7,
  },
  mouseKing: {
    url: 'assets/bosses/mouse-king.glb',
    animationDir: 'assets/animations/mouse-king/',
    clipMap: {
      idle: ['idle'],
      walk: ['walk'],
      run: ['run'],
      attack: ['attack', 'swing'],
      special: ['cast', 'spell', 'summon'],
      hit: ['hit', 'react'],
      death: ['death', 'die'],
    },
    height: 2.6,
  },
  mouseSoldier: {
    url: 'assets/enemies/mouse-soldier.glb',
    animationDir: 'assets/animations/mouse-soldier/',
    clipMap: {
      idle: ['idle'],
      walk: ['walk'],
      run: ['run'],
      attack: ['attack', 'shoot'],
      hit: ['hit', 'react'],
      death: ['death', 'die'],
    },
    height: 0.85,
  },
} satisfies Record<string, CharacterAssetDef>;

export type CharacterId = keyof typeof CHARACTERS;

export interface FitRule {
  height?: number;
  size?: number;
  alignLongestToZ?: boolean;
}

export interface EnvSlot {
  dir: string;
  name: string;
  files?: string[];
  fit: FitRule;
}

const FOREST_DIR = 'assets/environment/forest/';
const PACK_DIR = 'assets/environment/winter-pack/';
const pack = (...names: string[]) => names.map((n) => `${PACK_DIR}${n}.glb`);
const PINES = [
  'TREE_01_PineLargeSnowy', 'TREE_02_PineMediumSnowy', 'TREE_03_PineSmallSnowy', 'TREE_04_PineTallThin',
  'TREE_05_PineWide', 'TREE_07_PineSparse', 'TREE_09_FirLargeSnowy', 'TREE_10_FirMediumSnowy',
];

export const FOREST_SLOTS = {
  pine: {
    dir: FOREST_DIR, name: 'pine', fit: {},
    files: pack(...PINES),
  },
  pineFar: {
    dir: FOREST_DIR, name: 'pine-far', fit: {},
    files: PINES.map((n) => `${PACK_DIR}lod/${n}.glb`),
  },
  bareTree: {
    dir: FOREST_DIR, name: 'bare-tree', fit: {},
    files: pack('TREE_13_BareLarge', 'TREE_16_TwistedWinter', 'TREE_17_DeadSnowy', 'TREE_18_BrokenDead'),
  },
  rock: {
    dir: FOREST_DIR, name: 'rock', fit: { size: 2 },
    files: pack('ROCK_02_MediumSnowy', 'ROCK_03_LargeBoulder', 'ROCK_06_FrostedBoulder', 'ROCK_08_ClusterLarge', 'ROCK_09_SnowyFormation'),
  },
  snowdrift: {
    dir: FOREST_DIR, name: 'snowdrift', fit: { size: 3 },
    files: pack('SNOW_13_SnowDrift', 'SNOW_14_WindSweptDrift', 'SNOW_12_SnowbankLarge'),
  },
  lantern: { dir: FOREST_DIR, name: 'lantern', fit: { height: 3.4 }, files: pack('PROP_10_LanternPost') },
  bridge: {
    dir: FOREST_DIR, name: 'bridge', fit: { alignLongestToZ: true },
    files: pack('PROP_06_WoodFootbridgeSnowy'),
  },
  logBridge: { dir: FOREST_DIR, name: 'log-bridge', fit: { alignLongestToZ: true }, files: pack('PROP_07_LogBridgeSnowy') },
  cliff: {
    dir: FOREST_DIR, name: 'cliff', fit: {},
    files: pack('ROCK_12_CliffLarge', 'ROCK_11_CliffMedium', 'ROCK_15_IcyCliffFormation', 'ROCK_05_FlatBoulder'),
  },
  hill: { dir: FOREST_DIR, name: 'hill', fit: {}, files: pack('SNOW_16_HillMedium', 'SNOW_15_HillSmall') },
  snowbank: { dir: FOREST_DIR, name: 'snowbank', fit: {}, files: pack('SNOW_11_SnowbankMedium', 'SNOW_10_SnowbankSmall') },
  pond: { dir: FOREST_DIR, name: 'pond', fit: {}, files: pack('ICE_02_PondMedium') },
  christmasTree: { dir: FOREST_DIR, name: 'christmas-tree', fit: { height: 11 }, files: [`${FOREST_DIR}christmas_tree_low_poly_2021.glb`] },
  hut: { dir: FOREST_DIR, name: 'hut', fit: {}, files: [`${FOREST_DIR}refuge_hut_complete.glb`] },
  log: { dir: FOREST_DIR, name: 'log', fit: {}, files: pack('LOG_02_FallenLogSnowy', 'LOG_01_SnowyStump') },
  bush: { dir: FOREST_DIR, name: 'bush', fit: {}, files: pack('PLANT_05_BushSmall', 'PLANT_08_FrostedShrub') },
  camp: {
    dir: FOREST_DIR, name: 'camp', fit: {},
    files: pack('PROP_09_CampfireRingSnowy', 'PROP_11_FirewoodStackSnowy', 'PROP_12_WoodShelterSnowy'),
  },
  fence: { dir: FOREST_DIR, name: 'fence', fit: {}, files: pack('PROP_01_FenceStraightSnowy') },
  waterfall: { dir: FOREST_DIR, name: 'waterfall', fit: {}, files: pack('HERO_02_FrozenWaterfall') },
  cave: { dir: FOREST_DIR, name: 'cave', fit: {}, files: pack('HERO_03_FrozenCaveEntrance') },
} satisfies Record<string, EnvSlot>;

export type ForestSlot = keyof typeof FOREST_SLOTS;

export const MARIE_ROOM_MODEL = 'assets/environment/marie-room/lowp_-_christmas_-_cc0_asset_pack.glb';

export const FORTRESS_MODEL = 'assets/environment/forest/winter_fortress.glb';

export const CASTLE_HALLWAY_MODEL = 'assets/environment/castle/castle_hallway_02.glb';
export const THRONE_ROOM_MODEL = 'assets/environment/castle/throne_room.glb';

export const KEY_MODELS = {
  ice: 'assets/props/key-ice.glb',
  terricon: 'assets/props/key-ornate.glb',
  lantern: 'assets/props/key-christmas.glb',
} as const;
