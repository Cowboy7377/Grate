import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Award,
  BookOpen,
  CheckCircle2,
  Clock,
  Coins,
  Compass,
  FileText,
  GitBranch,
  Plus,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import { getReserveBiomeLabel } from '../engine/reserves';
import { getSpeciesAlmanac } from '../engine/shopNpcData';
import { DeviceLayoutInfo } from '../hooks/useDeviceLayout';
import { BiomeId, DeskNote, DeskState, HunterSkillsState, ReserveId, SkillId } from '../types/game';
import { SkillTreeChart } from './SkillTreeChart';

interface WritingDeskModalProps {
  open: boolean;
  reserveId: ReserveId;
  deskState: DeskState;
  contractsRefreshSec: number;
  coins: number;
  currencyLabel: string;
  currencyShort: string;
  houseName: string;
  skills: HunterSkillsState;
  deviceLayout: DeviceLayoutInfo;
  onClaimContract: (contractId: string) => { ok: boolean; msg: string };
  onUpdateNotes: (notes: DeskNote[]) => void;
  onUpgradeSkill: (skillId: SkillId) => { ok: boolean; msg: string };
  onResetSkills: () => { ok: boolean; msg: string };
  onClose: () => void;
}

type DeskTab = 'contracts' | 'skills' | 'almanac' | 'notes';

export const WritingDeskModal: React.FC<WritingDeskModalProps> = ({
  open,
  reserveId,
  deskState,
  contractsRefreshSec,
  coins,
  currencyLabel,
  currencyShort,
  houseName,
  skills,
  deviceLayout,
  onClaimContract,
  onUpdateNotes,
  onUpgradeSkill,
  onResetSkills,
  onClose,
}) => {
  const [tab, setTab] = useState<DeskTab>('contracts');
  const [feedback, setFeedback] = useState<{ ok: boolean; msg: string } | null>(null);
  const feedbackTimerRef = useRef<number | null>(null);

  const [biomeFilter, setBiomeFilter] = useState<'all' | BiomeId>('all');
  const [almanacQuery, setAlmanacQuery] = useState('');

  const [noteTitle, setNoteTitle] = useState('');
  const [noteTag, setNoteTag] = useState('Scouting');
  const [noteBody, setNoteBody] = useState('');

  useEffect(() => {
    return () => {
      if (feedbackTimerRef.current !== null) {
        window.clearTimeout(feedbackTimerRef.current);
      }
    };
  }, []);

  const flashFeedback = (res: { ok: boolean; msg: string }) => {
    setFeedback(res);
    if (feedbackTimerRef.current !== null) {
      window.clearTimeout(feedbackTimerRef.current);
    }
    feedbackTimerRef.current = window.setTimeout(() => {
      feedbackTimerRef.current = null;
      setFeedback(null);
    }, 3400);
  };

  const almanac = useMemo(() => getSpeciesAlmanac(reserveId), [reserveId]);

  const filteredAlmanac = useMemo(() => {
    const q = almanacQuery.trim().toLowerCase();
    return almanac.filter((entry) => {
      if (biomeFilter !== 'all' && entry.biome !== biomeFilter) return false;
      if (!q) return true;
      return (
        entry.name.toLowerCase().includes(q) ||
        entry.biomeLabel.toLowerCase().includes(q) ||
        entry.recommendedWeapon.toLowerCase().includes(q)
      );
    });
  }, [almanac, biomeFilter, almanacQuery]);

  if (!open) return null;

  const isPhone = deviceLayout.isPhone;

  const handleAddNote = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanTitle = noteTitle.trim();
    const cleanBody = noteBody.trim();
    if (!cleanTitle || !cleanBody) {
      flashFeedback({ ok: false, msg: 'Enter both a title and field note entry' });
      return;
    }
    const nextNote: DeskNote = {
      id: `note_${Date.now()}_${Math.floor(Math.random() * 999)}`,
      title: cleanTitle,
      tag: noteTag.trim() || 'Field Log',
      body: cleanBody,
      updatedAt: Date.now(),
    };
    onUpdateNotes([nextNote, ...deskState.notes]);
    setNoteTitle('');
    setNoteBody('');
    flashFeedback({ ok: true, msg: 'Pinned new field note to your desk ledger' });
  };

  const handleDeleteNote = (noteId: string) => {
    onUpdateNotes(deskState.notes.filter((n) => n.id !== noteId));
  };

  return (
    <div
      className={`fixed inset-0 z-40 flex items-center justify-center bg-black/78 ${
        isPhone ? 'p-2' : 'p-4'
      }`}
    >
      <div
        className={`flex w-full flex-col overflow-hidden rounded-2xl border border-[#D49B35]/40 bg-[#0D1410] shadow-2xl ${
          tab === 'skills' ? 'max-w-6xl' : 'max-w-3xl'
        } ${isPhone ? 'max-h-[94dvh]' : 'max-h-[90dvh]'}`}
      >
        {/* Header */}
        <div
          className={`flex flex-wrap items-center justify-between border-b border-white/10 bg-[#121C16] ${
            isPhone ? 'gap-2 px-3 py-2.5' : 'gap-3 px-5 py-4'
          }`}
        >
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <BookOpen className={`shrink-0 text-[#D49B35] ${isPhone ? 'h-4 w-4' : 'h-5 w-5'}`} />
              <h2 className={`font-display font-semibold text-[#F2EFE9] ${isPhone ? 'text-lg' : 'text-xl'}`}>
                Hunter&apos;s Field Desk
              </h2>
            </div>
            <p className={`mt-0.5 text-[#9BB09F] ${isPhone ? 'text-[11px]' : 'text-xs'}`}>
              {houseName}
              <span className="mx-1.5 text-white/30">·</span>
              {deskState.contractsCompletedTotal} Contracts Fulfilled
            </p>
          </div>
          <div className="flex items-center gap-2">
            <div className="flex items-center gap-1.5 rounded-lg border border-[#D49B35]/40 bg-[#0D1410] px-2.5 py-1 font-mono-tabular text-xs font-semibold text-[#D49B35]">
              <Coins className="h-3.5 w-3.5" />
              <span>
                {coins} {currencyShort}
              </span>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close writing desk"
              className="rounded-lg border border-white/15 bg-[#0D1410] p-1.5 text-[#9BB09F] hover:border-[#D49B35] hover:text-[#F2EFE9]"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Navigation Tabs */}
        <div
          className={`flex items-center gap-1.5 border-b border-white/10 bg-[#101914] ${
            isPhone
              ? 'flex-nowrap overflow-x-auto no-scrollbar px-3 py-2'
              : 'flex-wrap gap-2 px-5 py-2.5'
          }`}
        >
          <button
            type="button"
            onClick={() => setTab('contracts')}
            className={`flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
              tab === 'contracts'
                ? 'bg-[#D49B35] text-[#0D1410]'
                : 'bg-[#142019] text-[#9BB09F] hover:text-[#F2EFE9]'
            }`}
          >
            <Award className="h-3.5 w-3.5" />
            <span>Hunting Contracts</span>
          </button>
          <button
            type="button"
            onClick={() => setTab('skills')}
            className={`flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
              tab === 'skills'
                ? 'bg-[#D49B35] text-[#0D1410]'
                : 'bg-[#142019] text-[#9BB09F] hover:text-[#F2EFE9]'
            }`}
          >
            <GitBranch className="h-3.5 w-3.5" />
            <span>Skills Tree</span>
            {skills.skillPoints > 0 && (
              <span
                className={`font-mono-tabular text-[10px] font-bold ${
                  tab === 'skills' ? 'text-[#0D1410]' : 'text-emerald-300'
                }`}
              >
                +{skills.skillPoints} SP
              </span>
            )}
          </button>
          <button
            type="button"
            onClick={() => setTab('almanac')}
            className={`flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
              tab === 'almanac'
                ? 'bg-[#D49B35] text-[#0D1410]'
                : 'bg-[#142019] text-[#9BB09F] hover:text-[#F2EFE9]'
            }`}
          >
            <Compass className="h-3.5 w-3.5" />
            <span>Species Almanac ({almanac.length})</span>
          </button>
          <button
            type="button"
            onClick={() => setTab('notes')}
            className={`flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
              tab === 'notes'
                ? 'bg-[#D49B35] text-[#0D1410]'
                : 'bg-[#142019] text-[#9BB09F] hover:text-[#F2EFE9]'
            }`}
          >
            <FileText className="h-3.5 w-3.5" />
            <span>Field Notes ({deskState.notes.length})</span>
          </button>
        </div>

        {/* Inline Feedback */}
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

        {/* Scrollable Content */}
        <div className={`flex-1 overflow-y-auto ${isPhone ? 'p-3' : 'p-5'}`}>
          {tab === 'contracts' && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-white/10 bg-[#121C16] px-3.5 py-2.5">
                <p className="text-xs text-[#9BB09F]">
                  Contracts rotate automatically every 5 minutes. Sleeping until dawn advances this timer.
                </p>
                <div className="flex items-center gap-1.5 whitespace-nowrap rounded-lg border border-[#D49B35]/35 bg-[#0D1410] px-2.5 py-1 font-mono-tabular text-xs font-semibold text-[#D49B35]">
                  <Clock className="h-3.5 w-3.5" />
                  <span>
                    New contracts in {Math.floor(Math.max(0, contractsRefreshSec) / 60)}:
                    {(Math.max(0, contractsRefreshSec) % 60).toString().padStart(2, '0')}
                  </span>
                </div>
              </div>

              <div className="space-y-3">
                {deskState.contracts.map((contract) => {
                  const pct = Math.min(
                    100,
                    Math.round((contract.currentCount / Math.max(1, contract.targetCount)) * 100)
                  );
                  return (
                    <div
                      key={contract.id}
                      className={`rounded-xl border p-4 ${
                        contract.completed
                          ? 'border-[#D49B35]/60 bg-[#18241C]'
                          : 'border-white/10 bg-[#121C16]'
                      }`}
                    >
                      <div className="flex flex-wrap items-start justify-between gap-3">
                        <div>
                          <div className="flex items-center gap-2">
                            <h3 className="font-display text-base font-semibold text-[#F2EFE9]">
                              {contract.title}
                            </h3>
                            {contract.completed && (
                              <CheckCircle2 className="h-4 w-4 text-emerald-400" />
                            )}
                          </div>
                          <div className="mt-0.5 text-[11px] uppercase tracking-wider text-[#D49B35]">
                            {contract.tier}
                            <span className="mx-1.5 text-white/30">·</span>
                            {contract.biomeHint}
                            <span className="mx-1.5 text-white/30">·</span>
                            {contract.speciesName}
                          </div>
                          <p className="mt-1.5 text-xs text-[#9BB09F]">{contract.brief}</p>
                        </div>

                        <div className="text-right">
                          <div className="font-mono-tabular text-sm font-semibold text-[#D49B35]">
                            +{contract.rewardCoins} {currencyShort}
                          </div>
                          <div className="font-mono-tabular text-[11px] text-[#9BB09F]">
                            {contract.currentCount}/{contract.targetCount} Harvested
                          </div>
                        </div>
                      </div>

                      <div className="mt-3 flex flex-wrap items-center gap-3">
                        <div className="h-2 flex-1 overflow-hidden rounded-full bg-[#0A100D]">
                          <div
                            className={`h-full transition-all ${
                              contract.completed ? 'bg-emerald-400' : 'bg-[#D49B35]'
                            }`}
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                        {contract.completed && !contract.claimed && (
                          <button
                            type="button"
                            onClick={() => flashFeedback(onClaimContract(contract.id))}
                            className="whitespace-nowrap rounded-lg bg-[#D49B35] px-3.5 py-1.5 text-xs font-semibold text-[#0D1410] hover:bg-[#e1aa44]"
                          >
                            Claim +{contract.rewardCoins} {currencyShort} Reward
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {tab === 'skills' && (
            <SkillTreeChart
              skills={skills}
              compact
              onUpgradeSkill={onUpgradeSkill}
              onResetSkills={onResetSkills}
              onFeedback={flashFeedback}
            />
          )}

          {tab === 'almanac' && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-1.5">
                  {(
                    [
                      ['all', 'All Biomes'],
                      ['plains', getReserveBiomeLabel('plains', reserveId)],
                      ['forest', getReserveBiomeLabel('forest', reserveId)],
                      ['mountains', getReserveBiomeLabel('mountains', reserveId)],
                    ] as const
                  ).map(([key, label]) => (
                    <button
                      key={key}
                      type="button"
                      onClick={() => setBiomeFilter(key)}
                      className={`whitespace-nowrap rounded-lg px-2.5 py-1 text-xs font-medium ${
                        biomeFilter === key
                          ? 'bg-[#D49B35] text-[#0D1410]'
                          : 'border border-white/10 bg-[#121C16] text-[#9BB09F] hover:text-[#F2EFE9]'
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>

                <div className="relative min-w-[200px] flex-1 sm:max-w-[240px]">
                  <Search className="pointer-events-none absolute left-2.5 top-2 h-3.5 w-3.5 text-[#9BB09F]" />
                  <input
                    type="text"
                    value={almanacQuery}
                    onChange={(e) => setAlmanacQuery(e.target.value)}
                    placeholder="Search species or rifle..."
                    className="w-full rounded-lg border border-white/15 bg-[#121C16] py-1.5 pl-8 pr-3 text-xs text-[#F2EFE9] placeholder:text-white/35 focus:border-[#D49B35] focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                {filteredAlmanac.map((entry) => (
                  <div
                    key={entry.species}
                    className="rounded-xl border border-white/10 bg-[#121C16] p-3.5"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <h3 className="font-display text-base font-semibold text-[#F2EFE9]">
                          {entry.name}
                        </h3>
                        <div className="text-[11px] text-[#D49B35]">
                          {entry.biomeLabel}
                          <span className="mx-1.5 text-white/30">·</span>
                          {entry.sizeClass === 'big' ? 'Big Game' : 'Small Game'}
                        </div>
                      </div>
                      <div className="text-right font-mono-tabular text-[11px]">
                        <div className="text-[#F2EFE9]">
                          {entry.baseCoins} {currencyShort} Meat
                        </div>
                        <div className="text-[#9BB09F]">
                          {entry.taxidermyFee} {currencyShort} Mount
                        </div>
                      </div>
                    </div>
                    <div className="mt-2 text-[11px] font-medium text-emerald-300/90">
                      Recommended: {entry.recommendedWeapon}
                    </div>
                    <p className="mt-1 text-xs leading-relaxed text-[#9BB09F]">
                      {entry.fieldTip}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          )}

          {tab === 'notes' && (
            <div className="space-y-5">
              <form
                onSubmit={handleAddNote}
                className="space-y-3 rounded-xl border border-white/10 bg-[#121C16] p-4"
              >
                <div className="text-xs font-semibold uppercase tracking-wider text-[#D49B35]">
                  Write New Expedition Note
                </div>
                <div className="grid gap-2.5 sm:grid-cols-3">
                  <input
                    type="text"
                    value={noteTitle}
                    onChange={(e) => setNoteTitle(e.target.value)}
                    placeholder="Title (e.g. Creek Bull Track)"
                    maxLength={64}
                    className="rounded-lg border border-white/15 bg-[#0D1410] px-3 py-1.5 text-xs text-[#F2EFE9] placeholder:text-white/35 focus:border-[#D49B35] focus:outline-none sm:col-span-2"
                  />
                  <input
                    type="text"
                    value={noteTag}
                    onChange={(e) => setNoteTag(e.target.value)}
                    placeholder="Tag (Scouting)"
                    maxLength={24}
                    className="rounded-lg border border-white/15 bg-[#0D1410] px-3 py-1.5 text-xs text-[#F2EFE9] placeholder:text-white/35 focus:border-[#D49B35] focus:outline-none"
                  />
                </div>
                <textarea
                  value={noteBody}
                  onChange={(e) => setNoteBody(e.target.value)}
                  placeholder="Record wind patterns, herd crossings, rifle zeroing, or mount plans..."
                  rows={3}
                  maxLength={360}
                  className="w-full rounded-lg border border-white/15 bg-[#0D1410] px-3 py-2 text-xs text-[#F2EFE9] placeholder:text-white/35 focus:border-[#D49B35] focus:outline-none"
                />
                <div className="flex justify-end">
                  <button
                    type="submit"
                    className="flex items-center gap-1.5 whitespace-nowrap rounded-lg bg-[#D49B35] px-4 py-1.5 text-xs font-semibold text-[#0D1410] hover:bg-[#e1aa44]"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    <span>Pin Note to Desk</span>
                  </button>
                </div>
              </form>

              <div className="space-y-2.5">
                {deskState.notes.map((note) => (
                  <div
                    key={note.id}
                    className="rounded-xl border border-white/10 bg-[#121C16] p-4"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <h3 className="font-display text-base font-semibold text-[#F2EFE9]">
                          {note.title}
                        </h3>
                        <div className="text-[11px] text-[#D49B35]">
                          {note.tag}
                          <span className="mx-1.5 text-white/30">·</span>
                          {new Date(note.updatedAt).toLocaleDateString()}
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleDeleteNote(note.id)}
                        aria-label={`Delete ${note.title}`}
                        className="rounded-lg border border-white/10 bg-[#0D1410] p-1.5 text-[#9BB09F] hover:border-red-400/50 hover:text-red-300"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                    <p className="mt-2 whitespace-pre-wrap text-xs leading-relaxed text-[#9BB09F]">
                      {note.body}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
