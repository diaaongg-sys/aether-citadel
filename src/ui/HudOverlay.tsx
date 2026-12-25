import {
  Castle,
  Coins,
  Crown,
  Droplets,
  Gem,
  Grid3x3,
  Hammer,
  Maximize2,
  Moon,
  RotateCcw,
  RotateCw,
  Shield,
  Sun,
  Swords,
  Users,
  ZoomIn,
  ZoomOut,
  Compass,
} from 'lucide-react';
import { VILLAGE_NAME_AR, VILLAGE_RANK_AR } from '../core/constants';
import type {
  CameraPreset,
  GridPos,
  LightingMood,
  ResourcesState,
  UpcomingFeatureId,
} from '../core/types';

interface HudOverlayProps {
  resources: ResourcesState;
  mood: LightingMood;
  gridVisible: boolean;
  hoveredTile: GridPos | null;
  onToggleMood: () => void;
  onToggleGrid: () => void;
  onZoomIn: () => void;
  onZoomOut: () => void;
  onRotateLeft: () => void;
  onRotateRight: () => void;
  onCameraPreset: (preset: CameraPreset) => void;
  onOpenFeature: (id: UpcomingFeatureId) => void;
}

export function HudOverlay({
  resources,
  mood,
  gridVisible,
  hoveredTile,
  onToggleMood,
  onToggleGrid,
  onZoomIn,
  onZoomOut,
  onRotateLeft,
  onRotateRight,
  onCameraPreset,
  onOpenFeature,
}: HudOverlayProps) {
  const goldPct = Math.min(100, Math.round((resources.gold / resources.goldMax) * 100));
  const elixirPct = Math.min(100, Math.round((resources.elixir / resources.elixirMax) * 100));

  return (
    <div className="hud-layer">
      {/* TOP BAR STACK */}
      <div className="hud-top-stack">
        <header className="hud-top">
          <div className="village-badge hud-interactive">
            <div className="village-crest" aria-hidden="true">
              <Castle size={22} />
            </div>
            <div className="village-meta">
              <h1>{VILLAGE_NAME_AR}</h1>
              <span>قلعة الأثير • {VILLAGE_RANK_AR}</span>
            </div>
            <button
              id="btn-shield-status"
              type="button"
              className="shield-chip"
              onClick={() => onOpenFeature('shield')}
              title="نظام حماية القرية (المرحلة 7)"
            >
              <Shield size={14} />
              الحماية
            </button>
          </div>

          <div className="resources-bar hud-interactive" aria-label="الموارد">
            <div className="res-pill" title="الذهب">
              <div className="res-fill gold" style={{ width: `${goldPct}%` }} />
              <div className="res-icon gold" aria-hidden="true">
                <Coins size={14} />
              </div>
              <div className="res-text">
                <span className="res-value">{resources.gold.toLocaleString('en-US')}</span>
                <span className="res-sub">الذهب / {resources.goldMax.toLocaleString('en-US')}</span>
              </div>
            </div>

            <div className="res-pill" title="الإكسير">
              <div className="res-fill elixir" style={{ width: `${elixirPct}%` }} />
              <div className="res-icon elixir" aria-hidden="true">
                <Droplets size={14} />
              </div>
              <div className="res-text">
                <span className="res-value">{resources.elixir.toLocaleString('en-US')}</span>
                <span className="res-sub">الإكسير / {resources.elixirMax.toLocaleString('en-US')}</span>
              </div>
            </div>

            <div className="res-pill" style={{ minWidth: 92 }} title="البلورات">
              <div className="res-icon gem" aria-hidden="true">
                <Gem size={14} />
              </div>
              <div className="res-text">
                <span className="res-value">{resources.gems}</span>
                <span className="res-sub">البلورات</span>
              </div>
            </div>

            <div className="res-pill" style={{ minWidth: 96 }} title="البنّائون">
              <div className="res-icon builder" aria-hidden="true">
                <Hammer size={14} />
              </div>
              <div className="res-text">
                <span className="res-value">
                  {resources.buildersTotal - resources.buildersBusy} / {resources.buildersTotal}
                </span>
                <span className="res-sub">البنّائون</span>
              </div>
            </div>
          </div>
        </header>

        {/* SUBTLE TOP STATUS INDICATOR */}
        <div className="hud-status-wrap">
          <div className="phase-banner">المرحلة 1: أساسيات العالم والكاميرا • انقر قاعة الفجر للتفاصيل</div>
          {hoveredTile && (
            <div className="coord-chip">
              {hoveredTile.x + 1} , {hoveredTile.z + 1}
            </div>
          )}
        </div>
      </div>

      {/* BOTTOM DOCK */}
      <footer className="hud-bottom">
        <nav className="action-dock hud-interactive" aria-label="أزرار اللعب">
          <button
            id="btn-attack"
            type="button"
            className="game-btn attack"
            onClick={() => onOpenFeature('attack')}
          >
            <span className="phase-badge">م5</span>
            <Swords size={24} />
            <span>هجوم</span>
          </button>

          <button
            id="btn-build"
            type="button"
            className="game-btn build"
            onClick={() => onOpenFeature('build')}
          >
            <span className="phase-badge">م2</span>
            <Hammer size={20} />
            <span>البناء</span>
          </button>

          <button
            id="btn-army"
            type="button"
            className="game-btn army"
            onClick={() => onOpenFeature('army')}
          >
            <span className="phase-badge">م4</span>
            <Users size={20} />
            <span>الجيش</span>
          </button>

          <button
            id="btn-heroes"
            type="button"
            className="game-btn heroes"
            onClick={() => onOpenFeature('heroes')}
          >
            <span className="phase-badge">م6</span>
            <Crown size={20} />
            <span>الأبطال</span>
          </button>
        </nav>

        <div className="camera-dock hud-interactive">
          <div className="controls-hint">
            سحب يسار: دوران • سحب يمين / WASD: تحريك • عجلة: تقريب • Q/E: تدوير
          </div>
          <div className="camera-bar" role="toolbar" aria-label="أدوات الكاميرا والمشهد">
            <button
              id="btn-cam-reset"
              type="button"
              className="cam-btn"
              onClick={() => onCameraPreset('default')}
              title="إعادة ضبط الكاميرا"
              aria-label="إعادة ضبط الكاميرا"
            >
              <Compass size={18} />
            </button>
            <button
              id="btn-cam-top"
              type="button"
              className="cam-btn"
              onClick={() => onCameraPreset('top')}
              title="منظور علوي للتخطيط"
              aria-label="منظور علوي"
            >
              <Maximize2 size={17} />
            </button>

            <div className="cam-divider" />

            <button
              id="btn-cam-rot-left"
              type="button"
              className="cam-btn"
              onClick={onRotateLeft}
              title="تدوير يسار"
              aria-label="تدوير يسار"
            >
              <RotateCcw size={17} />
            </button>
            <button
              id="btn-cam-rot-right"
              type="button"
              className="cam-btn"
              onClick={onRotateRight}
              title="تدوير يمين"
              aria-label="تدوير يمين"
            >
              <RotateCw size={17} />
            </button>
            <button
              id="btn-cam-zoom-in"
              type="button"
              className="cam-btn"
              onClick={onZoomIn}
              title="تقريب"
              aria-label="تقريب"
            >
              <ZoomIn size={18} />
            </button>
            <button
              id="btn-cam-zoom-out"
              type="button"
              className="cam-btn"
              onClick={onZoomOut}
              title="إبعاد"
              aria-label="إبعاد"
            >
              <ZoomOut size={18} />
            </button>

            <div className="cam-divider" />

            <button
              id="btn-toggle-grid"
              type="button"
              className={`cam-btn ${gridVisible ? 'active' : ''}`}
              onClick={onToggleGrid}
              title="إظهار / إخفاء شبكة البناء"
              aria-label="إظهار أو إخفاء الشبكة"
            >
              <Grid3x3 size={17} />
            </button>
            <button
              id="btn-toggle-mood"
              type="button"
              className="cam-btn"
              onClick={onToggleMood}
              title={mood === 'day' ? 'التبديل إلى غسق الشفق' : 'التبديل إلى نهار مشرق'}
              aria-label="تبديل الإضاءة"
            >
              {mood === 'day' ? <Moon size={17} /> : <Sun size={17} />}
            </button>
          </div>
        </div>
      </footer>
    </div>
  );
}
