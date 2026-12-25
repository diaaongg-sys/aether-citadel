import { Eye, Sparkles, X } from 'lucide-react';
import type { BuildingInfo } from '../core/types';

interface BuildingCardProps {
  building: BuildingInfo;
  onClose: () => void;
  onFocus: () => void;
  onUpgradeClick: () => void;
}

export function BuildingCard({
  building,
  onClose,
  onFocus,
  onUpgradeClick,
}: BuildingCardProps) {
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
              {building.subtitleAr} • المستوى {building.level}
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
        <button
          id="btn-upgrade-townhall"
          type="button"
          className="primary-action"
          onClick={onUpgradeClick}
        >
          ترقية المبنى (المرحلة 2)
        </button>
        <button
          id="btn-focus-townhall"
          type="button"
          className="secondary-action"
          onClick={onFocus}
        >
          <Eye size={16} />
          تقريب
        </button>
      </div>
    </section>
  );
}
