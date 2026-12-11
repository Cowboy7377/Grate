export type ControlScheme = 'touch' | 'motion_pad' | 'both';

export type TimeOfDay = 'dawn' | 'golden' | 'dusk' | 'night';

export type Stance = 'standing' | 'crouch' | 'prone';

export type AnimalSex = 'male' | 'female';

export type BiomeId = 'plains' | 'forest' | 'mountains';

export type SpeciesId =
  | 'buffalo'
  | 'pronghorn'
  | 'elk'
  | 'red_deer'
  | 'deer'
  | 'caribou'
  | 'dall_sheep'
  | 'bighorn_sheep'
  | 'mountain_goat'
  | 'bear'
  | 'wolf'
  | 'cougar'
  | 'coyote'
  | 'hare'
  | 'turkey'
  | 'duck'
  | 'bird'
  // Yukon Divide exclusive subarctic species (zero overlap with Timberline)
  | 'muskox'
  | 'moose'
  | 'polar_bear'
  | 'stone_sheep'
  | 'wolverine'
  | 'lynx'
  | 'arctic_fox'
  | 'ptarmigan'
  | 'spruce_grouse'
  | 'snow_goose'
  | 'king_eider';

export type DuckVariant =
  | 'mallard'
  | 'wood_duck'
  | 'pintail'
  | 'canvasback'
  | 'mandarin'
  | 'harlequin';

// Every animal species now has its own dedicated call!
export type CallType = SpeciesId;

export type AnimalBehavior =
  | 'grazing'
  | 'walking'
  | 'alert'
  | 'fleeing'
  | 'chasing'
  | 'wounded'
  | 'downed';

export type HitZone = 'vital' | 'head' | 'body' | 'miss';

export type ScopeZoom = 1 | 2 | 3 | 4 | 6 | 8 | 9 | 12 | 16 | 24;

export type WeaponCategory = 'rifle' | 'shotgun' | 'pistol' | 'knife' | 'dagger' | 'saber';

export type VehicleSpecId =
  | 'paddle_boat'
  | 'motor_boat'
  | 'atv_basic'
  | 'atv_pro'
  | 'utv_6x6'
  | 'arctic_kayak'
  | 'glacier_skiff'
  | 'yukon_quad'
  | 'yukon_snowcat'
  | 'yukon_hauler';

export interface VehicleSpec {
  id: VehicleSpecId;
  name: string;
  shortName: string;
  kind: 'water' | 'land';
  reserveOrigin: ReserveId;
  speedMs: number;
  bigCap: number;
  smallCap: number;
  maxCargoUnits: number; // big = 3, small = 1
  priceCoins: number;
  isRental?: boolean;
  carriesCanoe: boolean;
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

export interface ScopeSpec {
  id: string;
  name: string;
  reserveOrigin: ReserveId;
  price: number;
  zoomLevels: ScopeZoom[];
  maxZoom: ScopeZoom;
  desc: string;
}

export interface WeaponSpec {
  id: string;
  name: string;
  category: WeaponCategory;
  reserveOrigin: ReserveId;
  tier: number;
  price: number;
  damage: number;
  pellets: number;
  spreadRad: number;
  maxRange: number;
  magSize: number;
  reloadSec: number;
  supportsScope: boolean;
  desc: string;
}

export interface InventoryItem {
  uid: string;
  kind: 'weapon' | 'scope';
  specId: string;
  name: string;
  category?: WeaponCategory;
  attachedScopeId?: string | null;
  reserveOrigin?: ReserveId;
}

export interface CarriedCarcass {
  id: string;
  species: SpeciesId;
  sex: AnimalSex;
  duckVariant?: DuckVariant;
  speciesName: string;
  sizeClass: 'small' | 'big';
  biome: BiomeId;
  weightKg: number;
  antlerPoints?: number;
  sellValue: number;
  taxidermyCost: number;
  isMountReady?: boolean;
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

export type CampStationId =
  | 'house'
  | 'butcher'
  | 'gunsmith'
  | 'realestate'
  | 'taxidermist'
  | 'dock'
  | 'vehicle'
  | 'trader';

export type GraphicsQuality = 'ultra_smooth' | 'balanced' | 'high';

export type HudLayoutPreference = 'auto' | 'phone' | 'standard';

export interface ControlSettings {
  scheme: ControlScheme;
  aimSensitivity: number;
  gyroSensitivity: number;
  invertY: boolean;
  swapHands: boolean;
  aimAssist: boolean;
  soundEnabled: boolean;
  graphicsQuality: GraphicsQuality;
  autoResolutionScale: boolean;
  hudLayout: HudLayoutPreference;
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

export interface HudTelemetry {
  activeReserveId: ReserveId;
  reserveName: string;
  currencyLabel: string;
  currencyShort: string;
  coldBorePenaltyActive: boolean;
  activeWeaponOrigin: ReserveId;
  playerX: number;
  playerZ: number;
  headingDeg: number;
  windDirectionDeg: number;
  windSpeedMs: number;
  stance: Stance;
  isSprinting: boolean;
  isInWater: boolean;
  waterSpeedStatus: 'none' | 'normal' | 'buoyant' | 'heavy';
  biome: BiomeId;
  health: number;
  maxHealth: number;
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
  bigCarryCount: number;
  smallCarryCount: number;
  carryUnitsUsed: number;
  carryUnitsMax: number;
  carryingCanoe: boolean;
  taxidermyOrders: TaxidermyOrder[];
  placedMounts: PlacedMount[];
  activeWeaponCategory: WeaponCategory;
  activeWeaponName: string;
  hasScopeEquipped: boolean;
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
  homeInteractTarget: 'bed' | 'chest' | 'desk' | 'bench' | 'tracker' | 'ledger' | 'door' | null;
  insideShop: CampStationId | null;
  shopInteractTarget: 'npc' | 'door' | null;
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
  cycleIsDay: boolean;
  cycleRemainingSec: number;
  timeOfDay: TimeOfDay;
  gyroSupported: boolean;
  gyroActive: boolean;
  gamepadConnected: boolean;
  pointerLocked: boolean;
  activeInputSource: 'touch' | 'keyboard';
  lastNotice: string | null;
}

export interface InputAxes {
  moveX: number;
  moveY: number;
  lookX: number;
  lookY: number;
}

export type ReserveId = 'timberline' | 'glacier_basin' | 'redwood_foglands' | 'prairie_wetlands';

export interface ReserveOutpost {
  id: 'base_camp' | 'plains_camp' | 'forest_camp' | 'mountain_camp';
  name: string;
  biome: BiomeId;
  x: number;
  z: number;
  elevation: number;
  alwaysUnlocked: boolean;
  facilities: string;
}

export interface ReserveDefinition {
  id: ReserveId;
  name: string;
  region: string;
  biome: string;
  areaKm2: string;
  speciesSummary: string;
  available: boolean;
  accentHex: string;
  currencyLabel: string;
  currencyShort: string;
  watercraftName: string;
  rentalBoatName: string;
}

export interface MapMarker {
  id: string;
  kind: 'downed' | 'track' | 'blood' | 'vehicle' | 'dropped';
  label: string;
  x: number;
  z: number;
}

export interface ReserveBucketState {
  coins: number;
  houseLevel: number;
  chestItems: InventoryItem[];
  placedMounts: PlacedMount[];
  taxidermyOrders: TaxidermyOrder[];
  unlockedCalls: SpeciesId[];
  ownedLandVehicles: VehicleSpecId[];
  discoveredOutposts: string[];
  deskState: DeskState;
  housePerks: HousePerksState;
  trophies: TrophyEntry[];
  harvestedCount: number;
}

export interface SavedGameFile {
  id: string;
  savedAt: number;
  reserveId?: ReserveId;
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
  taxidermyOrders: TaxidermyOrder[];
  trophies: TrophyEntry[];
  reserveBuckets?: Partial<Record<ReserveId, ReserveBucketState>>;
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
  body: string;
  tag: string;
  updatedAt: number;
}

export interface DeskState {
  contracts: HuntingContract[];
  notes: DeskNote[];
  contractsCompletedTotal: number;
  contractsRefreshSec?: number;
}

export type HomeFeatureModalKind = 'bench' | 'tracker' | 'ledger';

export interface HousePerksState {
  restedRemainingSec: number;
  restedTier: number;
  unclaimedEstateCoins: number;
  bankedEstateDays: number;
  lastEstatePayoutCount: number;
  lastEstateDailyRate: number;
}

export interface WildlifeSpeciesPulse {
  species: SpeciesId;
  speciesName: string;
  count: number;
  trophyCount: number;
  sizeClass: 'small' | 'big';
}

export interface WildlifeBiomeHotspot {
  biome: BiomeId;
  biomeLabel: string;
  outpostHint: string;
  totalActive: number;
  trophyCount: number;
  activityLevel: 'Quiet' | 'Steady' | 'Prime Hotspot';
  topSpecies: WildlifeSpeciesPulse[];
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



