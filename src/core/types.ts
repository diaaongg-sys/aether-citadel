export interface GridPos {
  x: number;
  z: number;
}

export type LightingMood = 'day' | 'sunset';

export type CameraPreset = 'default' | 'isometric' | 'top' | 'closeup';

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

export interface BuildingInfo {
  id: string;
  nameAr: string;
  subtitleAr: string;
  level: number;
  maxLevel: number;
  hp: number;
  maxHp: number;
  footprint: { w: number; d: number };
  position: GridPos;
  descriptionAr: string;
  stats: Array<{ labelAr: string; value: string }>;
}

export interface UpcomingFeatureMeta {
  id: UpcomingFeatureId;
  titleAr: string;
  phaseAr: string;
  summaryAr: string;
  itemsAr: string[];
}
