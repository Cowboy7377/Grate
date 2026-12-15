import React, { useState } from 'react';
import { Compass, Gamepad2, Globe2, Lock, Mountain, Play, Smartphone, Snowflake, Trees, Zap } from 'lucide-react';
import { getReserveDefinition, WORLD_RESERVES } from '../engine/reserves';
import { DeviceLayoutInfo } from '../hooks/useDeviceLayout';
import { ControlScheme, ReserveId, TimeOfDay } from '../types/game';
import { PWAInstallButton } from './OfflineBadge';

interface StartOverlayProps {
  selectedReserveId: ReserveId;
  scheme: ControlScheme;
  timeOfDay: TimeOfDay;
  deviceLayout: DeviceLayoutInfo;
  onSelectReserve: (id: ReserveId) => { ok: boolean; msg: string } | void;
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
  deviceLayout,
  onSelectReserve,
  onSelectScheme,
  onSelectTimeOfDay,
  onStart,
}) => {
  const [lockError, setLockError] = useState<string | null>(null);

  const activeReserve = getReserveDefinition(selectedReserveId);
  const availableReserves = WORLD_RESERVES;
  const isYukon = selectedReserveId === 'glacier_basin';
  const isTianShan = selectedReserveId === 'tian_shan';
  const isThunderhead = selectedReserveId === 'thunderhead_peaks';
  const isPhone = deviceLayout.isPhone;
  const isPhoneLandscape = deviceLayout.isPhoneLandscape;

  return (
    <div
      className={`fixed inset-0 z-30 flex items-center justify-center overflow-y-auto bg-[#090F0B]/75 ${
        isPhone ? 'p-2' : 'p-4'
      }`}
    >
      <div
        className={`my-auto w-full max-w-4xl rounded-2xl border border-white/15 bg-[#0D1410]/95 shadow-2xl ${
          isPhone ? 'max-h-[94dvh] overflow-y-auto p-3.5' : 'p-6 sm:p-7'
        }`}
      >
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0">
            <p
              className={`flex items-center gap-1.5 font-medium tracking-wide ${
                isPhone ? 'text-[11px]' : 'text-xs'
              } ${
                isYukon
                  ? 'text-[#7FB3D5]'
                  : isTianShan
                    ? 'text-[#3A9D6A]'
                    : isThunderhead
                      ? 'text-[#E2A944]'
                      : 'text-[#D49B35]'
              }`}
            >
              <Globe2 className="h-3.5 w-3.5 shrink-0" />
              <span className="truncate">
                {isPhone
                  ? activeReserve.region
                  : `Offline 3D Wilderness Simulation · ${activeReserve.region}`}
              </span>
            </p>
            <h1
              className={`mt-1 font-display font-bold tracking-tight text-[#F2EFE9] ${
                isPhone ? 'text-2xl' : 'text-4xl sm:text-5xl'
              }`}
            >
              {activeReserve.name}
            </h1>
            <p
              className={`mt-1.5 max-w-2xl leading-relaxed text-[#9BB09F] ${
                isPhone ? 'line-clamp-2 text-[11px]' : 'mt-2 text-xs sm:text-sm'
              }`}
            >
              {isYukon
                ? 'Explore frozen kettle lakes, black spruce taiga, and basalt glacier peaks. Hunt Giant Moose, Tundra Muskox, Polar Bear, Stone\'s Sheep, Wolverine, Lynx, and Arctic birds for Yukon Nuggets — non-native firearms fail on vital hits until you forge Yukon cold-bore steel.'
                : isTianShan
                  ? 'Roam golden steppe plains, lush mainland bamboo groves, and snowy celestial peaks. Track Cape Buffalo, Gemsbok (Oryx), Marco Polo Sheep, Snow Leopard, Siberian Ibex, Moon Bear, Red Panda, and Peafowl for Silk Shillings — non-native guns lose 60% power and fail on vital hits.'
                  : isThunderhead
                    ? 'Sovereign mountain crater featuring a giant central lake, 3 river valleys, 7-level mountain mansions, watchtowers with telescopes, 5 vehicle types, and northern lights at night. Requires Max House (Lv 4) in Timberline, Yukon, & Africa + 1000 DC, 1000 YN, 1000 SS.'
                    : 'Stalk Plains Buffalo, Elk, Red Deer, Dall & Bighorn Sheep, Cougar, Grizzly, Whitetail, Turkeys, and 6 Ducks across a live 5-minute day / 5-minute night valley for Dawn Coins — forge or carry native Timberline firearms for vital shots.'}
            </p>
          </div>
          <PWAInstallButton />
        </div>

        {lockError && (
          <div className="mt-4 flex items-center justify-between rounded-xl border border-[#C84B31] bg-[#C84B31]/15 px-4 py-3 text-xs font-semibold text-[#E87A64]">
            <span>{lockError}</span>
            <button
              type="button"
              onClick={() => setLockError(null)}
              className="text-xs text-[#F2EFE9] hover:underline"
            >
              Dismiss
            </button>
          </div>
        )}

        {/* Reserve Selector */}
        <div className={isPhone ? 'mt-3' : 'mt-5'}>
          <div className={`font-medium text-[#9BB09F] ${isPhone ? 'text-[11px]' : 'text-xs'}`}>
            Select Hunting Reserve (Switch Anytime via Atlas Map)
          </div>
          <div
            className={`mt-2 grid ${
              isPhoneLandscape
                ? 'grid-cols-4 gap-2'
                : isPhone
                  ? 'grid-cols-1 gap-2'
                  : 'gap-3 sm:grid-cols-2 lg:grid-cols-4'
            }`}
          >
            {availableReserves.map((res) => {
              const selected = res.id === selectedReserveId;
              const yukonCard = res.id === 'glacier_basin';
              const tianCard = res.id === 'tian_shan';
              const thunderCard = res.id === 'thunderhead_peaks';
              return (
                <button
                  key={res.id}
                  type="button"
                  onClick={() => {
                    const result = onSelectReserve(res.id);
                    if (result && !result.ok) {
                      setLockError(result.msg);
                      return;
                    }
                    setLockError(null);
                  }}
                  className={`flex flex-col items-start rounded-xl border text-left transition-colors relative ${
                    isPhone ? 'p-2.5' : 'p-3.5'
                  } ${
                    selected
                      ? yukonCard
                        ? 'border-[#7FB3D5] bg-[#7FB3D5]/15'
                        : tianCard
                          ? 'border-[#3A9D6A] bg-[#3A9D6A]/15'
                          : thunderCard
                            ? 'border-[#E2A944] bg-[#E2A944]/15'
                            : 'border-[#D49B35] bg-[#D49B35]/15'
                      : 'border-white/10 bg-[#152019] hover:border-white/25'
                  }`}
                >
                  <div className="flex w-full items-center justify-between text-[11px]">
                    <span
                      className={`flex items-center gap-1.5 font-semibold ${
                        yukonCard
                          ? 'text-[#7FB3D5]'
                          : tianCard
                            ? 'text-[#3A9D6A]'
                            : thunderCard
                              ? 'text-[#E2A944]'
                              : 'text-[#D49B35]'
                      }`}
                    >
                      {yukonCard ? (
                        <Snowflake className="h-3.5 w-3.5" />
                      ) : tianCard ? (
                        <Mountain className="h-3.5 w-3.5" />
                      ) : thunderCard ? (
                        <Zap className="h-3.5 w-3.5" />
                      ) : (
                        <Trees className="h-3.5 w-3.5" />
                      )}
                      <span>{res.region.split(' ')[0]}</span>
                    </span>
                    <span className="font-mono-tabular text-[#9BB09F]">
                      {res.currencyShort}
                    </span>
                  </div>
                  <div
                    className={`mt-1 font-display font-semibold text-[#F2EFE9] ${
                      isPhone ? 'text-sm' : 'mt-1.5 text-base'
                    }`}
                  >
                    {res.name}
                  </div>
                  {thunderCard ? (
                    <div className="mt-1 flex items-center gap-1 rounded bg-[#C84B31]/20 px-1.5 py-0.5 text-[10px] font-bold text-[#E87A64]">
                      <Lock className="h-3 w-3" />
                      <span>Locked: Max House Lv4 (Timberline, Yukon, Africa) + 1000 DC/YN/SS</span>
                    </div>
                  ) : (
                    <p className="mt-0.5 text-[10px] text-[#9BB09F] line-clamp-1">{res.biome}</p>
                  )}
                </button>
              );
            })}
          </div>
        </div>

        {/* 3 Changeable Control Modes */}
        <div className={isPhone ? 'mt-3' : 'mt-5'}>
          <div className={`font-medium text-[#9BB09F] ${isPhone ? 'text-[11px]' : 'text-xs'}`}>
            Choose Your Control Scheme (Changeable Anytime)
          </div>
          <div
            className={`mt-2 grid ${
              isPhoneLandscape
                ? 'grid-cols-3 gap-2'
                : isPhone
                  ? 'grid-cols-3 gap-1.5'
                  : 'gap-3 sm:grid-cols-3'
            }`}
          >
            {MODES.map((m) => {
              const active = scheme === m.id;
              return (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => onSelectScheme(m.id)}
                  className={`flex flex-col items-start rounded-xl border text-left transition-colors ${
                    isPhone ? 'p-2' : 'p-3'
                  } ${
                    active
                      ? 'border-[#D49B35] bg-[#D49B35]/15'
                      : 'border-white/10 bg-[#152019] hover:border-white/25'
                  }`}
                >
                  <div className="flex w-full items-center justify-between gap-1">
                    {m.icon}
                    {!isPhone && (
                      <span className="text-[11px] font-medium text-[#D49B35]">{m.subtitle}</span>
                    )}
                  </div>
                  <span
                    className={`mt-1.5 font-display font-semibold text-[#F2EFE9] ${
                      isPhone ? 'text-xs leading-tight' : 'text-base'
                    }`}
                  >
                    {m.label}
                  </span>
                  {!isPhone && <span className="mt-0.5 text-[11px] text-[#9BB09F]">{m.detail}</span>}
                </button>
              );
            })}
          </div>
        </div>

        {/* Time of Day + Enter Reserve */}
        <div
          className={`flex flex-wrap items-center justify-between border-t border-white/10 ${
            isPhone ? 'mt-3 gap-2.5 pt-3' : 'mt-5 gap-4 pt-4'
          }`}
        >
          <div className="flex items-center gap-1.5">
            <span className={`text-[#9BB09F] ${isPhone ? 'text-[11px]' : 'text-xs'}`}>Time:</span>
            {(['dawn', 'golden', 'dusk', 'night'] as TimeOfDay[]).map((tod) => (
              <button
                key={tod}
                type="button"
                onClick={() => onSelectTimeOfDay(tod)}
                className={`rounded-lg font-medium capitalize transition-colors ${
                  isPhone ? 'px-2 py-1 text-[11px]' : 'px-3 py-1.5 text-xs'
                } ${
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
            className={`flex items-center gap-2 rounded-xl bg-[#D49B35] font-bold text-[#0D1410] hover:bg-[#e0a840] shadow-lg ${
              isPhone ? 'px-5 py-2.5 text-sm' : 'px-8 py-3 text-base'
            }`}
          >
            <Play className="h-4 w-4 fill-current" />
            <span>Enter Wilderness</span>
          </button>
        </div>
      </div>
    </div>
  );
};
