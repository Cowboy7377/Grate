import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  Check,
  Cloud,
  CloudOff,
  Compass,
  Download,
  FolderOpen,
  Gamepad2,
  Gauge,
  LogIn,
  LogOut,
  MapPin,
  RotateCcw,
  Save,
  Smartphone,
  Sparkles,
  Sun,
  Trash2,
  Upload,
  Volume2,
  VolumeX,
  X,
  Zap,
} from 'lucide-react';
import { DeviceLayoutInfo } from '../hooks/useDeviceLayout';
import {
  ControlScheme,
  ControlSettings,
  GraphicsQuality,
  HudLayoutPreference,
  SavedGameFile,
  TimeOfDay,
} from '../types/game';
import { PWAInstallButton } from './OfflineBadge';

interface SettingsModalProps {
  open: boolean;
  settings: ControlSettings;
  timeOfDay: TimeOfDay;
  gyroSupported: boolean;
  gyroActive: boolean;
  saveFiles: SavedGameFile[];
  cloudEmail: string | null;
  cloudSyncStatus: 'signed_out' | 'syncing' | 'synced' | 'error';
  cloudSaveIds: string[];
  deviceLayout: DeviceLayoutInfo;
  onUpdateSettings: (next: ControlSettings) => void;
  onChangeTimeOfDay: (tod: TimeOfDay) => void;
  onEnableGyro: () => void;
  onRecenterGyro: () => void;
  onSaveGame: () => void;
  onSaveAndDownload?: () => void;
  onCompleteRestart: () => void;
  onLoadSaveFile: (file: SavedGameFile) => void;
  onDeleteSaveFile: (id: string) => void;
  onExportSaveFile: (file: SavedGameFile) => void;
  onImportSaveFile: (rawJson: string) => SavedGameFile | null;
  onSignInCloud: () => void;
  onSignOutCloud: () => void;
  onClose: () => void;
}

const CONTROL_SCHEMES: Array<{
  id: ControlScheme;
  title: string;
  tag: string;
  desc: string;
  icon: React.ReactNode;
}> = [
  {
    id: 'touch',
    title: 'Touch Only',
    tag: 'Finger Drag Look',
    desc: 'Left Move stick & Shoot/Scope buttons, plus drag your finger anywhere on screen to look around.',
    icon: <Smartphone className="h-4 w-4 text-[#D49B35]" />,
  },
  {
    id: 'motion_pad',
    title: 'Keyboard / Pad',
    tag: 'Arrows + Drag Look',
    desc: 'WASD move, Arrow keys or finger-drag to look, Space shoots, Enter jumps, Shift cycles stance—no on-screen buttons.',
    icon: <Gamepad2 className="h-4 w-4 text-[#D49B35]" />,
  },
  {
    id: 'both',
    title: 'Both + Mouse Lock',
    tag: 'Mouse Lock · Keys · Touch',
    desc: 'Click viewport for Mouse Lock aiming (L-Click shoot, R-Click scope), plus keyboard and finger-drag look.',
    icon: <Compass className="h-4 w-4 text-[#D49B35]" />,
  },
];

const GRAPHICS_PRESETS: Array<{
  id: GraphicsQuality;
  title: string;
  tag: string;
  desc: string;
  icon: React.ReactNode;
}> = [
  {
    id: 'ultra_smooth',
    title: 'Ultra Smooth',
    tag: 'Max FPS',
    desc: 'Lighter close shadows, compact view range, gentle snowfall & lower resolution scale for zero lag.',
    icon: <Zap className="h-4 w-4 text-[#6AB8E8]" />,
  },
  {
    id: 'balanced',
    title: 'Balanced',
    tag: 'Recommended',
    desc: 'Crisp shadows, solid draw distance & clear wilderness foliage with steady FPS protection.',
    icon: <Gauge className="h-4 w-4 text-[#D49B35]" />,
  },
  {
    id: 'high',
    title: 'High',
    tag: 'Max Detail',
    desc: 'Extended alpine horizon, soft high-res shadows, full snowfall density & sharpest rendering.',
    icon: <Sparkles className="h-4 w-4 text-[#D49B35]" />,
  },
];

function formatSaveTimestamp(ts: number): string {
  const d = new Date(ts);
  return d.toLocaleString(undefined, {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
}

export const SettingsModal: React.FC<SettingsModalProps> = ({
  open,
  settings,
  timeOfDay,
  gyroSupported,
  gyroActive,
  saveFiles,
  cloudEmail,
  cloudSyncStatus,
  cloudSaveIds,
  deviceLayout,
  onUpdateSettings,
  onChangeTimeOfDay,
  onEnableGyro,
  onRecenterGyro,
  onSaveGame,
  onSaveAndDownload,
  onCompleteRestart,
  onLoadSaveFile,
  onDeleteSaveFile,
  onExportSaveFile,
  onImportSaveFile,
  onSignInCloud,
  onSignOutCloud,
  onClose,
}) => {
  const [confirmRestart, setConfirmRestart] = useState(false);
  const [continueBrowserOpen, setContinueBrowserOpen] = useState(false);
  const [pendingLoadFile, setPendingLoadFile] = useState<SavedGameFile | null>(null);
  const [savedNotice, setSavedNotice] = useState(false);
  const importInputRef = useRef<HTMLInputElement>(null);

  const cloudIdSet = new Set(cloudSaveIds);
  const isPhone = deviceLayout.isPhone;

  const handleImportChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        const imported = onImportSaveFile(reader.result);
        if (imported) {
          setContinueBrowserOpen(true);
          setPendingLoadFile(imported);
        }
      }
    };
    reader.readAsText(file);
  };

  const cloudBar = (
    <div className="mt-3 flex flex-wrap items-center justify-between gap-2.5 rounded-xl border border-white/10 bg-[#17241C] px-3.5 py-2.5 text-xs">
      <div className="flex items-center gap-2.5 min-w-0">
        {cloudEmail ? (
          <Cloud className="h-4 w-4 shrink-0 text-emerald-400" />
        ) : (
          <CloudOff className="h-4 w-4 shrink-0 text-[#9BB09F]" />
        )}
        <div className="min-w-0">
          {cloudEmail ? (
            <>
              <div className="truncate font-semibold text-[#F2EFE9]">
                Cloud Backup Active ({cloudEmail})
              </div>
              <div className="text-[11px] text-emerald-400">
                {cloudSyncStatus === 'syncing'
                  ? 'Syncing save files...'
                  : cloudSyncStatus === 'error'
                    ? 'Saved locally — cloud will retry when online'
                    : 'Free Cloud Saves synced across closing & reopening'}
              </div>
            </>
          ) : (
            <>
              <div className="font-semibold text-[#F2EFE9]">
                100% Free Cloud Backup (Google Sign-In)
              </div>
              <div className="text-[11px] text-[#9BB09F]">
                Saves are stored in local IndexedDB — sign in free to also keep them permanently in the cloud.
              </div>
            </>
          )}
        </div>
      </div>

      {cloudEmail ? (
        <button
          type="button"
          onClick={onSignOutCloud}
          className="flex shrink-0 items-center gap-1.5 rounded-lg border border-white/15 bg-[#111B15] px-3 py-1.5 text-[11px] font-medium text-[#9BB09F] hover:text-white"
        >
          <LogOut className="h-3.5 w-3.5" />
          <span>Sign Out</span>
        </button>
      ) : (
        <button
          type="button"
          onClick={onSignInCloud}
          className="flex shrink-0 items-center gap-1.5 rounded-lg border border-[#D49B35]/50 bg-[#D49B35]/20 px-3 py-1.5 text-[11px] font-semibold text-[#D49B35] hover:bg-[#D49B35]/30"
        >
          <LogIn className="h-3.5 w-3.5" />
          <span>Sign In Free</span>
        </button>
      )}
    </div>
  );

  useEffect(() => {
    if (!open) {
      setConfirmRestart(false);
      setContinueBrowserOpen(false);
      setPendingLoadFile(null);
      setSavedNotice(false);
    }
  }, [open]);

  if (!open) return null;

  const set = <K extends keyof ControlSettings>(key: K, val: ControlSettings[K]) => {
    onUpdateSettings({ ...settings, [key]: val });
  };

  const handleSaveClick = () => {
    onSaveGame();
    setSavedNotice(true);
    window.setTimeout(() => setSavedNotice(false), 2400);
  };

  return (
    <div
      className={`fixed inset-0 z-40 flex items-center justify-center bg-black/75 ${
        isPhone ? 'p-2' : 'p-4'
      }`}
    >
      <div
        className={`w-full max-w-2xl overflow-y-auto rounded-2xl border border-white/15 bg-[#111B15] text-[#F2EFE9] shadow-2xl ${
          isPhone ? 'max-h-[94dvh] p-3.5' : 'max-h-[92vh] p-6'
        }`}
      >
        {/* Header */}
        <div
          className={`flex items-center justify-between border-b border-white/10 ${
            isPhone ? 'pb-2.5' : 'pb-4'
          }`}
        >
          <div className="flex items-center gap-2.5 min-w-0">
            {continueBrowserOpen && (
              <button
                type="button"
                onClick={() => {
                  setContinueBrowserOpen(false);
                  setPendingLoadFile(null);
                }}
                className={`flex shrink-0 items-center justify-center rounded-xl border border-white/15 bg-white/5 text-[#9BB09F] hover:text-white ${
                  isPhone ? 'h-8 w-8' : 'h-9 w-9'
                }`}
                aria-label="Back to Options"
              >
                <ArrowLeft className="h-4 w-4" />
              </button>
            )}
            <div className="min-w-0">
              <h2
                className={`font-display font-semibold tracking-wide truncate ${
                  isPhone ? 'text-lg' : 'text-2xl'
                }`}
              >
                {continueBrowserOpen ? 'Saved Expedition Files' : 'Field Controls & Options'}
              </h2>
              <p className={`text-[#9BB09F] ${isPhone ? 'text-[11px]' : 'text-xs'}`}>
                {continueBrowserOpen
                  ? 'Select a file to restore all reserves, lodges, guns, coins & gear.'
                  : 'Switch controls, HUD layout, save/download full backups, or continue.'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className={`flex shrink-0 items-center justify-center rounded-xl border border-white/15 bg-white/5 text-[#9BB09F] hover:text-white ${
              isPhone ? 'h-8 w-8' : 'h-10 w-10'
            }`}
            aria-label="Close settings"
          >
            <X className={isPhone ? 'h-4 w-4' : 'h-5 w-5'} />
          </button>
        </div>

        {/* ================================================================ */}
        {/* ZELDA TOTK-STYLE SAVE FILES BROWSER VIEW                          */}
        {/* ================================================================ */}
        {continueBrowserOpen ? (
          <div className="mt-5">
            <input
              ref={importInputRef}
              type="file"
              accept=".json,application/json"
              onChange={handleImportChange}
              className="hidden"
            />
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <div className="text-xs text-[#9BB09F]">
                Stored in durable IndexedDB{cloudEmail ? ' + Free Cloud Account' : ''}.
              </div>
              <button
                type="button"
                onClick={() => importInputRef.current?.click()}
                className="flex items-center gap-1.5 rounded-lg border border-white/15 bg-[#17241C] px-3 py-1.5 text-xs font-medium text-[#F2EFE9] hover:border-[#D49B35]/50"
              >
                <Upload className="h-3.5 w-3.5 text-[#D49B35]" />
                <span>Import .json Backup</span>
              </button>
            </div>
            {cloudBar}
            {pendingLoadFile && (
              <div className="mb-4 mt-4 rounded-xl border border-[#D49B35] bg-[#19261E] p-4 shadow-xl">
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                  <div className="flex items-center gap-3">
                    {pendingLoadFile.screenshotDataUrl ? (
                      <img
                        src={pendingLoadFile.screenshotDataUrl}
                        alt={pendingLoadFile.locationName}
                        className="h-14 w-24 shrink-0 rounded-lg border border-white/15 object-cover"
                      />
                    ) : (
                      <div className="flex h-14 w-24 shrink-0 items-center justify-center rounded-lg border border-white/15 bg-[#0D1410] text-xs text-[#9BB09F]">
                        No Photo
                      </div>
                    )}
                    <div>
                      <div className="font-display text-base font-semibold text-[#F2EFE9]">
                        Open this save file?
                      </div>
                      <div className="mt-0.5 text-xs text-[#9BB09F]">
                        <span>{formatSaveTimestamp(pendingLoadFile.savedAt)}</span>
                        <span className="mx-1.5">·</span>
                        <span>
                          {pendingLoadFile.reserveId === 'glacier_basin'
                            ? 'Yukon Divide'
                            : 'Timberline Reserve'}
                        </span>
                        <span className="mx-1.5">·</span>
                        <span>{pendingLoadFile.locationName}</span>
                        <span className="mx-1.5">·</span>
                        <span className="font-mono-tabular text-[#D49B35]">
                          {pendingLoadFile.coins}{' '}
                          {pendingLoadFile.reserveId === 'glacier_basin' ? 'YN' : 'DC'}
                        </span>
                      </div>
                      {pendingLoadFile.reserveBuckets?.timberline &&
                        pendingLoadFile.reserveBuckets?.glacier_basin && (
                        <div className="mt-1 font-mono-tabular text-[11px] text-emerald-300/90">
                          Timberline Lv{pendingLoadFile.reserveBuckets.timberline.houseLevel} ({pendingLoadFile.reserveBuckets.timberline.coins} DC) · Yukon Lv{pendingLoadFile.reserveBuckets.glacier_basin.houseLevel} ({pendingLoadFile.reserveBuckets.glacier_basin.coins} YN)
                        </div>
                      )}
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => setPendingLoadFile(null)}
                      className="rounded-lg border border-white/15 bg-[#111B15] px-4 py-2 text-xs font-medium text-[#9BB09F] hover:text-white"
                    >
                      No
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        onLoadSaveFile(pendingLoadFile);
                        setPendingLoadFile(null);
                        setContinueBrowserOpen(false);
                        onClose();
                      }}
                      className="rounded-lg bg-[#D49B35] px-4 py-2 text-xs font-semibold text-[#0D1410] hover:bg-[#e1a842]"
                    >
                      Yes, Load File
                    </button>
                  </div>
                </div>
              </div>
            )}

            {saveFiles.length === 0 ? (
              <div className="mt-4 rounded-xl border border-white/10 bg-[#17241C] p-8 text-center">
                <FolderOpen className="mx-auto h-8 w-8 text-[#9BB09F]" />
                <p className="mt-3 font-display text-lg font-semibold text-[#F2EFE9]">
                  No Saved Files Yet
                </p>
                <p className="mt-1 text-xs text-[#9BB09F]">
                  Press Save in Options when you finish hunting to store your coins, gear, and
                  snapshot here.
                </p>
              </div>
            ) : (
              <div className="mt-4 flex flex-col gap-3">
                {saveFiles.map((file) => {
                  const isSelected = pendingLoadFile?.id === file.id;
                  return (
                    <div
                      key={file.id}
                      className={`group flex items-stretch gap-3 rounded-xl border p-3 transition-colors ${
                        isSelected
                          ? 'border-[#D49B35] bg-[#D49B35]/12'
                          : 'border-white/10 bg-[#17241C] hover:border-white/30'
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => setPendingLoadFile(file)}
                        className="flex flex-1 items-center gap-3.5 text-left"
                      >
                        {file.screenshotDataUrl ? (
                          <img
                            src={file.screenshotDataUrl}
                            alt={file.locationName}
                            className={`shrink-0 rounded-lg border border-white/15 object-cover ${
                              isPhone ? 'h-16 w-24' : 'h-20 w-36'
                            }`}
                          />
                        ) : (
                          <div
                            className={`flex shrink-0 flex-col items-center justify-center rounded-lg border border-white/15 bg-gradient-to-br from-[#132219] to-[#0B120E] text-[11px] text-[#9BB09F] ${
                              isPhone ? 'h-16 w-24' : 'h-20 w-36'
                            }`}
                          >
                            <MapPin className="mb-1 h-4 w-4 text-[#D49B35]" />
                            <span className="truncate max-w-full px-1">{file.locationName}</span>
                          </div>
                        )}

                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-2 text-xs text-[#D49B35]">
                            <span className="font-mono-tabular font-semibold">
                              {formatSaveTimestamp(file.savedAt)}
                            </span>
                            <span className="text-white/25">·</span>
                            <span className="text-[#9BB09F]">
                              {file.reserveId === 'glacier_basin' ? 'Yukon Divide' : 'Timberline'}
                            </span>
                            <span className="text-white/25">·</span>
                            <span className="text-[#F2EFE9] font-medium">{file.locationName}</span>
                            {cloudIdSet.has(file.id) && (
                              <span className="inline-flex items-center gap-1 rounded border border-emerald-500/40 bg-emerald-950/50 px-1.5 py-0.5 text-[10px] font-semibold text-emerald-300">
                                <Cloud className="h-2.5 w-2.5" />
                                Cloud
                              </span>
                            )}
                          </div>
                          <div className="mt-1 truncate font-display text-base font-semibold text-[#F2EFE9]">
                            {file.houseName} (Lv {file.houseLevel}) · {file.weaponName}
                          </div>
                          <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-[#9BB09F] font-mono-tabular">
                            <span className="text-[#D49B35]">
                              {file.coins} {file.reserveId === 'glacier_basin' ? 'YN' : 'DC'}
                            </span>
                            <span className="text-white/25">·</span>
                            <span>{file.unlockedCallsCount} Calls</span>
                            <span className="text-white/25">·</span>
                            <span>{file.ownedVehiclesCount} Vehicles</span>
                            <span className="text-white/25">·</span>
                            <span>{file.trophies.length} Trophies</span>
                            {file.reserveBuckets?.timberline && file.reserveBuckets?.glacier_basin && (
                              <>
                                <span className="text-white/25">·</span>
                                <span className="text-emerald-300/90">
                                  Tim Lv{file.reserveBuckets.timberline.houseLevel} ({file.reserveBuckets.timberline.coins} DC) · Yuk Lv{file.reserveBuckets.glacier_basin.houseLevel} ({file.reserveBuckets.glacier_basin.coins} YN)
                                </span>
                              </>
                            )}
                          </div>
                        </div>
                      </button>

                      <div className="flex flex-col justify-center gap-1.5 shrink-0">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            onExportSaveFile(file);
                          }}
                          aria-label="Download backup json file"
                          title="Download .json Backup"
                          className="flex h-8 w-8 items-center justify-center rounded-lg border border-white/10 bg-[#111B15] text-[#9BB09F] hover:border-[#D49B35] hover:text-[#D49B35]"
                        >
                          <Download className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            if (pendingLoadFile?.id === file.id) setPendingLoadFile(null);
                            onDeleteSaveFile(file.id);
                          }}
                          aria-label="Delete save file"
                          title="Delete Save File"
                          className="flex h-8 w-8 items-center justify-center rounded-lg border border-white/10 bg-[#111B15] text-[#9BB09F] hover:border-[#C84B31] hover:text-[#C84B31]"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            <div className="mt-5 flex justify-end border-t border-white/10 pt-4">
              <button
                type="button"
                onClick={() => {
                  setContinueBrowserOpen(false);
                  setPendingLoadFile(null);
                }}
                className="rounded-xl border border-white/15 bg-[#17241C] px-4 py-2 text-xs font-medium text-[#F2EFE9] hover:border-white/30"
              >
                Back to Options
              </button>
            </div>
          </div>
        ) : (
          <>
            {/* Screen & HUD Layout (Auto Phone vs iPad/Desktop) */}
            <section className={isPhone ? 'mt-3.5' : 'mt-5'}>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-xs font-semibold tracking-wide text-[#9BB09F]">
                  Screen &amp; HUD Layout
                </h3>
                <span className="text-[11px] text-[#9BB09F]">
                  Detected: {deviceLayout.autoDetectedPhone ? 'Phone (Small Screen)' : 'iPad / Computer'}
                </span>
              </div>
              <div className="mt-2 grid grid-cols-3 gap-2">
                {(
                  [
                    { id: 'auto', label: 'Auto Detect', sub: deviceLayout.autoDetectedPhone ? 'Using Phone' : 'Using Standard' },
                    { id: 'phone', label: 'Phone Mode', sub: 'Mini Buttons' },
                    { id: 'standard', label: 'iPad / PC', sub: 'Standard HUD' },
                  ] as Array<{ id: HudLayoutPreference; label: string; sub: string }>
                ).map((opt) => {
                  const active = (settings.hudLayout ?? 'auto') === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => set('hudLayout', opt.id)}
                      className={`flex flex-col items-start rounded-xl border text-left transition-colors ${
                        isPhone ? 'px-2.5 py-2' : 'px-3 py-2.5'
                      } ${
                        active
                          ? 'border-[#D49B35] bg-[#D49B35]/15'
                          : 'border-white/10 bg-[#17241C] hover:border-white/25'
                      }`}
                    >
                      <span className={`font-display font-semibold text-[#F2EFE9] ${isPhone ? 'text-xs' : 'text-sm'}`}>
                        {opt.label}
                      </span>
                      <span className="text-[10px] text-[#9BB09F]">{opt.sub}</span>
                    </button>
                  );
                })}
              </div>
            </section>

            {/* 3 Changeable Controls */}
            <section className={`border-t border-white/10 ${isPhone ? 'mt-3.5 pt-3.5' : 'mt-5 pt-5'}`}>
              <h3 className="text-xs font-semibold tracking-wide text-[#9BB09F]">
                Control Mode (3 Changeable Presets)
              </h3>
              <div className={`mt-2 grid sm:grid-cols-3 ${isPhone ? 'gap-2' : 'gap-3'}`}>
                {CONTROL_SCHEMES.map((item) => {
                  const active = settings.scheme === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => set('scheme', item.id)}
                      className={`flex flex-col items-start rounded-xl border text-left transition-colors ${
                        isPhone ? 'p-2.5' : 'p-3.5'
                      } ${
                        active
                          ? 'border-[#D49B35] bg-[#D49B35]/15'
                          : 'border-white/10 bg-[#17241C] hover:border-white/25'
                      }`}
                    >
                      <div className="flex w-full items-center justify-between">
                        {item.icon}
                        <span className="text-[11px] font-medium text-[#D49B35]">{item.tag}</span>
                      </div>
                      <span className={`mt-1.5 font-display font-semibold text-[#F2EFE9] ${isPhone ? 'text-sm' : 'text-base'}`}>
                        {item.title}
                      </span>
                      <span className={`mt-1 leading-relaxed text-[#9BB09F] ${isPhone ? 'text-[11px]' : 'text-xs'}`}>
                        {item.desc}
                      </span>
                    </button>
                  );
                })}
              </div>
            </section>

            {/* Graphics Quality & Smoothness */}
            <section className={`border-t border-white/10 ${isPhone ? 'mt-3.5 pt-3.5' : 'mt-5 pt-5'}`}>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-xs font-semibold tracking-wide text-[#9BB09F]">
                  Graphics Quality &amp; Smoothness
                </h3>
                {!isPhone && (
                  <span className="text-[11px] text-[#9BB09F]">
                    Quick-switch Balanced / Ultra Smooth anytime on the top HUD bar
                  </span>
                )}
              </div>
              <div className={`mt-2 grid sm:grid-cols-3 ${isPhone ? 'gap-2' : 'gap-3'}`}>
                {GRAPHICS_PRESETS.map((item) => {
                  const active = (settings.graphicsQuality ?? 'balanced') === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => set('graphicsQuality', item.id)}
                      className={`flex flex-col items-start rounded-xl border text-left transition-colors ${
                        isPhone ? 'p-2.5' : 'p-3.5'
                      } ${
                        active
                          ? item.id === 'ultra_smooth'
                            ? 'border-[#6AB8E8] bg-[#6AB8E8]/15'
                            : 'border-[#D49B35] bg-[#D49B35]/15'
                          : 'border-white/10 bg-[#17241C] hover:border-white/25'
                      }`}
                    >
                      <div className="flex w-full items-center justify-between">
                        {item.icon}
                        <span
                          className={`text-[11px] font-medium ${
                            item.id === 'ultra_smooth' ? 'text-[#6AB8E8]' : 'text-[#D49B35]'
                          }`}
                        >
                          {item.tag}
                        </span>
                      </div>
                      <span className={`mt-1.5 font-display font-semibold text-[#F2EFE9] ${isPhone ? 'text-sm' : 'text-base'}`}>
                        {item.title}
                      </span>
                      <span className={`mt-1 leading-relaxed text-[#9BB09F] ${isPhone ? 'text-[11px]' : 'text-xs'}`}>
                        {item.desc}
                      </span>
                    </button>
                  );
                })}
              </div>

              <button
                type="button"
                onClick={() => set('autoResolutionScale', !(settings.autoResolutionScale ?? true))}
                className="mt-2.5 flex w-full items-center justify-between rounded-xl border border-white/10 bg-[#17241C] px-3.5 py-2 text-left text-xs hover:border-white/25"
              >
                <div>
                  <div className="font-medium text-[#F2EFE9]">FPS-Adaptive Resolution Scaling</div>
                  <div className="text-[11px] text-[#9BB09F]">
                    Slightly lowers render resolution scale during heavy scenes to keep FPS smooth.
                  </div>
                </div>
                <span className="ml-3 shrink-0 font-semibold text-[#D49B35]">
                  {settings.autoResolutionScale ?? true ? 'On' : 'Off'}
                </span>
              </button>
            </section>

            {/* Save Files, Continue & 2-Step Complete Restart */}
            <section className={`border-t border-white/10 ${isPhone ? 'mt-3.5 pt-3.5' : 'mt-5 pt-5'}`}>
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-semibold tracking-wide text-[#9BB09F]">
                  Career Save Files, Backup &amp; Restart
                </h3>
                {savedNotice && (
                  <span className="flex items-center gap-1 text-xs font-semibold text-emerald-400">
                    <Check className="h-3.5 w-3.5" />
                    Saved to file!
                  </span>
                )}
              </div>

              <div className="mt-2.5 grid gap-2 sm:grid-cols-2">
                <button
                  type="button"
                  onClick={handleSaveClick}
                  className="flex items-center justify-center gap-2 rounded-xl border border-emerald-500/45 bg-emerald-950/40 px-3.5 py-2.5 text-xs font-semibold text-emerald-300 hover:border-emerald-400 hover:bg-emerald-900/45 transition-colors whitespace-nowrap"
                >
                  <Save className="h-4 w-4" />
                  <span>Save to File</span>
                </button>

                {onSaveAndDownload && (
                  <button
                    type="button"
                    onClick={() => {
                      onSaveAndDownload();
                      setSavedNotice(true);
                      window.setTimeout(() => setSavedNotice(false), 2400);
                    }}
                    className="flex items-center justify-center gap-2 rounded-xl border border-[#6AB8E8]/50 bg-[#6AB8E8]/15 px-3.5 py-2.5 text-xs font-semibold text-[#9FD5F7] hover:bg-[#6AB8E8]/25 transition-colors whitespace-nowrap"
                  >
                    <Download className="h-4 w-4" />
                    <span>Save &amp; Download (.json)</span>
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => setContinueBrowserOpen(true)}
                  className="flex items-center justify-center gap-2 rounded-xl border border-[#D49B35]/50 bg-[#D49B35]/15 px-3.5 py-2.5 text-xs font-semibold text-[#D49B35] hover:bg-[#D49B35]/25 transition-colors whitespace-nowrap"
                >
                  <FolderOpen className="h-4 w-4" />
                  <span>Continue / Import ({saveFiles.length})</span>
                </button>

                <button
                  type="button"
                  onClick={() => setConfirmRestart(true)}
                  className="flex items-center justify-center gap-2 rounded-xl border border-[#C84B31]/55 bg-[#C84B31]/15 px-3.5 py-2.5 text-xs font-semibold text-[#E87A64] hover:bg-[#C84B31]/25 transition-colors whitespace-nowrap"
                >
                  <RotateCcw className="h-4 w-4" />
                  <span>Complete Restart</span>
                </button>
              </div>

              {cloudBar}

              {confirmRestart && (
                <div className="mt-3 flex flex-col gap-3 rounded-xl border border-[#C84B31] bg-[#241310] p-4 sm:flex-row sm:items-center sm:justify-between">
                  <div>
                    <div className="font-display text-sm font-semibold text-[#F2EFE9]">
                      Complete Restart — Are you sure?
                    </div>
                    <p className="mt-0.5 text-xs text-[#E2B5AC]">
                      Resets coins, weapons, lodge, calls, and vehicles to a fresh start. Your saved
                      files in Continue remain safe.
                    </p>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => setConfirmRestart(false)}
                      className="rounded-lg border border-white/15 bg-[#17241C] px-4 py-2 text-xs font-medium text-[#F2EFE9] hover:border-white/35"
                    >
                      No
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setConfirmRestart(false);
                        onCompleteRestart();
                        onClose();
                      }}
                      className="rounded-lg bg-[#C84B31] px-4 py-2 text-xs font-semibold text-white hover:bg-[#d8583d]"
                    >
                      Yes, Restart
                    </button>
                  </div>
                </div>
              )}
            </section>

            {/* Calibration & Sensitivity */}
            <section className="mt-5 grid gap-4 border-t border-white/10 pt-5 sm:grid-cols-2">
              <label className="flex flex-col gap-2 text-xs">
                <div className="flex justify-between text-[#9BB09F]">
                  <span>Aim & Look Sensitivity</span>
                  <span className="font-mono-tabular text-[#F2EFE9]">
                    {settings.aimSensitivity.toFixed(2)}x
                  </span>
                </div>
                <input
                  type="range"
                  min="0.4"
                  max="2.0"
                  step="0.05"
                  value={settings.aimSensitivity}
                  onChange={(e) => set('aimSensitivity', parseFloat(e.target.value))}
                  className="accent-[#D49B35]"
                />
              </label>

              <label className="flex flex-col gap-2 text-xs">
                <div className="flex justify-between text-[#9BB09F]">
                  <span>Gyro Motion Sensitivity</span>
                  <span className="font-mono-tabular text-[#F2EFE9]">
                    {settings.gyroSensitivity.toFixed(2)}x
                  </span>
                </div>
                <input
                  type="range"
                  min="0.4"
                  max="2.0"
                  step="0.05"
                  value={settings.gyroSensitivity}
                  onChange={(e) => set('gyroSensitivity', parseFloat(e.target.value))}
                  className="accent-[#D49B35]"
                />
              </label>
            </section>

            {/* Toggles */}
            <section className="mt-5 grid gap-2.5 sm:grid-cols-2">
              <button
                type="button"
                onClick={() => set('swapHands', !settings.swapHands)}
                className="flex items-center justify-between rounded-xl border border-white/10 bg-[#17241C] px-3.5 py-2.5 text-xs"
              >
                <span>Swap Left / Right Controls</span>
                <span className="font-semibold text-[#D49B35]">
                  {settings.swapHands ? 'On' : 'Off'}
                </span>
              </button>

              <button
                type="button"
                onClick={() => set('invertY', !settings.invertY)}
                className="flex items-center justify-between rounded-xl border border-white/10 bg-[#17241C] px-3.5 py-2.5 text-xs"
              >
                <span>Invert Vertical Pitch</span>
                <span className="font-semibold text-[#D49B35]">
                  {settings.invertY ? 'On' : 'Off'}
                </span>
              </button>

              <button
                type="button"
                onClick={() => set('aimAssist', !settings.aimAssist)}
                className="flex items-center justify-between rounded-xl border border-white/10 bg-[#17241C] px-3.5 py-2.5 text-xs"
              >
                <span>Scope Target Slowdown</span>
                <span className="font-semibold text-[#D49B35]">
                  {settings.aimAssist ? 'On' : 'Off'}
                </span>
              </button>

              <button
                type="button"
                onClick={() => set('soundEnabled', !settings.soundEnabled)}
                className="flex items-center justify-between rounded-xl border border-white/10 bg-[#17241C] px-3.5 py-2.5 text-xs"
              >
                <span className="flex items-center gap-2">
                  {settings.soundEnabled ? (
                    <Volume2 className="h-4 w-4 text-[#D49B35]" />
                  ) : (
                    <VolumeX className="h-4 w-4 text-[#9BB09F]" />
                  )}
                  Wilderness Audio
                </span>
                <span className="font-semibold text-[#D49B35]">
                  {settings.soundEnabled ? 'On' : 'Muted'}
                </span>
              </button>
            </section>

            {/* Time of Day + Gyro + Install */}
            <section className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-white/10 pt-5">
              <div className="flex flex-wrap items-center gap-1.5">
                <Sun className="mr-1 h-4 w-4 text-[#D49B35]" />
                {(['dawn', 'golden', 'dusk', 'night'] as TimeOfDay[]).map((tod) => (
                  <button
                    key={tod}
                    type="button"
                    onClick={() => onChangeTimeOfDay(tod)}
                    className={`rounded-lg px-3 py-1.5 text-xs font-medium capitalize transition-colors ${
                      timeOfDay === tod
                        ? 'bg-[#D49B35] text-[#0D1410]'
                        : 'border border-white/10 bg-[#17241C] text-[#9BB09F] hover:text-white'
                    }`}
                  >
                    {tod}
                  </button>
                ))}
                <span className="ml-1 text-[11px] text-[#9BB09F]">(5m Day / 5m Night)</span>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {gyroSupported && (
                  <button
                    type="button"
                    onClick={gyroActive ? onRecenterGyro : onEnableGyro}
                    className="rounded-lg border border-white/15 bg-[#17241C] px-3 py-2 text-xs font-medium text-[#F2EFE9] hover:border-white/30"
                  >
                    {gyroActive ? 'Re-Center Gyro' : 'Enable Motion Gyro'}
                  </button>
                )}
                <PWAInstallButton />
                <button
                  type="button"
                  onClick={onClose}
                  className="rounded-xl bg-[#D49B35] px-5 py-2 text-xs font-semibold text-[#0D1410]"
                >
                  Resume Hunt
                </button>
              </div>
            </section>
          </>
        )}
      </div>
    </div>
  );
};
