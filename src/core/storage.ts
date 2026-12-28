import { getCollectCap, getProductionRatePerSec } from './buildings';
import { INITIAL_RESOURCES, STARTER_BUILDINGS } from './constants';
import type { PlacedBuilding } from './types';

export interface SavedGameState {
  version: number;
  savedAt: number;
  gold: number;
  elixir: number;
  gems: number;
  buildings: PlacedBuilding[];
}

const SAVE_KEY = 'aether-citadel:save:v2';

export function loadSavedGame(): SavedGameState {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) {
      return createFreshState();
    }
    const parsed = JSON.parse(raw) as Partial<SavedGameState>;
    if (!Array.isArray(parsed.buildings) || parsed.buildings.length === 0) {
      return createFreshState();
    }

    const now = Date.now();
    const elapsedSec =
      typeof parsed.savedAt === 'number'
        ? Math.max(0, Math.min((now - parsed.savedAt) / 1000, 60 * 60 * 12))
        : 0;

    // Accrue offline resource extraction cleanly
    const buildings = parsed.buildings.map((b) => {
      const rate = getProductionRatePerSec(b.type, b.level);
      const cap = getCollectCap(b.type, b.level);
      if (rate > 0 && cap > 0 && !b.upgradeEndsAt) {
        return {
          ...b,
          storedAmount: Math.min(cap, (b.storedAmount ?? 0) + rate * elapsedSec),
        };
      }
      return b;
    });

    return {
      version: 2,
      savedAt: now,
      gold: typeof parsed.gold === 'number' ? parsed.gold : INITIAL_RESOURCES.gold,
      elixir: typeof parsed.elixir === 'number' ? parsed.elixir : INITIAL_RESOURCES.elixir,
      gems: typeof parsed.gems === 'number' ? parsed.gems : INITIAL_RESOURCES.gems,
      buildings,
    };
  } catch {
    return createFreshState();
  }
}

export function createFreshState(): SavedGameState {
  return {
    version: 2,
    savedAt: Date.now(),
    gold: INITIAL_RESOURCES.gold,
    elixir: INITIAL_RESOURCES.elixir,
    gems: INITIAL_RESOURCES.gems,
    buildings: STARTER_BUILDINGS.map((b) => ({ ...b })),
  };
}

export function saveGameState(state: Omit<SavedGameState, 'version' | 'savedAt'>): void {
  try {
    const payload: SavedGameState = {
      version: 2,
      savedAt: Date.now(),
      ...state,
    };
    localStorage.setItem(SAVE_KEY, JSON.stringify(payload));
  } catch {
    // Ignore storage quota issues
  }
}
