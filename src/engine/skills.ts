import {
  HunterSkillsState,
  SkillBranch,
  SkillId,
  SkillNodeSpec,
  SkillStatModifiers,
} from '../types/game';

export const SKILL_BRANCH_ORDER: SkillBranch[] = ['stalker', 'marksman', 'survival', 'outfitter'];

export const SKILL_BRANCH_META: Record<
  SkillBranch,
  { label: string; subtitle: string; colorHex: string; accent: SkillNodeSpec['accent'] }
> = {
  stalker: {
    label: 'Stalker',
    subtitle: 'Speed & Silence',
    colorHex: '#3D9E6E',
    accent: 'emerald',
  },
  marksman: {
    label: 'Marksman',
    subtitle: 'Damage & Handling',
    colorHex: '#C84B31',
    accent: 'terracotta',
  },
  survival: {
    label: 'Survival',
    subtitle: 'Health & Pack',
    colorHex: '#5B9CC4',
    accent: 'sky',
  },
  outfitter: {
    label: 'Outfitter',
    subtitle: 'Discounts & Trade',
    colorHex: '#D49B35',
    accent: 'amber',
  },
};

export const SKILL_NODES: SkillNodeSpec[] = [
  // -------------------------------------------------------------------------
  // BRANCH 1: STALKER (Left column — X: 6..24, center 15)
  // -------------------------------------------------------------------------
  {
    id: 'trail_stride',
    name: 'Trail Stride',
    shortStat: 'Movement Speed',
    branch: 'stalker',
    maxRank: 5,
    effectPerRankLabel: '+5% move speed per rank',
    summary: 'Boosts walking, crouched stalking, swimming, and sprinting speed across every terrain.',
    requires: [],
    pointCost: 1,
    x: 14,
    y: 25,
    accent: 'emerald',
  },
  {
    id: 'ghost_step',
    name: 'Ghost Step',
    shortStat: 'Silence',
    branch: 'stalker',
    maxRank: 5,
    effectPerRankLabel: '-11% noise & -9% spook radius',
    summary: 'Quiets footsteps on brush, stone, and snow while shrinking how far shots and blades spook wildlife.',
    requires: [{ id: 'trail_stride', minRank: 1 }],
    pointCost: 2,
    x: 8,
    y: 47,
    accent: 'emerald',
  },
  {
    id: 'soft_landing',
    name: 'Catfall',
    shortStat: 'Quiet Landings',
    branch: 'stalker',
    maxRank: 3,
    effectPerRankLabel: '-22% landing noise & +8% stamina recovery',
    summary: 'Cushions drops off rocks, ridges, and lodge stairs so you move quietly and catch your breath faster.',
    requires: [{ id: 'trail_stride', minRank: 1 }],
    pointCost: 2,
    x: 20,
    y: 47,
    accent: 'emerald',
  },
  {
    id: 'scent_mask',
    name: 'Scent Mask',
    shortStat: 'Lower Alert Radius',
    branch: 'stalker',
    maxRank: 3,
    effectPerRankLabel: '-10% extra spook radius',
    summary: 'Masks your field signature so herds linger closer before bolting from nearby gunfire.',
    requires: [{ id: 'ghost_step', minRank: 2 }],
    pointCost: 3,
    x: 8,
    y: 69,
    accent: 'emerald',
  },
  {
    id: 'wind_runner',
    name: 'Wind Runner',
    shortStat: 'Stealth Pace & Sprint',
    branch: 'stalker',
    maxRank: 3,
    effectPerRankLabel: '+7% crouch pace & -14% sprint drain',
    summary: 'Pairs brisk footing with silent breathing so you close ground longer without exhausting stamina.',
    requires: [
      { id: 'ghost_step', minRank: 2 },
      { id: 'soft_landing', minRank: 1 },
    ],
    pointCost: 4,
    x: 14,
    y: 89,
    accent: 'emerald',
  },

  // -------------------------------------------------------------------------
  // BRANCH 2: MARKSMAN (Mid-Left column — X: 31..46, center 38)
  // -------------------------------------------------------------------------
  {
    id: 'vital_precision',
    name: 'Vital Precision',
    shortStat: 'Damage Dealt',
    branch: 'marksman',
    maxRank: 5,
    effectPerRankLabel: '+8% firearm & melee damage',
    summary: 'Steadier trigger control increases stopping power for every rifle, shotgun, pistol, and blade.',
    requires: [],
    pointCost: 1,
    x: 38,
    y: 25,
    accent: 'terracotta',
  },
  {
    id: 'quick_hands',
    name: 'Quick Hands',
    shortStat: 'Reload Speed',
    branch: 'marksman',
    maxRank: 4,
    effectPerRankLabel: '-11% reload & bolt cycle time',
    summary: 'Speeds up magazine swaps, bolt cycling, and close-range blade follow-up swings.',
    requires: [{ id: 'vital_precision', minRank: 1 }],
    pointCost: 2,
    x: 32,
    y: 47,
    accent: 'terracotta',
  },
  {
    id: 'steady_breath',
    name: 'Steady Breath',
    shortStat: 'Less Weapon Sway',
    branch: 'marksman',
    maxRank: 4,
    effectPerRankLabel: '-16% scope & iron-sight sway',
    summary: 'Calms breathing tremor when holding long shots through high-power alpine scopes.',
    requires: [{ id: 'vital_precision', minRank: 1 }],
    pointCost: 2,
    x: 44,
    y: 47,
    accent: 'terracotta',
  },
  {
    id: 'master_caller',
    name: 'Master Caller',
    shortStat: 'Call Cooldown',
    branch: 'marksman',
    maxRank: 3,
    effectPerRankLabel: '-18% animal call cooldown',
    summary: 'Lets you cycle species calls faster to pull shy elk, deer, geese, and predators into range.',
    requires: [{ id: 'quick_hands', minRank: 1 }],
    pointCost: 3,
    x: 32,
    y: 69,
    accent: 'terracotta',
  },
  {
    id: 'apex_predator',
    name: 'Apex Predator',
    shortStat: 'Vital & Headshot DMG',
    branch: 'marksman',
    maxRank: 3,
    effectPerRankLabel: '+12% vital & headshot bonus damage',
    summary: 'Rewards disciplined shot placement with devastating clean drops on large trophies and predators.',
    requires: [
      { id: 'vital_precision', minRank: 3 },
      { id: 'steady_breath', minRank: 2 },
    ],
    pointCost: 4,
    x: 38,
    y: 89,
    accent: 'terracotta',
  },

  // -------------------------------------------------------------------------
  // BRANCH 3: SURVIVAL (Mid-Right column — X: 54..69, center 62)
  // -------------------------------------------------------------------------
  {
    id: 'iron_constitution',
    name: 'Iron Constitution',
    shortStat: 'Max Health',
    branch: 'survival',
    maxRank: 5,
    effectPerRankLabel: '+15 max HP & +10% health regen',
    summary: 'Builds permanent toughness and boosts passive recovery across every climate and elevation.',
    requires: [],
    pointCost: 1,
    x: 62,
    y: 25,
    accent: 'sky',
  },
  {
    id: 'thick_hide',
    name: 'Thick Hide',
    shortStat: 'Damage Taken',
    branch: 'survival',
    maxRank: 5,
    effectPerRankLabel: '-10% incoming predator damage',
    summary: 'Hardens your stance against charging bears, wolves, cougars, snow leopards, and buffalo.',
    requires: [{ id: 'iron_constitution', minRank: 1 }],
    pointCost: 2,
    x: 56,
    y: 47,
    accent: 'sky',
  },
  {
    id: 'deep_lungs',
    name: 'Deep Lungs',
    shortStat: 'Max Stamina & Regen',
    branch: 'survival',
    maxRank: 4,
    effectPerRankLabel: '+20 max stamina & +14% regen',
    summary: 'Expands endurance reserves for mountain ascents, long sprints, and rapid recovery.',
    requires: [{ id: 'iron_constitution', minRank: 1 }],
    pointCost: 2,
    x: 68,
    y: 47,
    accent: 'sky',
  },
  {
    id: 'apex_resilience',
    name: 'Apex Resilience',
    shortStat: 'Rapid Recovery',
    branch: 'survival',
    maxRank: 3,
    effectPerRankLabel: '+20% regen & -0.8s heal delay',
    summary: 'Cuts the recovery pause after taking predator damage so you bounce back fast in tough country.',
    requires: [{ id: 'thick_hide', minRank: 1 }],
    pointCost: 3,
    x: 56,
    y: 69,
    accent: 'sky',
  },
  {
    id: 'heavy_pack',
    name: 'Big Game Hauler',
    shortStat: 'Big Game Carry Cap',
    branch: 'survival',
    maxRank: 3,
    effectPerRankLabel: '+1 big game carry slot',
    summary: 'Reinforced shoulder rigging lets you haul extra large carcasses—deer, elk, bear, or watercraft—in one trip.',
    requires: [
      { id: 'thick_hide', minRank: 2 },
      { id: 'deep_lungs', minRank: 1 },
    ],
    pointCost: 4,
    x: 62,
    y: 89,
    accent: 'sky',
  },

  // -------------------------------------------------------------------------
  // BRANCH 4: OUTFITTER (Right column — X: 78..94, center 86)
  // -------------------------------------------------------------------------
  {
    id: 'field_barter',
    name: 'Field Barter',
    shortStat: 'Shop Discounts',
    branch: 'outfitter',
    maxRank: 5,
    effectPerRankLabel: '-6% price across shops & upgrades',
    summary: 'Cuts prices on weapons, scopes, vehicles, boat rentals, trader calls, taxidermy fees, and house tiers.',
    requires: [],
    pointCost: 1,
    x: 86,
    y: 25,
    accent: 'amber',
  },
  {
    id: 'butcher_craft',
    name: 'Butcher Craft',
    shortStat: 'Harvest Value',
    branch: 'outfitter',
    maxRank: 4,
    effectPerRankLabel: '+8% carcass sell value',
    summary: 'Cleaner field dressing preserves premium meat and hide quality for bigger Butcher payouts.',
    requires: [{ id: 'field_barter', minRank: 1 }],
    pointCost: 2,
    x: 80,
    y: 47,
    accent: 'amber',
  },
  {
    id: 'trail_mechanic',
    name: 'Trail Mechanic',
    shortStat: 'Vehicle & Boat Speed',
    branch: 'outfitter',
    maxRank: 3,
    effectPerRankLabel: '+9% land vehicle & boat speed',
    summary: 'Tunes engines and hulls for faster transit across open valleys, mountain trails, and lakes.',
    requires: [{ id: 'field_barter', minRank: 1 }],
    pointCost: 2,
    x: 92,
    y: 47,
    accent: 'amber',
  },
  {
    id: 'master_appraiser',
    name: 'Master Appraiser',
    shortStat: 'XP & Contracts',
    branch: 'outfitter',
    maxRank: 3,
    effectPerRankLabel: '+15% XP & +8% contract coins',
    summary: 'Levels up your hunter faster from every harvest and boosts payouts on Writing Desk contracts.',
    requires: [{ id: 'field_barter', minRank: 2 }],
    pointCost: 3,
    x: 86,
    y: 69,
    accent: 'amber',
  },
  {
    id: 'guild_patron',
    name: 'Guild Patron',
    shortStat: 'Elite Trade & Estate',
    branch: 'outfitter',
    maxRank: 2,
    effectPerRankLabel: '-5% extra discount & +12% estate coins',
    summary: 'Unlocks reserve guild favors: deeper store discounts plus larger daily Lodge Estate dividends.',
    requires: [
      { id: 'butcher_craft', minRank: 2 },
      { id: 'master_appraiser', minRank: 2 },
    ],
    pointCost: 4,
    x: 86,
    y: 89,
    accent: 'amber',
  },
];

export const SKILL_NODE_MAP: Record<SkillId, SkillNodeSpec> = SKILL_NODES.reduce(
  (acc, node) => {
    acc[node.id] = node;
    return acc;
  },
  {} as Record<SkillId, SkillNodeSpec>
);

export const ALL_SKILL_IDS: SkillId[] = SKILL_NODES.map((n) => n.id);

export function xpForNextLevel(level: number): number {
  const safe = Math.max(1, Math.floor(level));
  return 115 + (safe - 1) * 80;
}

export function createEmptyRanks(): Record<SkillId, number> {
  return {
    trail_stride: 0,
    ghost_step: 0,
    soft_landing: 0,
    scent_mask: 0,
    wind_runner: 0,
    vital_precision: 0,
    quick_hands: 0,
    steady_breath: 0,
    master_caller: 0,
    apex_predator: 0,
    iron_constitution: 0,
    thick_hide: 0,
    deep_lungs: 0,
    heavy_pack: 0,
    apex_resilience: 0,
    field_barter: 0,
    butcher_craft: 0,
    trail_mechanic: 0,
    master_appraiser: 0,
    guild_patron: 0,
  };
}

export function createDefaultSkillsState(): HunterSkillsState {
  return {
    xp: 0,
    level: 1,
    skillPoints: 2,
    ranks: createEmptyRanks(),
  };
}

export function cloneSkillsState(state: HunterSkillsState): HunterSkillsState {
  return {
    xp: state.xp,
    level: state.level,
    skillPoints: state.skillPoints,
    ranks: { ...state.ranks },
  };
}

export function getSkillPointCost(skillId: SkillId): number {
  return SKILL_NODE_MAP[skillId]?.pointCost ?? 1;
}

export function countSpentSkillPoints(state: HunterSkillsState): number {
  return ALL_SKILL_IDS.reduce(
    (sum, id) => sum + (state.ranks[id] ?? 0) * getSkillPointCost(id),
    0
  );
}

export function countInvestedRanks(state: HunterSkillsState): number {
  return ALL_SKILL_IDS.reduce((sum, id) => sum + (state.ranks[id] ?? 0), 0);
}

export function normalizeSkillsState(
  raw: Partial<HunterSkillsState> | undefined | null,
  fallbackHarvestCount = 0
): HunterSkillsState {
  if (!raw || typeof raw !== 'object') {
    const base = createDefaultSkillsState();
    if (fallbackHarvestCount > 0) {
      let xp = Math.max(0, Math.floor(fallbackHarvestCount * 45));
      let level = 1;
      let points = 2;
      while (xp >= xpForNextLevel(level)) {
        xp -= xpForNextLevel(level);
        level += 1;
        points += 1;
      }
      base.xp = xp;
      base.level = level;
      base.skillPoints = points;
    }
    return base;
  }

  const ranks = createEmptyRanks();
  const rawRanks = (raw.ranks ?? {}) as Partial<Record<SkillId, unknown>>;
  for (const node of SKILL_NODES) {
    const v = rawRanks[node.id];
    ranks[node.id] =
      typeof v === 'number' && Number.isFinite(v)
        ? Math.max(0, Math.min(node.maxRank, Math.floor(v)))
        : 0;
  }

  const level =
    typeof raw.level === 'number' && Number.isFinite(raw.level)
      ? Math.max(1, Math.floor(raw.level))
      : 1;
  const xp =
    typeof raw.xp === 'number' && Number.isFinite(raw.xp)
      ? Math.max(0, Math.floor(raw.xp))
      : 0;
  const spentWeighted = ALL_SKILL_IDS.reduce(
    (s, id) => s + ranks[id] * getSkillPointCost(id),
    0
  );
  const skillPoints =
    typeof raw.skillPoints === 'number' && Number.isFinite(raw.skillPoints)
      ? Math.max(0, Math.floor(raw.skillPoints))
      : Math.max(0, level + 1 - spentWeighted);

  return { xp, level, skillPoints, ranks };
}

export function arePrerequisitesMet(state: HunterSkillsState, node: SkillNodeSpec): boolean {
  return node.requires.every((req) => (state.ranks[req.id] ?? 0) >= req.minRank);
}

export function canUpgradeSkill(state: HunterSkillsState, skillId: SkillId): boolean {
  const node = SKILL_NODE_MAP[skillId];
  if (!node) return false;
  if (state.skillPoints < getSkillPointCost(skillId)) return false;
  if ((state.ranks[skillId] ?? 0) >= node.maxRank) return false;
  return arePrerequisitesMet(state, node);
}

export function formatPrerequisitesLabel(node: SkillNodeSpec, state: HunterSkillsState): string {
  if (node.requires.length === 0) return 'Starter node (always available)';
  return node.requires
    .map((req) => {
      const target = SKILL_NODE_MAP[req.id];
      const cur = state.ranks[req.id] ?? 0;
      const done = cur >= req.minRank;
      return `${target.name} Rank ${req.minRank}${done ? ' (Met)' : ` (${cur}/${req.minRank})`}`;
    })
    .join(' · ');
}

export function computeSkillModifiers(state: HunterSkillsState): SkillStatModifiers {
  const r = state.ranks;
  const trail = r.trail_stride ?? 0;
  const ghost = r.ghost_step ?? 0;
  const catfall = r.soft_landing ?? 0;
  const scent = r.scent_mask ?? 0;
  const wind = r.wind_runner ?? 0;

  const vital = r.vital_precision ?? 0;
  const quick = r.quick_hands ?? 0;
  const steady = r.steady_breath ?? 0;
  const caller = r.master_caller ?? 0;
  const apexPred = r.apex_predator ?? 0;

  const iron = r.iron_constitution ?? 0;
  const hide = r.thick_hide ?? 0;
  const lungs = r.deep_lungs ?? 0;
  const pack = r.heavy_pack ?? 0;
  const apexRes = r.apex_resilience ?? 0;

  const barter = r.field_barter ?? 0;
  const butcher = r.butcher_craft ?? 0;
  const mech = r.trail_mechanic ?? 0;
  const appraiser = r.master_appraiser ?? 0;
  const patron = r.guild_patron ?? 0;

  return {
    moveSpeedMult: 1 + trail * 0.05,
    crouchSpeedMult: 1 + wind * 0.07,
    staminaDrainMult: Math.max(0.4, 1 - wind * 0.14),
    staminaRegenMult: 1 + catfall * 0.08 + lungs * 0.14,
    maxStaminaBonus: lungs * 20,
    maxHealthBonus: iron * 15,
    regenMult: 1 + iron * 0.1 + apexRes * 0.2,
    regenDelayBonusSec: apexRes * 0.8,
    damageDealtMult: 1 + vital * 0.08,
    vitalDamageMult: 1 + apexPred * 0.12,
    reloadTimeMult: Math.max(0.45, 1 - quick * 0.11),
    swayMult: Math.max(0.28, 1 - steady * 0.16),
    callCooldownMult: Math.max(0.38, 1 - caller * 0.18),
    damageTakenMult: Math.max(0.35, 1 - hide * 0.1),
    noiseMult: Math.max(0.28, 1 - ghost * 0.11),
    landingNoiseMult: Math.max(0.28, 1 - catfall * 0.22),
    spookRadiusMult: Math.max(0.3, 1 - ghost * 0.09 - scent * 0.1),
    bigCarryBonus: pack,
    sellValueMult: 1 + butcher * 0.08,
    vehicleSpeedMult: 1 + mech * 0.09,
    discountPct: Math.min(40, barter * 6 + patron * 5),
    xpMult: 1 + appraiser * 0.15,
    contractBonusMult: 1 + appraiser * 0.08,
    estateBonusMult: 1 + patron * 0.12,
  };
}

export function getSkillCurrentBonusLabel(skillId: SkillId, rank: number): string {
  switch (skillId) {
    case 'trail_stride':
      return `+${rank * 5}% movement speed`;
    case 'ghost_step':
      return `-${rank * 11}% noise · -${rank * 9}% spook radius`;
    case 'soft_landing':
      return `-${rank * 22}% landing noise · +${rank * 8}% stamina recovery`;
    case 'scent_mask':
      return `-${rank * 10}% extra spook radius`;
    case 'wind_runner':
      return `+${rank * 7}% crouch pace · -${rank * 14}% sprint drain`;
    case 'vital_precision':
      return `+${rank * 8}% firearm & melee damage`;
    case 'quick_hands':
      return `-${rank * 11}% reload & cycle time`;
    case 'steady_breath':
      return `-${rank * 16}% scope & sight sway`;
    case 'master_caller':
      return `-${rank * 18}% call cooldown`;
    case 'apex_predator':
      return `+${rank * 12}% vital & headshot damage`;
    case 'iron_constitution':
      return `+${rank * 15} max HP · +${rank * 10}% regen`;
    case 'thick_hide':
      return `-${rank * 10}% damage taken`;
    case 'deep_lungs':
      return `+${rank * 20} max stamina · +${rank * 14}% regen`;
    case 'heavy_pack':
      return `+${rank} big game carry slot${rank === 1 ? '' : 's'}`;
    case 'apex_resilience':
      return `+${rank * 20}% regen · -${(rank * 0.8).toFixed(1)}s delay`;
    case 'field_barter':
      return `-${rank * 6}% off all shop & upgrade prices`;
    case 'butcher_craft':
      return `+${rank * 8}% carcass sell value`;
    case 'trail_mechanic':
      return `+${rank * 9}% vehicle & boat top speed`;
    case 'master_appraiser':
      return `+${rank * 15}% XP · +${rank * 8}% contract coins`;
    case 'guild_patron':
      return `-${rank * 5}% extra discount · +${rank * 12}% estate coins`;
  }
}

export function computeDiscountedPrice(basePrice: number, discountPct: number): number {
  if (basePrice <= 0) return 0;
  if (discountPct <= 0) return Math.round(basePrice);
  const clamped = Math.max(0, Math.min(50, discountPct));
  return Math.max(1, Math.round(basePrice * (1 - clamped / 100)));
}

export function addXpToSkills(
  state: HunterSkillsState,
  rawXp: number,
  xpMult = 1
): { next: HunterSkillsState; xpAdded: number; levelsGained: number } {
  const xpAdded = Math.max(1, Math.round(rawXp * Math.max(1, xpMult)));
  let xp = state.xp + xpAdded;
  let level = state.level;
  let skillPoints = state.skillPoints;
  let levelsGained = 0;

  while (xp >= xpForNextLevel(level)) {
    xp -= xpForNextLevel(level);
    level += 1;
    skillPoints += 1;
    levelsGained += 1;
  }

  return {
    next: {
      xp,
      level,
      skillPoints,
      ranks: { ...state.ranks },
    },
    xpAdded,
    levelsGained,
  };
}
