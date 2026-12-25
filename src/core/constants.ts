import type { BuildingInfo, ResourcesState } from './types';

export const GRID_SIZE = 24;
export const TILE_SIZE = 1;
export const HALF_BOARD = (GRID_SIZE * TILE_SIZE) / 2;

export const VILLAGE_NAME_AR = 'قرية الفجر';
export const VILLAGE_RANK_AR = 'المستوى 1';

export const INITIAL_RESOURCES: ResourcesState = {
  gold: 1500,
  goldMax: 5000,
  elixir: 1200,
  elixirMax: 5000,
  gems: 250,
  buildersBusy: 0,
  buildersTotal: 2,
};

export const STARTER_TOWN_HALL: BuildingInfo = {
  id: 'dawn-keep-1',
  nameAr: 'قاعة الفجر',
  subtitleAr: 'المبنى الرئيسي للمملكة',
  level: 1,
  maxLevel: 8,
  hp: 1500,
  maxHp: 1500,
  footprint: { w: 4, d: 4 },
  position: { x: 10, z: 10 },
  descriptionAr:
    'قلب القرية ونبض الأثير الذي يحميها. ترقية القاعة تفتح مبانٍ ودفاعات وقوات وأبطالاً جدداً وتزيد سعة المخازن.',
  stats: [
    { labelAr: 'نقاط الصحة', value: '1,500' },
    { labelAr: 'المساحة', value: '4 × 4' },
    { labelAr: 'المستوى', value: '1 من 8' },
    { labelAr: 'أثر التدمير', value: 'نجمة واحدة' },
  ],
};

export const CAMERA_CONFIG = {
  minDistance: 11,
  maxDistance: 52,
  minPolarAngle: 0.22,
  maxPolarAngle: Math.PI / 2 - 0.14,
  defaultPos: { x: 24, y: 20.5, z: 26 },
  defaultTarget: { x: 0, y: 0.6, z: 0 },
  maxPanRadius: 15,
};
