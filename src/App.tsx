import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { audioEngine, type AudioSettings, type SfxKind } from './core/audioEngine';
import {
  BUILDING_DEFS,
  computeCapacities,
  getBuildCost,
  getCollectCap,
  getDefenseDamage,
  getMaxHp,
  getProductionRatePerSec,
  getStorageBonus,
  getUpgradeCost,
  isAreaOccupied,
} from './core/buildings';
import { GRID_SIZE } from './core/constants';
import { UPCOMING_FEATURES } from './core/roadmap';
import { loadSavedGame, saveGameState } from './core/storage';
import type {
  BuildingInfo,
  BuildingType,
  CameraPreset,
  GridPos,
  LightingMood,
  PlacedBuilding,
  RaidHudState,
  UpcomingFeatureId,
} from './core/types';
import { AudioSettingsModal } from './ui/AudioSettingsModal';
import { BuildingCard } from './ui/BuildingCard';
import { HudOverlay } from './ui/HudOverlay';
import { PhaseModal } from './ui/PhaseModal';
import { ShopModal } from './ui/ShopModal';
import { SceneManager } from './world/sceneManager';

const EMPTY_RAID: RaidHudState = {
  active: false,
  wave: 1,
  enemiesRemaining: 0,
  enemiesTotal: 0,
  townHallHp: 1500,
  townHallMaxHp: 1500,
  result: null,
  rewardGold: 0,
  rewardElixir: 0,
};

function buildInfoFor(b: PlacedBuilding): BuildingInfo {
  const def = BUILDING_DEFS[b.type];
  const upg = getUpgradeCost(b.type, b.level);
  const stats: Array<{ labelAr: string; value: string }> = [
    { labelAr: 'نقاط الصحة', value: b.maxHp.toLocaleString('en-US') },
    { labelAr: 'المساحة', value: `${def.footprint.w} × ${def.footprint.d}` },
  ];

  if (def.damage) {
    stats.push({ labelAr: 'الضرر', value: `${getDefenseDamage(b.type, b.level)}` });
    stats.push({ labelAr: 'المدى', value: `${def.range}` });
  } else if (def.productionPerHour) {
    const rateHr = def.productionPerHour + (b.level - 1) * (def.productionPerLevel ?? 0);
    stats.push({ labelAr: 'الإنتاج/ساعة', value: rateHr.toLocaleString('en-US') });
    stats.push({ labelAr: 'المخزون', value: `${Math.floor(b.storedAmount)} / ${getCollectCap(b.type, b.level)}` });
  } else if (def.storageBonus) {
    stats.push({ labelAr: 'السعة', value: getStorageBonus(b.type, b.level).toLocaleString('en-US') });
    stats.push({ labelAr: 'المستوى', value: `${b.level} من ${def.maxLevel}` });
  } else {
    stats.push({ labelAr: 'المستوى', value: `${b.level} من ${def.maxLevel}` });
    stats.push({ labelAr: 'النوع', value: 'حماية' });
  }

  return {
    id: b.id,
    type: b.type,
    nameAr: def.nameAr,
    subtitleAr: def.subtitleAr,
    level: b.level,
    maxLevel: def.maxLevel,
    hp: b.hp,
    maxHp: b.maxHp,
    footprint: def.footprint,
    position: { x: b.x, z: b.z },
    descriptionAr: def.descriptionAr,
    storedAmount: b.storedAmount,
    collectCap: getCollectCap(b.type, b.level),
    upgradeCost: upg.cost,
    upgradeCurrency: upg.currency,
    upgradeSeconds: upg.seconds,
    upgradeEndsAt: b.upgradeEndsAt,
    stats,
  };
}

export function App() {
  const initialSave = useMemo(() => loadSavedGame(), []);
  const mountRef = useRef<HTMLDivElement | null>(null);
  const sceneRef = useRef<SceneManager | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  const [buildings, setBuildings] = useState<PlacedBuilding[]>(initialSave.buildings);
  const [gold, setGold] = useState<number>(initialSave.gold);
  const [elixir, setElixir] = useState<number>(initialSave.elixir);
  const [gems] = useState<number>(initialSave.gems);
  const [nowMs, setNowMs] = useState<number>(() => Date.now());

  const [mood, setMood] = useState<LightingMood>('day');
  const [gridVisible, setGridVisible] = useState(true);
  const [hoveredTile, setHoveredTile] = useState<GridPos | null>(null);
  const [selectedBuildingId, setSelectedBuildingId] = useState<string | null>(null);
  const [placementType, setPlacementType] = useState<BuildingType | null>(null);
  const [movingBuildingId, setMovingBuildingId] = useState<string | null>(null);

  const [shopOpen, setShopOpen] = useState(false);
  const [audioOpen, setAudioOpen] = useState(false);
  const [activeFeature, setActiveFeature] = useState<UpcomingFeatureId | null>(null);
  const [toastText, setToastText] = useState<string | null>(null);
  const [raid, setRaid] = useState<RaidHudState>(EMPTY_RAID);
  const [waveNumber, setWaveNumber] = useState(1);

  const [audioSettings, setAudioSettings] = useState<AudioSettings>(() => audioEngine.getSettings());
  const [audioUnlocked, setAudioUnlocked] = useState<boolean>(() => audioEngine.isUnlocked());

  const capacities = useMemo(() => computeCapacities(buildings), [buildings]);
  const buildersBusy = useMemo(
    () => buildings.filter((b) => b.upgradeEndsAt !== null && b.upgradeEndsAt > nowMs).length,
    [buildings, nowMs],
  );
  const buildersTotal = 2;

  const showToast = useCallback((msg: string) => {
    setToastText(msg);
    if (toastTimerRef.current !== null) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setToastText(null), 2600);
  }, []);

  // Refs so SceneManager event callbacks always read latest state without rebuilding WebGL scene
  const buildingsRef = useRef(buildings);
  const goldRef = useRef(gold);
  const elixirRef = useRef(elixir);
  const capRef = useRef(capacities);
  const raidRewardPaidRef = useRef(false);

  useEffect(() => {
    buildingsRef.current = buildings;
    goldRef.current = gold;
    elixirRef.current = elixir;
    capRef.current = capacities;
  }, [buildings, gold, elixir, capacities]);

  // Subscribe to audio engine updates & unlock automatically on first interaction (iPad Safari safe)
  useEffect(() => {
    const unsub = audioEngine.subscribe((s, unlocked) => {
      setAudioSettings(s);
      setAudioUnlocked(unlocked);
    });
    const unlockOnce = () => {
      audioEngine.unlock();
      window.removeEventListener('pointerdown', unlockOnce);
      window.removeEventListener('touchstart', unlockOnce);
      window.removeEventListener('keydown', unlockOnce);
    };
    window.addEventListener('pointerdown', unlockOnce, { passive: true });
    window.addEventListener('touchstart', unlockOnce, { passive: true });
    window.addEventListener('keydown', unlockOnce);
    return () => {
      unsub();
      window.removeEventListener('pointerdown', unlockOnce);
      window.removeEventListener('touchstart', unlockOnce);
      window.removeEventListener('keydown', unlockOnce);
    };
  }, []);

  const handleCollectBuilding = useCallback(
    (buildingId: string) => {
      const target = buildingsRef.current.find((b) => b.id === buildingId);
      if (!target) return;
      if (target.type !== 'gold_mine' && target.type !== 'elixir_collector') return;
      const amount = Math.floor(target.storedAmount);
      if (amount <= 0) return;

      if (target.type === 'gold_mine') {
        const room = capRef.current.goldMax - goldRef.current;
        if (room <= 0) {
          audioEngine.playSfx('error');
          showToast('مخزن الذهب ممتلئ!');
          return;
        }
        const gain = Math.min(amount, room);
        setGold((g) => Math.min(capRef.current.goldMax, g + gain));
        setBuildings((prev) =>
          prev.map((b) =>
            b.id === buildingId ? { ...b, storedAmount: Math.max(0, b.storedAmount - gain) } : b,
          ),
        );
        audioEngine.playSfx('collectGold');
        sceneRef.current?.spawnCollectSparkles(buildingId, 'gold');
        showToast(`تم جمع +${gain} ذهب`);
      } else {
        const room = capRef.current.elixirMax - elixirRef.current;
        if (room <= 0) {
          audioEngine.playSfx('error');
          showToast('مخزن الإكسير ممتلئ!');
          return;
        }
        const gain = Math.min(amount, room);
        setElixir((e) => Math.min(capRef.current.elixirMax, e + gain));
        setBuildings((prev) =>
          prev.map((b) =>
            b.id === buildingId ? { ...b, storedAmount: Math.max(0, b.storedAmount - gain) } : b,
          ),
        );
        audioEngine.playSfx('collectElixir');
        sceneRef.current?.spawnCollectSparkles(buildingId, 'elixir');
        showToast(`تم جمع +${gain} إكسير`);
      }
    },
    [showToast],
  );

  const handlePlaceAt = useCallback(
    (type: BuildingType, x: number, z: number) => {
      const def = BUILDING_DEFS[type];
      const currentCount = buildingsRef.current.filter((b) => b.type === type).length;
      if (currentCount >= def.maxCount) {
        audioEngine.playSfx('error');
        showToast('وصلت للحد الأقصى من هذا المبنى');
        setPlacementType(null);
        return;
      }
      if (isAreaOccupied(buildingsRef.current, x, z, def.footprint.w, def.footprint.d, GRID_SIZE)) {
        audioEngine.playSfx('error');
        showToast('المكان غير متاح — اختر خلية فارغة');
        return;
      }
      const { cost, currency } = getBuildCost(type);
      const balance = currency === 'gold' ? goldRef.current : elixirRef.current;
      if (balance < cost) {
        audioEngine.playSfx('error');
        showToast(currency === 'gold' ? 'الذهب غير كافٍ للبناء' : 'الإكسير غير كافٍ للبناء');
        return;
      }

      if (currency === 'gold') setGold((g) => g - cost);
      else setElixir((e) => e - cost);

      const newId = `${type}-${Date.now()}-${Math.floor(Math.random() * 999)}`;
      const maxHp = getMaxHp(type, 1);
      const newBuilding: PlacedBuilding = {
        id: newId,
        type,
        level: 1,
        x,
        z,
        hp: maxHp,
        maxHp,
        storedAmount: 0,
        upgradeEndsAt: null,
      };
      setBuildings((prev) => [...prev, newBuilding]);
      audioEngine.playSfx('build');
      showToast(`تم بناء ${def.nameAr}`);

      // Keep placement mode active for walls so placing multiple walls is super fast!
      if (type !== 'wall') {
        setPlacementType(null);
        setSelectedBuildingId(newId);
      }
    },
    [showToast],
  );

  const handleMoveAt = useCallback(
    (buildingId: string, x: number, z: number) => {
      const target = buildingsRef.current.find((b) => b.id === buildingId);
      if (!target) return;
      const def = BUILDING_DEFS[target.type];
      if (
        isAreaOccupied(
          buildingsRef.current,
          x,
          z,
          def.footprint.w,
          def.footprint.d,
          GRID_SIZE,
          buildingId,
        )
      ) {
        audioEngine.playSfx('error');
        showToast('المكان مشغول — اختر موقعاً آخر');
        return;
      }
      setBuildings((prev) =>
        prev.map((b) => (b.id === buildingId ? { ...b, x, z } : b)),
      );
      audioEngine.playSfx('build');
      showToast(`تم نقل ${def.nameAr}`);
      setMovingBuildingId(null);
    },
    [showToast],
  );

  // Mount Three.js SceneManager once
  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const manager = new SceneManager(container, 'day', {
      onSelectBuilding: (id) => {
        if (id) audioEngine.playSfx('click');
        setSelectedBuildingId(id);
      },
      onCollectBuilding: (id) => handleCollectBuilding(id),
      onHoverTile: (tile) => setHoveredTile(tile),
      onPlaceAt: (type, x, z) => handlePlaceAt(type, x, z),
      onMoveAt: (id, x, z) => handleMoveAt(id, x, z),
      onRaidUpdate: (state) => setRaid(state),
    });
    sceneRef.current = manager;

    return () => {
      manager.dispose();
      sceneRef.current = null;
    };
  }, [handleCollectBuilding, handleMoveAt, handlePlaceAt]);

  // Pay raid victory reward once per completed wave
  useEffect(() => {
    if (raid.result === 'victory' && !raidRewardPaidRef.current) {
      raidRewardPaidRef.current = true;
      setGold((g) => Math.min(capRef.current.goldMax, g + raid.rewardGold));
      setElixir((e) => Math.min(capRef.current.elixirMax, e + raid.rewardElixir));
      setWaveNumber((w) => w + 1);
    } else if (!raid.active) {
      raidRewardPaidRef.current = false;
    }
  }, [raid.active, raid.result, raid.rewardElixir, raid.rewardGold]);

  // Sync buildings & fill ratios into 3D scene
  useEffect(() => {
    sceneRef.current?.syncBuildings(
      buildings,
      gold / Math.max(1, capacities.goldMax),
      elixir / Math.max(1, capacities.elixirMax),
    );
  }, [buildings, capacities.elixirMax, capacities.goldMax, elixir, gold]);

  useEffect(() => {
    sceneRef.current?.setMood(mood);
  }, [mood]);

  useEffect(() => {
    sceneRef.current?.setGridVisible(gridVisible);
  }, [gridVisible]);

  useEffect(() => {
    sceneRef.current?.setSelectedBuilding(selectedBuildingId);
  }, [selectedBuildingId]);

  useEffect(() => {
    sceneRef.current?.setPlacementMode(placementType);
  }, [placementType]);

  useEffect(() => {
    sceneRef.current?.setMoveMode(movingBuildingId);
  }, [movingBuildingId]);

  // Real-time resource extraction tick + upgrade completion tick (every 1s)
  useEffect(() => {
    const id = window.setInterval(() => {
      const now = Date.now();
      setNowMs(now);

      setBuildings((prev) => {
        let changed = false;
        let finishedName: string | null = null;
        const next = prev.map((b) => {
          // Check finished upgrade
          if (b.upgradeEndsAt !== null && b.upgradeEndsAt <= now) {
            changed = true;
            const newLevel = b.level + 1;
            const newMaxHp = getMaxHp(b.type, newLevel);
            finishedName = BUILDING_DEFS[b.type].nameAr;
            return {
              ...b,
              level: newLevel,
              hp: newMaxHp,
              maxHp: newMaxHp,
              upgradeEndsAt: null,
            };
          }
          // Produce resources continuously when not upgrading
          const rate = getProductionRatePerSec(b.type, b.level);
          const cap = getCollectCap(b.type, b.level);
          if (rate > 0 && cap > 0 && !b.upgradeEndsAt && b.storedAmount < cap) {
            changed = true;
            return {
              ...b,
              storedAmount: Math.min(cap, b.storedAmount + rate),
            };
          }
          return b;
        });

        if (finishedName) {
          audioEngine.playSfx('upgradeComplete');
          showToast(`اكتملت ترقية ${finishedName}!`);
        }
        return changed ? next : prev;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [showToast]);

  // Auto-save village state locally (throttled cleanly)
  useEffect(() => {
    const t = window.setTimeout(() => {
      saveGameState({ gold, elixir, gems, buildings });
    }, 600);
    return () => window.clearTimeout(t);
  }, [buildings, elixir, gems, gold]);

  const handleCollectAll = () => {
    let totalGold = 0;
    let totalElixir = 0;
    const roomGold = capacities.goldMax - gold;
    const roomElixir = capacities.elixirMax - elixir;

    const next = buildings.map((b) => {
      if (b.upgradeEndsAt || b.storedAmount < 1) return b;
      if (b.type === 'gold_mine' && totalGold < roomGold) {
        const take = Math.min(Math.floor(b.storedAmount), roomGold - totalGold);
        if (take > 0) {
          totalGold += take;
          sceneRef.current?.spawnCollectSparkles(b.id, 'gold');
          return { ...b, storedAmount: b.storedAmount - take };
        }
      }
      if (b.type === 'elixir_collector' && totalElixir < roomElixir) {
        const take = Math.min(Math.floor(b.storedAmount), roomElixir - totalElixir);
        if (take > 0) {
          totalElixir += take;
          sceneRef.current?.spawnCollectSparkles(b.id, 'elixir');
          return { ...b, storedAmount: b.storedAmount - take };
        }
      }
      return b;
    });

    if (totalGold > 0 || totalElixir > 0) {
      setBuildings(next);
      if (totalGold > 0) {
        setGold((g) => Math.min(capacities.goldMax, g + totalGold));
        audioEngine.playSfx('collectGold');
      }
      if (totalElixir > 0) {
        setElixir((e) => Math.min(capacities.elixirMax, e + totalElixir));
        audioEngine.playSfx('collectElixir');
      }
      showToast(`تم جمع +${totalGold} ذهب و +${totalElixir} إكسير`);
    } else {
      audioEngine.playSfx('error');
      showToast('المخازن ممتلئة أو لا توجد موارد للجمع');
    }
  };

  const handleUpgradeSelected = () => {
    if (!selectedBuildingId) return;
    const target = buildings.find((b) => b.id === selectedBuildingId);
    if (!target) return;
    const upg = getUpgradeCost(target.type, target.level);
    if (upg.cost === null) return;
    if (buildersBusy >= buildersTotal) {
      audioEngine.playSfx('error');
      showToast('جميع البنّائين مشغولون حالياً');
      return;
    }
    const bal = upg.currency === 'gold' ? gold : elixir;
    if (bal < upg.cost) {
      audioEngine.playSfx('error');
      showToast(upg.currency === 'gold' ? 'الذهب غير كافٍ للترقية' : 'الإكسير غير كافٍ للترقية');
      return;
    }

    if (upg.currency === 'gold') setGold((g) => g - upg.cost!);
    else setElixir((e) => e - upg.cost!);

    setBuildings((prev) =>
      prev.map((b) =>
        b.id === target.id ? { ...b, upgradeEndsAt: Date.now() + upg.seconds * 1000 } : b,
      ),
    );
    audioEngine.playSfx('upgradeStart');
    showToast(`بدأت ترقية ${BUILDING_DEFS[target.type].nameAr} (${upg.seconds}ث)`);
  };

  const pendingGold = useMemo(
    () =>
      buildings
        .filter((b) => b.type === 'gold_mine' && !b.upgradeEndsAt)
        .reduce((sum, b) => sum + b.storedAmount, 0),
    [buildings],
  );
  const pendingElixir = useMemo(
    () =>
      buildings
        .filter((b) => b.type === 'elixir_collector' && !b.upgradeEndsAt)
        .reduce((sum, b) => sum + b.storedAmount, 0),
    [buildings],
  );

  const selectedBuilding = useMemo(
    () => buildings.find((b) => b.id === selectedBuildingId) ?? null,
    [buildings, selectedBuildingId],
  );
  const selectedInfo = useMemo(
    () => (selectedBuilding ? buildInfoFor(selectedBuilding) : null),
    [selectedBuilding],
  );
  const townHallLevel = buildings.find((b) => b.type === 'town_hall')?.level ?? 1;
  const movingBuildingName = movingBuildingId
    ? BUILDING_DEFS[buildings.find((b) => b.id === movingBuildingId)?.type ?? 'wall'].nameAr
    : null;

  const canAffordUpgrade = selectedInfo?.upgradeCost
    ? (selectedInfo.upgradeCurrency === 'gold' ? gold : elixir) >= selectedInfo.upgradeCost
    : false;

  const handleTestSfx = (kind: SfxKind) => {
    audioEngine.playSfx(kind);
  };

  return (
    <main className="game-shell">
      <div ref={mountRef} className="canvas-mount" />

      <HudOverlay
        townHallLevel={townHallLevel}
        resources={{
          gold,
          goldMax: capacities.goldMax,
          elixir,
          elixirMax: capacities.elixirMax,
          gems,
          buildersBusy,
          buildersTotal,
        }}
        pendingGold={pendingGold}
        pendingElixir={pendingElixir}
        mood={mood}
        gridVisible={gridVisible}
        soundMuted={!audioSettings.musicEnabled && !audioSettings.sfxEnabled}
        hoveredTile={hoveredTile}
        placementType={placementType}
        movingBuildingName={movingBuildingName}
        raid={raid}
        toastText={toastText}
        onToggleMood={() => {
          audioEngine.playSfx('click');
          setMood((m) => (m === 'day' ? 'sunset' : 'day'));
        }}
        onToggleGrid={() => {
          audioEngine.playSfx('click');
          setGridVisible((g) => !g);
        }}
        onOpenAudio={() => {
          audioEngine.playSfx('click');
          setAudioOpen(true);
        }}
        onCollectAll={handleCollectAll}
        onZoomIn={() => {
          audioEngine.playSfx('click');
          sceneRef.current?.zoomBy(0.8);
        }}
        onZoomOut={() => {
          audioEngine.playSfx('click');
          sceneRef.current?.zoomBy(1.25);
        }}
        onRotateLeft={() => {
          audioEngine.playSfx('click');
          sceneRef.current?.rotateBy(Math.PI / 6);
        }}
        onRotateRight={() => {
          audioEngine.playSfx('click');
          sceneRef.current?.rotateBy(-Math.PI / 6);
        }}
        onCameraPreset={(preset: CameraPreset) => {
          audioEngine.playSfx('click');
          sceneRef.current?.setCameraPreset(preset);
        }}
        onOpenShop={() => {
          audioEngine.playSfx('click');
          setSelectedBuildingId(null);
          setPlacementType(null);
          setMovingBuildingId(null);
          setShopOpen(true);
        }}
        onStartRaid={() => {
          sceneRef.current?.startDefenseRaid(waveNumber);
        }}
        onStopRaid={() => {
          audioEngine.playSfx('click');
          sceneRef.current?.stopDefenseRaid();
        }}
        onCancelMode={() => {
          audioEngine.playSfx('click');
          setPlacementType(null);
          setMovingBuildingId(null);
        }}
        onOpenFeature={(id) => {
          audioEngine.playSfx('click');
          setActiveFeature(id);
        }}
      />

      {selectedInfo && !placementType && !movingBuildingId && !raid.active && (
        <BuildingCard
          building={selectedInfo}
          nowMs={nowMs}
          canAffordUpgrade={canAffordUpgrade}
          hasFreeBuilder={buildersBusy < buildersTotal}
          raidActive={raid.active}
          onClose={() => {
            audioEngine.playSfx('click');
            setSelectedBuildingId(null);
          }}
          onFocus={() => {
            audioEngine.playSfx('click');
            sceneRef.current?.focusBuilding(selectedInfo.id);
          }}
          onMove={() => {
            audioEngine.playSfx('click');
            setMovingBuildingId(selectedInfo.id);
            setSelectedBuildingId(null);
          }}
          onCollect={() => handleCollectBuilding(selectedInfo.id)}
          onUpgrade={handleUpgradeSelected}
        />
      )}

      {shopOpen && (
        <ShopModal
          buildings={buildings}
          resources={{
            gold,
            goldMax: capacities.goldMax,
            elixir,
            elixirMax: capacities.elixirMax,
            gems,
            buildersBusy,
            buildersTotal,
          }}
          onSelectType={(type) => {
            audioEngine.playSfx('click');
            setShopOpen(false);
            setPlacementType(type);
          }}
          onClose={() => {
            audioEngine.playSfx('click');
            setShopOpen(false);
          }}
        />
      )}

      {audioOpen && (
        <AudioSettingsModal
          settings={audioSettings}
          unlocked={audioUnlocked}
          onUpdate={(partial) => audioEngine.updateSettings(partial)}
          onTestSfx={handleTestSfx}
          onClose={() => {
            audioEngine.playSfx('click');
            setAudioOpen(false);
          }}
        />
      )}

      {raid.result && (
        <div className="modal-backdrop" role="dialog" aria-modal="true">
          <div className="modal-card">
            <div className="modal-head">
              <div>
                <span className="modal-phase-tag">
                  {raid.result === 'victory' ? 'انتصار الدفاع!' : 'انهزام في الاختبار'}
                </span>
                <h2>
                  {raid.result === 'victory'
                    ? `تم صد موجة الأعداء ${raid.wave}`
                    : 'دُمرت قاعة الفجر — عزز دفاعاتك'}
                </h2>
              </div>
            </div>
            <p className="modal-summary">
              {raid.result === 'victory'
                ? `نجحت أبراجك وأسوارك في حماية القرية! حصلت على مكافأة +${raid.rewardGold} ذهب و +${raid.rewardElixir} إكسير.`
                : 'جرّب بناء أبراج رماة أو مدافع أو برجا سحريا إضافيا وتطوير الأسوار حول قاعة الفجر ثم أعد الاختبار.'}
            </p>
            <button
              id="btn-close-raid-result"
              type="button"
              className="modal-ok-btn"
              onClick={() => {
                audioEngine.playSfx('click');
                sceneRef.current?.stopDefenseRaid();
              }}
            >
              إعادة القرية والعودة للبناء
            </button>
          </div>
        </div>
      )}

      {activeFeature && (
        <PhaseModal
          feature={UPCOMING_FEATURES[activeFeature]}
          onClose={() => {
            audioEngine.playSfx('click');
            setActiveFeature(null);
          }}
        />
      )}
    </main>
  );
}

export default App;
