import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { BottomDock } from './components/BottomDock';
import { LogoTheme } from './components/EngineLogo';
import { IconShowcaseModal } from './components/IconShowcaseModal';
import { LeftDock } from './components/LeftDock';
import { RightInspector } from './components/RightInspector';
import { TopBar } from './components/TopBar';
import { ViewportStage } from './components/ViewportStage';
import { exportSceneJson, exportStandaloneHtmlGame } from './engine/exporter';
import {
  createPrefabEntity,
  DEFAULT_OPTIMIZATION,
  DEFAULT_POST_FX,
  nextEntityId,
  PrefabKind,
  SCENE_PRESETS,
  VFXCardItem,
} from './engine/presets';
import { VortexEngine2DRuntime } from './engine/runtime';
import {
  Camera2D,
  EngineLogEntry,
  EngineTelemetry,
  GameObject,
  OptimizationSettings,
  PostFXSettings,
  SimulationState,
  ViewportTool,
} from './engine/types';

function cloneEntities(list: GameObject[]): GameObject[] {
  return JSON.parse(JSON.stringify(list));
}

function nowTimeStr(): string {
  return new Date().toLocaleTimeString('ru-RU', { hour12: false });
}

const INITIAL_TELEMETRY: EngineTelemetry = {
  fps: 60,
  frameTimeMs: 4.2,
  physicsMs: 0.6,
  renderMs: 2.1,
  lightingMs: 1.1,
  particlesMs: 0.4,
  totalEntities: 0,
  visibleEntities: 0,
  culledEntities: 0,
  drawCalls: 12,
  batchedSprites: 8,
  activeParticles: 0,
  pooledCapacity: 4500,
  broadphasePairs: 0,
  narrowphaseChecks: 0,
  activeSpatialCells: 0,
  shadowPolygons: 0,
  frameHistory: Array(60).fill(5.5),
  score: 0,
  crystalsCollected: 0,
};

export function App() {
  const runtime = useMemo(() => new VortexEngine2DRuntime(), []);

  const initialPreset = SCENE_PRESETS[0];
  const initialEntities = useMemo(() => initialPreset.buildEntities(), [initialPreset]);

  const entitiesRef = useRef<GameObject[]>(initialEntities);
  const prePlaySnapshotRef = useRef<GameObject[] | null>(null);

  const [entitiesState, setEntitiesState] = useState<GameObject[]>(initialEntities);
  const [activePresetId, setActivePresetId] = useState<string>(initialPreset.id);
  const [selectedId, setSelectedId] = useState<string | null>(() => {
    const hero = initialEntities.find((e) => e.tag === 'player');
    return hero ? hero.id : initialEntities[0]?.id ?? null;
  });

  const [camera, setCamera] = useState<Camera2D>(initialPreset.camera);
  const [gravityY, setGravityY] = useState<number>(initialPreset.gravityY);
  const [postFX, setPostFX] = useState<PostFXSettings>({
    ...DEFAULT_POST_FX,
    ...initialPreset.postFX,
  });
  const [opt, setOpt] = useState<OptimizationSettings>(DEFAULT_OPTIMIZATION);

  const [simState, setSimState] = useState<SimulationState>('stopped');
  const [stepTrigger, setStepTrigger] = useState<number>(0);
  const [timeScale, setTimeScale] = useState<number>(1);
  const [activeTool, setActiveTool] = useState<ViewportTool>('select');

  const [telemetry, setTelemetry] = useState<EngineTelemetry>(INITIAL_TELEMETRY);
  const [logoTheme, setLogoTheme] = useState<LogoTheme>('cyber-neon');
  const [iconModalOpen, setIconModalOpen] = useState<boolean>(false);
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  const [logs, setLogs] = useState<EngineLogEntry[]>([
    {
      id: 'boot-1',
      timestamp: nowTimeStr(),
      category: 'CORE',
      message: 'Инициализировано ядро VORTEX 2D Hyper-Core v4.8 (Canvas2D Multi-Pass)',
      level: 'success',
    },
    {
      id: 'boot-2',
      timestamp: nowTimeStr(),
      category: 'OPT',
      message: 'Zero-GC пул частиц активирован (4500 слотов Float32Array) + Spatial Hash O(1)',
      level: 'info',
    },
    {
      id: 'boot-3',
      timestamp: nowTimeStr(),
      category: 'GFX',
      message: 'Шейдерный конвейер: HDR Neon Bloom + 2D Raycast Shadow Extrusion готовы',
      level: 'info',
    },
  ]);

  const pushLog = useCallback(
    (category: EngineLogEntry['category'], message: string, level: EngineLogEntry['level'] = 'info') => {
      setLogs((prev) => [
        ...prev.slice(-79),
        {
          id: `${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
          timestamp: nowTimeStr(),
          category,
          message,
          level,
        },
      ]);
    },
    []
  );

  const showToast = useCallback((msg: string) => {
    setToastMsg(msg);
  }, []);

  useEffect(() => {
    if (!toastMsg) return;
    const t = setTimeout(() => setToastMsg(null), 2600);
    return () => clearTimeout(t);
  }, [toastMsg]);

  const syncEntitiesToState = useCallback(() => {
    setEntitiesState([...entitiesRef.current]);
  }, []);

  // Load Scene Preset
  const handleSelectPreset = useCallback(
    (presetId: string) => {
      const preset = SCENE_PRESETS.find((p) => p.id === presetId);
      if (!preset) return;

      setSimState('stopped');
      prePlaySnapshotRef.current = null;
      runtime.resetSimulationCounters();

      const built = preset.buildEntities();
      entitiesRef.current = built;
      setEntitiesState([...built]);
      setActivePresetId(preset.id);
      setGravityY(preset.gravityY);
      setCamera({ ...preset.camera });
      setPostFX((prev) => ({ ...prev, ...DEFAULT_POST_FX, ...preset.postFX }));

      const hero = built.find((e) => e.tag === 'player');
      setSelectedId(hero ? hero.id : built[0]?.id ?? null);
      pushLog('CORE', `Загружена сцена «${preset.name}» (${built.length} узлов)`);
    },
    [runtime, pushLog]
  );

  const handleNewEmptyScene = useCallback(() => {
    setSimState('stopped');
    prePlaySnapshotRef.current = null;
    runtime.resetSimulationCounters();

    const floor = createPrefabEntity('platform', 0, 200);
    floor.name = 'Стартовая Платформа';
    floor.transform.width = 640;
    const hero = createPrefabEntity('player', 0, 110);
    const light = createPrefabEntity('light', 0, -140);

    const fresh = [floor, light, hero];
    entitiesRef.current = fresh;
    setEntitiesState([...fresh]);
    setActivePresetId('custom-empty');
    setGravityY(1250);
    setCamera({ x: 0, y: 0, zoom: 0.95, followPlayer: true });
    setSelectedId(hero.id);
    pushLog('CORE', 'Создана новая чистая сцена песочницы');
    showToast('Создана новая чистая 2D-сцена');
  }, [runtime, pushLog, showToast]);

  // Simulation Play / Stop / Pause / Step / Reset
  const handlePlayToggle = useCallback(() => {
    if (simState === 'stopped') {
      prePlaySnapshotRef.current = cloneEntities(entitiesRef.current);
      runtime.resetSimulationCounters();
      setSimState('playing');
      pushLog('GAME', 'Запущен игровой режим симуляции (Play Mode)');
    } else {
      if (prePlaySnapshotRef.current) {
        entitiesRef.current = cloneEntities(prePlaySnapshotRef.current);
        setEntitiesState([...entitiesRef.current]);
      }
      prePlaySnapshotRef.current = null;
      runtime.resetSimulationCounters();
      setSimState('stopped');
      pushLog('GAME', 'Симуляция остановлена — состояние сцены восстановлено');
    }
  }, [simState, runtime, pushLog]);

  const handlePauseToggle = useCallback(() => {
    if (simState === 'playing') {
      setSimState('paused');
      syncEntitiesToState();
      pushLog('PHYS', 'Физика поставлена на паузу — доступен пошаговый анализ кадра');
    } else if (simState === 'paused') {
      setSimState('playing');
      pushLog('PHYS', 'Симуляция продолжена');
    }
  }, [simState, syncEntitiesToState, pushLog]);

  const handleStepFrame = useCallback(() => {
    if (simState === 'paused') {
      setStepTrigger((v) => v + 1);
      setTimeout(syncEntitiesToState, 30);
    }
  }, [simState, syncEntitiesToState]);

  const handleResetScene = useCallback(() => {
    if (activePresetId === 'custom-empty') {
      handleNewEmptyScene();
    } else {
      handleSelectPreset(activePresetId);
    }
    showToast('Сцена сброшена к исходному состоянию');
  }, [activePresetId, handleNewEmptyScene, handleSelectPreset, showToast]);

  // Entity Mutations & Hierarchy Operations
  const handleMutateEntity = useCallback(
    (id: string, mutator: (ent: GameObject) => void) => {
      const target = entitiesRef.current.find((e) => e.id === id);
      if (!target) return;
      mutator(target);
      syncEntitiesToState();
    },
    [syncEntitiesToState]
  );

  const handleToggleVisible = useCallback(
    (id: string) => {
      handleMutateEntity(id, (e) => {
        e.visible = !e.visible;
      });
    },
    [handleMutateEntity]
  );

  const handleDuplicate = useCallback(
    (id: string) => {
      const orig = entitiesRef.current.find((e) => e.id === id);
      if (!orig) return;
      const copy: GameObject = JSON.parse(JSON.stringify(orig));
      copy.id = nextEntityId('dup');
      copy.name = `${orig.name} (Копия)`;
      copy.transform.x += 32;
      copy.transform.y -= 24;
      entitiesRef.current = [...entitiesRef.current, copy];
      setSelectedId(copy.id);
      syncEntitiesToState();
      pushLog('CORE', `Дублирован узел «${orig.name}»`);
    },
    [syncEntitiesToState, pushLog]
  );

  const handleDelete = useCallback(
    (id: string) => {
      const target = entitiesRef.current.find((e) => e.id === id);
      entitiesRef.current = entitiesRef.current.filter((e) => e.id !== id);
      if (selectedId === id) {
        setSelectedId(entitiesRef.current[0]?.id ?? null);
      }
      syncEntitiesToState();
      if (target) {
        pushLog('CORE', `Удалён узел «${target.name}»`);
      }
    },
    [selectedId, syncEntitiesToState, pushLog]
  );

  const handleFocusEntity = useCallback((id: string) => {
    const target = entitiesRef.current.find((e) => e.id === id);
    if (!target) return;
    setCamera((prev) => ({
      ...prev,
      x: target.transform.x,
      y: target.transform.y,
      followPlayer: false,
    }));
  }, []);

  const handleSpawnPrefab = useCallback(
    (kind: PrefabKind) => {
      const jitterX = Math.round((Math.random() - 0.5) * 60);
      const jitterY = Math.round((Math.random() - 0.5) * 40);
      const spawned = createPrefabEntity(kind, Math.round(camera.x) + jitterX, Math.round(camera.y) + jitterY);
      entitiesRef.current = [...entitiesRef.current, spawned];
      setSelectedId(spawned.id);
      syncEntitiesToState();
      runtime.particles.spawnBurst(
        spawned.transform.x,
        spawned.transform.y,
        'plasma-sparks',
        26,
        '#00F0FF',
        '#00FF9D'
      );
      pushLog('CORE', `Добавлен префаб «${spawned.name}» на координаты (${spawned.transform.x}, ${spawned.transform.y})`);
    },
    [camera.x, camera.y, runtime, syncEntitiesToState, pushLog]
  );

  // Global Delete / Duplicate Keyboard Shortcuts in Edit Mode
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (simState !== 'stopped') return;
      const el = e.target;
      if (
        el instanceof HTMLElement &&
        ['input', 'textarea', 'select'].includes(el.tagName.toLowerCase())
      ) {
        return;
      }

      if ((e.key === 'Delete' || e.key === 'Backspace') && selectedId) {
        e.preventDefault();
        handleDelete(selectedId);
      } else if ((e.ctrlKey || e.metaKey) && e.code === 'KeyD' && selectedId) {
        e.preventDefault();
        handleDuplicate(selectedId);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [simState, selectedId, handleDelete, handleDuplicate]);

  // VFX Studio Triggers
  const handleTriggerVfxBurst = useCallback(
    (card: VFXCardItem) => {
      const sel = entitiesRef.current.find((e) => e.id === selectedId);
      const bx = sel ? sel.transform.x : camera.x;
      const by = sel ? sel.transform.y : camera.y;
      runtime.particles.spawnBurst(bx, by, card.id, card.burstCount, card.colorStart, card.colorEnd);
      runtime.triggerScreenShake(5);
      pushLog('GFX', `Запущен VFX-эффект «${card.name}» (${card.burstCount} частиц в пуле)`);
    },
    [selectedId, camera.x, camera.y, runtime, pushLog]
  );

  const handleSpawnVfxEmitterNode = useCallback(
    (card: VFXCardItem) => {
      const node = createPrefabEntity('emitter', Math.round(camera.x), Math.round(camera.y));
      node.name = `VFX: ${card.name}`;
      node.emitter.preset = card.id;
      node.emitter.colorStart = card.colorStart;
      node.emitter.colorEnd = card.colorEnd;
      node.emitter.rate = 64;
      node.sprite.primaryColor = card.colorStart;
      entitiesRef.current = [...entitiesRef.current, node];
      setSelectedId(node.id);
      syncEntitiesToState();
      pushLog('GFX', `Создан постоянный узел эмиттера «${node.name}»`);
      showToast(`Добавлен узел «${node.name}»`);
    },
    [camera.x, camera.y, syncEntitiesToState, pushLog, showToast]
  );

  // Optimization Stress-Testing
  const handleSpawnStressBatch = useCallback(
    (count: number) => {
      const palette = ['#00F0FF', '#FF007A', '#00FF9D', '#FFB800', '#A855F7'];
      const batch: GameObject[] = [];
      for (let i = 0; i < count; i++) {
        const px = Math.round(camera.x + (Math.random() - 0.5) * 440);
        const py = Math.round(camera.y - 160 + (Math.random() - 0.5) * 180);
        const item = createPrefabEntity('crate', px, py);
        const isOrb = i % 2 === 0;
        item.name = isOrb ? `Стресс-Сфера #${i + 1}` : `Стресс-Куб #${i + 1}`;
        item.transform.width = 28;
        item.transform.height = 28;
        item.sprite.shape = isOrb ? 'orb-core' : 'crate-phys';
        item.sprite.primaryColor = palette[i % palette.length];
        item.physics.collider = isOrb ? 'circle' : 'box';
        item.physics.restitution = 0.78;
        item.physics.vx = (Math.random() - 0.5) * 260;
        batch.push(item);
      }
      entitiesRef.current = [...entitiesRef.current, ...batch];
      syncEntitiesToState();
      pushLog('OPT', `Стресс-тест: добавлено ${count} динамических тел (Всего: ${entitiesRef.current.length})`);
      showToast(`Добавлено +${count} физических тел для теста оптимизации`);
    },
    [camera.x, camera.y, syncEntitiesToState, pushLog, showToast]
  );

  const handleClearDynamicProps = useCallback(() => {
    const before = entitiesRef.current.length;
    entitiesRef.current = entitiesRef.current.filter(
      (e) => !(e.tag === 'prop' && e.physics.bodyType === 'dynamic')
    );
    const removed = before - entitiesRef.current.length;
    syncEntitiesToState();
    pushLog('OPT', `Удалено ${removed} динамических объектов сцены`);
    showToast(`Очищено ${removed} физических тел`);
  }, [syncEntitiesToState, pushLog, showToast]);

  const handleClearParticles = useCallback(() => {
    runtime.particles.clear();
    pushLog('OPT', 'Zero-GC пул частиц мгновенно обнулён');
  }, [runtime, pushLog]);

  // Exporters
  const currentSceneTitle = useMemo(() => {
    const found = SCENE_PRESETS.find((p) => p.id === activePresetId);
    return found ? found.name : 'VORTEX 2D Custom Scene';
  }, [activePresetId]);

  const handleExportJson = useCallback(() => {
    exportSceneJson(currentSceneTitle, gravityY, postFX, entitiesRef.current);
    pushLog('CORE', 'Экспортирован JSON-файл проекта сцены');
    showToast('Файл сцены .JSON сохранён');
  }, [currentSceneTitle, gravityY, postFX, pushLog, showToast]);

  const handleExportHtml = useCallback(() => {
    exportStandaloneHtmlGame(currentSceneTitle, gravityY, entitiesRef.current);
    pushLog('CORE', 'Собрана автономная игра HTML5 (Single-File Runtime)');
    showToast('Готовая игра HTML5 скачана!');
  }, [currentSceneTitle, gravityY, pushLog, showToast]);

  const selectedEntity = useMemo(
    () => entitiesState.find((e) => e.id === selectedId) ?? null,
    [entitiesState, selectedId]
  );

  return (
    <div className="w-screen h-screen bg-[#08090D] text-[#F0F4FF] flex flex-col overflow-hidden select-none">
      {/* Top Studio Command Bar */}
      <TopBar
        activePresetId={activePresetId}
        onSelectPreset={handleSelectPreset}
        onNewEmptyScene={handleNewEmptyScene}
        simState={simState}
        onPlayToggle={handlePlayToggle}
        onPauseToggle={handlePauseToggle}
        onStepFrame={handleStepFrame}
        onResetScene={handleResetScene}
        timeScale={timeScale}
        onTimeScaleChange={setTimeScale}
        logoTheme={logoTheme}
        onOpenIconModal={() => setIconModalOpen(true)}
        onExportJson={handleExportJson}
        onExportHtml={handleExportHtml}
      />

      {/* Main 3-Column IDE Workspace */}
      <div className="flex-1 min-h-0 flex overflow-hidden">
        {/* Left Scene Hierarchy & Prefab Spawner */}
        <LeftDock
          entities={entitiesState}
          selectedId={selectedId}
          onSelect={setSelectedId}
          onFocusEntity={handleFocusEntity}
          onToggleVisible={handleToggleVisible}
          onDuplicate={handleDuplicate}
          onDelete={handleDelete}
          onSpawnPrefab={handleSpawnPrefab}
        />

        {/* Center Interactive 2D Engine Viewport + Bottom Profiler/VFX Dock */}
        <main className="flex-1 min-w-0 min-h-0 flex flex-col overflow-hidden">
          <ViewportStage
            runtime={runtime}
            entitiesRef={entitiesRef}
            onSyncEntitiesToState={syncEntitiesToState}
            selectedId={selectedId}
            onSelect={setSelectedId}
            camera={camera}
            onCameraChange={setCamera}
            gravityY={gravityY}
            postFX={postFX}
            onToggleShadows={() =>
              setPostFX((prev) => ({ ...prev, shadows2DEnabled: !prev.shadows2DEnabled }))
            }
            opt={opt}
            onToggleSpatialOverlay={() =>
              setOpt((prev) => ({
                ...prev,
                showSpatialGridOverlay: !prev.showSpatialGridOverlay,
              }))
            }
            onToggleColliderOverlay={() =>
              setOpt((prev) => ({
                ...prev,
                showColliderOverlay: !prev.showColliderOverlay,
              }))
            }
            simState={simState}
            stepTrigger={stepTrigger}
            timeScale={timeScale}
            activeTool={activeTool}
            onToolChange={setActiveTool}
            onTelemetryUpdate={setTelemetry}
            telemetry={telemetry}
            onLog={pushLog}
          />

          <BottomDock
            telemetry={telemetry}
            logs={logs}
            onClearLogs={() => setLogs([])}
            onTriggerVfxBurst={handleTriggerVfxBurst}
            onSpawnVfxEmitterNode={handleSpawnVfxEmitterNode}
          />
        </main>

        {/* Right Modular Entity / Graphics FX / Optimization Inspector */}
        <RightInspector
          selectedEntity={selectedEntity}
          onMutateEntity={handleMutateEntity}
          gravityY={gravityY}
          onGravityChange={setGravityY}
          followPlayer={camera.followPlayer}
          onToggleFollowPlayer={() =>
            setCamera((prev) => ({ ...prev, followPlayer: !prev.followPlayer }))
          }
          postFX={postFX}
          onPostFXChange={(patch) => setPostFX((prev) => ({ ...prev, ...patch }))}
          opt={opt}
          onOptChange={(patch) => setOpt((prev) => ({ ...prev, ...patch }))}
          telemetry={telemetry}
          onTriggerShake={() => runtime.triggerScreenShake(13)}
          onSpawnStressBatch={handleSpawnStressBatch}
          onClearDynamicProps={handleClearDynamicProps}
          onClearParticles={handleClearParticles}
        />
      </div>

      {/* Custom Neon Engine Icon & Brand Kit Showcase Modal */}
      <IconShowcaseModal
        open={iconModalOpen}
        onClose={() => setIconModalOpen(false)}
        activeTheme={logoTheme}
        onSelectTheme={(t) => {
          setLogoTheme(t);
          pushLog('GFX', `Применён неоновый скин эмблемы движка: ${t}`);
        }}
      />

      {/* Non-Intrusive Studio Notification Toast */}
      {toastMsg && (
        <div className="fixed bottom-5 right-6 z-50 px-4 py-2 rounded-xl bg-[#0F1118]/95 border border-[#00F0FF]/60 text-xs font-semibold text-[#00F0FF] shadow-[0_0_25px_rgba(0,240,255,0.3)] pointer-events-none">
          {toastMsg}
        </div>
      )}
    </div>
  );
}

export default App;
