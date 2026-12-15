import { WatchtowerLocation } from '../types/game';

export const THUNDERHEAD_WATCHTOWERS: WatchtowerLocation[] = [
  // Hilly + Treed (West)
  {
    id: 'wt_ht_1',
    name: 'Cedar Crest Watchtower',
    biome: 'hilly_treed',
    x: -540,
    z: -195,
    heading: Math.PI * 0.45,
  },
  {
    id: 'wt_ht_2',
    name: 'Pinehurst Ridge Tower',
    biome: 'hilly_treed',
    x: -740,
    z: 280,
    heading: -Math.PI * 0.3,
  },
  // Snowy + Treed (North)
  {
    id: 'wt_st_1',
    name: 'Boreal Sentinel Tower',
    biome: 'snowy_treed',
    x: -185,
    z: -620,
    heading: Math.PI * 0.1,
  },
  {
    id: 'wt_st_2',
    name: 'Frostpine Spire Tower',
    biome: 'snowy_treed',
    x: 240,
    z: -780,
    heading: -Math.PI * 0.15,
  },
  // Just Hilly (East Barren)
  {
    id: 'wt_hb_1',
    name: 'Ironstone Bluff Watchtower',
    biome: 'hilly_barren',
    x: 560,
    z: -210,
    heading: -Math.PI * 0.52,
  },
  {
    id: 'wt_hb_2',
    name: 'Eagle Gorge Overlook Tower',
    biome: 'hilly_barren',
    x: 840,
    z: 210,
    heading: -Math.PI * 0.65,
  },
  // Just Snowy (South Barren Glacier)
  {
    id: 'wt_sb_1',
    name: 'Whiteout Tarn Watchtower',
    biome: 'snowy_barren',
    x: 165,
    z: 620,
    heading: Math.PI * 0.92,
  },
  {
    id: 'wt_sb_2',
    name: 'Thunderhead Glacier Tower',
    biome: 'snowy_barren',
    x: -260,
    z: 860,
    heading: Math.PI * 0.72,
  },
];
