import React, { useState } from 'react';
import {
  Award,
  Car,
  ChevronDown,
  Coins,
  GitBranch,
  Heart,
  Map as MapIcon,
  Moon,
  MoreHorizontal,
  Navigation,
  Package,
  SlidersHorizontal,
  Sun,
  Waves,
  Wind,
  Zap,
} from 'lucide-react';
import { DeviceLayoutInfo } from '../hooks/useDeviceLayout';
import { getReserveBiomeLabel, getReserveDefinition } from '../engine/reserves';
import { xpForNextLevel } from '../engine/skills';
import { ControlScheme, GraphicsQuality, HudTelemetry } from '../types/game';

interface TopCompassHudProps {
  telemetry: HudTelemetry;
  scheme: ControlScheme;
  graphicsQuality: GraphicsQuality;
  trophyCount: number;
  deviceLayout: DeviceLayoutInfo;
  onChangeScheme: (scheme: ControlScheme) => void;
  onToggleGraphicsQuick: () => void;
  onOpenMap: () => void;
  onOpenSkills: () => void;
  onOpenSettings: () => void;
  onOpenTrophies: () => void;
}

const COMPASS_POINTS = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'];

function headingToCardinal(deg: number): string {
  const idx = Math.round(((deg % 360) / 45)) % 8;
  return COMPASS_POINTS[idx];
}

function formatCountdown(sec: number): string {
  const clamped = Math.max(0, Math.floor(sec));
  const m = Math.floor(clamped / 60);
  const s = clamped % 60;
  return `${m}:${s.toString().padStart(2, '0')}`;
}

export const TopCompassHud: React.FC<TopCompassHudProps> = ({
  telemetry,
  scheme,
  graphicsQuality,
  trophyCount,
  deviceLayout,
  onChangeScheme,
  onToggleGraphicsQuick,
  onOpenMap,
  onOpenSkills,
  onOpenSettings,
  onOpenTrophies,
}) => {
  const [toolsOpen, setToolsOpen] = useState(false);

  const windRelDeg = (telemetry.windDirectionDeg - telemetry.headingDeg + 360) % 360;
  const skillNextXp = xpForNextLevel(telemetry.skills.level);
  const skillXpPct = Math.max(
    0,
    Math.min(100, (telemetry.skills.xp / Math.max(1, skillNextXp)) * 100)
  );
  const unspentSp = telemetry.skills.skillPoints;
  const healthPct = Math.max(
    0,
    Math.min(100, (telemetry.health / Math.max(1, telemetry.maxHealth)) * 100)
  );
  const healthBarColor =
    healthPct > 55 ? 'bg-emerald-500' : healthPct > 28 ? 'bg-[#D49B35]' : 'bg-[#C84B31]';
  const healthTextColor =
    healthPct > 55 ? 'text-emerald-400' : healthPct > 28 ? 'text-[#D49B35]' : 'text-[#C84B31]';

  const reserveDef = getReserveDefinition(telemetry.activeReserveId);
  const biomeLabel = getReserveBiomeLabel(telemetry.biome, telemetry.activeReserveId);

  const carryLabel = telemetry.carryingCanoe
    ? `${reserveDef.watercraftName} (Big ${telemetry.bigCarryCount}/${telemetry.bigCarryMax}) · Small ${telemetry.smallCarryCount}/${telemetry.smallCarryMax}`
    : telemetry.carriedCarcasses.length === 0
      ? 'Pack Empty'
      : `Big ${telemetry.bigCarryCount}/${telemetry.bigCarryMax} · Small ${telemetry.smallCarryCount}/${telemetry.smallCarryMax}`;

  if (deviceLayout.isPhone) {
    const isYukon = telemetry.activeReserveId === 'glacier_basin';
    const isTianShan = telemetry.activeReserveId === 'tian_shan';
    const isThunderhead = telemetry.activeReserveId === 'thunderhead_peaks';
    return (
      <header className="pointer-events-none fixed inset-x-0 top-0 z-20 flex flex-col items-stretch gap-1.5 pt-[max(6px,env(safe-area-inset-top))] pl-[max(8px,env(safe-area-inset-left))] pr-[max(8px,env(safe-area-inset-right))]">
        {/* Slim Phone Top Strip */}
        <div className="flex items-center justify-between gap-1.5">
          {/* Left Compact Vitals + Wind */}
          <div className="pointer-events-auto flex h-9 min-w-0 items-center gap-1.5 rounded-xl border border-white/15 bg-[#0D1410]/85 px-2.5 text-[11px] shadow-md">
            <div className="flex items-center gap-1 whitespace-nowrap" title="Hunter Health">
              <Heart className={`h-3.5 w-3.5 shrink-0 ${healthTextColor}`} />
              <div className="h-1.5 w-9 overflow-hidden rounded-full bg-white/10">
                <div
                  className={`h-full rounded-full transition-all duration-200 ${healthBarColor}`}
                  style={{ width: `${healthPct}%` }}
                />
              </div>
              <span className={`font-mono-tabular text-[10px] font-semibold ${healthTextColor}`}>
                {Math.round(telemetry.health)}
              </span>
            </div>

            <span className="text-white/20">·</span>

            <div className="flex items-center gap-1 font-mono-tabular text-[#9BB09F] whitespace-nowrap">
              <Wind className="h-3 w-3 shrink-0 text-[#D49B35]" />
              <span className="text-[10px]">{telemetry.windSpeedMs.toFixed(1)}</span>
              <Navigation
                className="h-3 w-3 shrink-0 text-[#D49B35] transition-transform"
                style={{ transform: `rotate(${windRelDeg}deg)` }}
              />
            </div>

            {deviceLayout.isPhoneLandscape && (
              <>
                <span className="text-white/20">·</span>
                <span className="font-mono-tabular text-[10px] font-semibold text-[#F2EFE9] whitespace-nowrap">
                  {headingToCardinal(telemetry.headingDeg)} {Math.round(telemetry.headingDeg)}°
                </span>
                <span className="text-white/20">·</span>
                <span className="font-mono-tabular text-[10px] text-[#9BB09F] whitespace-nowrap">
                  {telemetry.rangeDistance !== null ? `${telemetry.rangeDistance}m` : '--m'}
                </span>
                <span className="hidden text-white/20 min-[680px]:inline">·</span>
                <span className="hidden items-center gap-1 font-mono-tabular text-[10px] text-[#F2EFE9] whitespace-nowrap min-[680px]:flex">
                  {telemetry.cycleIsDay ? (
                    <Sun className="h-3 w-3 text-[#D49B35]" />
                  ) : (
                    <Moon className="h-3 w-3 text-sky-300" />
                  )}
                  {formatCountdown(telemetry.cycleRemainingSec)}
                </span>
              </>
            )}

            {telemetry.downwindWarning && (
              <span
                className="inline-block h-2 w-2 shrink-0 rounded-full bg-[#C84B31]"
                title="Scent Downwind"
              />
            )}
          </div>

          {/* Right Compact Currency + Map + Quick Tools */}
          <div className="pointer-events-auto flex shrink-0 items-center gap-1.5">
            <div
              className={`flex h-9 items-center gap-1 rounded-xl border bg-[#0D1410]/88 px-2 text-[11px] font-semibold whitespace-nowrap ${
                isYukon
                  ? 'border-[#7FB3D5]/45 text-[#7FB3D5]'
                  : isTianShan
                    ? 'border-[#3A9D6A]/55 text-[#4ADE80]'
                    : isThunderhead
                      ? 'border-[#E2A944]/55 text-[#E2A944]'
                      : 'border-[#D49B35]/45 text-[#D49B35]'
              }`}
              title={`${telemetry.reserveName} · ${telemetry.currencyLabel}`}
            >
              <Coins className="h-3.5 w-3.5 shrink-0" />
              <span className="font-mono-tabular">{telemetry.coins}</span>
              <span className="text-[9px] opacity-80">{telemetry.currencyShort}</span>
            </div>

            <button
              type="button"
              onClick={(e) => {
                e.currentTarget.blur();
                setToolsOpen(false);
                onOpenMap();
              }}
              aria-label="Open Reserve Map (M)"
              className="flex h-9 min-w-[38px] items-center justify-center gap-1 rounded-xl border border-white/15 bg-[#0D1410]/88 px-2.5 text-[11px] font-medium text-[#F2EFE9] active:scale-95 transition-transform whitespace-nowrap"
            >
              <MapIcon className="h-4 w-4 text-[#D49B35]" />
              {deviceLayout.isPhoneLandscape && <span>Map</span>}
            </button>

            {deviceLayout.isPhoneLandscape && (
              <button
                type="button"
                onClick={(e) => {
                  e.currentTarget.blur();
                  setToolsOpen(false);
                  onOpenSkills();
                }}
                aria-label="Open Hunter Skills (K)"
                className={`flex h-9 items-center justify-center gap-1 rounded-xl border px-2.5 text-[11px] font-medium active:scale-95 transition-transform whitespace-nowrap ${
                  unspentSp > 0
                    ? 'border-emerald-400/55 bg-[#0D1410]/88 text-emerald-300'
                    : 'border-white/15 bg-[#0D1410]/88 text-[#F2EFE9]'
                }`}
              >
                <GitBranch className="h-3.5 w-3.5 text-emerald-400" />
                <span className="font-mono-tabular">Lv {telemetry.skills.level}</span>
                {unspentSp > 0 && (
                  <span className="font-mono-tabular text-[10px] font-bold text-emerald-300">
                    +{unspentSp}
                  </span>
                )}
              </button>
            )}

            <button
              type="button"
              onClick={(e) => {
                e.currentTarget.blur();
                setToolsOpen((prev) => !prev);
              }}
              aria-label="Toggle Quick Tools Menu"
              className={`flex h-9 min-w-[38px] items-center justify-center gap-1 rounded-xl border px-2 text-[11px] font-medium transition-colors whitespace-nowrap ${
                toolsOpen
                  ? 'border-[#D49B35] bg-[#D49B35]/20 text-[#D49B35]'
                  : 'border-white/15 bg-[#0D1410]/88 text-[#F2EFE9]'
              }`}
            >
              {toolsOpen ? (
                <ChevronDown className="h-4 w-4 rotate-180 transition-transform" />
              ) : (
                <MoreHorizontal className="h-4 w-4 text-[#D49B35]" />
              )}
            </button>
          </div>
        </div>

        {/* Expandable Quick-Tools Drawer (Phone Only, scrollable on short landscape screens) */}
        {toolsOpen && (
          <div className="pointer-events-auto ml-auto max-h-[calc(100dvh-64px)] w-full max-w-sm overflow-y-auto rounded-xl border border-white/15 bg-[#0D1410]/95 p-2.5 text-xs shadow-2xl backdrop-blur-md">
            <div className="flex flex-wrap items-center justify-between gap-1.5 border-b border-white/10 pb-2 text-[11px]">
              <span className="font-display text-sm font-semibold text-[#F2EFE9]">
                {telemetry.insideHome ? telemetry.houseName : biomeLabel}
              </span>
              <div className="flex items-center gap-2 font-mono-tabular text-[#9BB09F]">
                <span>
                  {headingToCardinal(telemetry.headingDeg)} {Math.round(telemetry.headingDeg)}°
                </span>
                <span>·</span>
                <span className="flex items-center gap-1 text-[#F2EFE9]">
                  {telemetry.cycleIsDay ? (
                    <Sun className="h-3 w-3 text-[#D49B35]" />
                  ) : (
                    <Moon className="h-3 w-3 text-sky-300" />
                  )}
                  {formatCountdown(telemetry.cycleRemainingSec)}
                </span>
              </div>
            </div>

            <div className="mt-2 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[11px] text-[#9BB09F]">
              <span className="flex items-center gap-1 text-[#D49B35]">
                <Package className="h-3 w-3" />
                {carryLabel}
              </span>
              <span>·</span>
              <span className="font-mono-tabular">Game: {telemetry.activeAnimalCount}</span>
              {telemetry.nearestDownedDistance !== null && (
                <>
                  <span>·</span>
                  <span className="font-mono-tabular text-[#D49B35]">
                    Downed {telemetry.nearestDownedDistance}m
                  </span>
                </>
              )}
              {telemetry.downwindWarning && (
                <>
                  <span>·</span>
                  <span className="font-semibold text-[#C84B31]">Scent Downwind</span>
                </>
              )}
              {(telemetry.coldBorePenaltyActive || telemetry.northernDebuffActive) && (
                <>
                  <span>·</span>
                  <span className={telemetry.coldBorePenaltyActive ? 'text-sky-300' : 'text-[#E87A64]'}>
                    {telemetry.coldBorePenaltyActive
                      ? 'Cold-Bore -38% · Vitals Off'
                      : isTianShan
                        ? 'Thin-Air -60% · Vitals Off'
                        : 'Foreign -38% · Vitals Off'}
                  </span>
                </>
              )}
              {telemetry.activeVehicleName && (
                <>
                  <span>·</span>
                  <span className="flex items-center gap-1 text-sky-300">
                    <Car className="h-3 w-3" />
                    {telemetry.activeVehicleName}
                    {telemetry.activeVehicleIsAmphibious && (
                      <span className="text-[#D49B35]">
                        {' '}
                        ·{' '}
                        {telemetry.activeVehicleTransforming
                          ? 'Morphing'
                          : telemetry.activeVehicleMode === 'water'
                            ? 'Boat'
                            : 'Land'}
                      </span>
                    )}{' '}
                    ({telemetry.activeVehicleCargoUnits}/{telemetry.activeVehicleCargoMax})
                  </span>
                </>
              )}
              {telemetry.isInWater && !telemetry.activeVehicleName && (
                <>
                  <span>·</span>
                  <span className="flex items-center gap-1 text-sky-300">
                    <Waves className="h-3 w-3" />
                    {telemetry.isSprintSwimming ? 'Sprint Swim' : 'Swimming'}
                  </span>
                </>
              )}
            </div>

            {/* Control Mode Quick Switch */}
            <div className="mt-2.5 grid grid-cols-3 gap-1 rounded-lg border border-white/10 bg-[#142019] p-1">
              {(
                [
                  { id: 'touch', label: 'Touch' },
                  { id: 'motion_pad', label: 'Keyboard' },
                  { id: 'both', label: 'Both' },
                ] as const
              ).map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={(e) => {
                    e.currentTarget.blur();
                    onChangeScheme(item.id);
                  }}
                  className={`h-8 rounded-md px-2 text-[11px] font-medium transition-colors whitespace-nowrap ${
                    scheme === item.id
                      ? 'bg-[#D49B35] text-[#0D1410] font-semibold'
                      : 'text-[#9BB09F] hover:text-[#F2EFE9]'
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </div>

            {/* Quick Actions Row */}
            <div className="mt-2 grid grid-cols-2 gap-1.5">
              <button
                type="button"
                onClick={(e) => {
                  e.currentTarget.blur();
                  setToolsOpen(false);
                  onOpenSkills();
                }}
                className={`flex h-9 items-center justify-center gap-1.5 rounded-lg border px-2 text-[11px] font-medium whitespace-nowrap ${
                  unspentSp > 0
                    ? 'border-emerald-400/55 bg-emerald-500/15 text-emerald-200'
                    : 'border-white/15 bg-[#142019] text-[#F2EFE9]'
                }`}
              >
                <GitBranch className="h-3.5 w-3.5 shrink-0 text-emerald-400" />
                <span className="font-mono-tabular">
                  Skills Lv {telemetry.skills.level}
                  {unspentSp > 0 ? ` (+${unspentSp})` : ''}
                </span>
              </button>

              <button
                type="button"
                onClick={(e) => {
                  e.currentTarget.blur();
                  onToggleGraphicsQuick();
                }}
                className={`flex h-9 items-center justify-center gap-1 rounded-lg border px-2 text-[11px] font-medium whitespace-nowrap ${
                  graphicsQuality === 'ultra_smooth'
                    ? 'border-[#6AB8E8]/55 bg-[#6AB8E8]/15 text-[#6AB8E8]'
                    : 'border-white/15 bg-[#142019] text-[#F2EFE9]'
                }`}
              >
                <Zap className="h-3.5 w-3.5 shrink-0" />
                <span>{graphicsQuality === 'ultra_smooth' ? 'Smooth' : graphicsQuality === 'high' ? 'High' : 'Balanced'}</span>
              </button>

              <button
                type="button"
                onClick={(e) => {
                  e.currentTarget.blur();
                  setToolsOpen(false);
                  onOpenTrophies();
                }}
                className="flex h-9 items-center justify-center gap-1 rounded-lg border border-white/15 bg-[#142019] px-2 text-[11px] font-medium text-[#F2EFE9] whitespace-nowrap"
              >
                <Award className="h-3.5 w-3.5 text-[#D49B35]" />
                <span>Trophies ({trophyCount})</span>
              </button>

              <button
                type="button"
                onClick={(e) => {
                  e.currentTarget.blur();
                  setToolsOpen(false);
                  onOpenSettings();
                }}
                className="flex h-9 items-center justify-center gap-1 rounded-lg border border-[#D49B35]/40 bg-[#D49B35]/15 px-2 text-[11px] font-semibold text-[#D49B35] whitespace-nowrap"
              >
                <SlidersHorizontal className="h-3.5 w-3.5" />
                <span>Options</span>
              </button>
            </div>
          </div>
        )}

        {/* Compact Notice Toast (keeps center crosshair open) */}
        {telemetry.lastNotice && !toolsOpen && (
          <div className="mx-auto max-w-[90vw] truncate rounded-lg border border-[#D49B35]/35 bg-[#0D1410]/88 px-2.5 py-0.5 text-[11px] font-medium text-[#F2EFE9] shadow">
            {telemetry.lastNotice}
          </div>
        )}
      </header>
    );
  }

  return (
    <header className="pointer-events-none fixed inset-x-0 top-0 z-20 flex items-start justify-between gap-2 pt-[max(12px,env(safe-area-inset-top))] pl-[max(12px,env(safe-area-inset-left))] pr-[max(12px,env(safe-area-inset-right))] sm:gap-3 sm:pt-[max(14px,env(safe-area-inset-top))] sm:pl-[max(20px,env(safe-area-inset-left))] sm:pr-[max(20px,env(safe-area-inset-right))]">
      {/* Left: Biome, Health Bar, Wind, Water/Vehicle & Carry Telemetry */}
      <div className="pointer-events-auto flex flex-col gap-1.5">
        <div className="flex flex-wrap items-center gap-2.5 rounded-xl border border-white/15 bg-[#0D1410]/85 px-3.5 py-2 text-xs">
          <span className="font-display text-sm font-semibold tracking-wide text-[#F2EFE9] whitespace-nowrap">
            {telemetry.insideHome ? telemetry.houseName : biomeLabel}
          </span>
          <span className="text-white/25">·</span>

          {/* Health Bar */}
          <div className="flex items-center gap-1.5 whitespace-nowrap" title="Hunter Health">
            <Heart className={`h-3.5 w-3.5 ${healthTextColor}`} />
            <div className="h-2 w-20 overflow-hidden rounded-full bg-white/10">
              <div
                className={`h-full rounded-full transition-all duration-200 ${healthBarColor}`}
                style={{ width: `${healthPct}%` }}
              />
            </div>
            <span className={`font-mono-tabular text-[11px] font-semibold ${healthTextColor}`}>
              {Math.round(telemetry.health)}
            </span>
          </div>

          <span className="text-white/25">·</span>
          <div className="flex items-center gap-1.5 font-mono-tabular text-[#9BB09F] whitespace-nowrap">
            <Wind className="h-3.5 w-3.5 text-[#D49B35]" />
            <span>{telemetry.windSpeedMs.toFixed(1)} m/s</span>
            <Navigation
              className="ml-0.5 h-3.5 w-3.5 text-[#D49B35] transition-transform"
              style={{ transform: `rotate(${windRelDeg}deg)` }}
            />
          </div>

          <div className="flex items-center gap-1 font-mono-tabular text-[#F2EFE9] md:hidden whitespace-nowrap">
            <span className="text-white/25">·</span>
            {telemetry.cycleIsDay ? (
              <Sun className="h-3.5 w-3.5 text-[#D49B35]" />
            ) : (
              <Moon className="h-3.5 w-3.5 text-sky-300" />
            )}
            <span>{formatCountdown(telemetry.cycleRemainingSec)}</span>
          </div>

          {telemetry.downwindWarning && (
            <>
              <span className="text-white/25">·</span>
              <span className="font-medium text-[#C84B31] whitespace-nowrap">Scent Downwind</span>
            </>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2.5 px-1 text-[11px] text-[#9BB09F]">
          <span className="font-mono-tabular">Wildlife: {telemetry.activeAnimalCount}</span>
          <span className="text-white/25">·</span>

          {telemetry.activeVehicleName ? (
            <span className="flex items-center gap-1 font-medium text-sky-300">
              <Car className="h-3 w-3" />
              <span className="font-mono-tabular">
                {telemetry.activeVehicleName}
                {telemetry.activeVehicleIsAmphibious && (
                  <span className="text-[#D49B35]">
                    {' '}
                    ·{' '}
                    {telemetry.activeVehicleTransforming
                      ? 'Transforming…'
                      : telemetry.activeVehicleMode === 'water'
                        ? 'Boat Mode'
                        : 'Land Mode'}
                  </span>
                )}{' '}
                · {telemetry.activeVehicleSpeedKmh} km/h · Cargo{' '}
                {telemetry.activeVehicleCargoUnits}/{telemetry.activeVehicleCargoMax}
              </span>
            </span>
          ) : telemetry.isInWater ? (
            <span
              className={`flex items-center gap-1 font-medium ${
                telemetry.isSprintSwimming
                  ? 'text-cyan-200'
                  : telemetry.waterSpeedStatus === 'buoyant'
                    ? 'text-emerald-300'
                    : telemetry.waterSpeedStatus === 'heavy'
                      ? 'text-[#D49B35]'
                      : 'text-sky-300'
              }`}
            >
              <Waves className="h-3 w-3" />
              <span>
                {telemetry.isSprintSwimming
                  ? telemetry.waterSpeedStatus === 'buoyant'
                    ? 'Sprint Swim · Buoyant'
                    : telemetry.waterSpeedStatus === 'heavy'
                      ? 'Sprint Swim · Heavy Load'
                      : 'Sprint Swimming'
                  : telemetry.waterSpeedStatus === 'buoyant'
                    ? 'Swimming · Buoyancy Buff'
                    : telemetry.waterSpeedStatus === 'heavy'
                      ? 'Swimming · Heavy Load'
                      : 'Floating / Swimming'}
              </span>
            </span>
          ) : (
            <span className="font-mono-tabular capitalize text-[#F2EFE9]">
              {telemetry.isSprinting ? 'Sprinting' : telemetry.stance}
            </span>
          )}

          <span className="text-white/25">·</span>
          <span className="flex items-center gap-1 font-medium text-[#D49B35]">
            <Package className="h-3 w-3" />
            <span>{carryLabel}</span>
          </span>
          {telemetry.nearestDownedDistance !== null && (
            <>
              <span className="text-white/25">·</span>
              <span className="font-medium text-[#D49B35] font-mono-tabular">
                Downed {telemetry.nearestDownedDistance}m
              </span>
            </>
          )}
          {(telemetry.coldBorePenaltyActive || telemetry.northernDebuffActive) && (
            <>
              <span className="text-white/25">·</span>
              <span
                className={`font-medium whitespace-nowrap ${
                  telemetry.coldBorePenaltyActive ? 'text-sky-300' : 'text-[#E87A64]'
                }`}
              >
                {telemetry.coldBorePenaltyActive
                  ? 'Cold-Bore -38% DMG · Vitals Off'
                  : telemetry.activeReserveId === 'tian_shan'
                    ? 'Thin-Air -60% DMG · Vitals Off'
                    : 'Non-Native -38% DMG · Vitals Off'}
              </span>
            </>
          )}
          {telemetry.restedRemainingSec > 0 && telemetry.restedTier >= 2 && (
            <>
              <span className="text-white/25">·</span>
              <span className="font-mono-tabular font-medium text-emerald-300">
                Well-Rested T{telemetry.restedTier} · {formatCountdown(telemetry.restedRemainingSec)} · +
                {telemetry.restedSpeedBonusPct}% Sprint · -{telemetry.restedSwayReductionPct}% Sway
              </span>
            </>
          )}
        </div>
      </div>

      {/* Center: Compact Heading, Range, Day/Night Cycle & Notice */}
      <div className="hidden flex-col items-center gap-1.5 md:flex">
        <div className="flex items-center gap-3 rounded-xl border border-white/15 bg-[#0D1410]/85 px-4 py-1.5 text-xs">
          <span className="font-mono-tabular font-semibold text-[#D49B35]">
            {headingToCardinal(telemetry.headingDeg)}
          </span>
          <span className="font-mono-tabular text-[#F2EFE9]">
            {Math.round(telemetry.headingDeg).toString().padStart(3, '0')}°
          </span>
          <span className="text-white/25">·</span>
          <span className="font-mono-tabular text-[#9BB09F]">
            {telemetry.rangeDistance !== null ? `${telemetry.rangeDistance}m` : '--m'}
          </span>
          <span className="text-white/25">·</span>
          <div className="flex items-center gap-1.5 font-mono-tabular text-[#F2EFE9] whitespace-nowrap">
            {telemetry.cycleIsDay ? (
              <Sun className="h-3.5 w-3.5 text-[#D49B35]" />
            ) : (
              <Moon className="h-3.5 w-3.5 text-sky-300" />
            )}
            <span>{telemetry.cycleIsDay ? 'Day' : 'Night'}</span>
            <span className="text-[#9BB09F]">{formatCountdown(telemetry.cycleRemainingSec)}</span>
          </div>
        </div>

        {telemetry.lastNotice && (
          <div className="rounded-lg border border-[#D49B35]/35 bg-[#0D1410]/90 px-3 py-1 text-xs font-medium text-[#F2EFE9]">
            {telemetry.lastNotice}
          </div>
        )}
      </div>

      {/* Right: Coins + 3-Mode Control Switcher + Map + Trophies + Settings */}
      <div className="pointer-events-auto flex items-center gap-2">
        <div
          className={`flex h-10 items-center gap-1.5 rounded-xl border bg-[#0D1410]/90 px-3 text-xs font-semibold whitespace-nowrap ${
            telemetry.activeReserveId === 'glacier_basin'
              ? 'border-[#7FB3D5]/45 text-[#7FB3D5]'
              : telemetry.activeReserveId === 'tian_shan'
                ? 'border-[#3A9D6A]/55 text-[#4ADE80]'
                : 'border-[#D49B35]/45 text-[#D49B35]'
          }`}
          title={`${telemetry.reserveName} · ${telemetry.currencyLabel}`}
        >
          <Coins className="h-4 w-4" />
          <span className="font-mono-tabular">{telemetry.coins}</span>
          <span className="text-[10px] opacity-80">{telemetry.currencyShort}</span>
        </div>

        <div
          className="hidden items-center gap-1 rounded-xl border border-white/15 bg-[#0D1410]/85 p-1 xl:flex"
          role="group"
          aria-label="Control scheme"
        >
          {(
            [
              { id: 'touch', label: 'Touch Only' },
              { id: 'motion_pad', label: 'Keyboard' },
              { id: 'both', label: 'Both' },
            ] as const
          ).map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={(e) => {
                e.currentTarget.blur();
                onChangeScheme(item.id);
              }}
              className={`rounded-lg px-2.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                scheme === item.id
                  ? 'bg-[#D49B35] text-[#0D1410]'
                  : 'text-[#9BB09F] hover:text-[#F2EFE9]'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>

        <button
          type="button"
          onClick={(e) => {
            e.currentTarget.blur();
            onToggleGraphicsQuick();
          }}
          aria-label="Quick toggle Graphics Mode between Balanced and Ultra Smooth"
          title={
            graphicsQuality === 'ultra_smooth'
              ? 'Ultra Smooth Mode (Click to switch to Balanced)'
              : graphicsQuality === 'high'
                ? 'High Quality Mode (Click to switch to Ultra Smooth)'
                : 'Balanced Mode (Click to switch to Ultra Smooth)'
          }
          className={`flex h-10 items-center gap-1.5 rounded-xl border bg-[#0D1410]/85 px-3 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
            graphicsQuality === 'ultra_smooth'
              ? 'border-[#6AB8E8]/55 text-[#6AB8E8] hover:border-[#6AB8E8]'
              : graphicsQuality === 'high'
                ? 'border-[#D49B35]/55 text-[#D49B35] hover:border-[#D49B35]'
                : 'border-white/15 text-[#F2EFE9] hover:border-white/30'
          }`}
        >
          <Zap
            className={`h-3.5 w-3.5 shrink-0 ${
              graphicsQuality === 'ultra_smooth'
                ? 'text-[#6AB8E8]'
                : graphicsQuality === 'high'
                  ? 'text-[#D49B35]'
                  : 'text-[#9BB09F]'
            }`}
          />
          <span className="hidden whitespace-nowrap lg:inline">
            {graphicsQuality === 'ultra_smooth'
              ? 'Ultra Smooth'
              : graphicsQuality === 'high'
                ? 'High'
                : 'Balanced'}
          </span>
        </button>

        <button
          type="button"
          onClick={(e) => {
            e.currentTarget.blur();
            onOpenSkills();
          }}
          aria-label="Open Hunter Skills Tree (K)"
          title={`Hunter Skills (K) · Level ${telemetry.skills.level} · ${telemetry.skills.xp}/${skillNextXp} XP${unspentSp > 0 ? ` · ${unspentSp} SP available` : ''}`}
          className={`relative flex h-10 shrink-0 items-center gap-1.5 overflow-hidden rounded-xl border bg-[#0D1410]/85 px-3 text-xs font-medium transition-colors whitespace-nowrap ${
            unspentSp > 0
              ? 'border-emerald-400/60 text-emerald-200 hover:border-emerald-300'
              : 'border-white/15 text-[#F2EFE9] hover:border-white/30'
          }`}
        >
          <GitBranch className="h-4 w-4 shrink-0 text-emerald-400" />
          <span className="hidden sm:inline">Skills</span>
          <span className="font-mono-tabular text-[11px] text-[#9BB09F]">
            L{telemetry.skills.level}
          </span>
          {unspentSp > 0 && (
            <span className="font-mono-tabular text-[11px] font-bold text-emerald-300">
              +{unspentSp}
            </span>
          )}
          <span className="pointer-events-none absolute inset-x-0 bottom-0 h-[2px] bg-white/10">
            <span
              className="block h-full bg-emerald-400 transition-all duration-300"
              style={{ width: `${skillXpPct}%` }}
            />
          </span>
        </button>

        <button
          type="button"
          onClick={(e) => {
            e.currentTarget.blur();
            onOpenMap();
          }}
          aria-label="Open Reserve Map (M)"
          className="flex h-10 items-center gap-1.5 rounded-xl border border-white/15 bg-[#0D1410]/85 px-3 text-xs font-medium text-[#F2EFE9] hover:border-white/30 whitespace-nowrap"
        >
          <MapIcon className="h-4 w-4 text-[#D49B35]" />
          <span className="hidden sm:inline">Map</span>
        </button>

        <button
          type="button"
          onClick={(e) => {
            e.currentTarget.blur();
            onOpenTrophies();
          }}
          className="flex h-10 items-center gap-1.5 rounded-xl border border-white/15 bg-[#0D1410]/85 px-3 text-xs font-medium text-[#F2EFE9] hover:border-white/30 whitespace-nowrap"
        >
          <Award className="h-4 w-4 text-[#D49B35]" />
          <span className="font-mono-tabular">{trophyCount}</span>
        </button>

        <button
          type="button"
          onClick={(e) => {
            e.currentTarget.blur();
            onOpenSettings();
          }}
          aria-label="Open Settings"
          className="flex h-10 items-center gap-1.5 rounded-xl border border-white/15 bg-[#0D1410]/85 px-3 text-xs font-medium text-[#F2EFE9] hover:border-white/30 whitespace-nowrap"
        >
          <SlidersHorizontal className="h-4 w-4 text-[#9BB09F]" />
          <span className="hidden lg:inline">Controls</span>
        </button>
      </div>
    </header>
  );
};
