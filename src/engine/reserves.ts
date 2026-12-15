import {
  BiomeId,
  ReserveCurrencyCode,
  ReserveDefinition,
  ReserveId,
  ReserveOutpost,
  WatchtowerLocation,
} from '../types/game';
import {
  THUNDERHEAD_OUTPOST_PADS,
  TIAN_SHAN_OUTPOST_PADS,
  TIMBERLINE_OUTPOST_PADS,
  YUKON_OUTPOST_PADS,
  getCampCoords,
} from './terrain';
import { THUNDERHEAD_WATCHTOWERS } from './watchtowersData';

export interface ReserveOutpostMeta {
  id: string;
  name: string;
  biome: BiomeId;
  npcId: 'ranger' | 'trapper' | 'sherpa' | 'guide' | 'monk' | 'scout';
  npcName: string;
  npcTitle: string;
  description: string;
}

export interface ReserveConfig {
  id: ReserveId;
  name: string;
  subtitle: string;
  currency: ReserveCurrencyCode;
  currencyName: string;
  travelCost: number;
  travelCostCurrency: ReserveCurrencyCode;
  requiresPriorReservesMaxHouse?: boolean;
  ticketCostMulti?: {
    dc: number;
    yn: number;
    ss: number;
  };
  playableRadius: number;
  worldSize: number;
  maxHouseLevel: number;
  areaSqKm: string;
  biomeLabels: Partial<Record<BiomeId, string>>;
  description: string;
  outposts: ReserveOutpostMeta[];
  watchtowers?: WatchtowerLocation[];
}

export { THUNDERHEAD_WATCHTOWERS } from './watchtowersData';

export const RESERVE_CONFIGS: Record<ReserveId, ReserveConfig> = {
  timberline: {
    id: 'timberline',
    name: 'Timberline Reserve',
    subtitle: 'Cascade Foothills & Alpine Peaks',
    currency: 'DC',
    currencyName: 'Dawn Coins',
    travelCost: 0,
    travelCostCurrency: 'DC',
    playableRadius: 680,
    worldSize: 2600,
    maxHouseLevel: 4,
    areaSqKm: '6.76 km²',
    biomeLabels: {
      plains: 'Golden Plains',
      forest: 'Timberline Forest',
      mountains: 'Rocky Mountains',
    },
    description:
      'Temperate foothills, broad golden prairie basins, winding trout creeks, and steep granite mountain basins.',
    outposts: [
      {
        id: 'plains_camp',
        name: 'Prairie Lookout Outpost',
        biome: 'plains',
        npcId: 'ranger',
        npcName: 'Ranger Caleb Vance',
        npcTitle: 'Reserve Wildlife Warden',
        description: 'Prairie ridge cabin overlooking the buffalo flats with bounty contracts.',
      },
      {
        id: 'forest_camp',
        name: 'Old-Growth Trapper Cabin',
        biome: 'forest',
        npcId: 'trapper',
        npcName: 'Jedidiah Boone',
        npcTitle: 'Backcountry Trapper',
        description: 'Deep cedar cabin near the river crossing offering track tips and forest contracts.',
      },
      {
        id: 'mountain_camp',
        name: 'Summit Ridge Station',
        biome: 'mountains',
        npcId: 'sherpa',
        npcName: 'Tenzing Cole',
        npcTitle: 'Alpine Ridge Guide',
        description: 'High-altitude stone shelter perched below the bighorn granite cliffs.',
      },
    ],
  },
  glacier_basin: {
    id: 'glacier_basin',
    name: 'Yukon Divide',
    subtitle: 'Glacial Fjords & Boreal Tundra',
    currency: 'YN',
    currencyName: 'Yukon Nuggets',
    travelCost: 350,
    travelCostCurrency: 'DC',
    playableRadius: 680,
    worldSize: 2600,
    maxHouseLevel: 4,
    areaSqKm: '6.76 km²',
    biomeLabels: {
      plains: 'Arctic Tundra Flats',
      forest: 'Black Spruce Taiga',
      mountains: 'Glacier Peaks',
    },
    description:
      'Bitter subarctic wilderness carved by glaciers, frozen river basins, and rugged tundra ridges. Earns Yukon Nuggets (YN).',
    outposts: [
      {
        id: 'plains_camp',
        name: 'Permafrost Kettle Post',
        biome: 'plains',
        npcId: 'guide',
        npcName: 'Inuk Sorenssen',
        npcTitle: 'Tundra Expedition Guide',
        description: 'Sled-dog and arctic supply outpost set along the frozen muskox flats.',
      },
      {
        id: 'forest_camp',
        name: 'Taiga Boreal Bunkhouse',
        biome: 'forest',
        npcId: 'trapper',
        npcName: 'Maren Lindqvist',
        npcTitle: 'Yukon Fur Trader',
        description: 'Smoke-warmed spruce log cabin nestled inside the moose and lynx taiga.',
      },
      {
        id: 'mountain_camp',
        name: 'Serac Crest Observatory',
        biome: 'mountains',
        npcId: 'sherpa',
        npcName: 'Captain Henrik Borg',
        npcTitle: 'Icefield Mountaineer',
        description: 'Galvanized steel polar bunker anchored on high sheep and polar bear ledges.',
      },
    ],
  },
  tian_shan: {
    id: 'tian_shan',
    name: 'Tian Shan Highlands',
    subtitle: 'Golden Savanna Steppes & Cloud Peaks',
    currency: 'SS',
    currencyName: 'Silk Shillings',
    travelCost: 420,
    travelCostCurrency: 'DC',
    playableRadius: 680,
    worldSize: 2600,
    maxHouseLevel: 4,
    areaSqKm: '6.76 km²',
    biomeLabels: {
      plains: 'Golden Steppe & Savanna',
      forest: 'Jade Bamboo Groves',
      mountains: 'Celestial Peaks',
    },
    description:
      'Sunlit golden plains bordered by emerald bamboo foothills and jagged celestial peaks. Earns Silk Shillings (SS).',
    outposts: [
      {
        id: 'plains_camp',
        name: 'Savanna Caravan Bazaar',
        biome: 'plains',
        npcId: 'scout',
        npcName: 'Tariq Al-Jamil',
        npcTitle: 'Savanna Caravan Scout',
        description: 'Woven canvas pavilion watching over cape buffalo herds and desert antelopes.',
      },
      {
        id: 'forest_camp',
        name: 'Jade Mist Pagoda Post',
        biome: 'forest',
        npcId: 'monk',
        npcName: 'Master Lin Wei',
        npcTitle: 'Grove Sanctuary Keeper',
        description: 'Red-lacquered cedar shrine surrounded by bamboo groves and red pandas.',
      },
      {
        id: 'mountain_camp',
        name: 'Skyline Yurt Sanctuary',
        biome: 'mountains',
        npcId: 'sherpa',
        npcName: 'Batu Khan',
        npcTitle: 'Highland Eagle Master',
        description: 'Warm wool yurt camp perched along the ibex and Marco Polo sheep cliffs.',
      },
    ],
  },
  thunderhead_peaks: {
    id: 'thunderhead_peaks',
    name: 'Thunderhead Peaks',
    subtitle: '4x Alpine Crater, Giant Lake & Sovereign Mountains',
    currency: 'AG',
    currencyName: 'Alpine Gold',
    travelCost: 1000,
    travelCostCurrency: 'DC',
    requiresPriorReservesMaxHouse: true,
    ticketCostMulti: {
      dc: 1000,
      yn: 1000,
      ss: 1000,
    },
    playableRadius: 1360,
    worldSize: 5200,
    maxHouseLevel: 7,
    areaSqKm: '27.04 km²',
    biomeLabels: {
      hilly_treed: 'Hilly Timberlands',
      snowy_treed: 'Snowy Boreal Ridges',
      hilly_barren: 'Barren Rocky Crags',
      snowy_barren: 'Glacier Spires',
    },
    description:
      'Four brutal mountainous biomes surrounding a giant central lake and three river valleys under shimmering Northern Lights. Non-Thunderhead gear suffers an 80% debuff and cannot hit vitals; Thunderhead gear is immune everywhere.',
    outposts: [
      {
        id: 'th_hilly_treed',
        name: 'Timberline Switchback Post',
        biome: 'hilly_treed',
        npcId: 'ranger',
        npcName: 'Warden Garrick Vance',
        npcTitle: 'Timberlands Chief Ranger',
        description: 'Cedar & granite switchback station overlooking steep forested elk ravines.',
      },
      {
        id: 'th_snowy_treed',
        name: 'Frostwood Boreal Outpost',
        biome: 'snowy_treed',
        npcId: 'trapper',
        npcName: 'Astrid Halvorsen',
        npcTitle: 'Subalpine Pack Trapper',
        description: 'Snow-laden timber cabin deep in grizzly and alpine wolf country.',
      },
      {
        id: 'th_hilly_barren',
        name: 'Granite Scree Bunker',
        biome: 'hilly_barren',
        npcId: 'guide',
        npcName: 'Silas Mercer',
        npcTitle: 'Crag Stalking Specialist',
        description: 'Dry-stone cliff outpost perched along sheer rocky ram and ibex ridges.',
      },
      {
        id: 'th_snowy_barren',
        name: 'Whiteout Summit Refuge',
        biome: 'snowy_barren',
        npcId: 'sherpa',
        npcName: 'Klara Lindstrom',
        npcTitle: 'Glacier Mountaineer',
        description: 'Reinforced slate-and-copper ice shelter beneath the highest jagged peaks.',
      },
    ],
    watchtowers: THUNDERHEAD_WATCHTOWERS,
  },
};

export const WORLD_RESERVES: ReserveDefinition[] = [
  {
    id: 'timberline',
    name: 'Timberline Reserve',
    region: 'Pacific Northwest Cascades',
    subtitle: 'Cascade Foothills & Alpine Peaks',
    biome: 'Golden Plains · Timberline Forest · Rocky Mountains',
    areaKm2: '6.76 km²',
    currencyLabel: 'Dawn Coins',
    currencyShort: 'DC',
    watercraftName: 'Cedar Canoe',
    rentalBoatName: 'River Jet Boat',
    available: true,
    speciesSummary: '17 Species · Elk, Whitetail, Plains Buffalo, Bighorn & Dall Sheep, Cougar, Grizzly & Ducks',
    description: RESERVE_CONFIGS.timberline.description,
    maxHouseLevel: 4,
    playableRadius: 680,
    worldSize: 2600,
  },
  {
    id: 'glacier_basin',
    name: 'Yukon Divide',
    region: 'Subarctic Boreal Frontier',
    subtitle: 'Glacial Fjords & Boreal Tundra',
    biome: 'Arctic Tundra · Black Spruce Taiga · Glacier Peaks',
    areaKm2: '6.76 km²',
    currencyLabel: 'Yukon Nuggets',
    currencyShort: 'YN',
    watercraftName: 'Arctic Kayak',
    rentalBoatName: 'Glacier Jet Skiff',
    available: true,
    speciesSummary: '11 Species · Giant Moose, Tundra Muskox, Polar Bear, Stone\'s Sheep, Wolverine & Lynx',
    description: RESERVE_CONFIGS.glacier_basin.description,
    maxHouseLevel: 4,
    playableRadius: 680,
    worldSize: 2600,
  },
  {
    id: 'tian_shan',
    name: 'Tian Shan Highlands',
    region: 'Central Asian & Savanna Sanctuary',
    subtitle: 'Golden Savanna Steppes & Cloud Peaks',
    biome: 'Golden Steppe · Jade Bamboo Groves · Celestial Peaks',
    areaKm2: '6.76 km²',
    currencyLabel: 'Silk Shillings',
    currencyShort: 'SS',
    watercraftName: 'Bamboo Sampan',
    rentalBoatName: 'Jade Jet Boat',
    available: true,
    speciesSummary: '10 Species · Cape Buffalo, Gemsbok, Marco Polo Sheep, Snow Leopard, Ibex & Moon Bear',
    description: RESERVE_CONFIGS.tian_shan.description,
    maxHouseLevel: 4,
    playableRadius: 680,
    worldSize: 2600,
  },
  {
    id: 'thunderhead_peaks',
    name: 'Thunderhead Peaks',
    region: 'Sovereign Mountain Crater (4x Scale)',
    subtitle: 'Giant Central Lake, 3 Rivers & Northern Lights',
    biome: 'Hilly Timberlands · Snowy Ridges · Barren Crags · Glacier Spires',
    areaKm2: '27.04 km²',
    currencyLabel: 'Alpine Gold',
    currencyShort: 'AG',
    watercraftName: 'Alpine Drift Boat',
    rentalBoatName: 'Alpine Jet Cruiser',
    available: true,
    speciesSummary: '16 Exclusive Species · Roosevelt Elk, Grizzly, Alpine Ibex, Chamois, Caribou, Goldeneye & Ducks',
    description: RESERVE_CONFIGS.thunderhead_peaks.description,
    maxHouseLevel: 7,
    playableRadius: 1360,
    worldSize: 5200,
    travelCostMulti: { dc: 1000, yn: 1000, ss: 1000 },
    requiresPriorReservesMaxHouse: true,
    watchtowers: THUNDERHEAD_WATCHTOWERS,
  },
];

export const RESERVE_ORDER: ReserveId[] = [
  'timberline',
  'glacier_basin',
  'tian_shan',
  'thunderhead_peaks',
];

export function getReserveDefinition(reserveId: ReserveId): ReserveDefinition {
  return WORLD_RESERVES.find((r) => r.id === reserveId) ?? WORLD_RESERVES[0];
}

export function getReserveMaxHouseLevel(reserveId: ReserveId): number {
  return RESERVE_CONFIGS[reserveId]?.maxHouseLevel ?? 4;
}

export function getReserveCurrency(reserveId: ReserveId): ReserveCurrencyCode {
  return RESERVE_CONFIGS[reserveId].currency;
}

export function getReserveBiomeLabel(biome: BiomeId, reserveId: ReserveId = 'timberline'): string {
  const map = RESERVE_CONFIGS[reserveId]?.biomeLabels;
  if (map?.[biome]) return map[biome]!;
  if (biome === 'hilly_treed') return 'Hilly Timberlands';
  if (biome === 'snowy_treed') return 'Snowy Boreal Ridges';
  if (biome === 'hilly_barren') return 'Barren Rocky Crags';
  if (biome === 'snowy_barren') return 'Glacier Spires';
  if (biome === 'mountains') return 'Rocky Mountains';
  if (biome === 'plains') return 'Golden Plains';
  return 'Timberline Forest';
}

export function getOutpostMeta(reserveId: ReserveId, outpostId: string): ReserveOutpostMeta | undefined {
  return RESERVE_CONFIGS[reserveId].outposts.find((o) => o.id === outpostId);
}

export function getOutpostsForReserve(reserveId: ReserveId): ReserveOutpost[] {
  const camp = getCampCoords(reserveId);
  const cfg = RESERVE_CONFIGS[reserveId];
  const pads =
    reserveId === 'thunderhead_peaks'
      ? THUNDERHEAD_OUTPOST_PADS
      : reserveId === 'tian_shan'
        ? TIAN_SHAN_OUTPOST_PADS
        : reserveId === 'glacier_basin'
          ? YUKON_OUTPOST_PADS
          : TIMBERLINE_OUTPOST_PADS;

  const baseFacilities =
    reserveId === 'thunderhead_peaks'
      ? 'Base Coastal Lodge · 7-Tier Manor · Weaponsmith · Butcher Pile · Harbor'
      : reserveId === 'glacier_basin'
        ? 'Ice-House Butcher · Cold-Bore Forge · Permafrost Studio · Harbor'
        : reserveId === 'tian_shan'
          ? 'Smokehouse · Big-Game Armory · Kopje Taxidermy · River Pier'
          : 'Lodge · Butcher · Weaponsmith · Taxidermist · Real Estate · Dock';

  const result: ReserveOutpost[] = [
    {
      id: 'base_camp',
      name: `${cfg.name} Base Camp`,
      biome: 'base',
      x: camp.x,
      z: camp.z,
      facilities: baseFacilities,
      alwaysUnlocked: true,
    },
  ];

  for (let i = 0; i < cfg.outposts.length; i++) {
    const meta = cfg.outposts[i];
    const pad = pads.find((p) => p.id === meta.id) ?? pads[i];
    if (!pad) continue;
    result.push({
      id: meta.id,
      name: meta.name,
      biome: meta.biome,
      x: pad.x,
      z: pad.z,
      facilities:
        reserveId === 'thunderhead_peaks'
          ? 'Rockbouncer Outfitter · Native Trapper · Biome Fast-Travel'
          : 'Vehicle Outfitter · Native Call Trader · Biome Fast-Travel',
      alwaysUnlocked: false,
    });
  }

  return result;
}
