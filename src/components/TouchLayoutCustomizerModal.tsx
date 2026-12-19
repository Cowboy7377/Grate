import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowUp,
  Check,
  Crosshair,
  Eye,
  Minus,
  Plus,
  Repeat,
  RotateCcw,
  RotateCcw as ResetIcon,
  Volume2,
  Zap,
} from 'lucide-react';
import { DeviceLayoutInfo } from '../hooks/useDeviceLayout';
import { TouchCustomLayout, TouchLayoutMode } from '../types/game';
import {
  getDefaultTouchLayout,
  loadTouchCustomLayout,
  saveTouchCustomLayout,
} from '../engine/storage';

interface TouchLayoutCustomizerModalProps {
  open: boolean;
  deviceLayout: DeviceLayoutInfo;
  onClose: (layout: TouchCustomLayout) => void;
}

const ELEMENT_LABELS: Record<string, string> = {
  joystick: 'Move Stick',
  crouch: 'Stance',
  sprint: 'Sprint',
  jump: 'Jump',
  call: 'Call',
  cycleCall: 'Next Call',
  scope: 'Scope',
  reload: 'Reload',
  fire: 'Fire',
};

export const TouchLayoutCustomizerModal: React.FC<TouchLayoutCustomizerModalProps> = ({
  open,
  deviceLayout,
  onClose,
}) => {
  const mode: TouchLayoutMode = deviceLayout.isPhonePortrait
    ? 'portrait'
    : deviceLayout.isPhoneLandscape
      ? 'landscape'
      : 'standard';

  const [layout, setLayout] = useState<TouchCustomLayout>(() => loadTouchCustomLayout(mode));
  const [selectedKey, setSelectedKey] = useState<string | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const draggingKeyRef = useRef<string | null>(null);
  const dragOffsetRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });

  useEffect(() => {
    if (open) {
      setLayout(loadTouchCustomLayout(mode));
      setSelectedKey(null);
    }
  }, [open, mode]);

  if (!open) return null;

  const isPhone = deviceLayout.isPhone;
  const defaults = getDefaultTouchLayout(mode);

  const handlePointerDown = (key: string, e: React.PointerEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setSelectedKey(key);
    draggingKeyRef.current = key;

    const container = containerRef.current;
    if (!container) return;
    const rect = container.getBoundingClientRect();
    const current = layout[key] || defaults[key] || { x: 50, y: 50, scale: 1.0 };

    const elemX = (current.x / 100) * rect.width;
    const elemY = (current.y / 100) * rect.height;

    dragOffsetRef.current = {
      x: e.clientX - (rect.left + elemX),
      y: e.clientY - (rect.top + elemY),
    };

    try {
      (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    } catch {
      // Ignore
    }
  };

  const handlePointerMove = (e: React.PointerEvent) => {
    const key = draggingKeyRef.current;
    if (!key) return;
    const container = containerRef.current;
    if (!container) return;
    const rect = container.getBoundingClientRect();

    const targetPxX = e.clientX - rect.left - dragOffsetRef.current.x;
    const targetPxY = e.clientY - rect.top - dragOffsetRef.current.y;

    const percentX = Math.max(6, Math.min(94, (targetPxX / rect.width) * 100));
    const percentY = Math.max(8, Math.min(94, (targetPxY / rect.height) * 100));

    setLayout((prev) => ({
      ...prev,
      [key]: {
        ...(prev[key] || defaults[key] || { scale: 1.0 }),
        x: Math.round(percentX * 10) / 10,
        y: Math.round(percentY * 10) / 10,
      },
    }));
  };

  const handlePointerUp = (e: React.PointerEvent) => {
    if (draggingKeyRef.current) {
      draggingKeyRef.current = null;
      try {
        (e.currentTarget as HTMLElement).releasePointerCapture(e.pointerId);
      } catch {
        // Ignore
      }
    }
  };

  const adjustScale = (delta: number) => {
    if (!selectedKey) return;
    setLayout((prev) => {
      const cur = prev[selectedKey] || defaults[selectedKey] || { x: 50, y: 50, scale: 1.0 };
      const nextScale = Math.max(0.6, Math.min(1.8, Math.round((cur.scale + delta) * 10) / 10));
      return {
        ...prev,
        [selectedKey]: { ...cur, scale: nextScale },
      };
    });
  };

  const handleReset = () => {
    setLayout(getDefaultTouchLayout(mode));
    setSelectedKey(null);
  };

  const handleSave = () => {
    saveTouchCustomLayout(layout, mode);
    onClose(layout);
  };

  const btnCls = isPhone
    ? 'flex h-11 min-h-[44px] min-w-[44px] items-center justify-center gap-1 rounded-lg border border-white/25 bg-[#0D1410]/90 px-2.5 text-[11px] font-medium text-[#F2EFE9] whitespace-nowrap'
    : 'flex h-11 min-h-[44px] min-w-[48px] items-center justify-center gap-1.5 rounded-xl border border-white/25 bg-[#0D1410]/90 px-3 text-xs font-medium text-[#F2EFE9] whitespace-nowrap';

  const renderButtonVisual = (key: string) => {
    switch (key) {
      case 'joystick':
        return (
          <div
            className={`flex items-center justify-center rounded-full border-2 border-[#D49B35] bg-[#0D1410]/90 shadow-xl ${
              isPhone ? 'h-[86px] w-[86px]' : 'h-28 w-28'
            }`}
          >
            <div
              className={`rounded-full border border-white/20 bg-[#1F2D24] ${
                isPhone ? 'h-9 w-9' : 'h-11 w-11'
              }`}
            />
          </div>
        );
      case 'crouch':
        return <div className={btnCls}>Stand</div>;
      case 'sprint':
        return (
          <div className={`${btnCls} text-[#D49B35]`}>
            <Zap className="h-3.5 w-3.5" />
            <span>{isPhone ? 'Run' : 'Sprint'}</span>
          </div>
        );
      case 'jump':
        return (
          <div className={`${btnCls} text-[#D49B35]`}>
            <ArrowUp className="h-3.5 w-3.5" />
            {!isPhone && <span>Jump</span>}
          </div>
        );
      case 'call':
        return (
          <div className={btnCls}>
            <Volume2 className="h-3.5 w-3.5 text-[#D49B35]" />
            <span>{isPhone ? 'Call' : 'Elk Call'}</span>
          </div>
        );
      case 'cycleCall':
        return (
          <div
            className={`flex items-center justify-center rounded-lg border border-white/25 bg-[#0D1410]/90 text-[#9BB09F] ${
              isPhone ? 'h-11 w-11 min-h-[44px] min-w-[44px]' : 'h-11 w-11 rounded-xl'
            }`}
          >
            <Repeat className="h-4 w-4" />
          </div>
        );
      case 'scope':
        return (
          <div className={btnCls}>
            <Eye className="h-3.5 w-3.5" />
            <span>Scope</span>
          </div>
        );
      case 'reload':
        return (
          <div className={btnCls}>
            <RotateCcw className="h-3.5 w-3.5 text-[#9BB09F]" />
            <span className="font-mono-tabular">5/5</span>
          </div>
        );
      case 'fire':
        return (
          <div
            className={`flex items-center justify-center rounded-full border-2 border-[#D49B35] bg-[#C84B31] text-white shadow-xl ${
              isPhone ? 'h-[60px] w-[60px]' : 'h-[68px] w-[68px]'
            }`}
          >
            <Crosshair className={isPhone ? 'h-6 w-6' : 'h-7 w-7'} />
          </div>
        );
      default:
        return null;
    }
  };

  const modeLabel =
    mode === 'portrait'
      ? 'Phone Vertical'
      : mode === 'landscape'
        ? 'Phone Horizontal'
        : 'Tablet / Standard';

  return (
    <div className="fixed inset-0 z-50 flex flex-col bg-[#080D0A]/92 backdrop-blur-md select-none touch-none">
      {/* Compact Header Bar (stays clear of lower touch controls) */}
      <div
        className={`flex flex-wrap items-center justify-between gap-2 border-b border-white/15 bg-[#0D1410]/95 ${
          isPhone ? 'px-3 py-2' : 'px-6 py-3'
        }`}
      >
        <div className="min-w-0">
          <h2
            className={`font-display font-bold text-[#F2EFE9] truncate ${
              isPhone ? 'text-sm' : 'text-base'
            }`}
          >
            Customize Touch Controls · {modeLabel}
          </h2>
          {!deviceLayout.isPhoneLandscape && (
            <p className="text-[11px] text-[#9BB09F]">
              Drag buttons anywhere · Tap one to adjust scale
            </p>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {selectedKey && (
            <div className="flex items-center gap-1.5 rounded-lg border border-[#D49B35]/50 bg-[#17241C] px-2 py-1">
              <span className="text-[11px] font-semibold text-[#D49B35]">
                {ELEMENT_LABELS[selectedKey] || selectedKey}
              </span>
              <button
                type="button"
                onClick={() => adjustScale(-0.1)}
                aria-label="Decrease scale"
                className="flex h-7 w-7 items-center justify-center rounded border border-white/15 bg-[#0D1410] text-[#F2EFE9]"
              >
                <Minus className="h-3.5 w-3.5" />
              </button>
              <span className="w-9 text-center font-mono-tabular text-[11px] font-semibold text-[#F2EFE9]">
                {Math.round((layout[selectedKey]?.scale ?? 1.0) * 100)}%
              </span>
              <button
                type="button"
                onClick={() => adjustScale(0.1)}
                aria-label="Increase scale"
                className="flex h-7 w-7 items-center justify-center rounded border border-white/15 bg-[#0D1410] text-[#F2EFE9]"
              >
                <Plus className="h-3.5 w-3.5" />
              </button>
            </div>
          )}

          <button
            type="button"
            onClick={handleReset}
            className={`flex items-center gap-1 rounded-lg border border-white/15 bg-[#17241C] text-xs font-medium text-[#9BB09F] hover:text-white ${
              isPhone ? 'h-9 px-2.5' : 'h-9 px-3.5'
            }`}
          >
            <ResetIcon className="h-3.5 w-3.5" />
            <span>Reset</span>
          </button>
          <button
            type="button"
            onClick={handleSave}
            className={`flex items-center gap-1 rounded-lg bg-[#D49B35] text-xs font-bold text-[#0D1410] hover:bg-[#e0a840] ${
              isPhone ? 'h-9 px-3.5' : 'h-9 px-5'
            }`}
          >
            <Check className="h-3.5 w-3.5" />
            <span>Done</span>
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
        <div className="absolute inset-0 bg-[linear-gradient(to_right,#ffffff08_1px,transparent_1px),linear-gradient(to_bottom,#ffffff08_1px,transparent_1px)] bg-[size:36px_36px]" />

        {/* Guide indicator showing where hotbar sits */}
        {mode === 'landscape' && (
          <div className="pointer-events-none absolute bottom-1.5 left-1/2 -translate-x-1/2 rounded-lg border border-dashed border-white/20 bg-white/5 px-6 py-2 text-[10px] text-[#9BB09F]/70 whitespace-nowrap">
            Hotbar Area
          </div>
        )}
        {mode === 'portrait' && (
          <div className="pointer-events-none absolute left-2 top-3 rounded-lg border border-dashed border-white/20 bg-white/5 px-2 py-8 text-[9px] text-[#9BB09F]/70">
            Hotbar
          </div>
        )}

        {Object.entries(defaults).map(([key, defaultPos]) => {
          const item = layout[key] || defaultPos;
          const isSelected = selectedKey === key;

          return (
            <div
              key={key}
              onPointerDown={(e) => handlePointerDown(key, e)}
              className={`absolute cursor-grab active:cursor-grabbing touch-none transition-shadow ${
                isSelected
                  ? 'ring-2 ring-[#D49B35] ring-offset-2 ring-offset-[#0D1410] rounded-xl'
                  : ''
              }`}
              style={{
                left: `${item.x}%`,
                top: `${item.y}%`,
                transform: `translate(-50%, -50%) scale(${item.scale})`,
              }}
            >
              {renderButtonVisual(key)}
              <div className="pointer-events-none absolute -bottom-4 left-1/2 -translate-x-1/2 whitespace-nowrap rounded bg-black/85 px-1 py-0.5 text-[9px] font-medium text-[#9BB09F]">
                {ELEMENT_LABELS[key] || key}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
