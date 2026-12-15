import React, { useState, useRef } from 'react';
import { ArrowUp, Crosshair, Eye, Repeat, RotateCcw, Swords, Volume2, Zap, Move, Check, RotateCcw as ResetIcon } from 'lucide-react';
import { TouchCustomLayout, TouchElementLayout } from '../types/game';
import { DEFAULT_TOUCH_LAYOUT, loadTouchCustomLayout, saveTouchCustomLayout } from '../engine/storage';

interface TouchLayoutCustomizerModalProps {
  open: boolean;
  onClose: (layout: TouchCustomLayout) => void;
}

const ELEMENT_LABELS: Record<string, string> = {
  joystick: 'Move Joystick',
  crouch: 'Stance / Crouch',
  sprint: 'Sprint Run',
  jump: 'Jump',
  call: 'Animal Call',
  cycleCall: 'Switch Call',
  scope: 'Scope / Aim',
  reload: 'Reload',
  fire: 'Fire / Slash',
};

export const TouchLayoutCustomizerModal: React.FC<TouchLayoutCustomizerModalProps> = ({ open, onClose }) => {
  const [layout, setLayout] = useState<TouchCustomLayout>(() => loadTouchCustomLayout());
  const [selectedKey, setSelectedKey] = useState<string | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const draggingKeyRef = useRef<string | null>(null);
  const dragOffsetRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });

  if (!open) return null;

  const handlePointerDown = (key: string, e: React.PointerEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setSelectedKey(key);
    draggingKeyRef.current = key;

    const container = containerRef.current;
    if (!container) return;
    const rect = container.getBoundingClientRect();
    const current = layout[key] || DEFAULT_TOUCH_LAYOUT[key] || { x: 50, y: 50, scale: 1.0 };

    const elemX = (current.x / 100) * rect.width;
    const elemY = (current.y / 100) * rect.height;

    dragOffsetRef.current = {
      x: e.clientX - (rect.left + elemX),
      y: e.clientY - (rect.top + elemY),
    };

    (e.target as HTMLElement).setPointerCapture(e.pointerId);
  };

  const handlePointerMove = (e: React.PointerEvent) => {
    const key = draggingKeyRef.current;
    if (!key) return;
    const container = containerRef.current;
    if (!container) return;
    const rect = container.getBoundingClientRect();

    const targetPxX = e.clientX - rect.left - dragOffsetRef.current.x;
    const targetPxY = e.clientY - rect.top - dragOffsetRef.current.y;

    const percentX = Math.max(5, Math.min(95, (targetPxX / rect.width) * 100));
    const percentY = Math.max(5, Math.min(95, (targetPxY / rect.height) * 100));

    setLayout((prev) => ({
      ...prev,
      [key]: {
        ...(prev[key] || DEFAULT_TOUCH_LAYOUT[key] || { scale: 1.0 }),
        x: Math.round(percentX * 10) / 10,
        y: Math.round(percentY * 10) / 10,
      },
    }));
  };

  const handlePointerUp = (e: React.PointerEvent) => {
    if (draggingKeyRef.current) {
      draggingKeyRef.current = null;
      try {
        (e.target as HTMLElement).releasePointerCapture(e.pointerId);
      } catch {
        // Ignore
      }
    }
  };

  const adjustScale = (delta: number) => {
    if (!selectedKey) return;
    setLayout((prev) => {
      const cur = prev[selectedKey] || DEFAULT_TOUCH_LAYOUT[selectedKey] || { x: 50, y: 50, scale: 1.0 };
      const nextScale = Math.max(0.6, Math.min(2.0, Math.round((cur.scale + delta) * 10) / 10));
      return {
        ...prev,
        [selectedKey]: { ...cur, scale: nextScale },
      };
    });
  };

  const handleReset = () => {
    setLayout({ ...DEFAULT_TOUCH_LAYOUT });
    setSelectedKey(null);
  };

  const handleSave = () => {
    saveTouchCustomLayout(layout);
    onClose(layout);
  };

  const renderButtonVisual = (key: string) => {
    switch (key) {
      case 'joystick':
        return (
          <div className="flex h-24 w-24 items-center justify-center rounded-full border-2 border-[#D49B35] bg-[#0D1410]/90 shadow-xl">
            <div className="h-12 w-12 rounded-full border border-white/20 bg-[#1F2D24]" />
          </div>
        );
      case 'crouch':
        return (
          <div className="flex h-11 items-center justify-center rounded-xl border border-white/20 bg-[#0D1410]/90 px-3 text-xs font-medium text-[#F2EFE9]">
            Crouch
          </div>
        );
      case 'sprint':
        return (
          <div className="flex h-11 items-center justify-center gap-1.5 rounded-xl border border-white/20 bg-[#0D1410]/90 px-3 text-xs font-medium text-[#D49B35]">
            <Zap className="h-3.5 w-3.5" />
            <span>Sprint</span>
          </div>
        );
      case 'jump':
        return (
          <div className="flex h-11 w-11 items-center justify-center rounded-xl border border-white/20 bg-[#0D1410]/90 text-[#D49B35]">
            <ArrowUp className="h-4 w-4" />
          </div>
        );
      case 'call':
        return (
          <div className="flex h-11 items-center justify-center gap-1.5 rounded-xl border border-white/20 bg-[#0D1410]/90 px-3 text-xs font-medium text-[#F2EFE9]">
            <Volume2 className="h-4 w-4 text-[#D49B35]" />
            <span>Elk Call</span>
          </div>
        );
      case 'cycleCall':
        return (
          <div className="flex h-11 w-10 items-center justify-center rounded-xl border border-white/20 bg-[#0D1410]/90 text-[#9BB09F]">
            <Repeat className="h-4 w-4" />
          </div>
        );
      case 'scope':
        return (
          <div className="flex h-11 items-center justify-center gap-1.5 rounded-xl border border-white/20 bg-[#0D1410]/90 px-3 text-xs font-medium text-[#F2EFE9]">
            <Eye className="h-4 w-4" />
            <span>Scope</span>
          </div>
        );
      case 'reload':
        return (
          <div className="flex h-11 items-center justify-center gap-1.5 rounded-xl border border-white/20 bg-[#0D1410]/90 px-3 text-xs font-medium text-[#F2EFE9]">
            <RotateCcw className="h-4 w-4 text-[#9BB09F]" />
            <span className="font-mono">5/5</span>
          </div>
        );
      case 'fire':
        return (
          <div className="flex h-16 w-16 items-center justify-center rounded-full border-2 border-[#D49B35] bg-[#C84B31] text-white shadow-xl">
            <Crosshair className="h-7 w-7" />
          </div>
        );
      default:
        return null;
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex flex-col bg-black/85 backdrop-blur-md select-none touch-none">
      {/* Top Header bar */}
      <div className="flex items-center justify-between border-b border-white/15 bg-[#0D1410]/95 px-6 py-3.5">
        <div>
          <h2 className="text-base font-bold text-[#F2EFE9]">Customize Touch Layout (Minecraft-Style)</h2>
          <p className="text-xs text-[#9BB09F]">Drag any button to reposition. Tap a button to adjust its scale.</p>
        </div>
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={handleReset}
            className="flex items-center gap-1.5 rounded-xl border border-white/15 bg-[#17241C] px-4 py-2 text-xs font-medium text-[#9BB09F] hover:text-white"
          >
            <ResetIcon className="h-4 w-4" />
            <span>Reset Default</span>
          </button>
          <button
            type="button"
            onClick={handleSave}
            className="flex items-center gap-1.5 rounded-xl bg-[#D49B35] px-6 py-2 text-xs font-bold text-[#0D1410] hover:bg-[#e0a840]"
          >
            <Check className="h-4 w-4" />
            <span>Done & Save</span>
          </button>
        </div>
      </div>

      {/* Interactive Canvas Area */}
      <div
        ref={containerRef}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        className="relative flex-1 overflow-hidden bg-radial from-[#17241C]/40 to-[#0D1410]"
      >
        {/* Subtle grid lines */}
        <div className="absolute inset-0 bg-[linear-gradient(to_right,#ffffff08_1px,transparent_1px),linear-gradient(to_bottom,#ffffff08_1px,transparent_1px)] bg-[size:40px_40px]" />

        {/* Render each control element */}
        {Object.entries(DEFAULT_TOUCH_LAYOUT).map(([key, defaultPos]) => {
          const item = layout[key] || defaultPos;
          const isSelected = selectedKey === key;

          return (
            <div
              key={key}
              onPointerDown={(e) => handlePointerDown(key, e)}
              className={`absolute cursor-grab active:cursor-grabbing touch-none transition-shadow ${
                isSelected ? 'ring-2 ring-[#D49B35] ring-offset-2 ring-offset-[#0D1410] rounded-2xl' : ''
              }`}
              style={{
                left: `${item.x}%`,
                top: `${item.y}%`,
                transform: `translate(-50%, -50%) scale(${item.scale})`,
              }}
            >
              {renderButtonVisual(key)}
              <div className="absolute -bottom-5 left-1/2 -translate-x-1/2 whitespace-nowrap rounded bg-black/80 px-1.5 py-0.5 text-[9px] font-medium text-[#9BB09F] pointer-events-none">
                {ELEMENT_LABELS[key] || key} ({Math.round(item.scale * 100)}%)
              </div>
            </div>
          );
        })}

        {/* Selected element scale floating popup */}
        {selectedKey && (
          <div className="absolute bottom-6 left-1/2 -translate-x-1/2 flex items-center gap-3 rounded-2xl border border-[#D49B35]/40 bg-[#0D1410]/95 px-5 py-3 shadow-2xl backdrop-blur-md pointer-events-auto">
            <span className="text-xs font-semibold text-[#F2EFE9]">
              Selected: <span className="text-[#D49B35]">{ELEMENT_LABELS[selectedKey] || selectedKey}</span>
            </span>
            <div className="flex items-center gap-2">
              <span className="text-[11px] text-[#9BB09F]">Scale:</span>
              <button
                type="button"
                onClick={() => adjustScale(-0.1)}
                className="flex h-8 w-8 items-center justify-center rounded-lg border border-white/20 bg-[#17241C] text-sm font-bold text-[#F2EFE9] hover:border-[#D49B35]"
              >
                -
              </button>
              <span className="w-10 text-center font-mono text-xs font-semibold text-[#D49B35]">
                {Math.round((layout[selectedKey]?.scale || 1.0) * 100)}%
              </span>
              <button
                type="button"
                onClick={() => adjustScale(0.1)}
                className="flex h-8 w-8 items-center justify-center rounded-lg border border-white/20 bg-[#17241C] text-sm font-bold text-[#F2EFE9] hover:border-[#D49B35]"
              >
                +
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
