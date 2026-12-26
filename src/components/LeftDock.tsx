import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  Bot,
  Box,
  Copy,
  Disc,
  Eye,
  EyeOff,
  Flame,
  Gem,
  Layers,
  Plus,
  Search,
  Sun,
  Trash2,
  User,
} from 'lucide-react';
import { PREFAB_CATALOG, PrefabKind } from '../engine/presets';
import { EntityTag, GameObject } from '../engine/types';

interface LeftDockProps {
  entities: GameObject[];
  selectedId: string | null;
  onSelect: (id: string | null) => void;
  onFocusEntity: (id: string) => void;
  onToggleVisible: (id: string) => void;
  onDuplicate: (id: string) => void;
  onDelete: (id: string) => void;
  onSpawnPrefab: (kind: PrefabKind) => void;
}

function getTagIcon(tag: EntityTag) {
  switch (tag) {
    case 'player':
      return <User className="w-3.5 h-3.5 text-[#00F0FF]" />;
    case 'light':
      return <Sun className="w-3.5 h-3.5 text-[#FFB800]" />;
    case 'emitter':
      return <Flame className="w-3.5 h-3.5 text-[#A855F7]" />;
    case 'enemy':
      return <Bot className="w-3.5 h-3.5 text-[#FF007A]" />;
    case 'collectible':
      return <Gem className="w-3.5 h-3.5 text-[#00FF9D]" />;
    case 'portal':
      return <Disc className="w-3.5 h-3.5 text-[#C084FC]" />;
    case 'hazard':
      return <AlertTriangle className="w-3.5 h-3.5 text-[#FF2E54]" />;
    case 'platform':
      return <Layers className="w-3.5 h-3.5 text-[#38BDF8]" />;
    default:
      return <Box className="w-3.5 h-3.5 text-[#F472B6]" />;
  }
}

export const LeftDock: React.FC<LeftDockProps> = ({
  entities,
  selectedId,
  onSelect,
  onFocusEntity,
  onToggleVisible,
  onDuplicate,
  onDelete,
  onSpawnPrefab,
}) => {
  const [query, setQuery] = useState('');

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return entities;
    return entities.filter(
      (e) => e.name.toLowerCase().includes(q) || e.tag.toLowerCase().includes(q)
    );
  }, [entities, query]);

  return (
    <aside className="w-[288px] bg-[#0F1118] border-r border-[#222738] flex flex-col shrink-0 h-full select-none">
      {/* Top Header: Scene Hierarchy */}
      <div className="px-3 py-2 border-b border-[#222738] flex items-center justify-between bg-[#131620]">
        <div className="flex items-center gap-1.5">
          <Layers className="w-3.5 h-3.5 text-[#00F0FF]" />
          <span className="text-[11px] font-bold uppercase tracking-wider text-[#8B95B2]">
            Иерархия Сцены
          </span>
        </div>
        <span className="px-1.5 py-0.5 rounded bg-[#08090D] border border-[#222738] font-mono-tech text-[10px] text-[#00F0FF]">
          {entities.length}
        </span>
      </div>

      {/* Search Filter */}
      <div className="p-2 border-b border-[#222738]">
        <div className="relative">
          <Search className="w-3.5 h-3.5 text-[#525B76] absolute left-2.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Поиск узлов сцены..."
            className="w-full bg-[#08090D] border border-[#222738] focus:border-[#00F0FF]/70 rounded-lg pl-8 pr-2.5 py-1 text-xs text-[#F0F4FF] placeholder-[#525B76] outline-none transition"
          />
        </div>
      </div>

      {/* Entity Tree List */}
      <div className="flex-1 min-h-0 overflow-y-auto px-1.5 py-1.5 space-y-0.5">
        {filtered.length === 0 ? (
          <div className="py-8 text-center text-xs text-[#525B76]">Узлы не найдены</div>
        ) : (
          filtered.map((ent) => {
            const isSelected = ent.id === selectedId;
            return (
              <div
                key={ent.id}
                onClick={() => onSelect(ent.id)}
                onDoubleClick={() => onFocusEntity(ent.id)}
                title="Двойной клик — сфокусировать камеру"
                className={`group flex items-center justify-between px-2 py-1.5 rounded-lg text-xs cursor-pointer transition ${
                  isSelected
                    ? 'bg-[#00F0FF]/14 border border-[#00F0FF]/45 text-white shadow-[inset_2px_0_0_#00F0FF]'
                    : 'border border-transparent text-[#C7D0E8] hover:bg-[#161924] hover:text-white'
                } ${!ent.visible ? 'opacity-45' : ''}`}
              >
                <div className="flex items-center gap-2 min-w-0">
                  <span className="shrink-0">{getTagIcon(ent.tag)}</span>
                  <span className="truncate font-medium">{ent.name}</span>
                </div>

                <div className="flex items-center gap-0.5 shrink-0 opacity-65 group-hover:opacity-100">
                  <button
                    onClick={(ev) => {
                      ev.stopPropagation();
                      onToggleVisible(ent.id);
                    }}
                    title={ent.visible ? 'Скрыть узел' : 'Показать узел'}
                    className="p-1 rounded hover:bg-[#23293D] text-[#8B95B2] hover:text-white"
                  >
                    {ent.visible ? <Eye className="w-3 h-3" /> : <EyeOff className="w-3 h-3" />}
                  </button>
                  <button
                    onClick={(ev) => {
                      ev.stopPropagation();
                      onDuplicate(ent.id);
                    }}
                    title="Дублировать"
                    className="p-1 rounded hover:bg-[#23293D] text-[#8B95B2] hover:text-[#00F0FF]"
                  >
                    <Copy className="w-3 h-3" />
                  </button>
                  <button
                    onClick={(ev) => {
                      ev.stopPropagation();
                      onDelete(ent.id);
                    }}
                    title="Удалить"
                    className="p-1 rounded hover:bg-[#23293D] text-[#8B95B2] hover:text-[#FF007A]"
                  >
                    <Trash2 className="w-3 h-3" />
                  </button>
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Bottom Dock: Quick Prefab Spawner */}
      <div className="border-t border-[#222738] bg-[#0C0E15] flex flex-col shrink-0">
        <div className="px-3 py-2 border-b border-[#222738] flex items-center justify-between bg-[#131620]">
          <div className="flex items-center gap-1.5">
            <Plus className="w-3.5 h-3.5 text-[#FF007A]" />
            <span className="text-[11px] font-bold uppercase tracking-wider text-[#8B95B2]">
              Быстрый Спавн (2D Префабы)
            </span>
          </div>
        </div>

        <div className="p-2 grid grid-cols-2 gap-1.5 max-h-[212px] overflow-y-auto">
          {PREFAB_CATALOG.map((item) => (
            <button
              key={item.kind}
              onClick={() => onSpawnPrefab(item.kind)}
              className="flex flex-col items-start p-2 rounded-lg bg-[#141722] hover:bg-[#1B2030] border border-[#222738] hover:border-[#00F0FF]/55 text-left transition group cursor-pointer"
            >
              <div className="flex items-center gap-1.5 w-full">
                <span
                  className="w-2 h-2 rounded-full shrink-0"
                  style={{
                    backgroundColor: item.accent,
                    boxShadow: `0 0 8px ${item.accent}`,
                  }}
                />
                <span className="text-[11px] font-semibold text-[#F0F4FF] truncate group-hover:text-[#00F0FF] transition">
                  {item.label}
                </span>
              </div>
              <span className="text-[9.5px] text-[#8B95B2] truncate w-full mt-0.5">
                {item.shortDesc}
              </span>
            </button>
          ))}
        </div>
      </div>
    </aside>
  );
};
