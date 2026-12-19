import React, { useRef, useState, useEffect } from 'react';
import {
  ArrowUp,
  Crosshair,
  Eye,
  MousePointer2,
  Repeat,
  RotateCcw,
  Swords,
  Volume2,
  Zap,
} from 'lucide-react';
import { DeviceLayoutInfo } from '../hooks/useDeviceLayout';
import { getSpeciesCallSpec, isMeleeCategory } from '../engine/shopCatalog';
import { ControlSettings, HudTelemetry, TouchCustomLayout, TouchLayoutMode } from '../types/game';
import { UnifiedInputController } from '../engine/input';
import { getDefaultTouchLayout, loadTouchCustomLayout } from '../engine/storage';

interface TouchControlsLayerProps {
  settings: ControlSettings;
  telemetry: HudTelemetry;
  deviceLayout: DeviceLayoutInfo;
  input: UnifiedInputController | null;
  onFire: () => void;
  onJump: () => void;
  onScopeToggle: () => void;
  onCrouchToggle: () => void;
  onCall: () => void;
  onCycleCall: () => void;
  onReload: () => void;
  onRecenterGyro: () => void;
  onEnableGyro: () => void;
}

interface AnalogStickProps {
  label?: string;
  compact?: boolean;
  scale?: number;
  onChange: (nx: number, ny: number) => void;
}

const VirtualAnalogStick: React.FC<AnalogStickProps> = ({
  label,
  compact = false,
  scale = 1.0,
  onChange,
}) => {
  const padRef = useRef<HTMLDivElement>(null);
  const pointerIdRef = useRef<number | null>(null);
  const [knob, setKnob] = useState({ x: 0, y: 0, active: false });

  const maxRadius = compact ? 28 : 44;

  const updateStick = (clientX: number, clientY: number) => {
    const el = padRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    const dx = clientX - cx;
    const dy = clientY - cy;
    const dist = Math.hypot(dx, dy);
    const clamped = Math.min(maxRadius * scale, dist);
    const angle = Math.atan2(dy, dx);
    const kx = Math.cos(angle) * clamped;
    const ky = Math.sin(angle) * clamped;
    const denom = Math.max(1, maxRadius * scale);

    setKnob({ x: kx / scale, y: ky / scale, active: true });

    const rawX = kx / denom;
    const rawY = -ky / denom;
    const mag = Math.hypot(rawX, rawY);
    const deadzone = 0.08;
    if (mag <= deadzone) {
      onChange(0, 0);
      return;
    }
    const scaledMag = Math.min(1, (mag - deadzone) / (1 - deadzone));
    const factor = scaledMag / mag;
    onChange(rawX * factor, rawY * factor);
  };

  const resetStick = () => {
    if (pointerIdRef.current === null) return;
    pointerIdRef.current = null;
    setKnob({ x: 0, y: 0, active: false });
    onChange(0, 0);
  };

  useEffect(() => {
    const handleBlur = () => resetStick();
    window.addEventListener('blur', handleBlur);
    return () => window.removeEventListener('blur', handleBlur);
  });

  const handlePointerDown = (e: React.PointerEvent) => {
    e.preventDefault();
    e.stopPropagation();
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // Ignore if browser rejects capture during simultaneous multi-touch
    }
    pointerIdRef.current = e.pointerId;
    updateStick(e.clientX, e.clientY);
  };

  const handlePointerMove = (e: React.PointerEvent) => {
    if (pointerIdRef.current !== e.pointerId) return;
    e.preventDefault();
    e.stopPropagation();
    updateStick(e.clientX, e.clientY);
  };

  const handlePointerUp = (e: React.PointerEvent) => {
    if (pointerIdRef.current !== e.pointerId) return;
    try {
      if (e.currentTarget.hasPointerCapture(e.pointerId)) {
        e.currentTarget.releasePointerCapture(e.pointerId);
      }
    } catch {
      // Ignore
    }
    resetStick();
  };

  return (
    <div
      className="flex flex-col items-center gap-1 select-none"
      style={{ transform: `scale(${scale})`, transformOrigin: 'center' }}
    >
      <div
        ref={padRef}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        onLostPointerCapture={handlePointerUp}
        className={`relative flex touch-none select-none items-center justify-center rounded-full border border-white/20 bg-[#0D1410]/75 shadow-lg ${
          compact ? 'h-[86px] w-[86px]' : 'h-28 w-28'
        }`}
      >
        <div
          className={`rounded-full border border-white/10 ${compact ? 'h-12 w-12' : 'h-16 w-16'}`}
        />
        <div
          className={`absolute rounded-full border transition-colors ${
            compact ? 'h-9 w-9' : 'h-11 w-11'
          } ${
            knob.active
              ? 'border-[#D49B35] bg-[#D49B35]/35'
              : 'border-white/35 bg-[#1F2D24]/90'
          }`}
          style={{ transform: `translate(${knob.x}px, ${knob.y}px)` }}
        />
      </div>
      {label && !compact && (
        <span className="text-[10px] font-medium tracking-wide text-[#9BB09F]">{label}</span>
      )}
    </div>
  );
};

export const TouchControlsLayer: React.FC<TouchControlsLayerProps> = ({
  settings,
  telemetry,
  deviceLayout,
  input,
  onFire,
  onJump,
  onScopeToggle,
  onCrouchToggle,
  onCall,
  onCycleCall,
  onReload,
}) => {
  const [sprintToggled, setSprintToggled] = useState(false);

  const layoutMode: TouchLayoutMode = deviceLayout.isPhonePortrait
    ? 'portrait'
    : deviceLayout.isPhoneLandscape
      ? 'landscape'
      : 'standard';

  const [layout, setLayout] = useState<TouchCustomLayout>(() => loadTouchCustomLayout(layoutMode));

  useEffect(() => {
    setLayout(loadTouchCustomLayout(layoutMode));
    const onUpdated = () => {
      setLayout(loadTouchCustomLayout(layoutMode));
    };
    window.addEventListener('touch-layout-updated', onUpdated);
    window.addEventListener('storage', onUpdated);
    return () => {
      window.removeEventListener('touch-layout-updated', onUpdated);
      window.removeEventListener('storage', onUpdated);
    };
  }, [layoutMode]);

  const dragPointerIdRef = useRef<number | null>(null);
  const dragLastPosRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });
  const pointerTriggerGuardRef = useRef<Record<string, number>>({});

  useEffect(() => {
    const clearDrag = () => {
      dragPointerIdRef.current = null;
    };
    window.addEventListener('blur', clearDrag);
    return () => window.removeEventListener('blur', clearDrag);
  }, []);

  const showTouchUI =
    settings.scheme === 'touch' ||
    (settings.scheme === 'both' && telemetry.activeInputSource === 'touch');

  const isMelee = isMeleeCategory(telemetry.activeWeaponCategory);
  const callLabel = telemetry.activeCallType
    ? getSpeciesCallSpec(telemetry.activeCallType).shortName
    : 'No Calls';

  const bindInstantPress = (id: string, action: () => void, disabled = false) => ({
    onPointerDown: (e: React.PointerEvent<HTMLButtonElement>) => {
      if (disabled) return;
      if (e.pointerType === 'mouse' && e.button !== 0) return;
      e.preventDefault();
      e.stopPropagation();
      e.currentTarget.blur();
      pointerTriggerGuardRef.current[id] = performance.now();
      action();
    },
    onClick: (e: React.MouseEvent<HTMLButtonElement>) => {
      if (disabled) return;
      const last = pointerTriggerGuardRef.current[id] ?? 0;
      if (performance.now() - last < 650) {
        e.preventDefault();
        e.stopPropagation();
        return;
      }
      e.currentTarget.blur();
      action();
    },
  });

  const handleDragSurfacePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (settings.scheme === 'both' && e.pointerType === 'mouse') {
      input?.requestPointerLock();
      return;
    }
    if (dragPointerIdRef.current !== null) return;
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // Ignore pointer capture restriction during multi-touch
    }
    dragPointerIdRef.current = e.pointerId;
    dragLastPosRef.current = { x: e.clientX, y: e.clientY };
  };

  const handleDragSurfacePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (dragPointerIdRef.current !== e.pointerId) return;
    const dx = e.clientX - dragLastPosRef.current.x;
    const dy = e.clientY - dragLastPosRef.current.y;
    dragLastPosRef.current = { x: e.clientX, y: e.clientY };
    const switchToTouch = settings.scheme === 'both' && e.pointerType !== 'mouse';
    input?.addTouchLookDelta(dx, dy, switchToTouch);
  };

  const handleDragSurfacePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (dragPointerIdRef.current !== e.pointerId) return;
    try {
      if (e.currentTarget.hasPointerCapture(e.pointerId)) {
        e.currentTarget.releasePointerCapture(e.pointerId);
      }
    } catch {
      // Ignore
    }
    dragPointerIdRef.current = null;
  };

  const isPhone = deviceLayout.isPhone;
  const actionButtonCls = isPhone
    ? 'flex h-11 min-h-[44px] min-w-[44px] items-center justify-center gap-1 rounded-lg border border-white/20 bg-[#0D1410]/85 px-2.5 text-[11px] font-medium text-[#F2EFE9] active:scale-95 transition-transform touch-none select-none whitespace-nowrap shadow-md'
    : 'flex h-11 min-h-[44px] min-w-[48px] items-center justify-center gap-1.5 rounded-xl border border-white/20 bg-[#0D1410]/85 px-3 text-xs font-medium text-[#F2EFE9] active:scale-95 transition-transform touch-none select-none whitespace-nowrap shadow-md';

  const phoneShortCall = callLabel.length > 8 ? callLabel.slice(0, 7) + '…' : callLabel;
  const defaults = getDefaultTouchLayout(layoutMode);
  const swap = settings.swapHands;

  const getPos = (key: string) => {
    const raw = layout[key] || defaults[key] || { x: 50, y: 50, scale: 1.0 };
    return {
      x: swap ? 100 - raw.x : raw.x,
      y: raw.y,
      scale: raw.scale,
    };
  };

  const joystickLayout = getPos('joystick');
  const crouchLayout = getPos('crouch');
  const sprintLayout = getPos('sprint');
  const jumpLayout = getPos('jump');
  const callLayout = getPos('call');
  const cycleCallLayout = getPos('cycleCall');
  const scopeLayout = getPos('scope');
  const reloadLayout = getPos('reload');
  const fireLayout = getPos('fire');

  return (
    <>
      {/* Full-viewport Finger-Drag Look Surface */}
      <div
        onPointerDown={handleDragSurfacePointerDown}
        onPointerMove={handleDragSurfacePointerMove}
        onPointerUp={handleDragSurfacePointerUp}
        onPointerCancel={handleDragSurfacePointerUp}
        onLostPointerCapture={handleDragSurfacePointerUp}
        className="fixed inset-0 z-10 touch-none select-none"
        aria-label="Drag to look around"
      />

      {showTouchUI ? (
        <div className="pointer-events-none fixed inset-0 z-20 overflow-hidden select-none">
          {/* Joystick */}
          <div
            className="pointer-events-auto absolute touch-none"
            style={{
              left: `${joystickLayout.x}%`,
              top: `${joystickLayout.y}%`,
              transform: 'translate(-50%, -50%)',
            }}
          >
            <VirtualAnalogStick
              compact={isPhone}
              scale={joystickLayout.scale}
              onChange={(x, y) => input?.setTouchMove(x, y)}
            />
          </div>

          {/* Crouch Button */}
          <div
            className="pointer-events-auto absolute touch-none"
            style={{
              left: `${crouchLayout.x}%`,
              top: `${crouchLayout.y}%`,
              transform: `translate(-50%, -50%) scale(${crouchLayout.scale})`,
            }}
          >
            <button
              type="button"
              {...bindInstantPress('crouch', onCrouchToggle)}
              className={actionButtonCls}
            >
              <span className="capitalize">
                {telemetry.stance === 'standing' ? 'Stand' : telemetry.stance}
              </span>
            </button>
          </div>

          {/* Sprint Button */}
          <div
            className="pointer-events-auto absolute touch-none"
            style={{
              left: `${sprintLayout.x}%`,
              top: `${sprintLayout.y}%`,
              transform: `translate(-50%, -50%) scale(${sprintLayout.scale})`,
            }}
          >
            <button
              type="button"
              {...bindInstantPress('sprint', () => {
                setSprintToggled((prev) => {
                  const next = !prev;
                  input?.setTouchSprint(next);
                  return next;
                });
              })}
              aria-label="Toggle Sprint"
              className={`${actionButtonCls} ${
                sprintToggled ? 'border-[#D49B35] bg-[#D49B35]/25 text-[#D49B35]' : ''
              }`}
            >
              <Zap className="h-3.5 w-3.5" />
              <span>{isPhone ? 'Run' : 'Sprint'}</span>
            </button>
          </div>

          {/* Jump Button */}
          <div
            className="pointer-events-auto absolute touch-none"
            style={{
              left: `${jumpLayout.x}%`,
              top: `${jumpLayout.y}%`,
              transform: `translate(-50%, -50%) scale(${jumpLayout.scale})`,
            }}
          >
            <button
              type="button"
              {...bindInstantPress('jump', onJump)}
              className={actionButtonCls}
              aria-label="Jump"
            >
              <ArrowUp className="h-3.5 w-3.5 text-[#D49B35]" />
              {!isPhone && <span>Jump</span>}
            </button>
          </div>

          {/* Call Button */}
          <div
            className="pointer-events-auto absolute touch-none"
            style={{
              left: `${callLayout.x}%`,
              top: `${callLayout.y}%`,
              transform: `translate(-50%, -50%) scale(${callLayout.scale})`,
            }}
          >
            <button
              type="button"
              {...bindInstantPress('call', onCall, telemetry.callCooldown > 0)}
              disabled={telemetry.callCooldown > 0}
              className={`${actionButtonCls} ${telemetry.callCooldown > 0 ? 'opacity-50' : ''}`}
            >
              <Volume2 className="h-3.5 w-3.5 shrink-0 text-[#D49B35]" />
              <span>{isPhone ? phoneShortCall : callLabel}</span>
            </button>
          </div>

          {/* Cycle Call Button */}
          <div
            className="pointer-events-auto absolute touch-none"
            style={{
              left: `${cycleCallLayout.x}%`,
              top: `${cycleCallLayout.y}%`,
              transform: `translate(-50%, -50%) scale(${cycleCallLayout.scale})`,
            }}
          >
            <button
              type="button"
              {...bindInstantPress('cycleCall', onCycleCall)}
              aria-label="Switch animal call"
              title="Switch Call Type"
              className={`flex items-center justify-center rounded-lg border border-white/20 bg-[#0D1410]/85 text-[#9BB09F] hover:text-[#F2EFE9] active:scale-95 transition-transform touch-none select-none shadow-md ${
                isPhone ? 'h-11 w-11 min-h-[44px] min-w-[44px]' : 'h-11 w-11 rounded-xl'
              }`}
            >
              <Repeat className={isPhone ? 'h-4 w-4' : 'h-4 w-4'} />
            </button>
          </div>

          {/* Scope Button */}
          {!isMelee && (
            <div
              className="pointer-events-auto absolute touch-none"
              style={{
                left: `${scopeLayout.x}%`,
                top: `${scopeLayout.y}%`,
                transform: `translate(-50%, -50%) scale(${scopeLayout.scale})`,
              }}
            >
              <button
                type="button"
                {...bindInstantPress('scope', onScopeToggle)}
                className={`${actionButtonCls} ${
                  telemetry.isScoped ? 'border-[#D49B35] bg-[#D49B35]/25 text-[#D49B35]' : ''
                }`}
              >
                <Eye className="h-3.5 w-3.5" />
                <span>
                  {telemetry.isScoped
                    ? telemetry.hasScopeEquipped
                      ? `${telemetry.scopeZoom}x`
                      : 'ADS'
                    : telemetry.hasScopeEquipped
                      ? 'Scope'
                      : 'Aim'}
                </span>
              </button>
            </div>
          )}

          {/* Reload Button */}
          {!isMelee && (
            <div
              className="pointer-events-auto absolute touch-none"
              style={{
                left: `${reloadLayout.x}%`,
                top: `${reloadLayout.y}%`,
                transform: `translate(-50%, -50%) scale(${reloadLayout.scale})`,
              }}
            >
              <button
                type="button"
                {...bindInstantPress('reload', onReload)}
                className={actionButtonCls}
              >
                <RotateCcw className="h-3.5 w-3.5 text-[#9BB09F]" />
                <span className="font-mono-tabular">
                  {telemetry.isReloading ? '..' : `${telemetry.ammoInMag}/${telemetry.maxMag}`}
                </span>
              </button>
            </div>
          )}

          {/* Fire / Slash Button */}
          <div
            className="pointer-events-auto absolute touch-none"
            style={{
              left: `${fireLayout.x}%`,
              top: `${fireLayout.y}%`,
              transform: `translate(-50%, -50%) scale(${fireLayout.scale})`,
            }}
          >
            <button
              type="button"
              {...bindInstantPress('fire', onFire)}
              className={`flex items-center justify-center rounded-full border-2 border-[#D49B35] bg-[#C84B31] text-white shadow-xl active:scale-90 transition-transform touch-none select-none ${
                isPhone ? 'h-[60px] w-[60px]' : 'h-[68px] w-[68px]'
              }`}
              aria-label={isMelee ? 'Slash Weapon' : 'Shoot Weapon'}
            >
              {isMelee ? (
                <Swords className={isPhone ? 'h-6 w-6' : 'h-7 w-7'} />
              ) : (
                <Crosshair className={isPhone ? 'h-6 w-6' : 'h-7 w-7'} />
              )}
            </button>
          </div>
        </div>
      ) : (
        <div className="pointer-events-none fixed inset-x-0 bottom-2 z-20 flex flex-col items-center gap-1.5 px-4">
          {settings.scheme === 'both' && !telemetry.pointerLocked && (
            <button
              type="button"
              onClick={() => input?.requestPointerLock()}
              className="pointer-events-auto flex items-center gap-1.5 rounded-lg border border-[#D49B35]/50 bg-[#0D1410]/90 px-3 py-1 text-[11px] font-medium text-[#D49B35] hover:bg-[#17241C]"
            >
              <MousePointer2 className="h-3.5 w-3.5" />
              <span>Click Viewport for Mouse Lock Look · Esc to Unlock</span>
            </button>
          )}
          <div className="flex flex-wrap items-center justify-center gap-x-2 gap-y-1 rounded-xl border border-white/15 bg-[#0D1410]/88 px-3.5 py-1.5 text-[11px] text-[#9BB09F]">
            <span className="font-mono-tabular text-[#F2EFE9]">WASD</span>
            <span>Move</span>
            <span className="text-white/25">·</span>
            <span className="font-mono-tabular text-[#F2EFE9]">Enter</span>
            <span>Jump</span>
            <span className="text-white/25">·</span>
            <span className="font-mono-tabular text-[#F2EFE9]">L-Ctrl</span>
            <span>Sprint</span>
            <span className="text-white/25">·</span>
            <span className="font-mono-tabular text-[#F2EFE9]">
              {settings.scheme === 'both' ? 'Mouse Lock / Arrows / Drag' : 'Arrows / Drag'}
            </span>
            <span>Look</span>
            <span className="text-white/25">·</span>
            <span className="font-mono-tabular text-[#D49B35]">
              {settings.scheme === 'both' ? 'Space / L-Click' : 'Space'}
            </span>
            <span>{isMelee ? 'Slash' : 'Shoot'}</span>
            <span className="text-white/25">·</span>
            <span className="font-mono-tabular text-[#F2EFE9]">Shift</span>
            <span className="capitalize">{telemetry.stance}</span>
            {!isMelee && (
              <>
                <span className="text-white/25">·</span>
                <span className="font-mono-tabular text-[#F2EFE9]">
                  {settings.scheme === 'both' ? 'E / R-Click' : 'E'}
                </span>
                <span>{telemetry.hasScopeEquipped ? 'Scope' : 'Aim'}</span>
              </>
            )}
            <span className="text-white/25">·</span>
            <span className="font-mono-tabular text-[#F2EFE9]">F/G/V</span>
            <span>Interact/Drop/Canoe</span>
            <span className="text-white/25">·</span>
            <span className="font-mono-tabular text-[#F2EFE9]">Q/Z</span>
            <span>Call ({callLabel})</span>
            <span className="text-white/25">·</span>
            <span className="font-mono-tabular text-[#F2EFE9]">M</span>
            <span>Map</span>
          </div>
        </div>
      )}
    </>
  );
};
