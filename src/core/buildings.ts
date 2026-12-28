import type { BuildingDefinition, BuildingType, PlacedBuilding, ResourceCurrency } from './types';

export const BUILDING_DEFS: Record<BuildingType, BuildingDefinition> = {
  town_hall: {
    type: 'town_hall',
    nameAr: 'قاعة الفجر',
    subtitleAr: 'المبنى الرئيسي للمملكة',
    category: 'core',
    descriptionAr:
      'قلب القرية ونبض الأثير الذي يحميها. ترقية القاعة ترفع سعة المخازن ونقاط الصحة وتزيد قوة المملكة.',
    footprint: { w: 4, d: 4 },
    maxLevel: 5,
    maxCount: 1,
    buildCostCurrency: 'gold',
    baseCost: 1200,
    costMultiplier: 1.75,
    baseHp: 1500,
    hpPerLevel: 450,
    baseUpgradeSeconds: 10,
    storageBonus: 2500,
    storageBonusPerLevel: 1500,
  },
  gold_mine: {
    type: 'gold_mine',
    nameAr: 'منجم الذهب',
    subtitleAr: 'استخراج الذهب تلقائياً',
    category: 'resource',
    descriptionAr: 'ينتج الذهب تلقائياً بمرور الوقت. اضغط عليه أو على أيقونة الجمع لنقل الذهب إلى مخازنك.',
    footprint: { w: 2, d: 2 },
    maxLevel: 5,
    maxCount: 4,
    buildCostCurrency: 'elixir',
    baseCost: 180,
    costMultiplier: 1.65,
    baseHp: 450,
    hpPerLevel: 130,
    baseUpgradeSeconds: 6,
    productionPerHour: 1800,
    productionPerLevel: 900,
    collectCap: 600,
    collectCapPerLevel: 350,
  },
  elixir_collector: {
    type: 'elixir_collector',
    nameAr: 'مستخرج الإكسير',
    subtitleAr: 'استخراج الإكسير تلقائياً',
    category: 'resource',
    descriptionAr: 'يسحب طاقة الإكسير من أعماق الجزيرة السماوية ويخزنها مؤقتاً حتى تقوم بجمعها.',
    footprint: { w: 2, d: 2 },
    maxLevel: 5,
    maxCount: 4,
    buildCostCurrency: 'gold',
    baseCost: 180,
    costMultiplier: 1.65,
    baseHp: 450,
    hpPerLevel: 130,
    baseUpgradeSeconds: 6,
    productionPerHour: 1800,
    productionPerLevel: 900,
    collectCap: 600,
    collectCapPerLevel: 350,
  },
  gold_storage: {
    type: 'gold_storage',
    nameAr: 'مخزن الذهب',
    subtitleAr: 'زيادة سعة الذهب',
    category: 'resource',
    descriptionAr: 'يحمي ذهب قريتك ويزيد السعة القصوى. يمتلئ الصندوق المرئي بالذهب حسب كمية مواردك.',
    footprint: { w: 2, d: 2 },
    maxLevel: 5,
    maxCount: 3,
    buildCostCurrency: 'elixir',
    baseCost: 260,
    costMultiplier: 1.7,
    baseHp: 750,
    hpPerLevel: 240,
    baseUpgradeSeconds: 7,
    storageBonus: 2500,
    storageBonusPerLevel: 2000,
  },
  elixir_storage: {
    type: 'elixir_storage',
    nameAr: 'مخزن الإكسير',
    subtitleAr: 'زيادة سعة الإكسير',
    category: 'resource',
    descriptionAr: 'خزان بلوري متوهج يرفع السعة القصوى للإكسير ويعكس مستوى الامتلاء بشكل حي.',
    footprint: { w: 2, d: 2 },
    maxLevel: 5,
    maxCount: 3,
    buildCostCurrency: 'gold',
    baseCost: 260,
    costMultiplier: 1.7,
    baseHp: 750,
    hpPerLevel: 240,
    baseUpgradeSeconds: 7,
    storageBonus: 2500,
    storageBonusPerLevel: 2000,
  },
  archer_tower: {
    type: 'archer_tower',
    nameAr: 'برج الرماة',
    subtitleAr: 'دفاع سريع بعيد المدى',
    category: 'defense',
    descriptionAr: 'برج مراقبة أنمي يطلق سهام الطاقة السريعة على القوات المعادية تلقائياً من مسافة بعيدة.',
    footprint: { w: 2, d: 2 },
    maxLevel: 5,
    maxCount: 4,
    buildCostCurrency: 'gold',
    baseCost: 300,
    costMultiplier: 1.7,
    baseHp: 580,
    hpPerLevel: 170,
    baseUpgradeSeconds: 8,
    range: 8.5,
    damage: 34,
    damagePerLevel: 12,
    fireRate: 1.85,
  },
  cannon: {
    type: 'cannon',
    nameAr: 'برج المدفع',
    subtitleAr: 'قذائف ثقيلة قوية',
    category: 'defense',
    descriptionAr: 'مدفع قلعة دوّار يتتبع الأعداء ويطلق قذائف ثقيلة متفجرة بضرر مرتفع على الهدف.',
    footprint: { w: 2, d: 2 },
    maxLevel: 5,
    maxCount: 4,
    buildCostCurrency: 'gold',
    baseCost: 250,
    costMultiplier: 1.65,
    baseHp: 680,
    hpPerLevel: 190,
    baseUpgradeSeconds: 7,
    range: 7.0,
    damage: 62,
    damagePerLevel: 20,
    fireRate: 0.95,
  },
  mage_tower: {
    type: 'mage_tower',
    nameAr: 'البرج السحري',
    subtitleAr: 'طاقة سحرية بضرر جماعي',
    category: 'defense',
    descriptionAr: 'برج بلوري طائر يطلق كرات طاقة سحرية تصيب جميع الأعداء القريبين حول نقطة الانفجار.',
    footprint: { w: 2, d: 2 },
    maxLevel: 5,
    maxCount: 3,
    buildCostCurrency: 'gold',
    baseCost: 520,
    costMultiplier: 1.75,
    baseHp: 620,
    hpPerLevel: 185,
    baseUpgradeSeconds: 9,
    range: 7.5,
    damage: 46,
    damagePerLevel: 16,
    fireRate: 0.85,
    splashRadius: 2.35,
  },
  wall: {
    type: 'wall',
    nameAr: 'سور القلعة',
    subtitleAr: 'حماية القرية وإعاقة الأعداء',
    category: 'defense',
    descriptionAr: 'جدار حجري بزخارف ذهبية يتصل تلقائياً مع الأسوار المجاورة لإبطاء الأعداء وحماية مباني قريتك.',
    footprint: { w: 1, d: 1 },
    maxLevel: 5,
    maxCount: 60,
    buildCostCurrency: 'gold',
    baseCost: 40,
    costMultiplier: 1.6,
    baseHp: 320,
    hpPerLevel: 180,
    baseUpgradeSeconds: 2,
  },
};

export const SHOP_BUILDINGS: BuildingType[] = [
  'archer_tower',
  'cannon',
  'mage_tower',
  'wall',
  'gold_mine',
  'elixir_collector',
  'gold_storage',
  'elixir_storage',
];

export function getMaxHp(type: BuildingType, level: number): number {
  const def = BUILDING_DEFS[type];
  return def.baseHp + (level - 1) * def.hpPerLevel;
}

export function getBuildCost(type: BuildingType): { cost: number; currency: ResourceCurrency } {
  const def = BUILDING_DEFS[type];
  return { cost: def.baseCost, currency: def.buildCostCurrency };
}

export function getUpgradeCost(type: BuildingType, currentLevel: number): {
  cost: number | null;
  currency: ResourceCurrency;
  seconds: number;
} {
  const def = BUILDING_DEFS[type];
  if (currentLevel >= def.maxLevel) {
    return { cost: null, currency: def.buildCostCurrency, seconds: 0 };
  }
  const scaled = Math.round((def.baseCost * Math.pow(def.costMultiplier, currentLevel)) / 10) * 10;
  return {
    cost: scaled,
    currency: def.buildCostCurrency,
    seconds: def.baseUpgradeSeconds + (currentLevel - 1) * 4,
  };
}

export function getProductionRatePerSec(type: BuildingType, level: number): number {
  const def = BUILDING_DEFS[type];
  if (!def.productionPerHour) return 0;
  const perHour = def.productionPerHour + (level - 1) * (def.productionPerLevel ?? 0);
  return perHour / 3600;
}

export function getCollectCap(type: BuildingType, level: number): number {
  const def = BUILDING_DEFS[type];
  if (!def.collectCap) return 0;
  return def.collectCap + (level - 1) * (def.collectCapPerLevel ?? 0);
}

export function getStorageBonus(type: BuildingType, level: number): number {
  const def = BUILDING_DEFS[type];
  if (!def.storageBonus) return 0;
  return def.storageBonus + (level - 1) * (def.storageBonusPerLevel ?? 0);
}

export function getDefenseDamage(type: BuildingType, level: number): number {
  const def = BUILDING_DEFS[type];
  if (!def.damage) return 0;
  return def.damage + (level - 1) * (def.damagePerLevel ?? 0);
}

export function computeCapacities(buildings: PlacedBuilding[]): {
  goldMax: number;
  elixirMax: number;
} {
  let goldMax = 0;
  let elixirMax = 0;
  for (const b of buildings) {
    if (b.type === 'town_hall') {
      const bonus = getStorageBonus('town_hall', b.level);
      goldMax += bonus;
      elixirMax += bonus;
    } else if (b.type === 'gold_storage') {
      goldMax += getStorageBonus('gold_storage', b.level);
    } else if (b.type === 'elixir_storage') {
      elixirMax += getStorageBonus('elixir_storage', b.level);
    }
  }
  return { goldMax: Math.max(2500, goldMax), elixirMax: Math.max(2500, elixirMax) };
}

export function isAreaOccupied(
  buildings: PlacedBuilding[],
  x: number,
  z: number,
  w: number,
  d: number,
  gridSize: number,
  ignoreId?: string,
): boolean {
  if (x < 0 || z < 0 || x + w > gridSize || z + d > gridSize) return true;
  for (const b of buildings) {
    if (b.id === ignoreId) continue;
    const bf = BUILDING_DEFS[b.type].footprint;
    const overlap =
      x < b.x + bf.w &&
      x + w > b.x &&
      z < b.z + bf.d &&
      z + d > b.z;
    if (overlap) return true;
  }
  return false;
}
