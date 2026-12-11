import { BiomeId, ReserveDefinition, ReserveId, ReserveOutpost } from '../types/game';
import {
  CAMP_ELEVATION,
  CAMP_X,
  CAMP_Z,
  CREEK_WATER_LEVEL,
  getCampCoords,
  groundHeightAt,
  TIMBERLINE_OUTPOST_PADS,
  YUKON_OUTPOST_PADS,
} from './terrain';

export const WORLD_RESERVES: ReserveDefinition[] = [
  {
    id: 'timberline',
    name: 'Timberline Reserve',
    region: 'Northern Rockies · 3-Biome Valley',
    biome: 'Center Spawn Island, Golden Plains, Timberline Forest & Rocky Peaks',
    areaKm2: '6.76 km²',
    speciesSummary:
      'Buffalo, Dall & Bighorn Sheep, Mountain Goat, Cougar, Wolf, Elk, Caribou, Bear, Birds & 6 Ducks',
    available: true,
    accentHex: '#D49B35',
    currencyLabel: 'Dawn Coins',
    currencyShort: 'DC',
    watercraftName: 'Cedar Canoe',
    rentalBoatName: 'River Jet Boat',
  },
  {
    id: 'glacier_basin',
    name: 'Yukon Divide',
    region: 'Subarctic · Glacial Basin',
    biome: 'Tundra Lakes Base Camp, Black Spruce Taiga & Glacier Peaks',
    areaKm2: '8.40 km²',
    speciesSummary:
      "Yukon Giant Moose, Tundra Muskox, Arctic Polar Bear, Stone's Sheep, Wolverine, Lynx, Arctic Fox, Ptarmigan, Spruce Grouse & Snow Goose",
    available: true,
    accentHex: '#7FB3D5',
    currencyLabel: 'Yukon Nuggets',
    currencyShort: 'YN',
    watercraftName: 'Arctic Ribbed Kayak',
    rentalBoatName: 'Glacier Jet-Sled Skiff',
  },
  {
    id: 'redwood_foglands',
    name: 'Redwood Foglands',
    region: 'Pacific Coastal Range',
    biome: 'Old-Growth Coast Redwood, Fern Canyons & Mist Ridges',
    areaKm2: '7.20 km²',
    speciesSummary: 'Roosevelt Elk, Blacktail Deer, Cougar, Band-Tailed Pigeon & Wood Ducks',
    available: false,
    accentHex: '#6F9F76',
    currencyLabel: 'Dawn Coins',
    currencyShort: 'DC',
    watercraftName: 'Cedar Canoe',
    rentalBoatName: 'River Jet Boat',
  },
  {
    id: 'prairie_wetlands',
    name: 'Silver Slough Marshes',
    region: 'Central Flyway · Grasslands',
    biome: 'Tallgrass Prairie, Oak Motts & Flooded Timber',
    areaKm2: '6.90 km²',
    speciesSummary: 'Whitetail Buck, Coyote, Wild Turkey & Migratory Waterfowl Flocks',
    available: false,
    accentHex: '#C4A663',
    currencyLabel: 'Dawn Coins',
    currencyShort: 'DC',
    watercraftName: 'Cedar Canoe',
    rentalBoatName: 'River Jet Boat',
  },
];

export const OUTPOST_COORDS = {
  base_camp: { x: CAMP_X, z: CAMP_Z, radius: 36 },
  plains_camp: { x: TIMBERLINE_OUTPOST_PADS[0].x, z: TIMBERLINE_OUTPOST_PADS[0].z, radius: 18 },
  forest_camp: { x: TIMBERLINE_OUTPOST_PADS[1].x, z: TIMBERLINE_OUTPOST_PADS[1].z, radius: 18 },
  mountain_camp: { x: TIMBERLINE_OUTPOST_PADS[2].x, z: TIMBERLINE_OUTPOST_PADS[2].z, radius: 18 },
} as const;

export function getOutpostCoordsForReserve(reserveId: ReserveId) {
  const camp = getCampCoords(reserveId);
  const pads = reserveId === 'glacier_basin' ? YUKON_OUTPOST_PADS : TIMBERLINE_OUTPOST_PADS;
  return {
    base_camp: { x: camp.x, z: camp.z, radius: 36 },
    plains_camp: { x: pads[0].x, z: pads[0].z, radius: 18 },
    forest_camp: { x: pads[1].x, z: pads[1].z, radius: 18 },
    mountain_camp: { x: pads[2].x, z: pads[2].z, radius: 18 },
  };
}

function safeElev(x: number, z: number, reserveId: ReserveId): number {
  return Math.round(Math.max(CREEK_WATER_LEVEL + 1.2, groundHeightAt(x, z, reserveId)));
}

export const TIMBERLINE_OUTPOSTS: ReserveOutpost[] = [
  {
    id: 'base_camp',
    name: 'Center Island Base Camp',
    biome: 'forest',
    x: OUTPOST_COORDS.base_camp.x,
    z: OUTPOST_COORDS.base_camp.z,
    elevation: Math.round(CAMP_ELEVATION),
    alwaysUnlocked: true,
    facilities: 'Home Lodge · Butcher · Weaponsmith · Taxidermist · Boat Dock',
  },
  {
    id: 'plains_camp',
    name: 'Golden Plains Outpost',
    biome: 'plains',
    x: OUTPOST_COORDS.plains_camp.x,
    z: OUTPOST_COORDS.plains_camp.z,
    elevation: safeElev(OUTPOST_COORDS.plains_camp.x, OUTPOST_COORDS.plains_camp.z, 'timberline'),
    alwaysUnlocked: false,
    facilities: 'Vehicle Shop · Native Trapper Call Tent',
  },
  {
    id: 'forest_camp',
    name: 'Timberline Woods Outpost',
    biome: 'forest',
    x: OUTPOST_COORDS.forest_camp.x,
    z: OUTPOST_COORDS.forest_camp.z,
    elevation: safeElev(OUTPOST_COORDS.forest_camp.x, OUTPOST_COORDS.forest_camp.z, 'timberline'),
    alwaysUnlocked: false,
    facilities: 'Vehicle Shop · Native Trapper Call Tent · Rope Bridge',
  },
  {
    id: 'mountain_camp',
    name: 'Alpine Crags Outpost',
    biome: 'mountains',
    x: OUTPOST_COORDS.mountain_camp.x,
    z: OUTPOST_COORDS.mountain_camp.z,
    elevation: safeElev(OUTPOST_COORDS.mountain_camp.x, OUTPOST_COORDS.mountain_camp.z, 'timberline'),
    alwaysUnlocked: false,
    facilities: 'Vehicle Shop · Native Trapper Call Tent',
  },
];

const yukonCamp = getCampCoords('glacier_basin');

export const YUKON_OUTPOSTS: ReserveOutpost[] = [
  {
    id: 'base_camp',
    name: 'Tundra Lakes Base Camp',
    biome: 'plains',
    x: yukonCamp.x,
    z: yukonCamp.z,
    elevation: Math.round(yukonCamp.elev),
    alwaysUnlocked: true,
    facilities: 'Arctic Dome/Manor · Cold-Bore Foundry · Ice-House Butcher · Icebreaker Harbor',
  },
  {
    id: 'plains_camp',
    name: 'Tundra Tarn Outpost',
    biome: 'plains',
    x: YUKON_OUTPOST_PADS[0].x,
    z: YUKON_OUTPOST_PADS[0].z,
    elevation: safeElev(YUKON_OUTPOST_PADS[0].x, YUKON_OUTPOST_PADS[0].z, 'glacier_basin'),
    alwaysUnlocked: false,
    facilities: 'Tracked Rig Depot · Caribou Winter Cache · Frost Rope Bridge',
  },
  {
    id: 'forest_camp',
    name: 'Black Spruce Crossing Depot',
    biome: 'forest',
    x: YUKON_OUTPOST_PADS[1].x,
    z: YUKON_OUTPOST_PADS[1].z,
    elevation: safeElev(YUKON_OUTPOST_PADS[1].x, YUKON_OUTPOST_PADS[1].z, 'glacier_basin'),
    alwaysUnlocked: false,
    facilities: 'Tracked Rig Depot · Caribou Winter Cache · Frost Rope Bridge',
  },
  {
    id: 'mountain_camp',
    name: 'Glacier Pass Outpost',
    biome: 'mountains',
    x: YUKON_OUTPOST_PADS[2].x,
    z: YUKON_OUTPOST_PADS[2].z,
    elevation: safeElev(YUKON_OUTPOST_PADS[2].x, YUKON_OUTPOST_PADS[2].z, 'glacier_basin'),
    alwaysUnlocked: false,
    facilities: 'Tracked Rig Depot · Caribou Winter Cache',
  },
];

export function getOutpostsForReserve(reserveId: ReserveId): ReserveOutpost[] {
  return reserveId === 'glacier_basin' ? YUKON_OUTPOSTS : TIMBERLINE_OUTPOSTS;
}

export function getReserveDefinition(reserveId: ReserveId): ReserveDefinition {
  return WORLD_RESERVES.find((r) => r.id === reserveId) ?? WORLD_RESERVES[0];
}

export function getReserveBiomeLabel(biome: BiomeId, reserveId: ReserveId): string {
  if (reserveId === 'glacier_basin') {
    if (biome === 'plains') return 'Tundra Lakes';
    if (biome === 'mountains') return 'Glacier Peaks';
    return 'Black Spruce Taiga';
  }
  if (biome === 'plains') return 'Golden Plains';
  if (biome === 'mountains') return 'Rocky Mountains';
  return 'Timberline Forest';
}
