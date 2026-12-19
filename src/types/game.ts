export type ReserveId = 'timberline' | 'glacier_basin' | 'tian_shan' | 'thunderhead_peaks';

export type ReserveCurrencyCode = 'DC' | 'YN' | 'SS' | 'AG';

export type BiomeId =
  | 'plains'
  | 'forest'
  | 'mountains'
  | 'hilly_treed'
  | 'snowy_treed'
  | 'hilly_barren'
  | 'snowy_barren';

export type TimeOfDay = 'dawn' | 'golden' | 'dusk' | 'night';

export type Stance = 'standing' | 'crouch' | 'prone';

export type ControlScheme = 'touch' | 'motion_pad' | 'both';

export type GraphicsQuality = 'ultra_smooth' | 'balanced' | 'high';

export type HudLayoutPreference = 'auto' | 'phone' | 'standard';

export type AnimalSpawnDensity = 'normal' | 'hard';

export type SkillBranch = 'stalker' | 'marksman' | 'survival' | 'outfitter';

export type SkillId =
  // Stalker branch (5)
  | 'trail_stride'
  | 'ghost_step'
  | 'soft_landing'
  | 'scent_mask'
  | 'wind_runner'
  // Marksman branch (5)
  | 'vital_precision'
  | 'quick_hands'
  | 'steady_breath'
  | 'master_caller'
  | 'apex_predator'
  // Survival branch (5)
  | 'iron_constitution'
  | 'thick_hide'
  | 'deep_lungs'
  | 'heavy_pack'
  | 'apex_resilience'
  // Outfitter branch (5)
  | 'field_barter'
  | 'butcher_craft'
  | 'trail_mechanic'
  | 'master_appraiser'
  | 'guild_patron';

export interface SkillNodeSpec {
  id: SkillId;
  name: string;
  shortStat: string;
  branch: SkillBranch;
  maxRank: number;
  effectPerRankLabel: string;
  summary: string;
  requires: Array<{ id: SkillId; minRank: number }>;
  /** Skill points required per rank (increases deeper in the tree) */
  pointCost: number;
  /** Normalized 0..100 coordinates inside the branching SVG tree canvas */
  x: number;
  y: number;
  accent: 'emerald' | 'amber' | 'terracotta' | 'sky';
}

export interface HunterSkillsState {
  xp: number;
  level: number;
  skillPoints: number;
  ranks: Record<SkillId, number>;
}

export interface SkillStatModifiers {
  moveSpeedMult: number;
  crouchSpeedMult: number;
  staminaDrainMult: number;
  staminaRegenMult: number;
  maxStaminaBonus: number;
  maxHealthBonus: number;
  regenMult: number;
  regenDelayBonusSec: number;
  damageDealtMult: number;
  vitalDamageMult: number;
  reloadTimeMult: number;
  swayMult: number;
  callCooldownMult: number;
  damageTakenMult: number;
  noiseMult: number;
  landingNoiseMult: number;
  spookRadiusMult: number;
  bigCarryBonus: number;
  sellValueMult: number;
  vehicleSpeedMult: number;
  discountPct: number;
  xpMult: number;
  contractBonusMult: number;
  estateBonusMult: number;
}

export type TouchLayoutMode = 'portrait' | 'landscape' | 'standard';

export interface TouchElementLayout {
  x: number; // percentage from left [0..100]
  y: number; // percentage from top [0..100]
  scale: number; // scale multiplier e.g. 0.6 to 1.8 (default 1.0)
}

export type TouchCustomLayout = Record<string, TouchElementLayout>;

export interface ControlSettings {
  scheme: ControlScheme;
  aimSensitivity: number;
  touchSensitivity: number;
  gyroSensitivity: number;
  fov: number;
  invertY: boolean;
  swapHands: boolean;
  aimAssist: boolean;
  soundEnabled: boolean;
  graphicsQuality: GraphicsQuality;
  autoResolutionScale: boolean;
  hudLayout?: HudLayoutPreference;
  spawnDensity?: AnimalSpawnDensity;
}

export interface InputAxes {
  moveX: number;
  moveY: number;
  lookX: number;
  lookY: number;
}

export type WeaponCategory =
  | 'rifle'
  | 'pistol'
  | 'shotgun'
  | 'knife'
  | 'dagger'
  | 'saber'
  | 'binoculars';

export type ScopeZoom = 1 | 2 | 3 | 4 | 6 | 8 | 9 | 12 | 16 | 20 | 24 | 30 | 40 | 45 | 50 | 60;

export type SpeciesId =
  | 'elk'
  | 'red_deer'
  | 'caribou'
  | 'deer'
  | 'buffalo'
  | 'pronghorn'
  | 'dall_sheep'
  | 'bighorn_sheep'
  | 'mountain_goat'
  | 'bear'
  | 'wolf'
  | 'coyote'
  | 'cougar'
  | 'hare'
  | 'turkey'
  | 'duck'
  | 'bird'
  | 'moose'
  | 'muskox'
  | 'polar_bear'
  | 'stone_sheep'
  | 'wolverine'
  | 'lynx'
  | 'arctic_fox'
  | 'ptarmigan'
  | 'spruce_grouse'
  | 'king_eider'
  | 'snow_goose'
  | 'snow_leopard'
  | 'marco_polo_sheep'
  | 'siberian_ibex'
  | 'red_panda'
  | 'moon_bear'
  | 'bar_headed_goose'
  | 'himalayan_monal'
  | 'tibetan_gazelle'
  | 'gemsbok'
  | 'cape_buffalo'
  // 16 Exclusive Thunderhead Peaks Species
  | 'roosevelt_elk'
  | 'mule_deer'
  | 'cinnamon_bear'
  | 'dusky_grouse'
  | 'grizzly_bear'
  | 'alpine_wolf'
  | 'silver_fox'
  | 'goldeneye_duck'
  | 'rocky_ram'
  | 'alpine_ibex'
  | 'chamois'
  | 'hoary_marmot'
  | 'glacier_goat'
  | 'arctic_caribou'
  | 'mountain_lion'
  | 'thunderhead_duck';

export type DuckVariant =
  | 'mallard'
  | 'wood_duck'
  | 'pintail'
  | 'canvasback'
  | 'mandarin'
  | 'harlequin';

export type AnimalSex = 'male' | 'female';

export type CallType = SpeciesId;

export type AnimalBehavior =
  | 'walking'
  | 'grazing'
  | 'alert'
  | 'fleeing'
  | 'wounded'
  | 'chasing'
  | 'downed';

export type HitZone = 'vital' | 'head' | 'body' | 'miss';

export type VehicleSpecId =
  | 'atv_basic'
  | 'atv_pro'
  | 'utv_6x6'
  | 'paddle_boat'
  | 'motor_boat'
  | 'yukon_quad'
  | 'yukon_snowcat'
  | 'yukon_hauler'
  | 'arctic_kayak'
  | 'glacier_skiff'
  | 'steppe_buggy'
  | 'silk_road_cruiser'
  | 'tian_shan_snowcat'
  | 'himalayan_6x6'
  | 'asian_sampan'
  | 'jade_jet_boat'
  // Thunderhead Peaks Fleet (3 Rockbouncers + 2 Regular + 2 Boats)
  | 'bouncer_crawler'
  | 'bouncer_titan'
  | 'bouncer_apex'
  | 'alpine_atv'
  | 'alpine_truck'
  | 'alpine_drift_boat'
  | 'alpine_jet_cruiser'
  // 4 Reserve-Themed Transforming Amphibious Vehicles (Land <-> Boat, 7 Big / 21 Small)
  | 'timberline_amphibian'
  | 'yukon_amphibian'
  | 'tian_shan_amphibian'
  | 'thunderhead_amphibian';

export type CampStationId =
  | 'house'
  | 'butcher'
  | 'gunsmith'
  | 'taxidermist'
  | 'realestate'
  | 'dock'
  | 'vehicle'
  | 'trader';

export type HomeInteractTarget =
  | 'bed'
  | 'chest'
  | 'desk'
  | 'bench'
  | 'tracker'
  | 'ledger'
  | 'door'
  | 'telescope'
  | 'butcher_transport'
  | null;

export type HomeFeatureModalKind =
  | 'bench'
  | 'tracker'
  | 'ledger'
  | 'telescope'
  | 'butcher_transport';

export type WatchtowerInteractTarget =
  | 'butcher_transport'
  | 'chest'
  | 'bed'
  | 'bench'
  | 'telescope';

export interface WatchtowerLocation {
  id: string;
  name: string;
  biome: BiomeId;
  x: number;
  z: number;
  heading: number;
}

export interface WeaponSpec {
  id: string;
  name: string;
  category: WeaponCategory;
  reserveOrigin: ReserveId | 'global';
  tier: number;
  price: number;
  damage: number;
  pellets: number;
  spreadRad: number;
  maxRange: number;
  magSize: number;
  reloadSec: number;
  supportsScope: boolean;
  defaultZooms?: ScopeZoom[];
  desc: string;
}

export interface ScopeSpec {
  id: string;
  name: string;
  reserveOrigin: ReserveId;
  price: number;
  zoomLevels: ScopeZoom[];
  maxZoom: ScopeZoom;
  reticleStyle?: 'crosshair' | 'mil' | 'alpine';
  desc: string;
}

export interface InventoryItem {
  uid: string;
  kind: 'weapon' | 'scope';
  specId: string;
  name: string;
  category?: WeaponCategory;
  attachedScopeId?: string | null;
  reserveOrigin?: ReserveId | 'global';
}

export interface CarriedCarcass {
  id: string;
  species: SpeciesId;
  sex: AnimalSex;
  speciesName: string;
  sizeClass: 'small' | 'big';
  biome: BiomeId;
  weightKg: number;
  antlerPoints?: number;
  duckVariant?: DuckVariant;
  sellValue: number;
  taxidermyCost: number;
  isMountReady?: boolean;
  reserveOrigin?: ReserveId;
}

export interface TaxidermyOrder {
  id: string;
  carcass: CarriedCarcass;
  remainingSec: number;
  totalSec: number;
}

export interface PlacedMount {
  id: string;
  species: SpeciesId;
  sex: AnimalSex;
  duckVariant?: DuckVariant;
  speciesName: string;
  sizeClass: 'small' | 'big';
  antlerPoints?: number;
}

export interface VehicleSpec {
  id: VehicleSpecId;
  name: string;
  shortName: string;
  kind: 'land' | 'water' | 'amphibious';
  reserveOrigin: ReserveId;
  speedMs: number;
  waterSpeedMs?: number;
  bigCap: number;
  smallCap: number;
  maxCargoUnits: number;
  priceCoins: number;
  carriesCanoe: boolean;
  isRental?: boolean;
  isRockbouncer?: boolean;
  maxSlopeCos?: number;
  desc: string;
}

export interface SpeciesCallSpec {
  species: SpeciesId;
  name: string;
  shortName: string;
  reserveOrigin: ReserveId;
  priceCoins: number;
  barterSpecies: SpeciesId;
  barterLabel: string;
  desc: string;
}

export interface TraderOffer {
  slotIndex: 0 | 1;
  callSpecies: SpeciesId;
  callName: string;
  shortName: string;
  priceCoins: number;
  barterSpecies: SpeciesId;
  barterLabel: string;
  desc: string;
  purchased: boolean;
}

export interface HuntingContract {
  id: string;
  title: string;
  brief: string;
  species: SpeciesId;
  speciesName: string;
  biomeHint: string;
  tier: 'standard' | 'trophy' | 'apex';
  targetCount: number;
  currentCount: number;
  rewardCoins: number;
  completed: boolean;
  claimed: boolean;
}

export interface DeskNote {
  id: string;
  title: string;
  tag: string;
  body: string;
  updatedAt: number;
}

export interface DeskState {
  contracts: HuntingContract[];
  notes: DeskNote[];
  contractsCompletedTotal: number;
  contractsRefreshSec?: number;
}

export interface HousePerksState {
  restedRemainingSec: number;
  restedTier: number;
  unclaimedEstateCoins: number;
  bankedEstateDays: number;
  lastEstatePayoutCount: number;
  lastEstateDailyRate: number;
}

export interface TrophyEntry {
  id: string;
  timestamp: number;
  species: SpeciesId;
  sex: AnimalSex;
  speciesName: string;
  distanceMeters: number;
  hitZone: HitZone;
  score: number;
  weightKg: number;
  antlerPoints?: number;
  timeOfDay: TimeOfDay;
}

export interface ShotEvaluation {
  id: string;
  timestamp: number;
  species: SpeciesId;
  sex: AnimalSex;
  speciesName: string;
  hitZone: HitZone;
  distanceMeters: number;
  windSpeedMs: number;
  score: number;
  harvested: boolean;
  weightKg: number;
  antlerPoints?: number;
  vitalBlocked?: boolean;
}

export interface MapMarker {
  id: string;
  kind: 'downed' | 'vehicle' | 'dropped' | 'blood' | 'track' | 'watchtower';
  label: string;
  x: number;
  z: number;
}

export interface ReserveOutpost {
  id: string;
  name: string;
  biome: BiomeId | 'base';
  x: number;
  z: number;
  facilities: string;
  alwaysUnlocked: boolean;
}

export interface ReserveDefinition {
  id: ReserveId;
  name: string;
  region: string;
  subtitle: string;
  biome: string;
  areaKm2: string;
  currencyLabel: string;
  currencyShort: ReserveCurrencyCode;
  watercraftName: string;
  rentalBoatName: string;
  available: boolean;
  speciesSummary: string;
  description: string;
  maxHouseLevel: number;
  playableRadius: number;
  worldSize: number;
  travelCostMulti?: {
    dc: number;
    yn: number;
    ss: number;
  };
  requiresPriorReservesMaxHouse?: boolean;
  watchtowers?: WatchtowerLocation[];
}

export interface WildlifeBiomeHotspot {
  biome: BiomeId;
  biomeLabel: string;
  outpostHint: string;
  totalActive: number;
  trophyCount: number;
  activityLevel: 'Prime Hotspot' | 'Steady' | 'Quiet';
  topSpecies: Array<{
    species: SpeciesId;
    speciesName: string;
    count: number;
    trophyCount: number;
    sizeClass: 'small' | 'big';
  }>;
  suggestedCalls: string[];
}

export interface WildlifeTrackerSnapshot {
  generatedAt: number;
  totalReserveAnimals: number;
  windDirectionDeg: number;
  windSpeedMs: number;
  timeOfDay: TimeOfDay;
  biomes: WildlifeBiomeHotspot[];
}

export interface ReserveBucketState {
  coins: number;
  houseLevel: number;
  healthUpgradeTier?: number;
  chestItems: InventoryItem[];
  placedMounts: PlacedMount[];
  taxidermyOrders: TaxidermyOrder[];
  butcherPileCarcasses?: CarriedCarcass[];
  unlockedCalls: SpeciesId[];
  ownedLandVehicles: VehicleSpecId[];
  discoveredOutposts: string[];
  discoveredWatchtowers?: string[];
  deskState: DeskState;
  housePerks: HousePerksState;
  trophies: TrophyEntry[];
  harvestedCount: number;
}

export interface SavedGameFile {
  id: string;
  savedAt: number;
  reserveId: ReserveId;
  locationName: string;
  biome: BiomeId;
  insideHome: boolean;
  coins: number;
  houseLevel: number;
  houseName: string;
  weaponName: string;
  harvestedCount: number;
  unlockedCallsCount: number;
  ownedVehiclesCount: number;
  screenshotDataUrl: string | null;
  thunderheadUnlocked?: boolean;
  career: {
    coins: number;
    houseLevel: number;
    hotbar: (InventoryItem | null)[];
    chestItems: InventoryItem[];
    placedMounts: PlacedMount[];
    activeHotbarSlot: number;
    unlockedCalls: SpeciesId[];
    ownedLandVehicles: VehicleSpecId[];
    discoveredOutposts: string[];
    discoveredWatchtowers?: string[];
    skills?: HunterSkillsState;
  };
  playerX: number;
  playerZ: number;
  outdoorSavedX: number;
  outdoorSavedZ: number;
  yaw: number;
  pitch: number;
  stance: Stance;
  health: number;
  timeOfDay: TimeOfDay;
  cycleTimeSec: number;
  carriedCarcasses: CarriedCarcass[];
  butcherPileCarcasses?: CarriedCarcass[];
  taxidermyOrders: TaxidermyOrder[];
  trophies: TrophyEntry[];
  reserveBuckets?: Partial<Record<ReserveId, ReserveBucketState>>;
  skills?: HunterSkillsState;
}

export interface ActiveWatchtowerPrompt {
  towerId: string;
  towerName: string;
  biome: BiomeId;
  target: WatchtowerInteractTarget;
}

export interface HudTelemetry {
  activeReserveId: ReserveId;
  reserveName: string;
  currencyLabel: string;
  currencyShort: ReserveCurrencyCode;
  coldBorePenaltyActive: boolean;
  northernDebuffActive: boolean;
  foreignDebuffActive: boolean;
  activeWeaponOrigin: ReserveId | 'global';
  playerX: number;
  playerZ: number;
  headingDeg: number;
  windDirectionDeg: number;
  windSpeedMs: number;
  stance: Stance;
  isSprinting: boolean;
  isInWater: boolean;
  isSwimming: boolean;
  isSprintSwimming: boolean;
  waterSpeedStatus: 'none' | 'normal' | 'buoyant' | 'heavy' | 'swim';
  biome: BiomeId;
  health: number;
  maxHealth: number;
  healthUpgradeTier: number;
  stamina: number;
  maxStamina: number;
  coins: number;
  houseLevel: number;
  houseName: string;
  smallMountsCount: number;
  smallMountsMax: number;
  bigMountsCount: number;
  bigMountsMax: number;
  activeHotbarSlot: number;
  hotbar: (InventoryItem | null)[];
  chestItems: InventoryItem[];
  carriedCarcasses: CarriedCarcass[];
  butcherPileCarcasses: CarriedCarcass[];
  bigCarryCount: number;
  bigCarryMax: number;
  smallCarryCount: number;
  smallCarryMax: number;
  carryUnitsUsed: number;
  carryUnitsMax: number;
  carryingCanoe: boolean;
  taxidermyOrders: TaxidermyOrder[];
  placedMounts: PlacedMount[];
  activeWeaponCategory: WeaponCategory;
  activeWeaponName: string;
  hasScopeEquipped: boolean;
  isBinoculars: boolean;
  isTelescopeActive: boolean;
  availableZooms: ScopeZoom[];
  isScoped: boolean;
  scopeZoom: ScopeZoom;
  ammoInMag: number;
  maxMag: number;
  isReloading: boolean;
  rangeDistance: number | null;
  rangeTargetSpecies: string | null;
  downwindWarning: boolean;
  noiseLevel: number;
  activeAnimalCount: number;
  harvestedCount: number;
  nearestTrackDistance: number | null;
  nearestDownedDistance: number | null;
  contextActionLabel: string | null;
  secondaryActionLabel: string | null;
  canoeActionLabel: string | null;
  nearbyCampStation: CampStationId | null;
  nearbyOutpostId: string | null;
  insideHome: boolean;
  homeInteractTarget: HomeInteractTarget;
  insideShop: CampStationId | null;
  shopInteractTarget: 'npc' | 'door' | null;
  nearbyWatchtowerId: string | null;
  nearbyWatchtowerName: string | null;
  activeWatchtowerPrompt: ActiveWatchtowerPrompt | null;
  restedRemainingSec: number;
  restedTier: number;
  restedSpeedBonusPct: number;
  restedSwayReductionPct: number;
  unclaimedEstateCoins: number;
  bankedEstateDays: number;
  dailyEstateRate: number;
  canSleep: boolean;
  isSleeping: boolean;
  sleepProgress: number;
  canHarvest: boolean;
  harvestTargetId: string | null;
  activeVehicleId: string | null;
  activeVehicleName: string | null;
  activeVehicleSpeedKmh: number;
  activeVehicleCargo: CarriedCarcass[];
  activeVehicleCargoUnits: number;
  activeVehicleCargoMax: number;
  activeVehicleIsAmphibious: boolean;
  activeVehicleMode: 'land' | 'water' | null;
  activeVehicleTransforming: boolean;
  amphibiousShorePrompt: 'to_water' | 'to_land' | null;
  nearbyVehicleId: string | null;
  nearbyVehicleName: string | null;
  nearbyVehicleCargo: CarriedCarcass[];
  nearbyVehicleCargoUnits: number;
  nearbyVehicleCargoMax: number;
  nearbyVehicleHasCanoe: boolean;
  motorBoatRented: boolean;
  ownedLandVehicles: VehicleSpecId[];
  unlockedCalls: SpeciesId[];
  activeCallType: CallType | null;
  callCooldown: number;
  traderOffers: TraderOffer[];
  traderRefreshSec: number;
  contractsRefreshSec: number;
  discoveredOutposts: string[];
  discoveredWatchtowers: string[];
  thunderheadUnlocked: boolean;
  reserveBalances: Record<ReserveId, number>;
  reserveHouseLevels: Record<ReserveId, number>;
  cycleIsDay: boolean;
  cycleRemainingSec: number;
  timeOfDay: TimeOfDay;
  isStormActive: boolean;
  gyroSupported: boolean;
  gyroActive: boolean;
  gamepadConnected: boolean;
  pointerLocked: boolean;
  activeInputSource: 'touch' | 'keyboard';
  lastNotice: string | null;
  skills: HunterSkillsState;
  skillModifiers: SkillStatModifiers;
}
