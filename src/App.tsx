import { useEffect, useRef, useState } from 'react';
import { INITIAL_RESOURCES, STARTER_TOWN_HALL } from './core/constants';
import { UPCOMING_FEATURES } from './core/roadmap';
import type {
  CameraPreset,
  GridPos,
  LightingMood,
  UpcomingFeatureId,
} from './core/types';
import { BuildingCard } from './ui/BuildingCard';
import { HudOverlay } from './ui/HudOverlay';
import { PhaseModal } from './ui/PhaseModal';
import { SceneManager } from './world/sceneManager';

export function App() {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const sceneRef = useRef<SceneManager | null>(null);

  const [mood, setMood] = useState<LightingMood>('day');
  const [gridVisible, setGridVisible] = useState(true);
  const [hoveredTile, setHoveredTile] = useState<GridPos | null>(null);
  const [selectedBuildingId, setSelectedBuildingId] = useState<string | null>(null);
  const [activeFeature, setActiveFeature] = useState<UpcomingFeatureId | null>(null);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const manager = new SceneManager(container, 'day', {
      onSelectBuilding: (id) => setSelectedBuildingId(id),
      onHoverTile: (tile) => setHoveredTile(tile),
    });
    sceneRef.current = manager;

    return () => {
      manager.dispose();
      sceneRef.current = null;
    };
  }, []);

  useEffect(() => {
    sceneRef.current?.setMood(mood);
  }, [mood]);

  useEffect(() => {
    sceneRef.current?.setGridVisible(gridVisible);
  }, [gridVisible]);

  useEffect(() => {
    sceneRef.current?.setSelectedBuilding(selectedBuildingId);
  }, [selectedBuildingId]);

  const handleCameraPreset = (preset: CameraPreset) => {
    sceneRef.current?.setCameraPreset(preset);
  };

  return (
    <main className="game-shell">
      <div ref={mountRef} className="canvas-mount" />

      <HudOverlay
        resources={INITIAL_RESOURCES}
        mood={mood}
        gridVisible={gridVisible}
        hoveredTile={hoveredTile}
        onToggleMood={() => setMood((m) => (m === 'day' ? 'sunset' : 'day'))}
        onToggleGrid={() => setGridVisible((g) => !g)}
        onZoomIn={() => sceneRef.current?.zoomBy(0.8)}
        onZoomOut={() => sceneRef.current?.zoomBy(1.25)}
        onRotateLeft={() => sceneRef.current?.rotateBy(Math.PI / 6)}
        onRotateRight={() => sceneRef.current?.rotateBy(-Math.PI / 6)}
        onCameraPreset={handleCameraPreset}
        onOpenFeature={(id) => setActiveFeature(id)}
      />

      {selectedBuildingId === STARTER_TOWN_HALL.id && (
        <BuildingCard
          building={STARTER_TOWN_HALL}
          onClose={() => setSelectedBuildingId(null)}
          onFocus={() => handleCameraPreset('closeup')}
          onUpgradeClick={() => setActiveFeature('upgrade')}
        />
      )}

      {activeFeature && (
        <PhaseModal
          feature={UPCOMING_FEATURES[activeFeature]}
          onClose={() => setActiveFeature(null)}
        />
      )}
    </main>
  );
}

export default App;
