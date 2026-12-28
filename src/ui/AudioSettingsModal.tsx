import { Music, Volume2, VolumeX, X } from 'lucide-react';
import type { AudioSettings, SfxKind } from '../core/audioEngine';

interface AudioSettingsModalProps {
  settings: AudioSettings;
  unlocked: boolean;
  onUpdate: (partial: Partial<AudioSettings>) => void;
  onTestSfx: (kind: SfxKind) => void;
  onClose: () => void;
}

const TEST_SOUNDS: Array<{ kind: SfxKind; labelAr: string }> = [
  { kind: 'click', labelAr: 'زر' },
  { kind: 'build', labelAr: 'بناء' },
  { kind: 'upgradeComplete', labelAr: 'ترقية' },
  { kind: 'collectGold', labelAr: 'ذهب' },
  { kind: 'collectElixir', labelAr: 'إكسير' },
  { kind: 'train', labelAr: 'تدريب' },
  { kind: 'archerShot', labelAr: 'برج رماة' },
  { kind: 'cannonShot', labelAr: 'مدفع' },
  { kind: 'mageShot', labelAr: 'سحر' },
  { kind: 'hit', labelAr: 'ضربة' },
  { kind: 'explosion', labelAr: 'انفجار' },
  { kind: 'destroy', labelAr: 'تدمير' },
  { kind: 'victory', labelAr: 'انتصار' },
  { kind: 'defeat', labelAr: 'هزيمة' },
];

export function AudioSettingsModal({
  settings,
  unlocked,
  onUpdate,
  onTestSfx,
  onClose,
}: AudioSettingsModalProps) {
  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true" onClick={onClose}>
      <div className="modal-card audio-modal" onClick={(e) => e.stopPropagation()}>
        <div className="modal-head">
          <div>
            <span className="modal-phase-tag">متوافق مع iPad وSafari</span>
            <h2>إعدادات الصوت والمؤثرات</h2>
          </div>
          <button
            id="btn-close-audio-modal"
            type="button"
            className="close-icon-btn"
            onClick={onClose}
            aria-label="إغلاق"
          >
            <X size={18} />
          </button>
        </div>

        <p className="modal-summary">
          {unlocked
            ? 'النظام الصوتي مفعّل ويعمل الآن بموسيقى ومؤثرات مولّدة حية بدون حقوق نشر.'
            : 'اضغط أي زر أدناه لتفعيل الصوت (بسبب قيود التشغيل التلقائي في المتصفحات وiPad).'}
        </p>

        <div className="audio-controls">
          <div className="audio-row">
            <div className="audio-row-label">
              <Music size={18} />
              <span>الموسيقى الخلفية</span>
            </div>
            <button
              id="btn-toggle-music"
              type="button"
              className={`toggle-pill ${settings.musicEnabled ? 'on' : ''}`}
              onClick={() => onUpdate({ musicEnabled: !settings.musicEnabled })}
            >
              {settings.musicEnabled ? 'مفعّلة' : 'مكتومة'}
            </button>
          </div>
          <label className="slider-row">
            <span>مستوى الموسيقى</span>
            <input
              id="slider-music-volume"
              type="range"
              min={0}
              max={100}
              value={Math.round(settings.musicVolume * 100)}
              onChange={(e) => onUpdate({ musicVolume: Number(e.target.value) / 100 })}
            />
            <strong>{Math.round(settings.musicVolume * 100)}%</strong>
          </label>

          <div className="audio-row">
            <div className="audio-row-label">
              {settings.sfxEnabled ? <Volume2 size={18} /> : <VolumeX size={18} />}
              <span>المؤثرات الصوتية</span>
            </div>
            <button
              id="btn-toggle-sfx"
              type="button"
              className={`toggle-pill ${settings.sfxEnabled ? 'on' : ''}`}
              onClick={() => onUpdate({ sfxEnabled: !settings.sfxEnabled })}
            >
              {settings.sfxEnabled ? 'مفعّلة' : 'مكتومة'}
            </button>
          </div>
          <label className="slider-row">
            <span>مستوى المؤثرات</span>
            <input
              id="slider-sfx-volume"
              type="range"
              min={0}
              max={100}
              value={Math.round(settings.sfxVolume * 100)}
              onChange={(e) => onUpdate({ sfxVolume: Number(e.target.value) / 100 })}
            />
            <strong>{Math.round(settings.sfxVolume * 100)}%</strong>
          </label>
        </div>

        <div className="sfx-test-wrap">
          <h3>تجربة الأصوات مباشرة</h3>
          <div className="sfx-test-grid">
            {TEST_SOUNDS.map((item) => (
              <button
                key={item.kind}
                id={`btn-test-sfx-${item.kind}`}
                type="button"
                className="sfx-chip"
                onClick={() => onTestSfx(item.kind)}
              >
                {item.labelAr}
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
