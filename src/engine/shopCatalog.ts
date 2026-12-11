import {
  BiomeId,
  ReserveId,
  ScopeSpec,
  SpeciesCallSpec,
  SpeciesId,
  VehicleSpec,
  VehicleSpecId,
  WeaponCategory,
  WeaponSpec,
} from '../types/game';

export function isMeleeCategory(cat?: WeaponCategory | null): boolean {
  return cat === 'knife' || cat === 'dagger' || cat === 'saber';
}

export function roundToSolid5(value: number): number {
  return Math.max(5, Math.round(value / 5) * 5);
}

export const WEAPON_CATALOG: WeaponSpec[] = [
  // =========================================================================
  // TIMBERLINE RESERVE ARMORY
  // =========================================================================
  {
    id: 'rifle_starter',
    name: 'Frontier .243 Carbine',
    category: 'rifle',
    reserveOrigin: 'timberline',
    tier: 1,
    price: 0,
    damage: 58,
    pellets: 1,
    spreadRad: 0.0018,
    maxRange: 340,
    magSize: 4,
    reloadSec: 1.7,
    supportsScope: true,
    desc: 'Iron-sight starter hunting rifle. Accurate on deer; heavier game requires vital placement or multiple hits.',
  },
  {
    id: 'pistol_revolver',
    name: '.357 Trail Revolver',
    category: 'pistol',
    reserveOrigin: 'timberline',
    tier: 1,
    price: 95,
    damage: 52,
    pellets: 1,
    spreadRad: 0.004,
    maxRange: 130,
    magSize: 6,
    reloadSec: 1.5,
    supportsScope: false,
    desc: 'Fast-draw sidearm ideal for aggressive charging wolves, coyotes, and close timber defense.',
  },
  {
    id: 'shotgun_pump',
    name: 'Timberline 12ga Pump',
    category: 'shotgun',
    reserveOrigin: 'timberline',
    tier: 1,
    price: 120,
    damage: 24,
    pellets: 8,
    spreadRad: 0.042,
    maxRange: 85,
    magSize: 5,
    reloadSec: 1.8,
    supportsScope: false,
    desc: '8-pellet 12-gauge spread. Effortless on flying birds, ducks, turkeys, hares, and rushing predators.',
  },
  {
    id: 'rifle_308',
    name: 'Timberline .308 Bolt',
    category: 'rifle',
    reserveOrigin: 'timberline',
    tier: 2,
    price: 210,
    damage: 98,
    pellets: 1,
    spreadRad: 0.001,
    maxRange: 440,
    magSize: 4,
    reloadSec: 1.4,
    supportsScope: true,
    desc: 'High-velocity big-game bolt rifle. Effective on deer and pronghorn; heavy elk, bears, and bison demand multiple vital hits.',
  },
  {
    id: 'pistol_44mag',
    name: 'Grizzly .44 Magnum',
    category: 'pistol',
    reserveOrigin: 'timberline',
    tier: 2,
    price: 240,
    damage: 96,
    pellets: 1,
    spreadRad: 0.0025,
    maxRange: 170,
    magSize: 6,
    reloadSec: 1.4,
    supportsScope: true,
    desc: 'Heavy-frame magnum hunting revolver with vented rib barrel. Punishes charging predators at close range.',
  },
  {
    id: 'shotgun_ou',
    name: 'Silver Creek Over/Under',
    category: 'shotgun',
    reserveOrigin: 'timberline',
    tier: 2,
    price: 290,
    damage: 34,
    pellets: 9,
    spreadRad: 0.032,
    maxRange: 105,
    magSize: 2,
    reloadSec: 1.2,
    supportsScope: false,
    desc: 'Artisan engraved double-barrel 12ga with tight choke barrels and rapid break-action reload.',
  },
  {
    id: 'rifle_338',
    name: 'Apex .338 Alpine Magnum',
    category: 'rifle',
    reserveOrigin: 'timberline',
    tier: 3,
    price: 480,
    damage: 165,
    pellets: 1,
    spreadRad: 0.0004,
    maxRange: 560,
    magSize: 5,
    reloadSec: 1.25,
    supportsScope: true,
    desc: 'Masterwork fluted-barrel alpine magnum. High penetration for heavy elk, mountain rams, bears, and bison.',
  },
  {
    id: 'knife_pocket',
    name: 'Trapper Pocket Knife',
    category: 'knife',
    reserveOrigin: 'timberline',
    tier: 1,
    price: 15,
    damage: 15,
    pellets: 1,
    spreadRad: 0,
    maxRange: 2.9,
    magSize: 0,
    reloadSec: 0.36,
    supportsScope: false,
    desc: 'Light folding steel blade for close emergencies when predators rush inside gun range. Quick slashes.',
  },
  {
    id: 'knife_skinner',
    name: 'Carbon Hunter Knife',
    category: 'knife',
    reserveOrigin: 'timberline',
    tier: 2,
    price: 20,
    damage: 20,
    pellets: 1,
    spreadRad: 0,
    maxRange: 3.1,
    magSize: 0,
    reloadSec: 0.38,
    supportsScope: false,
    desc: 'Forged high-carbon clip-point hunting knife with brass bolster. Reliable side-blade against coyotes & wolves.',
  },
  {
    id: 'dagger_bowie',
    name: 'Outfitter Stiletto Dagger',
    category: 'dagger',
    reserveOrigin: 'timberline',
    tier: 1,
    price: 25,
    damage: 25,
    pellets: 1,
    spreadRad: 0,
    maxRange: 3.3,
    magSize: 0,
    reloadSec: 0.42,
    supportsScope: false,
    desc: 'Balanced double-edged defense dagger built for crisp lunges against charging timber wolves.',
  },
  {
    id: 'dagger_damascus',
    name: 'Damascus Ridge Dagger',
    category: 'dagger',
    reserveOrigin: 'timberline',
    tier: 2,
    price: 30,
    damage: 30,
    pellets: 1,
    spreadRad: 0,
    maxRange: 3.4,
    magSize: 0,
    reloadSec: 0.42,
    supportsScope: false,
    desc: 'Folded Damascus steel dagger with swept brass crossguard. Two strong strikes match a starter carbine shot.',
  },
  {
    id: 'saber_cavalry',
    name: 'Frontier Cavalry Saber',
    category: 'saber',
    reserveOrigin: 'timberline',
    tier: 2,
    price: 35,
    damage: 35,
    pellets: 1,
    spreadRad: 0,
    maxRange: 3.9,
    magSize: 0,
    reloadSec: 0.5,
    supportsScope: false,
    desc: 'Long curved steel saber with brass knuckle-bow guard. Keeps lunging cougars and bears at blade length.',
  },
  {
    id: 'saber_dragoon',
    name: 'Masterwork Dragoon Saber',
    category: 'saber',
    reserveOrigin: 'timberline',
    tier: 3,
    price: 45,
    damage: 45,
    pellets: 1,
    spreadRad: 0,
    maxRange: 4.1,
    magSize: 0,
    reloadSec: 0.52,
    supportsScope: false,
    desc: 'Heavy gilded backcountry saber with wide sweeping reach. Two clean blows rival a frontier hunting rifle.',
  },

  // =========================================================================
  // YUKON DIVIDE COLD-BORE ARSENAL (Zero frost penalty in subarctic Yukon!)
  // =========================================================================
  {
    id: 'yukon_lever_3006',
    name: 'Klondike .30-06 Trapper Lever',
    category: 'rifle',
    reserveOrigin: 'glacier_basin',
    tier: 1,
    price: 105,
    damage: 88,
    pellets: 1,
    spreadRad: 0.0012,
    maxRange: 390,
    magSize: 5,
    reloadSec: 1.25,
    supportsScope: true,
    desc: 'Dry-lubed stainless Arctic lever carbine with frost-proof birch stock. Immune to subzero Yukon powder loss.',
  },
  {
    id: 'yukon_shotgun_10ga',
    name: 'Boreal 10ga Tundra Scattergun',
    category: 'shotgun',
    reserveOrigin: 'glacier_basin',
    tier: 1,
    price: 145,
    damage: 30,
    pellets: 10,
    spreadRad: 0.036,
    maxRange: 105,
    magSize: 5,
    reloadSec: 1.4,
    supportsScope: false,
    desc: 'Heavy 10-gauge cold-bore tundra shotgun throwing 10 steel shot pellets through freezing fog at Snow Geese, Eiders & Grouse.',
  },
  {
    id: 'yukon_revolver_500',
    name: 'Yukon .500 Alaskan Wheelgun',
    category: 'pistol',
    reserveOrigin: 'glacier_basin',
    tier: 2,
    price: 235,
    damage: 130,
    pellets: 1,
    spreadRad: 0.0022,
    maxRange: 185,
    magSize: 5,
    reloadSec: 1.2,
    supportsScope: true,
    desc: 'Cryo-treated five-shot .500 magnum bush revolver engineered to halt charging Wolverines & Polar Bears.',
  },
  {
    id: 'yukon_bolt_338',
    name: 'Kluane .338 Frost-Fluted Bolt',
    category: 'rifle',
    reserveOrigin: 'glacier_basin',
    tier: 2,
    price: 275,
    damage: 148,
    pellets: 1,
    spreadRad: 0.0007,
    maxRange: 490,
    magSize: 5,
    reloadSec: 1.15,
    supportsScope: true,
    desc: 'Snow-wrap fluted stainless barrel with cryogenic free-float chassis. Anchors Giant Moose & Stone\'s Sheep effortlessly.',
  },
  {
    id: 'yukon_guide_4570',
    name: 'Glacier .45-70 Guide Rifle',
    category: 'rifle',
    reserveOrigin: 'glacier_basin',
    tier: 2,
    price: 350,
    damage: 185,
    pellets: 1,
    spreadRad: 0.0009,
    maxRange: 430,
    magSize: 4,
    reloadSec: 1.2,
    supportsScope: true,
    desc: 'Thick-jacketed heavy-grain Arctic guide rifle built to punch cleanly through Muskox horn bosses and Polar Bear shoulders.',
  },
  {
    id: 'yukon_magnum_375',
    name: 'Arctic .375 H&H Alpine Magnum',
    category: 'rifle',
    reserveOrigin: 'glacier_basin',
    tier: 3,
    price: 540,
    damage: 235,
    pellets: 1,
    spreadRad: 0.0003,
    maxRange: 620,
    magSize: 5,
    reloadSec: 1.05,
    supportsScope: true,
    desc: 'Masterwork subarctic extreme-range magnum with frozen-gas brake & white laminate stock. Zero crosswind loss in Yukon.',
  },
  {
    id: 'yukon_bowie',
    name: 'Cryo-Steel Ice Bowie',
    category: 'dagger',
    reserveOrigin: 'glacier_basin',
    tier: 2,
    price: 35,
    damage: 38,
    pellets: 1,
    spreadRad: 0,
    maxRange: 3.4,
    magSize: 0,
    reloadSec: 0.36,
    supportsScope: false,
    desc: 'Temper-forged frost stainless Arctic Bowie knife with antler grip. Punishes lunging Lynx and Wolverines silently.',
  },
  {
    id: 'yukon_hatchet_saber',
    name: 'Yukon Trapper Tomahawk-Saber',
    category: 'saber',
    reserveOrigin: 'glacier_basin',
    tier: 3,
    price: 55,
    damage: 58,
    pellets: 1,
    spreadRad: 0,
    maxRange: 4.1,
    magSize: 0,
    reloadSec: 0.45,
    supportsScope: false,
    desc: 'Balanced long-reach subarctic ice blade with etched steel guard. Stops charging northern predators without noise.',
  },
];

export const SCOPE_CATALOG: ScopeSpec[] = [
  {
    id: 'scope_2_4x',
    name: '2-4x Stalker Optic',
    reserveOrigin: 'timberline',
    price: 85,
    zoomLevels: [2, 4],
    maxZoom: 4,
    desc: 'Compact brass-ring variable scope for woodland & plains stalking.',
  },
  {
    id: 'scope_4_8x',
    name: '4-8x Marksman Glass',
    reserveOrigin: 'timberline',
    price: 210,
    zoomLevels: [4, 8],
    maxZoom: 8,
    desc: 'Illuminated mil-dot reticle with crisp crosswind holdover.',
  },
  {
    id: 'scope_8_16x',
    name: '8-16x Summit Long-Range',
    reserveOrigin: 'timberline',
    price: 420,
    zoomLevels: [4, 8, 12, 16],
    maxZoom: 16,
    desc: 'Precision 56mm objective optic engineered for across-the-valley mountain sheep shots.',
  },
  // Yukon Divide Nitrogen-Purged Cryo Optics
  {
    id: 'scope_cryo_3_9x',
    name: '3-9x Cryo Stalker Optic',
    reserveOrigin: 'glacier_basin',
    price: 115,
    zoomLevels: [3, 6, 9],
    maxZoom: 9,
    desc: 'Nitrogen-purged arctic lens coated against ice-crystal fogging in Yukon spruce taiga.',
  },
  {
    id: 'scope_glacier_6_24x',
    name: '6-24x Glacier Summit Glass',
    reserveOrigin: 'glacier_basin',
    price: 460,
    zoomLevels: [6, 12, 16, 24],
    maxZoom: 24,
    desc: 'Extreme-range cold-sealed sapphire objective for cross-glacier Stone\'s Sheep and Moose shots.',
  },
];

export const MOTOR_BOAT_RENTAL_PRICE = 65;

export const VEHICLE_CATALOG: Record<VehicleSpecId, VehicleSpec> = {
  // Timberline Reserve Fleet
  paddle_boat: {
    id: 'paddle_boat',
    name: 'Cedar Paddle Canoe',
    shortName: 'Canoe',
    kind: 'water',
    reserveOrigin: 'timberline',
    speedMs: 12.6,
    bigCap: 2,
    smallCap: 6,
    maxCargoUnits: 6,
    priceCoins: 0,
    carriesCanoe: false,
    desc: 'Free handcrafted cedar canoe at Base Camp Dock & strapped to land vehicles. Holds 2 Big or 6 Tiny game.',
  },
  motor_boat: {
    id: 'motor_boat',
    name: 'River Jet Motor Boat',
    shortName: 'Jet Boat',
    kind: 'water',
    reserveOrigin: 'timberline',
    speedMs: 31.8,
    bigCap: 4,
    smallCap: 12,
    maxCargoUnits: 12,
    priceCoins: MOTOR_BOAT_RENTAL_PRICE,
    isRental: true,
    carriesCanoe: false,
    desc: 'Twin-prop jet boat (3x sprint speed, 4 Big / 12 Tiny capacity). Lasts 1 round trip until cargo is unloaded.',
  },
  atv_basic: {
    id: 'atv_basic',
    name: 'Trailblazer 400 4-Wheeler',
    shortName: '400 ATV',
    kind: 'land',
    reserveOrigin: 'timberline',
    speedMs: 15.8,
    bigCap: 2,
    smallCap: 6,
    maxCargoUnits: 6,
    priceCoins: 140,
    carriesCanoe: true,
    desc: 'Nimble single-purchase 4-wheeler with steel cargo rack (2 Big / 6 Tiny) and a free Cedar Canoe strapped to the back.',
  },
  atv_pro: {
    id: 'atv_pro',
    name: 'Timberline 700 4×4 Quad',
    shortName: '700 Quad',
    kind: 'land',
    reserveOrigin: 'timberline',
    speedMs: 19.6,
    bigCap: 3,
    smallCap: 9,
    maxCargoUnits: 9,
    priceCoins: 290,
    carriesCanoe: true,
    desc: 'Heavy-duty 4×4 hunting quad with deep-lug tires, 3 Big / 9 Tiny rack capacity, and rear Canoe.',
  },
  utv_6x6: {
    id: 'utv_6x6',
    name: 'Backcountry 6×6 Utility UTV',
    shortName: '6×6 UTV',
    kind: 'land',
    reserveOrigin: 'timberline',
    speedMs: 23.8,
    bigCap: 5,
    smallCap: 15,
    maxCargoUnits: 15,
    priceCoins: 520,
    carriesCanoe: true,
    desc: 'Six-wheel backcountry expedition rig hauling up to 5 Big or 15 Tiny game with a full Cedar Canoe mounted behind the roll cage.',
  },

  // Yukon Divide Exclusive Arctic Fleet
  arctic_kayak: {
    id: 'arctic_kayak',
    name: 'Arctic Ribbed Expedition Kayak',
    shortName: 'Arctic Kayak',
    kind: 'water',
    reserveOrigin: 'glacier_basin',
    speedMs: 14.0,
    bigCap: 2,
    smallCap: 6,
    maxCargoUnits: 6,
    priceCoins: 0,
    carriesCanoe: false,
    desc: 'Free cold-sealed hide & aluminum touring kayak at Icebreaker Harbor & strapped to Yukon tracked rigs.',
  },
  glacier_skiff: {
    id: 'glacier_skiff',
    name: 'Glacier Jet-Sled Aluminum Skiff',
    shortName: 'Jet Skiff',
    kind: 'water',
    reserveOrigin: 'glacier_basin',
    speedMs: 33.4,
    bigCap: 4,
    smallCap: 14,
    maxCargoUnits: 14,
    priceCoins: MOTOR_BOAT_RENTAL_PRICE,
    isRental: true,
    carriesCanoe: false,
    desc: 'Welded diamond-plate glacial airboat skiff with shrouded fan & ice-bow (4 Big / 14 Tiny capacity). Lasts 1 expedition.',
  },
  yukon_quad: {
    id: 'yukon_quad',
    name: 'Polar 570 Tracked Quad',
    shortName: 'Tracked Quad',
    kind: 'land',
    reserveOrigin: 'glacier_basin',
    speedMs: 18.2,
    bigCap: 3,
    smallCap: 9,
    maxCargoUnits: 9,
    priceCoins: 175,
    carriesCanoe: true,
    desc: 'Rubberized triangular snow-track pods with heated grips, amber ice-lamps, 9 cargo units, and overhead Arctic Kayak.',
  },
  yukon_snowcat: {
    id: 'yukon_snowcat',
    name: 'Klondike Half-Track Snowcat',
    shortName: 'Snowcat',
    kind: 'land',
    reserveOrigin: 'glacier_basin',
    speedMs: 22.0,
    bigCap: 4,
    smallCap: 12,
    maxCargoUnits: 12,
    priceCoins: 360,
    carriesCanoe: true,
    desc: 'V-plow bumper, rear dual cleat-tracks, storm roll-cage, 12-unit side panniers, and top-mounted Arctic Kayak.',
  },
  yukon_hauler: {
    id: 'yukon_hauler',
    name: 'Yukon 8×8 Tundra Hauler',
    shortName: '8×8 Hauler',
    kind: 'land',
    reserveOrigin: 'glacier_basin',
    speedMs: 25.4,
    bigCap: 6,
    smallCap: 18,
    maxCargoUnits: 18,
    priceCoins: 640,
    carriesCanoe: true,
    desc: 'Massive 8-wheel Arctic expedition transporter holding up to 6 Giant Moose/Muskox or 18 small game + overhead Kayak.',
  },
};

export const LAND_VEHICLE_LIST: VehicleSpec[] = [
  VEHICLE_CATALOG.atv_basic,
  VEHICLE_CATALOG.atv_pro,
  VEHICLE_CATALOG.utv_6x6,
];

export const YUKON_LAND_VEHICLE_LIST: VehicleSpec[] = [
  VEHICLE_CATALOG.yukon_quad,
  VEHICLE_CATALOG.yukon_snowcat,
  VEHICLE_CATALOG.yukon_hauler,
];

export const SPECIES_CALL_CATALOG: SpeciesCallSpec[] = [
  // Timberline Calls
  { species: 'deer', name: 'Whitetail Deer Grunt & Bleat', shortName: 'Deer', reserveOrigin: 'timberline', priceCoins: 35, barterSpecies: 'hare', barterLabel: 'White Hare', desc: 'Calls Whitetail Bucks & Does out of timber edges.' },
  { species: 'hare', name: 'Snowshoe Hare Distress Whistle', shortName: 'Hare', reserveOrigin: 'timberline', priceCoins: 30, barterSpecies: 'duck', barterLabel: 'Any Duck', desc: 'High-pitched whistle drawing White Hares near brush.' },
  { species: 'duck', name: 'Cedar Mallard Hail Call', shortName: 'Duck', reserveOrigin: 'timberline', priceCoins: 30, barterSpecies: 'bird', barterLabel: 'Pheasant', desc: 'Multi-reed waterfowl hail call bringing river ducks to shore.' },
  { species: 'bird', name: 'Upland Pheasant Cackle Box', shortName: 'Pheasant', reserveOrigin: 'timberline', priceCoins: 35, barterSpecies: 'hare', barterLabel: 'White Hare', desc: 'Draws Golden Plains upland birds into open range.' },
  { species: 'turkey', name: 'Slate & Striker Turkey Yelp', shortName: 'Turkey', reserveOrigin: 'timberline', priceCoins: 40, barterSpecies: 'duck', barterLabel: 'Any Duck', desc: 'Authentic hen yelp series irresistible to Wild Turkey Toms.' },
  { species: 'pronghorn', name: 'Prairie Pronghorn Buck Snort', shortName: 'Pronghorn', reserveOrigin: 'timberline', priceCoins: 50, barterSpecies: 'deer', barterLabel: 'Whitetail Deer', desc: 'Sharp territorial snort call for fast Plains Pronghorn.' },
  { species: 'buffalo', name: 'Plains Bison Bellow Horn', shortName: 'Buffalo', reserveOrigin: 'timberline', priceCoins: 65, barterSpecies: 'pronghorn', barterLabel: 'Pronghorn', desc: 'Deep resonant horn call turning distant Plains Buffalo.' },
  { species: 'coyote', name: 'Kiowa Coyote Yip-Howl Reed', shortName: 'Coyote', reserveOrigin: 'timberline', priceCoins: 45, barterSpecies: 'turkey', barterLabel: 'Wild Turkey', desc: 'Lures curious or territorial Coyotes toward your blind.' },
  { species: 'elk', name: 'Bull Elk Resonant Bugle Tube', shortName: 'Elk', reserveOrigin: 'timberline', priceCoins: 70, barterSpecies: 'deer', barterLabel: 'Whitetail Deer', desc: 'Classic valley bugle drawing Bull & Cow Elk through pine ridges.' },
  { species: 'red_deer', name: 'Red Deer Stag Roar Call', shortName: 'Red Deer', reserveOrigin: 'timberline', priceCoins: 70, barterSpecies: 'coyote', barterLabel: 'Coyote', desc: 'Guttural challenge roar tempting trophy Red Deer Stags.' },
  { species: 'caribou', name: 'Barren-Ground Caribou Grunt', shortName: 'Caribou', reserveOrigin: 'timberline', priceCoins: 75, barterSpecies: 'red_deer', barterLabel: 'Red Deer', desc: 'Northern herd contact grunt calling migrating Caribou.' },
  { species: 'wolf', name: 'Timber Wolf Pack Lone Howl', shortName: 'Wolf', reserveOrigin: 'timberline', priceCoins: 80, barterSpecies: 'coyote', barterLabel: 'Coyote', desc: 'Eerie long-range pack howl summoning Timber Wolves.' },
  { species: 'bear', name: 'Bruin Distress & Cub Bawl', shortName: 'Brown Bear', reserveOrigin: 'timberline', priceCoins: 90, barterSpecies: 'wolf', barterLabel: 'Timber Wolf', desc: 'Powerful predator call drawing Brown Bears—be ready to shoot!' },
  { species: 'mountain_goat', name: 'High-Ridge Goat Kid Bleat', shortName: 'Mtn Goat', reserveOrigin: 'timberline', priceCoins: 85, barterSpecies: 'elk', barterLabel: 'Elk', desc: 'Crisp alpine bleat coaxing Mountain Goats down steep crags.' },
  { species: 'dall_sheep', name: 'Dall Sheep Ram Contact Call', shortName: 'Dall Sheep', reserveOrigin: 'timberline', priceCoins: 95, barterSpecies: 'caribou', barterLabel: 'Caribou', desc: 'Fine alpine horn reed tuned specifically for white Dall Rams.' },
  { species: 'bighorn_sheep', name: 'Bighorn Ram Clash Rattler', shortName: 'Bighorn', reserveOrigin: 'timberline', priceCoins: 105, barterSpecies: 'dall_sheep', barterLabel: 'Dall Sheep', desc: 'Mimics rival ram horn clashes echoing across Rocky Mountain ledges.' },
  { species: 'cougar', name: 'Mountain Lion Canyon Squall', shortName: 'Cougar', reserveOrigin: 'timberline', priceCoins: 110, barterSpecies: 'mountain_goat', barterLabel: 'Mountain Goat', desc: 'Haunting feline squall pulling elusive Mountain Cougars closer.' },

  // Yukon Divide Exclusive Calls (0 overlap with Timberline!)
  { species: 'ptarmigan', name: 'Willow Ptarmigan Cluck Whistle', shortName: 'Ptarmigan', reserveOrigin: 'glacier_basin', priceCoins: 30, barterSpecies: 'arctic_fox', barterLabel: 'Arctic Fox', desc: 'Dry willow-rattle whistle flushing white Willow Ptarmigan across frostbanks.' },
  { species: 'spruce_grouse', name: 'Taiga Spruce Grouse Drum', shortName: 'Grouse', reserveOrigin: 'glacier_basin', priceCoins: 32, barterSpecies: 'ptarmigan', barterLabel: 'Ptarmigan', desc: 'Fluttering conifer wing-drum lure drawing Spruce Grouse from black spruce.' },
  { species: 'king_eider', name: 'Tundra King Eider Coo Tube', shortName: 'King Eider', reserveOrigin: 'glacier_basin', priceCoins: 35, barterSpecies: 'ptarmigan', barterLabel: 'Ptarmigan', desc: 'Hollow arctic sea-duck reed bringing brightly crested King Eiders toward shore.' },
  { species: 'snow_goose', name: 'Snow Goose High-Flock Flute', shortName: 'Snow Goose', reserveOrigin: 'glacier_basin', priceCoins: 42, barterSpecies: 'king_eider', barterLabel: 'King Eider', desc: 'Brass-ferrule tundra goose flute pulling circling Snow Geese down to tarn water.' },
  { species: 'arctic_fox', name: 'Tundra Fox Squeak & Bark', shortName: 'Arctic Fox', reserveOrigin: 'glacier_basin', priceCoins: 45, barterSpecies: 'spruce_grouse', barterLabel: 'Spruce Grouse', desc: 'Sharp lemming-squeak lure turning patrolling snow-white Arctic Foxes.' },
  { species: 'lynx', name: 'Boreal Lynx Snowshoe Rasper', shortName: 'Lynx', reserveOrigin: 'glacier_basin', priceCoins: 72, barterSpecies: 'arctic_fox', barterLabel: 'Arctic Fox', desc: 'Eerie caterwaul reed coaxing stealthy Canada Lynx out of black spruce shadows.' },
  { species: 'wolverine', name: 'Wolverine Carcass Growl Tube', shortName: 'Wolverine', reserveOrigin: 'glacier_basin', priceCoins: 82, barterSpecies: 'lynx', barterLabel: 'Canada Lynx', desc: 'Aggressive bone-cracking lure drawing fearless Wolverines into rifle range.' },
  { species: 'muskox', name: 'Tundra Muskox Herd Bellow', shortName: 'Muskox', reserveOrigin: 'glacier_basin', priceCoins: 88, barterSpecies: 'wolverine', barterLabel: 'Wolverine', desc: 'Low brass horn rumble calling shaggy Tundra Muskox bulls across open flats.' },
  { species: 'moose', name: 'Yukon Bull Moose Birch Paddle', shortName: 'Moose', reserveOrigin: 'glacier_basin', priceCoins: 95, barterSpecies: 'muskox', barterLabel: 'Muskox', desc: 'Traditional birchbark megaphone + dry-rake grunter calling towering Yukon Bull Moose.' },
  { species: 'stone_sheep', name: 'Stone\'s Sheep Glacier Horn Reed', shortName: "Stone's Sheep", reserveOrigin: 'glacier_basin', priceCoins: 105, barterSpecies: 'moose', barterLabel: 'Giant Moose', desc: 'Subarctic alpine horn call echoing along basalt crags for dark Stone\'s Sheep rams.' },
  { species: 'polar_bear', name: 'Arctic Ice-Lead Seal Bark', shortName: 'Polar Bear', reserveOrigin: 'glacier_basin', priceCoins: 120, barterSpecies: 'stone_sheep', barterLabel: "Stone's Sheep", desc: 'Dangerous high-stakes polar lure drawing apex Arctic Polar Bears—carry a heavy rifle!' },
];

export function getSpeciesCallSpec(species: SpeciesId): SpeciesCallSpec {
  return SPECIES_CALL_CATALOG.find((c) => c.species === species) ?? SPECIES_CALL_CATALOG[0];
}

export interface HouseUpgradeSpec {
  level: number;
  name: string;
  price: number;
  smallMountsMax: number;
  bigMountsMax: number;
  stationTitle: string | null;
  stationDesc: string | null;
  perkTitle: string | null;
  perkDesc: string | null;
  restedSpeedBonusPct: number;
  restedSwayReductionPct: number;
  dailyIncomeEligible: boolean;
  desc: string;
}

export const HOUSE_UPGRADES: HouseUpgradeSpec[] = [
  {
    level: 1,
    name: 'Outfitter Canvas Tent',
    price: 0,
    smallMountsMax: 1,
    bigMountsMax: 1,
    stationTitle: null,
    stationDesc: null,
    perkTitle: null,
    perkDesc: null,
    restedSpeedBonusPct: 0,
    restedSwayReductionPct: 0,
    dailyIncomeEligible: false,
    desc: 'Starter canvas shelter with raised timber floor, wool camp cot, pine footlocker, writing desk, 1 plaque, and 1 floor mount.',
  },
  {
    level: 2,
    name: 'Timber Trapper Cabin',
    price: 260,
    smallMountsMax: 3,
    bigMountsMax: 2,
    stationTitle: 'Reloading & Optics Bench',
    stationDesc: 'Refill all owned firearms to full ammo for free and mount, detach, or swap rifle scopes from home.',
    perkTitle: 'Well-Rested Frontier Sleep',
    perkDesc: 'Sleeping until dawn grants +12% sprint speed and 25% less aim sway for 6 minutes.',
    restedSpeedBonusPct: 12,
    restedSwayReductionPct: 25,
    dailyIncomeEligible: false,
    desc: 'Hunter-moss standing-seam metal roof cabin with copper seams, glowing porch lantern, crimson tartan bed, river-cobble hearth, 3 plaques, and 2 floor pedestals.',
  },
  {
    level: 3,
    name: 'Cedar Valley Lodge',
    price: 620,
    smallMountsMax: 6,
    bigMountsMax: 4,
    stationTitle: 'Wildlife Map & Tracker Table',
    stationDesc: 'Inspect live reserve animal hotspots, prime trophy counts, wind conditions, and recommended game calls across all 3 biomes.',
    perkTitle: 'Lodge Rested Conditioning',
    perkDesc: 'Sleeping until dawn grants +18% sprint speed and 42% less aim sway for 6 minutes (retains Tier 2 Reloading Bench).',
    restedSpeedBonusPct: 18,
    restedSwayReductionPct: 42,
    dailyIncomeEligible: false,
    desc: 'L-wing lodge with emerald & copper queen bed, brass-banded armory trunk, broad stone hearth, iron chandelier, 6 plaques, and 4 floor mounts.',
  },
  {
    level: 4,
    name: 'Grand Trophy Estate',
    price: 1250,
    smallMountsMax: 10,
    bigMountsMax: 8,
    stationTitle: 'Estate Ledger & Trophy Patronage',
    stationDesc: 'Collect passive daily Coin income each dawn from every mounted trophy showcased in your hall (12c small, 28c big + prestige bonus).',
    perkTitle: 'Master Estate Conditioning',
    perkDesc: 'Sleeping until dawn grants +24% sprint speed and 60% less aim sway (retains Reloading Bench & Wildlife Tracker Table).',
    restedSpeedBonusPct: 24,
    restedSwayReductionPct: 60,
    dailyIncomeEligible: true,
    desc: 'Two-wing stone-and-timber estate with midnight-navy king canopy bed, gilded vault chest, baronial double-grate hearth, and 18 trophy displays.',
  },
];

export const YUKON_HOUSE_UPGRADES: HouseUpgradeSpec[] = [
  {
    level: 1,
    name: 'Arctic Expedition Dome Tent',
    price: 0,
    smallMountsMax: 1,
    bigMountsMax: 1,
    stationTitle: null,
    stationDesc: null,
    perkTitle: null,
    perkDesc: null,
    restedSpeedBonusPct: 0,
    restedSwayReductionPct: 0,
    dailyIncomeEligible: false,
    desc: 'Insulated polar-navy & ochre expedition geodesic dome on permafrost skids with brass kerosene heater, aluminum footlocker, writing desk, 1 plaque, and 1 floor mount.',
  },
  {
    level: 2,
    name: 'Nordic Steep A-Frame Cabin',
    price: 280,
    smallMountsMax: 3,
    bigMountsMax: 2,
    stationTitle: 'Reloading & Optics Bench',
    stationDesc: 'Refill all Yukon & carried firearms to full ammo for free and mount, detach, or swap nitrogen-purged Cryo optics indoors.',
    perkTitle: 'Nordic Hearth Recovery',
    perkDesc: 'Sleeping until arctic dawn grants +12% sprint speed and 25% less cold aim sway for 6 minutes.',
    restedSpeedBonusPct: 12,
    restedSwayReductionPct: 25,
    dailyIncomeEligible: false,
    desc: 'Steep frosted-slate Alpine A-Frame cabin draped in snow cornices & icicles, basalt corner hearth, burgundy wool bed, iron-bound spruce chest, Hudson Bay rug, 3 plaques, and 2 pedestals.',
  },
  {
    level: 3,
    name: 'Klondike Clerestory Timber Hall',
    price: 660,
    smallMountsMax: 6,
    bigMountsMax: 4,
    stationTitle: 'Yukon Wildlife Tracker Table',
    stationDesc: 'Inspect live Moose, Muskox, Polar Bear, Stone\'s Sheep & Lynx movement hotspots across Tundra Lakes, Black Spruce Taiga, and Glacier Peaks.',
    perkTitle: 'Subarctic Expedition Conditioning',
    perkDesc: 'Sleeping until dawn grants +18% sprint speed and 42% less aim sway for 6 minutes (retains Tier 2 Reloading Bench).',
    restedSpeedBonusPct: 18,
    restedSwayReductionPct: 42,
    dailyIncomeEligible: false,
    desc: 'Two-level whitewashed spruce lodge with covered snow veranda, antler gable crown, broad basalt chimney, emerald fleece bed, brass steamer trunk, lynx hearth rug, 6 plaques, and 4 pedestals.',
  },
  {
    level: 4,
    name: 'Glacier Crest Basalt Manor',
    price: 1320,
    smallMountsMax: 10,
    bigMountsMax: 8,
    stationTitle: 'Klondike Estate Ledger',
    stationDesc: 'Collect passive daily Yukon Nuggets each dawn from every mounted subarctic trophy showcased in your hall (12 YN small, 28 YN big + prestige bonus).',
    perkTitle: 'Master Polar Conditioning',
    perkDesc: 'Sleeping until dawn grants +24% sprint speed and 60% less aim sway (retains Reloading Bench & Yukon Tracker Table).',
    restedSpeedBonusPct: 24,
    restedSwayReductionPct: 60,
    dailyIncomeEligible: true,
    desc: 'Grand basalt masonry & whitewashed spruce estate crowned with copper cupola, twin chimneys, sapphire canopy bed, Klondike bullion chest, and 18 subarctic mounts.',
  },
];

export interface EstateIncomeBreakdown {
  smallCount: number;
  bigCount: number;
  smallCoins: number;
  bigCoins: number;
  baseTotal: number;
  prestigeMult: number;
  prestigeLabel: string;
  dailyTotal: number;
}

export function computeEstateDailyRate(
  houseLevel: number,
  placedMounts: Array<{ sizeClass: 'small' | 'big' }>
): EstateIncomeBreakdown {
  const smallCount = placedMounts.filter((m) => m.sizeClass === 'small').length;
  const bigCount = placedMounts.filter((m) => m.sizeClass === 'big').length;
  if (houseLevel < 4) {
    return {
      smallCount,
      bigCount,
      smallCoins: 0,
      bigCoins: 0,
      baseTotal: 0,
      prestigeMult: 1,
      prestigeLabel: 'Requires Tier 4 Estate',
      dailyTotal: 0,
    };
  }
  const smallCoins = smallCount * 12;
  const bigCoins = bigCount * 28;
  const baseTotal = smallCoins + bigCoins;
  const totalMounts = smallCount + bigCount;
  const prestigeMult = totalMounts >= 12 ? 1.3 : totalMounts >= 6 ? 1.15 : 1.0;
  const prestigeLabel =
    totalMounts >= 12
      ? 'Grand Gallery (+30% Prestige)'
      : totalMounts >= 6
        ? 'Curated Hall (+15% Prestige)'
        : 'Standard Charter (1.0x)';
  const dailyTotal = Math.round(baseTotal * prestigeMult);
  return {
    smallCount,
    bigCount,
    smallCoins,
    bigCoins,
    baseTotal,
    prestigeMult,
    prestigeLabel,
    dailyTotal,
  };
}

export const SPECIES_ECONOMY: Record<
  SpeciesId,
  { sizeClass: 'small' | 'big'; baseCoins: number; taxidermyFee: number; maxHp: number }
> = {
  // Timberline Species
  duck: { sizeClass: 'small', baseCoins: 20, taxidermyFee: 35, maxHp: 26 },
  bird: { sizeClass: 'small', baseCoins: 20, taxidermyFee: 35, maxHp: 24 },
  hare: { sizeClass: 'small', baseCoins: 15, taxidermyFee: 25, maxHp: 22 },
  turkey: { sizeClass: 'small', baseCoins: 30, taxidermyFee: 50, maxHp: 36 },

  coyote: { sizeClass: 'big', baseCoins: 35, taxidermyFee: 60, maxHp: 85 },
  pronghorn: { sizeClass: 'big', baseCoins: 40, taxidermyFee: 75, maxHp: 130 },
  deer: { sizeClass: 'big', baseCoins: 50, taxidermyFee: 90, maxHp: 155 },
  wolf: { sizeClass: 'big', baseCoins: 70, taxidermyFee: 105, maxHp: 125 },
  red_deer: { sizeClass: 'big', baseCoins: 75, taxidermyFee: 120, maxHp: 215 },
  caribou: { sizeClass: 'big', baseCoins: 85, taxidermyFee: 135, maxHp: 235 },
  elk: { sizeClass: 'big', baseCoins: 90, taxidermyFee: 150, maxHp: 310 },
  buffalo: { sizeClass: 'big', baseCoins: 80, taxidermyFee: 170, maxHp: 480 },
  bear: { sizeClass: 'big', baseCoins: 120, taxidermyFee: 195, maxHp: 380 },
  cougar: { sizeClass: 'big', baseCoins: 130, taxidermyFee: 210, maxHp: 165 },
  mountain_goat: { sizeClass: 'big', baseCoins: 135, taxidermyFee: 225, maxHp: 225 },
  dall_sheep: { sizeClass: 'big', baseCoins: 155, taxidermyFee: 245, maxHp: 250 },
  bighorn_sheep: { sizeClass: 'big', baseCoins: 175, taxidermyFee: 275, maxHp: 270 },

  // Yukon Divide Exclusive Species
  ptarmigan: { sizeClass: 'small', baseCoins: 22, taxidermyFee: 30, maxHp: 24 },
  spruce_grouse: { sizeClass: 'small', baseCoins: 24, taxidermyFee: 35, maxHp: 28 },
  king_eider: { sizeClass: 'small', baseCoins: 28, taxidermyFee: 40, maxHp: 30 },
  snow_goose: { sizeClass: 'small', baseCoins: 34, taxidermyFee: 50, maxHp: 36 },
  arctic_fox: { sizeClass: 'small', baseCoins: 42, taxidermyFee: 65, maxHp: 68 },
  lynx: { sizeClass: 'big', baseCoins: 95, taxidermyFee: 140, maxHp: 145 },
  wolverine: { sizeClass: 'big', baseCoins: 110, taxidermyFee: 165, maxHp: 175 },
  muskox: { sizeClass: 'big', baseCoins: 125, taxidermyFee: 190, maxHp: 420 },
  moose: { sizeClass: 'big', baseCoins: 145, taxidermyFee: 220, maxHp: 375 },
  stone_sheep: { sizeClass: 'big', baseCoins: 175, taxidermyFee: 265, maxHp: 260 },
  polar_bear: { sizeClass: 'big', baseCoins: 195, taxidermyFee: 295, maxHp: 465 },
};

export const BIOME_REWARD_MULT: Record<BiomeId, number> = {
  plains: 1.0,
  forest: 1.3,
  mountains: 1.9,
};

export function getWeaponSpec(id: string): WeaponSpec {
  return WEAPON_CATALOG.find((w) => w.id === id) ?? WEAPON_CATALOG[0];
}

export function getWeaponsForReserve(reserveId: ReserveId): WeaponSpec[] {
  return WEAPON_CATALOG.filter((w) => w.reserveOrigin === reserveId);
}

export function getScopeSpec(id: string): ScopeSpec | undefined {
  return SCOPE_CATALOG.find((s) => s.id === id);
}

export function getScopesForReserve(reserveId: ReserveId): ScopeSpec[] {
  return SCOPE_CATALOG.filter((s) => s.reserveOrigin === reserveId);
}

export function getVehiclesForReserve(reserveId: ReserveId): VehicleSpec[] {
  return reserveId === 'glacier_basin' ? YUKON_LAND_VEHICLE_LIST : LAND_VEHICLE_LIST;
}

export function getCallsForReserve(reserveId: ReserveId): SpeciesCallSpec[] {
  return SPECIES_CALL_CATALOG.filter((c) => c.reserveOrigin === reserveId);
}

export function getHouseUpgradesForReserve(reserveId: ReserveId): HouseUpgradeSpec[] {
  return reserveId === 'glacier_basin' ? YUKON_HOUSE_UPGRADES : HOUSE_UPGRADES;
}

export function getHouseUpgrade(level: number, reserveId: ReserveId = 'timberline'): HouseUpgradeSpec {
  const list = getHouseUpgradesForReserve(reserveId);
  return list.find((h) => h.level === level) ?? list[0];
}
