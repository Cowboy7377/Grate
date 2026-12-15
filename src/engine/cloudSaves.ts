import { initializeApp } from 'firebase/app';
import {
  GoogleAuthProvider,
  User,
  getAuth,
  onAuthStateChanged,
  signInWithPopup,
  signOut,
} from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocFromServer,
  getDocs,
  getFirestore,
  limit,
  query,
  serverTimestamp,
  setDoc,
  where,
} from 'firebase/firestore';
import firebaseConfig from '../../firebase-applet-config.json';
import { ReserveBucketState, ReserveId, SavedGameFile } from '../types/game';

const app = initializeApp(firebaseConfig);
export const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);
export const auth = getAuth(app);

const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({ prompt: 'select_account' });

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null
): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo:
        auth.currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) || [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

export function isBrowserOffline(): boolean {
  return typeof navigator !== 'undefined' && navigator.onLine === false;
}

function isOfflineFirestoreError(error: unknown): boolean {
  if (isBrowserOffline()) return true;
  if (!error || typeof error !== 'object') return false;
  const code = 'code' in error ? String((error as { code?: unknown }).code) : '';
  const msg = error instanceof Error ? error.message.toLowerCase() : String(error).toLowerCase();
  if (code === 'permission-denied' || msg.includes('missing or insufficient permissions')) {
    return false;
  }
  return (
    code === 'unavailable' ||
    msg.includes('client is offline') ||
    msg.includes('could not reach cloud firestore') ||
    msg.includes('failed to get document because the client is offline')
  );
}

let connectionTested = false;
async function testConnection(): Promise<void> {
  if (connectionTested) return;
  if (isBrowserOffline()) {
    if (typeof window !== 'undefined') {
      window.addEventListener('online', () => {
        void testConnection();
      }, { once: true });
    }
    return;
  }
  connectionTested = true;
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
  } catch (error) {
    if (!isBrowserOffline() && error instanceof Error && error.message.includes('the client is offline')) {
      console.error('Please check your Firebase configuration.');
    }
  }
}
void testConnection();

function isPlainObject(value: unknown): value is Record<string, unknown> {
  if (value === null || typeof value !== 'object') return false;
  const proto = Object.getPrototypeOf(value);
  return proto === Object.prototype || proto === null;
}

function stripUndefined<T>(value: T): T {
  if (typeof value === 'number') {
    return (Number.isFinite(value) ? value : 0) as unknown as T;
  }
  if (Array.isArray(value)) {
    return value
      .filter((item) => item !== undefined)
      .map((item) => stripUndefined(item)) as unknown as T;
  }
  if (isPlainObject(value)) {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value)) {
      if (v !== undefined) {
        out[k] = stripUndefined(v);
      }
    }
    return out as T;
  }
  return value;
}

export function subscribeToAuth(callback: (user: User | null) => void): () => void {
  return onAuthStateChanged(auth, callback);
}

export async function signInCloudAccount(): Promise<User | null> {
  const res = await signInWithPopup(auth, googleProvider);
  return res.user;
}

export async function signOutCloudAccount(): Promise<void> {
  await signOut(auth);
}

async function ensureUserProfile(user: User): Promise<void> {
  if (isBrowserOffline()) {
    throw new Error('OFFLINE_SYNC_DEFERRED');
  }
  const userPath = `users/${user.uid}`;
  const userRef = doc(db, 'users', user.uid);
  try {
    const existingSnap = await getDoc(userRef);
    if (!existingSnap.exists()) {
      await setDoc(userRef, {
        ownerId: user.uid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    if (isOfflineFirestoreError(error)) {
      throw new Error('OFFLINE_SYNC_DEFERRED');
    }
    handleFirestoreError(error, OperationType.WRITE, userPath);
  }
}

function finiteOrZero(value: unknown): number {
  const n = Number(value);
  return Number.isFinite(n) ? n : 0;
}

function clampInt(value: unknown, min: number, max: number, fallback = min): number {
  const n = Number(value);
  if (!Number.isFinite(n)) return fallback;
  return Math.max(min, Math.min(max, Math.round(n)));
}

function clampNumber(value: unknown, min: number, max: number, fallback = min): number {
  const n = Number(value);
  if (!Number.isFinite(n)) return fallback;
  return Math.max(min, Math.min(max, n));
}

function sanitizeReserveBucketForCloud(bucket: ReserveBucketState): Record<string, unknown> {
  const safeUnlockedCalls = (Array.isArray(bucket.unlockedCalls) ? bucket.unlockedCalls : [])
    .filter((v): v is ReserveBucketState['unlockedCalls'][number] => typeof v === 'string' && v.length > 0)
    .slice(0, 30);

  const safeOwnedVehicles = (Array.isArray(bucket.ownedLandVehicles) ? bucket.ownedLandVehicles : [])
    .filter((v): v is ReserveBucketState['ownedLandVehicles'][number] => typeof v === 'string' && v.length > 0)
    .slice(0, 10);

  const rawOutposts = (Array.isArray(bucket.discoveredOutposts) ? bucket.discoveredOutposts : [])
    .filter((v): v is string => typeof v === 'string' && v.length > 0)
    .slice(0, 10);
  const safeOutposts = rawOutposts.length > 0 ? rawOutposts : ['base_camp'];

  const restedTierNum = Number(bucket.housePerks?.restedTier);
  const safeRestedTier = [0, 2, 3, 4].includes(restedTierNum) ? restedTierNum : 0;

  return stripUndefined({
    coins: clampNumber(bucket.coins, 0, 100000000, 0),
    houseLevel: clampInt(bucket.houseLevel, 1, 4, 1),
    chestItems: (Array.isArray(bucket.chestItems) ? bucket.chestItems : []).slice(0, 12),
    placedMounts: (Array.isArray(bucket.placedMounts) ? bucket.placedMounts : []).slice(0, 40),
    taxidermyOrders: (Array.isArray(bucket.taxidermyOrders) ? bucket.taxidermyOrders : []).slice(0, 20),
    unlockedCalls: safeUnlockedCalls,
    ownedLandVehicles: safeOwnedVehicles,
    discoveredOutposts: safeOutposts,
    deskState: {
      contracts: (Array.isArray(bucket.deskState?.contracts) ? bucket.deskState.contracts : []).slice(0, 12),
      notes: (Array.isArray(bucket.deskState?.notes) ? bucket.deskState.notes : []).slice(0, 20),
      contractsCompletedTotal: clampInt(bucket.deskState?.contractsCompletedTotal, 0, 1000000, 0),
      contractsRefreshSec: clampNumber(bucket.deskState?.contractsRefreshSec, 0, 300, 300),
    },
    housePerks: {
      restedRemainingSec: clampNumber(bucket.housePerks?.restedRemainingSec, 0, 600, 0),
      restedTier: safeRestedTier,
      unclaimedEstateCoins: clampInt(bucket.housePerks?.unclaimedEstateCoins, 0, 100000000, 0),
      bankedEstateDays: clampInt(bucket.housePerks?.bankedEstateDays, 0, 7, 0),
      lastEstatePayoutCount: clampInt(bucket.housePerks?.lastEstatePayoutCount, 0, 1000, 0),
      lastEstateDailyRate: clampInt(bucket.housePerks?.lastEstateDailyRate, 0, 1000000, 0),
    },
    trophies: (Array.isArray(bucket.trophies) ? bucket.trophies : []).slice(0, 60),
    harvestedCount: clampInt(bucket.harvestedCount, 0, 1000000, 0),
  });
}

export async function saveFileToCloud(user: User, file: SavedGameFile): Promise<void> {
  await ensureUserProfile(user);
  const safeId = /^[a-zA-Z0-9_-]{1,128}$/.test(file.id)
    ? file.id
    : `save_${Date.now()}_${Math.floor(Math.random() * 999)}`;
  const savePath = `users/${user.uid}/saves/${safeId}`;
  const saveRef = doc(db, 'users', user.uid, 'saves', safeId);

  const safeThumbnail =
    typeof file.screenshotDataUrl === 'string' &&
    file.screenshotDataUrl.length > 0 &&
    file.screenshotDataUrl.length <= 115000
      ? file.screenshotDataUrl
      : null;

  const safeUnlockedCalls = (Array.isArray(file.career?.unlockedCalls) ? file.career.unlockedCalls : [])
    .filter((v): v is SavedGameFile['career']['unlockedCalls'][number] => typeof v === 'string' && v.length > 0)
    .slice(0, 30);

  const safeOwnedVehicles = (Array.isArray(file.career?.ownedLandVehicles) ? file.career.ownedLandVehicles : [])
    .filter((v): v is SavedGameFile['career']['ownedLandVehicles'][number] => typeof v === 'string' && v.length > 0)
    .slice(0, 10);

  const rawOutposts = (Array.isArray(file.career?.discoveredOutposts) ? file.career.discoveredOutposts : [])
    .filter((v): v is string => typeof v === 'string' && v.length > 0)
    .slice(0, 10);
  const safeOutposts = rawOutposts.length > 0 ? rawOutposts : ['base_camp'];

  const rawHotbar = (Array.isArray(file.career?.hotbar) ? file.career.hotbar : []).slice(0, 6);
  const paddedHotbar = Array.from({ length: 6 }, (_, i) => {
    const slot = rawHotbar[i];
    return slot ? stripUndefined(slot) : null;
  });

  const cleanCareer = stripUndefined({
    coins: clampNumber(file.career?.coins, 0, 100000000, 0),
    houseLevel: clampInt(file.career?.houseLevel, 1, 4, 1),
    hotbar: paddedHotbar,
    chestItems: (Array.isArray(file.career?.chestItems) ? file.career.chestItems : []).slice(0, 12),
    placedMounts: (Array.isArray(file.career?.placedMounts) ? file.career.placedMounts : []).slice(0, 40),
    activeHotbarSlot: clampInt(file.career?.activeHotbarSlot, 0, 5, 0),
    unlockedCalls: safeUnlockedCalls,
    ownedLandVehicles: safeOwnedVehicles,
    discoveredOutposts: safeOutposts,
  });

  const safeBiome =
    file.biome === 'plains' || file.biome === 'forest' || file.biome === 'mountains'
      ? file.biome
      : 'forest';
  const safeStance =
    file.stance === 'standing' || file.stance === 'crouch' || file.stance === 'prone'
      ? file.stance
      : 'standing';
  const safeTimeOfDay =
    file.timeOfDay === 'dawn' ||
    file.timeOfDay === 'golden' ||
    file.timeOfDay === 'dusk' ||
    file.timeOfDay === 'night'
      ? file.timeOfDay
      : 'golden';

  const safeSavedAt =
    Number.isFinite(Number(file.savedAt)) && Number(file.savedAt) > 0
      ? Number(file.savedAt)
      : Date.now();

  const cleanReserveBuckets: Partial<Record<ReserveId, Record<string, unknown>>> = {};
  if (file.reserveBuckets?.timberline) {
    cleanReserveBuckets.timberline = sanitizeReserveBucketForCloud(file.reserveBuckets.timberline);
  }
  if (file.reserveBuckets?.glacier_basin) {
    cleanReserveBuckets.glacier_basin = sanitizeReserveBucketForCloud(file.reserveBuckets.glacier_basin);
  }
  if (file.reserveBuckets?.tian_shan) {
    cleanReserveBuckets.tian_shan = sanitizeReserveBucketForCloud(file.reserveBuckets.tian_shan);
  }
  const hasReserveBuckets =
    cleanReserveBuckets.timberline !== undefined ||
    cleanReserveBuckets.glacier_basin !== undefined ||
    cleanReserveBuckets.tian_shan !== undefined;

  const cleanBody = stripUndefined({
    ownerId: user.uid,
    id: safeId,
    savedAt: safeSavedAt,
    reserveId:
      file.reserveId === 'tian_shan'
        ? 'tian_shan'
        : file.reserveId === 'glacier_basin'
          ? 'glacier_basin'
          : 'timberline',
    locationName: (String(file.locationName || '').trim() || 'Timberline Reserve').slice(0, 80),
    biome: safeBiome,
    insideHome: Boolean(file.insideHome),
    coins: clampNumber(file.coins, 0, 100000000, 0),
    houseLevel: clampInt(file.houseLevel, 1, 4, 1),
    houseName: (String(file.houseName || '').trim() || 'Outfitter Canvas Tent').slice(0, 80),
    weaponName: (String(file.weaponName || '').trim() || 'Frontier .243 Carbine').slice(0, 80),
    harvestedCount: clampInt(file.harvestedCount, 0, 1000000, 0),
    unlockedCallsCount: clampInt(file.unlockedCallsCount, 0, 50, 0),
    ownedVehiclesCount: clampInt(file.ownedVehiclesCount, 0, 20, 0),
    screenshotDataUrl: safeThumbnail,
    career: cleanCareer,
    playerX: finiteOrZero(file.playerX),
    playerZ: finiteOrZero(file.playerZ),
    outdoorSavedX: finiteOrZero(file.outdoorSavedX),
    outdoorSavedZ: finiteOrZero(file.outdoorSavedZ),
    yaw: finiteOrZero(file.yaw),
    pitch: finiteOrZero(file.pitch),
    stance: safeStance,
    health: clampNumber(file.health, 0, 200, 100),
    timeOfDay: safeTimeOfDay,
    cycleTimeSec: clampNumber(file.cycleTimeSec, 0, 1000, 115),
    carriedCarcasses: (Array.isArray(file.carriedCarcasses) ? file.carriedCarcasses : []).slice(0, 15),
    taxidermyOrders: (Array.isArray(file.taxidermyOrders) ? file.taxidermyOrders : []).slice(0, 20),
    trophies: (Array.isArray(file.trophies) ? file.trophies : []).slice(0, 60),
    ...(hasReserveBuckets ? { reserveBuckets: cleanReserveBuckets } : {}),
  });

  try {
    const existingSnap = await getDoc(saveRef);
    if (existingSnap.exists()) {
      const prevCreated = existingSnap.data()?.createdAt ?? serverTimestamp();
      await setDoc(saveRef, {
        ...cleanBody,
        createdAt: prevCreated,
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(saveRef, {
        ...cleanBody,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    if (isOfflineFirestoreError(error)) {
      throw new Error('OFFLINE_SYNC_DEFERRED');
    }
    handleFirestoreError(error, OperationType.WRITE, savePath);
  }
}

export async function listCloudSaveFiles(user: User): Promise<SavedGameFile[]> {
  if (isBrowserOffline()) {
    throw new Error('OFFLINE_SYNC_DEFERRED');
  }
  const listPath = `users/${user.uid}/saves`;
  try {
    const q = query(
      collection(db, 'users', user.uid, 'saves'),
      where('ownerId', '==', user.uid),
      limit(20)
    );
    const snap = await getDocs(q);
    const items: SavedGameFile[] = [];
    snap.forEach((docSnap) => {
      const d = docSnap.data();
      if (d && typeof d.id === 'string' && typeof d.savedAt === 'number' && d.career) {
        items.push({
          id: d.id,
          savedAt: d.savedAt,
          reserveId:
            d.reserveId === 'tian_shan'
              ? 'tian_shan'
              : d.reserveId === 'glacier_basin'
                ? 'glacier_basin'
                : d.reserveId === 'timberline'
                  ? 'timberline'
                  : String(d.houseName || '').includes('Arctic') ||
                      String(d.houseName || '').includes('Nordic') ||
                      String(d.houseName || '').includes('Klondike') ||
                      String(d.houseName || '').includes('Glacier Crest')
                    ? 'glacier_basin'
                    : String(d.houseName || '').includes('Nomad') ||
                        String(d.houseName || '').includes('Yurt') ||
                        String(d.houseName || '').includes('Pavilion') ||
                        String(d.houseName || '').includes('Celestial') ||
                        String(d.houseName || '').includes('Jade') ||
                        String(d.houseName || '').includes('Safari Canvas') ||
                        String(d.houseName || '').includes('Rondavel') ||
                        String(d.houseName || '').includes('Veranda Bungalow') ||
                        String(d.houseName || '').includes('Kopje-Stone')
                      ? 'tian_shan'
                      : 'timberline',
          locationName: d.locationName,
          biome: d.biome,
          insideHome: Boolean(d.insideHome),
          coins: d.coins ?? 0,
          houseLevel: d.houseLevel ?? 1,
          houseName: d.houseName ?? 'Outfitter Canvas Tent',
          weaponName: d.weaponName ?? 'Frontier .243 Carbine',
          harvestedCount: d.harvestedCount ?? 0,
          unlockedCallsCount: d.unlockedCallsCount ?? 0,
          ownedVehiclesCount: d.ownedVehiclesCount ?? 0,
          screenshotDataUrl: d.screenshotDataUrl ?? null,
          career: d.career,
          playerX: d.playerX ?? 0,
          playerZ: d.playerZ ?? 6.5,
          outdoorSavedX: d.outdoorSavedX ?? 0,
          outdoorSavedZ: d.outdoorSavedZ ?? 6.5,
          yaw: d.yaw ?? 0,
          pitch: d.pitch ?? 0,
          stance: d.stance ?? 'standing',
          health: d.health ?? 100,
          timeOfDay: d.timeOfDay ?? 'golden',
          cycleTimeSec: d.cycleTimeSec ?? 115,
          carriedCarcasses: Array.isArray(d.carriedCarcasses) ? d.carriedCarcasses : [],
          taxidermyOrders: Array.isArray(d.taxidermyOrders) ? d.taxidermyOrders : [],
          trophies: Array.isArray(d.trophies) ? d.trophies : [],
          ...(d.reserveBuckets && typeof d.reserveBuckets === 'object'
            ? {
                reserveBuckets: {
                  ...(d.reserveBuckets.timberline
                    ? { timberline: d.reserveBuckets.timberline as ReserveBucketState }
                    : {}),
                  ...(d.reserveBuckets.glacier_basin
                    ? { glacier_basin: d.reserveBuckets.glacier_basin as ReserveBucketState }
                    : {}),
                  ...(d.reserveBuckets.tian_shan
                    ? { tian_shan: d.reserveBuckets.tian_shan as ReserveBucketState }
                    : {}),
                },
              }
            : {}),
        });
      }
    });
    return items.sort((a, b) => b.savedAt - a.savedAt);
  } catch (error) {
    if (isOfflineFirestoreError(error)) {
      throw new Error('OFFLINE_SYNC_DEFERRED');
    }
    handleFirestoreError(error, OperationType.LIST, listPath);
  }
}

export async function deleteCloudSaveFile(user: User, saveId: string): Promise<void> {
  if (isBrowserOffline()) {
    throw new Error('OFFLINE_SYNC_DEFERRED');
  }
  const savePath = `users/${user.uid}/saves/${saveId}`;
  try {
    await deleteDoc(doc(db, 'users', user.uid, 'saves', saveId));
  } catch (error) {
    if (isOfflineFirestoreError(error)) {
      throw new Error('OFFLINE_SYNC_DEFERRED');
    }
    handleFirestoreError(error, OperationType.DELETE, savePath);
  }
}
