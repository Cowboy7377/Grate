import React, { useEffect, useRef, useState } from 'react';
import {
  Award,
  Coins,
  Compass,
  Crosshair,
  Eye,
  RefreshCw,
  Wrench,
  X,
} from 'lucide-react';
import {
  computeEstateDailyRate,
  getScopeSpec,
  getWeaponSpec,
  isMeleeCategory,
} from '../engine/shopCatalog';
import { DeviceLayoutInfo } from '../hooks/useDeviceLayout';
import {
  HomeFeatureModalKind,
  HudTelemetry,
  WildlifeTrackerSnapshot,
} from '../types/game';

interface HomeFeatureModalProps {
  kind: HomeFeatureModalKind | null;
  telemetry: HudTelemetry;
  wildlifeSnapshot: WildlifeTrackerSnapshot | null;
  deviceLayout: DeviceLayoutInfo;
  onRefillAllAmmo: () => { ok: boolean; msg: string };
  onEquipScope: (scopeUid: string, weaponUid: string) => { ok: boolean; msg: string };
  onUnequipScope: (weaponUid: string) => { ok: boolean; msg: string };
  onMoveScope: (fromWeaponUid: string, toWeaponUid: string) => { ok: boolean; msg: string };
  onClaimEstateDividend: () => { ok: boolean; msg: string };
  onRefreshTracker: () => void;
  onClose: () => void;
}

const COMPASS_POINTS = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'];

function bearingToCardinal(deg: number): string {
  const idx = Math.round(((deg % 360) / 45)) % 8;
  return COMPASS_POINTS[idx];
}

export const HomeFeatureModal: React.FC<HomeFeatureModalProps> = ({
  kind,
  telemetry,
  wildlifeSnapshot,
  deviceLayout,
  onRefillAllAmmo,
  onEquipScope,
  onUnequipScope,
  onMoveScope,
  onClaimEstateDividend,
  onRefreshTracker,
  onClose,
}) => {
  const [feedback, setFeedback] = useState<{ ok: boolean; msg: string } | null>(null);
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

  if (!kind) return null;

  const isPhone = deviceLayout.isPhone;

  const flashMsg = (res: { ok: boolean; msg: string }) => {
    setFeedback(res);
    if (feedbackTimerRef.current !== null) {
      window.clearTimeout(feedbackTimerRef.current);
    }
    feedbackTimerRef.current = window.setTimeout(() => {
      feedbackTimerRef.current = null;
      setFeedback(null);
    }, 3400);
  };

  const ownedWeapons = [
    ...telemetry.hotbar.filter((i): i is NonNullable<typeof i> => Boolean(i && i.kind === 'weapon')),
    ...telemetry.chestItems.filter((i) => i.kind === 'weapon'),
  ];
  const firearms = ownedWeapons.filter((w) => !isMeleeCategory(getWeaponSpec(w.specId).category));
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

  const estateBreakdown = computeEstateDailyRate(telemetry.houseLevel, telemetry.placedMounts);

  const headerMeta =
    kind === 'bench'
      ? {
          title: 'Reloading & Optics Bench',
          subtitle: `Tier ${telemetry.houseLevel} Home Station · Free Ammunition & Private Scope Tuning`,
          icon: <Wrench className="h-5 w-5 shrink-0 text-[#D49B35]" />,
        }
      : kind === 'tracker'
        ? {
            title: 'Wildlife Map & Tracker Table',
            subtitle: `${telemetry.houseName} · Live Reserve Herd & Trophy Telemetry`,
            icon: <Compass className="h-5 w-5 shrink-0 text-[#D49B35]" />,
          }
        : {
            title: 'Estate Ledger & Trophy Patronage',
            subtitle: `${telemetry.houseName} · Passive Daily ${telemetry.currencyLabel} Dividend`,
            icon: <Coins className="h-5 w-5 shrink-0 text-[#D49B35]" />,
          };

  return (
    <div
      className={`fixed inset-0 z-40 flex items-center justify-center bg-black/80 ${
        isPhone ? 'p-2' : 'p-3 sm:p-6'
      }`}
    >
      <div
        className={`flex w-full max-w-3xl flex-col overflow-hidden rounded-2xl border border-[#D49B35]/40 bg-[#0D1410] text-[#F2EFE9] shadow-2xl ${
          isPhone ? 'max-h-[94dvh]' : 'max-h-[88vh]'
        }`}
      >
        {/* Header */}
        <div
          className={`flex flex-wrap items-center justify-between border-b border-white/10 bg-[#121C16] ${
            isPhone ? 'gap-2 px-3 py-2.5' : 'gap-3 px-5 py-4'
          }`}
        >
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              {headerMeta.icon}
              <h2 className={`font-display font-semibold text-[#F2EFE9] ${isPhone ? 'text-lg' : 'text-xl'}`}>
                {headerMeta.title}
              </h2>
            </div>
            <p className={`mt-0.5 text-[#9BB09F] ${isPhone ? 'text-[11px]' : 'text-xs'}`}>{headerMeta.subtitle}</p>
          </div>
          <div className="flex items-center gap-2">
            <div className="flex items-center gap-1.5 rounded-lg border border-[#D49B35]/40 bg-[#0D1410] px-2.5 py-1 font-mono-tabular text-xs font-semibold text-[#D49B35]">
              <Coins className="h-3.5 w-3.5" />
              <span>
                {telemetry.coins} {telemetry.currencyShort}
              </span>
            </div>
            <button
              type="button"
              onClick={(e) => {
                e.currentTarget.blur();
                onClose();
              }}
              aria-label="Close home station"
              className="rounded-lg border border-white/15 bg-[#0D1410] p-1.5 text-[#9BB09F] hover:border-[#D49B35] hover:text-[#F2EFE9]"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Feedback Banner */}
        {feedback && (
          <div
            className={`border-b px-4 py-1.5 text-xs font-medium ${
              feedback.ok
                ? 'border-emerald-500/30 bg-emerald-950/60 text-emerald-200'
                : 'border-amber-500/30 bg-amber-950/60 text-amber-200'
            }`}
          >
            {feedback.msg}
          </div>
        )}

        {/* Body */}
        <div className={`flex-1 overflow-y-auto ${isPhone ? 'p-3' : 'p-5'}`}>
          {/* 1. TIER 2+ RELOADING & OPTICS BENCH */}
          {kind === 'bench' && (
            <div className="space-y-5">
              {/* Free Reloading Press */}
              <div className="rounded-xl border border-white/10 bg-[#121C16] p-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h3 className="font-display text-lg font-semibold text-[#F2EFE9]">
                      Hand-Press Cartridge Reloading
                    </h3>
                    <p className="mt-0.5 text-xs text-[#9BB09F]">
                      Top up every firearm across your hotbar and lodge chest to full magazine capacity at zero {telemetry.currencyLabel} cost.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => flashMsg(onRefillAllAmmo())}
                    className="whitespace-nowrap rounded-lg bg-[#D49B35] px-4 py-2 text-xs font-semibold text-[#0D1410] hover:bg-[#e1aa44]"
                  >
                    Refill All Ammo (Free)
                  </button>
                </div>

                <div className="mt-3 grid gap-2 sm:grid-cols-2">
                  {firearms.map((w) => {
                    const spec = getWeaponSpec(w.specId);
                    const isActive =
                      telemetry.hotbar[telemetry.activeHotbarSlot]?.uid === w.uid;
                    const scopeName = w.attachedScopeId
                      ? getScopeSpec(w.attachedScopeId)?.name
                      : null;
                    const isForeignGun =
                      !isMeleeCategory(spec.category) &&
                      (spec.reserveOrigin ?? 'timberline') !== telemetry.activeReserveId;
                    const debuffText =
                      telemetry.activeReserveId === 'glacier_basin'
                        ? 'Cold-Bore -38% · Vitals Off'
                        : telemetry.activeReserveId === 'tian_shan'
                          ? 'Thin-Air -60% · Vitals Off'
                          : 'Non-Native -38% · Vitals Off';
                    return (
                      <div
                        key={w.uid}
                        className="flex items-center justify-between rounded-lg border border-white/10 bg-[#0D1410] px-3 py-2 text-xs"
                      >
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5 truncate font-semibold text-[#F2EFE9]">
                            <span className="truncate">{w.name}</span>
                            {isForeignGun && (
                              <span
                                className={`shrink-0 text-[10px] font-medium ${
                                  telemetry.activeReserveId === 'glacier_basin'
                                    ? 'text-sky-300'
                                    : 'text-[#E87A64]'
                                }`}
                              >
                                · {debuffText}
                              </span>
                            )}
                          </div>
                          <div className="mt-0.5 font-mono-tabular text-[11px] text-[#9BB09F]">
                            <span className="uppercase">{spec.category}</span>
                            <span className="mx-1.5 text-white/25">·</span>
                            <span>
                              {isActive
                                ? `${telemetry.ammoInMag}/${telemetry.maxMag} Loaded`
                                : `Cap ${spec.magSize}`}
                            </span>
                            {scopeName && (
                              <>
                                <span className="mx-1.5 text-white/25">·</span>
                                <span className="text-[#D49B35]">{scopeName}</span>
                              </>
                            )}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Private Optics Tuning Cabinet */}
              <div className="space-y-3 rounded-xl border border-[#D49B35]/30 bg-[#121C16] p-4">
                <div className="flex items-center gap-2">
                  <Crosshair className="h-4 w-4 text-[#D49B35]" />
                  <h3 className="font-display text-lg font-semibold text-[#F2EFE9]">
                    Private Optics Tuning Cabinet
                  </h3>
                </div>
                <p className="text-xs text-[#9BB09F]">
                  Detach mounted glass, transfer scopes directly between scoped rifles and magnums, or fit loose optics from your chest.
                </p>

                {scopedWeapons.length === 0 && looseScopes.length === 0 ? (
                  <div className="rounded-lg border border-white/10 bg-[#0D1410] p-4 text-xs text-[#9BB09F]">
                    You have no optical scopes in your hotbar or stash chest yet. Purchase scopes at the Weaponsmith Tent outside.
                  </div>
                ) : (
                  <>
                    {scopedWeapons.length > 0 && (
                      <div className="space-y-2">
                        {scopedWeapons.map((w) => {
                          const scopeName = getScopeSpec(w.attachedScopeId ?? '')?.name ?? 'Optic';
                          const otherTargets = scopeableWeapons.filter((o) => o.uid !== w.uid);
                          const chosenTarget =
                            transferTargets[w.uid] &&
                            otherTargets.some((o) => o.uid === transferTargets[w.uid])
                              ? transferTargets[w.uid]
                              : otherTargets[0]?.uid ?? '';

                          return (
                            <div
                              key={w.uid}
                              className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-white/10 bg-[#0D1410] px-3 py-2 text-xs"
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
                                        setTransferTargets((prev) => ({
                                          ...prev,
                                          [w.uid]: e.target.value,
                                        }))
                                      }
                                      className="rounded-lg border border-white/15 bg-[#121C16] px-2 py-1 text-[11px] text-[#F2EFE9]"
                                    >
                                      {otherTargets.map((o) => (
                                        <option key={o.uid} value={o.uid}>
                                          {o.name}{' '}
                                          {o.attachedScopeId
                                            ? `(Swap: ${getScopeSpec(o.attachedScopeId)?.name})`
                                            : '(Iron Sights)'}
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
                      <div className="border-t border-white/10 pt-3">
                        <div className="flex items-center gap-1.5 text-xs font-semibold text-[#F2EFE9]">
                          <Eye className="h-3.5 w-3.5 text-[#D49B35]" />
                          <span>Mount Loose Optics</span>
                        </div>
                        <div className="mt-2 flex flex-wrap items-center gap-2">
                          <select
                            value={targetWeaponUid}
                            onChange={(e) => setSelectedScopeWeaponUid(e.target.value)}
                            className="rounded-lg border border-white/15 bg-[#0D1410] px-2.5 py-1.5 text-xs text-[#F2EFE9]"
                          >
                            {scopeableWeapons.map((w) => (
                              <option key={w.uid} value={w.uid}>
                                {w.name}{' '}
                                {w.attachedScopeId
                                  ? `(${getScopeSpec(w.attachedScopeId)?.name})`
                                  : '(No Scope)'}
                              </option>
                            ))}
                          </select>
                          {looseScopes.map((s) => (
                            <button
                              key={s.uid}
                              type="button"
                              onClick={() => flashMsg(onEquipScope(s.uid, targetWeaponUid))}
                              className="rounded-lg border border-[#D49B35]/50 bg-[#D49B35]/15 px-3 py-1.5 text-xs font-medium text-[#D49B35] hover:bg-[#D49B35]/25"
                            >
                              Mount {s.name}
                            </button>
                          ))}
                        </div>
                      </div>
                    )}
                  </>
                )}
              </div>
            </div>
          )}

          {/* 2. TIER 3+ WILDLIFE MAP & TRACKER TABLE */}
          {kind === 'tracker' && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-white/10 bg-[#121C16] px-4 py-3">
                <div className="font-mono-tabular text-xs text-[#9BB09F]">
                  <span className="font-semibold text-[#F2EFE9]">
                    {wildlifeSnapshot?.totalReserveAnimals ?? telemetry.activeAnimalCount} Active Reserve Game
                  </span>
                  <span className="mx-2 text-white/25">·</span>
                  <span>
                    Wind {(wildlifeSnapshot?.windSpeedMs ?? telemetry.windSpeedMs).toFixed(1)} m/s{' '}
                    {bearingToCardinal(wildlifeSnapshot?.windDirectionDeg ?? telemetry.windDirectionDeg)}
                  </span>
                  <span className="mx-2 text-white/25">·</span>
                  <span className="capitalize">{wildlifeSnapshot?.timeOfDay ?? telemetry.timeOfDay}</span>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    onRefreshTracker();
                    flashMsg({ ok: true, msg: 'Updated field telemetry across all 3 reserve biomes.' });
                  }}
                  className="flex items-center gap-1.5 whitespace-nowrap rounded-lg border border-[#D49B35]/40 bg-[#0D1410] px-3 py-1.5 text-xs font-semibold text-[#D49B35] hover:border-[#D49B35]"
                >
                  <RefreshCw className="h-3.5 w-3.5" />
                  <span>Refresh Survey</span>
                </button>
              </div>

              <div className="space-y-3">
                {(wildlifeSnapshot?.biomes ?? []).map((b) => {
                  const activityColor =
                    b.activityLevel === 'Prime Hotspot'
                      ? 'text-[#D49B35]'
                      : b.activityLevel === 'Steady'
                        ? 'text-emerald-400'
                        : 'text-[#9BB09F]';

                  return (
                    <div
                      key={b.biome}
                      className="rounded-xl border border-white/10 bg-[#121C16] p-4"
                    >
                      <div className="flex flex-wrap items-baseline justify-between gap-2">
                        <h3 className="font-display text-lg font-semibold text-[#F2EFE9]">
                          {b.biomeLabel}
                        </h3>
                        <span className={`text-xs font-semibold uppercase tracking-wide ${activityColor}`}>
                          {b.activityLevel}
                        </span>
                      </div>

                      <div className="mt-1 font-mono-tabular text-xs text-[#9BB09F]">
                        <span>{b.outpostHint}</span>
                        <span className="mx-1.5 text-white/25">·</span>
                        <span className="text-[#F2EFE9]">{b.totalActive} Active</span>
                        <span className="mx-1.5 text-white/25">·</span>
                        <span className="text-[#D49B35]">{b.trophyCount} Trophies</span>
                      </div>

                      {b.topSpecies.length > 0 && (
                        <div className="mt-3 grid gap-2 sm:grid-cols-3">
                          {b.topSpecies.map((sp) => (
                            <div
                              key={sp.species}
                              className="flex items-center justify-between rounded-lg border border-white/10 bg-[#0D1410] px-2.5 py-1.5 text-xs"
                            >
                              <span className="truncate font-medium text-[#F2EFE9]">
                                {sp.speciesName}
                              </span>
                              <span className="ml-2 shrink-0 font-mono-tabular text-[11px] text-[#9BB09F]">
                                {sp.count}
                                {sp.trophyCount > 0 ? ` (${sp.trophyCount}T)` : ''}
                              </span>
                            </div>
                          ))}
                        </div>
                      )}

                      {b.suggestedCalls.length > 0 && (
                        <div className="mt-3 border-t border-white/10 pt-2 text-[11px] text-[#9BB09F]">
                          Recommended Calls:{' '}
                          <span className="font-medium text-[#F2EFE9]">
                            {b.suggestedCalls.join(' · ')}
                          </span>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* 3. TIER 4 ESTATE LEDGER & TROPHY PATRONAGE */}
          {kind === 'ledger' && (
            <div className="space-y-4">
              <div className="rounded-xl border border-[#D49B35]/35 bg-[#121C16] p-4">
                <div className="flex flex-wrap items-center justify-between gap-4">
                  <div>
                    <div className="text-[11px] font-semibold uppercase tracking-wider text-[#9BB09F]">
                      Accrued Trophy Hall Dividend
                    </div>
                    <div className="mt-1 flex items-baseline gap-3">
                      <span className="font-mono-tabular text-3xl font-semibold text-[#D49B35]">
                        {telemetry.unclaimedEstateCoins} {telemetry.currencyShort}
                      </span>
                      <span className="font-mono-tabular text-xs text-[#9BB09F]">
                        {telemetry.bankedEstateDays}/7 Days Banked
                      </span>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => flashMsg(onClaimEstateDividend())}
                    disabled={telemetry.unclaimedEstateCoins <= 0}
                    className="whitespace-nowrap rounded-lg bg-[#D49B35] px-4 py-2 text-xs font-semibold text-[#0D1410] hover:bg-[#e1aa44] disabled:opacity-40"
                  >
                    Collect {telemetry.currencyLabel}
                  </button>
                </div>
                <p className="mt-3 border-t border-white/10 pt-2.5 text-xs text-[#9BB09F]">
                  Estate patronage pays out automatically at each dawn cycle—including sleeping until morning—up to 7 banked days.
                </p>
              </div>

              <div className="rounded-xl border border-white/10 bg-[#121C16] p-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Award className="h-4 w-4 text-[#D49B35]" />
                    <h3 className="font-display text-lg font-semibold text-[#F2EFE9]">
                      Daily Patronage Valuation
                    </h3>
                  </div>
                  <span className="font-mono-tabular text-sm font-semibold text-[#D49B35]">
                    {estateBreakdown.dailyTotal} {telemetry.currencyShort} / Dawn
                  </span>
                </div>

                <div className="mt-3 space-y-2 text-xs">
                  <div className="flex items-center justify-between rounded-lg border border-white/10 bg-[#0D1410] px-3 py-2">
                    <div>
                      <div className="font-medium text-[#F2EFE9]">Small Wall Plaques</div>
                      <div className="font-mono-tabular text-[11px] text-[#9BB09F]">
                        {estateBreakdown.smallCount}/{telemetry.smallMountsMax} Mounted · 12 {telemetry.currencyShort} each
                      </div>
                    </div>
                    <span className="font-mono-tabular font-semibold text-[#F2EFE9]">
                      +{estateBreakdown.smallCoins} {telemetry.currencyShort}/day
                    </span>
                  </div>

                  <div className="flex items-center justify-between rounded-lg border border-white/10 bg-[#0D1410] px-3 py-2">
                    <div>
                      <div className="font-medium text-[#F2EFE9]">Floor Trophy Pedestals</div>
                      <div className="font-mono-tabular text-[11px] text-[#9BB09F]">
                        {estateBreakdown.bigCount}/{telemetry.bigMountsMax} Mounted · 28 {telemetry.currencyShort} each
                      </div>
                    </div>
                    <span className="font-mono-tabular font-semibold text-[#F2EFE9]">
                      +{estateBreakdown.bigCoins} {telemetry.currencyShort}/day
                    </span>
                  </div>

                  <div className="flex items-center justify-between rounded-lg border border-white/10 bg-[#0D1410] px-3 py-2">
                    <div>
                      <div className="font-medium text-[#F2EFE9]">Gallery Showcase Multiplier</div>
                      <div className="text-[11px] text-[#9BB09F]">
                        6+ Mounts grants +15% · 12+ Mounts grants +30%
                      </div>
                    </div>
                    <span className="font-mono-tabular font-semibold text-[#D49B35]">
                      {estateBreakdown.prestigeLabel}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
