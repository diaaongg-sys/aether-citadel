import { Coins, Droplets, Shield, Sparkles, X } from 'lucide-react';
import { BUILDING_DEFS, SHOP_BUILDINGS, getBuildCost } from '../core/buildings';
import type { BuildingType, PlacedBuilding, ResourcesState } from '../core/types';

interface ShopModalProps {
  buildings: PlacedBuilding[];
  resources: ResourcesState;
  onSelectType: (type: BuildingType) => void;
  onClose: () => void;
}

export function ShopModal({ buildings, resources, onSelectType, onClose }: ShopModalProps) {
  const countByType = (type: BuildingType) => buildings.filter((b) => b.type === type).length;

  const defenses = SHOP_BUILDINGS.filter((t) => BUILDING_DEFS[t].category === 'defense');
  const econ = SHOP_BUILDINGS.filter((t) => BUILDING_DEFS[t].category === 'resource');

  const renderCard = (type: BuildingType) => {
    const def = BUILDING_DEFS[type];
    const built = countByType(type);
    const full = built >= def.maxCount;
    const { cost, currency } = getBuildCost(type);
    const current = currency === 'gold' ? resources.gold : resources.elixir;
    const affordable = current >= cost;
    const disabled = full || !affordable;

    return (
      <button
        key={type}
        id={`shop-buy-${type}`}
        type="button"
        className={`shop-item ${disabled ? 'disabled' : ''}`}
        onClick={() => onSelectType(type)}
        disabled={disabled}
      >
        <div className={`shop-item-icon ${def.category}`}>
          {def.category === 'defense' ? (
            <Shield size={20} />
          ) : currency === 'gold' ? (
            <Coins size={20} />
          ) : (
            <Droplets size={20} />
          )}
        </div>
        <div className="shop-item-body">
          <strong>{def.nameAr}</strong>
          <small>{def.subtitleAr}</small>
          <div className="shop-item-meta">
            <span className={`shop-cost ${currency} ${affordable ? '' : 'short'}`}>
              {cost.toLocaleString('en-US')} {currency === 'gold' ? 'ذهب' : 'إكسير'}
            </span>
            <span className="shop-count">
              {built} من {def.maxCount}
            </span>
          </div>
        </div>
      </button>
    );
  };

  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true" onClick={onClose}>
      <div className="modal-card shop-modal" onClick={(e) => e.stopPropagation()}>
        <div className="modal-head">
          <div>
            <span className="modal-phase-tag">متجر القرية</span>
            <h2>بناء المباني والدفاعات</h2>
          </div>
          <button
            id="btn-close-shop-modal"
            type="button"
            className="close-icon-btn"
            onClick={onClose}
            aria-label="إغلاق"
          >
            <X size={18} />
          </button>
        </div>

        <div className="shop-section">
          <h3>
            <Shield size={16} /> المباني الدفاعية والأسوار
          </h3>
          <div className="shop-grid">{defenses.map(renderCard)}</div>
        </div>

        <div className="shop-section">
          <h3>
            <Sparkles size={16} /> استخراج وتخزين الموارد
          </h3>
          <div className="shop-grid">{econ.map(renderCard)}</div>
        </div>
      </div>
    </div>
  );
}
