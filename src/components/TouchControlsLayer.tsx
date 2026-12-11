import React, { useRef, useState } from 'react';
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
import { ControlSettings, HudTelemetry } from '../types/game';
import { UnifiedInputController } from '../engine/input';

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
  onChange: (nx: number, ny: number) => void;
}

const VirtualAnalogStick: React.FC<AnalogStickProps> = ({ label, compact = false, onChange }) => {
  const padRef = useRef<HTMLDivElement>(null);
  const pointerIdRef = useRef<number | null>(null);
  const [knob, setKnob] = useState({ x: 0, y: 0, active: false });

  const maxRadius = compact ? 28 : 46;

  const updateStick = (clientX: number, clientY: number) => {
    const el = padRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    const dx = clientX - cx;
    const dy = clientY - cy;
    const dist = Math.hypot(dx, dy);
    const clamped = Math.min(maxRadius, dist);
    const angle = Math.atan2(dy, dx);
    const kx = Math.cos(angle) * clamped;
    const ky = Math.sin(angle) * clamped;

    setKnob({ x: kx, y: ky, active: true });
    onChange(kx / maxRadius, -ky / maxRadius);
  };

  const handlePointerDown = (e: React.PointerEvent) => {
    e.preventDefault();
    e.stopPropagation();
    e.currentTarget.setPointerCapture(e.pointerId);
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
    pointerIdRef.current = null;
    setKnob({ x: 0, y: 0, active: false });
    onChange(0, 0);
  };

  return (
    <div className="flex flex-col items-center gap-1.5">
      <div
        ref={padRef}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        className={`relative flex touch-none items-center justify-center rounded-full border border-white/20 bg-[#0D1410]/70 shadow-lg ${
          compact ? 'h-[82px] w-[82px]' : 'h-32 w-32'
        }`}
      >
        <div
          className={`rounded-full border border-white/10 ${
            compact ? 'h-12 w-12' : 'h-20 w-20'
          }`}
        />
        <div
          className={`absolute rounded-full border transition-colors ${
            compact ? 'h-8 w-8' : 'h-12 w-12'
          } ${
            knob.active
              ? 'border-[#D49B35] bg-[#D49B35]/35'
              : 'border-white/35 bg-[#1F2D24]/90'
          }`}
          style={{ transform: `translate(${knob.x}px, ${knob.y}px)` }}
        />
      </div>
      {label && !compact && (
        <span className="text-[11px] font-medium tracking-wide text-[#9BB09F]">{label}</span>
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

  // Track finger-drag look anywhere on open viewport
  const dragPointerIdRef = useRef<number | null>(null);
  const dragLastPosRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });
  const dragMovedRef = useRef(false);

  const showTouchUI =
    settings.scheme === 'touch' ||
    (settings.scheme === 'both' && telemetry.activeInputSource === 'touch');

  const isMelee = isMeleeCategory(telemetry.activeWeaponCategory);
  const callLabel = telemetry.activeCallType
    ? getSpeciesCallSpec(telemetry.activeCallType).shortName
    : 'No Calls';

  const handleDragSurfacePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    // In 'both' mode, desktop mouse click engages Mouse Pointer Lock!
    if (settings.scheme === 'both' && e.pointerType === 'mouse') {
      input?.requestPointerLock();
      return;
    }
    if (dragPointerIdRef.current !== null) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    dragPointerIdRef.current = e.pointerId;
    dragLastPosRef.current = { x: e.clientX, y: e.clientY };
    dragMovedRef.current = false;
  };

  const handleDragSurfacePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (dragPointerIdRef.current !== e.pointerId) return;
    const dx = e.clientX - dragLastPosRef.current.x;
    const dy = e.clientY - dragLastPosRef.current.y;
    dragLastPosRef.current = { x: e.clientX, y: e.clientY };
    if (Math.hypot(dx, dy) > 0.5) {
      dragMovedRef.current = true;
    }
    const switchToTouch = settings.scheme === 'both' && e.pointerType !== 'mouse';
    input?.addTouchLookDelta(dx, dy, switchToTouch);
  };

  const handleDragSurfacePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (dragPointerIdRef.current !== e.pointerId) return;
    dragPointerIdRef.current = null;
  };

  const swap = settings.swapHands;
  const isPhone = deviceLayout.isPhone;
  const actionButtonCls = isPhone
    ? 'flex h-9 min-w-[34px] items-center justify-center gap-1 rounded-lg border border-white/20 bg-[#0D1410]/85 px-2 text-[11px] font-medium text-[#F2EFE9] active:scale-95 transition-transform touch-none whitespace-nowrap'
    : 'flex h-11 min-w-[46px] items-center justify-center gap-1.5 rounded-xl border border-white/20 bg-[#0D1410]/85 px-2.5 text-xs font-medium text-[#F2EFE9] active:scale-95 transition-transform touch-none whitespace-nowrap';

  const phoneShortCall = callLabel.length > 9 ? callLabel.slice(0, 8) + '…' : callLabel;

  const moveBlock = isPhone ? (
    <div className="pointer-events-auto flex items-end gap-1.5">
      <VirtualAnalogStick
        compact
        onChange={(x, y) => input?.setTouchMove(x, y)}
      />

      <div className="flex flex-col gap-1 pb-0.5">
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={(e) => {
              e.currentTarget.blur();
              onCrouchToggle();
            }}
            className={actionButtonCls}
          >
            <span className="capitalize">
              {telemetry.stance === 'standing' ? 'Stand' : telemetry.stance}
            </span>
          </button>

          <button
            type="button"
            onClick={(e) => {
              e.currentTarget.blur();
              const next = !sprintToggled;
              setSprintToggled(next);
              input?.setTouchSprint(next);
            }}
            aria-label="Toggle Sprint"
            className={`${actionButtonCls} ${
              sprintToggled ? 'border-[#D49B35] bg-[#D49B35]/25 text-[#D49B35]' : ''
            }`}
          >
            <Zap className="h-3 w-3" />
            <span>Run</span>
          </button>

          <button
            type="button"
            onPointerDown={(e) => {
              e.preventDefault();
              e.stopPropagation();
              e.currentTarget.blur();
              onJump();
            }}
            className={actionButtonCls}
            aria-label="Jump"
          >
            <ArrowUp className="h-3.5 w-3.5 text-[#D49B35]" />
          </button>
        </div>

        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={(e) => {
              e.currentTarget.blur();
              onCall();
            }}
            disabled={telemetry.callCooldown > 0}
            className={`${actionButtonCls} ${telemetry.callCooldown > 0 ? 'opacity-50' : ''}`}
          >
            <Volume2 className="h-3.5 w-3.5 text-[#D49B35]" />
            <span>{phoneShortCall}</span>
          </button>

          <button
            type="button"
            onClick={(e) => {
              e.currentTarget.blur();
              onCycleCall();
            }}
            aria-label="Switch animal call"
            title="Switch Call Type"
            className="flex h-9 w-9 items-center justify-center rounded-lg border border-white/20 bg-[#0D1410]/85 text-[#9BB09F] hover:text-[#F2EFE9] active:scale-95 transition-transform touch-none"
          >
            <Repeat className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>
    </div>
  ) : (
    <div className="pointer-events-auto flex items-end gap-3">
      <VirtualAnalogStick
        label="Move / Stalk"
        onChange={(x, y) => input?.setTouchMove(x, y)}
      />

      <div className="flex flex-col gap-2 pb-4">
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={(e) => {
              e.currentTarget.blur();
              onCrouchToggle();
            }}
            className={actionButtonCls}
          >
            <span className="capitalize">{telemetry.stance}</span>
          </button>

          <button
            type="button"
            onClick={(e) => {
              e.currentTarget.blur();
              const next = !sprintToggled;
              setSprintToggled(next);
              input?.setTouchSprint(next);
            }}
            className={`${actionButtonCls} ${
              sprintToggled ? 'border-[#D49B35] bg-[#D49B35]/25 text-[#D49B35]' : ''
            }`}
          >
            <Zap className="h-3.5 w-3.5" />
            <span>Sprint</span>
          </button>

          <button
            type="button"
            onPointerDown={(e) => {
              e.preventDefault();
              e.stopPropagation();
              e.currentTarget.blur();
              onJump();
            }}
            className={actionButtonCls}
            aria-label="Jump"
          >
            <ArrowUp className="h-3.5 w-3.5 text-[#D49B35]" />
            <span>Jump</span>
          </button>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={(e) => {
              e.currentTarget.blur();
              onCall();
            }}
            disabled={telemetry.callCooldown > 0}
            className={`${actionButtonCls} ${telemetry.callCooldown > 0 ? 'opacity-50' : ''}`}
          >
            <Volume2 className="h-4 w-4 text-[#D49B35]" />
            <span>{callLabel}</span>
          </button>

          <button
            type="button"
            onClick={(e) => {
              e.currentTarget.blur();
              onCycleCall();
            }}
            aria-label="Switch animal call"
            title="Switch Call Type"
            className="flex h-11 w-10 items-center justify-center rounded-xl border border-white/20 bg-[#0D1410]/85 text-[#9BB09F] hover:text-[#F2EFE9] active:scale-95 transition-transform touch-none"
          >
            <Repeat className="h-4 w-4" />
          </button>
        </div>
      </div>
    </div>
  );

  // Right side: Shoot/Slash, plus Scope & Reload for firearms
  const fireAndOpticsBlock = isPhone ? (
    <div className="pointer-events-auto flex flex-col items-end gap-1.5 pb-0.5">
      {!isMelee && (
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={(e) => {
              e.currentTarget.blur();
              onScopeToggle();
            }}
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

          <button
            type="button"
            onClick={(e) => {
              e.currentTarget.blur();
              onReload();
            }}
            className={actionButtonCls}
          >
            <RotateCcw className="h-3 w-3 text-[#9BB09F]" />
            <span className="font-mono-tabular">
              {telemetry.isReloading ? '..' : `${telemetry.ammoInMag}/${telemetry.maxMag}`}
            </span>
          </button>
        </div>
      )}

      <button
        type="button"
        onPointerDown={(e) => {
          e.preventDefault();
          e.stopPropagation();
          e.currentTarget.blur();
          onFire();
        }}
        className="flex h-[52px] w-[52px] items-center justify-center rounded-full border-2 border-[#D49B35] bg-[#C84B31] text-white shadow-xl active:scale-90 transition-transform touch-none"
        aria-label={isMelee ? 'Slash Weapon' : 'Shoot Weapon'}
      >
        {isMelee ? <Swords className="h-6 w-6" /> : <Crosshair className="h-6 w-6" />}
      </button>
    </div>
  ) : (
    <div className="pointer-events-auto flex flex-col items-end gap-2 pb-4">
      {!isMelee && (
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={(e) => {
              e.currentTarget.blur();
              onScopeToggle();
            }}
            className={`${actionButtonCls} ${
              telemetry.isScoped ? 'border-[#D49B35] bg-[#D49B35]/25 text-[#D49B35]' : ''
            }`}
          >
            <Eye className="h-4 w-4" />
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

          <button
            type="button"
            onClick={(e) => {
              e.currentTarget.blur();
              onReload();
            }}
            className={actionButtonCls}
          >
            <RotateCcw className="h-4 w-4 text-[#9BB09F]" />
            <span className="font-mono-tabular">
              {telemetry.isReloading ? '...' : `${telemetry.ammoInMag}/${telemetry.maxMag}`}
            </span>
          </button>
        </div>
      )}

      <div className="flex items-center gap-2.5">
        <span className="text-[11px] font-medium text-[#9BB09F]">Drag screen to look</span>
        <button
          type="button"
          onPointerDown={(e) => {
            e.preventDefault();
            e.stopPropagation();
            e.currentTarget.blur();
            onFire();
          }}
          className="flex h-16 w-16 items-center justify-center rounded-full border-2 border-[#D49B35] bg-[#C84B31] text-white shadow-xl active:scale-90 transition-transform touch-none"
          aria-label={isMelee ? 'Slash Weapon' : 'Shoot Weapon'}
        >
          {isMelee ? <Swords className="h-7 w-7" /> : <Crosshair className="h-7 w-7" />}
        </button>
      </div>
    </div>
  );

  return (
    <>
      {/* Full-viewport Finger-Drag Look Surface (sits below z-20 HUD & buttons) */}
      <div
        onPointerDown={handleDragSurfacePointerDown}
        onPointerMove={handleDragSurfacePointerMove}
        onPointerUp={handleDragSurfacePointerUp}
        onPointerCancel={handleDragSurfacePointerUp}
        className="fixed inset-0 z-10 touch-none"
        aria-label="Drag to look around"
      />

      {showTouchUI ? (
        <div
          className={
            isPhone
              ? 'pointer-events-none fixed inset-x-0 bottom-0 z-20 flex items-end justify-between pb-[max(8px,env(safe-area-inset-bottom))] pl-[max(10px,env(safe-area-inset-left))] pr-[max(10px,env(safe-area-inset-right))]'
              : 'pointer-events-none fixed inset-x-0 bottom-0 z-20 flex items-end justify-between px-4 pb-3 sm:px-6 sm:pb-4'
          }
        >
          {swap ? fireAndOpticsBlock : moveBlock}
          {swap ? moveBlock : fireAndOpticsBlock}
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
