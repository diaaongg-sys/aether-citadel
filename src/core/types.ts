export interface GridPos {
  x: number;
  z: number;
}

export type LightingMood = 'day' | 'sunset';

export type CameraPreset = 'default' | 'isometric' | 'top' | 'closeup';

export type BuildingType =
  | 'town_hall'
  | 'gold_mine'
  | 'elixir_collector'
  | 'gold_storage'
  | 'elixir_storage'
  | 'archer_tower'
  | 'cannon'
  | 'mage_tower'
  | 'wall';

export type BuildingCategory = 'defense' | 'resource' | 'core';

export type ResourceCurrency = 'gold' | 'elixir';

export type UpcomingFeatureId =
  | 'build'
  | 'army'
  | 'heroes'
  | 'attack'
  | 'shield'
  | 'upgrade';

export interface ResourcesState {
  gold: number;
  goldMax: number;
  elixir: number;
  elixirMax: number;
  gems: number;
  buildersBusy: number;
  buildersTotal: number;
}

export interface BuildingDefinition {
  type: BuildingType;
  nameAr: string;
  subtitleAr: string;
  category: BuildingCategory;
  descriptionAr: string;
  footprint: { w: number; d: number };
  maxLevel: number;
  maxCount: number;
  buildCostCurrency: ResourceCurrency;
  baseCost: number;
  costMultiplier: number;
  baseHp: number;
  hpPerLevel: number;
  baseUpgradeSeconds: number;
  // Resource buildings
  productionPerHour?: number;
  productionPerLevel?: number;
  collectCap?: number;
  collectCapPerLevel?: number;
  storageBonus?: number;
  storageBonusPerLevel?: number;
  // Defensive buildings
  range?: number;
  damage?: number;
  damagePerLevel?: number;
  fireRate?: number; // shots per second
  splashRadius?: number;
}

export interface PlacedBuilding {
  id: string;
  type: BuildingType;
  level: number;
  x: number;
  z: number;
  hp: number;
  maxHp: number;
  storedAmount: number;
  upgradeEndsAt: number | null; // epoch ms when upgrade finishes
}

export interface RaidHudState {
  active: boolean;
  wave: number;
  enemiesRemaining: number;
  enemiesTotal: number;
  townHallHp: number;
  townHallMaxHp: number;
  result: 'victory' | 'defeat' | null;
  rewardGold: number;
  rewardElixir: number;
}

export interface BuildingInfo {
  id: string;
  type: BuildingType;
  nameAr: string;
  subtitleAr: string;
  level: number;
  maxLevel: number;
  hp: number;
  maxHp: number;
  footprint: { w: number; d: number };
  position: GridPos;
  descriptionAr: string;
  storedAmount: number;
  collectCap: number;
  upgradeCost: number | null;
  upgradeCurrency: ResourceCurrency;
  upgradeSeconds: number;
  upgradeEndsAt: number | null;
  stats: Array<{ labelAr: string; value: string }>;
}

export interface UpcomingFeatureMeta {
  id: UpcomingFeatureId;
  titleAr: string;
  phaseAr: string;
  summaryAr: string;
  itemsAr: string[];
}
