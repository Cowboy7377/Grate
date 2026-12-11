import React from 'react';
import { Compass, Gamepad2, Globe2, Play, Smartphone, Snowflake, Trees } from 'lucide-react';
import { getReserveDefinition, WORLD_RESERVES } from '../engine/reserves';
import { ControlScheme, ReserveId, TimeOfDay } from '../types/game';
import { PWAInstallButton } from './OfflineBadge';

interface StartOverlayProps {
  selectedReserveId: ReserveId;
  scheme: ControlScheme;
  timeOfDay: TimeOfDay;
  onSelectReserve: (id: ReserveId) => void;
  onSelectScheme: (scheme: ControlScheme) => void;
  onSelectTimeOfDay: (tod: TimeOfDay) => void;
  onStart: () => void;
}

const MODES: Array<{
  id: ControlScheme;
  label: string;
  subtitle: string;
  detail: string;
  icon: React.ReactNode;
}> = [
  {
    id: 'touch',
    label: 'Touch Only',
    subtitle: 'Finger Drag Look',
    detail: 'Left move stick, Shoot button & drag screen to look',
    icon: <Smartphone className="h-4 w-4 text-[#D49B35]" />,
  },
  {
    id: 'motion_pad',
    label: 'Keyboard / Pad',
    subtitle: 'Arrows + Drag Look',
    detail: 'WASD + Arrows or finger-drag look + Space shoot / Enter jump',
    icon: <Gamepad2 className="h-4 w-4 text-[#D49B35]" />,
  },
  {
    id: 'both',
    label: 'Both + Mouse Lock',
    subtitle: 'Mouse · Keys · Touch',
    detail: 'Pointer-lock mouse look, keyboard, or finger-drag',
    icon: <Compass className="h-4 w-4 text-[#D49B35]" />,
  },
];

export const StartOverlay: React.FC<StartOverlayProps> = ({
  selectedReserveId,
  scheme,
  timeOfDay,
  onSelectReserve,
  onSelectScheme,
  onSelectTimeOfDay,
  onStart,
}) => {
  const activeReserve = getReserveDefinition(selectedReserveId);
  const availableReserves = WORLD_RESERVES.filter((r) => r.available);
  const isYukon = selectedReserveId === 'glacier_basin';

  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center overflow-y-auto bg-[#090F0B]/75 p-4">
      <div className="my-auto w-full max-w-3xl rounded-2xl border border-white/15 bg-[#0D1410]/95 p-6 shadow-2xl sm:p-7">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <p
              className={`flex items-center gap-1.5 text-xs font-medium tracking-wide ${
                isYukon ? 'text-[#7FB3D5]' : 'text-[#D49B35]'
              }`}
            >
              <Globe2 className="h-3.5 w-3.5" />
              <span>Offline 3D Wilderness Simulation · {activeReserve.region}</span>
            </p>
            <h1 className="mt-1 font-display text-4xl font-bold tracking-tight text-[#F2EFE9] sm:text-5xl">
              {activeReserve.name}
            </h1>
            <p className="mt-2 max-w-2xl text-xs leading-relaxed text-[#9BB09F] sm:text-sm">
              {isYukon
                ? 'Explore frozen kettle lakes, black spruce taiga, and basalt glacier peaks. Hunt Giant Moose, Tundra Muskox, Polar Bear, Stone\'s Sheep, Wolverine, Lynx, and Arctic birds for Yukon Nuggets — carried southern guns suffer subzero power loss until you forge cold-bore Yukon steel.'
                : 'Stalk Plains Buffalo, Elk, Red Deer, Dall & Bighorn Sheep, Cougar, Grizzly, Whitetail, Turkeys, and 6 Ducks across a live 5-minute day / 5-minute night valley. Earn Dawn Coins, upgrade your timber lodge, and unlock biome outposts.'}
            </p>
          </div>
          <PWAInstallButton />
        </div>

        {/* Reserve Selector */}
        <div className="mt-5">
          <div className="text-xs font-medium text-[#9BB09F]">
            Select Hunting Reserve (Switch Anytime via Atlas Map)
          </div>
          <div className="mt-2 grid gap-3 sm:grid-cols-2">
            {availableReserves.map((res) => {
              const selected = res.id === selectedReserveId;
              const yukonCard = res.id === 'glacier_basin';
              return (
                <button
                  key={res.id}
                  type="button"
                  onClick={() => onSelectReserve(res.id)}
                  className={`flex flex-col items-start rounded-xl border p-3.5 text-left transition-colors ${
                    selected
                      ? yukonCard
                        ? 'border-[#7FB3D5] bg-[#7FB3D5]/15'
                        : 'border-[#D49B35] bg-[#D49B35]/15'
                      : 'border-white/10 bg-[#152019] hover:border-white/25'
                  }`}
                >
                  <div className="flex w-full items-center justify-between text-[11px]">
                    <span
                      className={`flex items-center gap-1.5 font-semibold ${
                        yukonCard ? 'text-[#7FB3D5]' : 'text-[#D49B35]'
                      }`}
                    >
                      {yukonCard ? (
                        <Snowflake className="h-3.5 w-3.5" />
                      ) : (
                        <Trees className="h-3.5 w-3.5" />
                      )}
                      <span>{res.region}</span>
                    </span>
                    <span className="font-mono-tabular text-[#9BB09F]">
                      {res.areaKm2} · {res.currencyShort}
                    </span>
                  </div>
                  <div className="mt-1.5 font-display text-lg font-semibold text-[#F2EFE9]">
                    {res.name}
                  </div>
                  <p className="mt-0.5 text-[11px] text-[#9BB09F]">{res.biome}</p>
                  <p className="mt-1.5 line-clamp-2 text-[11px] text-[#F2EFE9]/80">
                    {res.speciesSummary}
                  </p>
                </button>
              );
            })}
          </div>
        </div>

        {/* 3 Changeable Control Modes */}
        <div className="mt-5">
          <div className="text-xs font-medium text-[#9BB09F]">
            Choose Your Control Scheme (Changeable Anytime)
          </div>
          <div className="mt-2 grid gap-3 sm:grid-cols-3">
            {MODES.map((m) => {
              const active = scheme === m.id;
              return (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => onSelectScheme(m.id)}
                  className={`flex flex-col items-start rounded-xl border p-3 text-left transition-colors ${
                    active
                      ? 'border-[#D49B35] bg-[#D49B35]/15'
                      : 'border-white/10 bg-[#152019] hover:border-white/25'
                  }`}
                >
                  <div className="flex w-full items-center justify-between">
                    {m.icon}
                    <span className="text-[11px] font-medium text-[#D49B35]">{m.subtitle}</span>
                  </div>
                  <span className="mt-1.5 font-display text-base font-semibold text-[#F2EFE9]">
                    {m.label}
                  </span>
                  <span className="mt-0.5 text-[11px] text-[#9BB09F]">{m.detail}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Time of Day + Enter Reserve */}
        <div className="mt-5 flex flex-wrap items-center justify-between gap-4 border-t border-white/10 pt-4">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs text-[#9BB09F]">Atmosphere:</span>
            {(['dawn', 'golden', 'dusk', 'night'] as TimeOfDay[]).map((tod) => (
              <button
                key={tod}
                type="button"
                onClick={() => onSelectTimeOfDay(tod)}
                className={`rounded-lg px-3 py-1.5 text-xs font-medium capitalize transition-colors ${
                  timeOfDay === tod
                    ? 'bg-[#D49B35] text-[#0D1410]'
                    : 'border border-white/10 bg-[#152019] text-[#9BB09F] hover:text-white'
                }`}
              >
                {tod}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={onStart}
            className={`flex items-center gap-2 rounded-xl px-6 py-3 text-sm font-semibold text-[#0D1410] shadow-lg active:scale-95 transition-all whitespace-nowrap ${
              isYukon
                ? 'bg-[#7FB3D5] hover:bg-[#93C3E2]'
                : 'bg-[#D49B35] hover:bg-[#dfa844]'
            }`}
          >
            <Play className="h-4 w-4 fill-current" />
            <span>Enter {activeReserve.name}</span>
          </button>
        </div>
      </div>
    </div>
  );
};
