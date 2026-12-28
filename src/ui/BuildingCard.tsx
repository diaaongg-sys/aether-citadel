import { Coins, Droplets, Eye, Move, Sparkles, Timer, X } from 'lucide-react';
import type { BuildingInfo } from '../core/types';

interface BuildingCardProps {
  building: BuildingInfo;
  nowMs: number;
  canAffordUpgrade: boolean;
  hasFreeBuilder: boolean;
  raidActive: boolean;
  onClose: () => void;
  onFocus: () => void;
  onMove: () => void;
  onCollect: () => void;
  onUpgrade: () => void;
}

export function BuildingCard({
  building,
  nowMs,
  canAffordUpgrade,
  hasFreeBuilder,
  raidActive,
  onClose,
  onFocus,
  onMove,
  onCollect,
  onUpgrade,
}: BuildingCardProps) {
  const isUpgrading = building.upgradeEndsAt !== null && building.upgradeEndsAt > nowMs;
  const remainingSec = isUpgrading
    ? Math.max(1, Math.ceil((building.upgradeEndsAt! - nowMs) / 1000))
    : 0;
  const canCollect = building.storedAmount >= 1 && !isUpgrading && !raidActive;
  const isMaxLevel = building.upgradeCost === null;
  const upgradeDisabled = raidActive || isUpgrading || isMaxLevel || !canAffordUpgrade || !hasFreeBuilder;

  return (
    <section
      className="building-card"
      aria-label={`تفاصيل ${building.nameAr}`}
      id="building-detail-card"
    >
      <div className="building-card-head">
        <div className="building-card-title">
          <div className="village-crest" aria-hidden="true">
            <Sparkles size={20} />
          </div>
          <div>
            <h2>{building.nameAr}</h2>
            <small>
              {building.subtitleAr} • المستوى {building.level} من {building.maxLevel}
            </small>
          </div>
        </div>
        <button
          id="btn-close-building-card"
          type="button"
          className="close-icon-btn"
          onClick={onClose}
          aria-label="إغلاق"
        >
          <X size={18} />
        </button>
      </div>

      <p className="building-desc">{building.descriptionAr}</p>

      <div className="stats-row">
        {building.stats.map((st) => (
          <div className="stat-box" key={st.labelAr}>
            <span className="k">{st.labelAr}</span>
            <span className="v">{st.value}</span>
          </div>
        ))}
      </div>

      <div className="card-actions">
        {canCollect && (building.type === 'gold_mine' || building.type === 'elixir_collector') && (
          <button
            id="btn-collect-selected"
            type="button"
            className={`secondary-action collect-btn ${building.type === 'gold_mine' ? 'gold' : 'elixir'}`}
            onClick={onCollect}
          >
            {building.type === 'gold_mine' ? <Coins size={15} /> : <Droplets size={15} />}
            جمع ({Math.floor(building.storedAmount)})
          </button>
        )}

        <button
          id="btn-upgrade-building"
          type="button"
          className="primary-action"
          disabled={upgradeDisabled}
          onClick={onUpgrade}
        >
          {isUpgrading ? (
            <>
              <Timer size={15} />
              ترقية ({remainingSec}ث)
            </>
          ) : isMaxLevel ? (
            'أقصى مستوى'
          ) : (
            `ترقية (${building.upgradeCost?.toLocaleString('en-US')} ${building.upgradeCurrency === 'gold' ? 'ذهب' : 'إكسير'})`
          )}
        </button>

        <button
          id="btn-move-building"
          type="button"
          className="secondary-action"
          disabled={raidActive}
          onClick={onMove}
          title="نقل المبنى"
        >
          <Move size={15} />
          نقل
        </button>

        <button
          id="btn-focus-building"
          type="button"
          className="secondary-action"
          onClick={onFocus}
          title="تقريب الكاميرا"
        >
          <Eye size={15} />
        </button>
      </div>
    </section>
  );
}
