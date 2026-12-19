import React, { useMemo, useState } from 'react';
import {
  Backpack,
  Beef,
  Car,
  Crosshair,
  Crown,
  Feather,
  Footprints,
  Heart,
  Lock,
  Megaphone,
  Percent,
  RefreshCw,
  RotateCcw,
  Shield,
  Skull,
  Tag,
  Timer,
  VolumeX,
  Wind,
  Zap,
} from 'lucide-react';
import {
  arePrerequisitesMet,
  canUpgradeSkill,
  computeSkillModifiers,
  countInvestedRanks,
  countSpentSkillPoints,
  formatPrerequisitesLabel,
  getSkillCurrentBonusLabel,
  getSkillPointCost,
  SKILL_BRANCH_META,
  SKILL_BRANCH_ORDER,
  SKILL_NODE_MAP,
  SKILL_NODES,
  xpForNextLevel,
} from '../engine/skills';
import { HunterSkillsState, SkillBranch, SkillId, SkillNodeSpec } from '../types/game';

interface SkillTreeChartProps {
  skills: HunterSkillsState;
  compact?: boolean;
  isPhone?: boolean;
  onUpgradeSkill: (skillId: SkillId) => { ok: boolean; msg: string };
  onResetSkills: () => { ok: boolean; msg: string };
  onFeedback?: (res: { ok: boolean; msg: string }) => void;
}

const NODE_ICON_MAP: Record<SkillId, React.ComponentType<{ className?: string }>> = {
  trail_stride: Footprints,
  ghost_step: VolumeX,
  soft_landing: Feather,
  scent_mask: Wind,
  wind_runner: Zap,
  vital_precision: Crosshair,
  quick_hands: RefreshCw,
  steady_breath: Timer,
  master_caller: Megaphone,
  apex_predator: Skull,
  iron_constitution: Heart,
  thick_hide: Shield,
  deep_lungs: Wind,
  heavy_pack: Backpack,
  apex_resilience: Zap,
  field_barter: Tag,
  butcher_craft: Beef,
  trail_mechanic: Car,
  master_appraiser: Percent,
  guild_patron: Crown,
};

const ACCENT_STYLES: Record<
  SkillNodeSpec['accent'],
  {
    text: string;
    borderActive: string;
    bgActive: string;
    pipFill: string;
    btnBg: string;
    tabActive: string;
    lineInvested: string;
  }
> = {
  emerald: {
    text: 'text-[#5BC992]',
    borderActive: 'border-[#3D9E6E]/80',
    bgActive: 'bg-[#172820]',
    pipFill: 'bg-[#3D9E6E]',
    btnBg: 'bg-[#3D9E6E] hover:bg-[#46B07C] text-[#08120C]',
    tabActive: 'bg-[#172820] text-[#5BC992] border-[#3D9E6E]/55',
    lineInvested: 'bg-[#3D9E6E]/75',
  },
  terracotta: {
    text: 'text-[#E37158]',
    borderActive: 'border-[#C84B31]/80',
    bgActive: 'bg-[#261916]',
    pipFill: 'bg-[#C84B31]',
    btnBg: 'bg-[#C84B31] hover:bg-[#D85A3F] text-[#FDF8F6]',
    tabActive: 'bg-[#261916] text-[#E37158] border-[#C84B31]/55',
    lineInvested: 'bg-[#C84B31]/75',
  },
  sky: {
    text: 'text-[#7EC1E8]',
    borderActive: 'border-[#5B9CC4]/80',
    bgActive: 'bg-[#14222B]',
    pipFill: 'bg-[#5B9CC4]',
    btnBg: 'bg-[#5B9CC4] hover:bg-[#6CAED6] text-[#08131A]',
    tabActive: 'bg-[#14222B] text-[#7EC1E8] border-[#5B9CC4]/55',
    lineInvested: 'bg-[#5B9CC4]/75',
  },
  amber: {
    text: 'text-[#E6B24E]',
    borderActive: 'border-[#D49B35]/80',
    bgActive: 'bg-[#241E12]',
    pipFill: 'bg-[#D49B35]',
    btnBg: 'bg-[#D49B35] hover:bg-[#E1AA45] text-[#141008]',
    tabActive: 'bg-[#241E12] text-[#E6B24E] border-[#D49B35]/55',
    lineInvested: 'bg-[#D49B35]/75',
  },
};

type BranchFilter = 'all' | SkillBranch;

interface BranchLayout {
  root: SkillId;
  leftMid: SkillId;
  rightMid: SkillId;
  lower: SkillId;
  lowerCentered?: boolean;
  capstone: SkillId;
}

const BRANCH_LAYOUTS: Record<SkillBranch, BranchLayout> = {
  stalker: {
    root: 'trail_stride',
    leftMid: 'ghost_step',
    rightMid: 'soft_landing',
    lower: 'scent_mask',
    capstone: 'wind_runner',
  },
  marksman: {
    root: 'vital_precision',
    leftMid: 'quick_hands',
    rightMid: 'steady_breath',
    lower: 'master_caller',
    capstone: 'apex_predator',
  },
  survival: {
    root: 'iron_constitution',
    leftMid: 'thick_hide',
    rightMid: 'deep_lungs',
    lower: 'apex_resilience',
    capstone: 'heavy_pack',
  },
  outfitter: {
    root: 'field_barter',
    leftMid: 'butcher_craft',
    rightMid: 'trail_mechanic',
    lower: 'master_appraiser',
    lowerCentered: true,
    capstone: 'guild_patron',
  },
};

// Phone linear order for ultra-tiny 4x5 grid (all 20 visible simultaneously with zero scrolling)
const BRANCH_LINEAR_ORDER: Record<SkillBranch, SkillId[]> = {
  stalker: ['trail_stride', 'ghost_step', 'soft_landing', 'scent_mask', 'wind_runner'],
  marksman: ['vital_precision', 'quick_hands', 'steady_breath', 'master_caller', 'apex_predator'],
  survival: ['iron_constitution', 'thick_hide', 'deep_lungs', 'apex_resilience', 'heavy_pack'],
  outfitter: ['field_barter', 'butcher_craft', 'trail_mechanic', 'master_appraiser', 'guild_patron'],
};

export const SkillTreeChart: React.FC<SkillTreeChartProps> = ({
  skills,
  compact = false,
  isPhone = false,
  onUpgradeSkill,
  onResetSkills,
  onFeedback,
}) => {
  const [selectedId, setSelectedId] = useState<SkillId>('trail_stride');
  const [branchFilter, setBranchFilter] = useState<BranchFilter>('all');
  const [localMsg, setLocalMsg] = useState<{ ok: boolean; msg: string } | null>(null);

  const mods = useMemo(() => computeSkillModifiers(skills), [skills]);
  const spentPoints = useMemo(() => countSpentSkillPoints(skills), [skills]);
  const investedRanks = useMemo(() => countInvestedRanks(skills), [skills]);
  const totalMaxRanks = useMemo(
    () => SKILL_NODES.reduce((sum, n) => sum + n.maxRank, 0),
    []
  );
  const xpNeeded = xpForNextLevel(skills.level);
  const xpPct = Math.max(0, Math.min(100, (skills.xp / Math.max(1, xpNeeded)) * 100));

  const selectedNode = SKILL_NODE_MAP[selectedId];
  const selectedRank = skills.ranks[selectedId] ?? 0;
  const selectedCost = getSkillPointCost(selectedId);
  const selectedAccent = ACCENT_STYLES[selectedNode.accent];
  const selectedUnlocked = arePrerequisitesMet(skills, selectedNode);
  const selectedCanUpgrade = canUpgradeSkill(skills, selectedId);
  const selectedMaxed = selectedRank >= selectedNode.maxRank;

  const visibleBranches =
    branchFilter === 'all' ? SKILL_BRANCH_ORDER : [branchFilter];

  const emitFeedback = (res: { ok: boolean; msg: string }) => {
    if (onFeedback) {
      onFeedback(res);
    } else {
      setLocalMsg(res);
    }
  };

  const handleSelectBranch = (next: BranchFilter) => {
    setBranchFilter(next);
    if (next !== 'all' && SKILL_NODE_MAP[selectedId].branch !== next) {
      const first = SKILL_NODES.find((n) => n.branch === next);
      if (first) setSelectedId(first.id);
    }
  };

  const handleUpgrade = () => {
    const res = onUpgradeSkill(selectedId);
    emitFeedback(res);
  };

  const handleReset = () => {
    const res = onResetSkills();
    emitFeedback(res);
  };

  const connectorColor = (fromId: SkillId, toId: SkillId, accent: SkillNodeSpec['accent']) => {
    const node = SKILL_NODE_MAP[toId];
    const req = node.requires.find((r) => r.id === fromId);
    const reqMet = req ? (skills.ranks[fromId] ?? 0) >= req.minRank : false;
    const invested = reqMet && (skills.ranks[toId] ?? 0) > 0;
    if (invested) return ACCENT_STYLES[accent].lineInvested;
    if (reqMet) return 'bg-white/30';
    return 'bg-white/10';
  };

  // Extremely tiny button for phones (< 640px) so all 20 fit comfortably on screen
  const renderPhoneNode = (id: SkillId) => {
    const node = SKILL_NODE_MAP[id];
    const Icon = NODE_ICON_MAP[id];
    const rank = skills.ranks[id] ?? 0;
    const unlocked = arePrerequisitesMet(skills, node);
    const maxed = rank >= node.maxRank;
    const selected = selectedId === id;
    const acc = ACCENT_STYLES[node.accent];

    return (
      <button
        key={id}
        type="button"
        onClick={() => setSelectedId(id)}
        aria-label={`${node.name} rank ${rank} of ${node.maxRank}`}
        className={`flex min-h-[30px] w-full flex-col justify-between rounded border px-1 py-0.5 text-left transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#D49B35] ${
          selected
            ? `${acc.bgActive} ${acc.borderActive} ring-1 ring-white/30`
            : rank > 0
              ? `${acc.bgActive} border-white/25`
              : unlocked
                ? 'border-white/15 bg-[#16201A]'
                : 'border-white/10 bg-[#101713] opacity-65'
        }`}
      >
        <div className="flex w-full items-center justify-between gap-0.5 leading-none">
          <span className={unlocked ? acc.text : 'text-[#9BB09F]/70'}>
            {unlocked ? (
              <Icon className="h-2.5 w-2.5 shrink-0" />
            ) : (
              <Lock className="h-2 w-2 shrink-0" />
            )}
          </span>
          <span className="flex items-center gap-0.5 font-mono-tabular text-[7px] font-semibold leading-none">
            {!maxed && (
              <span className="text-[#E6B24E]">{node.pointCost}p</span>
            )}
            <span className={maxed ? 'text-[#E6B24E]' : rank > 0 ? 'text-[#F2EFE9]' : 'text-[#9BB09F]'}>
              {rank}/{node.maxRank}
            </span>
          </span>
        </div>

        <div className="mt-0.5 w-full truncate text-[8px] font-semibold leading-[1.05] text-[#F2EFE9]">
          {node.name}
        </div>

        <div className="mt-0.5 flex w-full items-center gap-[1.5px]" aria-hidden="true">
          {Array.from({ length: node.maxRank }).map((_, idx) => (
            <span
              key={idx}
              className={`h-[2px] flex-1 rounded-full ${
                idx < rank ? acc.pipFill : 'bg-white/12'
              }`}
            />
          ))}
        </div>
      </button>
    );
  };

  // Compact branching node for tablet / Mac / Windows (>= 640px) — way smaller than before, zero overlap
  const renderDesktopNode = (id: SkillId, expanded = false) => {
    const node = SKILL_NODE_MAP[id];
    const Icon = NODE_ICON_MAP[id];
    const rank = skills.ranks[id] ?? 0;
    const unlocked = arePrerequisitesMet(skills, node);
    const maxed = rank >= node.maxRank;
    const selected = selectedId === id;
    const acc = ACCENT_STYLES[node.accent];

    return (
      <button
        key={id}
        type="button"
        onClick={() => setSelectedId(id)}
        aria-label={`${node.name} rank ${rank} of ${node.maxRank}`}
        className={`flex w-full min-w-0 flex-col justify-between rounded-md border text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D49B35] ${
          expanded ? 'min-h-[54px] px-2.5 py-2' : 'min-h-[40px] px-1.5 py-1'
        } ${
          selected
            ? `${acc.bgActive} ${acc.borderActive} ring-1 ring-white/25`
            : rank > 0
              ? `${acc.bgActive} border-white/20 hover:border-white/35`
              : unlocked
                ? 'border-white/15 bg-[#16201A] hover:border-white/35'
                : 'border-white/10 bg-[#101713] opacity-70 hover:opacity-95'
        }`}
      >
        <div className="flex w-full items-center justify-between gap-1 leading-none">
          <span className={unlocked ? acc.text : 'text-[#9BB09F]/70'}>
            {unlocked ? (
              <Icon className={expanded ? 'h-3.5 w-3.5 shrink-0' : 'h-2.5 w-2.5 shrink-0'} />
            ) : (
              <Lock className={expanded ? 'h-3.5 w-3.5 shrink-0' : 'h-2.5 w-2.5 shrink-0'} />
            )}
          </span>
          <span className="flex items-center gap-1 font-mono-tabular font-semibold leading-none">
            {!maxed && (
              <span
                className={`${
                  expanded ? 'text-[9.5px]' : 'text-[8px]'
                } text-[#E6B24E]`}
              >
                {node.pointCost}SP
              </span>
            )}
            <span
              className={`${expanded ? 'text-[10px]' : 'text-[8.5px]'} ${
                maxed ? 'text-[#E6B24E]' : rank > 0 ? 'text-[#F2EFE9]' : 'text-[#9BB09F]'
              }`}
            >
              {rank}/{node.maxRank}
            </span>
          </span>
        </div>

        <div className="mt-1 w-full min-w-0">
          <div
            className={`truncate font-semibold leading-tight text-[#F2EFE9] ${
              expanded ? 'text-[11px]' : 'text-[9px] lg:text-[9.5px]'
            }`}
          >
            {node.name}
          </div>
          {expanded && (
            <div className="truncate text-[9.5px] leading-tight text-[#9BB09F]">
              {node.shortStat}
            </div>
          )}
        </div>

        <div className="mt-1 flex w-full items-center gap-0.5" aria-hidden="true">
          {Array.from({ length: node.maxRank }).map((_, idx) => (
            <span
              key={idx}
              className={`${expanded ? 'h-1' : 'h-[2.5px]'} flex-1 rounded-full transition-colors ${
                idx < rank ? acc.pipFill : 'bg-white/10'
              }`}
            />
          ))}
        </div>
      </button>
    );
  };

  const statSummary = [
    { label: 'Move Speed', value: `+${Math.round((mods.moveSpeedMult - 1) * 100)}%`, pct: Math.min(100, ((mods.moveSpeedMult - 1) / 0.25) * 100), bar: 'bg-[#3D9E6E]' },
    { label: 'Silence (Noise)', value: `-${Math.round((1 - mods.noiseMult) * 100)}%`, pct: Math.min(100, ((1 - mods.noiseMult) / 0.55) * 100), bar: 'bg-[#3D9E6E]' },
    { label: 'Spook Radius', value: `-${Math.round((1 - mods.spookRadiusMult) * 100)}%`, pct: Math.min(100, ((1 - mods.spookRadiusMult) / 0.7) * 100), bar: 'bg-[#3D9E6E]' },
    { label: 'Weapon Damage', value: `+${Math.round((mods.damageDealtMult - 1) * 100)}%`, pct: Math.min(100, ((mods.damageDealtMult - 1) / 0.4) * 100), bar: 'bg-[#C84B31]' },
    { label: 'Vital / Head DMG', value: `+${Math.round((mods.vitalDamageMult - 1) * 100)}%`, pct: Math.min(100, ((mods.vitalDamageMult - 1) / 0.36) * 100), bar: 'bg-[#C84B31]' },
    { label: 'Reload Speed', value: `-${Math.round((1 - mods.reloadTimeMult) * 100)}%`, pct: Math.min(100, ((1 - mods.reloadTimeMult) / 0.44) * 100), bar: 'bg-[#C84B31]' },
    { label: 'Weapon Sway', value: `-${Math.round((1 - mods.swayMult) * 100)}%`, pct: Math.min(100, ((1 - mods.swayMult) / 0.64) * 100), bar: 'bg-[#C84B31]' },
    { label: 'Max Health Bonus', value: `+${mods.maxHealthBonus} HP`, pct: Math.min(100, (mods.maxHealthBonus / 75) * 100), bar: 'bg-[#5B9CC4]' },
    { label: 'Damage Taken', value: `-${Math.round((1 - mods.damageTakenMult) * 100)}%`, pct: Math.min(100, ((1 - mods.damageTakenMult) / 0.5) * 100), bar: 'bg-[#5B9CC4]' },
    { label: 'Max Stamina', value: `+${mods.maxStaminaBonus}`, pct: Math.min(100, (mods.maxStaminaBonus / 80) * 100), bar: 'bg-[#5B9CC4]' },
    { label: 'Big Game Carry', value: `${1 + mods.bigCarryBonus} ${1 + mods.bigCarryBonus === 1 ? 'slot' : 'slots'}`, pct: Math.min(100, (mods.bigCarryBonus / 3) * 100), bar: 'bg-[#5B9CC4]' },
    { label: 'Shop Discount', value: `-${mods.discountPct}%`, pct: Math.min(100, (mods.discountPct / 40) * 100), bar: 'bg-[#D49B35]' },
    { label: 'Carcass Value', value: `+${Math.round((mods.sellValueMult - 1) * 100)}%`, pct: Math.min(100, ((mods.sellValueMult - 1) / 0.32) * 100), bar: 'bg-[#D49B35]' },
    { label: 'Vehicle Speed', value: `+${Math.round((mods.vehicleSpeedMult - 1) * 100)}%`, pct: Math.min(100, ((mods.vehicleSpeedMult - 1) / 0.27) * 100), bar: 'bg-[#D49B35]' },
    { label: 'XP Gain', value: `+${Math.round((mods.xpMult - 1) * 100)}%`, pct: Math.min(100, ((mods.xpMult - 1) / 0.45) * 100), bar: 'bg-[#D49B35]' },
  ];

  return (
    <div className="flex flex-col gap-2.5 sm:gap-3.5">
      {/* Top Hunter Level & XP Bar */}
      <div className="flex flex-col gap-2 rounded-xl border border-white/10 bg-[#141E18] p-2.5 sm:flex-row sm:items-center sm:justify-between sm:gap-3 sm:p-3.5">
        <div className="flex min-w-0 flex-1 flex-col gap-1.5">
          <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
            <span className="font-display text-lg font-semibold tracking-wide text-[#F2EFE9] sm:text-2xl">
              Level {skills.level}
            </span>
            <span className="text-[11px] text-white/25" aria-hidden="true">
              ·
            </span>
            <span className="font-mono-tabular text-[11px] font-semibold text-[#E6B24E] sm:text-xs">
              {skills.skillPoints} Skill {skills.skillPoints === 1 ? 'Point' : 'Points'}
            </span>
            <span className="text-[11px] text-white/25" aria-hidden="true">
              ·
            </span>
            <span className="font-mono-tabular text-[11px] text-[#9BB09F] sm:text-xs">
              {investedRanks}/{totalMaxRanks} Ranks
            </span>
          </div>

          <div className="flex items-center gap-2.5">
            <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-white/10 sm:h-2">
              <div
                className="h-full rounded-full bg-[#D49B35] transition-all duration-200"
                style={{ width: `${xpPct}%` }}
              />
            </div>
            <span className="font-mono-tabular shrink-0 text-[10px] text-[#9BB09F] sm:text-[11px]">
              {skills.xp} / {xpNeeded} XP
            </span>
          </div>
        </div>

        <button
          type="button"
          onClick={handleReset}
          disabled={spentPoints === 0}
          className="inline-flex min-h-[34px] shrink-0 items-center justify-center gap-1.5 rounded-lg border border-white/15 bg-white/5 px-3 py-1.5 text-[11px] font-medium text-[#F2EFE9] transition-colors hover:bg-white/10 disabled:cursor-not-allowed disabled:opacity-40 whitespace-nowrap sm:min-h-[40px] sm:px-4 sm:text-xs"
        >
          <RotateCcw className="h-3 w-3 sm:h-3.5 sm:w-3.5" />
          Reset Skills
        </button>
      </div>

      {/* Branch Filter Tabs */}
      <div
        className="touch-scroll-x flex items-center gap-1 overflow-x-auto pb-0.5 no-scrollbar sm:gap-1.5"
        role="tablist"
        aria-label="Filter skill branch"
      >
        <button
          type="button"
          role="tab"
          aria-selected={branchFilter === 'all'}
          onClick={() => handleSelectBranch('all')}
          className={`min-h-[30px] shrink-0 rounded-md border px-2 text-[10px] font-medium transition-colors whitespace-nowrap sm:min-h-[36px] sm:rounded-lg sm:px-3 sm:text-xs ${
            branchFilter === 'all'
              ? 'border-[#D49B35]/60 bg-[#241E12] text-[#F2EFE9]'
              : 'border-white/10 bg-[#141E18] text-[#9BB09F] hover:text-[#F2EFE9]'
          }`}
        >
          All ({SKILL_NODES.length})
        </button>
        {SKILL_BRANCH_ORDER.map((branch) => {
          const meta = SKILL_BRANCH_META[branch];
          const acc = ACCENT_STYLES[meta.accent];
          const active = branchFilter === branch;
          const branchPts = SKILL_NODES.filter((n) => n.branch === branch).reduce(
            (s, n) => s + (skills.ranks[n.id] ?? 0),
            0
          );
          return (
            <button
              key={branch}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => handleSelectBranch(branch)}
              className={`min-h-[30px] shrink-0 rounded-md border px-2 text-[10px] font-medium transition-colors whitespace-nowrap sm:min-h-[36px] sm:rounded-lg sm:px-3 sm:text-xs ${
                active
                  ? acc.tabActive
                  : 'border-white/10 bg-[#141E18] text-[#9BB09F] hover:text-[#F2EFE9]'
              }`}
            >
              {meta.label}
              <span className="ml-1 font-mono-tabular text-[9px] opacity-75 sm:ml-1.5 sm:text-[11px]">
                {branchPts}
              </span>
            </button>
          );
        })}
      </div>

      {!onFeedback && localMsg && (
        <div
          className={`rounded-lg border px-3 py-1.5 text-[11px] sm:px-3.5 sm:py-2 sm:text-xs ${
            localMsg.ok
              ? 'border-[#3D9E6E]/40 bg-[#172820] text-[#B8E8D0]'
              : 'border-[#C84B31]/40 bg-[#261916] text-[#F1C0B5]'
          }`}
        >
          {localMsg.msg}
        </div>
      )}

      {/* Main Split: 100%-Visible Tree (NO horizontal scroll/clipping) + Inspector & Stats */}
      <div
        className={`grid gap-3 sm:gap-3.5 ${
          compact ? 'grid-cols-1 xl:grid-cols-[1.65fr_1fr]' : 'grid-cols-1 lg:grid-cols-[1.7fr_1fr]'
        }`}
      >
        {/* Skill Tree Surface */}
        <div className={`w-full overflow-hidden rounded-xl border border-white/10 bg-[#0F1712] ${isPhone ? 'p-1' : 'p-1.5 sm:p-3'}`}>
          {/* PHONE (portrait <640px OR landscape phone via isPhone): Ultra-tiny 4-column x 5-row grid — ALL 20 skills visible at once */}
          <div className={isPhone ? 'block' : 'sm:hidden'}>
            <div
              className={`grid gap-1 ${
                branchFilter === 'all' ? 'grid-cols-4' : 'mx-auto max-w-[240px] grid-cols-1'
              }`}
            >
              {visibleBranches.map((branch) => {
                const meta = SKILL_BRANCH_META[branch];
                const acc = ACCENT_STYLES[meta.accent];
                const ids = BRANCH_LINEAR_ORDER[branch];
                return (
                  <div key={branch} className="flex min-w-0 flex-col">
                    <div
                      className={`mb-0.5 truncate text-center text-[7.5px] font-semibold uppercase tracking-wide ${acc.text}`}
                    >
                      {meta.label}
                    </div>
                    {ids.map((id, idx) => (
                      <React.Fragment key={id}>
                        {renderPhoneNode(id)}
                        {idx < ids.length - 1 && (
                          <div className="flex justify-center" aria-hidden="true">
                            <span
                              className={`h-1 w-px ${connectorColor(
                                id,
                                ids[idx + 1],
                                meta.accent
                              )}`}
                            />
                          </div>
                        )}
                      </React.Fragment>
                    ))}
                  </div>
                );
              })}
            </div>
          </div>

          {/* TABLET / MAC / WINDOWS (>= 640px and not phone): Compact 4-branch connected tree fitting 100% width */}
          <div className={isPhone ? 'hidden' : 'hidden sm:block'}>
            <div
              className={`grid w-full ${
                branchFilter === 'all'
                  ? 'grid-cols-4 gap-2 lg:gap-2.5'
                  : 'grid-cols-1 mx-auto max-w-[360px]'
              }`}
            >
              {visibleBranches.map((branch) => {
                const meta = SKILL_BRANCH_META[branch];
                const acc = ACCENT_STYLES[meta.accent];
                const layout = BRANCH_LAYOUTS[branch];
                const expanded = branchFilter !== 'all';

                return (
                  <div
                    key={branch}
                    className={`flex min-w-0 flex-col rounded-lg border border-white/[0.06] bg-[#121B16]/70 ${
                      expanded ? 'p-3' : 'p-1.5 lg:p-2'
                    }`}
                  >
                    {/* Branch Title */}
                    <div className="mb-1.5 text-center leading-tight">
                      <div
                        className={`truncate font-semibold tracking-wide ${acc.text} ${
                          expanded ? 'text-xs' : 'text-[10px] lg:text-[11px]'
                        }`}
                      >
                        {meta.label}
                      </div>
                      <div className="truncate text-[8.5px] text-[#9BB09F]/85">
                        {meta.subtitle}
                      </div>
                    </div>

                    {/* Row 1: Root Starter */}
                    <div className={expanded ? 'mx-auto w-[62%]' : 'mx-auto w-[76%]'}>
                      {renderDesktopNode(layout.root, expanded)}
                    </div>

                    {/* Fork Connector: Root -> Left/Right Mid */}
                    <div className="mx-auto flex w-1/2 flex-col items-center" aria-hidden="true">
                      <span
                        className={`h-2 w-px ${
                          (skills.ranks[layout.root] ?? 0) > 0 ? acc.lineInvested : 'bg-white/15'
                        }`}
                      />
                      <span
                        className={`h-px w-full ${
                          (skills.ranks[layout.root] ?? 0) > 0 ? acc.lineInvested : 'bg-white/15'
                        }`}
                      />
                      <div className="flex w-full justify-between">
                        <span
                          className={`h-2 w-px ${connectorColor(
                            layout.root,
                            layout.leftMid,
                            meta.accent
                          )}`}
                        />
                        <span
                          className={`h-2 w-px ${connectorColor(
                            layout.root,
                            layout.rightMid,
                            meta.accent
                          )}`}
                        />
                      </div>
                    </div>

                    {/* Row 2: Dual Branching Siblings */}
                    <div className="grid grid-cols-2 gap-1">
                      {renderDesktopNode(layout.leftMid, expanded)}
                      {renderDesktopNode(layout.rightMid, expanded)}
                    </div>

                    {/* Connector: Row 2 -> Row 3 */}
                    {layout.lowerCentered ? (
                      <div className="flex justify-center" aria-hidden="true">
                        <span
                          className={`h-3 w-px ${connectorColor(
                            layout.root,
                            layout.lower,
                            meta.accent
                          )}`}
                        />
                      </div>
                    ) : (
                      <div className="grid grid-cols-2 gap-1" aria-hidden="true">
                        <div className="flex justify-center">
                          <span
                            className={`h-3 w-px ${connectorColor(
                              layout.leftMid,
                              layout.lower,
                              meta.accent
                            )}`}
                          />
                        </div>
                        <div className="flex justify-center">
                          <span
                            className={`h-3 w-px ${connectorColor(
                              layout.rightMid,
                              layout.capstone,
                              meta.accent
                            )}`}
                          />
                        </div>
                      </div>
                    )}

                    {/* Row 3: Mid Specialist */}
                    {layout.lowerCentered ? (
                      <div className={expanded ? 'mx-auto w-[62%]' : 'mx-auto w-[76%]'}>
                        {renderDesktopNode(layout.lower, expanded)}
                      </div>
                    ) : (
                      <div className="grid grid-cols-2 items-center gap-1">
                        {renderDesktopNode(layout.lower, expanded)}
                        <div className="flex justify-center" aria-hidden="true">
                          <span
                            className={`h-10 w-px ${connectorColor(
                              layout.rightMid,
                              layout.capstone,
                              meta.accent
                            )}`}
                          />
                        </div>
                      </div>
                    )}

                    {/* Merge Connector: Row 3 -> Capstone */}
                    <div className="mx-auto flex w-1/2 flex-col items-center" aria-hidden="true">
                      <div className="flex w-full justify-between">
                        <span
                          className={`h-2 w-px ${connectorColor(
                            layout.lowerCentered ? layout.leftMid : layout.leftMid,
                            layout.capstone,
                            meta.accent
                          )}`}
                        />
                        <span
                          className={`h-2 w-px ${connectorColor(
                            layout.lowerCentered ? layout.lower : layout.rightMid,
                            layout.capstone,
                            meta.accent
                          )}`}
                        />
                      </div>
                      <span
                        className={`h-px w-full ${
                          arePrerequisitesMet(skills, SKILL_NODE_MAP[layout.capstone])
                            ? acc.lineInvested
                            : 'bg-white/15'
                        }`}
                      />
                      <span
                        className={`h-2 w-px ${
                          arePrerequisitesMet(skills, SKILL_NODE_MAP[layout.capstone])
                            ? acc.lineInvested
                            : 'bg-white/15'
                        }`}
                      />
                    </div>

                    {/* Row 4: Branch Capstone */}
                    <div className={expanded ? 'mx-auto w-[62%]' : 'mx-auto w-[76%]'}>
                      {renderDesktopNode(layout.capstone, expanded)}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Right Side: Selected Node Inspector + Active Bonuses Summary */}
        <div className="flex flex-col gap-3 sm:gap-3.5">
          {/* Selected Node Detail */}
          <div className="flex flex-col gap-2.5 rounded-xl border border-white/10 bg-[#141E18] p-3.5 sm:gap-3 sm:p-4">
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <div className="text-[10.5px] text-[#9BB09F] sm:text-[11px]">
                  {SKILL_BRANCH_META[selectedNode.branch].label} · {selectedNode.shortStat}
                </div>
                <h3 className="font-display text-xl font-semibold leading-tight text-[#F2EFE9] sm:text-2xl">
                  {selectedNode.name}
                </h3>
              </div>
              <span className="font-mono-tabular shrink-0 text-xs font-semibold text-[#F2EFE9] sm:text-sm">
                {selectedRank} / {selectedNode.maxRank}
              </span>
            </div>

            <p className="text-xs leading-relaxed text-[#C7D3CA]">
              {selectedNode.summary}
            </p>

            <div className="space-y-1.5 border-t border-white/10 pt-2.5 text-xs">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[#9BB09F]">Current Bonus</span>
                <span className="font-mono-tabular text-right font-medium text-[#F2EFE9]">
                  {selectedRank === 0 ? 'None yet' : getSkillCurrentBonusLabel(selectedId, selectedRank)}
                </span>
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-[#9BB09F]">Per Rank</span>
                <span className={`font-mono-tabular text-right font-medium ${selectedAccent.text}`}>
                  {selectedNode.effectPerRankLabel}
                </span>
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-[#9BB09F]">Rank Cost</span>
                <span className="font-mono-tabular text-right font-semibold text-[#E6B24E]">
                  {selectedMaxed
                    ? 'Maxed'
                    : `${selectedCost} Skill ${selectedCost === 1 ? 'Point' : 'Points'}`}
                </span>
              </div>
              <div className="flex items-start justify-between gap-2">
                <span className="shrink-0 text-[#9BB09F]">Requires</span>
                <span className="text-right text-[11px] text-[#C7D3CA]">
                  {formatPrerequisitesLabel(selectedNode, skills)}
                </span>
              </div>
            </div>

            <button
              type="button"
              onClick={handleUpgrade}
              disabled={!selectedCanUpgrade}
              className={`mt-0.5 inline-flex min-h-[42px] w-full items-center justify-center rounded-lg px-4 py-2 text-xs font-semibold transition-colors whitespace-nowrap disabled:cursor-not-allowed disabled:bg-white/10 disabled:text-[#9BB09F] sm:min-h-[46px] sm:text-sm ${selectedAccent.btnBg}`}
            >
              {selectedMaxed
                ? 'Max Rank Reached'
                : !selectedUnlocked
                  ? 'Locked — Meet Prerequisite'
                  : skills.skillPoints < selectedCost
                    ? `Need ${selectedCost} Skill ${selectedCost === 1 ? 'Point' : 'Points'} (Have ${skills.skillPoints})`
                    : `Upgrade Rank (${selectedCost} ${selectedCost === 1 ? 'Point' : 'Points'})`}
            </button>
          </div>

          {/* Live Active Stats Chart */}
          <div className="flex flex-col gap-2 rounded-xl border border-white/10 bg-[#141E18] p-3.5 sm:gap-2.5 sm:p-4">
            <div className="flex items-baseline justify-between gap-2">
              <h4 className="font-display text-base font-semibold tracking-wide text-[#F2EFE9] sm:text-lg">
                Active Stat Bonuses
              </h4>
              <span className="text-[10.5px] text-[#9BB09F] sm:text-[11px]">Live in world</span>
            </div>

            <div className="grid grid-cols-1 gap-x-4 gap-y-2 border-t border-white/10 pt-2.5 sm:grid-cols-2 lg:grid-cols-1">
              {statSummary.map((row) => (
                <div key={row.label} className="flex flex-col gap-0.5">
                  <div className="flex items-center justify-between text-[11px]">
                    <span className="text-[#C7D3CA]">{row.label}</span>
                    <span className="font-mono-tabular font-semibold text-[#F2EFE9]">
                      {row.value}
                    </span>
                  </div>
                  <div className="h-1.5 w-full overflow-hidden rounded-full bg-white/10">
                    <div
                      className={`h-full rounded-full transition-all duration-200 ${row.bar}`}
                      style={{ width: `${row.pct}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
