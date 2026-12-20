import * as THREE from 'three';
import {
  BiomeId,
  CallType,
  CampStationId,
  CarriedCarcass,
  ControlSettings,
  DeskState,
  GraphicsQuality,
  HomeFeatureModalKind,
  HousePerksState,
  HudTelemetry,
  HunterSkillsState,
  InventoryItem,
  MapMarker,
  PlacedMount,
  ReserveBucketState,
  ReserveId,
  SavedGameFile,
  ScopeZoom,
  ShotEvaluation,
  SkillId,
  SkillStatModifiers,
  SpeciesId,
  Stance,
  TaxidermyOrder,
  TimeOfDay,
  TraderOffer,
  TrophyEntry,
  VehicleSpecId,
  WeaponSpec,
  WildlifeBiomeHotspot,
  WildlifeTrackerSnapshot,
} from '../types/game';
import { WildernessAudio } from './audio';
import { BallisticsSystem, createBallisticsSystem } from './ballistics';
import { CampSystem, createCampSystem } from './camp';
import { createEnvironment, EnvironmentRig } from './environment';
import { createHomeInteriorSystem, HomeInteriorSystem } from './homeInterior';
import { UnifiedInputController } from './input';
import { createMaterialLibrary, MaterialLibrary } from './materials';
import { createOutpostSystem, OutpostSystem } from './outposts';
import {
  getOutpostsForReserve,
  getReserveBiomeLabel,
  getReserveDefinition,
} from './reserves';
import {
  BIOME_REWARD_MULT,
  computeEstateDailyRate,
  getCallsForReserve,
  getHouseUpgrade,
  getHouseUpgradesForReserve,
  getScopeSpec,
  getSpeciesCallSpec,
  getWeaponSpec,
  isMeleeCategory,
  MOTOR_BOAT_RENTAL_PRICE,
  roundToSolid5,
  SPECIES_ECONOMY,
  VEHICLE_CATALOG,
  WEAPON_CATALOG,
} from './shopCatalog';
import {
  addXpToSkills,
  canUpgradeSkill,
  cloneSkillsState,
  computeDiscountedPrice,
  computeSkillModifiers,
  countSpentSkillPoints,
  createDefaultSkillsState,
  createEmptyRanks,
  getSkillPointCost,
  normalizeSkillsState,
  SKILL_NODE_MAP,
} from './skills';
import { createShopInteriorSystem, ShopInteriorSystem } from './shopInteriors';
import { getShopAccessKind, getShopNpcProfile, pickReplacementContract } from './shopNpcData';
import {
  cloneReserveBucket,
  createDefaultReserveBucket,
  defaultCareerSave,
  getLastManualResetAt,
  isReserveBucketEmpty,
  loadCareerSave,
  loadDeskState,
  loadHousePerksState,
  loadTrophies,
  replaceAllTrophies,
  resetActiveCareerStorage,
  resetDeskState,
  resetHousePerksState,
  saveCareerState,
  saveDeskState,
  saveHousePerksState,
  saveTimeOfDay,
} from './storage';
import {
  CAMP_ELEVATION,
  CREEK_WATER_LEVEL,
  createTerrain,
  DOCK_SURFACE_Y,
  dockDeckHeightAt,
  getBiomeAt,
  getCampCoords,
  groundHeightAt,
  isWaterAt,
  PLAYABLE_RADIUS,
  ropeBridgeDeckHeightAt,
  setActiveTerrainReserve,
  walkableHeightAt,
} from './terrain';
import {
  createVehicleSystem,
  DroppedWorldItem,
  VehicleInstance,
  VehicleSystem,
} from './vehicles';
import { createWeaponViewModel, WeaponViewModel } from './weapons';
import { AnimalInstance, createWildlifeSystem, WildlifeSystem } from './wildlife';
import { createLightningStormSystem, LightningStormSystem } from './lightningStorm';
import { AnimalSpawnDensity } from '../types/game';

export interface EngineCallbacks {
  onTelemetry: (telemetry: HudTelemetry) => void;
  onShotResult: (shot: ShotEvaluation) => void;
  onHarvest: (trophy: TrophyEntry) => void;
  onOpenStation: (station: CampStationId) => void;
  onOpenNpcDialogue: (station: CampStationId) => void;
  onOpenDesk: () => void;
  onOpenHomeFeature: (kind: HomeFeatureModalKind) => void;
  onDeskStateChange: (desk: DeskState) => void;
  onContextLost: (lost: boolean) => void;
}

function getStationLabel(station: CampStationId, reserveId: ReserveId): string {
  if (station === 'house') {
    if (reserveId === 'glacier_basin') return 'Yukon Expedition Lodge & Chest';
    if (reserveId === 'tian_shan') return 'Safari Camp & Chest';
    return 'Hunter Lodge & Chest';
  }
  return getShopNpcProfile(station, reserveId).shopTitle;
}

type PlayableReserveId = 'timberline' | 'glacier_basin' | 'tian_shan' | 'thunderhead_peaks';
const PLAYABLE_RESERVE_IDS: PlayableReserveId[] = ['timberline', 'glacier_basin', 'tian_shan', 'thunderhead_peaks'];

function resolvePlayableReserveId(id?: string | null): PlayableReserveId {
  if (id === 'glacier_basin') return 'glacier_basin';
  if (id === 'tian_shan') return 'tian_shan';
  if (id === 'thunderhead_peaks') return 'thunderhead_peaks';
  return 'timberline';
}

const CYCLE_TOTAL_SEC = 600; // 300s (5m) Day + 300s (5m) Night
const DAY_DURATION_SEC = 300;
const TRADER_ROTATION_SEC = 180; // ~3 minutes
const CONTRACT_ROTATION_SEC = 300; // 5 minutes
const RESTED_DURATION_SEC = 360; // 6 minutes daylight expedition buff
const BIG_CARRY_MAX = 1;
const SMALL_CARRY_MAX = 5;

const _forward = new THREE.Vector3();
const _right = new THREE.Vector3();
const _moveVec = new THREE.Vector3();
const _lookDir = new THREE.Vector3();

interface GraphicsPresetSpec {
  dprMin: number;
  dprMax: number;
  dprInitial: number;
  shadowMapSize: number;
  shadowType: THREE.ShadowMapType;
  shadowBound: number;
  cameraFar: number;
  scopedFar: number;
  fogMult: number;
  snowDensity: number;
  grassFadeStart: number;
  grassFadeEnd: number;
  foliageCullDist: number;
  scatterRange: number;
  treeRange: number;
  wildlifeMaxDist: number;
  wildlifeSmallDist: number;
  wildlifeShadowDist: number;
  hudInterval: number;
}

const GRAPHICS_PRESET_CONFIG: Record<GraphicsQuality, GraphicsPresetSpec> = {
  ultra_smooth: {
    dprMin: 0.65,
    dprMax: 0.95,
    dprInitial: 0.85,
    shadowMapSize: 512,
    shadowType: THREE.PCFShadowMap,
    shadowBound: 34,
    cameraFar: 380,
    scopedFar: 560,
    fogMult: 1.24,
    snowDensity: 0.45,
    grassFadeStart: 52,
    grassFadeEnd: 82,
    foliageCullDist: 230,
    scatterRange: 95,
    treeRange: 300,
    wildlifeMaxDist: 280,
    wildlifeSmallDist: 135,
    wildlifeShadowDist: 36,
    hudInterval: 0.16,
  },
  balanced: {
    dprMin: 0.78,
    dprMax: 1.18,
    dprInitial: 1.05,
    shadowMapSize: 768,
    shadowType: THREE.PCFShadowMap,
    shadowBound: 48,
    cameraFar: 520,
    scopedFar: 680,
    fogMult: 1.0,
    snowDensity: 0.75,
    grassFadeStart: 88,
    grassFadeEnd: 132,
    foliageCullDist: 360,
    scatterRange: 145,
    treeRange: 440,
    wildlifeMaxDist: 380,
    wildlifeSmallDist: 190,
    wildlifeShadowDist: 50,
    hudInterval: 0.13,
  },
  high: {
    dprMin: 0.95,
    dprMax: 1.45,
    dprInitial: 1.25,
    shadowMapSize: 1024,
    shadowType: THREE.PCFSoftShadowMap,
    shadowBound: 60,
    cameraFar: 700,
    scopedFar: 780,
    fogMult: 0.92,
    snowDensity: 1.0,
    grassFadeStart: 120,
    grassFadeEnd: 175,
    foliageCullDist: 520,
    scatterRange: 195,
    treeRange: 620,
    wildlifeMaxDist: 460,
    wildlifeSmallDist: 260,
    wildlifeShadowDist: 62,
    hudInterval: 0.1,
  },
};

export class HuntingEngine {
  private container: HTMLElement;
  private callbacks: EngineCallbacks;
  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private isSoftwareGl: boolean;

  private materials: MaterialLibrary;
  private terrainMesh: THREE.Mesh;
  private waterMesh: THREE.Mesh;
  private terrainCleanup: () => void;
  private environment: EnvironmentRig;
  private camp: CampSystem;
  private outposts: OutpostSystem;
  private vehicles: VehicleSystem;
  private homeInterior: HomeInteriorSystem;
  private shopInterior: ShopInteriorSystem;
  private wildlife: WildlifeSystem;
  private lightningStorm: LightningStormSystem;
  private spawnDensity: AnimalSpawnDensity = 'normal';
  private weaponModel: WeaponViewModel;
  private ballistics: BallisticsSystem;
  public audio: WildernessAudio;
  public input: UnifiedInputController;

  private frameId = 0;
  private disposed = false;
  private paused = true;
  private keepTimersAlive = false;
  private clock = new THREE.Clock();
  private lastHudPush = 0;
  private lastSprinting = false;
  private lastNoiseLevel = 0;
  private lastDownwindAlert = false;

  // Player state — spawns at active reserve Base Camp near East Dock & Campfire
  private activeReserveId: PlayableReserveId = 'timberline';
  private reserveBuckets: Record<PlayableReserveId, ReserveBucketState>;
  private playerPos = new THREE.Vector3(0, CAMP_ELEVATION, 6.5);
  private outdoorSavedPos = new THREE.Vector3(0, CAMP_ELEVATION, 6.5);
  private outdoorSavedYaw = Math.PI * 0.1;
  private obstacleGrid = new Map<number, Array<{ x: number; z: number; radius: number }>>();
  private insideHome = false;
  private insideShop: CampStationId | null = null;
  private isInWater = false;
  private isSprintSwimming = false;
  private amphibiousShorePrompt: 'to_water' | 'to_land' | null = null;
  private deskState: DeskState;
  private waterSpeedStatus: 'none' | 'normal' | 'buoyant' | 'heavy' = 'none';
  private yaw = Math.PI * 0.1;
  private pitch = -0.02;
  private stance: Stance = 'standing';
  private eyeHeight = 1.68;
  private jumpOffsetY = 0;
  private jumpVelY = 0;
  private landDip = 0;
  private justLandedInsideHome = false;
  private bobPhase = 0;
  private health = 100;
  private maxHealth = 100;
  private stamina = 100;
  private maxStamina = 100;
  private damageRegenDelay = 0;
  private skills: HunterSkillsState = createDefaultSkillsState();

  // Career, Economy, Vehicles, Calls & Discovery (per-reserve isolated except carried hotbar!)
  private coins = 0;
  private houseLevel = 1;
  private hotbar: (InventoryItem | null)[] = [];
  private chestItems: InventoryItem[] = [];
  private activeHotbarSlot = 0;
  private magAmmoByUid = new Map<string, number>();
  private carriedCarcasses: CarriedCarcass[] = [];
  private carryingCanoe = false;
  private taxidermyOrders: TaxidermyOrder[] = [];
  private placedMounts: PlacedMount[] = [];
  private harvestedCount = 0;

  private activeVehicleId: string | null = null;
  private ownedLandVehicles: VehicleSpecId[] = [];
  private discoveredOutposts: string[] = ['base_camp'];
  private thunderheadUnlocked = false;

  // Reserve Species Calls (starts with 0!) + 3-minute rotating Trapper Shop
  private unlockedCalls: SpeciesId[] = [];
  private activeCallType: CallType | null = null;
  private callCooldown = 0;
  private traderOffers: TraderOffer[] = [];
  private traderRefreshSec = TRADER_ROTATION_SEC;
  private contractRefreshSec = CONTRACT_ROTATION_SEC;
  private lastContractPersistSec = -1;
  private housePerks: HousePerksState;
  private lastPerksPersistSec = -1;
  private sleepGrantedRestedTier = 0;
  private sleepAccruedEstateCoins = 0;

  // Optics & Ballistics state
  private isScoped = false;
  private scopeZoom: ScopeZoom = 1;
  private isReloading = false;
  private reloadTimer = 0;
  private shotCooldown = 0;

  // Wind & 10-Min Day/Night Cycle state
  private windDirectionDeg = 65;
  private windSpeedMs = 3.4;
  private windTimer = 0;
  private cycleTimeSec = 105;
  private timeOfDay: TimeOfDay;

  private lastNotice: string | null = null;
  private noticeTimer = 0;
  private rangeRaycaster = new THREE.Raycaster();
  private rangeDistance: number | null = null;
  private rangeTargetSpecies: string | null = null;
  private lastRangeCheck = 0;

  private isSleeping = false;
  private sleepElapsed = 0;
  private readonly sleepDurationSec = 5.0;
  private sleepSwitchedToDawn = false;
  private sleepRotatedContracts = false;
  private sleepStartPos = new THREE.Vector3();
  private sleepStartYaw = 0;
  private sleepStartPitch = 0;
  private sleepStartEye = 1.68;
  private sleepPillowPos = new THREE.Vector3();
  private sleepTargetYaw = 0;

  private settings: ControlSettings;
  private currentPixelRatio = 1;
  private smoothedFrameMs = 16.6;
  private fpsAdjustCooldown = 1.5;
  private lastAppliedScopedFar = false;
  private appliedShadowType: THREE.ShadowMapType = THREE.PCFShadowMap;

  constructor(
    container: HTMLElement,
    initialSettings: ControlSettings,
    initialTod: TimeOfDay,
    callbacks: EngineCallbacks,
    initialReserveId?: ReserveId
  ) {
    this.container = container;
    this.settings = { ...initialSettings };
    this.spawnDensity = initialSettings.spawnDensity ?? 'normal';
    this.timeOfDay = initialTod;
    this.cycleTimeSec =
      initialTod === 'dawn' ? 18 : initialTod === 'golden' ? 115 : initialTod === 'dusk' ? 275 : 410;
    this.callbacks = callbacks;

    const save = loadCareerSave();
    const resolvedReserve: PlayableReserveId =
      initialReserveId === 'glacier_basin' ||
      initialReserveId === 'tian_shan' ||
      initialReserveId === 'timberline'
        ? initialReserveId
        : resolvePlayableReserveId(save.activeReserveId);
    this.activeReserveId = resolvedReserve;

    const timSaved = save.reserveBuckets?.timberline ?? createDefaultReserveBucket('timberline');
    const yukSaved = save.reserveBuckets?.glacier_basin ?? createDefaultReserveBucket('glacier_basin');
    const tianSaved = save.reserveBuckets?.tian_shan ?? createDefaultReserveBucket('tian_shan');
    const thSaved = save.reserveBuckets?.thunderhead_peaks ?? createDefaultReserveBucket('thunderhead_peaks');
    this.reserveBuckets = {
      timberline: {
        ...timSaved,
        deskState: loadDeskState('timberline'),
        housePerks: loadHousePerksState('timberline'),
        trophies: loadTrophies('timberline'),
      },
      glacier_basin: {
        ...yukSaved,
        deskState: loadDeskState('glacier_basin'),
        housePerks: loadHousePerksState('glacier_basin'),
        trophies: loadTrophies('glacier_basin'),
      },
      tian_shan: {
        ...tianSaved,
        deskState: loadDeskState('tian_shan'),
        housePerks: loadHousePerksState('tian_shan'),
        trophies: loadTrophies('tian_shan'),
      },
      thunderhead_peaks: {
        ...thSaved,
        deskState: loadDeskState('thunderhead_peaks'),
        housePerks: loadHousePerksState('thunderhead_peaks'),
        trophies: loadTrophies('thunderhead_peaks'),
      },
    };

    this.hotbar = save.hotbar;
    this.activeHotbarSlot = save.activeHotbarSlot;
    this.deskState = this.reserveBuckets[this.activeReserveId].deskState;
    this.housePerks = this.reserveBuckets[this.activeReserveId].housePerks;
    this.hydrateFromActiveBucket();
    this.skills = normalizeSkillsState(save.skills, this.harvestedCount);
    this.recalcMaxHealth(true);

    for (const item of [
      ...this.hotbar,
      ...this.reserveBuckets.timberline.chestItems,
      ...this.reserveBuckets.glacier_basin.chestItems,
      ...this.reserveBuckets.tian_shan.chestItems,
    ]) {
      if (item && item.kind === 'weapon') {
        this.magAmmoByUid.set(item.uid, getWeaponSpec(item.specId).magSize);
      }
    }

    this.rotateTraderOffers();

    this.isSoftwareGl = (() => {
      const gl = document.createElement('canvas').getContext('webgl2');
      if (!gl) return true;
      const ext = gl.getExtension('WEBGL_debug_renderer_info');
      const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
      const gpu = String(gl.getParameter(param));
      gl.getExtension('WEBGL_lose_context')?.loseContext();
      return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
    })();

    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isSoftwareGl,
      powerPreference: 'high-performance',
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.1;
    this.renderer.shadowMap.enabled = !this.isSoftwareGl;
    const initQualitySpec = GRAPHICS_PRESET_CONFIG[this.settings.graphicsQuality ?? 'balanced'];
    this.appliedShadowType = initQualitySpec.shadowType;
    this.renderer.shadowMap.type = this.appliedShadowType;

    const w = container.clientWidth || window.innerWidth;
    const h = container.clientHeight || window.innerHeight;
    this.renderer.setSize(w, h);
    this.renderer.domElement.style.display = 'block';
    this.renderer.domElement.style.width = '100%';
    this.renderer.domElement.style.height = '100%';
    container.appendChild(this.renderer.domElement);

    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(
      this.getBaseFov(),
      w / h,
      0.1,
      initQualitySpec.cameraFar
    );
    this.camera.rotation.order = 'YXZ';
    this.scene.add(this.camera);

    setActiveTerrainReserve(this.activeReserveId);
    this.materials = createMaterialLibrary(this.renderer, this.isSoftwareGl);
    this.materials.setReserveMode(this.activeReserveId);
    const terrain = createTerrain(this.materials, this.activeReserveId);
    this.terrainMesh = terrain.terrainMesh;
    this.waterMesh = terrain.waterMesh;
    this.scene.add(this.terrainMesh, this.waterMesh);
    this.terrainCleanup = terrain.dispose;

    this.environment = createEnvironment(
      this.scene,
      this.renderer,
      this.materials,
      this.isSoftwareGl,
      this.timeOfDay,
      this.activeReserveId
    );
    this.environment.updateCycle(this.cycleTimeSec / CYCLE_TOTAL_SEC);
    this.applyGraphicsQuality(true);

    this.audio = new WildernessAudio();
    this.audio.setEnabled(this.settings.soundEnabled);

    this.wildlife = createWildlifeSystem(
      this.scene,
      this.materials,
      this.isSoftwareGl,
      this.environment.obstacles,
      this.activeReserveId,
      this.spawnDensity
    );
    this.lightningStorm = createLightningStormSystem(
      this.scene,
      this.activeReserveId,
      this.audio,
      {
        onDirectLightningHit: () => this.handleLethalLightningHit(),
        onSpookNearbyPredators: (sx, sz, radius) => this.spookPredatorsNear(sx, sz, radius),
        onNotice: (msg, sec) => this.setNotice(msg, sec),
      }
    );
    this.camp = createCampSystem(
      this.scene,
      this.materials,
      this.wildlife.createTaxidermyPoseModel,
      this.isSoftwareGl,
      this.activeReserveId
    );
    this.outposts = createOutpostSystem(
      this.scene,
      this.materials,
      this.isSoftwareGl,
      this.activeReserveId
    );
    this.vehicles = createVehicleSystem(
      this.scene,
      this.materials,
      this.wildlife.createCarcassModel,
      this.activeReserveId
    );
    this.homeInterior = createHomeInteriorSystem(
      this.scene,
      this.materials,
      this.wildlife.createTaxidermyPoseModel,
      this.activeReserveId
    );
    this.shopInterior = createShopInteriorSystem(
      this.scene,
      this.materials,
      this.wildlife.createTaxidermyPoseModel,
      this.isSoftwareGl,
      this.activeReserveId
    );
    this.weaponModel = createWeaponViewModel(this.camera, this.materials);
    this.syncWeaponViewModel();

    this.ballistics = createBallisticsSystem(this.scene);

    this.input = new UnifiedInputController(this.settings);
    this.input.attachPointerLockElement(this.renderer.domElement);
    this.input.onFire = () => this.fireWeapon();
    this.input.onJump = () => this.jump();
    this.input.onScopeToggle = () => this.cycleScope();
    this.input.onCrouchToggle = () => this.cycleStance();
    this.input.onCall = () => this.useGameCall();
    this.input.onCycleCall = () => this.cycleCallType();
    this.input.onReload = () => this.reloadWeapon();
    this.input.onReloadOrHarvest = () => this.triggerPrimaryContextAction();
    this.input.onDropOrUnload = () => this.triggerDropOrUnload();
    this.input.onCanoeAction = () => this.triggerCanoeAction();
    this.input.onHotbarSelect = (idx) => this.selectHotbarSlot(idx);

    const initCamp = getCampCoords(this.activeReserveId);
    this.playerPos.set(
      initCamp.x,
      walkableHeightAt(initCamp.x, initCamp.z + 6.5, this.activeReserveId).y,
      initCamp.z + 6.5
    );
    this.outdoorSavedPos.copy(this.playerPos);
    this.rebuildObstacleGrid();

    if (!this.isSoftwareGl) {
      this.renderer.compile(this.scene, this.camera);
    }

    this.renderer.domElement.addEventListener('webglcontextlost', this.onContextLost);
    this.renderer.domElement.addEventListener('webglcontextrestored', this.onContextRestored);
    window.addEventListener('resize', this.onResize);

    this.clock.start();
    this.tick();
  }

  private getCurrencyLabel(): string {
    return getReserveDefinition(this.activeReserveId).currencyLabel;
  }

  private getCurrencyShort(): string {
    return getReserveDefinition(this.activeReserveId).currencyShort;
  }

  private getWatercraftName(): string {
    return getReserveDefinition(this.activeReserveId).watercraftName;
  }

  private getRentalBoatName(): string {
    return getReserveDefinition(this.activeReserveId).rentalBoatName;
  }

  private hydrateFromActiveBucket(): void {
    const b = this.reserveBuckets[this.activeReserveId];
    this.coins = b.coins;
    this.houseLevel = Math.max(1, Math.min(4, b.houseLevel));
    this.chestItems = b.chestItems.map((c) => ({ ...c }));
    this.placedMounts = b.placedMounts.map((m) => ({ ...m }));
    this.taxidermyOrders = b.taxidermyOrders.map((o) => ({ ...o, carcass: { ...o.carcass } }));
    this.unlockedCalls = [...b.unlockedCalls];
    this.activeCallType = this.unlockedCalls[0] ?? null;
    this.ownedLandVehicles = [...b.ownedLandVehicles];
    this.discoveredOutposts = b.discoveredOutposts.length
      ? Array.from(new Set(['base_camp', ...b.discoveredOutposts]))
      : ['base_camp'];
    this.deskState = b.deskState;
    this.contractRefreshSec = b.deskState.contractsRefreshSec ?? CONTRACT_ROTATION_SEC;
    this.lastContractPersistSec = this.contractRefreshSec;
    this.housePerks = b.housePerks;
    this.lastPerksPersistSec = b.housePerks.restedRemainingSec;
    this.harvestedCount = b.harvestedCount ?? 0;
  }

  private syncCurrentBucket(): void {
    this.reserveBuckets[this.activeReserveId] = {
      coins: this.coins,
      houseLevel: this.houseLevel,
      chestItems: this.chestItems.map((c) => ({ ...c })),
      placedMounts: this.placedMounts.map((m) => ({ ...m })),
      taxidermyOrders: this.taxidermyOrders.map((o) => ({ ...o, carcass: { ...o.carcass } })),
      unlockedCalls: [...this.unlockedCalls],
      ownedLandVehicles: [...this.ownedLandVehicles],
      discoveredOutposts: [...this.discoveredOutposts],
      deskState: {
        ...this.deskState,
        contractsRefreshSec: Math.ceil(this.contractRefreshSec),
      },
      housePerks: { ...this.housePerks },
      trophies: loadTrophies(this.activeReserveId),
      harvestedCount: this.harvestedCount,
    };
    saveDeskState(this.reserveBuckets[this.activeReserveId].deskState, this.activeReserveId);
    saveHousePerksState(this.housePerks, this.activeReserveId);
  }

  private rebuildReserveWorld(targetReserveId: PlayableReserveId): void {
    this.activeReserveId = targetReserveId;
    setActiveTerrainReserve(targetReserveId);
    this.materials.setReserveMode(targetReserveId);

    this.scene.remove(this.terrainMesh, this.waterMesh);
    this.terrainCleanup();
    const terrain = createTerrain(this.materials, targetReserveId);
    this.terrainMesh = terrain.terrainMesh;
    this.waterMesh = terrain.waterMesh;
    this.scene.add(this.terrainMesh, this.waterMesh);
    this.terrainCleanup = terrain.dispose;

    this.environment.dispose();
    this.environment = createEnvironment(
      this.scene,
      this.renderer,
      this.materials,
      this.isSoftwareGl,
      this.timeOfDay,
      targetReserveId
    );
    this.environment.updateCycle(this.cycleTimeSec / CYCLE_TOTAL_SEC);
    this.applyGraphicsQuality(false);

    this.wildlife.dispose();
    this.wildlife = createWildlifeSystem(
      this.scene,
      this.materials,
      this.isSoftwareGl,
      this.environment.obstacles,
      targetReserveId,
      this.spawnDensity
    );

    this.lightningStorm.dispose();
    this.lightningStorm = createLightningStormSystem(
      this.scene,
      targetReserveId,
      this.audio,
      {
        onDirectLightningHit: () => this.handleLethalLightningHit(),
        onSpookNearbyPredators: (sx, sz, radius) => this.spookPredatorsNear(sx, sz, radius),
        onNotice: (msg, sec) => this.setNotice(msg, sec),
      }
    );

    this.camp.dispose();
    this.camp = createCampSystem(
      this.scene,
      this.materials,
      this.wildlife.createTaxidermyPoseModel,
      this.isSoftwareGl,
      targetReserveId
    );

    this.outposts.dispose();
    this.outposts = createOutpostSystem(
      this.scene,
      this.materials,
      this.isSoftwareGl,
      targetReserveId
    );

    this.vehicles.dispose();
    this.vehicles = createVehicleSystem(
      this.scene,
      this.materials,
      this.wildlife.createCarcassModel,
      targetReserveId
    );

    this.homeInterior.setReserve(targetReserveId);
    this.shopInterior.setReserve(targetReserveId);
    this.rebuildObstacleGrid();
  }

  public getActiveReserveId(): ReserveId {
    return this.activeReserveId;
  }

  public switchReserve(targetReserveId: ReserveId): { ok: boolean; msg: string } {
    if (
      targetReserveId !== 'timberline' &&
      targetReserveId !== 'glacier_basin' &&
      targetReserveId !== 'tian_shan' &&
      targetReserveId !== 'thunderhead_peaks'
    ) {
      return { ok: false, msg: 'That reserve is not open for hunting permits yet.' };
    }
    if (targetReserveId === 'thunderhead_peaks' && !this.thunderheadUnlocked) {
      this.syncCurrentBucket();
      const timHouse = this.reserveBuckets.timberline.houseLevel;
      const yukHouse = this.reserveBuckets.glacier_basin.houseLevel;
      const tianHouse = this.reserveBuckets.tian_shan.houseLevel;
      const timCoins = this.reserveBuckets.timberline.coins;
      const yukCoins = this.reserveBuckets.glacier_basin.coins;
      const tianCoins = this.reserveBuckets.tian_shan.coins;

      if (timHouse < 4 || yukHouse < 4 || tianHouse < 4) {
        return {
          ok: false,
          msg: 'Thunderhead Peaks is Locked! Requires Level 4 House in Timberline, Yukon, and Africa (Tian Shan).',
        };
      }
      if (timCoins < 1000 || yukCoins < 1000 || tianCoins < 1000) {
        return {
          ok: false,
          msg: 'Thunderhead Peaks requires 1000 DC, 1000 YN, and 1000 SS to charter!',
        };
      }
      this.reserveBuckets.timberline.coins -= 1000;
      this.reserveBuckets.glacier_basin.coins -= 1000;
      this.reserveBuckets.tian_shan.coins -= 1000;
      this.thunderheadUnlocked = true;
    }
    if (targetReserveId === this.activeReserveId) {
      return { ok: true, msg: `Already hunting in ${getReserveDefinition(targetReserveId).name}.` };
    }
    if (this.carriedCarcasses.length > 0 || this.carryingCanoe) {
      const msg = 'Sell, mount, or drop carried game & watercraft before chartering to another reserve!';
      this.setNotice(msg, 3.8);
      return { ok: false, msg };
    }
    if (this.isSleeping) {
      return { ok: false, msg: 'Cannot charter a flight while sleeping.' };
    }

    if (this.activeVehicleId) {
      const curV = this.vehicles.vehicles.find((v) => v.id === this.activeVehicleId);
      if (curV) curV.speed = 0;
      this.activeVehicleId = null;
    }
    if (this.insideHome) this.exitHome();
    if (this.insideShop) this.exitShop();

    this.syncCurrentBucket();
    this.activeReserveId = targetReserveId;
    this.hydrateFromActiveBucket();

    for (const item of [...this.hotbar, ...this.chestItems]) {
      if (item && item.kind === 'weapon' && !this.magAmmoByUid.has(item.uid)) {
        this.magAmmoByUid.set(item.uid, getWeaponSpec(item.specId).magSize);
      }
    }

    this.isScoped = false;
    this.scopeZoom = 1;
    this.isReloading = false;
    this.shotCooldown = 0;
    this.callCooldown = 0;
    this.rangeDistance = null;
    this.rangeTargetSpecies = null;
    this.isInWater = false;
    this.isSprintSwimming = false;
    this.amphibiousShorePrompt = null;
    this.waterSpeedStatus = 'none';

    this.rebuildReserveWorld(targetReserveId);

    const camp = getCampCoords(targetReserveId);
    this.playerPos.set(
      camp.x,
      walkableHeightAt(camp.x, camp.z + 6.5, targetReserveId).y,
      camp.z + 6.5
    );
    this.outdoorSavedPos.copy(this.playerPos);
    this.yaw = Math.PI * 0.1;
    this.pitch = -0.02;

    this.rotateTraderOffers();
    this.syncWeaponViewModel();
    this.persistCareer();
    this.callbacks.onDeskStateChange(this.deskState);
    this.audio.playMorningAwaken();

    const def = getReserveDefinition(targetReserveId);
    const msg = `Charter landed at ${def.name} Base Camp (${def.currencyLabel} · Fresh Reserve Lodge)!`;
    this.setNotice(msg, 4.4);
    this.lastHudPush = -1;
    this.pushTelemetry();
    return { ok: true, msg };
  }

  private persistCareer(): void {
    this.syncCurrentBucket();
    saveCareerState({
      activeReserveId: this.activeReserveId,
      coins: this.coins,
      houseLevel: this.houseLevel,
      hotbar: this.hotbar,
      chestItems: this.chestItems,
      placedMounts: this.placedMounts,
      activeHotbarSlot: this.activeHotbarSlot,
      unlockedCalls: this.unlockedCalls,
      ownedLandVehicles: this.ownedLandVehicles,
      discoveredOutposts: this.discoveredOutposts,
      skills: cloneSkillsState(this.skills),
      reserveBuckets: this.reserveBuckets,
    });
  }

  private getSkillMods(): SkillStatModifiers {
    return computeSkillModifiers(this.skills);
  }

  private getDiscountedPrice(basePrice: number): number {
    return computeDiscountedPrice(basePrice, this.getSkillMods().discountPct);
  }

  private recalcMaxHealth(healToFull = false): void {
    const mods = this.getSkillMods();
    const baseMax = this.houseLevel >= 5 ? 200 : 100;
    const prevMax = this.maxHealth;
    const nextMax = baseMax + mods.maxHealthBonus;
    this.maxHealth = nextMax;
    if (healToFull) {
      this.health = nextMax;
    } else if (nextMax > prevMax) {
      this.health = Math.min(nextMax, this.health + (nextMax - prevMax));
    } else {
      this.health = Math.min(nextMax, this.health);
    }

    const prevStamMax = this.maxStamina;
    const nextStamMax = 100 + mods.maxStaminaBonus;
    this.maxStamina = nextStamMax;
    if (healToFull) {
      this.stamina = nextStamMax;
    } else if (nextStamMax > prevStamMax) {
      this.stamina = Math.min(nextStamMax, this.stamina + (nextStamMax - prevStamMax));
    } else {
      this.stamina = Math.min(nextStamMax, this.stamina);
    }
  }

  private awardXp(rawXp: number, reason: string): number {
    const mods = this.getSkillMods();
    const res = addXpToSkills(this.skills, rawXp, mods.xpMult);
    this.skills = res.next;
    this.persistCareer();
    if (res.levelsGained > 0) {
      this.audio.playMorningAwaken();
      const spWord = res.levelsGained === 1 ? 'Skill Point' : 'Skill Points';
      this.setNotice(
        `Level ${this.skills.level} Reached (+${res.levelsGained} ${spWord})! Press [K] to open Skills · +${res.xpAdded} XP (${reason})`,
        5.2
      );
    }
    return res.xpAdded;
  }

  public upgradeSkill(skillId: SkillId): { ok: boolean; msg: string } {
    const node = SKILL_NODE_MAP[skillId];
    if (!node) return { ok: false, msg: 'Unknown skill' };
    const cost = getSkillPointCost(skillId);
    if (!canUpgradeSkill(this.skills, skillId)) {
      if ((this.skills.ranks[skillId] ?? 0) >= node.maxRank) {
        return { ok: false, msg: `${node.name} is already maxed` };
      }
      if (this.skills.skillPoints < cost) {
        return {
          ok: false,
          msg: `Need ${cost} Skill ${cost === 1 ? 'Point' : 'Points'} for ${node.name} (have ${this.skills.skillPoints})`,
        };
      }
      return { ok: false, msg: `Upgrade prerequisite skills first to unlock ${node.name}` };
    }
    const nextRank = (this.skills.ranks[skillId] ?? 0) + 1;
    this.skills = {
      ...this.skills,
      skillPoints: this.skills.skillPoints - cost,
      ranks: {
        ...this.skills.ranks,
        [skillId]: nextRank,
      },
    };
    this.recalcMaxHealth(false);
    this.persistCareer();
    this.audio.playScopeClick();
    this.pushTelemetry();
    return {
      ok: true,
      msg: `Upgraded ${node.name} to Rank ${nextRank}/${node.maxRank} (${node.shortStat})`,
    };
  }

  public resetSkills(): { ok: boolean; msg: string } {
    const spent = countSpentSkillPoints(this.skills);
    if (spent === 0) {
      return { ok: false, msg: 'No skill points allocated yet' };
    }
    this.skills = {
      ...this.skills,
      skillPoints: this.skills.skillPoints + spent,
      ranks: createEmptyRanks(),
    };
    this.recalcMaxHealth(false);
    this.persistCareer();
    this.audio.playScopeClick();
    this.pushTelemetry();
    return {
      ok: true,
      msg: `Reset all skills — refunded ${spent} Skill ${spent === 1 ? 'Point' : 'Points'}`,
    };
  }

  public createSaveSnapshot(trophies: TrophyEntry[]): SavedGameFile {
    let screenshotDataUrl: string | null = null;
    try {
      this.renderer.render(this.scene, this.camera);
      const srcCanvas = this.renderer.domElement;
      const snap = document.createElement('canvas');
      snap.width = 256;
      snap.height = 144;
      const ctx = snap.getContext('2d');
      if (ctx) {
        ctx.drawImage(srcCanvas, 0, 0, snap.width, snap.height);
        screenshotDataUrl = snap.toDataURL('image/jpeg', 0.58);
      }
    } catch {
      screenshotDataUrl = null;
    }

    const isIndoors = this.insideHome || this.insideShop !== null;
    const worldX = isIndoors ? this.outdoorSavedPos.x : this.playerPos.x;
    const worldZ = isIndoors ? this.outdoorSavedPos.z : this.playerPos.z;
    const biome = getBiomeAt(worldX, worldZ, this.activeReserveId);
    const houseSpec = getHouseUpgrade(this.houseLevel, this.activeReserveId);
    const activeSpec = this.getActiveWeaponSpec();
    const biomeLabel = getReserveBiomeLabel(biome, this.activeReserveId);

    this.persistCareer();

    return {
      id: `save_${Date.now()}_${Math.floor(Math.random() * 999)}`,
      savedAt: Date.now(),
      reserveId: this.activeReserveId,
      locationName: this.insideHome
        ? houseSpec.name
        : this.insideShop
          ? getStationLabel(this.insideShop, this.activeReserveId)
          : biomeLabel,
      biome,
      insideHome: this.insideHome,
      coins: this.coins,
      houseLevel: this.houseLevel,
      houseName: houseSpec.name,
      weaponName: activeSpec.name,
      harvestedCount: this.harvestedCount,
      unlockedCallsCount: this.unlockedCalls.length,
      ownedVehiclesCount: this.ownedLandVehicles.length,
      screenshotDataUrl,
      career: {
        coins: this.coins,
        houseLevel: this.houseLevel,
        hotbar: this.hotbar.map((h) => (h ? { ...h } : null)),
        chestItems: this.chestItems.map((c) => ({ ...c })),
        placedMounts: this.placedMounts.map((m) => ({ ...m })),
        activeHotbarSlot: this.activeHotbarSlot,
        unlockedCalls: [...this.unlockedCalls],
        ownedLandVehicles: [...this.ownedLandVehicles],
        discoveredOutposts: [...this.discoveredOutposts],
        skills: cloneSkillsState(this.skills),
      },
      skills: cloneSkillsState(this.skills),
      playerX: this.insideShop ? this.outdoorSavedPos.x : this.playerPos.x,
      playerZ: this.insideShop ? this.outdoorSavedPos.z : this.playerPos.z,
      outdoorSavedX: this.outdoorSavedPos.x,
      outdoorSavedZ: this.outdoorSavedPos.z,
      yaw: this.yaw,
      pitch: this.pitch,
      stance: this.stance,
      health: this.health,
      timeOfDay: this.timeOfDay,
      cycleTimeSec: this.cycleTimeSec,
      carriedCarcasses: this.carriedCarcasses.map((c) => ({ ...c })),
      taxidermyOrders: this.taxidermyOrders.map((o) => ({ ...o, carcass: { ...o.carcass } })),
      trophies: trophies.map((t) => ({ ...t })),
      reserveBuckets: {
        timberline: cloneReserveBucket(this.reserveBuckets.timberline),
        glacier_basin: cloneReserveBucket(this.reserveBuckets.glacier_basin),
        tian_shan: cloneReserveBucket(this.reserveBuckets.tian_shan),
      },
    };
  }

  private normalizeLoadedBucket(
    resId: ReserveId,
    raw?: Partial<ReserveBucketState> | null
  ): ReserveBucketState {
    const def = createDefaultReserveBucket(resId);
    if (!raw) return def;
    return cloneReserveBucket({
      ...def,
      ...raw,
      houseLevel: Math.max(1, Math.min(4, raw.houseLevel ?? def.houseLevel)),
      discoveredOutposts: raw.discoveredOutposts?.length
        ? Array.from(new Set(['base_camp', ...raw.discoveredOutposts]))
        : ['base_camp'],
      deskState: raw.deskState
        ? {
            contracts:
              Array.isArray(raw.deskState.contracts) && raw.deskState.contracts.length > 0
                ? raw.deskState.contracts
                : def.deskState.contracts,
            notes: Array.isArray(raw.deskState.notes) ? raw.deskState.notes : def.deskState.notes,
            contractsCompletedTotal: raw.deskState.contractsCompletedTotal ?? 0,
            contractsRefreshSec: raw.deskState.contractsRefreshSec ?? CONTRACT_ROTATION_SEC,
          }
        : def.deskState,
      housePerks: raw.housePerks ? { ...def.housePerks, ...raw.housePerks } : def.housePerks,
    });
  }

  private extractBucketFromSaveList(
    resId: PlayableReserveId,
    saves: SavedGameFile[],
    minSavedAt = 0
  ): ReserveBucketState | null {
    const sorted = [...saves].sort((a, b) => (b.savedAt ?? 0) - (a.savedAt ?? 0));
    for (const s of sorted) {
      if (!s || (s.savedAt ?? 0) <= minSavedAt) continue;
      const fromMap = s.reserveBuckets?.[resId];
      if (fromMap) {
        const candidate = this.normalizeLoadedBucket(resId, fromMap);
        if (!isReserveBucketEmpty(candidate)) {
          return candidate;
        }
      }
      const saveReserve = resolvePlayableReserveId(s.reserveId);
      if (saveReserve === resId && s.career) {
        const def = createDefaultReserveBucket(resId);
        const candidate: ReserveBucketState = {
          coins: s.career.coins ?? s.coins ?? 0,
          houseLevel: Math.max(1, Math.min(4, s.career.houseLevel ?? s.houseLevel ?? 1)),
          chestItems: (s.career.chestItems ?? []).map((c) => ({ ...c })),
          placedMounts: (s.career.placedMounts ?? []).map((m) => ({ ...m })),
          taxidermyOrders: (s.taxidermyOrders ?? []).map((o) => ({
            ...o,
            carcass: { ...o.carcass },
          })),
          unlockedCalls: [...(s.career.unlockedCalls ?? [])],
          ownedLandVehicles: [...(s.career.ownedLandVehicles ?? [])],
          discoveredOutposts: s.career.discoveredOutposts?.length
            ? Array.from(new Set(['base_camp', ...s.career.discoveredOutposts]))
            : ['base_camp'],
          deskState: def.deskState,
          housePerks: def.housePerks,
          trophies: (s.trophies ?? []).map((t) => ({ ...t })),
          harvestedCount: s.harvestedCount ?? 0,
        };
        if (!isReserveBucketEmpty(candidate)) {
          return cloneReserveBucket(candidate);
        }
      }
    }
    return null;
  }

  public buildEnrichedExportSnapshot(
    baseFile: SavedGameFile,
    fallbackSaves?: SavedGameFile[]
  ): SavedGameFile {
    this.syncCurrentBucket();

    const fileReserve = resolvePlayableReserveId(baseFile.reserveId);
    const minTs = getLastManualResetAt();
    const allSaves = fallbackSaves ? [baseFile, ...fallbackSaves] : [baseFile];

    const resolveBucket = (resId: PlayableReserveId): ReserveBucketState => {
      const fromFileMap = baseFile.reserveBuckets?.[resId]
        ? this.normalizeLoadedBucket(resId, baseFile.reserveBuckets[resId])
        : null;

      let candidate: ReserveBucketState = fromFileMap
        ? cloneReserveBucket(fromFileMap)
        : createDefaultReserveBucket(resId);

      if (resId === fileReserve && baseFile.career) {
        const snapHouse = Math.max(
          1,
          Math.min(4, baseFile.career.houseLevel ?? baseFile.houseLevel ?? 1)
        );
        candidate.houseLevel = Math.max(candidate.houseLevel, snapHouse);
        if ((candidate.coins ?? 0) === 0 && (baseFile.career.coins ?? baseFile.coins ?? 0) > 0) {
          candidate.coins = baseFile.career.coins ?? baseFile.coins ?? 0;
        }
        if (candidate.chestItems.length === 0 && (baseFile.career.chestItems?.length ?? 0) > 0) {
          candidate.chestItems = baseFile.career.chestItems.map((c) => ({ ...c }));
        }
        if (candidate.placedMounts.length === 0 && (baseFile.career.placedMounts?.length ?? 0) > 0) {
          candidate.placedMounts = baseFile.career.placedMounts.map((m) => ({ ...m }));
        }
        if (candidate.unlockedCalls.length === 0 && (baseFile.career.unlockedCalls?.length ?? 0) > 0) {
          candidate.unlockedCalls = [...baseFile.career.unlockedCalls];
        }
        if (
          candidate.ownedLandVehicles.length === 0 &&
          (baseFile.career.ownedLandVehicles?.length ?? 0) > 0
        ) {
          candidate.ownedLandVehicles = [...baseFile.career.ownedLandVehicles];
        }
        if (
          candidate.discoveredOutposts.length <= 1 &&
          (baseFile.career.discoveredOutposts?.length ?? 0) > 1
        ) {
          candidate.discoveredOutposts = Array.from(
            new Set(['base_camp', ...baseFile.career.discoveredOutposts])
          );
        }
        if (candidate.trophies.length === 0 && (baseFile.trophies?.length ?? 0) > 0) {
          candidate.trophies = baseFile.trophies.map((t) => ({ ...t }));
        }
        if (candidate.taxidermyOrders.length === 0 && (baseFile.taxidermyOrders?.length ?? 0) > 0) {
          candidate.taxidermyOrders = baseFile.taxidermyOrders.map((o) => ({
            ...o,
            carcass: { ...o.carcass },
          }));
        }
        candidate.harvestedCount = Math.max(candidate.harvestedCount, baseFile.harvestedCount ?? 0);
      }

      if (isReserveBucketEmpty(candidate)) {
        const live = this.reserveBuckets[resId];
        if (!isReserveBucketEmpty(live)) {
          candidate = cloneReserveBucket(live);
        } else {
          const fromHistory = this.extractBucketFromSaveList(resId, allSaves, minTs);
          if (fromHistory) {
            candidate = cloneReserveBucket(fromHistory);
          }
        }
      }

      return candidate;
    };

    const timberlineBucket = resolveBucket('timberline');
    const yukonBucket = resolveBucket('glacier_basin');
    const tianShanBucket = resolveBucket('tian_shan');
    const activeBucket =
      fileReserve === 'glacier_basin'
        ? yukonBucket
        : fileReserve === 'tian_shan'
          ? tianShanBucket
          : timberlineBucket;

    const houseSpec = getHouseUpgrade(activeBucket.houseLevel, fileReserve);
    const enrichedCareer = {
      ...baseFile.career,
      coins: activeBucket.coins,
      houseLevel: activeBucket.houseLevel,
      hotbar: (baseFile.career?.hotbar ?? this.hotbar).map((h) => (h ? { ...h } : null)),
      chestItems: activeBucket.chestItems.map((c) => ({ ...c })),
      placedMounts: activeBucket.placedMounts.map((m) => ({ ...m })),
      unlockedCalls: [...activeBucket.unlockedCalls],
      ownedLandVehicles: [...activeBucket.ownedLandVehicles],
      discoveredOutposts: [...activeBucket.discoveredOutposts],
    };

    return {
      ...baseFile,
      reserveId: fileReserve,
      coins: activeBucket.coins,
      houseLevel: activeBucket.houseLevel,
      houseName: houseSpec.name,
      harvestedCount: Math.max(baseFile.harvestedCount ?? 0, activeBucket.harvestedCount),
      unlockedCallsCount: activeBucket.unlockedCalls.length,
      ownedVehiclesCount: activeBucket.ownedLandVehicles.length,
      career: enrichedCareer,
      taxidermyOrders: activeBucket.taxidermyOrders.map((o) => ({ ...o, carcass: { ...o.carcass } })),
      trophies: activeBucket.trophies.map((t) => ({ ...t })),
      reserveBuckets: {
        timberline: timberlineBucket,
        glacier_basin: yukonBucket,
        tian_shan: tianShanBucket,
      },
    };
  }

  public recoverEmptyReserveFromSaves(
    resId: ReserveId,
    saves: SavedGameFile[]
  ): boolean {
    if (resId !== 'timberline' && resId !== 'glacier_basin' && resId !== 'tian_shan') return false;
    if (!saves || saves.length === 0) return false;
    if (!isReserveBucketEmpty(this.reserveBuckets[resId])) return false;

    const recovered = this.extractBucketFromSaveList(resId, saves, getLastManualResetAt());
    if (!recovered) return false;

    this.reserveBuckets[resId] = recovered;
    replaceAllTrophies(recovered.trophies, resId);
    saveDeskState(recovered.deskState, resId);
    saveHousePerksState(recovered.housePerks, resId);

    if (this.activeReserveId === resId) {
      this.hydrateFromActiveBucket();
      for (const item of [...this.hotbar, ...this.chestItems]) {
        if (item && item.kind === 'weapon' && !this.magAmmoByUid.has(item.uid)) {
          this.magAmmoByUid.set(item.uid, getWeaponSpec(item.specId).magSize);
        }
      }
      this.rotateTraderOffers();
      this.callbacks.onDeskStateChange(this.deskState);
      const isNightOrDusk = this.timeOfDay === 'dusk' || this.timeOfDay === 'night';
      this.camp.update(0.016, this.clock.elapsedTime, this.houseLevel, this.placedMounts);
      this.homeInterior.update(0.016, this.clock.elapsedTime, this.houseLevel, this.placedMounts, isNightOrDusk);
      this.lastHudPush = -1;
      const def = getReserveDefinition(resId);
      this.setNotice(`Recovered ${def.name} lodge, currency & stash from your expedition save!`, 4.2);
    }

    this.persistCareer();
    if (this.activeReserveId === resId) {
      this.pushTelemetry();
    }
    return true;
  }

  public loadFromSaveFile(file: SavedGameFile, fallbackSaves?: SavedGameFile[]): TrophyEntry[] {
    if (this.insideHome) {
      this.insideHome = false;
      this.homeInterior.group.visible = false;
      this.terrainMesh.visible = true;
      this.waterMesh.visible = true;
      this.environment.group.visible = true;
      this.camp.group.visible = true;
      this.outposts.group.visible = true;
      this.wildlife.group.visible = true;
    }
    if (this.insideShop) {
      this.exitShop();
    }

    this.activeVehicleId = null;
    this.carryingCanoe = false;
    this.isSleeping = false;
    this.sleepElapsed = 0;
    this.sleepSwitchedToDawn = false;
    this.isScoped = false;
    this.scopeZoom = 1;
    this.isReloading = false;

    this.syncCurrentBucket();

    const targetReserve = resolvePlayableReserveId(file.reserveId);

    for (const otherReserve of PLAYABLE_RESERVE_IDS) {
      if (otherReserve === targetReserve) continue;
      const savedOtherBucket = file.reserveBuckets?.[otherReserve];
      if (savedOtherBucket) {
        const normalizedOther = this.normalizeLoadedBucket(otherReserve, savedOtherBucket);
        if (
          isReserveBucketEmpty(normalizedOther) &&
          !isReserveBucketEmpty(this.reserveBuckets[otherReserve])
        ) {
          // Keep richer existing in-memory bucket if incoming snapshot only recorded an empty one
        } else if (
          isReserveBucketEmpty(normalizedOther) &&
          fallbackSaves &&
          fallbackSaves.length > 0
        ) {
          const recovered = this.extractBucketFromSaveList(
            otherReserve,
            fallbackSaves,
            getLastManualResetAt()
          );
          if (recovered) {
            this.reserveBuckets[otherReserve] = recovered;
          } else {
            this.reserveBuckets[otherReserve] = normalizedOther;
          }
        } else {
          this.reserveBuckets[otherReserve] = normalizedOther;
        }
        replaceAllTrophies(this.reserveBuckets[otherReserve].trophies, otherReserve);
        saveDeskState(this.reserveBuckets[otherReserve].deskState, otherReserve);
        saveHousePerksState(this.reserveBuckets[otherReserve].housePerks, otherReserve);
      } else if (
        isReserveBucketEmpty(this.reserveBuckets[otherReserve]) &&
        fallbackSaves &&
        fallbackSaves.length > 0
      ) {
        const recovered = this.extractBucketFromSaveList(
          otherReserve,
          fallbackSaves,
          getLastManualResetAt()
        );
        if (recovered) {
          this.reserveBuckets[otherReserve] = recovered;
          replaceAllTrophies(recovered.trophies, otherReserve);
          saveDeskState(recovered.deskState, otherReserve);
          saveHousePerksState(recovered.housePerks, otherReserve);
        }
      }
    }

    const savedTargetExtra = file.reserveBuckets?.[targetReserve];
    const normalizedTargetExtra = savedTargetExtra
      ? this.normalizeLoadedBucket(targetReserve, savedTargetExtra)
      : null;
    if (normalizedTargetExtra) {
      saveDeskState(normalizedTargetExtra.deskState, targetReserve);
      saveHousePerksState(normalizedTargetExtra.housePerks, targetReserve);
    }

    if (targetReserve !== this.activeReserveId) {
      this.rebuildReserveWorld(targetReserve);
    } else {
      this.vehicles.dispose();
      this.vehicles = createVehicleSystem(
        this.scene,
        this.materials,
        this.wildlife.createCarcassModel,
        this.activeReserveId
      );
    }

    this.coins = file.career?.coins ?? normalizedTargetExtra?.coins ?? file.coins ?? 0;
    this.houseLevel = Math.max(
      1,
      Math.min(
        4,
        Math.max(
          file.career?.houseLevel ?? 1,
          file.houseLevel ?? 1,
          normalizedTargetExtra?.houseLevel ?? 1
        )
      )
    );
    this.hotbar = (file.career?.hotbar ?? defaultCareerSave().hotbar).map((h) =>
      h ? { ...h } : null
    );
    const loadedChest =
      file.career?.chestItems && file.career.chestItems.length > 0
        ? file.career.chestItems
        : (normalizedTargetExtra?.chestItems ?? []);
    this.chestItems = loadedChest.map((c) => ({ ...c }));
    const loadedMounts =
      file.career?.placedMounts && file.career.placedMounts.length > 0
        ? file.career.placedMounts
        : (normalizedTargetExtra?.placedMounts ?? []);
    this.placedMounts = loadedMounts.map((m) => ({ ...m }));
    this.activeHotbarSlot = Math.max(0, Math.min(5, file.career?.activeHotbarSlot ?? 0));
    const loadedCalls =
      file.career?.unlockedCalls && file.career.unlockedCalls.length > 0
        ? file.career.unlockedCalls
        : (normalizedTargetExtra?.unlockedCalls ?? []);
    this.unlockedCalls = [...loadedCalls];
    this.activeCallType = this.unlockedCalls[0] ?? null;
    const loadedVehicles =
      file.career?.ownedLandVehicles && file.career.ownedLandVehicles.length > 0
        ? file.career.ownedLandVehicles
        : (normalizedTargetExtra?.ownedLandVehicles ?? []);
    this.ownedLandVehicles = [...loadedVehicles];
    const loadedOutposts =
      file.career?.discoveredOutposts?.length
        ? file.career.discoveredOutposts
        : (normalizedTargetExtra?.discoveredOutposts ?? []);
    this.discoveredOutposts = loadedOutposts.length
      ? Array.from(new Set(['base_camp', ...loadedOutposts]))
      : ['base_camp'];
    this.thunderheadUnlocked = (file as any).thunderheadUnlocked ?? false;

    this.magAmmoByUid.clear();
    for (const item of [
      ...this.hotbar,
      ...this.chestItems,
      ...PLAYABLE_RESERVE_IDS.filter((r) => r !== targetReserve).flatMap(
        (r) => this.reserveBuckets[r].chestItems
      ),
    ]) {
      if (item && item.kind === 'weapon') {
        this.magAmmoByUid.set(item.uid, getWeaponSpec(item.specId).magSize);
      }
    }

    this.carriedCarcasses = (file.carriedCarcasses ?? []).map((c) => ({ ...c }));
    const loadedOrders =
      file.taxidermyOrders && file.taxidermyOrders.length > 0
        ? file.taxidermyOrders
        : (normalizedTargetExtra?.taxidermyOrders ?? []);
    this.taxidermyOrders = loadedOrders.map((o) => ({
      ...o,
      carcass: { ...o.carcass },
    }));
    this.harvestedCount = Math.max(
      file.harvestedCount ?? 0,
      normalizedTargetExtra?.harvestedCount ?? 0
    );
    this.skills = normalizeSkillsState(
      file.skills ?? file.career.skills,
      this.harvestedCount
    );
    this.recalcMaxHealth(false);
    this.health = Math.max(10, Math.min(this.maxHealth, file.health ?? this.maxHealth));
    this.stance = file.stance ?? 'standing';
    this.yaw = file.yaw ?? Math.PI * 0.1;
    this.pitch = file.pitch ?? -0.02;
    this.timeOfDay = file.timeOfDay ?? 'golden';
    this.cycleTimeSec = typeof file.cycleTimeSec === 'number' ? file.cycleTimeSec : 115;
    saveTimeOfDay(this.timeOfDay);

    const camp = getCampCoords(this.activeReserveId);
    const sanitizeOutdoorPos = (
      rx: number | undefined,
      rz: number | undefined
    ): { x: number; z: number } => {
      const x = typeof rx === 'number' && Number.isFinite(rx) ? rx : camp.x;
      const z = typeof rz === 'number' && Number.isFinite(rz) ? rz : camp.z + 6.5;
      // Legacy Yukon saves near old (0, 0) center island relocate safely to Tundra Lakes Base Camp
      if (this.activeReserveId === 'glacier_basin' && Math.hypot(x, z) < 105) {
        return { x: camp.x, z: camp.z + 6.5 };
      }
      const walk = walkableHeightAt(x, z, this.activeReserveId);
      if (!walk.onDock && walk.y < CREEK_WATER_LEVEL - 0.1) {
        return { x: camp.x, z: camp.z + 6.5 };
      }
      return { x, z };
    };

    const safeOutdoor = sanitizeOutdoorPos(file.outdoorSavedX, file.outdoorSavedZ);
    this.outdoorSavedPos.set(
      safeOutdoor.x,
      walkableHeightAt(safeOutdoor.x, safeOutdoor.z, this.activeReserveId).y,
      safeOutdoor.z
    );

    if (file.insideHome) {
      this.playerPos.copy(this.outdoorSavedPos);
      this.enterHome();
      this.playerPos.x = file.playerX;
      this.playerPos.z = file.playerZ;
    } else {
      const safePlayer = sanitizeOutdoorPos(file.playerX, file.playerZ);
      this.playerPos.set(
        safePlayer.x,
        walkableHeightAt(safePlayer.x, safePlayer.z, this.activeReserveId).y,
        safePlayer.z
      );
      this.environment.updateCycle(this.cycleTimeSec / CYCLE_TOTAL_SEC);
    }

    const loadedTrophies =
      file.trophies && file.trophies.length > 0
        ? file.trophies
        : (normalizedTargetExtra?.trophies ?? []);
    const restoredTrophies = replaceAllTrophies(loadedTrophies, this.activeReserveId);
    this.deskState = loadDeskState(this.activeReserveId);
    this.contractRefreshSec = this.deskState.contractsRefreshSec ?? CONTRACT_ROTATION_SEC;
    this.lastContractPersistSec = this.contractRefreshSec;
    this.housePerks = loadHousePerksState(this.activeReserveId);
    this.lastPerksPersistSec = this.housePerks.restedRemainingSec;
    this.rotateTraderOffers();
    this.syncWeaponViewModel();
    this.persistCareer();
    this.callbacks.onDeskStateChange(this.deskState);

    const isNightOrDusk = this.timeOfDay === 'dusk' || this.timeOfDay === 'night';
    this.camp.update(0.016, this.clock.elapsedTime, this.houseLevel, this.placedMounts);
    this.homeInterior.update(0.016, this.clock.elapsedTime, this.houseLevel, this.placedMounts, isNightOrDusk);
    this.environment.updateCycle(this.cycleTimeSec / CYCLE_TOTAL_SEC);
    this.renderer.render(this.scene, this.camera);

    this.lastHudPush = -1;
    this.pushTelemetry();
    this.setNotice(
      `Loaded ${getReserveDefinition(this.activeReserveId).name} save from ${new Date(file.savedAt).toLocaleDateString()}`,
      3.6
    );
    return restoredTrophies;
  }

  public completeRestart(targetReserveId?: ReserveId): void {
    const nextReserve: PlayableReserveId =
      targetReserveId === 'glacier_basin' ||
      targetReserveId === 'tian_shan' ||
      targetReserveId === 'timberline'
        ? targetReserveId
        : this.activeReserveId;
    const fresh = resetActiveCareerStorage(nextReserve);
    this.reserveBuckets = {
      timberline: createDefaultReserveBucket('timberline'),
      glacier_basin: createDefaultReserveBucket('glacier_basin'),
      tian_shan: createDefaultReserveBucket('tian_shan'),
      thunderhead_peaks: createDefaultReserveBucket('thunderhead_peaks'),
    };
    resetDeskState('timberline');
    resetDeskState('glacier_basin');
    resetDeskState('tian_shan');
    resetDeskState('thunderhead_peaks');
    resetHousePerksState('timberline');
    resetHousePerksState('glacier_basin');
    resetHousePerksState('tian_shan');
    resetHousePerksState('thunderhead_peaks');
    this.deskState = this.reserveBuckets[nextReserve].deskState;
    this.contractRefreshSec = CONTRACT_ROTATION_SEC;
    this.lastContractPersistSec = CONTRACT_ROTATION_SEC;
    this.housePerks = this.reserveBuckets[nextReserve].housePerks;
    this.lastPerksPersistSec = 0;
    this.callbacks.onDeskStateChange(this.deskState);
    if (this.insideHome) {
      this.insideHome = false;
      this.homeInterior.group.visible = false;
      this.terrainMesh.visible = true;
      this.waterMesh.visible = true;
      this.environment.group.visible = true;
      this.camp.group.visible = true;
      this.outposts.group.visible = true;
      this.wildlife.group.visible = true;
    }
    if (this.insideShop) {
      this.exitShop();
    }

    this.activeVehicleId = null;
    this.carryingCanoe = false;
    this.isSleeping = false;
    this.sleepElapsed = 0;
    this.sleepSwitchedToDawn = false;
    this.isScoped = false;
    this.scopeZoom = 1;
    this.isReloading = false;
    this.shotCooldown = 0;

    if (nextReserve !== this.activeReserveId) {
      this.rebuildReserveWorld(nextReserve);
    } else {
      this.vehicles.dispose();
      this.vehicles = createVehicleSystem(
        this.scene,
        this.materials,
        this.wildlife.createCarcassModel,
        nextReserve
      );
    }

    this.coins = fresh.coins;
    this.houseLevel = fresh.houseLevel;
    this.hotbar = fresh.hotbar;
    this.chestItems = fresh.chestItems;
    this.placedMounts = fresh.placedMounts;
    this.activeHotbarSlot = fresh.activeHotbarSlot;
    this.unlockedCalls = [];
    this.activeCallType = null;
    this.ownedLandVehicles = [];
    this.discoveredOutposts = ['base_camp'];

    this.magAmmoByUid.clear();
    for (const item of this.hotbar) {
      if (item && item.kind === 'weapon') {
        this.magAmmoByUid.set(item.uid, getWeaponSpec(item.specId).magSize);
      }
    }

    this.carriedCarcasses = [];
    this.taxidermyOrders = [];
    this.harvestedCount = 0;
    this.skills = createDefaultSkillsState();
    this.recalcMaxHealth(true);
    this.stamina = this.maxStamina;
    this.stance = 'standing';
    const camp = getCampCoords(this.activeReserveId);
    this.playerPos.set(
      camp.x,
      walkableHeightAt(camp.x, camp.z + 6.5, this.activeReserveId).y,
      camp.z + 6.5
    );
    this.outdoorSavedPos.copy(this.playerPos);
    this.yaw = Math.PI * 0.1;
    this.pitch = -0.02;
    this.timeOfDay = 'golden';
    this.cycleTimeSec = 115;
    this.environment.updateCycle(this.cycleTimeSec / CYCLE_TOTAL_SEC);

    this.rotateTraderOffers();
    this.syncWeaponViewModel();
    this.persistCareer();
    this.lastHudPush = -1;
    this.setNotice(
      `Started a fresh career at ${getReserveDefinition(this.activeReserveId).name}!`,
      4.0
    );
  }

  private rotateTraderOffers(): void {
    const reserveCalls = getCallsForReserve(this.activeReserveId);
    const unowned = reserveCalls.filter((c) => !this.unlockedCalls.includes(c.species));
    const pool = unowned.length >= 2 ? [...unowned] : [...reserveCalls];
    for (let i = pool.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [pool[i], pool[j]] = [pool[j], pool[i]];
    }
    const picked = pool.slice(0, 2);
    this.traderOffers = picked.map((spec, idx) => ({
      slotIndex: idx as 0 | 1,
      callSpecies: spec.species,
      callName: spec.name,
      shortName: spec.shortName,
      priceCoins: spec.priceCoins,
      barterSpecies: spec.barterSpecies,
      barterLabel: spec.barterLabel,
      desc: spec.desc,
      purchased: false,
    }));
    this.traderRefreshSec = TRADER_ROTATION_SEC;
  }

  private getActiveWeaponItem(): InventoryItem | null {
    const slotItem = this.hotbar[this.activeHotbarSlot];
    if (slotItem && slotItem.kind === 'weapon') return slotItem;
    return this.hotbar.find((i) => i && i.kind === 'weapon') ?? null;
  }

  private getActiveWeaponSpec(): WeaponSpec {
    const item = this.getActiveWeaponItem();
    return getWeaponSpec(item?.specId ?? WEAPON_CATALOG[0].id);
  }

  private getAvailableZooms(): ScopeZoom[] {
    const item = this.getActiveWeaponItem();
    const spec = getWeaponSpec(item?.specId ?? 'rifle_starter');
    if (item?.attachedScopeId && spec.supportsScope) {
      const sc = getScopeSpec(item.attachedScopeId);
      if (sc) return sc.zoomLevels;
    }
    return [1];
  }

  private syncWeaponViewModel(): void {
    const item = this.getActiveWeaponItem();
    const spec = getWeaponSpec(item?.specId ?? 'rifle_starter');
    const hasScope = Boolean(item?.attachedScopeId && spec.supportsScope);
    this.weaponModel.setActiveWeapon(
      spec.category,
      spec.tier,
      hasScope,
      item?.attachedScopeId,
      spec.reserveOrigin ?? 'timberline'
    );
  }

  private isForeignFirearm(spec: WeaponSpec): boolean {
    if (isMeleeCategory(spec.category)) return false;
    return (spec.reserveOrigin ?? 'timberline') !== this.activeReserveId;
  }

  public selectHotbarSlot(slotIndex: number): void {
    if (slotIndex < 0 || slotIndex >= 6) return;
    const item = this.hotbar[slotIndex];
    if (!item) {
      this.activeHotbarSlot = slotIndex;
      return;
    }
    if (item.kind === 'scope') {
      const weaponItem = this.getActiveWeaponItem();
      if (weaponItem && getWeaponSpec(weaponItem.specId).supportsScope) {
        this.attachScopeFromHotbar(slotIndex, weaponItem.uid);
        return;
      }
      this.setNotice('Select a Rifle or Scopeable Revolver first to mount this optic', 2.6);
      return;
    }
    this.activeHotbarSlot = slotIndex;
    this.isScoped = false;
    this.scopeZoom = 1;
    this.isReloading = false;
    this.syncWeaponViewModel();
    this.persistCareer();
    this.setNotice(`Equipped ${item.name}`, 1.8);
  }

  private attachScopeFromHotbar(scopeSlotIdx: number, weaponUid: string): void {
    const scopeItem = this.hotbar[scopeSlotIdx];
    const weaponItem = this.hotbar.find((i) => i?.uid === weaponUid);
    if (!scopeItem || scopeItem.kind !== 'scope' || !weaponItem || weaponItem.kind !== 'weapon') return;
    if (!getWeaponSpec(weaponItem.specId).supportsScope) {
      this.setNotice(`${weaponItem.name} cannot mount an optical scope`, 2.6);
      return;
    }

    const prevScopeId = weaponItem.attachedScopeId;
    weaponItem.attachedScopeId = scopeItem.specId;
    if (prevScopeId) {
      const prevSpec = getScopeSpec(prevScopeId);
      this.hotbar[scopeSlotIdx] = {
        uid: `scope_${Date.now()}_${Math.floor(Math.random() * 999)}`,
        kind: 'scope',
        specId: prevScopeId,
        name: prevSpec?.name ?? 'Optic',
      };
    } else {
      this.hotbar[scopeSlotIdx] = null;
    }
    this.isScoped = false;
    this.scopeZoom = 1;
    this.syncWeaponViewModel();
    this.persistCareer();
    this.audio.playScopeClick();
    this.setNotice(`Mounted ${scopeItem.name} on ${weaponItem.name}`, 2.6);
    this.pushTelemetry();
  }

  // =========================================================================
  // CAMP ECONOMY, VEHICLES, CALL TRADER, CHEST & TAXIDERMY API
  // =========================================================================

  private checkMotorBoatTripReturn(v: VehicleInstance): void {
    if (v.isMotorRental && v.motorRented && v.motorHadCargo && v.cargo.length === 0) {
      if (this.activeVehicleId === v.id) {
        const camp = getCampCoords(this.activeReserveId);
        this.activeVehicleId = null;
        this.playerPos.set(camp.x + 34.2, DOCK_SURFACE_Y, camp.z);
      }
      this.vehicles.returnMotorBoatToDock(v);
      this.setNotice(
        `${this.getRentalBoatName()} 1-trip complete! Cargo emptied — returned to Harbor Dock for next rental.`,
        4.6
      );
    }
  }

  public sellCarcass(carcassId: string): void {
    const idx = this.carriedCarcasses.findIndex((c) => c.id === carcassId);
    if (idx === -1) return;
    const [item] = this.carriedCarcasses.splice(idx, 1);
    this.coins += item.sellValue;
    this.persistCareer();
    this.audio.playScopeClick();
    this.setNotice(`Sold ${item.speciesName} for +${item.sellValue} ${this.getCurrencyLabel()}`, 3.0);
    this.pushTelemetry();
  }

  public sellAllCarcasses(): void {
    const sellable = this.carriedCarcasses.filter((c) => !c.isMountReady);
    if (sellable.length === 0) return;
    let total = 0;
    for (const c of sellable) total += c.sellValue;
    this.carriedCarcasses = this.carriedCarcasses.filter((c) => c.isMountReady);
    this.coins += total;
    this.persistCareer();
    this.audio.playScopeClick();
    this.setNotice(
      `Butcher paid +${total} ${this.getCurrencyLabel()} for ${sellable.length} carcass${sellable.length > 1 ? 'es' : ''}`,
      3.2
    );
    this.pushTelemetry();
  }

  public rentMotorBoat(): { ok: boolean; msg: string } {
    const boatId: VehicleSpecId =
      this.activeReserveId === 'glacier_basin'
        ? 'glacier_skiff'
        : this.activeReserveId === 'tian_shan'
          ? 'jade_jet_boat'
          : 'motor_boat';
    const boatName = this.getRentalBoatName();
    const curLabel = this.getCurrencyLabel();
    const curShort = this.getCurrencyShort();
    const boat = this.vehicles.vehicles.find((v) => v.specId === boatId);
    if (!boat) return { ok: false, msg: `${boatName} unavailable` };
    if (boat.motorRented) {
      return { ok: true, msg: `${boatName} is already rented for this trip — board at the dock!` };
    }
    const rentalCost = this.getDiscountedPrice(MOTOR_BOAT_RENTAL_PRICE);
    if (this.coins < rentalCost) {
      return { ok: false, msg: `Need ${rentalCost} ${curLabel} to rent ${boatName}` };
    }
    this.coins -= rentalCost;
    boat.motorRented = true;
    boat.motorHadCargo = false;
    this.persistCareer();
    this.audio.playScopeClick();
    this.setNotice(
      `Rented ${boatName} for ${rentalCost} ${curShort}! Valid for 1 round trip until cargo is emptied.`,
      4.0
    );
    this.pushTelemetry();
    return { ok: true, msg: `Rented ${boatName}! Head down the dock pier and press [F] to board.` };
  }

  public buyOrDeployLandVehicle(specId: VehicleSpecId): { ok: boolean; msg: string } {
    const spec = VEHICLE_CATALOG[specId];
    if (!spec || (spec.kind !== 'land' && spec.kind !== 'amphibious')) {
      return { ok: false, msg: 'Invalid land vehicle' };
    }
    if (spec.reserveOrigin !== this.activeReserveId) {
      return {
        ok: false,
        msg: `${spec.name} is only available in ${getReserveDefinition(spec.reserveOrigin).name}`,
      };
    }

    const alreadyOwned = this.ownedLandVehicles.includes(specId);
    if (!alreadyOwned) {
      const vehCost = this.getDiscountedPrice(spec.priceCoins);
      if (this.coins < vehCost) {
        return { ok: false, msg: `Need ${vehCost} ${this.getCurrencyLabel()} for ${spec.name}` };
      }
      this.coins -= vehCost;
      this.ownedLandVehicles.push(specId);
      this.persistCareer();
    }

    let sx = this.playerPos.x + Math.sin(this.yaw) * 4.5 + 3.5;
    let sz = this.playerPos.z + Math.cos(this.yaw) * 4.5 + 2.5;
    if (walkableHeightAt(sx, sz, this.activeReserveId).y < CREEK_WATER_LEVEL + 0.1) {
      sx = this.playerPos.x + 2.5;
      sz = this.playerPos.z - 2.5;
    }
    this.vehicles.spawnOrSelectLandVehicle(specId, sx, sz, this.yaw);
    this.audio.playBoltCycle();
    const verb = alreadyOwned ? 'Delivered' : 'Purchased';
    const noticeExtra =
      spec.kind === 'amphibious'
        ? 'Press [T] or Transform while driving to morph between Land & Boat!'
        : `with ${this.getWatercraftName()} strapped on back!`;
    this.setNotice(`${verb} ${spec.name} outside outpost ${noticeExtra}`, 4.0);
    this.pushTelemetry();
    return {
      ok: true,
      msg: `${verb} ${spec.name}! Look just outside the depot and press [F] to drive.`,
    };
  }

  public toggleActiveVehicleTransform(): { ok: boolean; msg: string } {
    if (!this.activeVehicleId) {
      return { ok: false, msg: 'Enter an amphibious vehicle first.' };
    }
    const v = this.vehicles.vehicles.find((x) => x.id === this.activeVehicleId);
    if (!v || v.spec.kind !== 'amphibious') {
      return { ok: false, msg: 'This vehicle cannot transform.' };
    }
    const toWater = v.amphibiousMode !== 'water';
    v.amphibiousMode = toWater ? 'water' : 'land';
    this.audio.playVehicleTransform(toWater);
    if (toWater && groundHeightAt(v.x, v.z, this.activeReserveId) < CREEK_WATER_LEVEL) {
      this.audio.playWaterSplash(true);
    }
    const label = toWater ? 'Boat Mode' : 'Land Mode';
    this.setNotice(`${v.spec.shortName}: Transforming to ${label}`, 2.4);
    this.pushTelemetry();
    return { ok: true, msg: label };
  }

  public buyTraderCall(slotIndex: 0 | 1, mode: 'coins' | 'carcass'): { ok: boolean; msg: string } {
    const offer = this.traderOffers[slotIndex];
    if (!offer) return { ok: false, msg: 'No call offer available' };
    if (getSpeciesCallSpec(offer.callSpecies).reserveOrigin !== this.activeReserveId) {
      return { ok: false, msg: `${offer.callName} belongs to another reserve` };
    }
    if (offer.purchased || this.unlockedCalls.includes(offer.callSpecies)) {
      return { ok: false, msg: `You already own ${offer.callName}!` };
    }

    if (mode === 'coins') {
      const callCost = this.getDiscountedPrice(offer.priceCoins);
      if (this.coins < callCost) {
        return { ok: false, msg: `Need ${callCost} ${this.getCurrencyLabel()} for ${offer.callName}` };
      }
      this.coins -= callCost;
    } else {
      // Accept barter carcass from player hands OR nearby parked vehicle cargo!
      const handIdx = this.carriedCarcasses.findIndex(
        (c) => !c.isMountReady && c.species === offer.barterSpecies
      );
      if (handIdx !== -1) {
        this.carriedCarcasses.splice(handIdx, 1);
      } else {
        const nearVeh = this.findNearestVehicle(28);
        const vehCargoIdx = nearVeh
          ? nearVeh.vehicle.cargo.findIndex((c) => c.species === offer.barterSpecies)
          : -1;
        if (!nearVeh || vehCargoIdx === -1) {
          return {
            ok: false,
            msg: `Carry or park a vehicle with a ${offer.barterLabel} carcass to barter!`,
          };
        }
        nearVeh.vehicle.cargo.splice(vehCargoIdx, 1);
        this.checkMotorBoatTripReturn(nearVeh.vehicle);
      }
    }

    offer.purchased = true;
    this.unlockedCalls.push(offer.callSpecies);
    this.activeCallType = offer.callSpecies;
    this.persistCareer();
    this.audio.playGameCall(offer.callSpecies, false);
    this.setNotice(`Unlocked ${offer.callName}! Press [Q] to call or [Z] to switch calls.`, 3.8);
    this.pushTelemetry();
    return { ok: true, msg: `Acquired ${offer.callName}! Ready to use anytime.` };
  }

  private addItemToInventory(item: InventoryItem): boolean {
    const emptyHotbar = this.hotbar.findIndex((x) => x === null);
    if (emptyHotbar !== -1) {
      this.hotbar[emptyHotbar] = item;
      if (item.kind === 'weapon') {
        this.activeHotbarSlot = emptyHotbar;
        this.syncWeaponViewModel();
      }
      return true;
    }
    if (this.chestItems.length < 12) {
      this.chestItems.push(item);
      return true;
    }
    return false;
  }

  public buyWeapon(specId: string): { ok: boolean; msg: string } {
    const spec = getWeaponSpec(specId);
    if (spec.reserveOrigin !== this.activeReserveId) {
      return {
        ok: false,
        msg: `${spec.name} is only sold in ${getReserveDefinition(spec.reserveOrigin === 'global' ? 'timberline' : spec.reserveOrigin).name}`,
      };
    }
    const weaponCost = this.getDiscountedPrice(spec.price);
    if (this.coins < weaponCost) {
      return { ok: false, msg: `Need ${weaponCost} ${this.getCurrencyLabel()}` };
    }
    if (this.hotbar.every((x) => x !== null) && this.chestItems.length >= 12) {
      return { ok: false, msg: 'Hotbar (6) and Lodge Chest (12) are both full' };
    }
    this.coins -= weaponCost;
    const newItem: InventoryItem = {
      uid: `wpn_${Date.now()}_${Math.floor(Math.random() * 999)}`,
      kind: 'weapon',
      specId: spec.id,
      name: spec.name,
      category: spec.category,
      attachedScopeId: null,
      reserveOrigin: spec.reserveOrigin,
    };
    this.magAmmoByUid.set(newItem.uid, spec.magSize);
    this.addItemToInventory(newItem);
    this.persistCareer();
    if (spec.category === 'knife' || spec.category === 'dagger' || spec.category === 'saber') {
      this.audio.playScopeClick();
    } else {
      this.audio.playBoltCycle();
    }
    this.pushTelemetry();
    return { ok: true, msg: `Purchased ${spec.name}!` };
  }

  public buyScope(specId: string): { ok: boolean; msg: string } {
    const spec = getScopeSpec(specId);
    if (!spec) return { ok: false, msg: 'Unknown scope' };
    if (spec.reserveOrigin !== this.activeReserveId) {
      return {
        ok: false,
        msg: `${spec.name} is only sold in ${getReserveDefinition(spec.reserveOrigin).name}`,
      };
    }
    const scopeCost = this.getDiscountedPrice(spec.price);
    if (this.coins < scopeCost) {
      return { ok: false, msg: `Need ${scopeCost} ${this.getCurrencyLabel()}` };
    }

    const active = this.getActiveWeaponItem();
    if (active && getWeaponSpec(active.specId).supportsScope && !active.attachedScopeId) {
      this.coins -= scopeCost;
      active.attachedScopeId = spec.id;
      this.syncWeaponViewModel();
      this.persistCareer();
      this.audio.playScopeClick();
      this.pushTelemetry();
      return { ok: true, msg: `Purchased & mounted ${spec.name} onto ${active.name}!` };
    }

    if (this.hotbar.every((x) => x !== null) && this.chestItems.length >= 12) {
      return { ok: false, msg: 'Hotbar and Chest are full' };
    }
    this.coins -= scopeCost;
    this.addItemToInventory({
      uid: `scp_${Date.now()}_${Math.floor(Math.random() * 999)}`,
      kind: 'scope',
      specId: spec.id,
      name: spec.name,
      reserveOrigin: spec.reserveOrigin,
    });
    this.persistCareer();
    this.audio.playScopeClick();
    this.pushTelemetry();
    return { ok: true, msg: `Purchased ${spec.name}` };
  }

  public equipScopeFromInventory(scopeUid: string, targetWeaponUid: string): { ok: boolean; msg: string } {
    const wpn =
      this.hotbar.find((i) => i?.uid === targetWeaponUid) ??
      this.chestItems.find((i) => i.uid === targetWeaponUid);
    if (!wpn || wpn.kind !== 'weapon') {
      return { ok: false, msg: 'Select a valid weapon first' };
    }
    if (!getWeaponSpec(wpn.specId).supportsScope) {
      return { ok: false, msg: `${wpn.name} does not accept optical scopes` };
    }

    let scopeItem: InventoryItem | null = null;
    const hbIdx = this.hotbar.findIndex((i) => i?.uid === scopeUid);
    if (hbIdx !== -1) {
      scopeItem = this.hotbar[hbIdx];
      this.hotbar[hbIdx] = null;
    } else {
      const chIdx = this.chestItems.findIndex((i) => i.uid === scopeUid);
      if (chIdx !== -1) {
        scopeItem = this.chestItems.splice(chIdx, 1)[0];
      }
    }
    if (!scopeItem || scopeItem.kind !== 'scope') {
      return { ok: false, msg: 'Loose optic not found in inventory' };
    }

    const oldScopeId = wpn.attachedScopeId;
    wpn.attachedScopeId = scopeItem.specId;
    if (oldScopeId) {
      const oldSpec = getScopeSpec(oldScopeId);
      this.addItemToInventory({
        uid: `scp_${Date.now()}_${Math.floor(Math.random() * 999)}`,
        kind: 'scope',
        specId: oldScopeId,
        name: oldSpec?.name ?? 'Optic',
      });
    }
    this.isScoped = false;
    this.scopeZoom = 1;
    this.syncWeaponViewModel();
    this.persistCareer();
    this.audio.playScopeClick();
    this.setNotice(`Mounted ${scopeItem.name} on ${wpn.name}`, 2.6);
    this.pushTelemetry();
    return { ok: true, msg: `Mounted ${scopeItem.name} on ${wpn.name}!` };
  }

  public unequipScope(weaponUid: string): { ok: boolean; msg: string } {
    const wpn =
      this.hotbar.find((i) => i?.uid === weaponUid) ??
      this.chestItems.find((i) => i.uid === weaponUid);
    if (!wpn || wpn.kind !== 'weapon') {
      return { ok: false, msg: 'Weapon not found' };
    }
    if (!wpn.attachedScopeId) {
      return { ok: false, msg: `${wpn.name} has no scope attached` };
    }

    const emptyHotbar = this.hotbar.findIndex((x) => x === null);
    if (emptyHotbar === -1 && this.chestItems.length >= 12) {
      const msg = 'Hotbar and Chest are full — free 1 slot or Transfer directly to another firearm';
      this.setNotice(msg, 3.0);
      return { ok: false, msg };
    }

    const removedSpec = getScopeSpec(wpn.attachedScopeId);
    const removedName = removedSpec?.name ?? 'Optic';
    const scopeItem: InventoryItem = {
      uid: `scp_${Date.now()}_${Math.floor(Math.random() * 999)}`,
      kind: 'scope',
      specId: wpn.attachedScopeId,
      name: removedName,
    };
    wpn.attachedScopeId = null;

    if (emptyHotbar !== -1) {
      this.hotbar[emptyHotbar] = scopeItem;
    } else {
      this.chestItems.push(scopeItem);
    }

    const active = this.getActiveWeaponItem();
    if (active?.uid === wpn.uid) {
      this.isScoped = false;
      this.scopeZoom = 1;
    }

    this.syncWeaponViewModel();
    this.persistCareer();
    this.audio.playScopeClick();
    const destLabel = emptyHotbar !== -1 ? `Hotbar [${emptyHotbar + 1}]` : 'Lodge Chest';
    const msg = `Took ${removedName} off ${wpn.name} (${destLabel})`;
    this.setNotice(msg, 2.8);
    this.pushTelemetry();
    return { ok: true, msg };
  }

  public unequipActiveWeaponScope(): { ok: boolean; msg: string } {
    const active = this.getActiveWeaponItem();
    if (!active || !active.attachedScopeId) {
      return { ok: false, msg: 'Active weapon has no scope attached' };
    }
    return this.unequipScope(active.uid);
  }

  public moveScopeBetweenWeapons(fromWeaponUid: string, toWeaponUid: string): { ok: boolean; msg: string } {
    if (fromWeaponUid === toWeaponUid) {
      return { ok: false, msg: 'Choose a different firearm to move the scope onto' };
    }
    const fromWpn =
      this.hotbar.find((i) => i?.uid === fromWeaponUid) ??
      this.chestItems.find((i) => i.uid === fromWeaponUid);
    const toWpn =
      this.hotbar.find((i) => i?.uid === toWeaponUid) ??
      this.chestItems.find((i) => i.uid === toWeaponUid);

    if (!fromWpn || fromWpn.kind !== 'weapon' || !toWpn || toWpn.kind !== 'weapon') {
      return { ok: false, msg: 'Both weapons must be in your hotbar or chest' };
    }
    if (!fromWpn.attachedScopeId) {
      return { ok: false, msg: `${fromWpn.name} has no scope to move` };
    }
    if (!getWeaponSpec(toWpn.specId).supportsScope) {
      return { ok: false, msg: `${toWpn.name} does not support optical scopes` };
    }

    const movedId = fromWpn.attachedScopeId;
    const swappedId = toWpn.attachedScopeId ?? null;
    fromWpn.attachedScopeId = swappedId;
    toWpn.attachedScopeId = movedId;

    this.isScoped = false;
    this.scopeZoom = 1;
    this.syncWeaponViewModel();
    this.persistCareer();
    this.audio.playScopeClick();

    const movedName = getScopeSpec(movedId)?.name ?? 'Optic';
    const msg = swappedId
      ? `Swapped ${movedName} onto ${toWpn.name} (${getScopeSpec(swappedId)?.name ?? 'Optic'} moved to ${fromWpn.name})`
      : `Moved ${movedName} from ${fromWpn.name} onto ${toWpn.name}`;
    this.setNotice(msg, 3.0);
    this.pushTelemetry();
    return { ok: true, msg };
  }

  public moveHotbarToChest(hotbarIdx: number): void {
    const item = this.hotbar[hotbarIdx];
    if (!item || this.chestItems.length >= 12) return;
    const weaponsInHotbar = this.hotbar.filter((i) => i && i.kind === 'weapon').length;
    if (item.kind === 'weapon' && weaponsInHotbar <= 1) {
      this.setNotice('Keep at least 1 firearm equipped in your hotbar', 2.4);
      this.pushTelemetry();
      return;
    }
    this.hotbar[hotbarIdx] = null;
    this.chestItems.push(item);
    if (this.activeHotbarSlot === hotbarIdx) {
      const nextIdx = this.hotbar.findIndex((i) => i && i.kind === 'weapon');
      if (nextIdx !== -1) this.activeHotbarSlot = nextIdx;
    }
    this.syncWeaponViewModel();
    this.persistCareer();
    this.pushTelemetry();
  }

  public moveChestToHotbar(chestIdx: number): void {
    const item = this.chestItems[chestIdx];
    if (!item) return;
    const emptyIdx = this.hotbar.findIndex((i) => i === null);
    if (emptyIdx === -1) {
      this.setNotice('All 6 hotbar slots are full — stash an item first', 2.4);
      this.pushTelemetry();
      return;
    }
    this.chestItems.splice(chestIdx, 1);
    this.hotbar[emptyIdx] = item;
    if (item.kind === 'weapon') {
      this.activeHotbarSlot = emptyIdx;
      this.syncWeaponViewModel();
    }
    this.persistCareer();
    this.pushTelemetry();
  }

  public upgradeHouse(): { ok: boolean; msg: string } {
    const upgrades = getHouseUpgradesForReserve(this.activeReserveId);
    const nextSpec = upgrades.find((h) => h.level === this.houseLevel + 1);
    if (!nextSpec) return { ok: false, msg: `Already at ${upgrades[upgrades.length - 1].name} (Max Level)` };
    const houseCost = this.getDiscountedPrice(nextSpec.price);
    if (this.coins < houseCost) {
      return { ok: false, msg: `Need ${houseCost} ${this.getCurrencyLabel()}` };
    }
    this.coins -= houseCost;
    this.houseLevel = nextSpec.level;
    this.recalcMaxHealth(false);
    this.persistCareer();
    this.audio.playVitalHit();
    this.setNotice(`Upgraded home to ${nextSpec.name}!`, 4.0);
    this.pushTelemetry();
    return { ok: true, msg: `Upgraded to ${nextSpec.name}!` };
  }

  public startTaxidermy(carcassId: string): { ok: boolean; msg: string } {
    const idx = this.carriedCarcasses.findIndex((c) => c.id === carcassId && !c.isMountReady);
    if (idx === -1) return { ok: false, msg: 'No fresh carcass selected' };
    const carcass = this.carriedCarcasses[idx];
    const taxiCost = this.getDiscountedPrice(carcass.taxidermyCost);
    if (this.coins < taxiCost) {
      return { ok: false, msg: `Need ${taxiCost} ${this.getCurrencyLabel()} for taxidermy` };
    }
    this.coins -= taxiCost;
    this.carriedCarcasses.splice(idx, 1);
    const totalSec = carcass.sizeClass === 'small' ? 10 : 15;
    this.taxidermyOrders.push({
      id: `taxi_${Date.now()}`,
      carcass,
      remainingSec: totalSec,
      totalSec,
    });
    this.persistCareer();
    this.pushTelemetry();
    return { ok: true, msg: `Taxidermist started ${carcass.speciesName} (${totalSec}s)` };
  }

  public collectTaxidermyOrder(orderId: string): { ok: boolean; msg: string } {
    const idx = this.taxidermyOrders.findIndex((o) => o.id === orderId && o.remainingSec <= 0);
    if (idx === -1) return { ok: false, msg: 'Mount is not finished yet' };
    const order = this.taxidermyOrders[idx];
    if (!this.canCarrySize(order.carcass.sizeClass)) {
      return { ok: false, msg: 'Carrying capacity full! Sell or unload carried items first' };
    }
    this.taxidermyOrders.splice(idx, 1);
    this.carriedCarcasses.push({ ...order.carcass, isMountReady: true });
    this.setNotice(`Picked up ${order.carcass.speciesName} mount — bring to your House!`, 3.5);
    this.pushTelemetry();
    return { ok: true, msg: `Carrying ${order.carcass.speciesName} mount!` };
  }

  public placeMountInHouse(carcassId: string): { ok: boolean; msg: string } {
    const idx = this.carriedCarcasses.findIndex((c) => c.id === carcassId && c.isMountReady);
    if (idx === -1) return { ok: false, msg: 'Mount not found in carry inventory' };
    const item = this.carriedCarcasses[idx];
    const house = getHouseUpgrade(this.houseLevel, this.activeReserveId);
    const smallCount = this.placedMounts.filter((m) => m.sizeClass === 'small').length;
    const bigCount = this.placedMounts.filter((m) => m.sizeClass === 'big').length;

    if (item.sizeClass === 'small' && smallCount >= house.smallMountsMax) {
      return { ok: false, msg: `Small plaque slots full (${smallCount}/${house.smallMountsMax}) — upgrade House!` };
    }
    if (item.sizeClass === 'big' && bigCount >= house.bigMountsMax) {
      return { ok: false, msg: `Floor mount slots full (${bigCount}/${house.bigMountsMax}) — upgrade House!` };
    }

    this.carriedCarcasses.splice(idx, 1);
    this.placedMounts.push({
      id: `mnt_${Date.now()}`,
      species: item.species,
      sex: item.sex,
      duckVariant: item.duckVariant,
      speciesName: item.speciesName,
      sizeClass: item.sizeClass,
      antlerPoints: item.antlerPoints,
    });
    this.persistCareer();
    this.audio.playVitalHit();
    this.setNotice(`Displayed ${item.speciesName} inside your ${house.name}!`, 3.5);
    this.pushTelemetry();
    return { ok: true, msg: `Mounted ${item.speciesName} in your Lodge!` };
  }

  public takeDownMount(mountId: string): { ok: boolean; msg: string } {
    const idx = this.placedMounts.findIndex((m) => m.id === mountId);
    if (idx === -1) return { ok: false, msg: 'Mounted trophy not found' };
    const m = this.placedMounts[idx];
    if (!this.canCarrySize(m.sizeClass)) {
      return { ok: false, msg: 'Carrying capacity full! Free a slot before removing this trophy' };
    }
    this.placedMounts.splice(idx, 1);
    this.carriedCarcasses.push({
      id: `rm_${Date.now()}`,
      species: m.species,
      sex: m.sex,
      duckVariant: m.duckVariant,
      speciesName: m.speciesName,
      sizeClass: m.sizeClass,
      biome: 'forest',
      weightKg: m.sizeClass === 'small' ? 3 : 75,
      antlerPoints: m.antlerPoints,
      sellValue: 0,
      taxidermyCost: 0,
      isMountReady: true,
    });
    this.persistCareer();
    this.pushTelemetry();
    return { ok: true, msg: `Took down ${m.speciesName} mount into carry inventory` };
  }

  private isRidingCanoe(): boolean {
    if (!this.activeVehicleId) return false;
    const v = this.vehicles.vehicles.find((x) => x.id === this.activeVehicleId);
    return (
      v?.specId === 'paddle_boat' ||
      v?.specId === 'arctic_kayak' ||
      v?.specId === 'asian_sampan'
    );
  }

  private getBigCarryCount(): number {
    return (
      this.carriedCarcasses.filter((c) => c.sizeClass === 'big').length +
      (this.carryingCanoe ? 1 : 0)
    );
  }

  private getSmallCarryCount(): number {
    return this.carriedCarcasses.filter((c) => c.sizeClass === 'small').length;
  }

  private getBigCarryMax(): number {
    return BIG_CARRY_MAX + this.getSkillMods().bigCarryBonus;
  }

  private getSmallCarryMax(): number {
    return SMALL_CARRY_MAX;
  }

  private canCarrySize(sizeClass: 'small' | 'big'): boolean {
    return sizeClass === 'big'
      ? this.getBigCarryCount() < this.getBigCarryMax()
      : this.getSmallCarryCount() < this.getSmallCarryMax();
  }

  private getCarryUnitsUsed(): number {
    return this.getBigCarryCount() * 5 + this.getSmallCarryCount();
  }

  private onContextLost = (e: Event) => {
    e.preventDefault();
    this.callbacks.onContextLost(true);
  };

  private onContextRestored = () => {
    this.callbacks.onContextLost(false);
  };

  private onResize = () => {
    if (this.disposed) return;
    const w = this.container.clientWidth || window.innerWidth;
    const h = this.container.clientHeight || window.innerHeight;
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.applyGraphicsQuality(false);
    this.renderer.setSize(w, h);
  };

  public setPaused(paused: boolean): void {
    this.paused = paused;
    this.input.setPaused(paused);
    if (!paused) {
      this.audio.unlock();
      this.clock.getDelta();
    }
  }

  public setKeepTimersAlive(alive: boolean): void {
    this.keepTimersAlive = alive;
  }

  private getDprBounds(preset: GraphicsQuality): { minDpr: number; maxDpr: number; initDpr: number } {
    if (this.isSoftwareGl) {
      return { minDpr: 1, maxDpr: 1, initDpr: 1 };
    }
    const nativeDpr = Math.max(1, window.devicePixelRatio || 1);
    const spec = GRAPHICS_PRESET_CONFIG[preset];
    const maxDpr = Math.min(nativeDpr, spec.dprMax);
    const minDpr = Math.min(maxDpr, spec.dprMin);
    const initDpr = THREE.MathUtils.clamp(Math.min(nativeDpr, spec.dprInitial), minDpr, maxDpr);
    return { minDpr, maxDpr, initDpr };
  }

  private applyScopedDistanceTuning(): void {
    const preset: GraphicsQuality = this.settings.graphicsQuality ?? 'balanced';
    const spec = GRAPHICS_PRESET_CONFIG[preset];
    this.lastAppliedScopedFar = this.isScoped;

    const targetFar = this.isScoped ? spec.scopedFar : spec.cameraFar;
    if (Math.abs(this.camera.far - targetFar) > 1) {
      this.camera.far = targetFar;
      this.camera.updateProjectionMatrix();
    }

    const grassScopeMult = this.isScoped ? 1.25 : 1.0;
    const treeScopeMult = this.isScoped ? 1.45 : 1.0;
    this.materials.setShaderRanges(
      spec.grassFadeStart * grassScopeMult,
      spec.grassFadeEnd * grassScopeMult,
      spec.foliageCullDist * treeScopeMult
    );

    this.environment.applyGraphicsSettings({
      shadowsEnabled: !this.isSoftwareGl,
      shadowMapSize: spec.shadowMapSize,
      shadowBound: spec.shadowBound,
      fogMult: spec.fogMult,
      snowDensity: spec.snowDensity,
      scatterRange: spec.scatterRange * grassScopeMult,
      treeRange: spec.treeRange * treeScopeMult,
    });
  }

  private applyGraphicsQuality(resetDpr: boolean): void {
    const preset: GraphicsQuality = this.settings.graphicsQuality ?? 'balanced';
    const spec = GRAPHICS_PRESET_CONFIG[preset];
    const { minDpr, maxDpr, initDpr } = this.getDprBounds(preset);

    const targetDpr = !this.settings.autoResolutionScale
      ? maxDpr
      : resetDpr
        ? initDpr
        : THREE.MathUtils.clamp(this.currentPixelRatio || initDpr, minDpr, maxDpr);

    if (Math.abs(targetDpr - this.currentPixelRatio) >= 0.01 || resetDpr) {
      this.currentPixelRatio = targetDpr;
      this.renderer.setPixelRatio(this.currentPixelRatio);
    }
    this.smoothedFrameMs = 16.6;
    this.fpsAdjustCooldown = 1.2;

    if (this.appliedShadowType !== spec.shadowType) {
      this.appliedShadowType = spec.shadowType;
      this.renderer.shadowMap.type = spec.shadowType;
      this.renderer.shadowMap.needsUpdate = true;
      this.scene.traverse((obj) => {
        const mat = (obj as THREE.Mesh).material;
        if (Array.isArray(mat)) {
          for (let i = 0; i < mat.length; i++) mat[i].needsUpdate = true;
        } else if (mat) {
          mat.needsUpdate = true;
        }
      });
    }

    this.applyScopedDistanceTuning();
  }

  private updateAdaptiveResolution(rawDt: number): void {
    if (this.isSoftwareGl || !this.settings.autoResolutionScale) return;
    if (rawDt <= 0 || rawDt > 0.12) return;

    const frameMs = rawDt * 1000;
    this.smoothedFrameMs = this.smoothedFrameMs * 0.9 + frameMs * 0.1;
    this.fpsAdjustCooldown -= rawDt;
    if (this.fpsAdjustCooldown > 0) return;

    const preset: GraphicsQuality = this.settings.graphicsQuality ?? 'balanced';
    const { minDpr, maxDpr } = this.getDprBounds(preset);

    if (this.smoothedFrameMs > 22.5 && this.currentPixelRatio > minDpr + 0.02) {
      const next = Math.max(minDpr, Number((this.currentPixelRatio - 0.08).toFixed(2)));
      if (Math.abs(next - this.currentPixelRatio) >= 0.04) {
        this.currentPixelRatio = next;
        this.renderer.setPixelRatio(next);
      }
      this.fpsAdjustCooldown = 1.4;
    } else if (this.smoothedFrameMs < 17.2 && this.currentPixelRatio < maxDpr - 0.02) {
      const next = Math.min(maxDpr, Number((this.currentPixelRatio + 0.05).toFixed(2)));
      if (Math.abs(next - this.currentPixelRatio) >= 0.04) {
        this.currentPixelRatio = next;
        this.renderer.setPixelRatio(next);
      }
      this.fpsAdjustCooldown = 2.8;
    } else {
      this.fpsAdjustCooldown = 0.75;
    }
  }

  private getBaseFov(): number {
    const raw = this.settings.fov ?? 75;
    if (!Number.isFinite(raw)) return 75;
    return Math.round(Math.min(120, Math.max(60, raw)));
  }

  public updateControlSettings(next: ControlSettings): void {
    const prevFov = this.getBaseFov();
    const qualityChanged = this.settings.graphicsQuality !== next.graphicsQuality;
    const autoScaleChanged = this.settings.autoResolutionScale !== next.autoResolutionScale;
    this.settings = { ...next };
    this.input.updateSettings(next);
    this.audio.setEnabled(next.soundEnabled);
    const nextFov = this.getBaseFov();
    if (nextFov !== prevFov && !this.isScoped) {
      this.camera.fov = nextFov;
      this.camera.updateProjectionMatrix();
    }
    if (qualityChanged || autoScaleChanged) {
      this.applyGraphicsQuality(qualityChanged || !next.autoResolutionScale);
    }
    if (next.spawnDensity && next.spawnDensity !== this.spawnDensity) {
      this.setSpawnDensity(next.spawnDensity);
    }
  }

  public setSpawnDensity(density: AnimalSpawnDensity): void {
    this.spawnDensity = density;
    this.wildlife.setSpawnDensity(density);
    this.pushTelemetry();
  }

  public handlePlayerDeath(noticeMsg?: string): void {
    const deathX = this.playerPos.x;
    const deathZ = this.playerPos.z;
    const droppedCount = this.carriedCarcasses.length + (this.carryingCanoe ? 1 : 0);
    if (this.carriedCarcasses.length > 0) {
      const count = this.carriedCarcasses.length;
      this.carriedCarcasses.forEach((carcass, idx) => {
        const angle = (idx / Math.max(1, count)) * Math.PI * 2;
        const spread = count > 1 ? 0.95 + idx * 0.25 : 0;
        this.vehicles.dropCarcassAt(
          carcass,
          deathX + Math.cos(angle) * spread,
          deathZ + Math.sin(angle) * spread
        );
      });
      this.carriedCarcasses = [];
    }
    if (this.carryingCanoe) {
      this.vehicles.dropCanoeOnGroundAt(deathX + 1.4, deathZ + 1.1, this.yaw);
      this.carryingCanoe = false;
    }
    this.health = 100;
    this.jumpOffsetY = 0;
    this.jumpVelY = 0;
    this.landDip = 0;
    this.isScoped = false;
    this.scopeZoom = 1;
    this.stance = 'standing';
    const camp = getCampCoords(this.activeReserveId);
    this.playerPos.set(camp.x, CAMP_ELEVATION, camp.z + 6.5);
    this.setNotice(
      noticeMsg ??
        (droppedCount > 0
          ? `Knocked out! Dropped ${droppedCount} carried item${droppedCount > 1 ? 's' : ''} where you fell (check Map [M]) — kept all weapons & gear.`
          : 'Knocked out — respawned safely by the Base Camp fire (kept all weapons & gear)'),
      5.2
    );
    this.pushTelemetry();
  }

  private handleLethalLightningHit(): void {
    this.audio.playDamageHit();
    this.handlePlayerDeath(
      '⚡ Lethal lightning strike! Struck by high-voltage alpine bolt — dropped carried dead animals where you fell.'
    );
  }

  private spookPredatorsNear(strikeX: number, strikeZ: number, radius: number): void {
    const strikePos = new THREE.Vector3(strikeX, 0, strikeZ);
    for (const animal of this.wildlife.animals) {
      if (animal.harvested || animal.behavior === 'downed') continue;
      const dist = Math.hypot(animal.group.position.x - strikeX, animal.group.position.z - strikeZ);
      if (dist < radius) {
        this.wildlife.spookAnimal(animal, strikePos);
      }
    }
  }

  public setTimeOfDay(tod: TimeOfDay): void {
    this.timeOfDay = tod;
    this.cycleTimeSec =
      tod === 'dawn' ? 18 : tod === 'golden' ? 115 : tod === 'dusk' ? 275 : 410;
    this.environment.updateCycle(this.cycleTimeSec / CYCLE_TOTAL_SEC);
  }

  public setNotice(msg: string, duration = 3.5): void {
    this.lastNotice = msg;
    this.noticeTimer = duration;
  }

  public getDeskState(): DeskState {
    return this.deskState;
  }

  public updateDeskState(next: DeskState): void {
    this.deskState = next;
    saveDeskState(next, this.activeReserveId);
    this.callbacks.onDeskStateChange(next);
  }

  public claimDeskContract(contractId: string): { ok: boolean; msg: string } {
    const idx = this.deskState.contracts.findIndex((c) => c.id === contractId);
    if (idx === -1) return { ok: false, msg: 'Contract not found' };
    const contract = this.deskState.contracts[idx];
    if (!contract.completed || contract.claimed) {
      return { ok: false, msg: 'Finish the harvest objective first' };
    }
    const contractMult = this.getSkillMods().contractBonusMult;
    const rewardCoins = Math.round(contract.rewardCoins * contractMult);
    this.coins += rewardCoins;
    this.awardXp(95, contract.title);
    this.persistCareer();

    const otherSpecies = this.deskState.contracts
      .filter((_, i) => i !== idx)
      .map((c) => c.species);
    const replacement = pickReplacementContract(
      [...otherSpecies, contract.species],
      this.activeReserveId
    );
    const nextContracts = [...this.deskState.contracts];
    nextContracts[idx] = replacement;

    this.updateDeskState({
      ...this.deskState,
      contracts: nextContracts,
      contractsCompletedTotal: this.deskState.contractsCompletedTotal + 1,
      contractsRefreshSec: Math.ceil(this.contractRefreshSec),
    });
    this.audio.playVitalHit();
    this.setNotice(
      `Claimed +${rewardCoins} ${this.getCurrencyLabel()} for ${contract.title}!`,
      3.8
    );
    this.pushTelemetry();
    return {
      ok: true,
      msg: `Paid +${contract.rewardCoins} ${this.getCurrencyLabel()}! New contract posted: ${replacement.title}`,
    };
  }

  private rotateDeskContracts(): void {
    const nextContracts = this.deskState.contracts.map((c, idx) => {
      if (c.completed && !c.claimed) return c;
      const used = this.deskState.contracts.filter((_, i) => i !== idx).map((x) => x.species);
      return pickReplacementContract([...used, c.species], this.activeReserveId);
    });
    this.contractRefreshSec = CONTRACT_ROTATION_SEC;
    this.lastContractPersistSec = CONTRACT_ROTATION_SEC;
    this.updateDeskState({
      ...this.deskState,
      contracts: nextContracts,
      contractsRefreshSec: CONTRACT_ROTATION_SEC,
    });
  }

  private grantRestedSleepBuff(): number {
    if (this.houseLevel < 2) return 0;
    this.housePerks.restedTier = this.houseLevel;
    this.housePerks.restedRemainingSec = RESTED_DURATION_SEC;
    this.lastPerksPersistSec = RESTED_DURATION_SEC;
    saveHousePerksState(this.housePerks, this.activeReserveId);
    return this.houseLevel;
  }

  private accrueEstateDailyDividend(): number {
    if (this.houseLevel < 4) return 0;
    const breakdown = computeEstateDailyRate(this.houseLevel, this.placedMounts);
    const boostedDaily = Math.round(breakdown.dailyTotal * this.getSkillMods().estateBonusMult);
    if (boostedDaily <= 0 || this.housePerks.bankedEstateDays >= 7) return 0;
    this.housePerks.bankedEstateDays = Math.min(7, this.housePerks.bankedEstateDays + 1);
    this.housePerks.unclaimedEstateCoins += boostedDaily;
    this.housePerks.lastEstatePayoutCount = this.placedMounts.length;
    this.housePerks.lastEstateDailyRate = boostedDaily;
    saveHousePerksState(this.housePerks, this.activeReserveId);
    return boostedDaily;
  }

  public refillAllOwnedWeaponsFree(): { ok: boolean; msg: string } {
    if (this.houseLevel < 2) {
      const t2Name = getHouseUpgrade(2, this.activeReserveId).name;
      return { ok: false, msg: `Requires Tier 2 ${t2Name} or higher.` };
    }
    let refilledCount = 0;
    for (const item of [...this.hotbar, ...this.chestItems]) {
      if (item && item.kind === 'weapon' && !isMeleeCategory(item.category)) {
        const spec = getWeaponSpec(item.specId);
        const cur = this.magAmmoByUid.get(item.uid) ?? spec.magSize;
        if (cur < spec.magSize) refilledCount++;
        this.magAmmoByUid.set(item.uid, spec.magSize);
      }
    }
    this.isReloading = false;
    this.reloadTimer = 0;
    this.audio.playBoltCycle();
    const msg =
      refilledCount > 0
        ? `Restocked ${refilledCount} firearm${refilledCount > 1 ? 's' : ''} to full ammo from your Reloading Bench (Free)!`
        : 'All owned firearms are already topped up to full magazine capacity!';
    this.setNotice(msg, 3.4);
    this.pushTelemetry();
    return { ok: true, msg };
  }

  public claimEstateDividend(): { ok: boolean; msg: string } {
    if (this.houseLevel < 4) {
      const t4Name = getHouseUpgrade(4, this.activeReserveId).name;
      return { ok: false, msg: `Requires Tier 4 ${t4Name}.` };
    }
    const payout = this.housePerks.unclaimedEstateCoins;
    const curLabel = this.getCurrencyLabel();
    if (payout <= 0) {
      return {
        ok: false,
        msg: `No accrued ${curLabel} yet — mount trophies and pass dawn cycles to generate patronage.`,
      };
    }
    this.coins += payout;
    this.housePerks.unclaimedEstateCoins = 0;
    this.housePerks.bankedEstateDays = 0;
    this.persistCareer();
    saveHousePerksState(this.housePerks, this.activeReserveId);
    this.audio.playVitalHit();
    const msg = `Collected +${payout} ${curLabel} in Trophy Estate Patronage!`;
    this.setNotice(msg, 3.8);
    this.pushTelemetry();
    return { ok: true, msg };
  }

  public getWildlifeTrackerSnapshot(): WildlifeTrackerSnapshot {
    const outposts = getOutpostsForReserve(this.activeReserveId);
    const biomeOrder: Array<{ biome: BiomeId; label: string; outpost: string }> = (
      ['plains', 'forest', 'mountains'] as BiomeId[]
    ).map((b) => {
      const op = outposts.find((o) => !o.alwaysUnlocked && o.biome === b);
      return {
        biome: b,
        label: getReserveBiomeLabel(b, this.activeReserveId),
        outpost: op ? `${op.name} · ${op.facilities}` : 'Outpost',
      };
    });

    const alive = this.wildlife.animals.filter((a) => !a.harvested && a.behavior !== 'downed');
    const biomes: WildlifeBiomeHotspot[] = biomeOrder.map((bInfo) => {
      const group = alive.filter((a) => a.biome === bInfo.biome);
      const map = new Map<
        SpeciesId,
        { species: SpeciesId; speciesName: string; count: number; trophyCount: number; sizeClass: 'small' | 'big' }
      >();
      let trophyCount = 0;
      for (const a of group) {
        const isTrophy =
          (typeof a.antlerPoints === 'number' && a.antlerPoints >= 6) ||
          (a.sex === 'male' && SPECIES_ECONOMY[a.species].sizeClass === 'big');
        if (isTrophy) trophyCount++;
        const prev = map.get(a.species);
        if (prev) {
          prev.count++;
          if (isTrophy) prev.trophyCount++;
        } else {
          map.set(a.species, {
            species: a.species,
            speciesName: a.speciesName,
            count: 1,
            trophyCount: isTrophy ? 1 : 0,
            sizeClass: SPECIES_ECONOMY[a.species].sizeClass,
          });
        }
      }

      const topSpecies = Array.from(map.values())
        .sort((a, b) => b.count - a.count || b.trophyCount - a.trophyCount)
        .slice(0, 5);
      const suggestedCalls = topSpecies
        .slice(0, 3)
        .map((sp) => getSpeciesCallSpec(sp.species).shortName);

      return {
        biome: bInfo.biome,
        biomeLabel: bInfo.label,
        outpostHint: bInfo.outpost,
        totalActive: group.length,
        trophyCount,
        activityLevel: group.length >= 24 ? 'Prime Hotspot' : group.length >= 12 ? 'Steady' : 'Quiet',
        topSpecies,
        suggestedCalls,
      };
    });

    return {
      generatedAt: Date.now(),
      totalReserveAnimals: alive.length,
      windDirectionDeg: this.windDirectionDeg,
      windSpeedMs: this.windSpeedMs,
      timeOfDay: this.timeOfDay,
      biomes,
    };
  }

  public enterHome(): void {
    if (this.insideHome || this.insideShop || this.activeVehicleId) return;
    this.outdoorSavedPos.copy(this.playerPos);
    this.outdoorSavedYaw = this.yaw;
    this.insideHome = true;
    this.isScoped = false;
    this.scopeZoom = 1;

    this.terrainMesh.visible = false;
    this.waterMesh.visible = false;
    this.environment.group.visible = false;
    this.camp.group.visible = false;
    this.outposts.group.visible = false;
    this.vehicles.group.visible = false;
    this.wildlife.group.visible = false;
    this.shopInterior.group.visible = false;
    this.homeInterior.group.visible = true;

    const isNightOrDusk = this.timeOfDay === 'dusk' || this.timeOfDay === 'night';
    this.homeInterior.update(0.016, this.clock.elapsedTime, this.houseLevel, this.placedMounts, isNightOrDusk);
    const b = this.homeInterior.getBounds();
    this.playerPos.set(b.doorX, 0, b.doorZ - 0.85);
    this.yaw = 0;
    this.pitch = -0.04;
    this.scene.fog = null;
    this.scene.background = new THREE.Color(0x0c0a08);

    this.audio.playScopeClick();
    const houseSpec = getHouseUpgrade(this.houseLevel, this.activeReserveId);
    this.setNotice(`Inside ${houseSpec.name} — Visit Bed, Stash Chest, Writing Desk, or Door`, 3.8);
  }

  public exitHome(): void {
    if (!this.insideHome || this.isSleeping) return;
    this.insideHome = false;
    this.homeInterior.group.visible = false;
    this.terrainMesh.visible = true;
    this.waterMesh.visible = true;
    this.environment.group.visible = true;
    this.camp.group.visible = true;
    this.outposts.group.visible = true;
    this.vehicles.group.visible = true;
    this.wildlife.group.visible = true;

    this.playerPos.copy(this.outdoorSavedPos);
    this.playerPos.y = walkableHeightAt(this.playerPos.x, this.playerPos.z, this.activeReserveId).y;
    this.yaw = this.outdoorSavedYaw;
    this.environment.updateCycle(this.cycleTimeSec / CYCLE_TOTAL_SEC);

    this.audio.playScopeClick();
    this.setNotice(`Stepped outside to ${getReserveDefinition(this.activeReserveId).name} Base Camp`, 2.6);
  }

  public enterShop(station: CampStationId): void {
    if (this.insideHome || this.insideShop || this.activeVehicleId || this.isSleeping) return;
    this.outdoorSavedPos.copy(this.playerPos);
    this.outdoorSavedYaw = this.yaw;
    this.insideShop = station;
    this.isScoped = false;
    this.scopeZoom = 1;

    this.terrainMesh.visible = false;
    this.waterMesh.visible = false;
    this.environment.group.visible = false;
    this.camp.group.visible = false;
    this.outposts.group.visible = false;
    this.vehicles.group.visible = false;
    this.wildlife.group.visible = false;
    this.homeInterior.group.visible = false;
    this.shopInterior.enterShop(station);
    this.shopInterior.group.visible = true;

    const isNightOrDusk = this.timeOfDay === 'dusk' || this.timeOfDay === 'night';
    this.shopInterior.update(0.016, this.clock.elapsedTime, isNightOrDusk);
    const b = this.shopInterior.getBounds();
    this.playerPos.set(b.doorX, 0, b.doorZ - 0.8);
    this.yaw = 0;
    this.pitch = -0.04;
    this.scene.fog = null;
    this.scene.background = new THREE.Color(0x0c0a08);

    this.audio.playScopeClick();
    const npc = this.shopInterior.getNpcProfile();
    this.setNotice(
      `Entered ${npc?.shopTitle ?? getStationLabel(station, this.activeReserveId)} — Talk to ${npc?.npcName ?? 'Shopkeeper'}`,
      3.8
    );
  }

  public exitShop(): void {
    if (!this.insideShop) return;
    this.insideShop = null;
    this.shopInterior.group.visible = false;
    this.terrainMesh.visible = true;
    this.waterMesh.visible = true;
    this.environment.group.visible = true;
    this.camp.group.visible = true;
    this.outposts.group.visible = true;
    this.vehicles.group.visible = true;
    this.wildlife.group.visible = true;

    this.playerPos.copy(this.outdoorSavedPos);
    this.playerPos.y = walkableHeightAt(this.playerPos.x, this.playerPos.z, this.activeReserveId).y;
    this.yaw = this.outdoorSavedYaw;
    this.environment.updateCycle(this.cycleTimeSec / CYCLE_TOTAL_SEC);

    this.audio.playScopeClick();
    this.setNotice('Stepped back outside', 2.4);
  }

  public sleepUntilMorning(): { ok: boolean; msg: string } {
    if (this.isSleeping) {
      return { ok: false, msg: 'Already resting on bed...' };
    }
    const canSleep = this.timeOfDay === 'dusk' || this.timeOfDay === 'night';
    if (!canSleep) {
      const msg = 'Not tired yet — return at Dusk or Night to sleep until morning';
      this.setNotice(msg, 3.2);
      return { ok: false, msg };
    }

    if (this.insideShop) {
      this.exitShop();
    }
    if (!this.insideHome) {
      this.enterHome();
    }

    const bed = this.homeInterior.getBedInfo();
    const sc = bed.isCanopy ? 1.18 : 1.0;
    this.sleepPillowPos.set(
      bed.x - Math.sin(bed.rotY) * 0.65 * sc,
      0,
      bed.z - Math.cos(bed.rotY) * 0.65 * sc
    );

    const bounds = this.homeInterior.getBounds();
    const distToBed = Math.hypot(this.playerPos.x - bed.x, this.playerPos.z - bed.z);
    if (distToBed <= 3.1) {
      this.sleepStartPos.copy(this.playerPos);
      this.sleepStartPos.y = 0;
    } else {
      const besideOffset = bed.isCanopy ? 2.0 : 1.75;
      this.sleepStartPos.set(
        THREE.MathUtils.clamp(bed.x + Math.sin(bed.rotY) * besideOffset, -bounds.halfW, bounds.halfW),
        0,
        THREE.MathUtils.clamp(bed.z + Math.cos(bed.rotY) * besideOffset, -bounds.halfD, bounds.halfD)
      );
      this.playerPos.copy(this.sleepStartPos);
    }

    const rawTargetYaw = bed.rotY + Math.PI;
    const deltaYaw = Math.atan2(Math.sin(rawTargetYaw - this.yaw), Math.cos(rawTargetYaw - this.yaw));
    this.sleepTargetYaw = this.yaw + deltaYaw;
    this.sleepStartYaw = this.yaw;
    this.sleepStartPitch = this.pitch;
    this.sleepStartEye = this.eyeHeight;

    this.isSleeping = true;
    this.sleepElapsed = 0;
    this.sleepSwitchedToDawn = false;
    this.sleepRotatedContracts = false;
    this.isScoped = false;
    this.scopeZoom = 1;
    this.isReloading = false;
    this.stance = 'standing';
    this.jumpOffsetY = 0;
    this.jumpVelY = 0;
    this.landDip = 0;
    this.justLandedInsideHome = false;

    this.audio.playScopeClick();
    const msg = 'Lying down on bed to sleep until morning...';
    this.setNotice(msg, 2.8);
    return { ok: true, msg };
  }

  public relocateTo(
    x: number,
    z: number,
    label: string,
    outpostId?: string
  ): { ok: boolean; msg: string } {
    if (this.carriedCarcasses.length > 0 || this.carryingCanoe) {
      const msg = 'Cannot fast-travel — you are carrying game or a canoe!';
      this.setNotice(msg, 3.8);
      return { ok: false, msg };
    }
    if (outpostId && !this.discoveredOutposts.includes(outpostId)) {
      const msg = 'Waypoint locked — reach this biome outpost first to unlock fast-travel!';
      this.setNotice(msg, 3.6);
      return { ok: false, msg };
    }
    if (this.activeVehicleId) {
      const curV = this.vehicles.vehicles.find((v) => v.id === this.activeVehicleId);
      if (curV) curV.speed = 0;
      this.activeVehicleId = null;
    }
    if (this.insideHome) this.exitHome();
    if (this.insideShop) this.exitShop();

    const r = Math.hypot(x, z);
    const maxR = PLAYABLE_RADIUS - 16;
    const clampedX = r > maxR ? (x / r) * maxR : x;
    const clampedZ = r > maxR ? (z / r) * maxR : z;
    const camp = getCampCoords(this.activeReserveId);
    const spawnX = outpostId === 'base_camp' ? camp.x : clampedX;
    const spawnZ = outpostId === 'base_camp' ? camp.z + 6.5 : clampedZ - 3.2;
    this.playerPos.set(spawnX, walkableHeightAt(spawnX, spawnZ, this.activeReserveId).y, spawnZ);
    const msg = `Fast-traveled to ${label}`;
    this.setNotice(msg, 3.2);
    return { ok: true, msg };
  }

  public getMapMarkers(): MapMarker[] {
    const markers: MapMarker[] = [];
    for (const a of this.wildlife.animals) {
      if (a.harvested) continue;
      if (a.behavior === 'downed') {
        markers.push({
          id: a.id,
          kind: 'downed',
          label: a.fieldDressed ? `${a.speciesName} (Dressed)` : a.speciesName,
          x: a.group.position.x,
          z: a.group.position.z,
        });
      }
    }
    for (const v of this.vehicles.vehicles) {
      markers.push({
        id: v.id,
        kind: 'vehicle',
        label: v.spec.shortName,
        x: v.x,
        z: v.z,
      });
    }
    for (const d of this.vehicles.droppedItems) {
      markers.push({
        id: d.id,
        kind: 'dropped',
        label: d.kind === 'canoe' ? this.getWatercraftName() : d.carcass?.speciesName ?? 'Dropped Game',
        x: d.x,
        z: d.z,
      });
    }
    for (let i = 0; i < this.wildlife.tracks.length; i++) {
      const tr = this.wildlife.tracks[i];
      if (tr.isBlood || i % 2 === 0) {
        markers.push({
          id: `trk_${i}`,
          kind: tr.isBlood ? 'blood' : 'track',
          label: tr.isBlood ? 'Blood Spoor' : 'Track',
          x: tr.position.x,
          z: tr.position.z,
        });
      }
    }
    return markers;
  }

  public cycleScope(): void {
    if (this.paused || this.isSleeping || (this.activeVehicleId && !this.isRidingCanoe())) return;
    const spec = this.getActiveWeaponSpec();
    if (spec.category === 'knife' || spec.category === 'dagger' || spec.category === 'saber') {
      this.isScoped = false;
      this.scopeZoom = 1;
      this.setNotice('Blades are close-range melee — slash predators when they rush!', 2.0);
      return;
    }
    const zooms = this.getAvailableZooms();
    this.audio.unlock();
    this.audio.playScopeClick();
    if (!this.isScoped) {
      this.isScoped = true;
      this.scopeZoom = zooms[0];
    } else {
      const curIdx = zooms.indexOf(this.scopeZoom);
      if (curIdx === -1 || curIdx >= zooms.length - 1) {
        this.isScoped = false;
        this.scopeZoom = 1;
      } else {
        this.scopeZoom = zooms[curIdx + 1];
      }
    }
  }

  public setScopeZoom(zoom: ScopeZoom | null): void {
    const spec = this.getActiveWeaponSpec();
    if (spec.category === 'knife' || spec.category === 'dagger' || spec.category === 'saber') {
      this.isScoped = false;
      this.scopeZoom = 1;
      return;
    }
    this.audio.unlock();
    this.audio.playScopeClick();
    if (zoom === null || (this.activeVehicleId && !this.isRidingCanoe())) {
      this.isScoped = false;
      this.scopeZoom = 1;
    } else {
      const zooms = this.getAvailableZooms();
      this.isScoped = true;
      this.scopeZoom = zooms.includes(zoom) ? zoom : zooms[0];
    }
  }

  public cycleStance(): void {
    if (this.paused || this.isSleeping || this.activeVehicleId) return;
    this.stance =
      this.stance === 'standing' ? 'crouch' : this.stance === 'crouch' ? 'prone' : 'standing';
  }

  public jump(): void {
    if (this.paused || this.isSleeping || this.activeVehicleId) return;
    if (this.isInWater) {
      if (this.jumpOffsetY <= 0.15) {
        this.jumpVelY = 3.2;
        this.audio.playWaterSplash(false);
      }
      return;
    }
    if (this.jumpOffsetY <= 0.04 && this.jumpVelY <= 0.1) {
      if (this.stance !== 'standing') {
        this.stance = 'standing';
      }
      this.jumpVelY = this.insideHome ? 7.55 : 6.35;
      this.audio.playFootstep('standing', 0.95);
    }
  }

  public cycleCallType(): void {
    if (this.paused) return;
    if (this.unlockedCalls.length === 0) {
      this.setNotice('No animal calls owned! Visit any Biome Outpost Trapper to buy calls.', 3.2);
      return;
    }
    const idx = this.activeCallType ? this.unlockedCalls.indexOf(this.activeCallType) : -1;
    this.activeCallType = this.unlockedCalls[(idx + 1) % this.unlockedCalls.length];
    const spec = getSpeciesCallSpec(this.activeCallType);
    this.setNotice(`Call Selected: ${spec.name}`, 2.2);
  }

  public setCallType(callType: CallType): void {
    if (!this.unlockedCalls.includes(callType)) return;
    this.activeCallType = callType;
    const spec = getSpeciesCallSpec(callType);
    this.setNotice(`Call Selected: ${spec.name}`, 2.0);
  }

  public useGameCall(overrideType?: CallType): void {
    if (this.paused || this.callCooldown > 0) return;
    if (this.unlockedCalls.length === 0) {
      this.setNotice('No animal calls owned yet — buy calls at Outpost Trapper Lodges!', 3.6);
      return;
    }
    const call =
      overrideType && this.unlockedCalls.includes(overrideType)
        ? overrideType
        : this.activeCallType ?? this.unlockedCalls[0];
    const spec = getSpeciesCallSpec(call);
    this.audio.unlock();
    this.audio.playGameCall(call, false);
    this.callCooldown = 3.6 * this.getSkillMods().callCooldownMult;
    const count = this.wildlife.attractWithCall(this.playerPos, call);
    this.setNotice(
      count > 0
        ? `${spec.name} — ${count} nearby animal${count > 1 ? 's' : ''} approaching`
        : `${spec.name} echoed across the reserve`,
      3.2
    );
  }

  public reloadWeapon(): void {
    if (this.isSleeping) return;
    const item = this.getActiveWeaponItem();
    const spec = this.getActiveWeaponSpec();
    if (!item || this.isReloading) return;
    if (spec.category === 'knife' || spec.category === 'dagger' || spec.category === 'saber') return;
    const cur = this.magAmmoByUid.get(item.uid) ?? spec.magSize;
    if (cur >= spec.magSize) return;
    const foreignGun = this.isForeignFirearm(spec);
    this.isReloading = true;
    const reloadBase = foreignGun ? spec.reloadSec * 1.45 : spec.reloadSec;
    this.reloadTimer = Math.max(0.45, reloadBase * this.getSkillMods().reloadTimeMult);
    this.isScoped = false;
    this.audio.playBoltCycle();
    const reloadPenaltyTag =
      this.activeReserveId === 'glacier_basin'
        ? 'Frozen Bolt +45% Reload'
        : this.activeReserveId === 'tian_shan'
          ? 'Thin-Air Cycling +45% Reload'
          : 'Foreign Bore +45% Reload';
    this.setNotice(
      foreignGun ? `Reloading ${spec.name} (${reloadPenaltyTag})` : `Reloading ${spec.name}`,
      1.9
    );
  }

  private findNearestVehicle(maxDist = 5.4): { vehicle: VehicleInstance; dist: number } | null {
    let best: { vehicle: VehicleInstance; dist: number } | null = null;
    for (const v of this.vehicles.vehicles) {
      if (v.id === this.activeVehicleId) continue;
      const d = Math.hypot(v.x - this.playerPos.x, v.z - this.playerPos.z);
      if (d <= maxDist && (!best || d < best.dist)) best = { vehicle: v, dist: d };
    }
    return best;
  }

  private findNearestDropped(maxDist = 4.6): { item: DroppedWorldItem; dist: number } | null {
    let best: { item: DroppedWorldItem; dist: number } | null = null;
    for (const item of this.vehicles.droppedItems) {
      const d = Math.hypot(item.x - this.playerPos.x, item.z - this.playerPos.z);
      if (d <= maxDist && (!best || d < best.dist)) best = { item, dist: d };
    }
    return best;
  }

  private placeDownHeldCanoe(): void {
    const dropX = this.playerPos.x - Math.sin(this.yaw) * 2.2;
    const dropZ = this.playerPos.z - Math.cos(this.yaw) * 2.2;
    const craftName = this.getWatercraftName();
    this.carryingCanoe = false;
    this.audio.playWaterSplash(true);
    if (
      isWaterAt(dropX, dropZ, this.activeReserveId) ||
      isWaterAt(this.playerPos.x, this.playerPos.z, this.activeReserveId)
    ) {
      const wx = isWaterAt(dropX, dropZ, this.activeReserveId) ? dropX : this.playerPos.x;
      const wz = isWaterAt(dropX, dropZ, this.activeReserveId) ? dropZ : this.playerPos.z;
      this.vehicles.activateCanoeInWater(wx, wz, this.yaw);
      this.setNotice(`${craftName} activated in water! Press [F] to paddle or load carcasses.`, 3.6);
    } else {
      this.vehicles.dropCanoeOnGroundAt(dropX, dropZ, this.yaw);
      this.setNotice(`Set ${craftName} down on ground — bring it into water to paddle!`, 3.2);
    }
  }

  public triggerCanoeAction(): void {
    if (this.paused || this.insideHome || this.insideShop || this.activeVehicleId) return;
    if (this.carryingCanoe) {
      this.placeDownHeldCanoe();
      return;
    }

    const craftName = this.getWatercraftName();
    const nearDrop = this.findNearestDropped(4.6);
    if (nearDrop && nearDrop.item.kind === 'canoe') {
      if (!this.canCarrySize('big')) {
        this.setNotice(
          `Big game carry slots full (${this.getBigCarryCount()}/${this.getBigCarryMax()})! Drop or load a big animal before carrying the ${craftName}.`,
          3.4
        );
        return;
      }
      this.vehicles.removeDroppedItem(nearDrop.item.id);
      this.carryingCanoe = true;
      this.audio.playScopeClick();
      this.setNotice(
        `Picked up ${craftName} (takes 1 Big Game slot · not sellable) — press [V]/[G] in water to launch!`,
        3.8
      );
      return;
    }

    const nearVeh = this.findNearestVehicle(5.6);
    if (nearVeh && nearVeh.vehicle.hasCanoeOnBack) {
      if (!this.canCarrySize('big')) {
        this.setNotice(
          `Big game carry slots full (${this.getBigCarryCount()}/${this.getBigCarryMax()})! Unload a carried big animal first.`,
          3.4
        );
        return;
      }
      nearVeh.vehicle.hasCanoeOnBack = false;
      this.carryingCanoe = true;
      this.audio.playScopeClick();
      this.setNotice(
        `Took ${craftName} off rack (uses 1 Big Game slot · not sellable) — launch in water with [G]/[V].`,
        3.8
      );
      return;
    }

    if (
      nearVeh &&
      (nearVeh.vehicle.specId === 'paddle_boat' ||
        nearVeh.vehicle.specId === 'arctic_kayak' ||
        nearVeh.vehicle.specId === 'asian_sampan')
    ) {
      if (nearVeh.vehicle.cargo.length > 0) {
        this.setNotice(`Unload cargo ([G]) before picking up the ${craftName}!`, 3.2);
        return;
      }
      if (!this.canCarrySize('big')) {
        this.setNotice(
          `Big game carry slots full (${this.getBigCarryCount()}/${this.getBigCarryMax()})! Drop or load a big animal before picking up the ${craftName}.`,
          3.4
        );
        return;
      }
      this.vehicles.removeVehicle(nearVeh.vehicle.id);
      this.carryingCanoe = true;
      this.audio.playScopeClick();
      this.setNotice(
        `Picked up ${craftName} (counts as 1 Big Game · not sellable)! Press [V]/[G] near water to deploy.`,
        3.8
      );
    }
  }

  public triggerDropOrUnload(): void {
    if (this.paused || this.insideHome || this.insideShop) return;

    // 1. Inside active vehicle -> unload 1 cargo item to hands (or drop beside vehicle)
    if (this.activeVehicleId) {
      const v = this.vehicles.vehicles.find((x) => x.id === this.activeVehicleId);
      if (!v || v.cargo.length === 0) {
        this.setNotice('Vehicle cargo rack is empty', 2.2);
        return;
      }
      const popped = v.cargo[v.cargo.length - 1];
      if (this.canCarrySize(popped.sizeClass)) {
        v.cargo.pop();
        this.carriedCarcasses.push(popped);
        this.setNotice(`Took ${popped.speciesName} from ${v.spec.shortName} (exit vehicle with [F])`, 3.0);
      } else {
        v.cargo.pop();
        this.vehicles.dropCarcassAt(popped, v.x + 2.2, v.z + 2.2);
        this.setNotice(`Dropped ${popped.speciesName} next to ${v.spec.shortName}`, 3.0);
      }
      this.checkMotorBoatTripReturn(v);
      return;
    }

    // 2. On foot carrying Canoe -> set down (or launch if standing in water!)
    if (this.carryingCanoe) {
      this.placeDownHeldCanoe();
      return;
    }

    // 3. Standing next to a vehicle with cargo -> unload 1 carcass from vehicle!
    const nearVeh = this.findNearestVehicle(5.6);
    if (nearVeh && nearVeh.vehicle.cargo.length > 0) {
      const v = nearVeh.vehicle;
      const top = v.cargo[v.cargo.length - 1];
      if (this.canCarrySize(top.sizeClass)) {
        v.cargo.pop();
        this.carriedCarcasses.push(top);
        this.audio.playScopeClick();
        this.setNotice(`Unloaded ${top.speciesName} from ${v.spec.shortName}`, 3.0);
        this.checkMotorBoatTripReturn(v);
        return;
      } else if (this.carriedCarcasses.length === 0) {
        v.cargo.pop();
        this.vehicles.dropCarcassAt(top, this.playerPos.x + 1.5, this.playerPos.z + 1.5);
        this.checkMotorBoatTripReturn(v);
        return;
      }
    }

    // 4. Carrying carcasses in hands -> drop 1 onto ground (persisted as map marker!)
    if (this.carriedCarcasses.length > 0) {
      const dropped = this.carriedCarcasses.pop()!;
      const dropX = this.playerPos.x - Math.sin(this.yaw) * 1.6;
      const dropZ = this.playerPos.z - Math.cos(this.yaw) * 1.6;
      this.vehicles.dropCarcassAt(dropped, dropX, dropZ);
      this.audio.playScopeClick();
      this.setNotice(`Set down ${dropped.speciesName} (marked on Map [M])`, 3.2);
    }
  }

  public triggerPrimaryContextAction(): void {
    if (this.paused || this.isSleeping) return;

    // 0. Inside Home Tent / Lodge Interactions
    if (this.insideHome) {
      const target = this.homeInterior.checkInteraction(
        this.playerPos.x,
        this.playerPos.z,
        this.playerPos.y
      );
      if (target === 'bed') {
        this.sleepUntilMorning();
        return;
      }
      if (target === 'chest') {
        this.callbacks.onOpenStation('house');
        return;
      }
      if (target === 'desk') {
        this.callbacks.onOpenDesk();
        return;
      }
      if (target === 'bench' || target === 'tracker' || target === 'ledger') {
        this.callbacks.onOpenHomeFeature(target);
        return;
      }
      if (target === 'door') {
        this.exitHome();
        return;
      }
      return;
    }

    // 0b. Inside Closed Shop Interior Interactions (Talk to NPC or Exit Door)
    if (this.insideShop) {
      const target = this.shopInterior.checkInteraction(this.playerPos.x, this.playerPos.z);
      if (target === 'npc') {
        this.callbacks.onOpenNpcDialogue(this.insideShop);
        return;
      }
      if (target === 'door') {
        this.exitShop();
        return;
      }
      return;
    }

    // 1. Currently driving a vehicle -> Dismount safely onto shore / beside vehicle
    if (this.activeVehicleId) {
      const v = this.vehicles.vehicles.find((x) => x.id === this.activeVehicleId);
      this.activeVehicleId = null;
      if (v) {
        v.speed = 0;
        // If near Base Camp East Dock pier, step right onto pier/shore!
        const camp = getCampCoords(this.activeReserveId);
        const distToDock = Math.hypot(v.x - (camp.x + 38.5), v.z - camp.z);
        if (distToDock < 9.5 && (v.spec.kind === 'water' || v.spec.kind === 'amphibious')) {
          this.playerPos.set(camp.x + 35.0, DOCK_SURFACE_Y, camp.z);
        } else {
          const sx = v.x + Math.cos(v.heading) * 2.1;
          const sz = v.z - Math.sin(v.heading) * 2.1;
          this.playerPos.set(sx, walkableHeightAt(sx, sz, this.activeReserveId).y, sz);
        }
        this.audio.playScopeClick();
        this.setNotice(`Exited ${v.spec.shortName}`, 2.4);
      }
      return;
    }

    // 2. Check Field Dress / Carry on nearest downed animal first
    const downed = this.findNearestDowned();
    if (downed && downed.dist < 5.8) {
      const animal = downed.animal;
      if (!animal.fieldDressed) {
        this.wildlife.fieldDressAnimal(animal.id);
        this.audio.playScopeClick();
        this.setNotice(`Field Dressed ${animal.speciesName} — Press [F] / Carry to pick up`, 3.5);
        return;
      }

      const econ = SPECIES_ECONOMY[animal.species];
      const craftName = this.getWatercraftName();
      if (!this.canCarrySize(econ.sizeClass)) {
        const bigMax = this.getBigCarryMax();
        this.setNotice(
          econ.sizeClass === 'big'
            ? this.carryingCanoe && bigMax === 1
              ? `Big game slot occupied by ${craftName}! Set watercraft down ([V]) or load it first.`
              : `Big game slots full (${this.getBigCarryCount()}/${bigMax})! Load into a vehicle or drop with [G].`
            : `Small game satchel full (${this.getSmallCarryCount()}/${this.getSmallCarryMax()})! Load into a vehicle or sell at Base Camp.`,
          4.0
        );
        return;
      }

      const harvested = this.wildlife.harvestAnimal(animal.id);
      if (harvested) {
        this.harvestedCount++;
        const mult = BIOME_REWARD_MULT[harvested.biome] ?? 1.0;
        const harvestSkillMods = this.getSkillMods();
        const sellValue = roundToSolid5(
          econ.baseCoins *
            mult *
            (harvested.sex === 'male' ? 1.15 : 1.0) *
            harvestSkillMods.sellValueMult
        );
        const taxidermyCost = roundToSolid5(econ.taxidermyFee * (0.85 + mult * 0.15));

        this.carriedCarcasses.push({
          id: `carc_${Date.now()}_${Math.floor(Math.random() * 999)}`,
          species: harvested.species,
          sex: harvested.sex,
          speciesName: harvested.speciesName,
          sizeClass: econ.sizeClass,
          biome: harvested.biome,
          weightKg: harvested.weightKg,
          antlerPoints: harvested.antlerPoints,
          duckVariant: harvested.duckVariant,
          sellValue,
          taxidermyCost,
        });

        const trophy: TrophyEntry = {
          id: `trophy_${Date.now()}`,
          timestamp: Date.now(),
          species: harvested.species,
          sex: harvested.sex,
          speciesName: harvested.speciesName,
          distanceMeters: Math.round(downed.dist),
          hitZone: 'vital',
          score: Math.round(harvested.weightKg * 2.2 + (harvested.antlerPoints ?? 0) * 28 + 120),
          weightKg: harvested.weightKg,
          antlerPoints: harvested.antlerPoints,
          timeOfDay: this.timeOfDay,
        };
        this.callbacks.onHarvest(trophy);
        const harvestXpBase = econ.sizeClass === 'big' ? 58 : 34;
        const harvestXp = Math.round(
          harvestXpBase * (harvested.sex === 'male' ? 1.25 : 1.0)
        );
        this.awardXp(harvestXp, harvested.speciesName);

        // Advance active Writing Desk Hunting Contracts matching harvested species
        let deskChanged = false;
        let contractBanner: string | null = null;
        const curShort = this.getCurrencyShort();
        const updatedContracts = this.deskState.contracts.map((c) => {
          if (c.completed || c.species !== harvested.species) return c;
          deskChanged = true;
          const nextCount = Math.min(c.targetCount, c.currentCount + 1);
          const nowComplete = nextCount >= c.targetCount;
          if (nowComplete) {
            contractBanner = `Contract Complete: ${c.title} — Claim +${c.rewardCoins} ${curShort} at your Writing Desk!`;
          } else {
            contractBanner = `Contract Progress (${c.title}): ${nextCount}/${c.targetCount}`;
          }
          return {
            ...c,
            currentCount: nextCount,
            completed: nowComplete,
          };
        });
        if (deskChanged) {
          this.updateDeskState({
            ...this.deskState,
            contracts: updatedContracts,
          });
        }

        this.setNotice(
          contractBanner
            ? contractBanner
            : `Carrying ${harvested.speciesName} (${sellValue} ${curShort}) — Load into a vehicle or return to Base Camp!`,
          4.2
        );
        this.wildlife.respawnIfNeeded();
        return;
      }
    }

    // 3. Pick up nearby dropped carcass or dropped watercraft
    const nearDrop = this.findNearestDropped(4.6);
    if (nearDrop) {
      const craftName = this.getWatercraftName();
      if (nearDrop.item.kind === 'canoe') {
        if (this.carryingCanoe || !this.canCarrySize('big')) {
          this.setNotice(
            `Big game slots full (${this.getBigCarryCount()}/${this.getBigCarryMax()}) — drop or load big game before carrying the ${craftName}!`,
            3.2
          );
          return;
        }
        this.vehicles.removeDroppedItem(nearDrop.item.id);
        this.carryingCanoe = true;
        this.audio.playScopeClick();
        this.setNotice(
          `Picked up ${craftName} (uses 1 Big Game slot · not sellable) — drop in water ([G]/[V]) to paddle!`,
          3.6
        );
        return;
      } else if (nearDrop.item.carcass) {
        const c = nearDrop.item.carcass;
        if (!this.canCarrySize(c.sizeClass)) {
          this.setNotice(
            c.sizeClass === 'big' && this.carryingCanoe
              ? `Big game slot is holding your ${craftName} — set it down ([V]) first!`
              : 'Hands full for that animal size — drop or load one first!',
            3.0
          );
          return;
        }
        this.vehicles.removeDroppedItem(nearDrop.item.id);
        this.carriedCarcasses.push(c);
        this.audio.playScopeClick();
        this.setNotice(`Picked up ${c.speciesName}`, 2.6);
        return;
      }
    }

    // 4. Nearby Vehicle: Load carcass OR Board & Drive
    const nearVeh = this.findNearestVehicle(5.5);
    if (nearVeh) {
      const v = nearVeh.vehicle;
      if (this.carriedCarcasses.length > 0) {
        // Load carcass into vehicle rack (cannot drive while holding animals!)
        if (v.isMotorRental && !v.motorRented) {
          this.setNotice(
            `Rent the ${this.getRentalBoatName()} at the Harbor Dock (${MOTOR_BOAT_RENTAL_PRICE} ${this.getCurrencyShort()}) first!`,
            3.5
          );
          return;
        }
        const toLoad = this.carriedCarcasses[this.carriedCarcasses.length - 1];
        if (!this.vehicles.canLoadCarcass(v, toLoad)) {
          this.setNotice(`${v.spec.shortName} cargo rack is full!`, 3.2);
          return;
        }
        this.carriedCarcasses.pop();
        v.cargo.push(toLoad);
        if (v.isMotorRental) v.motorHadCargo = true;
        this.audio.playScopeClick();
        this.setNotice(
          `Loaded ${toLoad.speciesName} into ${v.spec.shortName} (${this.vehicles.getCargoUnits(v)}/${v.spec.maxCargoUnits} cargo).`,
          3.2
        );
        return;
      }

      if (this.carryingCanoe) {
        if (v.spec.kind === 'land' && !v.hasCanoeOnBack) {
          v.hasCanoeOnBack = true;
          this.carryingCanoe = false;
          this.audio.playScopeClick();
          this.setNotice(`Secured ${this.getWatercraftName()} onto ${v.spec.shortName}`, 2.6);
          return;
        }
        this.setNotice(`Set down the ${this.getWatercraftName()} ([G]/[V]) before driving a vehicle!`, 3.0);
        return;
      }

      if (v.isMotorRental && !v.motorRented) {
        this.callbacks.onOpenStation('dock');
        return;
      }

      this.activeVehicleId = v.id;
      this.isScoped = false;
      this.scopeZoom = 1;
      this.stance = 'standing';
      this.yaw = v.heading;
      this.audio.playBoltCycle();
      this.setNotice(
        `Driving ${v.spec.name} — Press [F] to exit, [G] to unload cargo`,
        3.4
      );
      return;
    }

    // 5. Base Camp or Biome Outpost Station Interaction
    const outpostHit = this.outposts.checkNearbyStation(this.playerPos.x, this.playerPos.z);
    if (outpostHit) {
      if (getShopAccessKind(outpostHit.station, this.activeReserveId) === 'closed') {
        this.enterShop(outpostHit.station);
      } else {
        this.callbacks.onOpenNpcDialogue(outpostHit.station);
      }
      return;
    }

    const station = this.camp.checkNearbyStation(this.playerPos.x, this.playerPos.z);
    if (station) {
      if (station === 'house') {
        this.enterHome();
      } else if (getShopAccessKind(station, this.activeReserveId) === 'closed') {
        this.enterShop(station);
      } else {
        this.callbacks.onOpenNpcDialogue(station);
      }
      return;
    }

    // 6. Fallback: Reload weapon
    this.reloadWeapon();
  }

  public fireWeapon(): void {
    if (this.paused || this.isSleeping || this.isReloading || this.shotCooldown > 0) return;
    if (this.insideHome || this.insideShop) {
      this.setNotice('Firearms stay holstered indoors', 2.0);
      return;
    }
    if (this.activeVehicleId && !this.isRidingCanoe()) {
      this.setNotice('Exit vehicle ([F]) to aim and fire your firearm', 2.2);
      return;
    }
    if (this.carryingCanoe) {
      this.setNotice(`Set down the ${this.getWatercraftName()} ([G] / [V]) before firing!`, 2.2);
      return;
    }

    const item = this.getActiveWeaponItem();
    const spec = this.getActiveWeaponSpec();
    if (!item) return;

    this.audio.unlock();

    // Close-range melee blade slash (Knife, Dagger, Saber)
    if (spec.category === 'knife' || spec.category === 'dagger' || spec.category === 'saber') {
      const skillModsMelee = this.getSkillMods();
      this.shotCooldown = Math.max(0.28, spec.reloadSec * skillModsMelee.reloadTimeMult);
      this.weaponModel.triggerRecoil(spec.category);
      this.camera.getWorldDirection(_lookDir);
      const boostedMeleeSpec: WeaponSpec = {
        ...spec,
        damage: Math.max(1, Math.round(spec.damage * skillModsMelee.damageDealtMult)),
      };
      const slashRes = this.ballistics.performMeleeStrike(
        this.camera.position,
        _lookDir,
        this.windSpeedMs,
        boostedMeleeSpec,
        this.wildlife
      );
      this.audio.playMeleeSlash(Boolean(slashRes), spec.category);

      // Quiet close-range blade alert radius scaled by Silence skill
      const meleeAlertDist = 10 * skillModsMelee.spookRadiusMult;
      for (const a of this.wildlife.animals) {
        if (a.harvested || a.behavior === 'downed' || a.behavior === 'chasing') continue;
        if (a.group.position.distanceTo(this.playerPos) < meleeAlertDist && a.behavior !== 'wounded') {
          const isPredator =
            a.species === 'bear' ||
            a.species === 'wolf' ||
            a.species === 'cougar' ||
            a.species === 'coyote' ||
            a.species === 'wolverine' ||
            a.species === 'lynx' ||
            a.species === 'polar_bear' ||
            a.species === 'snow_leopard' ||
            a.species === 'moon_bear' ||
            a.species === 'cape_buffalo';
          if (isPredator) {
            a.alertLevel = 0.85;
            a.behavior = 'chasing';
            a.stateTimer = 6;
          } else {
            this.wildlife.spookAnimal(a, this.playerPos);
          }
        }
      }

      if (slashRes) {
        if (slashRes.hitZone === 'vital' || slashRes.hitZone === 'head') {
          this.audio.playVitalHit();
          if (slashRes.harvested) {
            this.awardXp(22, 'Clean Strike');
          }
        }
        this.callbacks.onShotResult(slashRes);
        this.setNotice(
          slashRes.harvested
            ? `Slain ${slashRes.speciesName} with ${spec.name}! Walk up to Field Dress`
            : `Slashed ${slashRes.speciesName} with ${spec.name} (${boostedMeleeSpec.damage} DMG)!`,
          3.4
        );
      } else {
        this.setNotice(`Swung ${spec.name} — close to within ${spec.maxRange.toFixed(1)}m to strike`, 1.6);
      }
      return;
    }

    const curAmmo = this.magAmmoByUid.get(item.uid) ?? spec.magSize;
    if (curAmmo <= 0) {
      this.reloadWeapon();
      return;
    }

    const foreignGun = this.isForeignFirearm(spec);
    const isTianShan = this.activeReserveId === 'tian_shan';
    const isYukon = this.activeReserveId === 'glacier_basin';
    const baseCooldown = spec.category === 'pistol' ? 0.38 : spec.category === 'shotgun' ? 0.58 : 0.88;

    this.magAmmoByUid.set(item.uid, curAmmo - 1);
    this.shotCooldown = foreignGun ? baseCooldown * 1.45 : baseCooldown;
    this.weaponModel.triggerRecoil(spec.category);
    this.audio.playRifleShot();
    if (spec.category === 'rifle') {
      window.setTimeout(() => {
        if (!this.disposed) this.audio.playBoltCycle();
      }, 300);
    }

    const kick = spec.category === 'shotgun' ? 0.032 : spec.category === 'pistol' ? 0.018 : 0.02;
    this.pitch = THREE.MathUtils.clamp(this.pitch + kick, -1.25, 1.25);

    const windRad = THREE.MathUtils.degToRad(this.windDirectionDeg);
    const windX = Math.sin(windRad);
    const windZ = -Math.cos(windRad);

    const skillModsShot = this.getSkillMods();
    const damageMult = (isTianShan ? 0.4 : 0.62) * skillModsShot.damageDealtMult;
    const spreadMult = isTianShan ? 1.45 : 1.3;
    const effectiveSpec: WeaponSpec = foreignGun
      ? {
          ...spec,
          damage: Math.max(1, Math.round(spec.damage * damageMult)),
          spreadRad: spec.spreadRad * spreadMult,
        }
      : {
          ...spec,
          damage: Math.max(1, Math.round(spec.damage * skillModsShot.damageDealtMult)),
        };

    this.camera.getWorldDirection(_lookDir);
    const shotRes = this.ballistics.fireShot(
      this.camera.position,
      _lookDir,
      windX,
      windZ,
      this.windSpeedMs,
      effectiveSpec,
      this.wildlife,
      this.environment.collidableMeshes,
      { disableVitals: foreignGun, vitalDamageMult: skillModsShot.vitalDamageMult }
    );

    const scareRadius =
      (spec.category === 'pistol' ? 165 : 260) * skillModsShot.spookRadiusMult;
    for (const a of this.wildlife.animals) {
      if (a.harvested || a.behavior === 'downed' || a.behavior === 'chasing') continue;
      if (a.group.position.distanceTo(this.playerPos) < scareRadius) {
        this.wildlife.spookAnimal(a, this.playerPos);
      }
    }

    const reserveDef = getReserveDefinition(this.activeReserveId);
    if (shotRes) {
      if (!shotRes.vitalBlocked && (shotRes.hitZone === 'vital' || shotRes.hitZone === 'head')) {
        this.audio.playVitalHit();
        this.awardXp(shotRes.harvested ? 24 : 10, shotRes.hitZone === 'head' ? 'Headshot' : 'Vital Hit');
      }
      this.callbacks.onShotResult(shotRes);
      if (shotRes.vitalBlocked) {
        this.setNotice(
          `Vital hit failed! Non-native firearm cannot pierce vitals in ${reserveDef.name} (${shotRes.distanceMeters}m) — use a native gun!`,
          4.5
        );
      } else {
        const dmgLabel = isTianShan
          ? ' [Thin-Air -60% DMG · Vitals Locked]'
          : isYukon
            ? ' [Cold-Bore -38% DMG · Vitals Locked]'
            : ' [Non-Native -38% DMG · Vitals Locked]';
        this.setNotice(
          shotRes.harvested
            ? shotRes.hitZone === 'vital' || shotRes.hitZone === 'head'
              ? `Perfect Vital Shot! Instant kill on ${shotRes.speciesName} (${shotRes.distanceMeters}m) — Field Dress`
              : `Downed ${shotRes.speciesName} (${shotRes.distanceMeters}m) — Walk up to Field Dress`
            : `Hit ${shotRes.speciesName} (${shotRes.distanceMeters}m)${foreignGun ? dmgLabel : ''} — Keep firing or track blood!`,
          4.2
        );
      }
    } else {
      this.setNotice(
        foreignGun
          ? `Shot missed — non-native firearm penalized in ${reserveDef.name} (buy a native gun!)`
          : 'Shot missed — check distance, wind & spread',
        2.6
      );
    }
  }

  private findNearestDowned() {
    let best: { animal: AnimalInstance; dist: number } | null = null;
    for (const a of this.wildlife.animals) {
      if (a.harvested || a.behavior !== 'downed') continue;
      const dist = a.group.position.distanceTo(this.playerPos);
      if (!best || dist < best.dist) best = { animal: a, dist };
    }
    return best;
  }

  private afterDraw(cb: () => void): void {
    const gl = this.renderer.getContext() as WebGL2RenderingContext;
    const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    gl.flush();
    const poll = () => {
      if (this.disposed) return;
      const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
      if (state === gl.UNSIGNALED) {
        this.frameId = window.setTimeout(poll, 5);
      } else {
        if (sync) gl.deleteSync(sync);
        this.frameId = window.setTimeout(cb, 80);
      }
    };
    this.frameId = window.setTimeout(poll, 5);
  }

  private tickBackgroundTimers(dt: number): boolean {
    let completedOrder = false;
    for (const order of this.taxidermyOrders) {
      if (order.remainingSec > 0) {
        const prev = order.remainingSec;
        order.remainingSec = Math.max(0, order.remainingSec - dt);
        if (prev > 0 && order.remainingSec === 0) {
          completedOrder = true;
          this.setNotice(`Taxidermy ready! ${order.carcass.speciesName} mount awaits at Base Camp`, 4.5);
        }
      }
    }
    this.traderRefreshSec -= dt;
    if (this.traderRefreshSec <= 0) {
      this.rotateTraderOffers();
      this.setNotice('Native Trapper Tipi restocked 2 fresh Animal Calls!', 3.6);
    }
    this.contractRefreshSec -= dt;
    if (this.contractRefreshSec <= 0) {
      this.rotateDeskContracts();
      this.setNotice('Writing Desk posted fresh 5-minute hunting contracts!', 3.8);
    } else if (
      this.lastContractPersistSec < 0 ||
      Math.abs(this.lastContractPersistSec - this.contractRefreshSec) >= 10
    ) {
      this.lastContractPersistSec = this.contractRefreshSec;
      saveDeskState(
        {
          ...this.deskState,
          contractsRefreshSec: Math.ceil(this.contractRefreshSec),
        },
        this.activeReserveId
      );
    }
    if (this.housePerks.restedRemainingSec > 0) {
      this.housePerks.restedRemainingSec = Math.max(0, this.housePerks.restedRemainingSec - dt);
      if (this.housePerks.restedRemainingSec <= 0) {
        this.housePerks.restedTier = 0;
        this.lastPerksPersistSec = 0;
        saveHousePerksState(this.housePerks, this.activeReserveId);
      } else if (
        this.lastPerksPersistSec < 0 ||
        Math.abs(this.lastPerksPersistSec - this.housePerks.restedRemainingSec) >= 15
      ) {
        this.lastPerksPersistSec = this.housePerks.restedRemainingSec;
        saveHousePerksState(this.housePerks, this.activeReserveId);
      }
    }
    return completedOrder;
  }

  private tick = (): void => {
    if (this.disposed) return;
    const rawDt = this.clock.getDelta();
    const dt = Math.min(0.05, rawDt);
    const elapsed = this.clock.elapsedTime;

    if (!this.paused) {
      this.updateAdaptiveResolution(rawDt);
      this.stepSimulation(dt, elapsed);
    } else if (this.keepTimersAlive || this.taxidermyOrders.some((o) => o.remainingSec > 0)) {
      const completed = this.tickBackgroundTimers(dt);
      if (this.noticeTimer > 0) {
        this.noticeTimer -= dt;
        if (this.noticeTimer <= 0) this.lastNotice = null;
      }
      if (completed || elapsed - this.lastHudPush > 0.12) {
        this.lastHudPush = elapsed;
        this.pushTelemetry();
      }
    }

    this.renderer.render(this.scene, this.camera);

    if (this.isSoftwareGl) {
      this.afterDraw(this.tick);
    } else {
      this.frameId = requestAnimationFrame(this.tick);
    }
  };

  private rebuildObstacleGrid(): void {
    this.obstacleGrid.clear();
    const insertList = (list: Array<{ x: number; z: number; radius: number }>) => {
      for (let i = 0; i < list.length; i++) {
        const obs = list[i];
        const cx = Math.floor(obs.x / 20);
        const cz = Math.floor(obs.z / 20);
        const key = (cx + 1000) * 2048 + (cz + 1000);
        let bucket = this.obstacleGrid.get(key);
        if (!bucket) {
          bucket = [];
          this.obstacleGrid.set(key, bucket);
        }
        bucket.push(obs);
      }
    };
    insertList(this.environment.obstacles);
    insertList(this.camp.obstacles);
    insertList(this.outposts.obstacles);
  }

  private resolveObstaclesForPoint(pos: { x: number; z: number }, bodyRadius: number): void {
    const cx = Math.floor(pos.x / 20);
    const cz = Math.floor(pos.z / 20);
    for (let dxCell = -1; dxCell <= 1; dxCell++) {
      for (let dzCell = -1; dzCell <= 1; dzCell++) {
        const bucket = this.obstacleGrid.get((cx + dxCell + 1000) * 2048 + (cz + dzCell + 1000));
        if (!bucket) continue;
        for (let i = 0; i < bucket.length; i++) {
          const obs = bucket[i];
          const dx = pos.x - obs.x;
          const dz = pos.z - obs.z;
          if (Math.abs(dx) > 7 || Math.abs(dz) > 7) continue;
          const d = Math.hypot(dx, dz);
          const minD = obs.radius + bodyRadius;
          if (d < minD && d > 0.001) {
            pos.x = obs.x + (dx / d) * minD;
            pos.z = obs.z + (dz / d) * minD;
          }
        }
      }
    }
  }

  private stepSimulation(dt: number, elapsed: number): void {
    if (this.shotCooldown > 0) this.shotCooldown = Math.max(0, this.shotCooldown - dt);
    if (this.callCooldown > 0) this.callCooldown = Math.max(0, this.callCooldown - dt);
    if (this.noticeTimer > 0) {
      this.noticeTimer -= dt;
      if (this.noticeTimer <= 0) this.lastNotice = null;
    }

    // Tick taxidermy & trader timers
    this.tickBackgroundTimers(dt);

    if (this.isReloading) {
      this.reloadTimer -= dt;
      if (this.reloadTimer <= 0) {
        this.isReloading = false;
        const item = this.getActiveWeaponItem();
        const spec = this.getActiveWeaponSpec();
        if (item) this.magAmmoByUid.set(item.uid, spec.magSize);
      }
    }

    if (!this.isSleeping) {
      const prevCycleTime = this.cycleTimeSec;
      this.cycleTimeSec = (this.cycleTimeSec + dt) % CYCLE_TOTAL_SEC;
      const crossedDayToNight = prevCycleTime < DAY_DURATION_SEC && this.cycleTimeSec >= DAY_DURATION_SEC;
      const crossedNightToDay = this.cycleTimeSec < prevCycleTime;
      if (crossedDayToNight) {
        this.lightningStorm.handleCycleBoundary(false);
      } else if (crossedNightToDay) {
        this.lightningStorm.handleCycleBoundary(true);
        const earned = this.accrueEstateDailyDividend();
        if (earned > 0) {
          this.setNotice(
            `Dawn breaks — Estate earned +${earned} ${this.getCurrencyLabel()} (collect at Ledger)!`,
            4.2
          );
        }
      }
    }
    const phase01 = this.cycleTimeSec / CYCLE_TOTAL_SEC;

    const cycleIsDay = this.cycleTimeSec < DAY_DURATION_SEC;
    const cycleRemainingSec = cycleIsDay
      ? Math.ceil(DAY_DURATION_SEC - this.cycleTimeSec)
      : Math.ceil(CYCLE_TOTAL_SEC - this.cycleTimeSec);
    this.timeOfDay = !cycleIsDay
      ? 'night'
      : this.cycleTimeSec < 50
        ? 'dawn'
        : this.cycleTimeSec > 240
          ? 'dusk'
          : 'golden';

    const isIndoors = this.insideHome || this.insideShop !== null;

    if (!isIndoors) {
      this.environment.updateCycle(phase01);
      this.lightningStorm.update(dt, this.playerPos.x, this.playerPos.y, this.playerPos.z);
    }

    this.windTimer += dt;
    this.windDirectionDeg =
      (this.windDirectionDeg + Math.sin(this.windTimer * 0.14) * dt * 2.5 + 360) % 360;
    this.windSpeedMs = THREE.MathUtils.clamp(
      3.4 + Math.sin(this.windTimer * 0.22) * 1.4 + Math.cos(this.windTimer * 0.41) * 0.6,
      0.8,
      7.2
    );
    const windRad = THREE.MathUtils.degToRad(this.windDirectionDeg);
    const windX = Math.sin(windRad);
    const windZ = -Math.cos(windRad);
    this.audio.updateWind(isIndoors ? this.windSpeedMs * 0.25 : this.windSpeedMs);

    const axes = this.input.sample(dt, this.isScoped, this.scopeZoom);

    let aimDamp = 1.0;
    if (
      !isIndoors &&
      (!this.activeVehicleId || this.isRidingCanoe()) &&
      this.settings.aimAssist &&
      this.rangeTargetSpecies
    ) {
      aimDamp = this.settings.scheme === 'both' ? 0.45 : 0.68;
    }

    if (!this.isSleeping) {
      this.yaw -= axes.lookX * aimDamp;
      this.pitch = THREE.MathUtils.clamp(this.pitch - axes.lookY * aimDamp, -1.25, 1.25);
    }

    const moveMag = this.isSleeping ? 0 : Math.hypot(axes.moveX, axes.moveY);
    let isSprinting = false;
    let activeVehicle: VehicleInstance | null = null;
    let sleepRoll = 0;

    if (this.isSleeping && this.insideHome) {
      this.isInWater = false;
      this.waterSpeedStatus = 'none';
      this.sleepElapsed += dt;

      const downT = THREE.MathUtils.smoothstep(this.sleepElapsed, 0.0, 0.95);
      const upT = THREE.MathUtils.smoothstep(this.sleepElapsed, 4.0, this.sleepDurationSec);
      const onBed = downT * (1 - upT);

      if (this.sleepElapsed >= 2.55 && !this.sleepSwitchedToDawn) {
        const skippedNightSec = Math.max(60, CYCLE_TOTAL_SEC - this.cycleTimeSec + 18);
        this.sleepSwitchedToDawn = true;
        this.cycleTimeSec = 18;
        this.timeOfDay = 'dawn';
        this.health = this.maxHealth;
        this.sleepGrantedRestedTier = this.grantRestedSleepBuff();
        this.sleepAccruedEstateCoins = this.accrueEstateDailyDividend();

        this.contractRefreshSec -= skippedNightSec;
        if (this.contractRefreshSec <= 0) {
          this.rotateDeskContracts();
          this.sleepRotatedContracts = true;
        } else {
          this.lastContractPersistSec = this.contractRefreshSec;
          this.updateDeskState({
            ...this.deskState,
            contractsRefreshSec: Math.ceil(this.contractRefreshSec),
          });
        }
        this.audio.playMorningAwaken();
      }

      this.playerPos.lerpVectors(this.sleepStartPos, this.sleepPillowPos, onBed);
      const breath = Math.sin(elapsed * 1.5) * 0.015 * onBed;
      const baseStandEye = THREE.MathUtils.lerp(this.sleepStartEye, 1.68, upT);
      this.eyeHeight = THREE.MathUtils.lerp(baseStandEye, 1.06, onBed) + breath;
      this.yaw = THREE.MathUtils.lerp(this.sleepStartYaw, this.sleepTargetYaw, onBed);
      const startToLyingPitch = THREE.MathUtils.lerp(this.sleepStartPitch, 0.54, downT);
      this.pitch = THREE.MathUtils.lerp(startToLyingPitch, -0.04, upT) + breath * 0.4;
      sleepRoll = -0.15 * onBed;

      if (this.sleepElapsed >= this.sleepDurationSec) {
        this.isSleeping = false;
        this.sleepElapsed = 0;
        this.playerPos.copy(this.sleepStartPos);
        this.eyeHeight = 1.68;
        this.stance = 'standing';
        this.yaw = this.sleepStartYaw;
        this.pitch = -0.04;
        sleepRoll = 0;
        const extras: string[] = [];
        if (this.sleepGrantedRestedTier >= 2) extras.push(`Well-Rested Tier ${this.sleepGrantedRestedTier} active`);
        if (this.sleepAccruedEstateCoins > 0) {
          extras.push(`+${this.sleepAccruedEstateCoins} ${this.getCurrencyShort()} Estate Tribute`);
        }
        if (this.sleepRotatedContracts) extras.push('new desk contracts posted');
        this.setNotice(
          extras.length > 0
            ? `Slept until Dawn — ${extras.join(' · ')}!`
            : 'Slept until Dawn — Health restored & contract timer advanced to morning!',
          4.5
        );
        this.sleepGrantedRestedTier = 0;
        this.sleepAccruedEstateCoins = 0;
      }
    } else if (this.insideHome) {
      this.isInWater = false;
      this.waterSpeedStatus = 'none';
      const targetEye = this.stance === 'prone' ? 0.48 : this.stance === 'crouch' ? 1.05 : 1.68;
      this.eyeHeight = THREE.MathUtils.damp(this.eyeHeight, targetEye, 9, dt);

      _forward.set(-Math.sin(this.yaw), 0, -Math.cos(this.yaw));
      _right.set(Math.cos(this.yaw), 0, -Math.sin(this.yaw));
      _moveVec.set(0, 0, 0).addScaledVector(_forward, axes.moveY).addScaledVector(_right, axes.moveX);
      if (moveMag > 0.05) {
        this.playerPos.addScaledVector(_moveVec, 3.6 * dt);
        this.audio.playFootstep(this.stance, moveMag * 0.6);
      }

      const moveLen = _moveVec.length();
      const moveDirX = moveLen > 0.05 ? _moveVec.x / moveLen : _forward.x;
      const moveDirZ = moveLen > 0.05 ? _moveVec.z / moveLen : _forward.z;

      for (const obs of this.homeInterior.getObstacles(this.playerPos.y, this.jumpOffsetY)) {
        const dx = this.playerPos.x - obs.x;
        const dz = this.playerPos.z - obs.z;
        const d = Math.hypot(dx, dz);
        const minD = obs.radius + 0.45;
        if (d < minD) {
          if (
            obs.jumpClearY !== undefined &&
            this.justLandedInsideHome &&
            (d <= 0.001 || (moveLen > 0.05 && dx * moveDirX + dz * moveDirZ < 0))
          ) {
            // Bias touchdown push-out forward so landing on a cleared mount never snaps back
            this.playerPos.x = obs.x + moveDirX * minD;
            this.playerPos.z = obs.z + moveDirZ * minD;
          } else if (d > 0.001) {
            this.playerPos.x = obs.x + (dx / d) * minD;
            this.playerPos.z = obs.z + (dz / d) * minD;
          } else {
            this.playerPos.x = obs.x + moveDirX * minD;
            this.playerPos.z = obs.z + moveDirZ * minD;
          }
        }
      }
      this.justLandedInsideHome = false;
      const clamped = this.homeInterior.clampPlayerPos(this.playerPos.x, this.playerPos.z);
      this.playerPos.x = clamped.x;
      this.playerPos.z = clamped.z;
      const targetY = this.homeInterior.getWalkableY(
        this.playerPos.x,
        this.playerPos.z,
        this.playerPos.y
      );
      this.playerPos.y = THREE.MathUtils.damp(this.playerPos.y, targetY, 15, dt);
    } else if (this.insideShop) {
      this.isInWater = false;
      this.waterSpeedStatus = 'none';
      const targetEye = this.stance === 'prone' ? 0.48 : this.stance === 'crouch' ? 1.05 : 1.68;
      this.eyeHeight = THREE.MathUtils.damp(this.eyeHeight, targetEye, 9, dt);

      _forward.set(-Math.sin(this.yaw), 0, -Math.cos(this.yaw));
      _right.set(Math.cos(this.yaw), 0, -Math.sin(this.yaw));
      _moveVec.set(0, 0, 0).addScaledVector(_forward, axes.moveY).addScaledVector(_right, axes.moveX);
      if (moveMag > 0.05) {
        this.playerPos.addScaledVector(_moveVec, 3.6 * dt);
        this.audio.playFootstep(this.stance, moveMag * 0.6);
      }

      for (const obs of this.shopInterior.getObstacles()) {
        const dx = this.playerPos.x - obs.x;
        const dz = this.playerPos.z - obs.z;
        const d = Math.hypot(dx, dz);
        const minD = obs.radius + 0.45;
        if (d < minD && d > 0.001) {
          this.playerPos.x = obs.x + (dx / d) * minD;
          this.playerPos.z = obs.z + (dz / d) * minD;
        }
      }
      const b = this.shopInterior.getBounds();
      if (b.radialMax !== null) {
        const rad = Math.hypot(this.playerPos.x, this.playerPos.z);
        if (rad > b.radialMax && rad > 0.001) {
          this.playerPos.x = (this.playerPos.x / rad) * b.radialMax;
          this.playerPos.z = (this.playerPos.z / rad) * b.radialMax;
        }
      } else {
        this.playerPos.x = THREE.MathUtils.clamp(this.playerPos.x, -b.halfW, b.halfW);
        this.playerPos.z = THREE.MathUtils.clamp(this.playerPos.z, -b.halfD, b.halfD);
      }
      this.playerPos.y = 0;
    } else if (this.activeVehicleId) {
      // ===================================================================
      // VEHICLE DRIVING / BOATING PHYSICS
      // ===================================================================
      activeVehicle = this.vehicles.vehicles.find((v) => v.id === this.activeVehicleId) ?? null;
      this.isSprintSwimming = false;
      if (!activeVehicle) {
        this.activeVehicleId = null;
        this.amphibiousShorePrompt = null;
      } else {
        const v = activeVehicle;
        const isAmphibious = v.spec.kind === 'amphibious';
        const isBoatMode =
          v.spec.kind === 'water' || (isAmphibious && v.amphibiousMode === 'water');
        const groundHere = groundHeightAt(v.x, v.z, this.activeReserveId);
        const onWaterHere = groundHere < CREEK_WATER_LEVEL - 0.18;
        this.isInWater = v.spec.kind === 'water' || (isAmphibious && onWaterHere);
        this.waterSpeedStatus = 'none';

        const throttle = axes.moveY;
        const steer = axes.moveX;
        const vSpeedMult = this.getSkillMods().vehicleSpeedMult;

        let maxSpeedMs = isBoatMode ? (v.spec.waterSpeedMs ?? v.spec.speedMs) : v.spec.speedMs;
        if (isAmphibious) {
          // Safe off-surface penalties so you never get stuck, while strongly rewarding matching mode
          if (isBoatMode && !onWaterHere) {
            maxSpeedMs = 3.8; // dry-sliding hull penalty on land
          } else if (!isBoatMode && onWaterHere) {
            maxSpeedMs = 3.2; // buoyant paddle drag in deep water while wheels are out
          }
        }

        const targetSpeed =
          throttle >= 0
            ? throttle * maxSpeedMs * vSpeedMult
            : throttle * maxSpeedMs * 0.45 * vSpeedMult;
        v.speed = THREE.MathUtils.damp(
          v.speed,
          targetSpeed,
          Math.abs(throttle) > 0.08 ? 4.8 : 3.2,
          dt
        );
        v.steerAngle = THREE.MathUtils.damp(v.steerAngle, -steer, 9, dt);

        const turnFactor = Math.abs(v.speed) > 0.35 ? Math.sign(v.speed) : 1;
        const turnRate = isBoatMode ? 1.65 : 2.15;
        const turnDelta =
          -steer * turnRate * dt * turnFactor * (Math.abs(v.speed) > 0.25 ? 1 : 0.45);
        v.heading += turnDelta;
        this.yaw += turnDelta;

        const nx = v.x - Math.sin(v.heading) * v.speed * dt;
        const nz = v.z - Math.cos(v.heading) * v.speed * dt;
        const nextGround = groundHeightAt(nx, nz, this.activeReserveId);

        if (isAmphibious) {
          // Amphibious rig moves across both water and land smoothly (blocked only by pier deck edge in water)
          const onDockEdge = dockDeckHeightAt(nx, nz, this.activeReserveId) !== null;
          if (!onDockEdge) {
            v.x = nx;
            v.z = nz;
          } else {
            v.speed *= 0.2;
          }
          if (onWaterHere && Math.abs(v.speed) > 1.0) {
            this.audio.playWaterSplash(true);
          }
          if (!onWaterHere || nextGround >= CREEK_WATER_LEVEL - 0.15) {
            this.resolveObstaclesForPoint(v, 1.08);
          }

          // Forward shoreline prompt sensor (~4.5m ahead)
          const fx = v.x - Math.sin(v.heading) * 4.6;
          const fz = v.z - Math.cos(v.heading) * 4.6;
          const aheadGround = groundHeightAt(fx, fz, this.activeReserveId);
          const aheadWater = aheadGround < CREEK_WATER_LEVEL - 0.25;
          if (!isBoatMode && (aheadWater || onWaterHere)) {
            this.amphibiousShorePrompt = 'to_water';
          } else if (isBoatMode && (!aheadWater || !onWaterHere)) {
            this.amphibiousShorePrompt = 'to_land';
          } else {
            this.amphibiousShorePrompt = null;
          }
        } else {
          this.amphibiousShorePrompt = null;
          if (v.spec.kind === 'water') {
            // Boats glide on lake/river water and stop smoothly against shoreline or dock pier edges
            if (
              nextGround < CREEK_WATER_LEVEL + 0.05 &&
              dockDeckHeightAt(nx, nz, this.activeReserveId) === null
            ) {
              v.x = nx;
              v.z = nz;
            } else {
              v.speed *= 0.15;
            }
            if (Math.abs(v.speed) > 1.2) {
              this.audio.playWaterSplash(true);
            }
          } else {
            // Land vehicles stay out of deep water & drive cleanly across the Suspension Rope Bridge
            if (
              nextGround >= CREEK_WATER_LEVEL - 0.48 ||
              ropeBridgeDeckHeightAt(nx, nz, this.activeReserveId) !== null
            ) {
              v.x = nx;
              v.z = nz;
            } else {
              v.speed *= 0.15;
            }
            this.resolveObstaclesForPoint(v, 1.05);
          }
        }

        const r = Math.hypot(v.x, v.z);
        if (r > PLAYABLE_RADIUS - 15) {
          const s = (PLAYABLE_RADIUS - 15) / r;
          v.x *= s;
          v.z *= s;
          v.speed *= 0.3;
        }

        this.playerPos.set(v.x, v.y, v.z);
        const targetVehEye = isAmphibious ? (isBoatMode ? 1.62 : 1.74) : isBoatMode ? 1.28 : 1.54;
        this.eyeHeight = THREE.MathUtils.damp(this.eyeHeight, targetVehEye, 10, dt);
      }
    } else {
      // ===================================================================
      // ON-FOOT + FLOATING WATER SWIMMING & BUOYANCY RULES
      // ===================================================================
      this.amphibiousShorePrompt = null;
      const walkHere = walkableHeightAt(this.playerPos.x, this.playerPos.z, this.activeReserveId);
      this.isInWater = !walkHere.onDock && walkHere.y < CREEK_WATER_LEVEL - 0.35;

      const bigCount = this.getBigCarryCount();
      const smallCount = this.getSmallCarryCount();

      const moveSkillMods = this.getSkillMods();
      const sprintSwim =
        this.isInWater &&
        this.input.isSprinting() &&
        moveMag > 0.1 &&
        !this.isScoped &&
        this.stamina > 2;
      this.isSprintSwimming = sprintSwim;

      isSprinting =
        (!this.isInWater &&
          this.input.isSprinting() &&
          this.stance === 'standing' &&
          moveMag > 0.1 &&
          !this.isScoped &&
          this.stamina > 2) ||
        sprintSwim;

      if (sprintSwim) {
        // Light stamina drain while sprint-swimming in water
        this.stamina = Math.max(0, this.stamina - dt * 4.5 * moveSkillMods.staminaDrainMult);
      } else if (isSprinting) {
        this.stamina = Math.max(0, this.stamina - dt * 11 * moveSkillMods.staminaDrainMult);
      } else {
        this.stamina = Math.min(
          this.maxStamina,
          this.stamina + dt * 16 * moveSkillMods.staminaRegenMult
        );
      }

      let baseSpeed: number;
      if (this.isInWater) {
        // Water buoyancy / swim speed applies ONLY in water!
        if (bigCount === 1 && smallCount <= 2) {
          baseSpeed = 5.95; // Carrying deer/big carcass (+ up to 2 small) gives buoyant water speed buff
          this.waterSpeedStatus = 'buoyant';
        } else if (smallCount >= 3) {
          baseSpeed = 4.05; // Carrying a bunch of carcasses slows down gently without dragging
          this.waterSpeedStatus = 'heavy';
        } else {
          baseSpeed = 4.85; // Slightly slower than land walking (6.4 m/s)
          this.waterSpeedStatus = 'normal';
        }
        if (sprintSwim) {
          baseSpeed *= 1.42; // Moderate swim boost
        }
        baseSpeed *= moveSkillMods.moveSpeedMult;
      } else {
        this.waterSpeedStatus = 'none';
        const restedSpec =
          this.housePerks.restedRemainingSec > 0 && this.housePerks.restedTier >= 2
            ? getHouseUpgrade(this.housePerks.restedTier, this.activeReserveId)
            : null;
        const sprintBoost = 1 + (restedSpec?.restedSpeedBonusPct ?? 0) / 100;
        baseSpeed =
          (isSprinting
            ? 10.6 * sprintBoost
            : this.stance === 'prone'
              ? 2.0 * moveSkillMods.crouchSpeedMult
              : this.stance === 'crouch'
                ? 3.6 * moveSkillMods.crouchSpeedMult
                : 6.4) * moveSkillMods.moveSpeedMult;
      }

      const targetEye = this.isInWater
        ? sprintSwim
          ? 1.56
          : 1.62
        : this.stance === 'prone'
          ? 0.48
          : this.stance === 'crouch'
            ? 1.05
            : 1.68;
      this.eyeHeight = THREE.MathUtils.damp(this.eyeHeight, targetEye, 9, dt);

      _forward.set(-Math.sin(this.yaw), 0, -Math.cos(this.yaw));
      _right.set(Math.cos(this.yaw), 0, -Math.sin(this.yaw));
      _moveVec.set(0, 0, 0).addScaledVector(_forward, axes.moveY).addScaledVector(_right, axes.moveX);

      if (moveMag > 0.05) {
        this.playerPos.addScaledVector(_moveVec, baseSpeed * dt);
        if (this.isInWater) {
          this.audio.playWaterSplash(sprintSwim);
        } else {
          this.audio.playFootstep(this.stance, isSprinting ? 1.35 : moveMag * 0.75);
        }
      }

      this.resolveObstaclesForPoint(this.playerPos, 0.55);

      const radial = Math.hypot(this.playerPos.x, this.playerPos.z);
      if (radial > PLAYABLE_RADIUS - 12) {
        const s = (PLAYABLE_RADIUS - 12) / radial;
        this.playerPos.x *= s;
        this.playerPos.z *= s;
      }

      const walk = walkableHeightAt(this.playerPos.x, this.playerPos.z, this.activeReserveId);
      this.isInWater = !walk.onDock && walk.y < CREEK_WATER_LEVEL - 0.35;
      if (this.isInWater) {
        // Float calmly on the water surface (lively stroke wave when sprint-swimming!)
        this.playerPos.y =
          CREEK_WATER_LEVEL - 0.45 + Math.sin(elapsed * (sprintSwim ? 5.2 : 2.4)) * (sprintSwim ? 0.065 : 0.04);
      } else {
        this.playerPos.y = walk.y;
      }
    }

    // Vertical jump & landing cushion physics (works on land, water, & inside lodge)
    if (!activeVehicle) {
      if (this.jumpOffsetY > 0 || this.jumpVelY > 0) {
        this.jumpOffsetY += this.jumpVelY * dt;
        this.jumpVelY -= 17.2 * dt;
        if (this.jumpOffsetY <= 0) {
          const impact = Math.abs(this.jumpVelY);
          this.jumpOffsetY = 0;
          this.jumpVelY = 0;
          this.justLandedInsideHome = this.insideHome;
          this.landDip = THREE.MathUtils.clamp(impact * 0.015, 0.025, 0.11);
          if (this.isInWater) {
            this.audio.playWaterSplash(false);
          } else {
            this.audio.playFootstep(
              this.stance,
              1.15 * this.getSkillMods().landingNoiseMult
            );
          }
        }
      }
      this.landDip = THREE.MathUtils.damp(this.landDip, 0, 13, dt);
    } else {
      this.jumpOffsetY = 0;
      this.jumpVelY = 0;
      this.landDip = 0;
      this.justLandedInsideHome = false;
    }

    // Dynamic walk / sprint / swim camera headbob + slight stride roll
    let camBobY = 0;
    let camBobRoll = 0;
    if (!activeVehicle && !this.isScoped && moveMag > 0.08 && this.jumpOffsetY < 0.06) {
      const bobSpeed = this.isInWater
        ? this.isSprintSwimming
          ? 7.2
          : 3.8
        : isSprinting
          ? 12.6
          : this.stance === 'prone'
            ? 5.0
            : this.stance === 'crouch'
              ? 6.4
              : 8.6;
      const bobAmp = this.isInWater
        ? this.isSprintSwimming
          ? 0.055
          : 0.032
        : isSprinting
          ? 0.068
          : this.stance === 'prone'
            ? 0.014
            : this.stance === 'crouch'
              ? 0.024
              : 0.042;
      this.bobPhase += dt * bobSpeed * Math.min(1.2, moveMag);
      camBobY = Math.sin(this.bobPhase * 2) * bobAmp;
      camBobRoll = Math.sin(this.bobPhase) * (isSprinting ? 0.014 : 0.0055);
    } else {
      camBobRoll = THREE.MathUtils.damp(this.camera.rotation.z, 0, 10, dt);
    }

    const restedSwaySpec =
      this.housePerks.restedRemainingSec > 0 && this.housePerks.restedTier >= 2
        ? getHouseUpgrade(this.housePerks.restedTier, this.activeReserveId)
        : null;
    const swayRestedFactor = 1 - (restedSwaySpec?.restedSwayReductionPct ?? 0) / 100;
    const swayMult =
      (this.isSleeping
        ? 0.08
        : activeVehicle
          ? 0.35
          : this.isInWater
            ? 1.15
            : this.stance === 'prone'
              ? 0.25
              : this.stance === 'crouch'
                ? 0.55
                : isSprinting
                  ? 1.45
                  : 0.9) *
      swayRestedFactor *
      this.getSkillMods().swayMult;
    const swayX = Math.sin(elapsed * 1.6) * 0.0028 * swayMult;
    const swayY = Math.cos(elapsed * 2.3) * 0.0034 * swayMult;

    let camY = this.playerPos.y + this.eyeHeight + this.jumpOffsetY - this.landDip + camBobY;
    if (this.insideHome) {
      const ceilY = this.homeInterior.getCeilingHeightAt(this.playerPos.x, this.playerPos.z);
      const standingCamY = this.playerPos.y + this.eyeHeight;
      camY = Math.min(camY, Math.max(standingCamY, ceilY - 0.18));
    }
    this.camera.position.set(this.playerPos.x, camY, this.playerPos.z);
    this.camera.rotation.y = this.yaw + swayX;
    this.camera.rotation.x = this.pitch + swayY - this.landDip * 0.25;
    this.camera.rotation.z = this.isSleeping ? sleepRoll : camBobRoll;

    const baseFov = this.getBaseFov();
    const targetFov = !this.isScoped
      ? activeVehicle && Math.abs(activeVehicle.speed) > 16
        ? Math.min(128, baseFov + 7)
        : isSprinting
          ? Math.min(125, baseFov + 4)
          : baseFov
      : this.scopeZoom >= 16
        ? 5.5
        : this.scopeZoom >= 12
          ? 7.5
          : this.scopeZoom >= 8
            ? 11
            : this.scopeZoom >= 4
              ? 21
              : this.scopeZoom >= 2
                ? 36
                : Math.min(54, Math.max(36, Math.round(baseFov * 0.62)));

    if (Math.abs(this.camera.fov - targetFov) > 0.05) {
      this.camera.fov = THREE.MathUtils.damp(this.camera.fov, targetFov, 11, dt);
      this.camera.updateProjectionMatrix();
    }

    const loopSkillMods = this.getSkillMods();
    const rawNoiseLevel = activeVehicle
      ? Math.abs(activeVehicle.speed) > 1.5
        ? 0.85
        : 0.1
      : moveMag < 0.05
        ? 0.02
        : isSprinting
          ? 0.92
          : this.stance === 'prone'
            ? 0.14
            : this.stance === 'crouch'
              ? 0.28
              : 0.55;
    const noiseLevel = activeVehicle ? rawNoiseLevel : rawNoiseLevel * loopSkillMods.noiseMult;

    let wResult: {
      downwindAlert: boolean;
      distantCallType: CallType | null;
      playerDamage: number;
      attackerSpecies: string | null;
    } = { downwindAlert: false, distantCallType: null, playerDamage: 0, attackerSpecies: null };

    const isNightOrDusk = this.timeOfDay === 'dusk' || this.timeOfDay === 'night';

    if (this.insideHome) {
      this.homeInterior.update(dt, elapsed, this.houseLevel, this.placedMounts, isNightOrDusk);
      this.weaponModel.root.visible = !this.isSleeping;
      this.weaponModel.update(
        dt,
        elapsed,
        moveMag * 0.5,
        this.isScoped,
        swayX,
        swayY,
        false,
        this.stance,
        this.jumpVelY,
        this.landDip,
        false
      );
      if (this.health < this.maxHealth) {
        this.health = Math.min(this.maxHealth, this.health + dt * 7.0 * loopSkillMods.regenMult);
      }
      this.rangeDistance = null;
      this.rangeTargetSpecies = null;
    } else if (this.insideShop) {
      this.shopInterior.update(dt, elapsed, isNightOrDusk);
      this.weaponModel.root.visible = true;
      this.weaponModel.update(
        dt,
        elapsed,
        moveMag * 0.5,
        this.isScoped,
        swayX,
        swayY,
        false,
        this.stance,
        this.jumpVelY,
        this.landDip,
        false
      );
      if (this.health < this.maxHealth) {
        this.health = Math.min(this.maxHealth, this.health + dt * 5.0 * loopSkillMods.regenMult);
      }
      this.rangeDistance = null;
      this.rangeTargetSpecies = null;
    } else {
      this.environment.update(elapsed, windX, windZ, this.playerPos.x, this.playerPos.z);
      this.camp.update(dt, elapsed, this.houseLevel, this.placedMounts);
      this.outposts.update(elapsed);
      this.vehicles.update(dt, elapsed);

      // Hide held firearm while piloting ATV/UTV/Jet-Boat or carrying watercraft; keep visible inside Canoe/Kayak!
      this.weaponModel.root.visible =
        (!this.activeVehicleId ||
          activeVehicle?.specId === 'paddle_boat' ||
          activeVehicle?.specId === 'arctic_kayak' ||
          activeVehicle?.specId === 'asian_sampan') &&
        !this.carryingCanoe;
      this.weaponModel.update(
        dt,
        elapsed,
        isSprinting ? moveMag * 1.35 : moveMag,
        this.isScoped,
        swayX,
        swayY,
        isSprinting,
        this.stance,
        this.jumpVelY,
        this.landDip,
        this.isInWater
      );
      this.ballistics.update(dt);

      // Outpost fast-travel waypoint discovery!
      const newlyDiscovered = this.outposts.checkDiscovery(
        this.playerPos.x,
        this.playerPos.z,
        this.discoveredOutposts
      );
      if (newlyDiscovered) {
        this.discoveredOutposts.push(newlyDiscovered);
        this.awardXp(80, 'Outpost Discovered');
        this.persistCareer();
        const op = getOutpostsForReserve(this.activeReserveId).find((o) => o.id === newlyDiscovered);
        this.audio.playMorningAwaken();
        this.setNotice(
          `Discovered ${op?.name ?? newlyDiscovered}! Fast-travel waypoint unlocked on Map [M].`,
          4.8
        );
      }

      if (this.isScoped !== this.lastAppliedScopedFar) {
        this.applyScopedDistanceTuning();
      }

      const qualitySpec = GRAPHICS_PRESET_CONFIG[this.settings.graphicsQuality ?? 'balanced'];
      wResult = this.wildlife.update(
        dt,
        this.playerPos,
        noiseLevel,
        this.stance,
        windRad,
        this.windSpeedMs,
        this.isScoped,
        {
          maxRenderDist: qualitySpec.wildlifeMaxDist,
          smallGameMaxDist: qualitySpec.wildlifeSmallDist,
          shadowRadius: qualitySpec.wildlifeShadowDist,
          shadowsEnabled: !this.isSoftwareGl,
        }
      );
      if (wResult.distantCallType) {
        this.audio.playGameCall(wResult.distantCallType, true);
      }

      if (wResult.playerDamage > 0 && !this.activeVehicleId) {
        const reducedDamage = Math.max(
          1,
          Math.round(wResult.playerDamage * loopSkillMods.damageTakenMult)
        );
        this.health = Math.max(0, this.health - reducedDamage);
        this.damageRegenDelay = Math.max(1.5, 5.5 - loopSkillMods.regenDelayBonusSec);
        this.audio.playDamageHit();
        this.setNotice(
          `Attacked by ${wResult.attackerSpecies ?? 'Predator'} (-${reducedDamage} HP)! Fight back or sprint!`,
          3.0
        );
        if (this.health <= 0) {
          this.handlePlayerDeath();
        }
      } else if (this.damageRegenDelay > 0) {
        this.damageRegenDelay -= dt;
      } else if (this.health < this.maxHealth) {
        this.health = Math.min(this.maxHealth, this.health + dt * 4.5 * loopSkillMods.regenMult);
      }

      if (elapsed - this.lastRangeCheck > 0.12) {
        this.lastRangeCheck = elapsed;
        this.camera.getWorldDirection(_lookDir);
        this.rangeRaycaster.set(this.camera.position, _lookDir);
        this.rangeRaycaster.far = this.isScoped ? 440 : 280;
        this.rangeRaycaster.layers.set(1);
        const aHits = this.rangeRaycaster.intersectObjects(this.wildlife.hitboxes, false);
        if (aHits.length > 0) {
          const aId = aHits[0].object.userData.animalId as string;
          const a = this.wildlife.animals.find((item) => item.id === aId && !item.harvested);
          this.rangeDistance = Math.round(aHits[0].distance);
          this.rangeTargetSpecies = a ? a.speciesName : null;
        } else {
          this.rangeDistance = this.computeAnalyticalEnvRange(this.camera.position, _lookDir, 420);
          this.rangeTargetSpecies = null;
        }
      }
    }

    this.lastSprinting = isSprinting;
    this.lastNoiseLevel = noiseLevel;
    this.lastDownwindAlert = wResult.downwindAlert;

    const hudInterval = GRAPHICS_PRESET_CONFIG[this.settings.graphicsQuality ?? 'balanced'].hudInterval;
    if (elapsed - this.lastHudPush > hudInterval) {
      this.lastHudPush = elapsed;
      this.pushTelemetry();
    }
  }

  private computeAnalyticalEnvRange(
    origin: THREE.Vector3,
    dir: THREE.Vector3,
    maxDist: number
  ): number | null {
    let prevT = 0;
    let t = 4;
    while (t <= maxDist) {
      const px = origin.x + dir.x * t;
      const py = origin.y + dir.y * t;
      const pz = origin.z + dir.z * t;

      const gy = groundHeightAt(px, pz, this.activeReserveId);
      if (py <= gy) {
        let lo = prevT;
        let hi = t;
        for (let k = 0; k < 3; k++) {
          const mid = (lo + hi) * 0.5;
          const mx = origin.x + dir.x * mid;
          const my = origin.y + dir.y * mid;
          const mz = origin.z + dir.z * mid;
          if (my <= groundHeightAt(mx, mz, this.activeReserveId)) hi = mid;
          else lo = mid;
        }
        return Math.round((lo + hi) * 0.5);
      }

      if (py < gy + 14) {
        const cx = Math.floor(px / 20);
        const cz = Math.floor(pz / 20);
        const bucket = this.obstacleGrid.get((cx + 1000) * 2048 + (cz + 1000));
        if (bucket) {
          for (let i = 0; i < bucket.length; i++) {
            const obs = bucket[i];
            const hLimit = obs.radius > 1.2 ? 3.2 : 12.5;
            if (py > gy + hLimit) continue;
            const dx = px - obs.x;
            const dz = pz - obs.z;
            if (dx * dx + dz * dz <= (obs.radius + 0.45) * (obs.radius + 0.45)) {
              return Math.round(t);
            }
          }
        }
      }

      prevT = t;
      t += t < 110 ? 4.5 : t < 240 ? 8.5 : 14;
    }
    return null;
  }

  private pushTelemetry(): void {
    const activeVehicle = this.activeVehicleId
      ? this.vehicles.vehicles.find((v) => v.id === this.activeVehicleId) ?? null
      : null;
    const cycleIsDay = this.cycleTimeSec < DAY_DURATION_SEC;
    const cycleRemainingSec = cycleIsDay
      ? Math.ceil(DAY_DURATION_SEC - this.cycleTimeSec)
      : Math.ceil(CYCLE_TOTAL_SEC - this.cycleTimeSec);
    const isNightOrDusk = this.timeOfDay === 'dusk' || this.timeOfDay === 'night';

    const isIndoors = this.insideHome || this.insideShop !== null;
    const downed = isIndoors || this.activeVehicleId ? null : this.findNearestDowned();
    let nearestTrack: number | null = null;
    if (!isIndoors) {
      for (const tr of this.wildlife.tracks) {
        const d = tr.position.distanceTo(this.playerPos);
        if (nearestTrack === null || d < nearestTrack) nearestTrack = d;
      }
    }

    const activeItem = this.getActiveWeaponItem();
    const activeSpec = this.getActiveWeaponSpec();
    const ammoInMag = activeItem ? (this.magAmmoByUid.get(activeItem.uid) ?? activeSpec.magSize) : 0;

    const campStation =
      isIndoors || this.activeVehicleId
        ? null
        : this.camp.checkNearbyStation(this.playerPos.x, this.playerPos.z);
    const outpostHit =
      isIndoors || this.activeVehicleId
        ? null
        : this.outposts.checkNearbyStation(this.playerPos.x, this.playerPos.z);
    const nearbyStation: CampStationId | null = campStation ?? outpostHit?.station ?? null;
    const homeInteractTarget = this.insideHome
      ? this.homeInterior.checkInteraction(this.playerPos.x, this.playerPos.z, this.playerPos.y)
      : null;
    const shopInteractTarget = this.insideShop
      ? this.shopInterior.checkInteraction(this.playerPos.x, this.playerPos.z)
      : null;
    const houseSpec = getHouseUpgrade(this.houseLevel, this.activeReserveId);
    const reserveDef = getReserveDefinition(this.activeReserveId);
    const curShort = reserveDef.currencyShort;
    const craftName = reserveDef.watercraftName;
    const rentalName = reserveDef.rentalBoatName;

    const nearVeh = !isIndoors && !this.activeVehicleId ? this.findNearestVehicle(5.5) : null;
    const nearDrop = !isIndoors && !this.activeVehicleId ? this.findNearestDropped(4.6) : null;

    let contextActionLabel: string | null = null;
    let secondaryActionLabel: string | null = null;
    let canoeActionLabel: string | null = null;

    if (this.insideHome) {
      if (homeInteractTarget === 'bed') {
        contextActionLabel = isNightOrDusk
          ? 'Sleep Until Morning (Dawn)'
          : 'Bed (Sleep available at Dusk/Night)';
      } else if (homeInteractTarget === 'chest') {
        contextActionLabel = 'Open Stash Chest & Trophies';
      } else if (homeInteractTarget === 'desk') {
        contextActionLabel = 'Open Writing Desk & Contracts';
      } else if (homeInteractTarget === 'bench') {
        contextActionLabel = 'Open Reloading & Optics Bench';
      } else if (homeInteractTarget === 'tracker') {
        contextActionLabel = 'Inspect Wildlife Map & Tracker Table';
      } else if (homeInteractTarget === 'ledger') {
        contextActionLabel =
          this.housePerks.unclaimedEstateCoins > 0
            ? `Open Estate Ledger (+${this.housePerks.unclaimedEstateCoins} ${curShort} Ready)`
            : 'Open Trophy Estate Ledger';
      } else if (homeInteractTarget === 'door') {
        contextActionLabel = 'Exit Outside to Base Camp';
      }
    } else if (this.insideShop) {
      if (shopInteractTarget === 'npc' && this.insideShop !== 'house') {
        const npc = getShopNpcProfile(this.insideShop, this.activeReserveId);
        contextActionLabel = `Talk to ${npc.npcName} (${npc.npcRole})`;
      } else if (shopInteractTarget === 'door') {
        contextActionLabel = 'Exit Outside';
      }
    } else if (activeVehicle) {
      contextActionLabel = `Exit ${activeVehicle.spec.shortName}`;
      if (activeVehicle.cargo.length > 0) {
        secondaryActionLabel = `Unload Cargo (${activeVehicle.cargo.length})`;
      }
    } else if (downed && downed.dist < 5.8) {
      contextActionLabel = downed.animal.fieldDressed
        ? `Carry ${downed.animal.speciesName}`
        : `Field Dress ${downed.animal.speciesName}`;
    } else if (nearDrop) {
      contextActionLabel =
        nearDrop.item.kind === 'canoe'
          ? `Pick Up ${craftName}`
          : `Pick Up ${nearDrop.item.carcass?.speciesName ?? 'Game'}`;
    } else if (nearVeh) {
      const v = nearVeh.vehicle;
      if (this.carriedCarcasses.length > 0) {
        contextActionLabel = `Load Game into ${v.spec.shortName}`;
      } else if (v.isMotorRental && !v.motorRented) {
        contextActionLabel = `Rent ${rentalName} (${MOTOR_BOAT_RENTAL_PRICE} ${curShort})`;
      } else {
        contextActionLabel = `Drive ${v.spec.shortName}`;
      }
      if (v.cargo.length > 0) {
        secondaryActionLabel = `Unload ${v.spec.shortName} (${v.cargo.length})`;
      }
      if (v.hasCanoeOnBack && !this.carryingCanoe && this.canCarrySize('big')) {
        canoeActionLabel = `Take ${craftName}`;
      } else if (
        (v.specId === 'paddle_boat' ||
          v.specId === 'arctic_kayak' ||
          v.specId === 'asian_sampan') &&
        !this.carryingCanoe &&
        v.cargo.length === 0 &&
        this.canCarrySize('big')
      ) {
        canoeActionLabel = `Pick Up ${craftName}`;
      }
    } else if (nearbyStation) {
      const stationLabel = getStationLabel(nearbyStation, this.activeReserveId);
      if (nearbyStation === 'house') {
        contextActionLabel = `Enter ${houseSpec.name}`;
      } else if (getShopAccessKind(nearbyStation, this.activeReserveId) === 'closed') {
        contextActionLabel = `Enter ${stationLabel}`;
      } else {
        const npc = getShopNpcProfile(nearbyStation, this.activeReserveId);
        contextActionLabel = `Talk to ${npc.npcName} · ${stationLabel}`;
      }
    }

    if (!secondaryActionLabel && !isIndoors && !activeVehicle) {
      if (this.carryingCanoe) {
        secondaryActionLabel = this.isInWater ? `Launch ${craftName}` : `Set ${craftName} Down`;
      } else if (this.carriedCarcasses.length > 0) {
        secondaryActionLabel = `Drop ${this.carriedCarcasses[this.carriedCarcasses.length - 1].speciesName}`;
      }
    }

    if (!canoeActionLabel && this.carryingCanoe && !isIndoors && !activeVehicle) {
      canoeActionLabel = this.isInWater ? `Launch ${craftName}` : `Set Down ${craftName}`;
    }

    const headingDeg = ((THREE.MathUtils.radToDeg(-this.yaw) % 360) + 360) % 360;
    const worldX = isIndoors ? this.outdoorSavedPos.x : this.playerPos.x;
    const worldZ = isIndoors ? this.outdoorSavedPos.z : this.playerPos.z;
    const rentalBoatId: VehicleSpecId =
      this.activeReserveId === 'glacier_basin'
        ? 'glacier_skiff'
        : this.activeReserveId === 'tian_shan'
          ? 'jade_jet_boat'
          : 'motor_boat';
    const motorBoat = this.vehicles.vehicles.find((v) => v.specId === rentalBoatId);

    const activeRestedSpec =
      this.housePerks.restedRemainingSec > 0 && this.housePerks.restedTier >= 2
        ? getHouseUpgrade(this.housePerks.restedTier, this.activeReserveId)
        : null;
    const estateRateInfo = computeEstateDailyRate(this.houseLevel, this.placedMounts);
    const foreignFirearm = this.isForeignFirearm(activeSpec);
    const coldBorePenaltyActive = foreignFirearm && this.activeReserveId === 'glacier_basin';
    const northernDebuffActive = foreignFirearm && this.activeReserveId !== 'glacier_basin';

    this.callbacks.onTelemetry({
      activeReserveId: this.activeReserveId,
      reserveName: reserveDef.name,
      currencyLabel: reserveDef.currencyLabel,
      currencyShort: reserveDef.currencyShort,
      coldBorePenaltyActive,
      northernDebuffActive,
      foreignDebuffActive: foreignFirearm && this.activeReserveId === ('thunderhead_peaks' as ReserveId) && activeSpec.reserveOrigin !== 'thunderhead_peaks',
      activeWeaponOrigin: activeSpec.reserveOrigin,
      playerX: worldX,
      playerZ: worldZ,
      headingDeg,
      windDirectionDeg: this.windDirectionDeg,
      windSpeedMs: this.windSpeedMs,
      stance: this.stance,
      isSprinting: this.lastSprinting,
      isInWater: this.isInWater && !activeVehicle,
      isSwimming: this.isInWater,
      isSprintSwimming: this.isSprintSwimming && !activeVehicle,
      waterSpeedStatus: this.waterSpeedStatus,
      biome: getBiomeAt(worldX, worldZ, this.activeReserveId),
      health: Math.round(this.health),
      maxHealth: this.maxHealth,
      healthUpgradeTier: this.houseLevel >= 5 ? 2 : 1,
      stamina: Math.round(this.stamina),
      maxStamina: this.maxStamina,
      skills: cloneSkillsState(this.skills),
      skillModifiers: this.getSkillMods(),
      coins: this.coins,
      houseLevel: this.houseLevel,
      houseName: houseSpec.name,
      smallMountsCount: this.placedMounts.filter((m) => m.sizeClass === 'small').length,
      smallMountsMax: houseSpec.smallMountsMax,
      bigMountsCount: this.placedMounts.filter((m) => m.sizeClass === 'big').length,
      bigMountsMax: houseSpec.bigMountsMax,
      activeHotbarSlot: this.activeHotbarSlot,
      hotbar: this.hotbar.map((h) => (h ? { ...h } : null)),
      chestItems: this.chestItems.map((c) => ({ ...c })),
      carriedCarcasses: [...this.carriedCarcasses],
      butcherPileCarcasses: [],
      bigCarryCount: this.getBigCarryCount(),
      bigCarryMax: this.getBigCarryMax(),
      smallCarryCount: this.getSmallCarryCount(),
      smallCarryMax: this.getSmallCarryMax(),
      carryUnitsUsed: this.getCarryUnitsUsed(),
      carryUnitsMax: this.getBigCarryMax() * 5 + this.getSmallCarryMax(),
      carryingCanoe: false,
      taxidermyOrders: this.taxidermyOrders.map((o) => ({ ...o })),
      placedMounts: [...this.placedMounts],
      activeWeaponCategory: activeSpec.category,
      activeWeaponName: activeSpec.name,
      hasScopeEquipped: Boolean(activeItem?.attachedScopeId && activeSpec.supportsScope),
      isBinoculars: false,
      isTelescopeActive: false,
      availableZooms: this.getAvailableZooms(),
      isScoped: this.isScoped,
      scopeZoom: this.scopeZoom,
      ammoInMag,
      maxMag: activeSpec.magSize,
      isReloading: this.isReloading,
      rangeDistance: this.rangeDistance,
      rangeTargetSpecies: this.rangeTargetSpecies,
      downwindWarning: this.lastDownwindAlert,
      noiseLevel: this.lastNoiseLevel,
      activeAnimalCount: this.wildlife.animals.filter((a) => !a.harvested && a.behavior !== 'downed').length,
      harvestedCount: this.harvestedCount,
      nearestTrackDistance: nearestTrack !== null ? Math.round(nearestTrack) : null,
      nearestDownedDistance: downed ? Math.round(downed.dist) : null,
      contextActionLabel,
      secondaryActionLabel,
      canoeActionLabel,
      nearbyCampStation: nearbyStation,
      nearbyOutpostId: outpostHit?.outpostId ?? null,
      nearbyWatchtowerId: null,
      nearbyWatchtowerName: null,
      activeWatchtowerPrompt: null,
      insideHome: this.insideHome,
      homeInteractTarget,
      insideShop: this.insideShop,
      shopInteractTarget,
      restedRemainingSec: Math.ceil(this.housePerks.restedRemainingSec),
      restedTier: this.housePerks.restedRemainingSec > 0 ? this.housePerks.restedTier : 0,
      restedSpeedBonusPct: activeRestedSpec?.restedSpeedBonusPct ?? 0,
      restedSwayReductionPct: activeRestedSpec?.restedSwayReductionPct ?? 0,
      unclaimedEstateCoins: this.housePerks.unclaimedEstateCoins,
      bankedEstateDays: this.housePerks.bankedEstateDays,
      dailyEstateRate: Math.round(
        estateRateInfo.dailyTotal * this.getSkillMods().estateBonusMult
      ),
      canSleep: isNightOrDusk,
      isSleeping: this.isSleeping,
      sleepProgress: this.isSleeping
        ? THREE.MathUtils.clamp(this.sleepElapsed / this.sleepDurationSec, 0, 1)
        : 0,
      canHarvest: Boolean(downed && downed.dist < 5.8),
      harvestTargetId: downed && downed.dist < 5.8 ? downed.animal.id : null,
      activeVehicleId: activeVehicle?.id ?? null,
      activeVehicleName: activeVehicle?.spec.name ?? null,
      activeVehicleSpeedKmh: activeVehicle ? Math.round(Math.abs(activeVehicle.speed) * 3.6) : 0,
      activeVehicleCargo: activeVehicle ? [...activeVehicle.cargo] : [],
      activeVehicleCargoUnits: activeVehicle ? this.vehicles.getCargoUnits(activeVehicle) : 0,
      activeVehicleCargoMax: activeVehicle ? activeVehicle.spec.maxCargoUnits : 0,
      activeVehicleIsAmphibious: activeVehicle?.spec.kind === 'amphibious',
      activeVehicleMode:
        activeVehicle?.spec.kind === 'amphibious'
          ? activeVehicle.amphibiousMode ?? 'land'
          : null,
      activeVehicleTransforming:
        activeVehicle?.spec.kind === 'amphibious'
          ? (() => {
              const p = activeVehicle.transformProgress ?? 0;
              const target = activeVehicle.amphibiousMode === 'water' ? 1 : 0;
              return Math.abs(p - target) > 0.015;
            })()
          : false,
      amphibiousShorePrompt:
        activeVehicle?.spec.kind === 'amphibious' ? this.amphibiousShorePrompt : null,
      nearbyVehicleId: nearVeh?.vehicle.id ?? null,
      nearbyVehicleName: nearVeh?.vehicle.spec.name ?? null,
      nearbyVehicleCargo: nearVeh ? [...nearVeh.vehicle.cargo] : [],
      nearbyVehicleCargoUnits: nearVeh ? this.vehicles.getCargoUnits(nearVeh.vehicle) : 0,
      nearbyVehicleCargoMax: nearVeh ? nearVeh.vehicle.spec.maxCargoUnits : 0,
      nearbyVehicleHasCanoe: Boolean(nearVeh?.vehicle.hasCanoeOnBack),
      motorBoatRented: Boolean(motorBoat?.motorRented),
      ownedLandVehicles: [...this.ownedLandVehicles],
      unlockedCalls: [...this.unlockedCalls],
      activeCallType: this.activeCallType,
      callCooldown: Math.min(
        1,
        this.callCooldown / Math.max(0.5, 3.6 * this.getSkillMods().callCooldownMult)
      ),
      traderOffers: this.traderOffers.map((o) => ({ ...o })),
      traderRefreshSec: Math.max(0, Math.ceil(this.traderRefreshSec)),
      contractsRefreshSec: Math.max(0, Math.ceil(this.contractRefreshSec)),
      discoveredOutposts: [...this.discoveredOutposts],
      discoveredWatchtowers: [...(this.reserveBuckets[this.activeReserveId]?.discoveredWatchtowers ?? [])],
      thunderheadUnlocked: this.thunderheadUnlocked,
      reserveBalances: {
        timberline: this.reserveBuckets.timberline.coins,
        glacier_basin: this.reserveBuckets.glacier_basin.coins,
        tian_shan: this.reserveBuckets.tian_shan.coins,
        thunderhead_peaks: this.reserveBuckets.thunderhead_peaks.coins,
      },
      reserveHouseLevels: {
        timberline: this.reserveBuckets.timberline.houseLevel,
        glacier_basin: this.reserveBuckets.glacier_basin.houseLevel,
        tian_shan: this.reserveBuckets.tian_shan.houseLevel,
        thunderhead_peaks: this.reserveBuckets.thunderhead_peaks.houseLevel,
      },
      cycleIsDay,
      cycleRemainingSec,
      timeOfDay: this.timeOfDay,
      isStormActive: this.lightningStorm?.isStormActive() ?? false,
      gyroSupported: this.input.gyroSupported,
      gyroActive: this.input.gyroActive,
      gamepadConnected: this.input.gamepadConnected,
      pointerLocked: this.input.pointerLocked,
      activeInputSource: this.input.activeInputSource,
      lastNotice: this.lastNotice,
    });
  }

  public dispose(): void {
    this.disposed = true;
    cancelAnimationFrame(this.frameId);
    clearTimeout(this.frameId);
    window.removeEventListener('resize', this.onResize);
    this.renderer.domElement.removeEventListener('webglcontextlost', this.onContextLost);
    this.renderer.domElement.removeEventListener('webglcontextrestored', this.onContextRestored);

    this.input.dispose();
    this.audio.dispose();
    this.ballistics.dispose();
    this.weaponModel.dispose();
    this.wildlife.dispose();
    this.lightningStorm.dispose();
    this.shopInterior.dispose();
    this.homeInterior.dispose();
    this.vehicles.dispose();
    this.outposts.dispose();
    this.camp.dispose();
    this.environment.dispose();
    this.terrainCleanup();
    this.materials.dispose();
    this.renderer.dispose();

    if (this.renderer.domElement.parentNode === this.container) {
      this.container.removeChild(this.renderer.domElement);
    }
  }
}
