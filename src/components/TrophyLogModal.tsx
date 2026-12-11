import React from 'react';
import { Award, Trash2, X } from 'lucide-react';
import { DeviceLayoutInfo } from '../hooks/useDeviceLayout';
import { TrophyEntry } from '../types/game';

interface TrophyLogModalProps {
  open: boolean;
  reserveName: string;
  trophies: TrophyEntry[];
  deviceLayout: DeviceLayoutInfo;
  onClear: () => void;
  onClose: () => void;
}

export const TrophyLogModal: React.FC<TrophyLogModalProps> = ({
  open,
  reserveName,
  trophies,
  deviceLayout,
  onClear,
  onClose,
}) => {
  if (!open) return null;

  const isPhone = deviceLayout.isPhone;
  const bestScore = trophies.reduce((max, t) => Math.max(max, t.score), 0);
  const longestShot = trophies.reduce((max, t) => Math.max(max, t.distanceMeters), 0);

  return (
    <div
      className={`fixed inset-0 z-40 flex items-center justify-center bg-black/75 ${
        isPhone ? 'p-2' : 'p-4'
      }`}
    >
      <div
        className={`w-full max-w-xl overflow-y-auto rounded-2xl border border-white/15 bg-[#111B15] text-[#F2EFE9] shadow-2xl ${
          isPhone ? 'max-h-[94dvh] p-3.5' : 'max-h-[88vh] p-6'
        }`}
      >
        <div
          className={`flex items-center justify-between border-b border-white/10 ${
            isPhone ? 'pb-2.5' : 'pb-4'
          }`}
        >
          <div className="flex items-center gap-2.5 min-w-0">
            <Award className={`shrink-0 text-[#D49B35] ${isPhone ? 'h-4 w-4' : 'h-5 w-5'}`} />
            <div className="min-w-0">
              <h2
                className={`font-display font-semibold tracking-wide truncate ${
                  isPhone ? 'text-lg' : 'text-2xl'
                }`}
              >
                {reserveName} Trophy Ledger
              </h2>
              <p className={`text-[#9BB09F] ${isPhone ? 'text-[11px]' : 'text-xs'}`}>
                Saved locally for this reserve · {trophies.length} harvests
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className={`flex shrink-0 items-center justify-center rounded-xl border border-white/15 bg-white/5 text-[#9BB09F] hover:text-white ${
              isPhone ? 'h-8 w-8' : 'h-10 w-10'
            }`}
            aria-label="Close trophy log"
          >
            <X className={isPhone ? 'h-4 w-4' : 'h-5 w-5'} />
          </button>
        </div>

        <div
          className={`grid grid-cols-3 border-b border-white/10 text-center ${
            isPhone ? 'mt-3 gap-2 pb-3' : 'mt-4 gap-3 pb-4'
          }`}
        >
          <div className={`rounded-xl border border-white/10 bg-[#17241C] ${isPhone ? 'p-2' : 'p-3'}`}>
            <div className="text-[11px] text-[#9BB09F]">Harvests</div>
            <div className={`mt-0.5 font-mono-tabular font-semibold ${isPhone ? 'text-base' : 'text-lg'}`}>
              {trophies.length}
            </div>
          </div>
          <div className={`rounded-xl border border-white/10 bg-[#17241C] ${isPhone ? 'p-2' : 'p-3'}`}>
            <div className="text-[11px] text-[#9BB09F]">Top Score</div>
            <div className={`mt-0.5 font-mono-tabular font-semibold text-[#D49B35] ${isPhone ? 'text-base' : 'text-lg'}`}>
              {bestScore}
            </div>
          </div>
          <div className={`rounded-xl border border-white/10 bg-[#17241C] ${isPhone ? 'p-2' : 'p-3'}`}>
            <div className="text-[11px] text-[#9BB09F]">Best Approach</div>
            <div className={`mt-0.5 font-mono-tabular font-semibold ${isPhone ? 'text-base' : 'text-lg'}`}>
              {longestShot}m
            </div>
          </div>
        </div>

        {trophies.length === 0 ? (
          <div className="py-10 text-center text-sm text-[#9BB09F]">
            No harvests logged yet. Stalk downwind, switch stance with Shift, call game in, and
            take an ethical shot.
          </div>
        ) : (
          <ul className="mt-4 divide-y divide-white/10">
            {trophies.map((entry) => (
              <li key={entry.id} className="flex items-center justify-between py-3 text-sm">
                <div>
                  <div className="font-medium text-[#F2EFE9]">{entry.speciesName}</div>
                  <div className="mt-0.5 text-xs text-[#9BB09F]">
                    {entry.weightKg} kg
                    {entry.antlerPoints ? ` · ${entry.antlerPoints}-pt antlers` : ''}
                    {' · '}
                    <span className="capitalize">{entry.timeOfDay}</span>
                  </div>
                </div>
                <div className="text-right font-mono-tabular">
                  <div className="font-semibold text-[#D49B35]">{entry.score} pts</div>
                  <div className="text-xs text-[#9BB09F]">
                    {new Date(entry.timestamp).toLocaleDateString()}
                  </div>
                </div>
              </li>
            ))}
          </ul>
        )}

        <div className="mt-5 flex items-center justify-between border-t border-white/10 pt-4">
          {trophies.length > 0 ? (
            <button
              type="button"
              onClick={onClear}
              className="flex items-center gap-1.5 text-xs text-[#C84B31] hover:underline"
            >
              <Trash2 className="h-3.5 w-3.5" />
              <span>Clear Ledger</span>
            </button>
          ) : (
            <div />
          )}
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl bg-[#D49B35] px-5 py-2 text-xs font-semibold text-[#0D1410]"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
};
