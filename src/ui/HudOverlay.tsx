import {
  Castle,
  Coins,
  Compass,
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
  Volume2,
  VolumeX,
  X,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { VILLAGE_NAME_AR } from '../core/constants';
import type {
  BuildingType,
  CameraPreset,
  GridPos,
  LightingMood,
  RaidHudState,
  ResourcesState,
  UpcomingFeatureId,
} from '../core/types';
import { BUILDING_DEFS } from '../core/buildings';

interface HudOverlayProps {
  townHallLevel: number;
  resources: ResourcesState;
  pendingGold: number;
  pendingElixir: number;
  mood: LightingMood;
  gridVisible: boolean;
  soundMuted: boolean;
  hoveredTile: GridPos | null;
  placementType: BuildingType | null;
  movingBuildingName: string | null;
  raid: RaidHudState;
  toastText: string | null;
  onToggleMood: () => void;
  onToggleGrid: () => void;
  onOpenAudio: () => void;
  onCollectAll: () => void;
  onZoomIn: () => void;
  onZoomOut: () => void;
  onRotateLeft: () => void;
  onRotateRight: () => void;
  onCameraPreset: (preset: CameraPreset) => void;
  onOpenShop: () => void;
  onStartRaid: () => void;
  onStopRaid: () => void;
  onCancelMode: () => void;
  onOpenFeature: (id: UpcomingFeatureId) => void;
}

export function HudOverlay({
  townHallLevel,
  resources,
  pendingGold,
  pendingElixir,
  mood,
  gridVisible,
  soundMuted,
  hoveredTile,
  placementType,
  movingBuildingName,
  raid,
  toastText,
  onToggleMood,
  onToggleGrid,
  onOpenAudio,
  onCollectAll,
  onZoomIn,
  onZoomOut,
  onRotateLeft,
  onRotateRight,
  onCameraPreset,
  onOpenShop,
  onStartRaid,
  onStopRaid,
  onCancelMode,
  onOpenFeature,
}: HudOverlayProps) {
  const goldPct = Math.min(100, Math.round((resources.gold / resources.goldMax) * 100));
  const elixirPct = Math.min(100, Math.round((resources.elixir / resources.elixirMax) * 100));
  const hasPending = Math.floor(pendingGold) + Math.floor(pendingElixir) >= 10;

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
              <span>قلعة الأثير • قاعة مستوى {townHallLevel}</span>
            </div>
            <button
              id="btn-audio-settings"
              type="button"
              className="shield-chip"
              onClick={onOpenAudio}
              title="إعدادات الصوت"
            >
              {soundMuted ? <VolumeX size={14} /> : <Volume2 size={14} />}
              الصوت
            </button>
          </div>

          <div className="resources-bar hud-interactive" aria-label="الموارد">
            <div className="res-pill" title="الذهب">
              <div className="res-fill gold" style={{ width: `${goldPct}%` }} />
              <div className="res-icon gold" aria-hidden="true">
                <Coins size={14} />
              </div>
              <div className="res-text">
                <span className="res-value">{Math.floor(resources.gold).toLocaleString('en-US')}</span>
                <span className="res-sub">الذهب / {resources.goldMax.toLocaleString('en-US')}</span>
              </div>
            </div>

            <div className="res-pill" title="الإكسير">
              <div className="res-fill elixir" style={{ width: `${elixirPct}%` }} />
              <div className="res-icon elixir" aria-hidden="true">
                <Droplets size={14} />
              </div>
              <div className="res-text">
                <span className="res-value">{Math.floor(resources.elixir).toLocaleString('en-US')}</span>
                <span className="res-sub">الإكسير / {resources.elixirMax.toLocaleString('en-US')}</span>
              </div>
            </div>

            <div className="res-pill" style={{ minWidth: 88 }} title="البلورات">
              <div className="res-icon gem" aria-hidden="true">
                <Gem size={14} />
              </div>
              <div className="res-text">
                <span className="res-value">{resources.gems}</span>
                <span className="res-sub">البلورات</span>
              </div>
            </div>

            <div className="res-pill" style={{ minWidth: 92 }} title="البنّائون">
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

        {/* SUBTLE TOP STATUS STRIP */}
        <div className="hud-status-wrap">
          {placementType ? (
            <div className="mode-pill hud-interactive">
              <span>اضغط على خلية خضراء لوضع: {BUILDING_DEFS[placementType].nameAr}</span>
              <button id="btn-cancel-mode" type="button" onClick={onCancelMode}>
                <X size={14} /> إلغاء
              </button>
            </div>
          ) : movingBuildingName ? (
            <div className="mode-pill hud-interactive">
              <span>اضغط على خلية جديدة لنقل: {movingBuildingName}</span>
              <button id="btn-cancel-mode" type="button" onClick={onCancelMode}>
                <X size={14} /> إلغاء
              </button>
            </div>
          ) : raid.active ? (
            <div className="raid-pill hud-interactive">
              <span>
                موجة الدفاع {raid.wave} • الأعداء: {raid.enemiesRemaining}/{raid.enemiesTotal} • صحة القاعة:{' '}
                {raid.townHallHp}
              </span>
              <button id="btn-stop-raid" type="button" onClick={onStopRaid}>
                إيقاف الاختبار
              </button>
            </div>
          ) : (
            <div className="phase-banner">
              دفاعات Anime 3D + مناجم ومخازن + نظام صوت كامل
            </div>
          )}

          {hasPending && !raid.active && !placementType && !movingBuildingName && (
            <button
              id="btn-collect-all"
              type="button"
              className="collect-all-pill hud-interactive"
              onClick={onCollectAll}
            >
              <Coins size={14} />
              جمع الكل ({Math.floor(pendingGold)} ذهب / {Math.floor(pendingElixir)} إكسير)
            </button>
          )}

          {hoveredTile && (
            <div className="coord-chip">
              {hoveredTile.x + 1} , {hoveredTile.z + 1}
            </div>
          )}
        </div>

        {toastText && (
          <div className="toast-wrap">
            <div className="toast-chip">{toastText}</div>
          </div>
        )}
      </div>

      {/* BOTTOM DOCK */}
      <footer className="hud-bottom">
        <nav className="action-dock hud-interactive" aria-label="أزرار اللعب">
          <button
            id="btn-defense-test"
            type="button"
            className="game-btn attack"
            onClick={raid.active ? onStopRaid : onStartRaid}
          >
            <Swords size={22} />
            <span>{raid.active ? 'إنهاء الموجة' : 'اختبار الدفاع'}</span>
          </button>

          <button
            id="btn-build"
            type="button"
            className="game-btn build"
            onClick={onOpenShop}
            disabled={raid.active}
          >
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
              id="btn-shield-status"
              type="button"
              className="cam-btn"
              onClick={() => onOpenFeature('shield')}
              title="حماية القرية (المرحلة 7)"
              aria-label="حماية القرية"
            >
              <Shield size={17} />
            </button>

            <div className="cam-divider" />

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
