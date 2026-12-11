import React from 'react';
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
  ShieldAlert,
  Volume2,
  Wrench,
} from 'lucide-react';
import { getSpeciesCallSpec, isMeleeCategory } from '../engine/shopCatalog';
import { ControlScheme, HudTelemetry, SpeciesId } from '../types/game';

interface HotbarHudProps {
  telemetry: HudTelemetry;
  scheme: ControlScheme;
  onSelectSlot: (idx: number) => void;
  onPrimaryAction: () => void;
  onDropOrUnload: () => void;
  onCanoeAction: () => void;
  onSelectCall: (species: SpeciesId) => void;
  onExitHome?: () => void;
  onExitShop?: () => void;
}

export const HotbarHud: React.FC<HotbarHudProps> = ({
  telemetry,
  scheme,
  onSelectSlot,
  onPrimaryAction,
  onDropOrUnload,
  onCanoeAction,
  onSelectCall,
  onExitHome,
  onExitShop,
}) => {
  const showInteractivePrompt =
    scheme === 'touch' || (scheme === 'both' && telemetry.activeInputSource === 'touch');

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
            onClick={(e) => {
              e.currentTarget.blur();
              onPrimaryAction();
            }}
            className="pointer-events-auto flex items-center gap-2 rounded-xl border border-[#D49B35] bg-[#0D1410]/95 px-4 py-2 text-xs font-semibold text-[#F2EFE9] shadow-xl hover:bg-[#17241C] active:scale-95 transition-transform"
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
            onClick={(e) => {
              e.currentTarget.blur();
              onDropOrUnload();
            }}
            className="pointer-events-auto flex items-center gap-1.5 rounded-xl border border-white/25 bg-[#0D1410]/90 px-3.5 py-2 text-xs font-semibold text-[#F2EFE9] shadow-lg hover:border-[#D49B35] active:scale-95 transition-transform"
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
            onClick={(e) => {
              e.currentTarget.blur();
              onCanoeAction();
            }}
            className="pointer-events-auto flex items-center gap-1.5 rounded-xl border border-sky-400/50 bg-[#0D1410]/90 px-3.5 py-2 text-xs font-semibold text-sky-200 shadow-lg hover:border-sky-300 active:scale-95 transition-transform"
          >
            <Anchor className="h-3.5 w-3.5 text-sky-400" />
            <span>
              {showInteractivePrompt
                ? telemetry.canoeActionLabel
                : `[V] ${telemetry.canoeActionLabel}`}
            </span>
          </button>
        )}

        {((telemetry.insideHome && telemetry.homeInteractTarget !== 'door' && onExitHome) ||
          (telemetry.insideShop && telemetry.shopInteractTarget !== 'door' && onExitShop)) && (
          <button
            type="button"
            onClick={(e) => {
              e.currentTarget.blur();
              if (telemetry.insideShop) onExitShop?.();
              else onExitHome?.();
            }}
            className="pointer-events-auto flex items-center gap-1.5 rounded-xl border border-white/20 bg-[#0D1410]/90 px-3 py-2 text-xs font-medium text-[#F2EFE9] hover:border-[#D49B35]"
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
                onClick={(e) => {
                  e.currentTarget.blur();
                  onSelectCall(sp);
                }}
                className={`rounded px-2 py-0.5 text-[10px] font-medium transition-colors ${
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
          const catBadge =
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

          return (
            <button
              key={idx}
              type="button"
              onClick={(e) => {
                e.currentTarget.blur();
                onSelectSlot(idx);
              }}
              className={`relative flex h-12 min-w-[54px] max-w-[104px] flex-col justify-between rounded-lg border px-2 py-1 text-left transition-colors sm:min-w-[74px] ${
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
                {item
                  ? item.name
                      .replace('Timberline ', '')
                      .replace('Frontier ', '')
                      .replace('Klondike ', '')
                      .replace('Arctic ', '')
                  : 'Empty'}
              </div>

              {isActive && item?.kind === 'weapon' && !isMeleeCategory(item.category) && (
                <div className="absolute -top-2 right-1 flex items-center gap-1 rounded border border-[#D49B35]/40 bg-[#0D1410] px-1 font-mono-tabular text-[9px] text-[#D49B35]">
                  {telemetry.coldBorePenaltyActive && (
                    <span className="text-sky-300">COLD</span>
                  )}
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
