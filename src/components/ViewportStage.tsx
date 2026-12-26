import React, { useEffect, useRef, useState } from 'react';
import {
  Crosshair,
  Grid,
  Hand,
  Magnet,
  Maximize2,
  MousePointer,
  Move,
  Paintbrush,
  RotateCw,
  Shield,
  SunMedium,
  Zap,
} from 'lucide-react';
import { createPrefabEntity } from '../engine/presets';
import { InputState, VortexEngine2DRuntime } from '../engine/runtime';
import {
  Camera2D,
  EngineTelemetry,
  GameObject,
  OptimizationSettings,
  PostFXSettings,
  SimulationState,
  ViewportTool,
} from '../engine/types';

interface ViewportStageProps {
  runtime: VortexEngine2DRuntime;
  entitiesRef: React.MutableRefObject<GameObject[]>;
  onSyncEntitiesToState: () => void;
  selectedId: string | null;
  onSelect: (id: string | null) => void;
  camera: Camera2D;
  onCameraChange: (next: Camera2D) => void;
  gravityY: number;
  postFX: PostFXSettings;
  onToggleShadows: () => void;
  opt: OptimizationSettings;
  onToggleSpatialOverlay: () => void;
  onToggleColliderOverlay: () => void;
  simState: SimulationState;
  stepTrigger: number;
  timeScale: number;
  activeTool: ViewportTool;
  onToolChange: (tool: ViewportTool) => void;
  onTelemetryUpdate: (telemetry: EngineTelemetry) => void;
  telemetry: EngineTelemetry;
  onLog: (category: 'CORE' | 'OPT' | 'GFX' | 'PHYS' | 'GAME', msg: string) => void;
}

type DragMode =
  | 'none'
  | 'pan'
  | 'move-free'
  | 'move-x'
  | 'move-y'
  | 'rotate'
  | 'scale';

export const ViewportStage: React.FC<ViewportStageProps> = ({
  runtime,
  entitiesRef,
  onSyncEntitiesToState,
  selectedId,
  onSelect,
  camera,
  onCameraChange,
  gravityY,
  postFX,
  onToggleShadows,
  opt,
  onToggleSpatialOverlay,
  onToggleColliderOverlay,
  simState,
  stepTrigger,
  timeScale,
  activeTool,
  onToolChange,
  onTelemetryUpdate,
  telemetry,
  onLog,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const cameraRef = useRef<Camera2D>(camera);
  cameraRef.current = camera;

  const [showGrid, setShowGrid] = useState(true);
  const [snapGrid, setSnapGrid] = useState(false);
  const [cursorWorld, setCursorWorld] = useState<{ x: number; y: number }>({ x: 0, y: 0 });

  const inputRef = useRef<InputState>({
    left: false,
    right: false,
    up: false,
    down: false,
    jumpPressed: false,
    dashPressed: false,
  });

  const dragRef = useRef<{
    mode: DragMode;
    startScreenX: number;
    startScreenY: number;
    startWorldX: number;
    startWorldY: number;
    startCamX: number;
    startCamY: number;
    entityId: string | null;
    origX: number;
    origY: number;
    origW: number;
    origH: number;
    origRot: number;
  }>({
    mode: 'none',
    startScreenX: 0,
    startScreenY: 0,
    startWorldX: 0,
    startWorldY: 0,
    startCamX: 0,
    startCamY: 0,
    entityId: null,
    origX: 0,
    origY: 0,
    origW: 64,
    origH: 64,
    origRot: 0,
  });

  // Keyboard listener for Gameplay & Editor Tool Hotkeys
  useEffect(() => {
    const isTypingInput = (el: EventTarget | null) => {
      if (!(el instanceof HTMLElement)) return false;
      const tag = el.tagName.toLowerCase();
      return tag === 'input' || tag === 'textarea' || tag === 'select';
    };

    const onKeyDown = (e: KeyboardEvent) => {
      if (isTypingInput(e.target)) return;

      if (e.code === 'KeyA' || e.code === 'ArrowLeft') inputRef.current.left = true;
      if (e.code === 'KeyD' || e.code === 'ArrowRight') inputRef.current.right = true;
      if (e.code === 'KeyW' || e.code === 'ArrowUp') {
        inputRef.current.up = true;
        inputRef.current.jumpPressed = true;
      }
      if (e.code === 'KeyS' || e.code === 'ArrowDown') inputRef.current.down = true;
      if (e.code === 'Space') {
        if (simState === 'playing') e.preventDefault();
        inputRef.current.jumpPressed = true;
      }
      if (e.code === 'ShiftLeft' || e.code === 'ShiftRight') {
        inputRef.current.dashPressed = true;
      }

      if (simState === 'stopped') {
        if (e.code === 'KeyV') onToolChange('select');
        if (e.code === 'KeyW') onToolChange('move');
        if (e.code === 'KeyE') onToolChange('rotate');
        if (e.code === 'KeyR') onToolChange('scale');
        if (e.code === 'KeyH') onToolChange('pan');
        if (e.code === 'KeyB') onToolChange('brush');
      }
    };

    const onKeyUp = (e: KeyboardEvent) => {
      if (e.code === 'KeyA' || e.code === 'ArrowLeft') inputRef.current.left = false;
      if (e.code === 'KeyD' || e.code === 'ArrowRight') inputRef.current.right = false;
      if (e.code === 'KeyW' || e.code === 'ArrowUp') {
        inputRef.current.up = false;
        inputRef.current.jumpPressed = false;
      }
      if (e.code === 'KeyS' || e.code === 'ArrowDown') inputRef.current.down = false;
      if (e.code === 'Space') inputRef.current.jumpPressed = false;
      if (e.code === 'ShiftLeft' || e.code === 'ShiftRight') inputRef.current.dashPressed = false;
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    };
  }, [simState, onToolChange]);

  // Step 1 single frame when paused and user clicks Step
  const prevStepRef = useRef(stepTrigger);
  const pendingSingleStepRef = useRef(false);
  useEffect(() => {
    if (stepTrigger !== prevStepRef.current) {
      prevStepRef.current = stepTrigger;
      pendingSingleStepRef.current = true;
    }
  }, [stepTrigger]);

  // Main RequestAnimationFrame Loop
  const latestPropsRef = useRef({
    selectedId,
    gravityY,
    postFX,
    opt,
    simState,
    showGrid,
    activeTool,
    timeScale,
    onTelemetryUpdate,
    onCameraChange,
    onLog,
  });
  latestPropsRef.current = {
    selectedId,
    gravityY,
    postFX,
    opt,
    simState,
    showGrid,
    activeTool,
    timeScale,
    onTelemetryUpdate,
    onCameraChange,
    onLog,
  };

  useEffect(() => {
    let rafId = 0;
    let lastNow = performance.now();
    let uiSyncTimer = 0;

    const frame = (now: number) => {
      const dtRaw = (now - lastNow) / 1000;
      lastNow = now;

      const canvas = canvasRef.current;
      if (canvas) {
        const p = latestPropsRef.current;
        const shouldAdvancePhysics =
          p.simState === 'playing' || (p.simState === 'paused' && pendingSingleStepRef.current);
        pendingSingleStepRef.current = false;

        const stats = runtime.stepAndRender({
          targetCanvas: canvas,
          entities: entitiesRef.current,
          selectedId: p.selectedId,
          camera: cameraRef.current,
          gravityY: p.gravityY,
          postFX: p.postFX,
          opt: p.opt,
          isPlaying: shouldAdvancePhysics,
          showGrid: p.showGrid,
          showGizmos: p.simState !== 'playing',
          activeTool: p.activeTool,
          timeScale: p.timeScale,
          dtRaw,
          input: inputRef.current,
          onCollectCrystal: (total, score) => {
            p.onLog('GAME', `Кристалл собран! Всего: ${total} | Очки: ${score}`);
          },
        });

        uiSyncTimer += dtRaw;
        if (uiSyncTimer >= 0.12) {
          uiSyncTimer = 0;
          p.onTelemetryUpdate(stats);
        }
      }

      rafId = requestAnimationFrame(frame);
    };

    rafId = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(rafId);
  }, [runtime, entitiesRef]);

  const screenToWorld = (clientX: number, clientY: number): { x: number; y: number } => {
    const canvas = canvasRef.current;
    if (!canvas) return { x: 0, y: 0 };
    const rect = canvas.getBoundingClientRect();
    const sx = clientX - rect.left;
    const sy = clientY - rect.top;
    const cam = cameraRef.current;
    return {
      x: (sx - rect.width * 0.5) / cam.zoom + cam.x,
      y: (sy - rect.height * 0.5) / cam.zoom + cam.y,
    };
  };

  const handleMouseDown = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const world = screenToWorld(e.clientX, e.clientY);

    // Middle or Right click -> Pan camera anytime
    if (e.button === 1 || e.button === 2 || activeTool === 'pan') {
      e.preventDefault();
      dragRef.current = {
        ...dragRef.current,
        mode: 'pan',
        startScreenX: e.clientX,
        startScreenY: e.clientY,
        startCamX: cameraRef.current.x,
        startCamY: cameraRef.current.y,
      };
      return;
    }

    // Play Mode Interactive Click -> Spawn Neon Particle Shockwave + Radial Physics Impulse!
    if (simState === 'playing') {
      runtime.particles.spawnBurst(world.x, world.y, 'supernova-burst', 56, '#00F0FF', '#FF007A');
      runtime.triggerScreenShake(5);

      for (const ent of entitiesRef.current) {
        if (!ent.visible || ent.physics.bodyType !== 'dynamic') continue;
        const dx = ent.transform.x - world.x;
        const dy = ent.transform.y - world.y;
        const dist = Math.hypot(dx, dy);
        if (dist < 240 && dist > 1) {
          const force = ((240 - dist) / 240) * 520;
          ent.physics.vx += (dx / dist) * force;
          ent.physics.vy += (dy / dist) * force - 120;
        }
      }
      return;
    }

    // Brush Tool -> Paint physics neon cubes + particle sparks!
    if (activeTool === 'brush') {
      const cube = createPrefabEntity('crate', Math.round(world.x), Math.round(world.y));
      const colors = ['#00F0FF', '#FF007A', '#00FF9D', '#FFB800'];
      cube.sprite.primaryColor = colors[entitiesRef.current.length % colors.length];
      entitiesRef.current = [...entitiesRef.current, cube];
      runtime.particles.spawnBurst(world.x, world.y, 'plasma-sparks', 24);
      onSelect(cube.id);
      onSyncEntitiesToState();
      return;
    }

    const inv = 1 / cameraRef.current.zoom;
    const selected = entitiesRef.current.find((it) => it.id === selectedId && it.visible);

    // Check Gizmo Handles on Selected Entity first!
    if (selected && !selected.locked) {
      const tx = selected.transform.x;
      const ty = selected.transform.y;
      const hw = Math.abs(selected.transform.width * selected.transform.scaleX) * 0.5;
      const hh = Math.abs(selected.transform.height * selected.transform.scaleY) * 0.5;

      // X-axis arrow tip check
      if (
        (activeTool === 'move' || activeTool === 'select') &&
        Math.abs(world.y - ty) < 14 * inv &&
        world.x >= tx + 14 * inv &&
        world.x <= tx + 72 * inv
      ) {
        dragRef.current = {
          ...dragRef.current,
          mode: 'move-x',
          startWorldX: world.x,
          startWorldY: world.y,
          entityId: selected.id,
          origX: tx,
          origY: ty,
        };
        return;
      }

      // Y-axis arrow tip check
      if (
        (activeTool === 'move' || activeTool === 'select') &&
        Math.abs(world.x - tx) < 14 * inv &&
        world.y <= ty - 14 * inv &&
        world.y >= ty - 72 * inv
      ) {
        dragRef.current = {
          ...dragRef.current,
          mode: 'move-y',
          startWorldX: world.x,
          startWorldY: world.y,
          entityId: selected.id,
          origX: tx,
          origY: ty,
        };
        return;
      }

      // Rotation handle check
      const rad = (selected.transform.rotation * Math.PI) / 180;
      const rotLocalY = -hh - 28 * inv;
      const rotWorldX = tx - rotLocalY * Math.sin(rad);
      const rotWorldY = ty + rotLocalY * Math.cos(rad);

      if (
        activeTool === 'rotate' ||
        Math.hypot(world.x - rotWorldX, world.y - rotWorldY) < 15 * inv
      ) {
        if (
          activeTool === 'rotate' &&
          Math.hypot(world.x - tx, world.y - ty) > Math.max(hw, hh) + 45 * inv
        ) {
          // Clicked far outside in rotate mode -> allow normal re-selection below
        } else {
          dragRef.current = {
            ...dragRef.current,
            mode: 'rotate',
            startWorldX: world.x,
            startWorldY: world.y,
            entityId: selected.id,
            origRot: selected.transform.rotation,
          };
          return;
        }
      }

      // Corner Scale handles check
      const cornerOffsets: Array<[number, number]> = [
        [-hw - 4 * inv, -hh - 4 * inv],
        [hw + 4 * inv, -hh - 4 * inv],
        [hw + 4 * inv, hh + 4 * inv],
        [-hw - 4 * inv, hh + 4 * inv],
      ];
      for (const [cx, cy] of cornerOffsets) {
        const wx = tx + cx * Math.cos(rad) - cy * Math.sin(rad);
        const wy = ty + cx * Math.sin(rad) + cy * Math.cos(rad);
        if (Math.hypot(world.x - wx, world.y - wy) < 12 * inv || activeTool === 'scale') {
          if (
            activeTool !== 'scale' ||
            Math.hypot(world.x - tx, world.y - ty) <= Math.max(hw, hh) + 28 * inv
          ) {
            dragRef.current = {
              ...dragRef.current,
              mode: 'scale',
              startWorldX: world.x,
              startWorldY: world.y,
              entityId: selected.id,
              origW: selected.transform.width,
              origH: selected.transform.height,
            };
            return;
          }
        }
      }
    }

    // Hit-test topmost entity under cursor
    let hitEntity: GameObject | null = null;
    for (let i = entitiesRef.current.length - 1; i >= 0; i--) {
      const ent = entitiesRef.current[i];
      if (!ent.visible || ent.locked) continue;
      const rad = (-ent.transform.rotation * Math.PI) / 180;
      const dx = world.x - ent.transform.x;
      const dy = world.y - ent.transform.y;
      const lx = dx * Math.cos(rad) - dy * Math.sin(rad);
      const ly = dx * Math.sin(rad) + dy * Math.cos(rad);
      const hw = Math.max(14, Math.abs(ent.transform.width * ent.transform.scaleX) * 0.5);
      const hh = Math.max(14, Math.abs(ent.transform.height * ent.transform.scaleY) * 0.5);
      if (Math.abs(lx) <= hw && Math.abs(ly) <= hh) {
        hitEntity = ent;
        break;
      }
    }

    if (hitEntity) {
      onSelect(hitEntity.id);
      dragRef.current = {
        ...dragRef.current,
        mode: activeTool === 'rotate' ? 'rotate' : activeTool === 'scale' ? 'scale' : 'move-free',
        startWorldX: world.x,
        startWorldY: world.y,
        entityId: hitEntity.id,
        origX: hitEntity.transform.x,
        origY: hitEntity.transform.y,
        origW: hitEntity.transform.width,
        origH: hitEntity.transform.height,
        origRot: hitEntity.transform.rotation,
      };
    } else {
      onSelect(null);
      dragRef.current = {
        ...dragRef.current,
        mode: 'pan',
        startScreenX: e.clientX,
        startScreenY: e.clientY,
        startCamX: cameraRef.current.x,
        startCamY: cameraRef.current.y,
      };
    }
  };

  const handleMouseMove = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const world = screenToWorld(e.clientX, e.clientY);
    setCursorWorld({ x: Math.round(world.x), y: Math.round(world.y) });

    const d = dragRef.current;
    if (d.mode === 'none') return;

    if (d.mode === 'pan') {
      const dx = (e.clientX - d.startScreenX) / cameraRef.current.zoom;
      const dy = (e.clientY - d.startScreenY) / cameraRef.current.zoom;
      const nextCam: Camera2D = {
        ...cameraRef.current,
        x: d.startCamX - dx,
        y: d.startCamY - dy,
        followPlayer: false,
      };
      cameraRef.current = nextCam;
      onCameraChange(nextCam);
      return;
    }

    const ent = entitiesRef.current.find((item) => item.id === d.entityId);
    if (!ent) return;

    const snap = (v: number) => (snapGrid ? Math.round(v / 16) * 16 : Math.round(v));

    if (d.mode === 'move-free') {
      ent.transform.x = snap(d.origX + (world.x - d.startWorldX));
      ent.transform.y = snap(d.origY + (world.y - d.startWorldY));
      if (ent.behavior.originX !== undefined) ent.behavior.originX = ent.transform.x;
      if (ent.behavior.originY !== undefined) ent.behavior.originY = ent.transform.y;
    } else if (d.mode === 'move-x') {
      ent.transform.x = snap(d.origX + (world.x - d.startWorldX));
      if (ent.behavior.originX !== undefined) ent.behavior.originX = ent.transform.x;
    } else if (d.mode === 'move-y') {
      ent.transform.y = snap(d.origY + (world.y - d.startWorldY));
      if (ent.behavior.originY !== undefined) ent.behavior.originY = ent.transform.y;
    } else if (d.mode === 'rotate') {
      const ang1 = Math.atan2(d.startWorldY - ent.transform.y, d.startWorldX - ent.transform.x);
      const ang2 = Math.atan2(world.y - ent.transform.y, world.x - ent.transform.x);
      const deg = d.origRot + ((ang2 - ang1) * 180) / Math.PI;
      ent.transform.rotation = snapGrid ? Math.round(deg / 15) * 15 : Math.round(deg);
    } else if (d.mode === 'scale') {
      const distStart = Math.max(
        10,
        Math.hypot(d.startWorldX - ent.transform.x, d.startWorldY - ent.transform.y)
      );
      const distNow = Math.max(
        10,
        Math.hypot(world.x - ent.transform.x, world.y - ent.transform.y)
      );
      const factor = distNow / distStart;
      ent.transform.width = Math.max(12, Math.round(d.origW * factor));
      ent.transform.height = Math.max(12, Math.round(d.origH * factor));
    }
  };

  const handleMouseUp = () => {
    if (dragRef.current.mode !== 'none') {
      const wasEntityEdit = dragRef.current.mode !== 'pan';
      dragRef.current.mode = 'none';
      if (wasEntityEdit) {
        onSyncEntitiesToState();
      }
    }
  };

  const handleWheel = (e: React.WheelEvent<HTMLCanvasElement>) => {
    e.preventDefault();
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const mouseX = e.clientX - rect.left;
    const mouseY = e.clientY - rect.top;

    const cam = cameraRef.current;
    const worldBeforeX = (mouseX - rect.width * 0.5) / cam.zoom + cam.x;
    const worldBeforeY = (mouseY - rect.height * 0.5) / cam.zoom + cam.y;

    const zoomFactor = e.deltaY < 0 ? 1.11 : 0.9;
    const nextZoom = Math.max(0.28, Math.min(2.8, Number((cam.zoom * zoomFactor).toFixed(3))));

    const nextCamX = worldBeforeX - (mouseX - rect.width * 0.5) / nextZoom;
    const nextCamY = worldBeforeY - (mouseY - rect.height * 0.5) / nextZoom;

    const nextCam: Camera2D = {
      ...cam,
      x: nextCamX,
      y: nextCamY,
      zoom: nextZoom,
    };
    cameraRef.current = nextCam;
    onCameraChange(nextCam);
  };

  const resetCamera = () => {
    const next: Camera2D = { x: 0, y: 0, zoom: 0.92, followPlayer: true };
    cameraRef.current = next;
    onCameraChange(next);
  };

  const tools: Array<{ id: ViewportTool; label: string; shortcut: string; icon: React.ReactNode }> = [
    { id: 'select', label: 'Выбор', shortcut: 'V', icon: <MousePointer className="w-3.5 h-3.5" /> },
    { id: 'move', label: 'Двигать', shortcut: 'W', icon: <Move className="w-3.5 h-3.5" /> },
    { id: 'rotate', label: 'Вращать', shortcut: 'E', icon: <RotateCw className="w-3.5 h-3.5" /> },
    { id: 'scale', label: 'Размер', shortcut: 'R', icon: <Maximize2 className="w-3.5 h-3.5" /> },
    { id: 'pan', label: 'Камера', shortcut: 'H', icon: <Hand className="w-3.5 h-3.5" /> },
    { id: 'brush', label: 'Спавн-Кисть', shortcut: 'B', icon: <Paintbrush className="w-3.5 h-3.5" /> },
  ];

  return (
    <div
      className={`relative flex-1 min-w-0 min-h-0 bg-[#08090D] overflow-hidden ${
        simState === 'playing' ? 'ring-1 ring-inset ring-[#00F0FF]/50' : ''
      }`}
    >
      {/* Interactive 2D Engine Render Surface */}
      <canvas
        ref={canvasRef}
        onContextMenu={(e) => e.preventDefault()}
        onMouseDown={handleMouseDown}
        onMouseMove={handleMouseMove}
        onMouseUp={handleMouseUp}
        onMouseLeave={handleMouseUp}
        onWheel={handleWheel}
        className={`w-full h-full block ${
          activeTool === 'pan'
            ? 'cursor-grab active:cursor-grabbing'
            : activeTool === 'brush'
              ? 'cursor-crosshair'
              : 'cursor-default'
        }`}
      />

      {/* Top-Left Floating Viewport Toolstrip */}
      <div className="absolute top-2.5 left-2.5 z-20 flex flex-wrap items-center gap-1.5 pointer-events-auto">
        <div className="flex items-center gap-0.5 bg-[#0F1118]/90 backdrop-blur-md border border-[#222738] rounded-xl p-1 shadow-lg">
          {tools.map((t) => {
            const active = activeTool === t.id && simState === 'stopped';
            return (
              <button
                key={t.id}
                onClick={() => onToolChange(t.id)}
                title={`${t.label} (${t.shortcut})`}
                className={`flex items-center gap-1 px-2 py-1 rounded-lg text-[11px] font-medium transition cursor-pointer ${
                  active
                    ? 'bg-[#00F0FF]/18 text-[#00F0FF] border border-[#00F0FF]/50 shadow-[0_0_10px_rgba(0,240,255,0.25)]'
                    : 'text-[#8B95B2] hover:text-white hover:bg-[#181C29] border border-transparent'
                }`}
              >
                {t.icon}
                <span className="hidden xl:inline">{t.label}</span>
              </button>
            );
          })}
        </div>

        {/* Debug & Viewport Overlays */}
        <div className="flex items-center gap-1 bg-[#0F1118]/90 backdrop-blur-md border border-[#222738] rounded-xl p-1 shadow-lg">
          <button
            onClick={() => setShowGrid((v) => !v)}
            title="Показать / скрыть координатную сетку"
            className={`p-1.5 rounded-lg text-xs transition cursor-pointer ${
              showGrid ? 'bg-[#1B2133] text-[#00F0FF]' : 'text-[#8B95B2] hover:text-white'
            }`}
          >
            <Grid className="w-3.5 h-3.5" />
          </button>

          <button
            onClick={() => setSnapGrid((v) => !v)}
            title="Привязка к сетке 16px (Snap)"
            className={`flex items-center gap-1 px-1.5 py-1 rounded-lg text-[10px] font-mono-tech transition cursor-pointer ${
              snapGrid ? 'bg-[#00F0FF]/18 text-[#00F0FF]' : 'text-[#8B95B2] hover:text-white'
            }`}
          >
            <Magnet className="w-3.5 h-3.5" />
            <span>16px</span>
          </button>

          <button
            onClick={onToggleColliderOverlay}
            title="Показать физические коллайдеры и векторы скоростей"
            className={`flex items-center gap-1 px-1.5 py-1 rounded-lg text-[10px] font-mono-tech transition cursor-pointer ${
              opt.showColliderOverlay
                ? 'bg-[#00FF9D]/18 text-[#00FF9D]'
                : 'text-[#8B95B2] hover:text-white'
            }`}
          >
            <Shield className="w-3.5 h-3.5" />
            <span className="hidden 2xl:inline">Коллайдеры</span>
          </button>

          <button
            onClick={onToggleSpatialOverlay}
            title="Визуализация оптимизации Spatial Hash ячеек"
            className={`flex items-center gap-1 px-1.5 py-1 rounded-lg text-[10px] font-mono-tech transition cursor-pointer ${
              opt.showSpatialGridOverlay
                ? 'bg-[#00FF9D]/20 text-[#00FF9D] border border-[#00FF9D]/40'
                : 'text-[#8B95B2] hover:text-white'
            }`}
          >
            <Zap className="w-3.5 h-3.5" />
            <span>Spatial</span>
          </button>

          <button
            onClick={onToggleShadows}
            title="Динамические 2D тени Raycast"
            className={`flex items-center gap-1 px-1.5 py-1 rounded-lg text-[10px] font-mono-tech transition cursor-pointer ${
              postFX.shadows2DEnabled
                ? 'bg-[#FF007A]/20 text-[#FF007A]'
                : 'text-[#8B95B2] hover:text-white'
            }`}
          >
            <SunMedium className="w-3.5 h-3.5" />
            <span className="hidden 2xl:inline">2D Тени</span>
          </button>

          <button
            onClick={resetCamera}
            title="Сбросить камеру в центр (100%)"
            className="flex items-center gap-1 px-1.5 py-1 rounded-lg text-[10px] font-mono-tech text-[#8B95B2] hover:text-white transition cursor-pointer"
          >
            <Crosshair className="w-3.5 h-3.5" />
            <span>{Math.round(camera.zoom * 100)}%</span>
          </button>
        </div>
      </div>

      {/* Top-Right Live Optimization Telemetry Pill */}
      <div className="absolute top-2.5 right-2.5 z-20 flex items-center gap-2.5 bg-[#0F1118]/90 backdrop-blur-md border border-[#222738] rounded-xl px-3 py-1.5 shadow-lg pointer-events-none">
        <div className="flex items-center gap-1.5">
          <span
            className={`w-2 h-2 rounded-full ${
              telemetry.fps >= 55 ? 'bg-[#00FF9D]' : 'bg-[#FFB800]'
            }`}
          />
          <span className="font-mono-tech text-xs font-bold text-[#00FF9D]">
            {telemetry.fps} FPS
          </span>
          <span className="font-mono-tech text-[10px] text-[#8B95B2]">
            ({telemetry.frameTimeMs.toFixed(1)} мс)
          </span>
        </div>

        <div className="h-3.5 w-px bg-[#222738]" />

        <div className="hidden sm:flex items-center gap-3 font-mono-tech text-[10.5px]">
          <span className="text-[#8B95B2]">
            Батчи: <b className="text-[#00F0FF]">{telemetry.drawCalls}</b>
          </span>
          <span className="text-[#8B95B2]">
            Частицы: <b className="text-[#FF007A]">{telemetry.activeParticles}</b>
          </span>
          <span className="text-[#8B95B2]">
            Culling: <b className="text-[#00FF9D]">-{telemetry.culledEntities}</b>
          </span>
        </div>
      </div>

      {/* Bottom Status / Play Controls Overlay */}
      {simState !== 'stopped' ? (
        <div className="absolute bottom-2.5 left-1/2 -translate-x-1/2 z-20 flex items-center gap-3 bg-[#0F1118]/92 backdrop-blur-md border border-[#00F0FF]/45 rounded-xl px-4 py-1.5 shadow-[0_0_25px_rgba(0,240,255,0.2)] pointer-events-none">
          <span className="font-mono-tech text-xs font-bold text-[#00FF9D]">
            Кристаллы: {telemetry.crystalsCollected} • Счёт: {telemetry.score}
          </span>
          <span className="h-3.5 w-px bg-[#222738]" />
          <span className="text-[11px] text-[#C7D0E8] hidden md:inline">
            <b className="text-[#00F0FF]">WASD / Стрелки</b> — Ходьба &nbsp;•&nbsp;{' '}
            <b className="text-[#00F0FF]">Space</b> — Двойной Прыжок &nbsp;•&nbsp;{' '}
            <b className="text-[#FF007A]">Shift</b> — Рывок &nbsp;•&nbsp;{' '}
            <b className="text-[#00FF9D]">ЛКМ по экрану</b> — Взрывной Импульс
          </span>
        </div>
      ) : (
        <div className="absolute bottom-2 left-2.5 z-10 flex items-center gap-2 bg-[#0F1118]/80 border border-[#222738] rounded-lg px-2.5 py-1 font-mono-tech text-[10px] text-[#8B95B2] pointer-events-none">
          <span>
            X: <b className="text-[#F0F4FF]">{cursorWorld.x}</b>
          </span>
          <span>
            Y: <b className="text-[#F0F4FF]">{cursorWorld.y}</b>
          </span>
          <span className="text-[#525B76]">|</span>
          <span>Колесо — Зум • ПКМ/СКМ — Панорама</span>
        </div>
      )}
    </div>
  );
};
