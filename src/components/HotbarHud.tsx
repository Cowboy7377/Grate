import React, { useRef } from 'react';
import {
  Anchor,
  ArrowDownToLine,
  BedDouble,
  BookOpen,
  Car,
  Coins,
  Compass,
  Crosshair,
  DoorOpen,
  Eye,
  Flame,
  Home,
  MessageSquare,
  Package,
  PackageCheck,
  RefreshCw,
  ShieldAlert,
  Volume2,
  Wrench,
} from 'lucide-react';
import { DeviceLayoutInfo } from '../hooks/useDeviceLayout';
import { getSpeciesCallSpec, isMeleeCategory } from '../engine/shopCatalog';
import { ControlScheme, HudTelemetry, SpeciesId } from '../types/game';

interface HotbarHudProps {
  telemetry: HudTelemetry;
  scheme: ControlScheme;
  deviceLayout: DeviceLayoutInfo;
  swapHands?: boolean;
  onSelectSlot: (idx: number) => void;
  onPrimaryAction: () => void;
  onDropOrUnload: () => void;
  onCanoeAction: () => void;
  onTransformVehicle?: () => void;
  onSelectCall: (species: SpeciesId) => void;
  onExitHome?: () => void;
  onExitShop?: () => void;
}

export const HotbarHud: React.FC<HotbarHudProps> = ({
  telemetry,
  scheme,
  deviceLayout,
  swapHands = false,
  onSelectSlot,
  onPrimaryAction,
  onDropOrUnload,
  onCanoeAction,
  onTransformVehicle,
  onSelectCall,
  onExitHome,
  onExitShop,
}) => {
  const showInteractivePrompt =
    scheme === 'touch' || (scheme === 'both' && telemetry.activeInputSource === 'touch');

  const pointerTriggerGuardRef = useRef<Record<string, number>>({});
  const bindInstantPress = (id: string, action: () => void) => ({
    onPointerDown: (e: React.PointerEvent<HTMLButtonElement>) => {
      if (e.pointerType === 'mouse' && e.button !== 0) return;
      e.preventDefault();
      e.stopPropagation();
      e.currentTarget.blur();
      pointerTriggerGuardRef.current[id] = performance.now();
      action();
    },
    onClick: (e: React.MouseEvent<HTMLButtonElement>) => {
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

  const getCatBadge = (item: HudTelemetry['hotbar'][number]) =>
    item?.kind === 'scope'
      ? 'OPTIC'
      : item?.category === 'shotgun'
        ? '12GA'
        : item?.category === 'pistol'
          ? 'PISTOL'
          : item?.category === 'rifle'
            ? 'RIFLE'
            : item?.category === 'knife'
              ? 'KNIFE'
              : item?.category === 'dagger'
                ? 'DAGGER'
                : item?.category === 'saber'
                  ? 'SABER'
                  : null;

  const shortenName = (name: string) =>
    name
      .replace('Timberline ', '')
      .replace('Frontier ', '')
      .replace('Klondike ', '')
      .replace('Arctic ', '');

  const primaryIcon =
    telemetry.homeInteractTarget === 'bed' ? (
      <BedDouble className="h-3.5 w-3.5 text-[#D49B35]" />
    ) : telemetry.homeInteractTarget === 'chest' ? (
      <Package className="h-3.5 w-3.5 text-[#D49B35]" />
    ) : telemetry.homeInteractTarget === 'desk' ? (
      <BookOpen className="h-3.5 w-3.5 text-[#D49B35]" />
    ) : telemetry.homeInteractTarget === 'bench' ? (
      <Wrench className="h-3.5 w-3.5 text-[#D49B35]" />
    ) : telemetry.homeInteractTarget === 'tracker' ? (
      <Compass className="h-3.5 w-3.5 text-[#D49B35]" />
    ) : telemetry.homeInteractTarget === 'ledger' ? (
      <Coins className="h-3.5 w-3.5 text-[#D49B35]" />
    ) : telemetry.homeInteractTarget === 'door' || telemetry.shopInteractTarget === 'door' ? (
      <DoorOpen className="h-3.5 w-3.5 text-[#D49B35]" />
    ) : telemetry.shopInteractTarget === 'npc' ? (
      <MessageSquare className="h-3.5 w-3.5 text-[#D49B35]" />
    ) : telemetry.activeVehicleId || telemetry.nearbyVehicleId ? (
      <Car className="h-3.5 w-3.5 text-[#D49B35]" />
    ) : telemetry.nearbyCampStation === 'house' ? (
      <Home className="h-3.5 w-3.5 text-[#D49B35]" />
    ) : telemetry.nearbyCampStation ? (
      <Flame className="h-3.5 w-3.5 text-[#D49B35]" />
    ) : (
      <PackageCheck className="h-3.5 w-3.5 text-[#D49B35]" />
    );

  if (deviceLayout.isPhone) {
    const isPortrait = deviceLayout.isPhonePortrait;

    const contextualBlock = !telemetry.isSleeping && (
      <div className="flex flex-wrap items-center justify-center gap-1.5">
        {telemetry.contextActionLabel && (
          <button
            type="button"
            {...bindInstantPress('phone-primary', onPrimaryAction)}
            className="pointer-events-auto touch-none select-none flex min-h-[44px] items-center gap-1.5 rounded-xl border border-[#D49B35] bg-[#0D1410]/95 px-3 text-[11px] font-semibold text-[#F2EFE9] shadow-lg active:scale-95 transition-transform whitespace-nowrap"
          >
            {primaryIcon}
            <span>
              {showInteractivePrompt
                ? telemetry.contextActionLabel
                : `[F] ${telemetry.contextActionLabel}`}
            </span>
          </button>
        )}

        {telemetry.secondaryActionLabel && (
          <button
            type="button"
            {...bindInstantPress('phone-secondary', onDropOrUnload)}
            className="pointer-events-auto touch-none select-none flex min-h-[44px] items-center gap-1 rounded-xl border border-white/25 bg-[#0D1410]/90 px-2.5 text-[11px] font-semibold text-[#F2EFE9] shadow-lg active:scale-95 transition-transform whitespace-nowrap"
          >
            <ArrowDownToLine className="h-3 w-3 text-[#D49B35]" />
            <span>
              {showInteractivePrompt
                ? telemetry.secondaryActionLabel
                : `[G] ${telemetry.secondaryActionLabel}`}
            </span>
          </button>
        )}

        {telemetry.canoeActionLabel && (
          <button
            type="button"
            {...bindInstantPress('phone-canoe', onCanoeAction)}
            className="pointer-events-auto touch-none select-none flex min-h-[44px] items-center gap-1 rounded-xl border border-sky-400/50 bg-[#0D1410]/90 px-2.5 text-[11px] font-semibold text-sky-200 shadow-lg active:scale-95 transition-transform whitespace-nowrap"
          >
            <Anchor className="h-3 w-3 text-sky-400" />
            <span>
              {showInteractivePrompt
                ? telemetry.canoeActionLabel
                : `[V] ${telemetry.canoeActionLabel}`}
            </span>
          </button>
        )}

        {telemetry.activeVehicleIsAmphibious && onTransformVehicle && (
          <button
            type="button"
            {...bindInstantPress('phone-transform', onTransformVehicle)}
            className={`pointer-events-auto touch-none select-none flex min-h-[44px] items-center gap-1.5 rounded-xl border px-3 text-[11px] font-semibold shadow-lg active:scale-95 transition-transform whitespace-nowrap ${
              telemetry.amphibiousShorePrompt
                ? 'border-[#D49B35] bg-[#D49B35]/20 text-[#F2EFE9]'
                : telemetry.activeVehicleMode === 'water'
                  ? 'border-sky-400/70 bg-[#0D1410]/95 text-sky-200'
                  : 'border-emerald-400/70 bg-[#0D1410]/95 text-emerald-200'
            }`}
          >
            <RefreshCw
              className={`h-3.5 w-3.5 ${
                telemetry.activeVehicleTransforming ? 'animate-spin' : ''
              } ${
                telemetry.amphibiousShorePrompt
                  ? 'text-[#D49B35]'
                  : telemetry.activeVehicleMode === 'water'
                    ? 'text-sky-300'
                    : 'text-emerald-300'
              }`}
            />
            <span>
              {telemetry.activeVehicleTransforming
                ? 'Morphing…'
                : telemetry.activeVehicleMode === 'water'
                  ? showInteractivePrompt
                    ? 'To Land'
                    : '[T] Land'
                  : showInteractivePrompt
                    ? 'To Boat'
                    : '[T] Boat'}
            </span>
          </button>
        )}

        {((telemetry.insideHome && telemetry.homeInteractTarget !== 'door' && onExitHome) ||
          (telemetry.insideShop && telemetry.shopInteractTarget !== 'door' && onExitShop)) && (
          <button
            type="button"
            {...bindInstantPress('phone-exit', () => {
              if (telemetry.insideShop) onExitShop?.();
              else onExitHome?.();
            })}
            className="pointer-events-auto touch-none select-none flex min-h-[44px] items-center gap-1 rounded-xl border border-white/20 bg-[#0D1410]/90 px-2.5 text-[11px] font-medium text-[#F2EFE9] active:scale-95 transition-transform whitespace-nowrap"
          >
            <DoorOpen className="h-3.5 w-3.5 text-[#D49B35]" />
            <span>Step Outside</span>
          </button>
        )}
      </div>
    );

    if (isPortrait) {
      // Portrait Phone: Vertical 6-slot mini hotbar docked cleanly along upper side edge (stops well above y=69% touch controls)
      return (
        <>
          <div
            className={`pointer-events-none fixed top-[max(52px,calc(env(safe-area-inset-top)+44px))] z-20 flex max-h-[calc(54dvh-48px)] flex-col gap-1 overflow-y-auto no-scrollbar ${
              swapHands
                ? 'right-[max(6px,env(safe-area-inset-right))] items-end'
                : 'left-[max(6px,env(safe-area-inset-left))] items-start'
            }`}
          >
            <div className="pointer-events-auto flex flex-col gap-1 rounded-xl border border-white/15 bg-[#0D1410]/85 p-1 shadow-xl">
              {telemetry.hotbar.map((item, idx) => {
                const isActive = idx === telemetry.activeHotbarSlot;
                const catBadge = getCatBadge(item);
                return (
                  <button
                    key={idx}
                    type="button"
                    {...bindInstantPress(`portrait-slot-${idx}`, () => onSelectSlot(idx))}
                    className={`relative flex h-11 min-h-[44px] w-[54px] touch-none select-none flex-col justify-between rounded-lg border px-1.5 py-1 text-left transition-colors active:scale-95 ${
                      isActive
                        ? 'border-[#D49B35] bg-[#D49B35]/22 text-[#F2EFE9]'
                        : item
                          ? 'border-white/12 bg-[#142019]/90 text-[#9BB09F]'
                          : 'border-white/5 bg-[#0A100D]/55 text-white/25'
                    }`}
                  >
                    <div className="flex w-full items-center justify-between gap-0.5">
                      <span className="font-mono-tabular text-[9px] font-semibold opacity-75">
                        {idx + 1}
                      </span>
                      {item?.kind === 'scope' ? (
                        <Eye className="h-2.5 w-2.5 text-[#D49B35]" />
                      ) : item?.attachedScopeId ? (
                        <Crosshair className="h-2.5 w-2.5 text-[#D49B35]" />
                      ) : catBadge ? (
                        <span className="text-[7px] font-bold tracking-tight text-[#D49B35]">
                          {catBadge}
                        </span>
                      ) : null}
                    </div>
                    <div className="truncate text-[8px] font-medium leading-none">
                      {item ? shortenName(item.name) : '—'}
                    </div>
                    {isActive && item?.kind === 'weapon' && !isMeleeCategory(item.category) && (
                      <div className="absolute -right-1 -top-1 rounded border border-[#D49B35]/50 bg-[#0D1410] px-1 font-mono-tabular text-[8px] leading-tight text-[#D49B35]">
                        {telemetry.isReloading ? '..' : `${telemetry.ammoInMag}/${telemetry.maxMag}`}
                      </div>
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Portrait Contextual Actions & Alerts (positioned cleanly below crosshair and above 69% touch zone) */}
          <div className="pointer-events-none fixed inset-x-0 bottom-[38%] z-20 flex flex-col items-center gap-1.5 px-3">
            {telemetry.taxidermyOrders.length > 0 && (
              <div className="flex flex-wrap items-center justify-center gap-1">
                {telemetry.taxidermyOrders.map((ord) => (
                  <div
                    key={ord.id}
                    className={`rounded-md border px-2 py-0.5 text-[10px] font-medium ${
                      ord.remainingSec <= 0
                        ? 'border-[#D49B35] bg-[#D49B35]/20 text-[#F2EFE9]'
                        : 'border-white/15 bg-[#0D1410]/85 text-[#9BB09F]'
                    }`}
                  >
                    {ord.remainingSec <= 0
                      ? `Ready: ${ord.carcass.speciesName}`
                      : `${ord.carcass.speciesName}: ${Math.ceil(ord.remainingSec)}s`}
                  </div>
                ))}
              </div>
            )}

            {contextualBlock}

            {!showInteractivePrompt && telemetry.unlockedCalls.length > 0 && !telemetry.insideHome && !telemetry.insideShop && (
              <div className="pointer-events-auto flex max-w-[90vw] items-center gap-1 overflow-x-auto no-scrollbar rounded-lg border border-white/10 bg-[#0D1410]/85 px-2 py-1">
                <Volume2 className="h-3 w-3 shrink-0 text-[#D49B35]" />
                {telemetry.unlockedCalls.map((sp) => {
                  const spec = getSpeciesCallSpec(sp);
                  const active = telemetry.activeCallType === sp;
                  return (
                    <button
                      key={sp}
                      type="button"
                      {...bindInstantPress(`portrait-call-${sp}`, () => onSelectCall(sp))}
                      className={`shrink-0 touch-none select-none rounded px-2.5 py-1 text-[10px] font-medium whitespace-nowrap active:scale-95 ${
                        active
                          ? 'bg-[#D49B35] text-[#0D1410]'
                          : 'bg-[#17241C] text-[#9BB09F]'
                      }`}
                    >
                      {spec.shortName}
                    </button>
                  );
                })}
              </div>
            )}

            {telemetry.health < 75 && (
              <div className="flex items-center gap-1 rounded-lg border border-[#C84B31]/50 bg-[#0D1410]/90 px-2.5 py-0.5 text-[10px] font-medium text-[#C84B31]">
                <ShieldAlert className="h-3 w-3" />
                <span>Low Health — Retreat to Camp Fire!</span>
              </div>
            )}
          </div>
        </>
      );
    }

    // Landscape Phone: Ultra-slim bottom-center micro 6-slot hotbar tucked cleanly inside center 33%..67% gap
    return (
      <div className="pointer-events-none fixed inset-x-0 bottom-[max(4px,env(safe-area-inset-bottom))] z-20 flex flex-col items-center gap-1 px-2">
        {telemetry.health < 75 && (
          <div className="flex items-center gap-1 rounded-md border border-[#C84B31]/50 bg-[#0D1410]/90 px-2 py-0.5 text-[10px] font-medium text-[#C84B31]">
            <ShieldAlert className="h-3 w-3" />
            <span>Low Health</span>
          </div>
        )}

        <div className="flex max-w-[calc(100vw-350px)] flex-wrap items-center justify-center gap-1">
          {contextualBlock}
        </div>

        {!showInteractivePrompt && telemetry.unlockedCalls.length > 0 && !telemetry.insideHome && !telemetry.insideShop && (
          <div className="pointer-events-auto flex max-w-[min(300px,calc(100vw-340px))] items-center gap-1 overflow-x-auto no-scrollbar rounded-md border border-white/10 bg-[#0D1410]/85 px-1.5 py-0.5">
            <Volume2 className="h-2.5 w-2.5 shrink-0 text-[#D49B35]" />
            {telemetry.unlockedCalls.map((sp) => {
              const spec = getSpeciesCallSpec(sp);
              const active = telemetry.activeCallType === sp;
              return (
                <button
                  key={sp}
                  type="button"
                  {...bindInstantPress(`landscape-call-${sp}`, () => onSelectCall(sp))}
                  className={`shrink-0 touch-none select-none rounded px-2 py-1 text-[10px] font-medium whitespace-nowrap active:scale-95 ${
                    active ? 'bg-[#D49B35] text-[#0D1410]' : 'bg-[#17241C] text-[#9BB09F]'
                  }`}
                >
                  {spec.shortName}
                </button>
              );
            })}
          </div>
        )}

        <div className="pointer-events-auto flex max-w-[min(296px,calc(100vw-340px))] items-center gap-1 overflow-x-auto no-scrollbar rounded-xl border border-white/15 bg-[#0D1410]/88 p-1 shadow-xl">
          {telemetry.hotbar.map((item, idx) => {
            const isActive = idx === telemetry.activeHotbarSlot;
            const catBadge = getCatBadge(item);
            return (
              <button
                key={idx}
                type="button"
                {...bindInstantPress(`landscape-slot-${idx}`, () => onSelectSlot(idx))}
                className={`relative flex h-11 min-h-[44px] min-w-[44px] max-w-[54px] shrink-0 touch-none select-none flex-col justify-between rounded-lg border px-1.5 py-1 text-left transition-colors active:scale-95 ${
                  isActive
                    ? 'border-[#D49B35] bg-[#D49B35]/20 text-[#F2EFE9]'
                    : item
                      ? 'border-white/12 bg-[#142019]/90 text-[#9BB09F]'
                      : 'border-white/5 bg-[#0A100D]/55 text-white/25'
                }`}
              >
                <div className="flex w-full items-center justify-between gap-0.5">
                  <span className="font-mono-tabular text-[9px] font-semibold opacity-75">
                    {idx + 1}
                  </span>
                  {item?.kind === 'scope' ? (
                    <Eye className="h-2.5 w-2.5 text-[#D49B35]" />
                  ) : item?.attachedScopeId ? (
                    <Crosshair className="h-2.5 w-2.5 text-[#D49B35]" />
                  ) : catBadge ? (
                    <span className="text-[7px] font-bold text-[#D49B35]">{catBadge}</span>
                  ) : null}
                </div>
                <div className="truncate text-[8px] font-medium leading-none">
                  {item ? shortenName(item.name) : '—'}
                </div>
                {isActive && item?.kind === 'weapon' && !isMeleeCategory(item.category) && (
                  <div className="absolute -top-1.5 right-0.5 rounded border border-[#D49B35]/40 bg-[#0D1410] px-1 font-mono-tabular text-[8px] text-[#D49B35]">
                    {telemetry.isReloading ? '..' : `${telemetry.ammoInMag}/${telemetry.maxMag}`}
                  </div>
                )}
              </button>
            );
          })}
        </div>
      </div>
    );
  }

  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-14 z-20 flex flex-col items-center gap-2 px-3 sm:bottom-16">
      {/* Ready / In-Progress Taxidermy Orders Pill */}
      {telemetry.taxidermyOrders.length > 0 && (
        <div className="flex flex-wrap items-center justify-center gap-2">
          {telemetry.taxidermyOrders.map((ord) => (
            <div
              key={ord.id}
              className={`rounded-lg border px-2.5 py-1 text-[11px] font-medium ${
                ord.remainingSec <= 0
                  ? 'border-[#D49B35] bg-[#D49B35]/20 text-[#F2EFE9]'
                  : 'border-white/15 bg-[#0D1410]/85 text-[#9BB09F]'
              }`}
            >
              {ord.remainingSec <= 0
                ? `Taxidermy Ready: ${ord.carcass.speciesName} (Collect at Taxidermist)`
                : `Mounting ${ord.carcass.speciesName}: ${Math.ceil(ord.remainingSec)}s`}
            </div>
          ))}
        </div>
      )}

      {/* Contextual Action Buttons: Primary [F], Unload/Drop [G], Back Canoe [V] */}
      {!telemetry.isSleeping && (
      <div className="flex flex-wrap items-center justify-center gap-2">
        {telemetry.contextActionLabel && (
          <button
            type="button"
            {...bindInstantPress('std-primary', onPrimaryAction)}
            className="pointer-events-auto touch-none select-none flex min-h-[44px] items-center gap-2 rounded-xl border border-[#D49B35] bg-[#0D1410]/95 px-4 py-2 text-xs font-semibold text-[#F2EFE9] shadow-xl hover:bg-[#17241C] active:scale-95 transition-transform"
          >
            {telemetry.homeInteractTarget === 'bed' ? (
              <BedDouble className="h-4 w-4 text-[#D49B35]" />
            ) : telemetry.homeInteractTarget === 'chest' ? (
              <Package className="h-4 w-4 text-[#D49B35]" />
            ) : telemetry.homeInteractTarget === 'desk' ? (
              <BookOpen className="h-4 w-4 text-[#D49B35]" />
            ) : telemetry.homeInteractTarget === 'bench' ? (
              <Wrench className="h-4 w-4 text-[#D49B35]" />
            ) : telemetry.homeInteractTarget === 'tracker' ? (
              <Compass className="h-4 w-4 text-[#D49B35]" />
            ) : telemetry.homeInteractTarget === 'ledger' ? (
              <Coins className="h-4 w-4 text-[#D49B35]" />
            ) : telemetry.homeInteractTarget === 'door' || telemetry.shopInteractTarget === 'door' ? (
              <DoorOpen className="h-4 w-4 text-[#D49B35]" />
            ) : telemetry.shopInteractTarget === 'npc' ? (
              <MessageSquare className="h-4 w-4 text-[#D49B35]" />
            ) : telemetry.activeVehicleId || telemetry.nearbyVehicleId ? (
              <Car className="h-4 w-4 text-[#D49B35]" />
            ) : telemetry.nearbyCampStation === 'house' ? (
              <Home className="h-4 w-4 text-[#D49B35]" />
            ) : telemetry.nearbyCampStation ? (
              <Flame className="h-4 w-4 text-[#D49B35]" />
            ) : (
              <PackageCheck className="h-4 w-4 text-[#D49B35]" />
            )}
            <span>
              {showInteractivePrompt
                ? telemetry.contextActionLabel
                : `[F] ${telemetry.contextActionLabel}`}
            </span>
          </button>
        )}

        {telemetry.secondaryActionLabel && (
          <button
            type="button"
            {...bindInstantPress('std-secondary', onDropOrUnload)}
            className="pointer-events-auto touch-none select-none flex min-h-[44px] items-center gap-1.5 rounded-xl border border-white/25 bg-[#0D1410]/90 px-3.5 py-2 text-xs font-semibold text-[#F2EFE9] shadow-lg hover:border-[#D49B35] active:scale-95 transition-transform"
          >
            <ArrowDownToLine className="h-3.5 w-3.5 text-[#D49B35]" />
            <span>
              {showInteractivePrompt
                ? telemetry.secondaryActionLabel
                : `[G] ${telemetry.secondaryActionLabel}`}
            </span>
          </button>
        )}

        {telemetry.canoeActionLabel && (
          <button
            type="button"
            {...bindInstantPress('std-canoe', onCanoeAction)}
            className="pointer-events-auto touch-none select-none flex min-h-[44px] items-center gap-1.5 rounded-xl border border-sky-400/50 bg-[#0D1410]/90 px-3.5 py-2 text-xs font-semibold text-sky-200 shadow-lg hover:border-sky-300 active:scale-95 transition-transform"
          >
            <Anchor className="h-3.5 w-3.5 text-sky-400" />
            <span>
              {showInteractivePrompt
                ? telemetry.canoeActionLabel
                : `[V] ${telemetry.canoeActionLabel}`}
            </span>
          </button>
        )}

        {telemetry.activeVehicleIsAmphibious && onTransformVehicle && (
          <div className="flex flex-col items-center gap-1">
            {telemetry.amphibiousShorePrompt && (
              <div className="rounded-md border border-[#D49B35]/60 bg-[#0D1410]/92 px-2.5 py-0.5 text-[11px] font-medium text-[#D49B35] whitespace-nowrap">
                {telemetry.amphibiousShorePrompt === 'to_water'
                  ? showInteractivePrompt
                    ? 'Water ahead — Tap Transform for Boat'
                    : 'Water ahead — Press [T] for Boat'
                  : showInteractivePrompt
                    ? 'Shore ahead — Tap Transform for Land'
                    : 'Shore ahead — Press [T] for Land'}
              </div>
            )}
            <button
              type="button"
              {...bindInstantPress('std-transform', onTransformVehicle)}
              className={`pointer-events-auto touch-none select-none flex min-h-[44px] items-center gap-2 rounded-xl border px-4 py-2 text-xs font-semibold shadow-xl active:scale-95 transition-transform whitespace-nowrap ${
                telemetry.amphibiousShorePrompt
                  ? 'border-[#D49B35] bg-[#1D2417]/95 text-[#F2EFE9]'
                  : telemetry.activeVehicleMode === 'water'
                    ? 'border-sky-400/70 bg-[#0D1410]/95 text-sky-200 hover:border-sky-300'
                    : 'border-emerald-400/70 bg-[#0D1410]/95 text-emerald-200 hover:border-emerald-300'
              }`}
            >
              <RefreshCw
                className={`h-4 w-4 ${
                  telemetry.activeVehicleTransforming ? 'animate-spin' : ''
                } ${
                  telemetry.amphibiousShorePrompt
                    ? 'text-[#D49B35]'
                    : telemetry.activeVehicleMode === 'water'
                      ? 'text-sky-300'
                      : 'text-emerald-300'
                }`}
              />
              <span>
                {telemetry.activeVehicleTransforming
                  ? 'Transforming…'
                  : telemetry.activeVehicleMode === 'water'
                    ? showInteractivePrompt
                      ? 'Transform to Land'
                      : '[T] Transform to Land'
                    : showInteractivePrompt
                      ? 'Transform to Boat'
                      : '[T] Transform to Boat'}
              </span>
            </button>
          </div>
        )}

        {((telemetry.insideHome && telemetry.homeInteractTarget !== 'door' && onExitHome) ||
          (telemetry.insideShop && telemetry.shopInteractTarget !== 'door' && onExitShop)) && (
          <button
            type="button"
            {...bindInstantPress('std-exit', () => {
              if (telemetry.insideShop) onExitShop?.();
              else onExitHome?.();
            })}
            className="pointer-events-auto touch-none select-none flex min-h-[44px] items-center gap-1.5 rounded-xl border border-white/20 bg-[#0D1410]/90 px-3 py-2 text-xs font-medium text-[#F2EFE9] hover:border-[#D49B35] active:scale-95 transition-transform"
          >
            <DoorOpen className="h-3.5 w-3.5 text-[#D49B35]" />
            <span>Step Outside</span>
          </button>
        )}
      </div>
      )}

      {/* Owned Animal Calls Quick Switcher (does NOT consume hotbar slots) */}
      {telemetry.unlockedCalls.length > 0 && !telemetry.insideHome && !telemetry.insideShop && (
        <div className="pointer-events-auto flex max-w-full flex-wrap items-center justify-center gap-1 rounded-lg border border-white/10 bg-[#0D1410]/85 px-2 py-1">
          <Volume2 className="mr-0.5 h-3 w-3 text-[#D49B35]" />
          {telemetry.unlockedCalls.map((sp) => {
            const spec = getSpeciesCallSpec(sp);
            const active = telemetry.activeCallType === sp;
            return (
              <button
                key={sp}
                type="button"
                {...bindInstantPress(`std-call-${sp}`, () => onSelectCall(sp))}
                className={`touch-none select-none rounded px-2.5 py-1 text-[10px] font-medium transition-colors active:scale-95 ${
                  active
                    ? 'bg-[#D49B35] text-[#0D1410]'
                    : 'bg-[#17241C] text-[#9BB09F] hover:text-[#F2EFE9]'
                }`}
              >
                {spec.shortName}
              </button>
            );
          })}
        </div>
      )}

      {/* 6-Slot Hotbar (Rifle / Shotgun / Pistol / Scopes) */}
      <div className="pointer-events-auto flex items-center gap-1.5 rounded-xl border border-white/15 bg-[#0D1410]/88 p-1.5 shadow-xl">
        {telemetry.hotbar.map((item, idx) => {
          const isActive = idx === telemetry.activeHotbarSlot;
          const catBadge = getCatBadge(item);

          return (
            <button
              key={idx}
              type="button"
              {...bindInstantPress(`std-slot-${idx}`, () => onSelectSlot(idx))}
              className={`relative flex h-12 min-w-[54px] max-w-[104px] touch-none select-none flex-col justify-between rounded-lg border px-2 py-1 text-left transition-colors active:scale-95 sm:min-w-[74px] ${
                isActive
                  ? 'border-[#D49B35] bg-[#D49B35]/20 text-[#F2EFE9]'
                  : item
                    ? 'border-white/15 bg-[#142019]/90 text-[#9BB09F] hover:border-white/30 hover:text-[#F2EFE9]'
                    : 'border-white/5 bg-[#0A100D]/60 text-white/25'
              }`}
            >
              <div className="flex w-full items-center justify-between gap-1">
                <span className="font-mono-tabular text-[10px] font-semibold opacity-70">
                  {idx + 1}
                </span>
                {item?.kind === 'scope' ? (
                  <Eye className="h-3 w-3 text-[#D49B35]" />
                ) : item?.attachedScopeId ? (
                  <Crosshair className="h-3 w-3 text-[#D49B35]" />
                ) : catBadge ? (
                  <span className="text-[9px] font-semibold tracking-wider text-[#D49B35]">
                    {catBadge}
                  </span>
                ) : null}
              </div>

              <div className="truncate text-[10px] font-medium leading-tight">
                {item ? shortenName(item.name) : 'Empty'}
              </div>

              {isActive && item?.kind === 'weapon' && !isMeleeCategory(item.category) && (
                <div className="absolute -top-2 right-1 flex items-center gap-1 rounded border border-[#D49B35]/40 bg-[#0D1410] px-1 font-mono-tabular text-[9px] text-[#D49B35]">
                  {telemetry.coldBorePenaltyActive ? (
                    <span className="text-sky-300">COLD</span>
                  ) : telemetry.northernDebuffActive ? (
                    <span className="text-[#E87A64]">
                      {telemetry.activeReserveId === 'tian_shan' ? 'THIN' : 'LOCK'}
                    </span>
                  ) : null}
                  <span>{telemetry.isReloading ? '...' : `${telemetry.ammoInMag}/${telemetry.maxMag}`}</span>
                </div>
              )}
            </button>
          );
        })}
      </div>

      {/* Predator Alert Reminder when Hurt */}
      {telemetry.health < 75 && (
        <div className="flex items-center gap-1.5 rounded-lg border border-[#C84B31]/50 bg-[#0D1410]/90 px-3 py-1 text-[11px] font-medium text-[#C84B31]">
          <ShieldAlert className="h-3.5 w-3.5" />
          <span>Low Health — Sprint (Left Ctrl) or Retreat to Base Camp Fire!</span>
        </div>
      )}
    </div>
  );
};
