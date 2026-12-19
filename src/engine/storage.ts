import {
  AnimalSpawnDensity,
  ControlSettings,
  DeskState,
  HousePerksState,
  HunterSkillsState,
  InventoryItem,
  PlacedMount,
  ReserveBucketState,
  ReserveId,
  SavedGameFile,
  SpeciesId,
  TimeOfDay,
  TouchCustomLayout,
  TouchLayoutMode,
  TrophyEntry,
  VehicleSpecId,
} from '../types/game';
import { generateInitialContracts } from './shopNpcData';
import { createDefaultSkillsState, normalizeSkillsState } from './skills';

const SETTINGS_KEY = 'timberline_control_settings_v1';
const TOUCH_LAYOUT_KEY = 'timberline_touch_custom_layout_v2';
const TROPHIES_KEY = 'timberline_trophies_v1';
const ENV_KEY = 'timberline_env_pref_v1';
const SAVE_KEY = 'timberline_hunter_career_v2';
const SAVE_FILES_KEY = 'timberline_save_files_v1';
const DESK_KEY = 'timberline_desk_state_v1';
const PERKS_KEY = 'timberline_house_perks_v1';
const MANUAL_RESET_AT_KEY = 'timberline_manual_reset_at_v1';

function reserveScopedKey(baseKey: string, reserveId: ReserveId = 'timberline'): string {
  return reserveId === 'timberline' ? baseKey : `${baseKey}_${reserveId}`;
}

const IDB_NAME = 'timberline_reserve_storage_v1';
const IDB_STORE = 'kv';
const IDB_SAVES_KEY = 'save_files';

export interface HunterCareerSave {
  activeReserveId?: ReserveId;
  coins: number;
  houseLevel: number;
  thunderheadUnlocked?: boolean;
  hotbar: (InventoryItem | null)[];
  chestItems: InventoryItem[];
  placedMounts: PlacedMount[];
  activeHotbarSlot: number;
  unlockedCalls: SpeciesId[];
  ownedLandVehicles: VehicleSpecId[];
  discoveredOutposts: string[];
  skills?: HunterSkillsState;
  reserveBuckets?: Partial<Record<ReserveId, ReserveBucketState>>;
}

function openStorageDb(): Promise<IDBDatabase | null> {
  if (typeof indexedDB === 'undefined') return Promise.resolve(null);
  return new Promise((resolve) => {
    try {
      const req = indexedDB.open(IDB_NAME, 1);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains(IDB_STORE)) {
          db.createObjectStore(IDB_STORE);
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

async function idbGet<T>(key: string): Promise<T | null> {
  const db = await openStorageDb();
  if (!db) return null;
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(IDB_STORE, 'readonly');
      const req = tx.objectStore(IDB_STORE).get(key);
      req.onsuccess = () => resolve((req.result as T | undefined) ?? null);
      req.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

async function idbSet<T>(key: string, val: T): Promise<void> {
  const db = await openStorageDb();
  if (!db) return;
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(IDB_STORE, 'readwrite');
      tx.objectStore(IDB_STORE).put(val, key);
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
    } catch {
      resolve();
    }
  });
}

export function createDefaultReserveBucket(reserveId: ReserveId = 'timberline'): ReserveBucketState {
  return {
    coins: 0,
    houseLevel: 1,
    chestItems: [],
    placedMounts: [],
    taxidermyOrders: [],
    unlockedCalls: [],
    ownedLandVehicles: [],
    discoveredOutposts: ['base_camp'],
    deskState: defaultDeskState(reserveId),
    housePerks: defaultHousePerksState(),
    trophies: [],
    harvestedCount: 0,
  };
}

export function cloneReserveBucket(b: ReserveBucketState): ReserveBucketState {
  return {
    coins: b.coins,
    houseLevel: b.houseLevel,
    chestItems: (b.chestItems ?? []).map((c) => ({ ...c })),
    placedMounts: (b.placedMounts ?? []).map((m) => ({ ...m })),
    taxidermyOrders: (b.taxidermyOrders ?? []).map((o) => ({
      ...o,
      carcass: { ...o.carcass },
    })),
    unlockedCalls: [...(b.unlockedCalls ?? [])],
    ownedLandVehicles: [...(b.ownedLandVehicles ?? [])],
    discoveredOutposts: [...(b.discoveredOutposts ?? ['base_camp'])],
    deskState: {
      contracts: (b.deskState?.contracts ?? []).map((c) => ({ ...c })),
      notes: (b.deskState?.notes ?? []).map((n) => ({ ...n })),
      contractsCompletedTotal: b.deskState?.contractsCompletedTotal ?? 0,
      contractsRefreshSec: b.deskState?.contractsRefreshSec,
    },
    housePerks: { ...(b.housePerks ?? defaultHousePerksState()) },
    trophies: (b.trophies ?? []).map((t) => ({ ...t })),
    harvestedCount: b.harvestedCount ?? 0,
  };
}

export function isReserveBucketEmpty(b?: Partial<ReserveBucketState> | null): boolean {
  if (!b) return true;
  return (
    (b.coins ?? 0) <= 0 &&
    (b.houseLevel ?? 1) <= 1 &&
    (b.chestItems?.length ?? 0) === 0 &&
    (b.placedMounts?.length ?? 0) === 0 &&
    (b.taxidermyOrders?.length ?? 0) === 0 &&
    (b.unlockedCalls?.length ?? 0) === 0 &&
    (b.ownedLandVehicles?.length ?? 0) === 0 &&
    (b.harvestedCount ?? 0) === 0 &&
    (b.trophies?.length ?? 0) === 0 &&
    (b.discoveredOutposts?.filter((id) => id !== 'base_camp').length ?? 0) === 0
  );
}

export function getLastManualResetAt(): number {
  try {
    const raw = localStorage.getItem(MANUAL_RESET_AT_KEY);
    const parsed = raw ? Number(raw) : 0;
    return Number.isFinite(parsed) ? parsed : 0;
  } catch {
    return 0;
  }
}

export function defaultCareerSave(): HunterCareerSave {
  const timberlineBucket = createDefaultReserveBucket('timberline');
  const yukonBucket = createDefaultReserveBucket('glacier_basin');
  const tianShanBucket = createDefaultReserveBucket('tian_shan');
  const thunderheadBucket = createDefaultReserveBucket('thunderhead_peaks');
  return {
    activeReserveId: 'timberline',
    coins: timberlineBucket.coins,
    houseLevel: timberlineBucket.houseLevel,
    thunderheadUnlocked: false,
    hotbar: [
      {
        uid: 'starter_rifle_1',
        kind: 'weapon',
        specId: 'rifle_starter',
        name: 'Frontier .243 Carbine',
        category: 'rifle',
        attachedScopeId: null,
        reserveOrigin: 'timberline',
      },
      null,
      null,
      null,
      null,
      null,
    ],
    chestItems: [],
    placedMounts: [],
    activeHotbarSlot: 0,
    unlockedCalls: [],
    ownedLandVehicles: [],
    discoveredOutposts: ['base_camp'],
    skills: createDefaultSkillsState(),
    reserveBuckets: {
      timberline: timberlineBucket,
      glacier_basin: yukonBucket,
      tian_shan: tianShanBucket,
      thunderhead_peaks: thunderheadBucket,
    },
  };
}

export function loadCareerSave(): HunterCareerSave {
  try {
    const raw =
      localStorage.getItem(SAVE_KEY) || localStorage.getItem('timberline_hunter_career_v1');
    if (!raw) return defaultCareerSave();
    const parsed = JSON.parse(raw) as Partial<HunterCareerSave>;
    const def = defaultCareerSave();
    const activeReserveId: ReserveId =
      parsed.activeReserveId === 'glacier_basin'
        ? 'glacier_basin'
        : parsed.activeReserveId === 'tian_shan'
          ? 'tian_shan'
          : 'timberline';
    const discovered = Array.isArray(parsed.discoveredOutposts)
      ? Array.from(new Set(['base_camp', ...parsed.discoveredOutposts]))
      : ['base_camp'];

    const existingTimberline = parsed.reserveBuckets?.timberline;
    const timberlineBucket: ReserveBucketState = existingTimberline
      ? {
          ...createDefaultReserveBucket('timberline'),
          ...existingTimberline,
          discoveredOutposts: Array.from(
            new Set(['base_camp', ...(existingTimberline.discoveredOutposts ?? [])])
          ),
        }
      : {
          ...createDefaultReserveBucket('timberline'),
          coins: typeof parsed.coins === 'number' ? parsed.coins : def.coins,
          houseLevel:
            typeof parsed.houseLevel === 'number'
              ? Math.max(1, Math.min(4, parsed.houseLevel))
              : 1,
          chestItems: Array.isArray(parsed.chestItems) ? parsed.chestItems.slice(0, 12) : [],
          placedMounts: Array.isArray(parsed.placedMounts) ? parsed.placedMounts : [],
          unlockedCalls: Array.isArray(parsed.unlockedCalls) ? parsed.unlockedCalls : [],
          ownedLandVehicles: Array.isArray(parsed.ownedLandVehicles)
            ? parsed.ownedLandVehicles
            : [],
          discoveredOutposts: discovered,
        };

    const existingYukon = parsed.reserveBuckets?.glacier_basin;
    const yukonBucket: ReserveBucketState = existingYukon
      ? {
          ...createDefaultReserveBucket('glacier_basin'),
          ...existingYukon,
          discoveredOutposts: Array.from(
            new Set(['base_camp', ...(existingYukon.discoveredOutposts ?? [])])
          ),
        }
      : createDefaultReserveBucket('glacier_basin');

    const existingTianShan = parsed.reserveBuckets?.tian_shan;
    const tianShanBucket: ReserveBucketState = existingTianShan
      ? {
          ...createDefaultReserveBucket('tian_shan'),
          ...existingTianShan,
          discoveredOutposts: Array.from(
            new Set(['base_camp', ...(existingTianShan.discoveredOutposts ?? [])])
          ),
        }
      : createDefaultReserveBucket('tian_shan');

    const activeBucket =
      activeReserveId === 'tian_shan'
        ? tianShanBucket
        : activeReserveId === 'glacier_basin'
          ? yukonBucket
          : timberlineBucket;

    return {
      activeReserveId,
      coins: activeBucket.coins,
      houseLevel: activeBucket.houseLevel,
      hotbar:
        Array.isArray(parsed.hotbar) && parsed.hotbar.length === 6 ? parsed.hotbar : def.hotbar,
      chestItems: activeBucket.chestItems,
      placedMounts: activeBucket.placedMounts,
      activeHotbarSlot:
        typeof parsed.activeHotbarSlot === 'number' ? parsed.activeHotbarSlot : 0,
      unlockedCalls: activeBucket.unlockedCalls,
      ownedLandVehicles: activeBucket.ownedLandVehicles,
      discoveredOutposts: activeBucket.discoveredOutposts,
      skills: normalizeSkillsState(parsed.skills, activeBucket.harvestedCount ?? 0),
      reserveBuckets: {
        timberline: timberlineBucket,
        glacier_basin: yukonBucket,
        tian_shan: tianShanBucket,
      },
    };
  } catch {
    return defaultCareerSave();
  }
}

export function saveCareerState(state: HunterCareerSave): void {
  try {
    localStorage.setItem(SAVE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota errors
  }
}

export function resetActiveCareerStorage(targetReserveId: ReserveId = 'timberline'): HunterCareerSave {
  const def = defaultCareerSave();
  def.activeReserveId = targetReserveId;
  try {
    localStorage.setItem(SAVE_KEY, JSON.stringify(def));
    localStorage.removeItem(TROPHIES_KEY);
    localStorage.removeItem(reserveScopedKey(TROPHIES_KEY, 'glacier_basin'));
    localStorage.removeItem(reserveScopedKey(TROPHIES_KEY, 'tian_shan'));
    localStorage.removeItem(DESK_KEY);
    localStorage.removeItem(reserveScopedKey(DESK_KEY, 'glacier_basin'));
    localStorage.removeItem(reserveScopedKey(DESK_KEY, 'tian_shan'));
    localStorage.removeItem(PERKS_KEY);
    localStorage.removeItem(reserveScopedKey(PERKS_KEY, 'glacier_basin'));
    localStorage.removeItem(reserveScopedKey(PERKS_KEY, 'tian_shan'));
    localStorage.setItem(ENV_KEY, 'golden');
    localStorage.setItem(MANUAL_RESET_AT_KEY, String(Date.now()));
  } catch {
    // Ignore storage quota errors
  }
  return def;
}

export function mergeSaveFileLists(
  primary: SavedGameFile[],
  secondary: SavedGameFile[]
): SavedGameFile[] {
  const map = new Map<string, SavedGameFile>();
  for (const f of [...secondary, ...primary]) {
    if (!f || !f.id) continue;
    const prev = map.get(f.id);
    if (!prev || f.savedAt >= prev.savedAt) {
      map.set(f.id, {
        ...f,
        screenshotDataUrl: f.screenshotDataUrl ?? prev?.screenshotDataUrl ?? null,
      });
    }
  }
  return Array.from(map.values())
    .sort((a, b) => b.savedAt - a.savedAt)
    .slice(0, 20);
}

function mirrorSaveFilesToLocalStorage(files: SavedGameFile[]): void {
  try {
    localStorage.setItem(SAVE_FILES_KEY, JSON.stringify(files));
  } catch {
    // Strip oldest thumbnails if localStorage quota is tight; IndexedDB retains full photos
    const slim = files.map((entry, idx) =>
      idx > 2 ? { ...entry, screenshotDataUrl: null } : entry
    );
    try {
      localStorage.setItem(SAVE_FILES_KEY, JSON.stringify(slim));
    } catch {
      // Last-resort metadata-only mirror in localStorage
      const noShots = files.map((entry) => ({ ...entry, screenshotDataUrl: null }));
      try {
        localStorage.setItem(SAVE_FILES_KEY, JSON.stringify(noShots));
      } catch {
        // Ignore if private mode disables localStorage
      }
    }
  }
}

export function loadSaveFiles(): SavedGameFile[] {
  try {
    const raw = localStorage.getItem(SAVE_FILES_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return (parsed as SavedGameFile[]).sort((a, b) => b.savedAt - a.savedAt);
  } catch {
    return [];
  }
}

export async function loadSaveFilesDurable(): Promise<SavedGameFile[]> {
  const lsFiles = loadSaveFiles();
  const idbFiles = (await idbGet<SavedGameFile[]>(IDB_SAVES_KEY)) ?? [];
  const merged = mergeSaveFileLists(idbFiles, lsFiles);
  if (merged.length > 0) {
    void idbSet(IDB_SAVES_KEY, merged);
    mirrorSaveFilesToLocalStorage(merged);
  }
  return merged;
}

export function persistSaveFilesDurable(files: SavedGameFile[]): SavedGameFile[] {
  const sorted = [...files].sort((a, b) => b.savedAt - a.savedAt).slice(0, 20);
  void idbSet(IDB_SAVES_KEY, sorted);
  mirrorSaveFilesToLocalStorage(sorted);
  return sorted;
}

export function addSaveFile(file: SavedGameFile, currentList?: SavedGameFile[]): SavedGameFile[] {
  const existing = currentList ?? loadSaveFiles();
  const next = mergeSaveFileLists([file], existing);
  return persistSaveFilesDurable(next);
}

export function deleteSaveFile(id: string, currentList?: SavedGameFile[]): SavedGameFile[] {
  const existing = currentList ?? loadSaveFiles();
  const next = existing.filter((f) => f.id !== id);
  return persistSaveFilesDurable(next);
}

function normalizeImportedSaveObject(raw: Partial<SavedGameFile>): SavedGameFile | null {
  if (
    !raw ||
    typeof raw.id !== 'string' ||
    typeof raw.savedAt !== 'number' ||
    !raw.career ||
    typeof raw.playerX !== 'number' ||
    typeof raw.playerZ !== 'number'
  ) {
    return null;
  }

  const reserveId: ReserveId =
    raw.reserveId === 'glacier_basin'
      ? 'glacier_basin'
      : raw.reserveId === 'tian_shan'
        ? 'tian_shan'
        : 'timberline';
  const houseLevel = Math.max(
    1,
    Math.min(4, raw.career.houseLevel ?? raw.houseLevel ?? 1)
  );
  const coins = typeof raw.career.coins === 'number' ? raw.career.coins : (raw.coins ?? 0);
  const chestItems = Array.isArray(raw.career.chestItems) ? raw.career.chestItems : [];
  const placedMounts = Array.isArray(raw.career.placedMounts) ? raw.career.placedMounts : [];
  const unlockedCalls = Array.isArray(raw.career.unlockedCalls) ? raw.career.unlockedCalls : [];
  const ownedLandVehicles = Array.isArray(raw.career.ownedLandVehicles)
    ? raw.career.ownedLandVehicles
    : [];
  const discoveredOutposts = Array.isArray(raw.career.discoveredOutposts) && raw.career.discoveredOutposts.length > 0
    ? Array.from(new Set(['base_camp', ...raw.career.discoveredOutposts]))
    : ['base_camp'];
  const trophies = Array.isArray(raw.trophies) ? raw.trophies : [];
  const taxidermyOrders = Array.isArray(raw.taxidermyOrders) ? raw.taxidermyOrders : [];

  const normBucket = (resId: 'timberline' | 'glacier_basin' | 'tian_shan'): ReserveBucketState => {
    const def = createDefaultReserveBucket(resId);
    const b = raw.reserveBuckets?.[resId];
    if (b) {
      const bHouse = Math.max(
        1,
        Math.min(4, b.houseLevel ?? (resId === reserveId ? houseLevel : 1))
      );
      return cloneReserveBucket({
        ...def,
        ...b,
        coins: typeof b.coins === 'number' ? b.coins : (resId === reserveId ? coins : def.coins),
        houseLevel: bHouse,
        chestItems: Array.isArray(b.chestItems)
          ? b.chestItems
          : (resId === reserveId ? chestItems : []),
        placedMounts: Array.isArray(b.placedMounts)
          ? b.placedMounts
          : (resId === reserveId ? placedMounts : []),
        taxidermyOrders: Array.isArray(b.taxidermyOrders)
          ? b.taxidermyOrders
          : (resId === reserveId ? taxidermyOrders : []),
        unlockedCalls: Array.isArray(b.unlockedCalls)
          ? b.unlockedCalls
          : (resId === reserveId ? unlockedCalls : []),
        ownedLandVehicles: Array.isArray(b.ownedLandVehicles)
          ? b.ownedLandVehicles
          : (resId === reserveId ? ownedLandVehicles : []),
        discoveredOutposts:
          Array.isArray(b.discoveredOutposts) && b.discoveredOutposts.length > 0
            ? Array.from(new Set(['base_camp', ...b.discoveredOutposts]))
            : resId === reserveId
              ? discoveredOutposts
              : ['base_camp'],
        trophies: Array.isArray(b.trophies)
          ? b.trophies
          : (resId === reserveId ? trophies : []),
        harvestedCount:
          typeof b.harvestedCount === 'number'
            ? b.harvestedCount
            : (resId === reserveId ? (raw.harvestedCount ?? 0) : 0),
      });
    }
    if (resId === reserveId) {
      return cloneReserveBucket({
        ...def,
        coins,
        houseLevel,
        chestItems,
        placedMounts,
        taxidermyOrders,
        unlockedCalls,
        ownedLandVehicles,
        discoveredOutposts,
        trophies,
        harvestedCount: raw.harvestedCount ?? 0,
      });
    }
    return def;
  };

  const timberlineBucket = normBucket('timberline');
  const yukonBucket = normBucket('glacier_basin');
  const tianShanBucket = normBucket('tian_shan');
  const activeBucket =
    reserveId === 'tian_shan'
      ? tianShanBucket
      : reserveId === 'glacier_basin'
        ? yukonBucket
        : timberlineBucket;

  return {
    ...(raw as SavedGameFile),
    reserveId,
    coins: activeBucket.coins,
    houseLevel: activeBucket.houseLevel,
    career: {
      ...raw.career,
      coins: activeBucket.coins,
      houseLevel: activeBucket.houseLevel,
      hotbar:
        Array.isArray(raw.career.hotbar) && raw.career.hotbar.length === 6
          ? raw.career.hotbar
          : defaultCareerSave().hotbar,
      chestItems: activeBucket.chestItems,
      placedMounts: activeBucket.placedMounts,
      unlockedCalls: activeBucket.unlockedCalls,
      ownedLandVehicles: activeBucket.ownedLandVehicles,
      discoveredOutposts: activeBucket.discoveredOutposts,
      skills: normalizeSkillsState(
        raw.skills ?? raw.career.skills,
        activeBucket.harvestedCount ?? 0
      ),
    },
    skills: normalizeSkillsState(
      raw.skills ?? raw.career.skills,
      activeBucket.harvestedCount ?? 0
    ),
    trophies: activeBucket.trophies,
    reserveBuckets: {
      timberline: timberlineBucket,
      glacier_basin: yukonBucket,
      tian_shan: tianShanBucket,
    },
  };
}

export function exportSaveFileDownload(file: SavedGameFile): void {
  const normalized = normalizeImportedSaveObject(file) ?? file;
  const json = JSON.stringify(normalized, null, 2);
  const blob = new Blob([json], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  const dateStr = new Date(normalized.savedAt).toISOString().slice(0, 10);
  const resTag =
    normalized.reserveId === 'tian_shan'
      ? 'tianshan'
      : normalized.reserveId === 'glacier_basin'
        ? 'yukon'
        : 'timberline';
  const curUnit =
    normalized.reserveId === 'tian_shan'
      ? 'ss'
      : normalized.reserveId === 'glacier_basin'
        ? 'yn'
        : 'dc';
  a.href = url;
  a.download = `${resTag}-full-save-${dateStr}-${normalized.coins}${curUnit}.json`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export function parseImportedSaveFile(rawJson: string): SavedGameFile | null {
  try {
    const parsed = JSON.parse(rawJson) as
      | Partial<SavedGameFile>
      | { primary?: Partial<SavedGameFile>; saveFiles?: Partial<SavedGameFile>[] };
    if (!parsed || typeof parsed !== 'object') return null;

    if ('primary' in parsed && parsed.primary) {
      return normalizeImportedSaveObject(parsed.primary);
    }
    if ('saveFiles' in parsed && Array.isArray(parsed.saveFiles) && parsed.saveFiles[0]) {
      return normalizeImportedSaveObject(parsed.saveFiles[0]);
    }
    return normalizeImportedSaveObject(parsed as Partial<SavedGameFile>);
  } catch {
    return null;
  }
}

export function replaceAllTrophies(
  entries: TrophyEntry[],
  reserveId: ReserveId = 'timberline'
): TrophyEntry[] {
  const clean = entries.slice(0, 60);
  try {
    localStorage.setItem(reserveScopedKey(TROPHIES_KEY, reserveId), JSON.stringify(clean));
  } catch {
    // Ignore
  }
  return clean;
}

export const DEFAULT_CONTROL_SETTINGS: ControlSettings = {
  scheme: 'touch',
  aimSensitivity: 1.0,
  touchSensitivity: 1.8,
  gyroSensitivity: 1.0,
  fov: 75,
  invertY: false,
  swapHands: false,
  aimAssist: true,
  soundEnabled: true,
  graphicsQuality: 'balanced',
  autoResolutionScale: true,
  hudLayout: 'auto',
  spawnDensity: 'normal',
};

export const DEFAULT_TOUCH_LAYOUT_PORTRAIT: TouchCustomLayout = {
  joystick: { x: 18, y: 84, scale: 0.95 },
  call: { x: 15, y: 67, scale: 0.9 },
  cycleCall: { x: 33, y: 67, scale: 0.9 },
  sprint: { x: 47, y: 76, scale: 0.9 },
  crouch: { x: 47, y: 89, scale: 0.9 },
  scope: { x: 67, y: 71, scale: 0.92 },
  fire: { x: 86, y: 73, scale: 1.0 },
  jump: { x: 67, y: 88, scale: 0.92 },
  reload: { x: 86, y: 89, scale: 0.92 },
};

export const DEFAULT_TOUCH_LAYOUT_LANDSCAPE: TouchCustomLayout = {
  joystick: { x: 10, y: 73, scale: 0.92 },
  sprint: { x: 22.5, y: 63, scale: 0.88 },
  crouch: { x: 22.5, y: 76, scale: 0.88 },
  call: { x: 20, y: 90, scale: 0.88 },
  cycleCall: { x: 29.5, y: 90, scale: 0.88 },
  scope: { x: 76.5, y: 67, scale: 0.9 },
  reload: { x: 76.5, y: 81, scale: 0.9 },
  fire: { x: 90, y: 72, scale: 1.0 },
  jump: { x: 89, y: 90, scale: 0.92 },
};

export const DEFAULT_TOUCH_LAYOUT: TouchCustomLayout = {
  joystick: { x: 11, y: 78, scale: 1.0 },
  sprint: { x: 22, y: 72, scale: 1.0 },
  crouch: { x: 22, y: 82, scale: 1.0 },
  call: { x: 22, y: 91, scale: 0.95 },
  cycleCall: { x: 30, y: 91, scale: 0.95 },
  scope: { x: 78, y: 73, scale: 1.0 },
  reload: { x: 87, y: 73, scale: 1.0 },
  fire: { x: 89, y: 86, scale: 1.05 },
  jump: { x: 78, y: 86, scale: 1.0 },
};

export function getDefaultTouchLayout(mode: TouchLayoutMode = 'standard'): TouchCustomLayout {
  if (mode === 'portrait') return { ...DEFAULT_TOUCH_LAYOUT_PORTRAIT };
  if (mode === 'landscape') return { ...DEFAULT_TOUCH_LAYOUT_LANDSCAPE };
  return { ...DEFAULT_TOUCH_LAYOUT };
}

export function loadControlSettings(): ControlSettings {
  try {
    const raw = localStorage.getItem(SETTINGS_KEY);
    if (!raw) return { ...DEFAULT_CONTROL_SETTINGS };
    const parsed = JSON.parse(raw) as Partial<ControlSettings>;
    const validQuality =
      parsed.graphicsQuality === 'ultra_smooth' ||
      parsed.graphicsQuality === 'balanced' ||
      parsed.graphicsQuality === 'high'
        ? parsed.graphicsQuality
        : DEFAULT_CONTROL_SETTINGS.graphicsQuality;
    const validHudLayout =
      parsed.hudLayout === 'auto' ||
      parsed.hudLayout === 'phone' ||
      parsed.hudLayout === 'standard'
        ? parsed.hudLayout
        : DEFAULT_CONTROL_SETTINGS.hudLayout;
    const validSpawnDensity: AnimalSpawnDensity =
      parsed.spawnDensity === 'hard' ? 'hard' : 'normal';
    const validAimSens =
      typeof parsed.aimSensitivity === 'number' && Number.isFinite(parsed.aimSensitivity)
        ? Math.min(3.0, Math.max(0.4, parsed.aimSensitivity))
        : DEFAULT_CONTROL_SETTINGS.aimSensitivity;
    const validTouchSens =
      typeof parsed.touchSensitivity === 'number' && Number.isFinite(parsed.touchSensitivity)
        ? Math.min(4.0, Math.max(0.5, parsed.touchSensitivity))
        : DEFAULT_CONTROL_SETTINGS.touchSensitivity;
    const validFov =
      typeof parsed.fov === 'number' && Number.isFinite(parsed.fov)
        ? Math.round(Math.min(120, Math.max(60, parsed.fov)))
        : DEFAULT_CONTROL_SETTINGS.fov;
    return {
      ...DEFAULT_CONTROL_SETTINGS,
      ...parsed,
      aimSensitivity: validAimSens,
      touchSensitivity: validTouchSens,
      fov: validFov,
      graphicsQuality: validQuality,
      hudLayout: validHudLayout,
      spawnDensity: validSpawnDensity,
      autoResolutionScale:
        typeof parsed.autoResolutionScale === 'boolean'
          ? parsed.autoResolutionScale
          : DEFAULT_CONTROL_SETTINGS.autoResolutionScale,
    };
  } catch {
    return { ...DEFAULT_CONTROL_SETTINGS };
  }
}

export function saveControlSettings(settings: ControlSettings): void {
  try {
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
  } catch {
    // Ignore storage quota errors in private mode
  }
}

export function loadTouchCustomLayout(mode: TouchLayoutMode = 'standard'): TouchCustomLayout {
  const defaults = getDefaultTouchLayout(mode);
  try {
    const raw = localStorage.getItem(`${TOUCH_LAYOUT_KEY}_${mode}`);
    if (!raw) return defaults;
    const parsed = JSON.parse(raw) as Partial<TouchCustomLayout>;
    return {
      ...defaults,
      ...parsed,
    } as TouchCustomLayout;
  } catch {
    return defaults;
  }
}

export function saveTouchCustomLayout(layout: TouchCustomLayout, mode: TouchLayoutMode = 'standard'): void {
  try {
    localStorage.setItem(`${TOUCH_LAYOUT_KEY}_${mode}`, JSON.stringify(layout));
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('touch-layout-updated', { detail: { mode } }));
    }
  } catch {
    // Ignore storage quota in private mode
  }
}

export function loadTrophies(reserveId: ReserveId = 'timberline'): TrophyEntry[] {
  try {
    const raw = localStorage.getItem(reserveScopedKey(TROPHIES_KEY, reserveId));
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveTrophy(
  entry: TrophyEntry,
  reserveId: ReserveId = 'timberline'
): TrophyEntry[] {
  const existing = loadTrophies(reserveId);
  const updated = [entry, ...existing].slice(0, 60);
  try {
    localStorage.setItem(reserveScopedKey(TROPHIES_KEY, reserveId), JSON.stringify(updated));
  } catch {
    // Ignore storage errors
  }
  return updated;
}

export function clearTrophies(reserveId?: ReserveId): void {
  try {
    if (reserveId) {
      localStorage.removeItem(reserveScopedKey(TROPHIES_KEY, reserveId));
    } else {
      localStorage.removeItem(TROPHIES_KEY);
      localStorage.removeItem(reserveScopedKey(TROPHIES_KEY, 'glacier_basin'));
      localStorage.removeItem(reserveScopedKey(TROPHIES_KEY, 'tian_shan'));
    }
  } catch {
    // Ignore
  }
}

export function loadTimeOfDay(): TimeOfDay {
  try {
    const raw = localStorage.getItem(ENV_KEY);
    if (raw === 'dawn' || raw === 'golden' || raw === 'dusk' || raw === 'night') return raw;
    return 'golden';
  } catch {
    return 'golden';
  }
}

export function saveTimeOfDay(tod: TimeOfDay): void {
  try {
    localStorage.setItem(ENV_KEY, tod);
  } catch {
    // Ignore
  }
}

export function defaultDeskState(reserveId: ReserveId = 'timberline'): DeskState {
  const isYukon = reserveId === 'glacier_basin';
  const isTianShan = reserveId === 'tian_shan';
  return {
    contracts: generateInitialContracts(reserveId),
    notes: [
      isTianShan
          ? {
            id: 'note_welcome_tian_shan',
            title: 'Safari Camp & Bamboo Groves Log',
            body: 'Northern rifles from Timberline and Yukon lose 60% damage and fail vital shots here. Earn Silk Shillings from Cape Buffalo, Gemsbok, Marco Polo Argali, Ibex, and game birds to outfit native Safari Armory firearms, overland vehicles, and upgrade your camp from a Canvas Bush Tent to a Kopje-Stone Safari Manor.',
            tag: 'Safari Log',
            updatedAt: Date.now(),
          }
        : isYukon
          ? {
              id: 'note_welcome_yukon',
              title: 'Yukon Divide Expedition Brief',
              body: 'Outside firearms suffer severe subzero bore stiffness and vital shot failure here. Earn Yukon Nuggets from moose, muskox, and waterfowl contracts to outfit cryo-grade Yukon steel, snowcats, and a northern cabin.',
              tag: 'Yukon Log',
              updatedAt: Date.now(),
            }
          : {
              id: 'note_welcome',
              title: 'Timberline Valley Field Notes',
              body: 'Track into wind along the creek bend at dawn for elk and waterfowl. High alpine ridges hold Dall & Bighorn sheep for +25% payout.',
              tag: 'Reserve Log',
              updatedAt: Date.now(),
            },
    ],
    contractsCompletedTotal: 0,
    contractsRefreshSec: 300,
  };
}

export function loadDeskState(reserveId: ReserveId = 'timberline'): DeskState {
  try {
    const raw = localStorage.getItem(reserveScopedKey(DESK_KEY, reserveId));
    if (!raw) return defaultDeskState(reserveId);
    const parsed = JSON.parse(raw) as Partial<DeskState>;
    const def = defaultDeskState(reserveId);
    return {
      contracts:
        Array.isArray(parsed.contracts) && parsed.contracts.length > 0
          ? parsed.contracts
          : def.contracts,
      notes: Array.isArray(parsed.notes) ? parsed.notes : def.notes,
      contractsCompletedTotal:
        typeof parsed.contractsCompletedTotal === 'number' ? parsed.contractsCompletedTotal : 0,
      contractsRefreshSec:
        typeof parsed.contractsRefreshSec === 'number' && Number.isFinite(parsed.contractsRefreshSec)
          ? Math.min(300, Math.max(0, parsed.contractsRefreshSec))
          : 300,
    };
  } catch {
    return defaultDeskState(reserveId);
  }
}

export function saveDeskState(state: DeskState, reserveId: ReserveId = 'timberline'): void {
  try {
    localStorage.setItem(reserveScopedKey(DESK_KEY, reserveId), JSON.stringify(state));
  } catch {
    // Ignore quota errors
  }
}

export function resetDeskState(reserveId: ReserveId = 'timberline'): DeskState {
  const fresh = defaultDeskState(reserveId);
  saveDeskState(fresh, reserveId);
  return fresh;
}

export function defaultHousePerksState(): HousePerksState {
  return {
    restedRemainingSec: 0,
    restedTier: 0,
    unclaimedEstateCoins: 0,
    bankedEstateDays: 0,
    lastEstatePayoutCount: 0,
    lastEstateDailyRate: 0,
  };
}

export function loadHousePerksState(reserveId: ReserveId = 'timberline'): HousePerksState {
  try {
    const raw = localStorage.getItem(reserveScopedKey(PERKS_KEY, reserveId));
    if (!raw) return defaultHousePerksState();
    const parsed = JSON.parse(raw) as Partial<HousePerksState>;
    return {
      restedRemainingSec:
        typeof parsed.restedRemainingSec === 'number' && Number.isFinite(parsed.restedRemainingSec)
          ? Math.max(0, Math.min(600, parsed.restedRemainingSec))
          : 0,
      restedTier:
        typeof parsed.restedTier === 'number' && [0, 2, 3, 4].includes(parsed.restedTier)
          ? parsed.restedTier
          : 0,
      unclaimedEstateCoins:
        typeof parsed.unclaimedEstateCoins === 'number' && Number.isFinite(parsed.unclaimedEstateCoins)
          ? Math.max(0, Math.round(parsed.unclaimedEstateCoins))
          : 0,
      bankedEstateDays:
        typeof parsed.bankedEstateDays === 'number' && Number.isFinite(parsed.bankedEstateDays)
          ? Math.max(0, Math.min(7, Math.round(parsed.bankedEstateDays)))
          : 0,
      lastEstatePayoutCount:
        typeof parsed.lastEstatePayoutCount === 'number' ? Math.max(0, Math.round(parsed.lastEstatePayoutCount)) : 0,
      lastEstateDailyRate:
        typeof parsed.lastEstateDailyRate === 'number' ? Math.max(0, Math.round(parsed.lastEstateDailyRate)) : 0,
    };
  } catch {
    return defaultHousePerksState();
  }
}

export function saveHousePerksState(
  state: HousePerksState,
  reserveId: ReserveId = 'timberline'
): void {
  try {
    localStorage.setItem(reserveScopedKey(PERKS_KEY, reserveId), JSON.stringify(state));
  } catch {
    // Ignore quota errors
  }
}

export function resetHousePerksState(reserveId: ReserveId = 'timberline'): HousePerksState {
  const fresh = defaultHousePerksState();
  saveHousePerksState(fresh, reserveId);
  return fresh;
}


