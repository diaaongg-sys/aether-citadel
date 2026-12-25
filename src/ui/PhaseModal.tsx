import { X } from 'lucide-react';
import type { UpcomingFeatureMeta } from '../core/types';

interface PhaseModalProps {
  feature: UpcomingFeatureMeta;
  onClose: () => void;
}

export function PhaseModal({ feature, onClose }: PhaseModalProps) {
  return (
    <div
      className="modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="phase-modal-title"
      onClick={onClose}
    >
      <div className="modal-card" onClick={(e) => e.stopPropagation()}>
        <div className="modal-head">
          <div>
            <span className="modal-phase-tag">قادم في {feature.phaseAr}</span>
            <h2 id="phase-modal-title">{feature.titleAr}</h2>
          </div>
          <button
            id="btn-close-phase-modal"
            type="button"
            className="close-icon-btn"
            onClick={onClose}
            aria-label="إغلاق"
          >
            <X size={18} />
          </button>
        </div>

        <p className="modal-summary">{feature.summaryAr}</p>

        <ul className="modal-list">
          {feature.itemsAr.map((item) => (
            <li key={item}>
              <span className="modal-dot" aria-hidden="true" />
              <span>{item}</span>
            </li>
          ))}
        </ul>

        <button
          id="btn-confirm-phase-modal"
          type="button"
          className="modal-ok-btn"
          onClick={onClose}
        >
          حسناً — نحن الآن في المرحلة 1
        </button>
      </div>
    </div>
  );
}
