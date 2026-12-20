import React, { useEffect, useRef, useState } from 'react';
import {
  Anchor,
  Award,
  BedDouble,
  Car,
  Clock,
  Coins,
  Eye,
  Feather,
  Home,
  Package,
  Scissors,
  Sparkles,
  Swords,
  Volume2,
  X,
} from 'lucide-react';
import { getReserveDefinition } from '../engine/reserves';
import { computeDiscountedPrice } from '../engine/skills';
import {
  getCallsForReserve,
  getHouseUpgrade,
  getHouseUpgradesForReserve,
  getScopeSpec,
  getScopesForReserve,
  getSpeciesCallSpec,
  getVehiclesForReserve,
  getWeaponSpec,
  getWeaponsForReserve,
  isMeleeCategory,
  MOTOR_BOAT_RENTAL_PRICE,
  VEHICLE_CATALOG,
} from '../engine/shopCatalog';
import { DeviceLayoutInfo } from '../hooks/useDeviceLayout';
import { CampStationId, HudTelemetry, SpeciesId, VehicleSpecId } from '../types/game';

interface CampStationModalProps {
  station: CampStationId | null;
  telemetry: HudTelemetry;
  deviceLayout: DeviceLayoutInfo;
  onSelectStation: (station: CampStationId) => void;
  onSellCarcass: (id: string) => void;
  onSellAll: () => void;
  onBuyWeapon: (specId: string) => { ok: boolean; msg: string };
  onBuyScope: (specId: string) => { ok: boolean; msg: string };
  onEquipScope: (scopeUid: string, weaponUid: string) => { ok: boolean; msg: string } | void;
  onUnequipScope: (weaponUid: string) => { ok: boolean; msg: string };
  onMoveScope: (fromWeaponUid: string, toWeaponUid: string) => { ok: boolean; msg: string };
  onMoveHotbarToChest: (hotbarIdx: number) => void;
  onMoveChestToHotbar: (chestIdx: number) => void;
  onUpgradeHouse: () => { ok: boolean; msg: string };
  onStartTaxidermy: (carcassId: string) => { ok: boolean; msg: string };
  onCollectTaxidermy: (orderId: string) => { ok: boolean; msg: string };
  onPlaceMount: (carcassId: string) => { ok: boolean; msg: string };
  onTakeDownMount?: (mountId: string) => { ok: boolean; msg: string };
  onSleepUntilMorning?: () => { ok: boolean; msg: string };
  onRentMotorBoat: () => { ok: boolean; msg: string };
  onBuyOrDeployVehicle: (specId: VehicleSpecId) => { ok: boolean; msg: string };
  onBuyTraderCall: (slotIndex: 0 | 1, mode: 'coins' | 'carcass') => { ok: boolean; msg: string };
  onSelectCall: (species: SpeciesId) => void;
  onClose: () => void;
}

function formatTimer(sec: number): string {
  const s = Math.max(0, Math.floor(sec));
  return `${Math.floor(s / 60)}:${(s % 60).toString().padStart(2, '0')}`;
}

export const CampStationModal: React.FC<CampStationModalProps> = ({
  station,
  telemetry,
  deviceLayout,
  onSelectStation,
  onSellCarcass,
  onSellAll,
  onBuyWeapon,
  onBuyScope,
  onEquipScope,
  onUnequipScope,
  onMoveScope,
  onMoveHotbarToChest,
  onMoveChestToHotbar,
  onUpgradeHouse,
  onStartTaxidermy,
  onCollectTaxidermy,
  onPlaceMount,
  onTakeDownMount,
  onSleepUntilMorning,
  onRentMotorBoat,
  onBuyOrDeployVehicle,
  onBuyTraderCall,
  onSelectCall,
  onClose,
}) => {
  const [feedback, setFeedback] = useState<string | null>(null);
  const [selectedScopeWeaponUid, setSelectedScopeWeaponUid] = useState<string>('');
  const [transferTargets, setTransferTargets] = useState<Record<string, string>>({});
  const feedbackTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (feedbackTimerRef.current !== null) {
        window.clearTimeout(feedbackTimerRef.current);
      }
    };
  }, []);

  if (!station) return null;

  const isPhone = deviceLayout.isPhone;

  const reserveId = telemetry.activeReserveId;
  const isYukon = reserveId === 'glacier_basin';
  const isTianShan = reserveId === 'tian_shan';
  const reserveDef = getReserveDefinition(reserveId);
  const discountPct = telemetry.skillModifiers?.discountPct ?? 0;
  const priceOf = (base: number) => computeDiscountedPrice(base, discountPct);
  const renderPrice = (base: number, suffix?: string) => {
    const finalPrice = priceOf(base);
    const hasDiscount = discountPct > 0 && finalPrice < base;
    return (
      <span className="inline-flex items-baseline gap-1.5 font-mono-tabular">
        {hasDiscount && (
          <span className="text-[11px] font-normal text-[#9BB09F]/70 line-through">
            {base}
          </span>
        )}
        <span className="text-sm font-semibold text-[#D49B35]">
          {finalPrice} {telemetry.currencyShort}
          {suffix ? ` ${suffix}` : ''}
        </span>
        {hasDiscount && (
          <span className="text-[10px] font-semibold text-emerald-300">
            −{discountPct}%
          </span>
        )}
      </span>
    );
  };

  const BASE_CAMP_TABS: Array<{ id: CampStationId; label: string; icon: React.ReactNode }> = [
    {
      id: 'butcher',
      label: isYukon ? 'Ice-House Butcher' : isTianShan ? 'Biltong Smokehouse' : 'Butcher',
      icon: <Scissors className="h-3.5 w-3.5" />,
    },
    {
      id: 'gunsmith',
      label: isYukon ? 'Cold-Bore Foundry' : isTianShan ? 'Big-Game Armory' : 'Weaponsmith',
      icon: <Swords className="h-3.5 w-3.5" />,
    },
    {
      id: 'house',
      label: isTianShan ? 'Safari Camp & Chest' : 'Lodge & Chest',
      icon: <Package className="h-3.5 w-3.5" />,
    },
    {
      id: 'realestate',
      label: isYukon ? 'Assay & Lodges' : isTianShan ? 'Safari Estate' : 'Real Estate',
      icon: <Home className="h-3.5 w-3.5" />,
    },
    {
      id: 'taxidermist',
      label: isYukon ? 'Permafrost Studio' : isTianShan ? 'Kopje Taxidermy' : 'Taxidermist',
      icon: <Sparkles className="h-3.5 w-3.5" />,
    },
    {
      id: 'dock',
      label: isYukon ? 'Icebreaker Harbor' : isTianShan ? 'River Landing Pier' : 'Boat Dock',
      icon: <Anchor className="h-3.5 w-3.5" />,
    },
  ];

  const OUTPOST_TABS: Array<{ id: CampStationId; label: string; icon: React.ReactNode }> = [
    {
      id: 'vehicle',
      label: isYukon ? 'Tracked Fleet' : isTianShan ? 'Safari Fleet' : 'Vehicle Outfitter',
      icon: <Car className="h-3.5 w-3.5" />,
    },
    {
      id: 'trader',
      label: isYukon ? 'Kallik Calls' : isTianShan ? 'Tracker Calls' : 'Native Trapper',
      icon: <Feather className="h-3.5 w-3.5" />,
    },
  ];

  const isOutpostStation = station === 'vehicle' || station === 'trader';
  const navTabs = isOutpostStation ? OUTPOST_TABS : BASE_CAMP_TABS;

  const flashMsg = (res: { ok: boolean; msg: string }) => {
    setFeedback(res.msg);
    if (feedbackTimerRef.current !== null) {
      window.clearTimeout(feedbackTimerRef.current);
    }
    feedbackTimerRef.current = window.setTimeout(() => {
      setFeedback(null);
      feedbackTimerRef.current = null;
    }, 3400);
  };

  const freshCarcasses = telemetry.carriedCarcasses.filter((c) => !c.isMountReady);
  const readyMountsCarried = telemetry.carriedCarcasses.filter((c) => c.isMountReady);
  const reserveHouses = getHouseUpgradesForReserve(reserveId);
  const houseSpec = getHouseUpgrade(telemetry.houseLevel, reserveId);
  const nextHouse = reserveHouses.find((h) => h.level === telemetry.houseLevel + 1);
  const reserveWeapons = getWeaponsForReserve(reserveId);
  const reserveScopes = getScopesForReserve(reserveId);
  const reserveVehicles = getVehiclesForReserve(reserveId);
  const reserveCalls = getCallsForReserve(reserveId);
  const smallWaterSpec = isYukon
    ? VEHICLE_CATALOG.arctic_kayak
    : isTianShan
      ? VEHICLE_CATALOG.asian_sampan
      : VEHICLE_CATALOG.paddle_boat;
  const rentalBoatSpec = isYukon
    ? VEHICLE_CATALOG.glacier_skiff
    : isTianShan
      ? VEHICLE_CATALOG.jade_jet_boat
      : VEHICLE_CATALOG.motor_boat;

  const ownedWeapons = [
    ...telemetry.hotbar.filter((i): i is NonNullable<typeof i> => Boolean(i && i.kind === 'weapon')),
    ...telemetry.chestItems.filter((i) => i.kind === 'weapon'),
  ];
  const scopeableWeapons = ownedWeapons.filter((w) => getWeaponSpec(w.specId).supportsScope);
  const scopedWeapons = scopeableWeapons.filter((w) => Boolean(w.attachedScopeId));
  const looseScopes = [
    ...telemetry.hotbar.filter((i): i is NonNullable<typeof i> => Boolean(i && i.kind === 'scope')),
    ...telemetry.chestItems.filter((i) => i.kind === 'scope'),
  ];
  const targetWeaponUid =
    selectedScopeWeaponUid && scopeableWeapons.some((w) => w.uid === selectedScopeWeaponUid)
      ? selectedScopeWeaponUid
      : scopeableWeapons[0]?.uid ?? '';

  const renderOpticsWorkbench = () => {
    if (scopedWeapons.length === 0 && looseScopes.length === 0) return null;
    return (
      <div className="space-y-3 rounded-xl border border-[#D49B35]/30 bg-[#0D1410] p-4">
        <div>
          <div className="text-xs font-semibold tracking-wide text-[#D49B35] uppercase">
            Optics Workbench — Take Off, Move &amp; Mount Scopes
          </div>
          <p className="mt-0.5 text-[11px] text-[#9BB09F]">
            Detach scopes off any rifle or magnum, transfer/swap optics directly between firearms, or mount loose scopes.
          </p>
        </div>

        {scopedWeapons.length > 0 && (
          <div className="space-y-2">
            {scopedWeapons.map((w) => {
              const scopeName = getScopeSpec(w.attachedScopeId ?? '')?.name ?? 'Optic';
              const otherTargets = scopeableWeapons.filter((o) => o.uid !== w.uid);
              const chosenTarget =
                transferTargets[w.uid] && otherTargets.some((o) => o.uid === transferTargets[w.uid])
                  ? transferTargets[w.uid]
                  : otherTargets[0]?.uid ?? '';

              return (
                <div
                  key={w.uid}
                  className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-white/10 bg-[#17241C] px-3 py-2 text-xs"
                >
                  <div>
                    <span className="font-semibold text-[#F2EFE9]">{w.name}</span>
                    <span className="ml-2 text-[#D49B35]">· {scopeName}</span>
                  </div>
                  <div className="flex flex-wrap items-center gap-1.5">
                    {otherTargets.length > 0 && (
                      <>
                        <select
                          value={chosenTarget}
                          onChange={(e) =>
                            setTransferTargets((prev) => ({ ...prev, [w.uid]: e.target.value }))
                          }
                          className="rounded-lg border border-white/15 bg-[#0D1410] px-2 py-1 text-[11px] text-[#F2EFE9]"
                        >
                          {otherTargets.map((o) => (
                            <option key={o.uid} value={o.uid}>
                              {o.name} {o.attachedScopeId ? `(Swap: ${getScopeSpec(o.attachedScopeId)?.name})` : '(Iron Sights)'}
                            </option>
                          ))}
                        </select>
                        <button
                          type="button"
                          onClick={() => flashMsg(onMoveScope(w.uid, chosenTarget))}
                          className="rounded-lg bg-[#D49B35] px-2.5 py-1 text-[11px] font-semibold text-[#0D1410]"
                        >
                          Move Here
                        </button>
                      </>
                    )}
                    <button
                      type="button"
                      onClick={() => flashMsg(onUnequipScope(w.uid))}
                      className="rounded-lg border border-white/20 bg-white/5 px-2.5 py-1 text-[11px] font-medium text-[#F2EFE9] hover:border-[#D49B35]"
                    >
                      Take Off
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {looseScopes.length > 0 && scopeableWeapons.length > 0 && (
          <div className="border-t border-white/10 pt-2.5">
            <div className="text-[11px] font-semibold text-[#F2EFE9]">Mount Loose Optics</div>
            <div className="mt-1.5 flex flex-wrap items-center gap-2">
              <select
                value={targetWeaponUid}
                onChange={(e) => setSelectedScopeWeaponUid(e.target.value)}
                className="rounded-lg border border-white/15 bg-[#17241C] px-2.5 py-1.5 text-xs text-[#F2EFE9]"
              >
                {scopeableWeapons.map((w) => (
                  <option key={w.uid} value={w.uid}>
                    {w.name} {w.attachedScopeId ? `(${getScopeSpec(w.attachedScopeId)?.name})` : '(No Scope)'}
                  </option>
                ))}
              </select>
              {looseScopes.map((s) => (
                <button
                  key={s.uid}
                  type="button"
                  onClick={() => {
                    const res = onEquipScope(s.uid, targetWeaponUid);
                    flashMsg(res ?? { ok: true, msg: `Mounted ${s.name}!` });
                  }}
                  className="rounded-lg border border-[#D49B35]/50 bg-[#D49B35]/15 px-3 py-1.5 text-xs font-medium text-[#D49B35]"
                >
                  Mount {s.name}
                </button>
              ))}
            </div>
          </div>
        )}
      </div>
    );
  };

  return (
    <div
      className={`fixed inset-0 z-40 flex items-center justify-center bg-black/80 ${
        isPhone ? 'p-2' : 'p-3 sm:p-6'
      }`}
    >
      <div
        className={`flex w-full max-w-4xl flex-col overflow-hidden rounded-2xl border border-white/15 bg-[#111B15] text-[#F2EFE9] shadow-2xl ${
          isPhone ? 'max-h-[94dvh]' : 'max-h-[90vh]'
        }`}
      >
        {/* Top Header */}
        <div
          className={`flex flex-wrap items-center justify-between border-b border-white/10 ${
            isPhone ? 'gap-2 px-3 py-2.5' : 'gap-3 px-5 py-4'
          }`}
        >
          <div className="min-w-0">
            <div
              className={`font-medium tracking-wider text-[#D49B35] uppercase truncate ${
                isPhone ? 'text-[10px]' : 'text-xs'
              }`}
            >
              {isOutpostStation
                ? `${reserveDef.name} Field Outpost`
                : `${reserveDef.name} Base Camp`}
            </div>
            <h2
              className={`font-display font-semibold truncate ${
                isPhone ? 'text-lg' : 'text-2xl'
              }`}
            >
              {navTabs.find((t) => t.id === station)?.label}
            </h2>
          </div>

          <div className="flex items-center gap-2">
            <div
              className={`flex items-center gap-1.5 rounded-xl border border-[#D49B35]/40 bg-[#0D1410] font-semibold text-[#D49B35] ${
                isPhone ? 'px-2.5 py-1 text-xs' : 'px-3 py-1.5 text-sm'
              }`}
            >
              <Coins className={isPhone ? 'h-3.5 w-3.5' : 'h-4 w-4'} />
              <span className="font-mono-tabular">{telemetry.coins}</span>
              <span className={`font-normal text-[#9BB09F] ${isPhone ? 'text-[11px]' : 'text-xs'}`}>
                {isPhone ? telemetry.currencyShort : telemetry.currencyLabel}
              </span>
            </div>
            <button
              type="button"
              onClick={(e) => {
                e.currentTarget.blur();
                onClose();
              }}
              className={`flex items-center justify-center rounded-xl border border-white/15 bg-white/5 text-[#9BB09F] hover:text-white ${
                isPhone ? 'h-8 w-8' : 'h-10 w-10'
              }`}
              aria-label="Close Camp Station"
            >
              <X className={isPhone ? 'h-4 w-4' : 'h-5 w-5'} />
            </button>
          </div>
        </div>

        {/* Station Navigation Strip */}
        <div
          className={`flex gap-1.5 border-b border-white/10 bg-[#0D1410] ${
            isPhone
              ? 'flex-nowrap overflow-x-auto no-scrollbar px-3 py-2'
              : 'flex-wrap px-5 py-2.5'
          }`}
        >
          {navTabs.map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={(e) => {
                e.currentTarget.blur();
                onSelectStation(t.id);
              }}
              className={`flex shrink-0 items-center gap-1.5 rounded-lg font-medium transition-colors whitespace-nowrap ${
                isPhone ? 'px-2.5 py-1 text-[11px]' : 'px-3 py-1.5 text-xs'
              } ${
                station === t.id
                  ? 'bg-[#D49B35] text-[#0D1410]'
                  : 'bg-[#17241C] text-[#9BB09F] hover:text-[#F2EFE9]'
              }`}
            >
              {t.icon}
              <span>{t.label}</span>
            </button>
          ))}
        </div>

        {feedback && (
          <div className="border-b border-[#D49B35]/30 bg-[#D49B35]/15 px-4 py-1.5 text-xs font-medium text-[#F2EFE9]">
            {feedback}
          </div>
        )}

        {/* Body */}
        <div className={`flex-1 overflow-y-auto ${isPhone ? 'p-3' : 'p-5'}`}>
          {/* 1. BUTCHER TENT */}
          {station === 'butcher' && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-white/10 bg-[#17241C]/80 p-4">
                <div>
                  <h3 className="font-display text-lg font-semibold">
                    {isYukon
                      ? 'Ice-House Butcher & Frost Trough'
                      : isTianShan
                        ? 'Biltong Smokehouse & Provisions'
                        : 'Camp Butcher & Meat Locker'}
                  </h3>
                  <p className="text-xs text-[#9BB09F]">
                    Carry up to 1 Big Game (or 1 {reserveDef.watercraftName}) + 5 Small Game at once, or unload vehicles &amp; boats at camp with [G]. Watercraft cannot be sold.
                  </p>
                </div>
                {freshCarcasses.length > 0 && (
                  <button
                    type="button"
                    onClick={() => {
                      onSellAll();
                      flashMsg({
                        ok: true,
                        msg: `Sold all carried game for ${telemetry.currencyLabel}!`,
                      });
                    }}
                    className="rounded-xl bg-[#D49B35] px-4 py-2 text-xs font-semibold text-[#0D1410]"
                  >
                    Sell All (+{freshCarcasses.reduce((s, c) => s + c.sellValue, 0)}{' '}
                    {telemetry.currencyShort})
                  </button>
                )}
              </div>

              {telemetry.carryingCanoe && (
                <div className="flex items-center justify-between rounded-xl border border-sky-400/35 bg-sky-950/30 p-3.5 text-xs">
                  <div>
                    <div className="font-semibold text-sky-200">
                      {smallWaterSpec.name} (Carrying)
                    </div>
                    <div className="mt-0.5 text-[#9BB09F]">
                      Counts as your 1 Big Game carrying slot · Press [V] or [G] outside near water to launch
                    </div>
                  </div>
                  <span className="rounded-lg border border-white/15 bg-[#0D1410] px-2.5 py-1 text-[11px] font-semibold text-[#9BB09F]">
                    Not Sellable
                  </span>
                </div>
              )}

              {freshCarcasses.length === 0 ? (
                <div className="rounded-xl border border-white/10 bg-[#0D1410]/70 p-8 text-center text-sm text-[#9BB09F]">
                  You aren&apos;t carrying any fresh game right now. Hunt an animal, Field Dress it, and Carry it back here!
                </div>
              ) : (
                <div className="grid gap-3 sm:grid-cols-2">
                  {freshCarcasses.map((c) => (
                    <div
                      key={c.id}
                      className="flex items-center justify-between rounded-xl border border-white/10 bg-[#17241C] p-3.5"
                    >
                      <div>
                        <div className="font-semibold text-[#F2EFE9]">{c.speciesName}</div>
                        <div className="mt-0.5 text-xs text-[#9BB09F] capitalize">
                          {c.biome} · {c.weightKg} kg · {c.sizeClass} game
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => onSellCarcass(c.id)}
                        className="rounded-lg bg-[#D49B35] px-3 py-1.5 text-xs font-semibold text-[#0D1410]"
                      >
                        Sell +{c.sellValue} {telemetry.currencyShort}
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* 2. WEAPONSMITH / COLD-BORE FOUNDRY */}
          {station === 'gunsmith' && (
            <div className="space-y-6">
              <div
                className={`rounded-xl border p-4 text-xs ${
                  isYukon
                    ? 'border-[#7FB3D5]/40 bg-[#0D1B24]/70 text-[#E2EEF7]'
                    : isTianShan
                      ? 'border-[#3A9D6A]/45 bg-[#0D1E17]/75 text-[#E3F5EB]'
                      : 'border-[#D49B35]/35 bg-[#1C180F]/75 text-[#F2EFE9]'
                }`}
              >
                <div
                  className={`font-semibold uppercase tracking-wide ${
                    isYukon ? 'text-[#7FB3D5]' : isTianShan ? 'text-[#4ADE80]' : 'text-[#D49B35]'
                  }`}
                >
                  {isYukon
                    ? 'Subzero Cold-Bore Ballistics Notice'
                    : isTianShan
                      ? 'Thin-Air Highland Ballistics Notice'
                      : 'Native Reserve Ballistics Notice'}
                </div>
                <p className="mt-1 text-[#9BB09F]">
                  {isYukon
                    ? `Non-native firearms suffer -38% damage, +45% reload delay, wider spread, and failed vital hits in Yukon Divide. Forge Cold-Bore Yukon firearms below with Yukon Nuggets (${telemetry.currencyShort}) for vital penetration.`
                    : isTianShan
                      ? `Non-native firearms suffer -60% damage, +45% reload delay, wider dispersion, and failed vital hits here. Outfit native Safari Armory weapons below with Silk Shillings (${telemetry.currencyShort}) for clean vital penetration.`
                      : `Non-native firearms from Yukon or Tian Shan suffer -38% damage, +45% reload delay, and failed vital hits in Timberline Reserve. Use native Timberline guns (${telemetry.currencyShort}) for clean vital shots.`}
                </p>
              </div>

              <div>
                <h3 className="font-display text-lg font-semibold">
                  Close-Range Blades — Knives, Daggers &amp; Sabers
                </h3>
                <p className="text-xs text-[#9BB09F]">
                  Built for desperate close quarters when predators rush inside gun range without drawing extra noise.
                </p>
                <div className="mt-3 grid gap-3 sm:grid-cols-2">
                  {reserveWeapons
                    .filter((w) => w.price > 0 && isMeleeCategory(w.category))
                    .map((w) => (
                      <div
                        key={w.id}
                        className="flex flex-col justify-between rounded-xl border border-[#D49B35]/25 bg-[#17241C] p-3.5"
                      >
                        <div>
                          <div className="flex items-center justify-between">
                            <span className="font-semibold text-[#F2EFE9]">{w.name}</span>
                            <span className="rounded bg-[#0D1410] px-2 py-0.5 text-[10px] font-semibold uppercase text-[#D49B35]">
                              {w.category} · T{w.tier}
                            </span>
                          </div>
                          <p className="mt-1 text-xs text-[#9BB09F]">{w.desc}</p>
                          <div className="mt-2 flex flex-wrap gap-2 font-mono-tabular text-[11px] text-[#F2EFE9]/80">
                            <span>DMG {w.damage}</span>
                            <span>· Reach {w.maxRange.toFixed(1)}m</span>
                            <span>· Swing {w.reloadSec.toFixed(2)}s</span>
                          </div>
                        </div>
                        <div className="mt-3 flex items-center justify-between border-t border-white/10 pt-2.5">
                          {renderPrice(w.price)}
                          <button
                            type="button"
                            onClick={() => flashMsg(onBuyWeapon(w.id))}
                            disabled={telemetry.coins < priceOf(w.price)}
                            className="rounded-lg bg-[#D49B35] px-3.5 py-1.5 text-xs font-semibold text-[#0D1410] disabled:opacity-40"
                          >
                            Purchase
                          </button>
                        </div>
                      </div>
                    ))}
                </div>
              </div>

              <div>
                <h3 className="font-display text-lg font-semibold">
                  {isYukon
                    ? 'Cold-Bore Arctic Firearms — Rifles, Shotguns & Sidearms'
                    : isTianShan
                      ? 'Savanna Big-Game Firearms — Rifles, Shotguns & Sidearms'
                      : 'Firearms — Rifles, Shotguns & Sidearms'}
                </h3>
                <p className="text-xs text-[#9BB09F]">
                  Higher-priced rifles deliver heavier kinetic stopping power. Shotguns fire multi-pellet spreads for waterfowl, grouse/birds &amp; rushing predators.
                </p>
                <div className="mt-3 grid gap-3 sm:grid-cols-2">
                  {reserveWeapons
                    .filter((w) => w.price > 0 && !isMeleeCategory(w.category))
                    .map((w) => (
                      <div
                        key={w.id}
                        className="flex flex-col justify-between rounded-xl border border-white/10 bg-[#17241C] p-3.5"
                      >
                        <div>
                          <div className="flex items-center justify-between">
                            <span className="font-semibold text-[#F2EFE9]">{w.name}</span>
                            <span className="rounded bg-[#0D1410] px-2 py-0.5 text-[10px] font-semibold uppercase text-[#D49B35]">
                              {w.category} · T{w.tier}
                            </span>
                          </div>
                          <p className="mt-1 text-xs text-[#9BB09F]">{w.desc}</p>
                          <div className="mt-2 flex flex-wrap gap-2 font-mono-tabular text-[11px] text-[#F2EFE9]/80">
                            <span>
                              DMG {w.damage}
                              {w.pellets > 1 ? `×${w.pellets}` : ''}
                            </span>
                            <span>· Range {w.maxRange}m</span>
                            <span>· Mag {w.magSize}</span>
                          </div>
                        </div>
                        <div className="mt-3 flex items-center justify-between border-t border-white/10 pt-2.5">
                          {renderPrice(w.price)}
                          <button
                            type="button"
                            onClick={() => flashMsg(onBuyWeapon(w.id))}
                            disabled={telemetry.coins < priceOf(w.price)}
                            className="rounded-lg bg-[#D49B35] px-3.5 py-1.5 text-xs font-semibold text-[#0D1410] disabled:opacity-40"
                          >
                            Purchase
                          </button>
                        </div>
                      </div>
                    ))}
                </div>
              </div>

              <div>
                <h3 className="font-display text-lg font-semibold">
                  {isYukon
                    ? 'Nitrogen-Purged Cryo Optics'
                    : isTianShan
                      ? 'Jade-Coated Highland Optics'
                      : 'Precision Optical Scopes'}
                </h3>
                <p className="text-xs text-[#9BB09F]">
                  Buy an optical scope for clear long-range magnification &amp; mil-dot wind holdover!
                </p>
                <div className="mt-3 grid gap-3 sm:grid-cols-3">
                  {reserveScopes.map((sc) => (
                    <div
                      key={sc.id}
                      className="flex flex-col justify-between rounded-xl border border-white/10 bg-[#17241C] p-3.5"
                    >
                      <div>
                        <div className="flex items-center gap-1.5 font-semibold text-[#F2EFE9]">
                          <Eye className="h-4 w-4 text-[#D49B35]" />
                          <span>{sc.name}</span>
                        </div>
                        <p className="mt-1 text-xs text-[#9BB09F]">{sc.desc}</p>
                        <div className="mt-2 font-mono-tabular text-[11px] text-[#D49B35]">
                          Zooms: {sc.zoomLevels.map((z) => `${z}x`).join(' / ')}
                        </div>
                      </div>
                      <div className="mt-3 flex items-center justify-between border-t border-white/10 pt-2.5">
                        {renderPrice(sc.price)}
                        <button
                          type="button"
                          onClick={() => flashMsg(onBuyScope(sc.id))}
                          disabled={telemetry.coins < priceOf(sc.price)}
                          className="rounded-lg bg-[#D49B35] px-3 py-1.5 text-xs font-semibold text-[#0D1410] disabled:opacity-40"
                        >
                          Buy &amp; Fit
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {renderOpticsWorkbench()}
            </div>
          )}

          {/* 3. HOUSE, 12-SLOT STASH CHEST & TROPHY MOUNT PLACEMENT */}
          {station === 'house' && (
            <div className="space-y-5">
              <div className="rounded-xl border border-white/10 bg-[#17241C] p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h3 className="font-display text-lg font-semibold">
                      {houseSpec.name} (Level {telemetry.houseLevel})
                    </h3>
                    <p className="text-xs text-[#9BB09F]">
                      Small Wall Plaques: <strong className="text-[#F2EFE9]">{telemetry.smallMountsCount}/{telemetry.smallMountsMax}</strong> · Floor Trophy Pedestals: <strong className="text-[#F2EFE9]">{telemetry.bigMountsCount}/{telemetry.bigMountsMax}</strong>
                    </p>
                  </div>
                  {onSleepUntilMorning && (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.currentTarget.blur();
                        flashMsg(onSleepUntilMorning());
                      }}
                      disabled={!telemetry.canSleep}
                      className="flex items-center gap-1.5 rounded-lg bg-[#D49B35] px-3 py-1.5 text-xs font-semibold text-[#0D1410] disabled:opacity-40"
                    >
                      <BedDouble className="h-3.5 w-3.5" />
                      <span>{telemetry.canSleep ? 'Sleep Until Dawn' : 'Bed (Dusk/Night Only)'}</span>
                    </button>
                  )}
                </div>

                {(houseSpec.stationTitle || houseSpec.perkTitle) && (
                  <div className="mt-3 grid gap-2 border-t border-white/10 pt-3 sm:grid-cols-2">
                    {houseSpec.stationTitle && (
                      <div className="rounded-lg border border-white/10 bg-[#0D1410]/70 px-3 py-2 text-xs">
                        <div className="font-semibold text-[#D49B35]">
                          {houseSpec.stationTitle}
                        </div>
                        <div className="mt-0.5 text-[11px] text-[#9BB09F]">
                          {telemetry.houseLevel >= 4
                            ? `Paying ${telemetry.dailyEstateRate} ${telemetry.currencyShort}/day · ${telemetry.unclaimedEstateCoins} ${telemetry.currencyShort} ready at your Estate Ledger`
                            : houseSpec.stationDesc}
                        </div>
                      </div>
                    )}
                    {houseSpec.perkTitle && (
                      <div className="rounded-lg border border-white/10 bg-[#0D1410]/70 px-3 py-2 text-xs">
                        <div className="font-semibold text-emerald-300">
                          {houseSpec.perkTitle}
                        </div>
                        <div className="mt-0.5 font-mono-tabular text-[11px] text-[#9BB09F]">
                          {telemetry.restedRemainingSec > 0
                            ? `Active (${formatTimer(telemetry.restedRemainingSec)}) · +${telemetry.restedSpeedBonusPct}% Sprint · -${telemetry.restedSwayReductionPct}% Sway`
                            : houseSpec.perkDesc}
                        </div>
                      </div>
                    )}
                  </div>
                )}

                <div className="mt-3 border-t border-white/10 pt-3">
                  <div className="text-xs font-semibold tracking-wide text-[#D49B35] uppercase">
                    Trophy Wall Plaques &amp; Floor Pedestals
                  </div>
                  {readyMountsCarried.length > 0 ? (
                    <div className="mt-2 flex flex-wrap gap-2">
                      {readyMountsCarried.map((m) => (
                        <button
                          key={m.id}
                          type="button"
                          onClick={() => flashMsg(onPlaceMount(m.id))}
                          className="flex items-center gap-1.5 rounded-lg bg-[#D49B35] px-3 py-1.5 text-xs font-semibold text-[#0D1410]"
                        >
                          <Award className="h-3.5 w-3.5" />
                          <span>Place {m.speciesName} ({m.sizeClass === 'small' ? 'Wall Plaque' : 'Floor Pedestal'})</span>
                        </button>
                      ))}
                    </div>
                  ) : (
                    <p className="mt-1 text-[11px] text-[#9BB09F]">
                      Commission a trophy at the Taxidermist Tent outside, collect it, then place it on your empty plaques or floor pedestals below.
                    </p>
                  )}

                  <div className="mt-3 grid gap-2 sm:grid-cols-2">
                    <div className="rounded-lg border border-white/10 bg-[#0D1410]/70 p-2.5">
                      <div className="text-[11px] font-semibold text-[#9BB09F] uppercase">
                        Wall Plaques ({telemetry.smallMountsCount}/{telemetry.smallMountsMax})
                      </div>
                      <div className="mt-1.5 space-y-1">
                        {Array.from({ length: telemetry.smallMountsMax }).map((_, i) => {
                          const mounted = telemetry.placedMounts.filter((m) => m.sizeClass === 'small')[i];
                          return (
                            <div
                              key={`plaque_${i}`}
                              className="flex items-center justify-between rounded border border-white/10 bg-[#17241C] px-2.5 py-1 text-xs"
                            >
                              <span className={mounted ? 'font-medium text-[#F2EFE9]' : 'text-[#9BB09F]/70'}>
                                {mounted ? mounted.speciesName : `Wall Plaque #${i + 1} — Empty`}
                              </span>
                              {mounted && onTakeDownMount && (
                                <button
                                  type="button"
                                  onClick={() => flashMsg(onTakeDownMount(mounted.id))}
                                  className="rounded border border-white/15 px-2 py-0.5 text-[10px] text-[#9BB09F] hover:text-white"
                                >
                                  Remove
                                </button>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    </div>

                    <div className="rounded-lg border border-white/10 bg-[#0D1410]/70 p-2.5">
                      <div className="text-[11px] font-semibold text-[#9BB09F] uppercase">
                        Floor Trophy Pedestals ({telemetry.bigMountsCount}/{telemetry.bigMountsMax})
                      </div>
                      <div className="mt-1.5 space-y-1">
                        {Array.from({ length: telemetry.bigMountsMax }).map((_, i) => {
                          const mounted = telemetry.placedMounts.filter((m) => m.sizeClass === 'big')[i];
                          return (
                            <div
                              key={`pedestal_${i}`}
                              className="flex items-center justify-between rounded border border-white/10 bg-[#17241C] px-2.5 py-1 text-xs"
                            >
                              <span className={mounted ? 'font-medium text-[#F2EFE9]' : 'text-[#9BB09F]/70'}>
                                {mounted ? mounted.speciesName : `Floor Pedestal #${i + 1} — Empty`}
                              </span>
                              {mounted && onTakeDownMount && (
                                <button
                                  type="button"
                                  onClick={() => flashMsg(onTakeDownMount(mounted.id))}
                                  className="rounded border border-white/15 px-2 py-0.5 text-[10px] text-[#9BB09F] hover:text-white"
                                >
                                  Remove
                                </button>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {renderOpticsWorkbench()}

              <div className="grid gap-4 md:grid-cols-2">
                <div className="rounded-xl border border-white/10 bg-[#0D1410]/80 p-4">
                  <div className="text-xs font-semibold tracking-wide text-[#D49B35] uppercase">
                    Active Hotbar (6 Slots)
                  </div>
                  <div className="mt-2.5 space-y-1.5">
                    {telemetry.hotbar.map((item, idx) => (
                      <div
                        key={idx}
                        className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-white/10 bg-[#17241C] px-3 py-2 text-xs"
                      >
                        <div>
                          <span className="mr-2 font-mono-tabular text-[#9BB09F]">[{idx + 1}]</span>
                          <span className="font-medium text-[#F2EFE9]">
                            {item ? item.name : 'Empty Slot'}
                          </span>
                          {item?.attachedScopeId && (
                            <span className="ml-2 text-[10px] text-[#D49B35]">
                              + {getScopeSpec(item.attachedScopeId)?.name}
                            </span>
                          )}
                        </div>
                        {item && (
                          <button
                            type="button"
                            onClick={() => onMoveHotbarToChest(idx)}
                            className="rounded border border-white/15 px-2 py-0.5 text-[11px] text-[#9BB09F] hover:text-white"
                          >
                            Store →
                          </button>
                        )}
                      </div>
                    ))}
                  </div>
                </div>

                <div className="rounded-xl border border-white/10 bg-[#0D1410]/80 p-4">
                  <div className="text-xs font-semibold tracking-wide text-[#9BB09F] uppercase">
                    Lodge Stash Chest ({telemetry.chestItems.length}/12 Items)
                  </div>
                  {telemetry.chestItems.length === 0 ? (
                    <div className="mt-4 text-xs text-[#9BB09F]/70">
                      Chest is empty. Store extra rifles, shotguns, pistols, blades, or scopes here (up to 12 items).
                    </div>
                  ) : (
                    <div className="mt-2.5 space-y-1.5">
                      {telemetry.chestItems.map((item, idx) => (
                        <div
                          key={item.uid}
                          className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-white/10 bg-[#17241C] px-3 py-2 text-xs"
                        >
                          <div>
                            <span className="font-medium text-[#F2EFE9]">{item.name}</span>
                            {item.attachedScopeId && (
                              <span className="ml-2 text-[10px] text-[#D49B35]">
                                + {getScopeSpec(item.attachedScopeId)?.name}
                              </span>
                            )}
                          </div>
                          <button
                            type="button"
                            onClick={() => onMoveChestToHotbar(idx)}
                            className="rounded bg-[#D49B35] px-2.5 py-0.5 text-[11px] font-semibold text-[#0D1410]"
                          >
                            ← Equip
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* 4. REAL ESTATE OFFICE */}
          {station === 'realestate' && (
            <div className="space-y-4">
              <p className="text-xs text-[#9BB09F]">
                Invest {telemetry.currencyLabel} to upgrade your {reserveDef.name} home from {reserveHouses[0].name} all the way to {reserveHouses[reserveHouses.length - 1].name} with space for 18 mounts!
              </p>
              <div className="grid gap-3 sm:grid-cols-2">
                {reserveHouses.map((u) => {
                  const owned = telemetry.houseLevel >= u.level;
                  const isNext = nextHouse?.level === u.level;
                  return (
                    <div
                      key={u.level}
                      className={`flex flex-col justify-between rounded-xl border p-4 ${
                        owned
                          ? 'border-[#D49B35]/60 bg-[#D49B35]/10'
                          : 'border-white/10 bg-[#17241C]'
                      }`}
                    >
                      <div>
                        <div className="flex items-center justify-between text-xs">
                          <span className="font-semibold text-[#D49B35]">Tier {u.level}</span>
                          <span className="font-mono-tabular text-[#9BB09F]">
                            {u.smallMountsMax} Plaques · {u.bigMountsMax} Floor
                          </span>
                        </div>
                        <h4 className="mt-1 font-display text-lg font-semibold text-[#F2EFE9]">
                          {u.name}
                        </h4>
                        <p className="mt-1 text-xs text-[#9BB09F]">{u.desc}</p>
                        {(u.stationTitle || u.perkTitle) && (
                          <div className="mt-2.5 space-y-1.5 border-t border-white/10 pt-2.5 text-[11px]">
                            {u.stationTitle && (
                              <div className="rounded-lg border border-white/10 bg-[#0D1410]/70 px-2.5 py-1.5">
                                <span className="font-semibold text-[#D49B35]">
                                  Station · {u.stationTitle}:
                                </span>{' '}
                                <span className="text-[#9BB09F]">{u.stationDesc}</span>
                              </div>
                            )}
                            {u.perkTitle && (
                              <div className="rounded-lg border border-white/10 bg-[#0D1410]/70 px-2.5 py-1.5">
                                <span className="font-semibold text-emerald-300">
                                  Perk · {u.perkTitle}:
                                </span>{' '}
                                <span className="text-[#9BB09F]">{u.perkDesc}</span>
                              </div>
                            )}
                          </div>
                        )}
                      </div>
                      <div className="mt-3 flex items-center justify-between border-t border-white/10 pt-2.5">
                        {u.price === 0 ? (
                          <span className="font-mono-tabular text-sm font-semibold text-[#D49B35]">
                            Starter
                          </span>
                        ) : (
                          renderPrice(u.price)
                        )}
                        {owned ? (
                          <span className="text-xs font-semibold text-emerald-400">Built</span>
                        ) : isNext ? (
                          <button
                            type="button"
                            onClick={() => flashMsg(onUpgradeHouse())}
                            disabled={telemetry.coins < priceOf(u.price)}
                            className="rounded-lg bg-[#D49B35] px-3.5 py-1.5 text-xs font-semibold text-[#0D1410] disabled:opacity-40"
                          >
                            Build Upgrade
                          </button>
                        ) : (
                          <span className="text-xs text-[#9BB09F]/60">Unlock Tier {u.level - 1} first</span>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* 5. TAXIDERMIST WORKSHOP */}
          {station === 'taxidermist' && (
            <div className="space-y-5">
              <div className="rounded-xl border border-white/10 bg-[#17241C]/80 p-4">
                <h3 className="font-display text-lg font-semibold">
                  {isYukon
                    ? 'Permafrost Preservation Studio'
                    : isTianShan
                      ? 'Kopje Trophy & Curing Rondavel'
                      : 'Taxidermy Studio'}
                </h3>
                <p className="text-xs text-[#9BB09F]">
                  Pay {telemetry.currencyLabel} to turn any carried animal into a permanent trophy mount! After mounting, pick it up and carry it back to your Lodge.
                </p>
              </div>

              {telemetry.taxidermyOrders.length > 0 && (
                <div className="space-y-2">
                  <div className="text-xs font-semibold text-[#D49B35] uppercase">Workshop Queue</div>
                  <div className="grid gap-2.5 sm:grid-cols-2">
                    {telemetry.taxidermyOrders.map((ord) => (
                      <div
                        key={ord.id}
                        className="flex items-center justify-between rounded-xl border border-[#D49B35]/35 bg-[#17241C] p-3.5"
                      >
                        <div>
                          <div className="font-semibold text-[#F2EFE9]">{ord.carcass.speciesName}</div>
                          <div className="text-xs text-[#9BB09F]">
                            {ord.remainingSec <= 0
                              ? 'Ready to carry to House!'
                              : `Mounting... ${Math.ceil(ord.remainingSec)}s left`}
                          </div>
                        </div>
                        {ord.remainingSec <= 0 && (
                          <button
                            type="button"
                            onClick={() => flashMsg(onCollectTaxidermy(ord.id))}
                            className="rounded-lg bg-[#D49B35] px-3 py-1.5 text-xs font-semibold text-[#0D1410]"
                          >
                            Carry Mount
                          </button>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              )}

              <div className="space-y-2">
                <div className="text-xs font-semibold text-[#9BB09F] uppercase">Commission New Mount</div>
                {freshCarcasses.length === 0 ? (
                  <div className="rounded-xl border border-white/10 bg-[#0D1410]/70 p-6 text-center text-xs text-[#9BB09F]">
                    Carry a fresh carcass from the field here to commission a taxidermy mount.
                  </div>
                ) : (
                  <div className="grid gap-2.5 sm:grid-cols-2">
                    {freshCarcasses.map((c) => (
                      <div
                        key={c.id}
                        className="flex items-center justify-between rounded-xl border border-white/10 bg-[#17241C] p-3.5"
                      >
                        <div>
                          <div className="font-semibold text-[#F2EFE9]">{c.speciesName}</div>
                          <div className="text-xs text-[#9BB09F]">
                            {c.sizeClass === 'small' ? 'Small Wall Plaque' : 'Large Floor Pedestal'} · {c.weightKg} kg
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => flashMsg(onStartTaxidermy(c.id))}
                          disabled={telemetry.coins < priceOf(c.taxidermyCost)}
                          className="rounded-lg bg-[#D49B35] px-3 py-1.5 text-xs font-semibold text-[#0D1410] disabled:opacity-40"
                        >
                          Mount ({priceOf(c.taxidermyCost)} {telemetry.currencyShort})
                          {discountPct > 0 && priceOf(c.taxidermyCost) < c.taxidermyCost
                            ? ` −${discountPct}%`
                            : ''}
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* 6. CENTER ISLAND EAST BOAT DOCK / ICEBREAKER HARBOR */}
          {station === 'dock' && (
            <div className="space-y-4">
              <div className="rounded-xl border border-white/10 bg-[#17241C]/80 p-4">
                <h3 className="font-display text-lg font-semibold">
                  {isYukon
                    ? 'Glacial Icebreaker Harbor'
                    : isTianShan
                      ? 'Bamboo Groves River Pier'
                      : 'Timberline Peninsula Harbor Dock'}
                </h3>
                <p className="text-xs text-[#9BB09F]">
                  You cannot drive or board vessels while holding animals in your hands — walk beside any moored vessel with [F] to load cargo first, then board!
                </p>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div className="flex flex-col justify-between rounded-xl border border-emerald-500/30 bg-[#17241C] p-4">
                  <div>
                    <div className="flex items-center justify-between">
                      <span className="font-display text-lg font-semibold text-[#F2EFE9]">
                        2× {smallWaterSpec.name}
                      </span>
                      <span className="rounded bg-emerald-500/20 px-2 py-0.5 text-[10px] font-semibold text-emerald-300">
                        FREE AT DOCK
                      </span>
                    </div>
                    <p className="mt-1.5 text-xs text-[#9BB09F]">{smallWaterSpec.desc}</p>
                    <div className="mt-3 font-mono-tabular text-xs text-[#D49B35]">
                      Speed: {Math.round(smallWaterSpec.speedMs * 3.6)} km/h · Cap:{' '}
                      {smallWaterSpec.bigCap} Big / {smallWaterSpec.smallCap} Tiny
                    </div>
                  </div>
                  <div className="mt-4 border-t border-white/10 pt-3 text-xs text-emerald-300">
                    Moored on both sides of the East Pier — walk up and press [F] to load or paddle!
                  </div>
                </div>

                <div className="flex flex-col justify-between rounded-xl border border-[#D49B35]/40 bg-[#17241C] p-4">
                  <div>
                    <div className="flex items-center justify-between">
                      <span className="font-display text-lg font-semibold text-[#F2EFE9]">
                        {rentalBoatSpec.name}
                      </span>
                      <span className="rounded bg-[#D49B35]/20 px-2 py-0.5 text-[10px] font-semibold text-[#D49B35]">
                        1-TRIP RENTAL
                      </span>
                    </div>
                    <p className="mt-1.5 text-xs text-[#9BB09F]">{rentalBoatSpec.desc}</p>
                    <div className="mt-3 font-mono-tabular text-xs text-[#D49B35]">
                      Speed: {Math.round(rentalBoatSpec.speedMs * 3.6)} km/h · Cap:{' '}
                      {rentalBoatSpec.bigCap} Big / {rentalBoatSpec.smallCap} Tiny
                    </div>
                  </div>

                  <div className="mt-4 flex items-center justify-between border-t border-white/10 pt-3">
                    {renderPrice(MOTOR_BOAT_RENTAL_PRICE, '/ Trip')}
                    {telemetry.motorBoatRented ? (
                      <span className="text-xs font-semibold text-emerald-400">
                        Rented &amp; Moored at Pier End!
                      </span>
                    ) : (
                      <button
                        type="button"
                        onClick={() => flashMsg(onRentMotorBoat())}
                        disabled={telemetry.coins < priceOf(MOTOR_BOAT_RENTAL_PRICE)}
                        className="rounded-lg bg-[#D49B35] px-4 py-1.5 text-xs font-semibold text-[#0D1410] disabled:opacity-40"
                      >
                        Rent {rentalBoatSpec.shortName} ({priceOf(MOTOR_BOAT_RENTAL_PRICE)}{' '}
                        {telemetry.currencyShort})
                      </button>
                    )}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* 7. BIOME OUTPOST VEHICLE OUTFITTER */}
          {station === 'vehicle' && (
            <div className="space-y-4">
              <div className="rounded-xl border border-white/10 bg-[#17241C]/80 p-4">
                <h3 className="font-display text-lg font-semibold">
                  {isYukon
                    ? 'Yukon Subarctic Tracked Fleet'
                    : isTianShan
                      ? 'African Safari Overland Fleet'
                      : 'Backcountry Land Vehicles'}
                </h3>
                <p className="text-xs text-[#9BB09F]">
                  Single-time purchase in {reserveDef.name}! Every vehicle carries a free {reserveDef.watercraftName} mounted on its rack — take it off with [V] and drop it in water with [G]/[V] to ferry heavy loads back to Base Camp.
                </p>
              </div>

              <div className="grid gap-3 sm:grid-cols-3">
                {reserveVehicles.map((v) => {
                  const owned = telemetry.ownedLandVehicles.includes(v.id);
                  return (
                    <div
                      key={v.id}
                      className={`flex flex-col justify-between rounded-xl border p-4 ${
                        owned
                          ? 'border-[#D49B35]/55 bg-[#D49B35]/10'
                          : 'border-white/10 bg-[#17241C]'
                      }`}
                    >
                      <div>
                        <div className="flex items-center justify-between">
                          <span className="font-display text-lg font-semibold text-[#F2EFE9]">
                            {v.name}
                          </span>
                        </div>
                        <p className="mt-1.5 text-xs text-[#9BB09F]">{v.desc}</p>
                        <div className="mt-3 space-y-1 font-mono-tabular text-[11px] text-[#D49B35]">
                          {v.kind === 'amphibious' ? (
                            <>
                              <div>
                                Land: {Math.round(v.speedMs * 3.6)} km/h · Water:{' '}
                                {Math.round((v.waterSpeedMs ?? v.speedMs) * 3.6)} km/h
                              </div>
                              <div>
                                Cargo Cap: {v.bigCap} Big / {v.smallCap} Tiny
                              </div>
                              <div className="text-sky-300">
                                Transform Land ↔ Boat (Key T / Button)
                              </div>
                            </>
                          ) : (
                            <>
                              <div>Top Speed: {Math.round(v.speedMs * 3.6)} km/h</div>
                              <div>
                                Cargo Cap: {v.bigCap} Big / {v.smallCap} Tiny
                              </div>
                              <div className="text-emerald-300">
                                + Free {reserveDef.watercraftName}
                              </div>
                            </>
                          )}
                        </div>
                      </div>

                      <div className="mt-4 flex items-center justify-between border-t border-white/10 pt-3">
                        {owned ? (
                          <span className="font-mono-tabular text-sm font-semibold text-[#D49B35]">
                            Owned
                          </span>
                        ) : (
                          renderPrice(v.priceCoins)
                        )}
                        <button
                          type="button"
                          onClick={() => flashMsg(onBuyOrDeployVehicle(v.id))}
                          disabled={!owned && telemetry.coins < priceOf(v.priceCoins)}
                          className="rounded-lg bg-[#D49B35] px-3.5 py-1.5 text-xs font-semibold text-[#0D1410] disabled:opacity-40"
                        >
                          {owned ? 'Deploy Outside' : 'Buy Once'}
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* 8. TRAPPER / NORTHERN CALL TRADING POST */}
          {station === 'trader' && (
            <div className="space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-white/10 bg-[#17241C]/80 p-4">
                <div>
                  <h3 className="font-display text-lg font-semibold">
                    {isYukon
                      ? 'Kallik Stone — Yukon Species Call Lodge'
                      : isTianShan
                        ? 'Zuberi Moyo — Bamboo Tracker Calls'
                        : 'Native Trapper Call Trading Post'}
                  </h3>
                  <p className="text-xs text-[#9BB09F]">
                    You begin with 0 animal calls in this reserve. Buy either of these 2 rotating calls using {telemetry.currencyLabel} or by bartering the requested animal carcass!
                  </p>
                </div>
                <div className="flex items-center gap-1.5 rounded-lg border border-[#D49B35]/40 bg-[#0D1410] px-3 py-1.5 font-mono-tabular text-xs text-[#D49B35]">
                  <Clock className="h-3.5 w-3.5" />
                  <span>Resets in {formatTimer(telemetry.traderRefreshSec)}</span>
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                {telemetry.traderOffers.map((offer) => {
                  const alreadyOwned =
                    offer.purchased || telemetry.unlockedCalls.includes(offer.callSpecies);
                  return (
                    <div
                      key={offer.slotIndex}
                      className={`flex flex-col justify-between rounded-xl border p-4 ${
                        alreadyOwned
                          ? 'border-emerald-500/40 bg-emerald-500/10'
                          : 'border-[#D49B35]/35 bg-[#17241C]'
                      }`}
                    >
                      <div>
                        <div className="flex items-center justify-between text-xs">
                          <span className="font-semibold uppercase text-[#D49B35]">
                            Trade Slot {offer.slotIndex + 1} · {offer.shortName}
                          </span>
                          {alreadyOwned && (
                            <span className="font-semibold text-emerald-400">Owned</span>
                          )}
                        </div>
                        <h4 className="mt-1 font-display text-xl font-semibold text-[#F2EFE9]">
                          {offer.callName}
                        </h4>
                        <p className="mt-1 text-xs text-[#9BB09F]">{offer.desc}</p>
                      </div>

                      {!alreadyOwned && (
                        <div className="mt-4 grid grid-cols-2 gap-2 border-t border-white/10 pt-3">
                          <button
                            type="button"
                            onClick={() => flashMsg(onBuyTraderCall(offer.slotIndex, 'coins'))}
                            disabled={telemetry.coins < priceOf(offer.priceCoins)}
                            className="rounded-lg bg-[#D49B35] px-3 py-2 text-xs font-semibold text-[#0D1410] disabled:opacity-40"
                          >
                            Buy ({priceOf(offer.priceCoins)} {telemetry.currencyShort})
                            {discountPct > 0 && priceOf(offer.priceCoins) < offer.priceCoins
                              ? ` −${discountPct}%`
                              : ''}
                          </button>
                          <button
                            type="button"
                            onClick={() => flashMsg(onBuyTraderCall(offer.slotIndex, 'carcass'))}
                            className="rounded-lg border border-[#D49B35]/60 bg-[#D49B35]/15 px-3 py-2 text-xs font-semibold text-[#F2EFE9] hover:bg-[#D49B35]/25"
                          >
                            Trade {offer.barterLabel}
                          </button>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>

              {/* Owned Calls Switcher */}
              <div className="rounded-xl border border-white/10 bg-[#0D1410]/80 p-4">
                <div className="flex items-center justify-between">
                  <div className="text-xs font-semibold tracking-wide text-[#9BB09F] uppercase">
                    Your Unlocked Calls ({telemetry.unlockedCalls.length}/{reserveCalls.length})
                  </div>
                  <div className="text-[11px] text-[#9BB09F]">
                    Calls stay permanently available via [Q] / [Z]
                  </div>
                </div>
                {telemetry.unlockedCalls.length === 0 ? (
                  <div className="mt-3 text-xs text-[#9BB09F]/75">
                    0 calls owned so far — purchase calls above to lure specific species toward you!
                  </div>
                ) : (
                  <div className="mt-3 flex flex-wrap gap-2">
                    {telemetry.unlockedCalls.map((sp) => {
                      const spec = getSpeciesCallSpec(sp);
                      const isActive = telemetry.activeCallType === sp;
                      return (
                        <button
                          key={sp}
                          type="button"
                          onClick={(e) => {
                            e.currentTarget.blur();
                            onSelectCall(sp);
                            flashMsg({ ok: true, msg: `Equipped ${spec.name}` });
                          }}
                          className={`flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-medium ${
                            isActive
                              ? 'border-[#D49B35] bg-[#D49B35] text-[#0D1410]'
                              : 'border-white/15 bg-[#17241C] text-[#F2EFE9] hover:border-[#D49B35]/50'
                          }`}
                        >
                          <Volume2 className="h-3.5 w-3.5" />
                          <span>{spec.shortName}</span>
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
