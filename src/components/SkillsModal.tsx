import React from 'react';
import { Award, X } from 'lucide-react';
import { DeviceLayoutInfo } from '../hooks/useDeviceLayout';
import { HunterSkillsState, SkillId } from '../types/game';
import { SkillTreeChart } from './SkillTreeChart';

interface SkillsModalProps {
  open: boolean;
  skills: HunterSkillsState;
  deviceLayout: DeviceLayoutInfo;
  onUpgradeSkill: (skillId: SkillId) => { ok: boolean; msg: string };
  onResetSkills: () => { ok: boolean; msg: string };
  onClose: () => void;
}

export const SkillsModal: React.FC<SkillsModalProps> = ({
  open,
  skills,
  deviceLayout,
  onUpgradeSkill,
  onResetSkills,
  onClose,
}) => {
  if (!open) return null;
  const isPhone = deviceLayout.isPhone;
  const shortcutLabel = deviceLayout.isTouchDevice
    ? 'Tap the Skills button anytime'
    : deviceLayout.platformOS === 'mac'
      ? 'Press K or ⌘K anytime'
      : 'Press K or Ctrl+K anytime';

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-2 pt-[max(8px,env(safe-area-inset-top))] pb-[max(8px,env(safe-area-inset-bottom))] pl-[max(8px,env(safe-area-inset-left))] pr-[max(8px,env(safe-area-inset-right))] backdrop-blur-sm sm:p-5"
      role="dialog"
      aria-modal="true"
      aria-label="Hunter Skills"
      onClick={onClose}
    >
      <div
        className={`flex w-full max-w-6xl flex-col overflow-hidden rounded-2xl border border-white/15 bg-[#0D1410] text-[#F2EFE9] shadow-2xl ${
          isPhone ? 'max-h-[94dvh]' : 'max-h-[90dvh]'
        }`}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className={`flex items-center justify-between gap-2 border-b border-white/10 ${isPhone ? 'px-3 py-2' : 'px-4 py-3 sm:px-5 sm:py-3.5'}`}>
          <div className="flex min-w-0 items-center gap-2.5">
            <Award className={`${isPhone ? 'h-4 w-4' : 'h-5 w-5'} shrink-0 text-[#D49B35]`} />
            <div className="min-w-0">
              <h2 className={`font-display font-semibold tracking-wide text-[#F2EFE9] ${isPhone ? 'text-lg leading-tight' : 'text-2xl'}`}>
                Hunter Skills
              </h2>
              <p className={`truncate text-[#9BB09F] ${isPhone ? 'text-[10px]' : 'text-xs'}`}>
                4 branches · 20 perks · {shortcutLabel}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close Skills"
            className={`inline-flex shrink-0 items-center justify-center rounded-lg border border-white/15 bg-white/5 text-[#F2EFE9] transition-colors hover:bg-white/10 ${isPhone ? 'h-8 w-8' : 'h-11 w-11'}`}
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Scrollable Content (smooth iPad/iPhone momentum scroll) */}
        <div className={`touch-scroll-y flex-1 ${isPhone ? 'p-2' : 'p-3.5 sm:p-5'}`}>
          <SkillTreeChart
            skills={skills}
            isPhone={isPhone}
            onUpgradeSkill={onUpgradeSkill}
            onResetSkills={onResetSkills}
          />
        </div>
      </div>
    </div>
  );
};
