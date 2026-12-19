import { useCallback, useEffect, useRef, useState } from 'react';
import { CampStationModal } from './components/CampStationModal';
import { HomeFeatureModal } from './components/HomeFeatureModal';
import { HotbarHud } from './components/HotbarHud';
import { NpcDialogueModal } from './components/NpcDialogueModal';
import { OfflineIndicator } from './components/OfflineBadge';
import { ReserveMapModal } from './components/ReserveMapModal';
import { ScopeReticle } from './components/ScopeReticle';
import { SettingsModal } from './components/SettingsModal';
import { SkillsModal } from './components/SkillsModal';
import { StartOverlay } from './components/StartOverlay';
import { TopCompassHud } from './components/TopCompassHud';
import { TouchControlsLayer } from './components/TouchControlsLayer';
import { TrophyLogModal } from './components/TrophyLogModal';
import { WritingDeskModal } from './components/WritingDeskModal';
import { User } from 'firebase/auth';
import { HuntingEngine } from './engine/HuntingEngine';
import {
  deleteCloudSaveFile,
  isBrowserOffline,
  listCloudSaveFiles,
  saveFileToCloud,
  signInCloudAccount,
  signOutCloudAccount,
  subscribeToAuth,
} from './engine/cloudSaves';
import {
  addSaveFile,
  clearTrophies,
  defaultCareerSave,
  deleteSaveFile,
  exportSaveFileDownload,
  loadCareerSave,
  loadControlSettings,
  loadDeskState,
  loadSaveFiles,
  loadSaveFilesDurable,
  loadTimeOfDay,
  loadTrophies,
  mergeSaveFileLists,
  parseImportedSaveFile,
  persistSaveFilesDurable,
  saveControlSettings,
  saveTimeOfDay,
  saveTrophy,
} from './engine/storage';
import {
  computeSkillModifiers,
  createDefaultSkillsState,
  normalizeSkillsState,
} from './engine/skills';
import { getCampCoords } from './engine/terrain';
import { useDeviceLayout } from './hooks/useDeviceLayout';
import {
  CampStationId,
  ControlScheme,
  ControlSettings,
  DeskNote,
  DeskState,
  HomeFeatureModalKind,
  HudTelemetry,
  MapMarker,
  ReserveId,
  SavedGameFile,
  ScopeZoom,
  ShotEvaluation,
  SkillId,
  TimeOfDay,
  TrophyEntry,
  WildlifeTrackerSnapshot,
} from './types/game';

const initialCareer = loadCareerSave();
const initialReserve: ReserveId =
  initialCareer.activeReserveId === 'glacier_basin'
    ? 'glacier_basin'
    : initialCareer.activeReserveId === 'tian_shan'
      ? 'tian_shan'
      : 'timberline';
const defSave = defaultCareerSave();
const initialCamp = getCampCoords(initialReserve);
const initialSkills = normalizeSkillsState(initialCareer.skills, 0) ?? createDefaultSkillsState();

const INITIAL_TELEMETRY: HudTelemetry = {
  activeReserveId: initialReserve,
  reserveName:
    initialReserve === 'glacier_basin'
      ? 'Yukon Divide'
      : initialReserve === 'tian_shan'
        ? 'Tian Shan Highlands'
        : 'Timberline Reserve',
  currencyLabel:
    initialReserve === 'glacier_basin'
      ? 'Yukon Nuggets'
      : initialReserve === 'tian_shan'
        ? 'Silk Shillings'
        : 'Dawn Coins',
  currencyShort:
    initialReserve === 'glacier_basin'
      ? 'YN'
      : initialReserve === 'tian_shan'
        ? 'SS'
        : 'DC',
  coldBorePenaltyActive: initialReserve === 'glacier_basin',
  northernDebuffActive: initialReserve === 'tian_shan',
  foreignDebuffActive: false,
  activeWeaponOrigin: 'timberline',
  playerX: initialCamp.x,
  playerZ: initialCamp.z + 6.5,
  headingDeg: 0,
  windDirectionDeg: 65,
  windSpeedMs: 3.4,
  stance: 'standing',
  isSprinting: false,
  isInWater: false,
  isSwimming: false,
  isSprintSwimming: false,
  waterSpeedStatus: 'none',
  biome: initialReserve === 'glacier_basin' ? 'plains' : 'forest',
  health: 100,
  maxHealth: 100,
  healthUpgradeTier: 1,
  stamina: 100,
  maxStamina: 100,
  coins: initialCareer.coins,
  houseLevel: initialCareer.houseLevel,
  houseName:
    initialReserve === 'glacier_basin'
      ? 'Arctic Expedition Dome Tent'
      : initialReserve === 'tian_shan'
        ? 'Safari Canvas Bush Camp Tent'
        : 'Outfitter Canvas Tent',
  smallMountsCount: 0,
  smallMountsMax: 1,
  bigMountsCount: 0,
  bigMountsMax: 1,
  activeHotbarSlot: 0,
  hotbar: defSave.hotbar,
  chestItems: defSave.chestItems,
  carriedCarcasses: [],
  butcherPileCarcasses: [],
  bigCarryCount: 0,
  bigCarryMax: 1,
  smallCarryCount: 0,
  smallCarryMax: 5,
  carryUnitsUsed: 0,
  carryUnitsMax: 10,
  carryingCanoe: false,
  taxidermyOrders: [],
  placedMounts: defSave.placedMounts,
  activeWeaponCategory: 'rifle',
  activeWeaponName: 'Frontier .243 Carbine',
  hasScopeEquipped: false,
  isBinoculars: false,
  isTelescopeActive: false,
  availableZooms: [1],
  isScoped: false,
  scopeZoom: 1,
  ammoInMag: 4,
  maxMag: 4,
  isReloading: false,
  rangeDistance: null,
  rangeTargetSpecies: null,
  downwindWarning: false,
  noiseLevel: 0,
  activeAnimalCount: 180,
  harvestedCount: 0,
  nearestTrackDistance: null,
  nearestDownedDistance: null,
  contextActionLabel: null,
  secondaryActionLabel: null,
  canoeActionLabel: null,
  nearbyCampStation: null,
  nearbyOutpostId: null,
  nearbyWatchtowerId: null,
  nearbyWatchtowerName: null,
  activeWatchtowerPrompt: null,
  insideHome: false,
  homeInteractTarget: null,
  insideShop: null,
  shopInteractTarget: null,
  restedRemainingSec: 0,
  restedTier: 0,
  restedSpeedBonusPct: 0,
  restedSwayReductionPct: 0,
  unclaimedEstateCoins: 0,
  bankedEstateDays: 0,
  dailyEstateRate: 0,
  canSleep: false,
  isSleeping: false,
  sleepProgress: 0,
  canHarvest: false,
  harvestTargetId: null,
  activeVehicleId: null,
  activeVehicleName: null,
  activeVehicleSpeedKmh: 0,
  activeVehicleCargo: [],
  activeVehicleCargoUnits: 0,
  activeVehicleCargoMax: 0,
  activeVehicleIsAmphibious: false,
  activeVehicleMode: null,
  activeVehicleTransforming: false,
  amphibiousShorePrompt: null,
  nearbyVehicleId: null,
  nearbyVehicleName: null,
  nearbyVehicleCargo: [],
  nearbyVehicleCargoUnits: 0,
  nearbyVehicleCargoMax: 0,
  nearbyVehicleHasCanoe: false,
  motorBoatRented: false,
  ownedLandVehicles: defSave.ownedLandVehicles,
  unlockedCalls: defSave.unlockedCalls,
  activeCallType: defSave.unlockedCalls[0] ?? null,
  callCooldown: 0,
  traderOffers: [],
  traderRefreshSec: 180,
  contractsRefreshSec: 300,
  discoveredOutposts: defSave.discoveredOutposts,
  discoveredWatchtowers: defSave.reserveBuckets?.[initialReserve]?.discoveredWatchtowers ?? [],
  thunderheadUnlocked: defSave.thunderheadUnlocked ?? false,
  reserveBalances: {
    timberline: defSave.reserveBuckets?.timberline?.coins ?? defSave.coins,
    glacier_basin: defSave.reserveBuckets?.glacier_basin?.coins ?? 0,
    tian_shan: defSave.reserveBuckets?.tian_shan?.coins ?? 0,
    thunderhead_peaks: defSave.reserveBuckets?.thunderhead_peaks?.coins ?? 0,
  },
  reserveHouseLevels: {
    timberline: defSave.reserveBuckets?.timberline?.houseLevel ?? defSave.houseLevel,
    glacier_basin: defSave.reserveBuckets?.glacier_basin?.houseLevel ?? 1,
    tian_shan: defSave.reserveBuckets?.tian_shan?.houseLevel ?? 1,
    thunderhead_peaks: defSave.reserveBuckets?.thunderhead_peaks?.houseLevel ?? 1,
  },
  cycleIsDay: true,
  cycleRemainingSec: 185,
  timeOfDay: 'golden',
  isStormActive: false,
  gyroSupported: false,
  gyroActive: false,
  gamepadConnected: false,
  pointerLocked: false,
  activeInputSource: 'touch',
  lastNotice: null,
  skills: initialSkills,
  skillModifiers: computeSkillModifiers(initialSkills),
};

export default function App() {
  const mountRef = useRef<HTMLDivElement>(null);
  const engineRef = useRef<HuntingEngine | null>(null);

  const [selectedStartReserve, setSelectedStartReserve] = useState<ReserveId>(initialReserve);
  const [settings, setSettings] = useState<ControlSettings>(() => loadControlSettings());
  const [timeOfDay, setTimeOfDay] = useState<TimeOfDay>(() => loadTimeOfDay());
  const [trophies, setTrophies] = useState<TrophyEntry[]>(() => loadTrophies(initialReserve));
  const [saveFiles, setSaveFiles] = useState<SavedGameFile[]>(() => loadSaveFiles());
  const [cloudUser, setCloudUser] = useState<User | null>(null);
  const [cloudSyncStatus, setCloudSyncStatus] = useState<
    'signed_out' | 'syncing' | 'synced' | 'error'
  >('signed_out');
  const [cloudSaveIds, setCloudSaveIds] = useState<string[]>([]);
  const [telemetry, setTelemetry] = useState<HudTelemetry>(INITIAL_TELEMETRY);
  const [lastShot, setLastShot] = useState<ShotEvaluation | null>(null);

  const [started, setStarted] = useState(false);
  const [mapOpen, setMapOpen] = useState(false);
  const [skillsOpen, setSkillsOpen] = useState(false);
  const [mapMarkers, setMapMarkers] = useState<MapMarker[]>([]);
  const [activeReserveId, setActiveReserveId] = useState<ReserveId>(initialReserve);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [trophiesOpen, setTrophiesOpen] = useState(false);
  const [campStation, setCampStation] = useState<CampStationId | null>(null);
  const [npcStation, setNpcStation] = useState<CampStationId | null>(null);
  const [deskOpen, setDeskOpen] = useState(false);
  const [deskState, setDeskState] = useState<DeskState>(() => loadDeskState(initialReserve));
  const [homeFeatureModal, setHomeFeatureModal] = useState<HomeFeatureModalKind | null>(null);
  const [trackerSnapshot, setTrackerSnapshot] = useState<WildlifeTrackerSnapshot | null>(null);
  const [contextLost, setContextLost] = useState(false);

  const deviceLayout = useDeviceLayout(settings.hudLayout ?? 'auto');

  // Auto-save interval to cloud every 60s
  useEffect(() => {
    if (!started) return;
    const interval = window.setInterval(() => {
      if (cloudUser && !isBrowserOffline() && engineRef.current) {
        const rawSnap = engineRef.current.createSaveSnapshot(trophies);
        const snap = engineRef.current.buildEnrichedExportSnapshot(rawSnap, saveFiles);
        void saveFileToCloud(cloudUser, snap).catch(() => {});
      }
    }, 60000);
    return () => window.clearInterval(interval);
  }, [started, cloudUser, trophies, saveFiles]);

  // Keep React reserve-scoped UI state aligned whenever the active reserve changes in the engine
  useEffect(() => {
    setActiveReserveId(telemetry.activeReserveId);
    setSelectedStartReserve(telemetry.activeReserveId);
    setTrophies(loadTrophies(telemetry.activeReserveId));
    setDeskState(
      engineRef.current?.getDeskState() ?? loadDeskState(telemetry.activeReserveId)
    );
  }, [telemetry.activeReserveId]);

  // Hydrate durable IndexedDB saves & subscribe to Firebase Cloud Auth
  useEffect(() => {
    let active = true;
    let currentUser: User | null = null;
    void loadSaveFilesDurable().then((durable) => {
      if (!active || durable.length === 0) return;
      setSaveFiles((prev) => {
        const merged = mergeSaveFileLists(prev, durable);
        if (engineRef.current) {
          const recTim = engineRef.current.recoverEmptyReserveFromSaves('timberline', merged);
          const recYuk = engineRef.current.recoverEmptyReserveFromSaves('glacier_basin', merged);
          const recTian = engineRef.current.recoverEmptyReserveFromSaves('tian_shan', merged);
          if (recTim || recYuk || recTian) {
            setTrophies(loadTrophies(engineRef.current.getActiveReserveId()));
            setDeskState(engineRef.current.getDeskState());
          }
        }
        return merged;
      });
    });

    const syncUserCloudSaves = async (user: User) => {
      if (!active) return;
      if (isBrowserOffline()) {
        setCloudSyncStatus('error');
        return;
      }
      setCloudSyncStatus('syncing');
      try {
        const [localNow, cloudFiles] = await Promise.all([
          loadSaveFilesDurable(),
          listCloudSaveFiles(user),
        ]);
        if (!active) return;
        const cloudIdSet = new Set(cloudFiles.map((f) => f.id));
        // Back up any local-only saves up to Firestore automatically
        const localOnly = localNow.filter((f) => !cloudIdSet.has(f.id));
        let hadUploadError = false;
        for (const lf of localOnly) {
          try {
            await saveFileToCloud(user, lf);
            cloudIdSet.add(lf.id);
          } catch {
            hadUploadError = true;
          }
        }
        const merged = persistSaveFilesDurable(mergeSaveFileLists(cloudFiles, localNow));
        if (!active) return;
        setSaveFiles(merged);
        if (engineRef.current) {
          const recTim = engineRef.current.recoverEmptyReserveFromSaves('timberline', merged);
          const recYuk = engineRef.current.recoverEmptyReserveFromSaves('glacier_basin', merged);
          const recTian = engineRef.current.recoverEmptyReserveFromSaves('tian_shan', merged);
          if (recTim || recYuk || recTian) {
            setTrophies(loadTrophies(engineRef.current.getActiveReserveId()));
            setDeskState(engineRef.current.getDeskState());
          }
        }
        setCloudSaveIds(Array.from(cloudIdSet));
        setCloudSyncStatus(hadUploadError ? 'error' : 'synced');
      } catch {
        if (active) setCloudSyncStatus('error');
      }
    };

    const unsub = subscribeToAuth((user) => {
      if (!active) return;
      currentUser = user;
      setCloudUser(user);
      if (!user) {
        setCloudSyncStatus('signed_out');
        setCloudSaveIds([]);
        return;
      }
      void syncUserCloudSaves(user);
    });

    const onOnline = () => {
      if (active && currentUser) {
        void syncUserCloudSaves(currentUser);
      }
    };
    window.addEventListener('online', onOnline);

    return () => {
      active = false;
      window.removeEventListener('online', onOnline);
      unsub();
    };
  }, []);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const engine = new HuntingEngine(
      container,
      settings,
      timeOfDay,
      {
        onTelemetry: (next) => setTelemetry(next),
        onShotResult: (shot) => {
          setLastShot(shot);
          window.setTimeout(() => {
            setLastShot((prev) => (prev?.id === shot.id ? null : prev));
          }, 4200);
        },
        onHarvest: (trophy) => {
          const rid = engineRef.current?.getActiveReserveId() ?? initialReserve;
          setTrophies(saveTrophy(trophy, rid));
        },
        onOpenStation: (station) => setCampStation(station),
        onOpenNpcDialogue: (station) => setNpcStation(station),
        onOpenDesk: () => {
          if (engineRef.current) setDeskState(engineRef.current.getDeskState());
          setDeskOpen(true);
        },
        onDeskStateChange: (next) => setDeskState(next),
        onOpenHomeFeature: (kind) => {
          if (kind === 'tracker' && engineRef.current) {
            setTrackerSnapshot(engineRef.current.getWildlifeTrackerSnapshot());
          }
          setHomeFeatureModal(kind);
        },
        onContextLost: (lost) => setContextLost(lost),
      },
      selectedStartReserve
    );

    engineRef.current = engine;
    return () => {
      engine.dispose();
      engineRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const toggleMap = useCallback(() => {
    setMapOpen((prev) => {
      const next = !prev;
      if (next && engineRef.current) {
        setMapMarkers(engineRef.current.getMapMarkers());
      }
      return next;
    });
  }, []);

  const toggleSkills = useCallback(() => {
    setSkillsOpen((prev) => !prev);
  }, []);

  useEffect(() => {
    const anyModalOpen =
      mapOpen ||
      skillsOpen ||
      settingsOpen ||
      trophiesOpen ||
      campStation !== null ||
      npcStation !== null ||
      deskOpen ||
      homeFeatureModal !== null;
    engineRef.current?.setPaused(!started || anyModalOpen);
    engineRef.current?.setKeepTimersAlive(
      started &&
        (campStation !== null ||
          npcStation !== null ||
          deskOpen ||
          skillsOpen ||
          homeFeatureModal !== null)
    );
  }, [
    started,
    mapOpen,
    skillsOpen,
    settingsOpen,
    trophiesOpen,
    campStation,
    npcStation,
    deskOpen,
    homeFeatureModal,
  ]);

  // Global 'M' key toggles Reserve Map, 'K' toggles Skills Tree, and 'Escape' closes active modals
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (!started) return;
      if (e.code === 'Escape') {
        if (settingsOpen) {
          e.preventDefault();
          e.stopPropagation();
          setSettingsOpen(false);
          return;
        }
        if (trophiesOpen) {
          e.preventDefault();
          e.stopPropagation();
          setTrophiesOpen(false);
          return;
        }
        if (skillsOpen) {
          e.preventDefault();
          e.stopPropagation();
          setSkillsOpen(false);
          return;
        }
        if (campStation) {
          e.preventDefault();
          e.stopPropagation();
          setCampStation(null);
          return;
        }
        if (npcStation) {
          e.preventDefault();
          e.stopPropagation();
          setNpcStation(null);
          return;
        }
        if (deskOpen) {
          e.preventDefault();
          e.stopPropagation();
          setDeskOpen(false);
          return;
        }
        if (homeFeatureModal) {
          e.preventDefault();
          e.stopPropagation();
          setHomeFeatureModal(null);
          return;
        }
        if (mapOpen) {
          e.preventDefault();
          e.stopPropagation();
          setMapOpen(false);
          return;
        }
      }
      if (
        settings.scheme === 'touch' ||
        settingsOpen ||
        trophiesOpen ||
        campStation ||
        npcStation ||
        deskOpen ||
        homeFeatureModal
      ) {
        return;
      }
      const target = e.target as HTMLElement | null;
      const isEditingText =
        Boolean(target) &&
        (target!.tagName === 'INPUT' ||
          target!.tagName === 'TEXTAREA' ||
          target!.tagName === 'SELECT' ||
          target!.isContentEditable);
      if (isEditingText) return;

      // Support Cmd+K (Mac) or Ctrl+K (Windows) to toggle Skills quickly
      if ((e.metaKey || e.ctrlKey) && e.code === 'KeyK' && !mapOpen && !deskOpen && !campStation && !npcStation) {
        e.preventDefault();
        e.stopPropagation();
        toggleSkills();
        return;
      }
      // Never intercept browser shortcuts like Cmd+R/W/C (Mac) or Ctrl+R/W/C (Windows)
      if (e.metaKey || e.ctrlKey || e.altKey) return;

      if (e.code === 'KeyK' && !mapOpen) {
        e.preventDefault();
        e.stopPropagation();
        if (document.activeElement instanceof HTMLElement) {
          document.activeElement.blur();
        }
        engineRef.current?.input.markKeyboardActive();
        toggleSkills();
        return;
      }
      if (e.code === 'KeyM' && !skillsOpen) {
        e.preventDefault();
        e.stopPropagation();
        if (document.activeElement instanceof HTMLElement) {
          document.activeElement.blur();
        }
        engineRef.current?.input.markKeyboardActive();
        toggleMap();
        return;
      }
      if (e.code === 'KeyT' && !e.repeat && !mapOpen && !skillsOpen) {
        const res = engineRef.current?.toggleActiveVehicleTransform();
        if (res?.ok) {
          e.preventDefault();
          e.stopPropagation();
          engineRef.current?.input.markKeyboardActive();
        }
      }
    };
    window.addEventListener('keydown', onKeyDown, { capture: true });
    return () => window.removeEventListener('keydown', onKeyDown, { capture: true });
  }, [
    started,
    settingsOpen,
    trophiesOpen,
    mapOpen,
    skillsOpen,
    campStation,
    npcStation,
    deskOpen,
    homeFeatureModal,
    settings.scheme,
    toggleMap,
    toggleSkills,
  ]);

  const handleUpdateSettings = useCallback((next: ControlSettings) => {
    setSettings(next);
    saveControlSettings(next);
    engineRef.current?.updateControlSettings(next);
  }, []);

  const handleChangeScheme = useCallback(
    (scheme: ControlScheme) => {
      handleUpdateSettings({ ...settings, scheme });
      engineRef.current?.setNotice(
        scheme === 'touch'
          ? 'Controls: Touch Only (Left Stick + Finger-Drag Look)'
          : scheme === 'motion_pad'
            ? 'Controls: Keyboard (WASD + Arrows or Finger-Drag Look + Enter Shoot)'
            : 'Controls: Both (Mouse Lock + Keyboard + Finger-Drag Look)',
        3.0
      );
    },
    [settings, handleUpdateSettings]
  );

  const handleToggleGraphicsQuick = useCallback(() => {
    const nextQuality =
      settings.graphicsQuality === 'ultra_smooth' ? 'balanced' : 'ultra_smooth';
    handleUpdateSettings({ ...settings, graphicsQuality: nextQuality });
    engineRef.current?.setNotice(
      nextQuality === 'ultra_smooth'
        ? 'Graphics: Ultra Smooth (Max FPS · Light Shadows & Fast Scale)'
        : 'Graphics: Balanced (Crisp Shadows & Extended View)',
      2.6
    );
  }, [settings, handleUpdateSettings]);

  const handleSaveGame = useCallback(() => {
    if (!engineRef.current) return;
    const rawSnap = engineRef.current.createSaveSnapshot(trophies);
    const snap = engineRef.current.buildEnrichedExportSnapshot(rawSnap, saveFiles);
    const updated = addSaveFile(snap, saveFiles);
    setSaveFiles(updated);
    if (cloudUser) {
      if (isBrowserOffline()) {
        setCloudSyncStatus('error');
        engineRef.current.setNotice('Saved locally (offline — will sync online)', 3.2);
        return;
      }
      setCloudSyncStatus('syncing');
      void saveFileToCloud(cloudUser, snap)
        .then(() => {
          setCloudSaveIds((prev) => Array.from(new Set([snap.id, ...prev])));
          setCloudSyncStatus('synced');
          engineRef.current?.setNotice('Progress saved locally & synced to free Cloud!', 3.4);
        })
        .catch(() => {
          setCloudSyncStatus('error');
          engineRef.current?.setNotice('Saved locally (cloud sync retry later)', 3.2);
        });
    } else {
      engineRef.current.setNotice('Progress & snapshot saved to local file!', 3.2);
    }
  }, [trophies, saveFiles, cloudUser]);

  const handleSaveAndDownloadFullBackup = useCallback(() => {
    if (!engineRef.current) return;
    const rawSnap = engineRef.current.createSaveSnapshot(trophies);
    const fullSnap = engineRef.current.buildEnrichedExportSnapshot(rawSnap, saveFiles);
    const updated = addSaveFile(fullSnap, saveFiles);
    setSaveFiles(updated);
    exportSaveFileDownload(fullSnap);
    if (cloudUser && !isBrowserOffline()) {
      setCloudSyncStatus('syncing');
      void saveFileToCloud(cloudUser, fullSnap)
        .then(() => {
          setCloudSaveIds((prev) => Array.from(new Set([fullSnap.id, ...prev])));
          setCloudSyncStatus('synced');
        })
        .catch(() => {
          setCloudSyncStatus('error');
        });
    }
    engineRef.current.setNotice('Saved & downloaded full multi-reserve .json backup!', 3.4);
  }, [trophies, saveFiles, cloudUser]);

  const handleCompleteRestart = useCallback(() => {
    if (!engineRef.current) return;
    engineRef.current.completeRestart();
    setTrophies([]);
    setTimeOfDay('golden');
    setLastShot(null);
    setCampStation(null);
    setNpcStation(null);
    setDeskOpen(false);
    setHomeFeatureModal(null);
    setMapOpen(false);
  }, []);

  const handleLoadSaveFile = useCallback(
    (file: SavedGameFile) => {
      if (!engineRef.current) return;
      const restoredTrophies = engineRef.current.loadFromSaveFile(file, saveFiles);
      const targetRes: ReserveId =
        file.reserveId === 'glacier_basin'
          ? 'glacier_basin'
          : file.reserveId === 'tian_shan'
            ? 'tian_shan'
            : 'timberline';
      setActiveReserveId(targetRes);
      setSelectedStartReserve(targetRes);
      setTrophies(restoredTrophies);
      setTimeOfDay(file.timeOfDay);
      setLastShot(null);
      setCampStation(null);
      setNpcStation(null);
      setDeskOpen(false);
      setHomeFeatureModal(null);
      setMapOpen(false);
    },
    [saveFiles]
  );

  const handleDeleteSaveFile = useCallback(
    (id: string) => {
      setSaveFiles((prev) => deleteSaveFile(id, prev));
      if (cloudUser) {
        if (isBrowserOffline()) {
          setCloudSyncStatus('error');
          return;
        }
        setCloudSyncStatus('syncing');
        void deleteCloudSaveFile(cloudUser, id)
          .then(() => {
            setCloudSaveIds((prev) => prev.filter((x) => x !== id));
            setCloudSyncStatus('synced');
          })
          .catch(() => {
            setCloudSyncStatus('error');
          });
      }
    },
    [cloudUser]
  );

  const handleExportSaveFile = useCallback(
    (file: SavedGameFile) => {
      const enriched = engineRef.current?.buildEnrichedExportSnapshot(file, saveFiles) ?? file;
      exportSaveFileDownload(enriched);
      engineRef.current?.setNotice('Downloaded full multi-reserve .json save file!', 3.0);
    },
    [saveFiles]
  );

  const handleImportSaveFile = useCallback(
    (rawJson: string): SavedGameFile | null => {
      const parsed = parseImportedSaveFile(rawJson);
      if (!parsed) {
        engineRef.current?.setNotice('Invalid save file format', 3.0);
        return null;
      }
      const enriched = engineRef.current?.buildEnrichedExportSnapshot(parsed, saveFiles) ?? parsed;
      const nextList = addSaveFile(enriched, saveFiles);
      setSaveFiles(nextList);
      if (engineRef.current) {
        const recTim = engineRef.current.recoverEmptyReserveFromSaves('timberline', nextList);
        const recYuk = engineRef.current.recoverEmptyReserveFromSaves('glacier_basin', nextList);
        const recTian = engineRef.current.recoverEmptyReserveFromSaves('tian_shan', nextList);
        if (recTim || recYuk || recTian) {
          setTrophies(loadTrophies(engineRef.current.getActiveReserveId()));
          setDeskState(engineRef.current.getDeskState());
        }
      }
      if (cloudUser) {
        if (isBrowserOffline()) {
          setCloudSyncStatus('error');
        } else {
          void saveFileToCloud(cloudUser, enriched)
            .then(() => {
              setCloudSaveIds((prev) => Array.from(new Set([enriched.id, ...prev])));
              setCloudSyncStatus('synced');
            })
            .catch(() => {
              setCloudSyncStatus('error');
            });
        }
      }
      engineRef.current?.setNotice('Imported expedition save file — tap Yes, Load File to resume!', 3.4);
      return enriched;
    },
    [cloudUser, saveFiles]
  );

  const handleSignInCloud = useCallback(async () => {
    if (isBrowserOffline()) {
      setCloudSyncStatus('error');
      engineRef.current?.setNotice('You are offline — local saves still work!', 3.0);
      return;
    }
    try {
      setCloudSyncStatus('syncing');
      await signInCloudAccount();
    } catch {
      setCloudSyncStatus('error');
    }
  }, []);

  const handleSignOutCloud = useCallback(async () => {
    await signOutCloudAccount();
  }, []);

  const handleChangeTimeOfDay = useCallback((tod: TimeOfDay) => {
    setTimeOfDay(tod);
    saveTimeOfDay(tod);
    engineRef.current?.setTimeOfDay(tod);
  }, []);

  const handleStart = useCallback(async () => {
    setStarted(true);
    engineRef.current?.audio.unlock();
    if (settings.scheme !== 'touch') {
      await engineRef.current?.input.requestGyroPermission();
    }
  }, [settings.scheme]);

  const handleEnableGyro = useCallback(async () => {
    const ok = await engineRef.current?.input.requestGyroPermission();
    engineRef.current?.setNotice(
      ok ? 'Gyroscope motion aiming activated' : 'Using finger drag & keyboard (gyro unavailable)',
      2.6
    );
  }, []);

  const handleSelectZoom = useCallback((zoom: ScopeZoom | null) => {
    engineRef.current?.setScopeZoom(zoom);
  }, []);

  const sleepOverlayOpacity = telemetry.isSleeping
    ? telemetry.sleepProgress < 0.2
      ? 0
      : telemetry.sleepProgress < 0.45
        ? ((telemetry.sleepProgress - 0.2) / 0.25) * 0.78
        : telemetry.sleepProgress < 0.65
          ? 0.78
          : telemetry.sleepProgress < 0.85
            ? (1 - (telemetry.sleepProgress - 0.65) / 0.2) * 0.78
            : 0
    : 0;

  return (
    <div className="relative h-[100dvh] w-screen overflow-hidden bg-[#0D1410]">
      <div ref={mountRef} className="absolute inset-0 h-full w-full" />

      {telemetry.isSleeping && (
        <div
          className="pointer-events-none fixed inset-0 z-30 flex items-center justify-center transition-opacity duration-150"
          style={{ backgroundColor: `rgba(6, 9, 8, ${sleepOverlayOpacity.toFixed(3)})` }}
        >
          <div className="rounded-xl border border-[#D49B35]/35 bg-[#0D1410]/85 px-5 py-2.5 text-center shadow-2xl">
            <div className="font-display text-base font-semibold text-[#F2EFE9]">
              {telemetry.sleepProgress < 0.52 ? 'Resting on Bed Until Dawn...' : 'Dawn Breaks — Getting Up...'}
            </div>
          </div>
        </div>
      )}

      <OfflineIndicator deviceLayout={deviceLayout} />

      {contextLost && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#0D1410]/95 p-6 text-center">
          <div className="max-w-sm rounded-2xl border border-white/15 bg-[#121C16] p-6">
            <h2 className="font-display text-2xl font-semibold">Graphics Context Paused</h2>
            <p className="mt-2 text-sm text-[#9BB09F]">
              Restoring WebGL wilderness viewport...
            </p>
          </div>
        </div>
      )}

      {started && (
        <>
          <ScopeReticle
            telemetry={telemetry}
            deviceLayout={deviceLayout}
            onSelectZoom={handleSelectZoom}
          />

          <TopCompassHud
            telemetry={telemetry}
            scheme={settings.scheme}
            graphicsQuality={settings.graphicsQuality ?? 'balanced'}
            trophyCount={trophies.length}
            deviceLayout={deviceLayout}
            onChangeScheme={handleChangeScheme}
            onToggleGraphicsQuick={handleToggleGraphicsQuick}
            onOpenMap={toggleMap}
            onOpenSkills={toggleSkills}
            onOpenSettings={() => setSettingsOpen(true)}
            onOpenTrophies={() => setTrophiesOpen(true)}
          />

          {lastShot && (
            <div
              className={`pointer-events-none fixed z-20 rounded-xl border bg-[#0D1410]/90 shadow-xl ${
                lastShot.vitalBlocked ? 'border-[#C84B31]/70' : 'border-[#D49B35]/50'
              } ${
                deviceLayout.isPhone
                  ? `${deviceLayout.isPhonePortrait && settings.swapHands ? 'left-2' : 'right-2'} top-[max(48px,calc(env(safe-area-inset-top)+42px))] px-2.5 py-1.5 text-[11px]`
                  : 'right-4 top-20 px-4 py-2.5 text-xs sm:right-6'
              }`}
            >
              <div
                className={`font-display font-semibold text-[#F2EFE9] ${
                  deviceLayout.isPhone ? 'text-xs' : 'text-base'
                }`}
              >
                {lastShot.speciesName}
              </div>
              <div className="mt-0.5 flex items-center gap-1.5 font-mono-tabular text-[#D49B35]">
                {lastShot.vitalBlocked ? (
                  <span className="font-semibold uppercase text-[#E87A64]">VITALS FAILED</span>
                ) : (
                  <span className="uppercase">{lastShot.hitZone} hit</span>
                )}
                <span className="text-white/30">·</span>
                <span>{lastShot.distanceMeters}m</span>
                <span className="text-white/30">·</span>
                <span>{lastShot.score} pts</span>
              </div>
            </div>
          )}

          <HotbarHud
            telemetry={telemetry}
            scheme={settings.scheme}
            deviceLayout={deviceLayout}
            swapHands={settings.swapHands}
            onSelectSlot={(idx) => engineRef.current?.selectHotbarSlot(idx)}
            onPrimaryAction={() => engineRef.current?.triggerPrimaryContextAction()}
            onDropOrUnload={() => engineRef.current?.triggerDropOrUnload()}
            onCanoeAction={() => engineRef.current?.triggerCanoeAction()}
            onTransformVehicle={() => engineRef.current?.toggleActiveVehicleTransform()}
            onSelectCall={(sp) => engineRef.current?.setCallType(sp)}
            onExitHome={() => engineRef.current?.exitHome()}
            onExitShop={() => engineRef.current?.exitShop()}
          />

          <TouchControlsLayer
            settings={settings}
            telemetry={telemetry}
            deviceLayout={deviceLayout}
            input={engineRef.current?.input ?? null}
            onFire={() => engineRef.current?.fireWeapon()}
            onJump={() => engineRef.current?.jump()}
            onScopeToggle={() => engineRef.current?.cycleScope()}
            onCrouchToggle={() => engineRef.current?.cycleStance()}
            onCall={() => engineRef.current?.useGameCall()}
            onCycleCall={() => engineRef.current?.cycleCallType()}
            onReload={() => engineRef.current?.reloadWeapon()}
            onRecenterGyro={() => engineRef.current?.input.recenterGyro()}
            onEnableGyro={() => void handleEnableGyro()}
          />

        </>
      )}

      {!started && (
        <StartOverlay
          selectedReserveId={selectedStartReserve}
          scheme={settings.scheme}
          timeOfDay={timeOfDay}
          deviceLayout={deviceLayout}
          thunderheadUnlocked={telemetry.thunderheadUnlocked}
          reserveHouseLevels={telemetry.reserveHouseLevels}
          reserveCoins={telemetry.reserveBalances}
          onSelectReserve={(id) => {
            const res = engineRef.current?.switchReserve(id);
            if (res && !res.ok) {
              return res;
            }
            engineRef.current?.recoverEmptyReserveFromSaves(id, saveFiles);
            setSelectedStartReserve(id);
            setActiveReserveId(id);
            return { ok: true, msg: '' };
          }}
          onSelectScheme={handleChangeScheme}
          onSelectTimeOfDay={handleChangeTimeOfDay}
          onStart={() => void handleStart()}
        />
      )}

      <CampStationModal
        station={campStation}
        telemetry={telemetry}
        deviceLayout={deviceLayout}
        onSelectStation={(st) => setCampStation(st)}
        onSellCarcass={(id) => engineRef.current?.sellCarcass(id)}
        onSellAll={() => engineRef.current?.sellAllCarcasses()}
        onBuyWeapon={(specId) => engineRef.current?.buyWeapon(specId) ?? { ok: false, msg: 'Offline' }}
        onBuyScope={(specId) => engineRef.current?.buyScope(specId) ?? { ok: false, msg: 'Offline' }}
        onEquipScope={(sUid, wUid) =>
          engineRef.current?.equipScopeFromInventory(sUid, wUid) ?? { ok: false, msg: 'Offline' }
        }
        onUnequipScope={(wUid) =>
          engineRef.current?.unequipScope(wUid) ?? { ok: false, msg: 'Offline' }
        }
        onMoveScope={(fromUid, toUid) =>
          engineRef.current?.moveScopeBetweenWeapons(fromUid, toUid) ?? { ok: false, msg: 'Offline' }
        }
        onMoveHotbarToChest={(idx) => engineRef.current?.moveHotbarToChest(idx)}
        onMoveChestToHotbar={(idx) => engineRef.current?.moveChestToHotbar(idx)}
        onUpgradeHouse={() => engineRef.current?.upgradeHouse() ?? { ok: false, msg: 'Offline' }}
        onStartTaxidermy={(id) => engineRef.current?.startTaxidermy(id) ?? { ok: false, msg: 'Offline' }}
        onCollectTaxidermy={(id) => engineRef.current?.collectTaxidermyOrder(id) ?? { ok: false, msg: 'Offline' }}
        onPlaceMount={(id) => engineRef.current?.placeMountInHouse(id) ?? { ok: false, msg: 'Offline' }}
        onTakeDownMount={(id) => engineRef.current?.takeDownMount(id) ?? { ok: false, msg: 'Offline' }}
        onSleepUntilMorning={() => {
          const res = engineRef.current?.sleepUntilMorning() ?? { ok: false, msg: 'Offline' };
          if (res.ok) setCampStation(null);
          return res;
        }}
        onRentMotorBoat={() => engineRef.current?.rentMotorBoat() ?? { ok: false, msg: 'Offline' }}
        onBuyOrDeployVehicle={(specId) =>
          engineRef.current?.buyOrDeployLandVehicle(specId) ?? { ok: false, msg: 'Offline' }
        }
        onBuyTraderCall={(slotIdx, mode) =>
          engineRef.current?.buyTraderCall(slotIdx, mode) ?? { ok: false, msg: 'Offline' }
        }
        onSelectCall={(sp) => engineRef.current?.setCallType(sp)}
        onClose={() => setCampStation(null)}
      />

      <NpcDialogueModal
        station={npcStation}
        reserveId={telemetry.activeReserveId}
        deviceLayout={deviceLayout}
        onOpenService={(st) => {
          setNpcStation(null);
          setCampStation(st);
        }}
        onClose={() => setNpcStation(null)}
      />

      <WritingDeskModal
        open={deskOpen}
        reserveId={telemetry.activeReserveId}
        deskState={deskState}
        contractsRefreshSec={telemetry.contractsRefreshSec}
        coins={telemetry.coins}
        currencyLabel={telemetry.currencyLabel}
        currencyShort={telemetry.currencyShort}
        houseName={telemetry.houseName}
        skills={telemetry.skills}
        deviceLayout={deviceLayout}
        onClaimContract={(id) =>
          engineRef.current?.claimDeskContract(id) ?? { ok: false, msg: 'Engine not ready' }
        }
        onUpdateNotes={(notes: DeskNote[]) => {
          const nextState: DeskState = { ...deskState, notes };
          setDeskState(nextState);
          engineRef.current?.updateDeskState(nextState);
        }}
        onUpgradeSkill={(skillId: SkillId) =>
          engineRef.current?.upgradeSkill(skillId) ?? { ok: false, msg: 'Engine not ready' }
        }
        onResetSkills={() =>
          engineRef.current?.resetSkills() ?? { ok: false, msg: 'Engine not ready' }
        }
        onClose={() => setDeskOpen(false)}
      />

      <SkillsModal
        open={skillsOpen}
        skills={telemetry.skills}
        deviceLayout={deviceLayout}
        onUpgradeSkill={(skillId: SkillId) =>
          engineRef.current?.upgradeSkill(skillId) ?? { ok: false, msg: 'Engine not ready' }
        }
        onResetSkills={() =>
          engineRef.current?.resetSkills() ?? { ok: false, msg: 'Engine not ready' }
        }
        onClose={() => setSkillsOpen(false)}
      />

      <HomeFeatureModal
        kind={homeFeatureModal}
        telemetry={telemetry}
        wildlifeSnapshot={trackerSnapshot}
        deviceLayout={deviceLayout}
        onRefillAllAmmo={() =>
          engineRef.current?.refillAllOwnedWeaponsFree() ?? { ok: false, msg: 'Offline' }
        }
        onEquipScope={(sUid, wUid) =>
          engineRef.current?.equipScopeFromInventory(sUid, wUid) ?? { ok: false, msg: 'Offline' }
        }
        onUnequipScope={(wUid) =>
          engineRef.current?.unequipScope(wUid) ?? { ok: false, msg: 'Offline' }
        }
        onMoveScope={(fromUid, toUid) =>
          engineRef.current?.moveScopeBetweenWeapons(fromUid, toUid) ?? {
            ok: false,
            msg: 'Offline',
          }
        }
        onClaimEstateDividend={() =>
          engineRef.current?.claimEstateDividend() ?? { ok: false, msg: 'Offline' }
        }
        onRefreshTracker={() => {
          if (engineRef.current) {
            setTrackerSnapshot(engineRef.current.getWildlifeTrackerSnapshot());
          }
        }}
        onClose={() => setHomeFeatureModal(null)}
      />

      <SettingsModal
        open={settingsOpen}
        settings={settings}
        timeOfDay={timeOfDay}
        gyroSupported={telemetry.gyroSupported}
        gyroActive={telemetry.gyroActive}
        saveFiles={saveFiles}
        cloudEmail={cloudUser?.email ?? null}
        cloudSyncStatus={cloudSyncStatus}
        cloudSaveIds={cloudSaveIds}
        deviceLayout={deviceLayout}
        onUpdateSettings={handleUpdateSettings}
        onEnableGyro={() => void handleEnableGyro()}
        onRecenterGyro={() => engineRef.current?.input.recenterGyro()}
        onSaveGame={handleSaveGame}
        onSaveAndDownload={handleSaveAndDownloadFullBackup}
        onCompleteRestart={handleCompleteRestart}
        onLoadSaveFile={handleLoadSaveFile}
        onDeleteSaveFile={handleDeleteSaveFile}
        onExportSaveFile={handleExportSaveFile}
        onImportSaveFile={handleImportSaveFile}
        onSignInCloud={() => void handleSignInCloud()}
        onSignOutCloud={() => void handleSignOutCloud()}
        onClose={() => setSettingsOpen(false)}
      />

      <TrophyLogModal
        open={trophiesOpen}
        reserveName={telemetry.reserveName}
        trophies={trophies}
        deviceLayout={deviceLayout}
        onClear={() => {
          clearTrophies(telemetry.activeReserveId);
          setTrophies([]);
        }}
        onClose={() => setTrophiesOpen(false)}
      />

      <ReserveMapModal
        open={mapOpen}
        telemetry={telemetry}
        markers={mapMarkers}
        activeReserveId={activeReserveId}
        deviceLayout={deviceLayout}
        onRelocateOutpost={(x, z, name, outpostId) =>
          engineRef.current?.relocateTo(x, z, name, outpostId) ?? {
            ok: false,
            msg: 'Engine not ready',
          }
        }
        onSelectReserve={(id) => {
          engineRef.current?.recoverEmptyReserveFromSaves(id, saveFiles);
          const res = engineRef.current?.switchReserve(id);
          if (res?.ok) {
            setActiveReserveId(id);
            setSelectedStartReserve(id);
          }
          return res;
        }}
        onClose={() => setMapOpen(false)}
      />
    </div>
  );
}
