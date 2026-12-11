import React from 'react';
import {
  Award,
  Car,
  Coins,
  Heart,
  Map as MapIcon,
  Moon,
  Navigation,
  Package,
  SlidersHorizontal,
  Sun,
  Waves,
  Wind,
  Zap,
} from 'lucide-react';
import { getReserveBiomeLabel, getReserveDefinition } from '../engine/reserves';
import { ControlScheme, GraphicsQuality, HudTelemetry } from '../types/game';

interface TopCompassHudProps {
  telemetry: HudTelemetry;
  scheme: ControlScheme;
  graphicsQuality: GraphicsQuality;
  trophyCount: number;
  onChangeScheme: (scheme: ControlScheme) => void;
  onToggleGraphicsQuick: () => void;
  onOpenMap: () => void;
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
  onChangeScheme,
  onToggleGraphicsQuick,
  onOpenMap,
  onOpenSettings,
  onOpenTrophies,
}) => {
  const windRelDeg = (telemetry.windDirectionDeg - telemetry.headingDeg + 360) % 360;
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
    ? `${reserveDef.watercraftName} (Big 1/1) · Small ${telemetry.smallCarryCount}/5`
    : telemetry.carriedCarcasses.length === 0
      ? 'Pack Empty'
      : `Big ${telemetry.bigCarryCount}/1 · Small ${telemetry.smallCarryCount}/5`;

  return (
    <header className="pointer-events-none fixed inset-x-0 top-0 z-20 flex items-start justify-between gap-4 px-4 pt-3 sm:px-6 sm:pt-4">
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
              <span>
                {telemetry.activeVehicleName} · {telemetry.activeVehicleSpeedKmh} km/h · Cargo{' '}
                {telemetry.activeVehicleCargoUnits}/{telemetry.activeVehicleCargoMax}
              </span>
            </span>
          ) : telemetry.isInWater ? (
            <span
              className={`flex items-center gap-1 font-medium ${
                telemetry.waterSpeedStatus === 'buoyant'
                  ? 'text-emerald-300'
                  : telemetry.waterSpeedStatus === 'heavy'
                    ? 'text-[#D49B35]'
                    : 'text-sky-300'
              }`}
            >
              <Waves className="h-3 w-3" />
              <span>
                {telemetry.waterSpeedStatus === 'buoyant'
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
          {telemetry.coldBorePenaltyActive && (
            <>
              <span className="text-white/25">·</span>
              <span className="font-medium text-sky-300 whitespace-nowrap">
                Cold-Bore -38% DMG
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
              : 'border-[#D49B35]/45 text-[#D49B35]'
          }`}
          title={`${telemetry.reserveName} · ${telemetry.currencyLabel}`}
        >
          <Coins className="h-4 w-4" />
          <span className="font-mono-tabular">{telemetry.coins}</span>
          <span className="text-[10px] opacity-80">{telemetry.currencyShort}</span>
        </div>

        <div
          className="hidden items-center gap-1 rounded-xl border border-white/15 bg-[#0D1410]/85 p-1 sm:flex"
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
          <span className="whitespace-nowrap">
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
