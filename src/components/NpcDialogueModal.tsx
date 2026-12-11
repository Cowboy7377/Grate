import React, { useEffect, useState } from 'react';
import { ArrowRight, MessageSquare, Store, X } from 'lucide-react';
import { getShopNpcProfile } from '../engine/shopNpcData';
import { CampStationId, ReserveId } from '../types/game';

interface NpcDialogueModalProps {
  station: CampStationId | null;
  reserveId: ReserveId;
  onOpenService: (station: CampStationId) => void;
  onClose: () => void;
}

export const NpcDialogueModal: React.FC<NpcDialogueModalProps> = ({
  station,
  reserveId,
  onOpenService,
  onClose,
}) => {
  const [selectedTopicId, setSelectedTopicId] = useState<string | null>(null);

  useEffect(() => {
    setSelectedTopicId(null);
  }, [station, reserveId]);

  if (!station || station === 'house') return null;
  const profile = getShopNpcProfile(station, reserveId);
  if (!profile) return null;

  const activeTopic = profile.topics.find((t) => t.id === selectedTopicId) ?? null;

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/75 p-4">
      <div className="w-full max-w-xl overflow-hidden rounded-2xl border border-[#D49B35]/40 bg-[#0D1410] shadow-2xl">
        {/* Header */}
        <div className="flex items-start justify-between gap-3 border-b border-white/10 bg-[#121C16] px-5 py-4">
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <MessageSquare className="h-4 w-4 shrink-0 text-[#D49B35]" />
              <h2 className="font-display text-xl font-semibold text-[#F2EFE9]">
                {profile.npcName}
              </h2>
            </div>
            <p className="mt-0.5 text-xs text-[#9BB09F]">
              {profile.npcRole}
              <span className="mx-1.5 text-white/30">·</span>
              {profile.shopTitle}
              <span className="mx-1.5 text-white/30">·</span>
              {profile.accessKind === 'closed' ? 'Inside Workshop' : 'Open-Air Workshop'}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close dialogue"
            className="rounded-lg border border-white/15 bg-[#0D1410] p-1.5 text-[#9BB09F] hover:border-[#D49B35] hover:text-[#F2EFE9]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Body */}
        <div className="space-y-4 p-5">
          {/* NPC Speech */}
          <div className="rounded-xl border border-white/10 border-l-4 border-l-[#D49B35] bg-[#142019] p-4">
            <div className="text-[11px] font-semibold uppercase tracking-wider text-[#D49B35]">
              {activeTopic ? activeTopic.label : `${profile.npcName} says`}
            </div>
            <p className="mt-1.5 text-sm leading-relaxed text-[#F2EFE9]">
              {activeTopic ? activeTopic.reply : profile.greeting}
            </p>
          </div>

          {/* Interactive Conversation Topics */}
          <div>
            <div className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-[#9BB09F]">
              Ask {profile.npcName}
            </div>
            <div className="space-y-2">
              {profile.topics.map((topic) => {
                const isSelected = topic.id === selectedTopicId;
                return (
                  <button
                    key={topic.id}
                    type="button"
                    onClick={() => setSelectedTopicId(isSelected ? null : topic.id)}
                    className={`flex w-full items-center justify-between gap-2 rounded-xl border px-3.5 py-2.5 text-left text-xs font-medium transition-colors ${
                      isSelected
                        ? 'border-[#D49B35] bg-[#D49B35]/15 text-[#F2EFE9]'
                        : 'border-white/10 bg-[#121C16] text-[#9BB09F] hover:border-white/25 hover:text-[#F2EFE9]'
                    }`}
                  >
                    <span>{topic.label}</span>
                    <ArrowRight
                      className={`h-3.5 w-3.5 shrink-0 ${
                        isSelected ? 'text-[#D49B35]' : 'text-white/30'
                      }`}
                    />
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Footer Actions */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-white/10 bg-[#121C16] px-5 py-3.5">
          <button
            type="button"
            onClick={onClose}
            className="whitespace-nowrap rounded-xl border border-white/15 bg-[#0D1410] px-4 py-2 text-xs font-medium text-[#9BB09F] hover:border-white/30 hover:text-[#F2EFE9]"
          >
            Done Talking
          </button>
          <button
            type="button"
            onClick={() => onOpenService(station)}
            className="flex items-center gap-2 whitespace-nowrap rounded-xl bg-[#D49B35] px-4 py-2 text-xs font-semibold text-[#0D1410] shadow-lg hover:bg-[#e1aa44]"
          >
            <Store className="h-4 w-4" />
            <span>{profile.serviceButtonLabel}</span>
          </button>
        </div>
      </div>
    </div>
  );
};
