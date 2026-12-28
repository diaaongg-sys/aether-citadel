import { getMaxHp } from './buildings';
import type { PlacedBuilding, ResourcesState } from './types';

export const GRID_SIZE = 24;
export const TILE_SIZE = 1;
export const HALF_BOARD = (GRID_SIZE * TILE_SIZE) / 2;

export const VILLAGE_NAME_AR = 'قرية الفجر';
export const VILLAGE_RANK_AR = 'المستوى 1';

export const INITIAL_RESOURCES: ResourcesState = {
  gold: 2600,
  goldMax: 5000,
  elixir: 2200,
  elixirMax: 5000,
  gems: 250,
  buildersBusy: 0,
  buildersTotal: 2,
};

function makeBuilding(id: string, type: PlacedBuilding['type'], x: number, z: number, level = 1, storedAmount = 0): PlacedBuilding {
  const maxHp = getMaxHp(type, level);
  return {
    id,
    type,
    level,
    x,
    z,
    hp: maxHp,
    maxHp,
    storedAmount,
    upgradeEndsAt: null,
  };
}

/**
 * Starter village showcases every requested building right away so the player can
 * immediately see, collect from, upgrade, move, and test combat with all defenses.
 */
export const STARTER_BUILDINGS: PlacedBuilding[] = [
  makeBuilding('dawn-keep-1', 'town_hall', 10, 10, 1),
  // Resource mines, collectors, and storages
  makeBuilding('gold-mine-1', 'gold_mine', 5, 9, 1, 120),
  makeBuilding('elixir-col-1', 'elixir_collector', 17, 9, 1, 120),
  makeBuilding('gold-store-1', 'gold_storage', 6, 14, 1),
  makeBuilding('elixir-store-1', 'elixir_storage', 16, 14, 1),
  // Active Anime 3D Defenses
  makeBuilding('archer-1', 'archer_tower', 7, 6, 1),
  makeBuilding('cannon-1', 'cannon', 15, 6, 1),
  makeBuilding('mage-1', 'mage_tower', 11, 16, 1),
  // Starter auto-connecting wall segment protecting the front & side of Dawn Keep
  makeBuilding('wall-1', 'wall', 9, 14, 1),
  makeBuilding('wall-2', 'wall', 10, 14, 1),
  makeBuilding('wall-3', 'wall', 13, 14, 1),
  makeBuilding('wall-4', 'wall', 14, 14, 1),
  makeBuilding('wall-5', 'wall', 9, 9, 1),
  makeBuilding('wall-6', 'wall', 10, 9, 1),
  makeBuilding('wall-7', 'wall', 13, 9, 1),
  makeBuilding('wall-8', 'wall', 14, 9, 1),
];

export const CAMERA_CONFIG = {
  minDistance: 11,
  maxDistance: 52,
  minPolarAngle: 0.22,
  maxPolarAngle: Math.PI / 2 - 0.14,
  defaultPos: { x: 24, y: 20.5, z: 26 },
  defaultTarget: { x: 0, y: 0.6, z: 0 },
  maxPanRadius: 15,
};
