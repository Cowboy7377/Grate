import React from 'react';
import { HudTelemetry, ScopeZoom } from '../types/game';

interface ScopeReticleProps {
  telemetry: HudTelemetry;
  onSelectZoom: (zoom: ScopeZoom | null) => void;
}

export const ScopeReticle: React.FC<ScopeReticleProps> = ({ telemetry, onSelectZoom }) => {
  if (!telemetry.isScoped) {
    return (
      <div className="pointer-events-none fixed inset-0 z-10 flex items-center justify-center">
        <div className="relative h-6 w-6 opacity-75">
          <span className="absolute left-1/2 top-0 h-1.5 w-[1.5px] -translate-x-1/2 bg-[#F2EFE9]" />
          <span className="absolute bottom-0 left-1/2 h-1.5 w-[1.5px] -translate-x-1/2 bg-[#F2EFE9]" />
          <span className="absolute left-0 top-1/2 h-[1.5px] w-1.5 -translate-y-1/2 bg-[#F2EFE9]" />
          <span className="absolute right-0 top-1/2 h-[1.5px] w-1.5 -translate-y-1/2 bg-[#F2EFE9]" />
          {telemetry.rangeTargetSpecies && (
            <span className="absolute left-1/2 top-1/2 h-1.5 w-1.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-[#D49B35]" />
          )}
        </div>
      </div>
    );
  }

  if (!telemetry.hasScopeEquipped) {
    // Iron-sight ADS focus ring when no optical scope is mounted on the active gun
    return (
      <div className="pointer-events-none fixed inset-0 z-10 flex items-center justify-center">
        <svg className="h-24 w-24 opacity-85" viewBox="0 0 100 100">
          <circle cx="50" cy="50" r="22" fill="none" stroke="#F2EFE9" strokeOpacity="0.65" strokeWidth="1.5" />
          <line x1="50" y1="36" x2="50" y2="50" stroke="#D49B35" strokeWidth="2.2" />
          <circle cx="50" cy="50" r="2.2" fill={telemetry.rangeTargetSpecies ? '#C84B31' : '#D49B35'} />
        </svg>

        <div className="pointer-events-auto absolute bottom-[18%] left-1/2 flex -translate-x-1/2 items-center gap-3 rounded-lg border border-white/15 bg-[#0D1410]/90 px-3 py-1.5 text-xs">
          <span className="font-mono-tabular text-[#F2EFE9]">
            {telemetry.rangeDistance !== null ? `${telemetry.rangeDistance}m` : '--- m'}
          </span>
          <span className="text-white/30">·</span>
          <span className="text-[#9BB09F]">Iron Sights (Buy Scope at Weaponsmith)</span>
          <button
            type="button"
            onClick={(e) => {
              e.currentTarget.blur();
              onSelectZoom(null);
            }}
            className="ml-1 rounded px-1.5 py-0.5 text-[11px] text-white/75 hover:bg-white/10"
          >
            Exit
          </button>
        </div>
      </div>
    );
  }

  // Approximate wind drift holdover indicator in screen pixels
  const relWind = Math.sin(((telemetry.windDirectionDeg - telemetry.headingDeg) * Math.PI) / 180);
  const distFactor = telemetry.rangeDistance ? telemetry.rangeDistance / 150 : 0.65;
  const windOffsetPx = Math.round(relWind * telemetry.windSpeedMs * 3.2 * distFactor);

  return (
    <div className="pointer-events-none fixed inset-0 z-10 flex items-center justify-center">
      {/* Optical circular vignette using radial gradient */}
      <div
        className="absolute inset-0"
        style={{
          background:
            'radial-gradient(circle at center, transparent 27%, rgba(8, 12, 10, 0.72) 34%, rgba(6, 9, 7, 0.96) 44%)',
        }}
      />

      {/* Brass Ring & Mil-Dot Reticle SVG */}
      <svg className="relative h-[min(74vw,74vh)] w-[min(74vw,74vh)]" viewBox="0 0 400 400">
        <circle cx="200" cy="200" r="192" fill="none" stroke="#1E2822" strokeWidth="6" />
        <circle cx="200" cy="200" r="188" fill="none" stroke="#D49B35" strokeOpacity="0.45" strokeWidth="1.5" />

        {/* Crosshair Stadia */}
        <line x1="20" y1="200" x2="178" y2="200" stroke="#111613" strokeWidth="2.4" />
        <line x1="222" y1="200" x2="380" y2="200" stroke="#111613" strokeWidth="2.4" />
        <line x1="200" y1="20" x2="200" y2="178" stroke="#111613" strokeWidth="2.4" />
        <line x1="200" y1="222" x2="200" y2="380" stroke="#111613" strokeWidth="2.4" />

        {/* Fine central wires */}
        <line x1="176" y1="200" x2="224" y2="200" stroke="#0F1411" strokeWidth="1" />
        <line x1="200" y1="176" x2="200" y2="224" stroke="#0F1411" strokeWidth="1" />

        {/* Mil-dots (Elevation & Windage) */}
        {[-60, -40, -20, 20, 40, 60].map((d) => (
          <React.Fragment key={d}>
            <circle cx={200 + d} cy="200" r="2.1" fill="#18201B" stroke="#F2EFE9" strokeOpacity="0.55" strokeWidth="0.6" />
            <circle cx="200" cy={200 + d} r="2.1" fill="#18201B" stroke="#F2EFE9" strokeOpacity="0.55" strokeWidth="0.6" />
          </React.Fragment>
        ))}

        {/* Dynamic Wind Holdover Reference Dot */}
        <circle
          cx={200 - windOffsetPx}
          cy={200 + Math.round(distFactor * 8)}
          r="3.2"
          fill="none"
          stroke="#D49B35"
          strokeWidth="1.4"
          strokeOpacity="0.85"
        />

        {/* Illuminated Center Micro-Dot */}
        <circle
          cx="200"
          cy="200"
          r="2.2"
          fill={telemetry.rangeTargetSpecies ? '#C84B31' : '#D49B35'}
        />
      </svg>

      {/* Live Scope Ballistics Readout (bottom of optical circle) */}
      <div className="pointer-events-auto absolute bottom-[15%] left-1/2 flex -translate-x-1/2 items-center gap-3 rounded-lg border border-white/15 bg-[#0D1410]/90 px-3 py-1.5 text-xs">
        <span className="font-mono-tabular text-[#F2EFE9]">
          {telemetry.rangeDistance !== null ? `${telemetry.rangeDistance}m` : '--- m'}
        </span>
        <span className="text-white/30">·</span>
        <span className="font-mono-tabular text-[#9BB09F]">
          Wind {telemetry.windSpeedMs.toFixed(1)} m/s
        </span>
        {telemetry.rangeTargetSpecies && (
          <>
            <span className="text-white/30">·</span>
            <span className="font-medium text-[#D49B35]">{telemetry.rangeTargetSpecies}</span>
          </>
        )}
        <div className="ml-2 flex items-center gap-1 border-l border-white/15 pl-2">
          {telemetry.availableZooms.map((z) => (
            <button
              key={z}
              type="button"
              onClick={(e) => {
                e.currentTarget.blur();
                onSelectZoom(z);
              }}
              className={`rounded px-1.5 py-0.5 font-mono-tabular text-[11px] transition-colors ${
                telemetry.scopeZoom === z
                  ? 'bg-[#D49B35] font-semibold text-[#0D1410]'
                  : 'text-[#9BB09F] hover:text-[#F2EFE9]'
              }`}
            >
              {z}x
            </button>
          ))}
          <button
            type="button"
            onClick={(e) => {
              e.currentTarget.blur();
              onSelectZoom(null);
            }}
            className="ml-1 rounded px-1.5 py-0.5 text-[11px] text-white/70 hover:bg-white/10 hover:text-white"
          >
            Exit
          </button>
        </div>
      </div>
    </div>
  );
};
