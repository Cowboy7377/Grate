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
  AnimalSpawnDensity,
  ControlScheme,
  ControlSettings,
  GraphicsQuality,
  HudLayoutPreference,
  SavedGameFile,
  TimeOfDay,
} from '../types/game';
import { PWAInstallButton } from './OfflineBadge';
import { TouchLayoutCustomizerModal } from './TouchLayoutCustomizerModal';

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
    title: 'Performance',
    tag: '60 FPS Ultra-Smooth',
    desc: 'Optimized rendering & streamlined vegetation density for maximum frame rate on mobile & laptop.',
    icon: <Gauge className="h-4 w-4 text-[#D49B35]" />,
  },
  {
    id: 'balanced',
    title: 'Balanced',
    tag: 'High Fidelity',
    desc: 'Full terrain lighting, wildlife shadows, and atmospheric trees with rock-solid frame rates.',
    icon: <Sparkles className="h-4 w-4 text-[#D49B35]" />,
  },
  {
    id: 'high',
    title: 'Cinematic Ultra',
    tag: 'Max Visuals',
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
  const [continueBrowserOpen, setContinueBrowserOpen] = useState(false);
  const [confirmRestart, setConfirmRestart] = useState(false);
  const [importJsonText, setImportJsonText] = useState('');
  const [importError, setImportError] = useState<string | null>(null);
  const [savedNotice, setSavedNotice] = useState(false);
  const [touchCustomizerOpen, setTouchCustomizerOpen] = useState(false);

  const fileInputRef = useRef<HTMLInputElement>(null);

  if (!open) return null;

  const isPhone = deviceLayout.isPhone;
  const isPhoneLandscape = deviceLayout.isPhoneLandscape;

  const set = <K extends keyof ControlSettings>(key: K, val: ControlSettings[K]) => {
    onUpdateSettings({ ...settings, [key]: val });
  };

  const spawnDensity: AnimalSpawnDensity = settings.spawnDensity ?? 'normal';
  const currentFov = Math.round(Math.min(120, Math.max(60, settings.fov ?? 75)));
  const touchSens = Math.min(4.0, Math.max(0.5, settings.touchSensitivity ?? 1.8));
  const fovPresets = [60, 75, 90, 105, 120];

  const cloudBar = (
    <div
      className={`mt-3 flex flex-col gap-2.5 rounded-xl border border-white/10 bg-[#17241C] sm:flex-row sm:items-center sm:justify-between ${
        isPhone ? 'p-3' : 'mt-4 p-4'
      }`}
    >
      <div className="flex items-center gap-2.5 min-w-0">
        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#D49B35]/20 text-[#D49B35]">
          <Cloud className="h-4 w-4" />
        </div>
        <div className="min-w-0">
          <div className="truncate text-xs font-semibold text-[#F2EFE9]">
            {cloudEmail ? `Signed in as ${cloudEmail}` : 'Cloud Save Sync'}
          </div>
          <div className="text-[11px] text-[#9BB09F]">
            {cloudSyncStatus === 'synced' && 'Cloud saves up to date'}
            {cloudSyncStatus === 'syncing' && 'Syncing with cloud...'}
            {cloudSyncStatus === 'error' && 'Sync connection offline / error'}
            {cloudSyncStatus === 'signed_out' && 'Sign in to back up saves across devices'}
          </div>
        </div>
      </div>
      <div className="flex items-center gap-2 shrink-0">
        {cloudEmail ? (
          <button
            type="button"
            onClick={onSignOutCloud}
            className="flex min-h-[40px] w-full items-center justify-center gap-1.5 rounded-lg border border-white/15 bg-[#0D1410] px-3.5 py-2 text-xs font-medium text-[#F2EFE9] hover:border-white/30 sm:w-auto whitespace-nowrap"
          >
            <LogOut className="h-3.5 w-3.5" />
            <span>Sign Out</span>
          </button>
        ) : (
          <button
            type="button"
            onClick={onSignInCloud}
            className="flex min-h-[40px] w-full items-center justify-center gap-1.5 rounded-lg bg-[#D49B35] px-4 py-2 text-xs font-semibold text-[#0D1410] hover:bg-[#e0a840] sm:w-auto whitespace-nowrap"
          >
            <LogIn className="h-3.5 w-3.5" />
            <span>Sign In / Cloud Backup</span>
          </button>
        )}
      </div>
    </div>
  );

  return (
    <div
      className={`fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-md ${
        isPhone ? 'p-2' : 'p-4'
      }`}
    >
      {touchCustomizerOpen && (
        <TouchLayoutCustomizerModal
          open={touchCustomizerOpen}
          deviceLayout={deviceLayout}
          onClose={() => setTouchCustomizerOpen(false)}
        />
      )}

      <div
        className={`relative flex w-full max-w-3xl flex-col overflow-y-auto border border-white/15 bg-[#0D1410] text-[#F2EFE9] shadow-2xl ${
          isPhone
            ? 'max-h-[94dvh] rounded-2xl p-3.5'
            : 'max-h-[90vh] rounded-3xl p-6 sm:p-8'
        }`}
      >
        {/* Top Header */}
        <div
          className={`flex items-center justify-between gap-2 border-b border-white/10 ${
            isPhone ? 'pb-3' : 'pb-4'
          }`}
        >
          <div className="min-w-0">
            <h2
              className={`font-display font-bold tracking-wide text-[#F2EFE9] truncate ${
                isPhone ? 'text-lg' : 'text-xl'
              }`}
            >
              {continueBrowserOpen ? 'Continue / Saved Games' : 'Hunting Settings & Career'}
            </h2>
            {!isPhone && (
              <p className="text-xs text-[#9BB09F]">
                {continueBrowserOpen
                  ? 'Load or export career save files stored in browser local storage.'
                  : 'Configure control scheme, FOV, touch sensitivity, graphics & cloud sync.'}
              </p>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Settings"
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-white/10 bg-[#17241C] text-[#9BB09F] hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {continueBrowserOpen ? (
          <div className={`flex flex-col gap-3 ${isPhone ? 'mt-3' : 'mt-5 gap-4'}`}>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <button
                type="button"
                onClick={() => setContinueBrowserOpen(false)}
                className="flex min-h-[38px] items-center gap-1.5 text-xs font-medium text-[#D49B35] hover:underline whitespace-nowrap"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                <span>Back to Settings</span>
              </button>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="flex min-h-[38px] items-center gap-1.5 rounded-xl border border-white/15 bg-[#17241C] px-3 py-2 text-xs font-medium text-[#F2EFE9] hover:border-white/30 whitespace-nowrap"
                >
                  <Upload className="h-3.5 w-3.5" />
                  <span>Import .json</span>
                </button>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".json"
                  className="hidden"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (!file) return;
                    const reader = new FileReader();
                    reader.onload = (ev) => {
                      const text = ev.target?.result as string;
                      if (text) {
                        const imported = onImportSaveFile(text);
                        if (imported) {
                          setImportError(null);
                        } else {
                          setImportError('Invalid save file format.');
                        }
                      }
                    };
                    reader.readAsText(file);
                    e.target.value = '';
                  }}
                />
              </div>
            </div>

            {importError && (
              <div className="rounded-xl border border-[#C84B31] bg-[#C84B31]/15 p-3 text-xs text-[#E87A64]">
                {importError}
              </div>
            )}

            <div className="flex max-h-[55dvh] flex-col gap-2.5 overflow-y-auto pr-1">
              {saveFiles.length === 0 ? (
                <div className="py-10 text-center text-xs text-[#9BB09F]">
                  No saved files found in browser storage. Click &quot;Save Game&quot; to create a save point.
                </div>
              ) : (
                saveFiles.map((sf) => (
                  <div
                    key={sf.id}
                    className={`flex flex-col gap-2 rounded-2xl border border-white/10 bg-[#17241C] sm:flex-row sm:items-center sm:justify-between ${
                      isPhone ? 'p-3' : 'p-4'
                    }`}
                  >
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-display text-sm font-bold text-[#F2EFE9] capitalize">
                          {sf.reserveId.replace('_', ' ')} Reserve
                        </span>
                        <span className="rounded bg-[#D49B35]/20 px-2 py-0.5 text-[10px] font-semibold text-[#D49B35]">
                          Level {sf.houseLevel} Lodge
                        </span>
                      </div>
                      <div className="mt-1 text-xs text-[#9BB09F]">
                        Saved: {formatSaveTimestamp(sf.savedAt)} · Coins: {sf.coins} DC
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          onLoadSaveFile(sf);
                          setContinueBrowserOpen(false);
                          onClose();
                        }}
                        className="min-h-[38px] rounded-xl bg-[#D49B35] px-4 py-2 text-xs font-bold text-[#0D1410] hover:bg-[#e0a840] whitespace-nowrap"
                      >
                        Load Save
                      </button>
                      <button
                        type="button"
                        onClick={() => onExportSaveFile(sf)}
                        className="flex min-h-[38px] items-center gap-1 rounded-xl border border-white/15 bg-[#0D1410] px-3 py-2 text-xs font-medium text-[#F2EFE9] hover:border-white/30 whitespace-nowrap"
                      >
                        <Download className="h-3.5 w-3.5" />
                        <span>Export</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => onDeleteSaveFile(sf.id)}
                        className="flex h-[38px] w-[38px] items-center justify-center rounded-xl border border-[#C84B31]/40 bg-[#C84B31]/10 text-[#E87A64] hover:bg-[#C84B31]/25"
                        title="Delete save"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        ) : (
          <>
            {/* Control Scheme Selector */}
            <section className={isPhone ? 'mt-3.5' : 'mt-5'}>
              <h3 className="text-xs font-semibold uppercase tracking-wider text-[#9BB09F]">
                Control Scheme
              </h3>
              <div
                className={`mt-2.5 grid ${
                  isPhoneLandscape
                    ? 'grid-cols-3 gap-2'
                    : isPhone
                      ? 'grid-cols-1 gap-2'
                      : 'gap-3 sm:grid-cols-3'
                }`}
              >
                {CONTROL_SCHEMES.map((sch) => {
                  const active = settings.scheme === sch.id;
                  return (
                    <button
                      key={sch.id}
                      type="button"
                      onClick={() => set('scheme', sch.id)}
                      className={`flex flex-col text-left rounded-2xl border transition-all ${
                        isPhone ? 'p-3' : 'p-4'
                      } ${
                        active
                          ? 'border-[#D49B35] bg-[#D49B35]/15 shadow-lg'
                          : 'border-white/10 bg-[#17241C] hover:border-white/25'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-1.5">
                        <div className="flex items-center gap-2 font-display text-sm font-bold text-[#F2EFE9]">
                          {sch.icon}
                          <span>{sch.title}</span>
                        </div>
                        {active && <Check className="h-4 w-4 shrink-0 text-[#D49B35]" />}
                      </div>
                      <div className="mt-1 text-[11px] font-medium text-[#D49B35]">{sch.tag}</div>
                      {!isPhoneLandscape && (
                        <p className="mt-1 text-[11px] leading-relaxed text-[#9BB09F]">{sch.desc}</p>
                      )}
                    </button>
                  );
                })}
              </div>

              {(settings.scheme === 'touch' || settings.scheme === 'both') && (
                <div
                  className={`mt-2.5 flex flex-col gap-2.5 rounded-xl border border-[#D49B35]/40 bg-[#D49B35]/10 sm:flex-row sm:items-center sm:justify-between ${
                    isPhone ? 'p-3' : 'px-4 py-3'
                  }`}
                >
                  <div className="min-w-0">
                    <div className="text-xs font-bold text-[#F2EFE9]">
                      Touch Screen Layout &amp; Button Sizing
                    </div>
                    <div className="text-[11px] text-[#9BB09F]">
                      Reposition &amp; scale joystick, jump, sprint, and fire buttons for{' '}
                      {isPhoneLandscape ? 'horizontal' : isPhone ? 'vertical' : 'this'} view.
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setTouchCustomizerOpen(true)}
                    className="flex min-h-[40px] shrink-0 items-center justify-center gap-1.5 rounded-xl bg-[#D49B35] px-4 py-2 text-xs font-bold text-[#0D1410] hover:bg-[#e0a840] whitespace-nowrap"
                  >
                    <Smartphone className="h-4 w-4" />
                    <span>Customize Screen</span>
                  </button>
                </div>
              )}
            </section>

            {/* Graphics Quality */}
            <section className={`border-t border-white/10 ${isPhone ? 'mt-4 pt-3.5' : 'mt-5 pt-5'}`}>
              <h3 className="text-xs font-semibold uppercase tracking-wider text-[#9BB09F]">
                Graphics Quality &amp; Performance
              </h3>
              <div
                className={`mt-2.5 grid ${
                  isPhoneLandscape
                    ? 'grid-cols-3 gap-2'
                    : isPhone
                      ? 'grid-cols-1 gap-2'
                      : 'gap-3 sm:grid-cols-3'
                }`}
              >
                {GRAPHICS_PRESETS.map((gp) => {
                  const active = settings.graphicsQuality === gp.id;
                  return (
                    <button
                      key={gp.id}
                      type="button"
                      onClick={() => set('graphicsQuality', gp.id)}
                      className={`flex flex-col text-left rounded-2xl border transition-all ${
                        isPhone ? 'p-3' : 'p-4'
                      } ${
                        active
                          ? 'border-[#D49B35] bg-[#D49B35]/15 shadow-lg'
                          : 'border-white/10 bg-[#17241C] hover:border-white/25'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-1.5">
                        <div className="flex items-center gap-2 font-display text-sm font-bold text-[#F2EFE9]">
                          {gp.icon}
                          <span>{gp.title}</span>
                        </div>
                        {active && <Check className="h-4 w-4 shrink-0 text-[#D49B35]" />}
                      </div>
                      <div className="mt-1 text-[11px] font-medium text-[#D49B35]">{gp.tag}</div>
                      {!isPhoneLandscape && (
                        <p className="mt-1 text-[11px] leading-relaxed text-[#9BB09F]">{gp.desc}</p>
                      )}
                    </button>
                  );
                })}
              </div>
            </section>

            {/* Animal Spawn Density Toggle */}
            <section className={`border-t border-white/10 ${isPhone ? 'mt-4 pt-3.5' : 'mt-5 pt-5'}`}>
              <h3 className="text-xs font-semibold uppercase tracking-wider text-[#9BB09F]">
                Animal Spawning Density
              </h3>
              <div
                className={`mt-2.5 grid ${
                  isPhoneLandscape
                    ? 'grid-cols-2 gap-2'
                    : isPhone
                      ? 'grid-cols-1 gap-2'
                      : 'gap-3 sm:grid-cols-2'
                }`}
              >
                <button
                  type="button"
                  onClick={() => set('spawnDensity', 'normal')}
                  className={`flex flex-col text-left rounded-2xl border transition-all ${
                    isPhone ? 'p-3' : 'p-4'
                  } ${
                    spawnDensity === 'normal'
                      ? 'border-[#D49B35] bg-[#D49B35]/15 shadow-lg'
                      : 'border-white/10 bg-[#17241C] hover:border-white/25'
                  }`}
                >
                  <div className="flex items-center justify-between gap-1.5">
                    <span className="font-display text-sm font-bold text-[#F2EFE9]">
                      Normal Spawning
                    </span>
                    {spawnDensity === 'normal' && <Check className="h-4 w-4 shrink-0 text-[#D49B35]" />}
                  </div>
                  <p className="mt-1 text-[11px] leading-relaxed text-[#9BB09F]">
                    Standard wildlife populations across all biomes and reserves.
                  </p>
                </button>

                <button
                  type="button"
                  onClick={() => set('spawnDensity', 'hard')}
                  className={`flex flex-col text-left rounded-2xl border transition-all ${
                    isPhone ? 'p-3' : 'p-4'
                  } ${
                    spawnDensity === 'hard'
                      ? 'border-[#D49B35] bg-[#D49B35]/15 shadow-lg'
                      : 'border-white/10 bg-[#17241C] hover:border-white/25'
                  }`}
                >
                  <div className="flex items-center justify-between gap-1.5">
                    <span className="font-display text-sm font-bold text-[#F2EFE9]">
                      Hard Spawning (Fewer Animals)
                    </span>
                    {spawnDensity === 'hard' && <Check className="h-4 w-4 shrink-0 text-[#D49B35]" />}
                  </div>
                  <p className="mt-1 text-[11px] leading-relaxed text-[#9BB09F]">
                    Significantly lower animal density for an extreme challenging realistic hunt.
                  </p>
                </button>
              </div>
            </section>

            {/* Career Save Actions */}
            <section className={`border-t border-white/10 ${isPhone ? 'mt-4 pt-3.5' : 'mt-5 pt-5'}`}>
              <div
                className={
                  isPhone && !isPhoneLandscape
                    ? 'grid grid-cols-2 gap-2'
                    : 'flex flex-wrap items-center gap-2.5'
                }
              >
                <button
                  type="button"
                  onClick={() => {
                    onSaveGame();
                    setSavedNotice(true);
                    window.setTimeout(() => setSavedNotice(false), 2400);
                  }}
                  className="flex min-h-[40px] items-center justify-center gap-1.5 rounded-xl bg-[#D49B35] px-3.5 py-2 text-xs font-bold text-[#0D1410] hover:bg-[#e0a840] transition-colors whitespace-nowrap"
                >
                  <Save className="h-4 w-4 shrink-0" />
                  <span>{savedNotice ? 'Game Saved!' : 'Save Game'}</span>
                </button>

                {onSaveAndDownload && (
                  <button
                    type="button"
                    onClick={() => {
                      onSaveAndDownload();
                      setSavedNotice(true);
                      window.setTimeout(() => setSavedNotice(false), 2400);
                    }}
                    className="flex min-h-[40px] items-center justify-center gap-1.5 rounded-xl border border-[#6AB8E8]/50 bg-[#6AB8E8]/15 px-3 py-2 text-xs font-semibold text-[#9FD5F7] transition-colors hover:bg-[#6AB8E8]/25 whitespace-nowrap"
                  >
                    <Download className="h-4 w-4 shrink-0" />
                    <span>{isPhone ? 'Export .json' : 'Save & Download (.json)'}</span>
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => setContinueBrowserOpen(true)}
                  className="flex min-h-[40px] items-center justify-center gap-1.5 rounded-xl border border-[#D49B35]/50 bg-[#D49B35]/15 px-3 py-2 text-xs font-semibold text-[#D49B35] hover:bg-[#D49B35]/25 transition-colors whitespace-nowrap"
                >
                  <FolderOpen className="h-4 w-4 shrink-0" />
                  <span>Load / Import ({saveFiles.length})</span>
                </button>

                <button
                  type="button"
                  onClick={() => setConfirmRestart(true)}
                  className="flex min-h-[40px] items-center justify-center gap-1.5 rounded-xl border border-[#C84B31]/55 bg-[#C84B31]/15 px-3 py-2 text-xs font-semibold text-[#E87A64] hover:bg-[#C84B31]/25 transition-colors whitespace-nowrap"
                >
                  <RotateCcw className="h-4 w-4 shrink-0" />
                  <span>Restart</span>
                </button>
              </div>

              {cloudBar}

              {confirmRestart && (
                <div className="mt-3 flex flex-col gap-3 rounded-xl border border-[#C84B31] bg-[#241310] p-3.5 sm:flex-row sm:items-center sm:justify-between">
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
                      className="min-h-[38px] rounded-lg border border-white/15 bg-[#17241C] px-4 py-2 text-xs font-medium text-[#F2EFE9] hover:border-white/35"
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
                      className="min-h-[38px] rounded-lg bg-[#C84B31] px-4 py-2 text-xs font-semibold text-white hover:bg-[#d8583d]"
                    >
                      Yes, Restart
                    </button>
                  </div>
                </div>
              )}
            </section>

            {/* Calibration, FOV & Sensitivity */}
            <section
              className={`grid border-t border-white/10 ${
                isPhoneLandscape
                  ? 'mt-4 grid-cols-2 gap-3 pt-3.5'
                  : isPhone
                    ? 'mt-4 grid-cols-1 gap-3 pt-3.5'
                    : 'mt-5 gap-4 pt-5 sm:grid-cols-2'
              }`}
            >
              {/* Field of View (FOV) Slider Bar (60 - 120, default 75) */}
              <div
                className={`flex flex-col gap-2 rounded-2xl border border-white/10 bg-[#17241C] p-3.5 ${
                  isPhoneLandscape || !isPhone ? 'col-span-2' : ''
                }`}
              >
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span className="font-semibold text-[#F2EFE9]">Field of View (FOV)</span>
                  <div className="flex items-center gap-2">
                    {currentFov === 75 && (
                      <span className="text-[10px] font-medium text-[#9BB09F]">Default</span>
                    )}
                    <span className="font-mono-tabular font-bold text-[#D49B35]">
                      {currentFov}°
                    </span>
                  </div>
                </div>
                <input
                  type="range"
                  min="60"
                  max="120"
                  step="1"
                  aria-label="Field of View (FOV)"
                  value={currentFov}
                  onChange={(e) => set('fov', parseInt(e.target.value, 10))}
                  className="w-full cursor-pointer accent-[#D49B35]"
                />
                <div className="flex flex-wrap items-center justify-between gap-1.5 text-[10px] text-[#9BB09F]">
                  <span>60° Narrow</span>
                  <div className="flex flex-wrap items-center gap-1">
                    {fovPresets.map((preset) => (
                      <button
                        key={preset}
                        type="button"
                        onClick={() => set('fov', preset)}
                        className={`min-h-[30px] rounded-lg border px-2 py-0.5 font-mono-tabular text-[11px] font-semibold transition-colors ${
                          currentFov === preset
                            ? 'border-[#D49B35] bg-[#D49B35] text-[#0D1410]'
                            : 'border-white/15 bg-[#0D1410] text-[#9BB09F] hover:text-[#F2EFE9]'
                        }`}
                      >
                        {preset}°
                      </button>
                    ))}
                  </div>
                  <span>120° Wide</span>
                </div>
              </div>

              {/* Dedicated Touch Look Sensitivity */}
              <label className="flex flex-col gap-2 rounded-2xl border border-white/10 bg-[#17241C] p-3.5 text-xs">
                <div className="flex justify-between gap-2 text-[#9BB09F]">
                  <span className="font-medium text-[#F2EFE9]">Touch Look Sensitivity</span>
                  <span className="font-mono-tabular font-semibold text-[#D49B35]">
                    {touchSens.toFixed(2)}x
                  </span>
                </div>
                <input
                  type="range"
                  min="0.5"
                  max="4.0"
                  step="0.05"
                  aria-label="Touch Look Sensitivity"
                  value={touchSens}
                  onChange={(e) => set('touchSensitivity', parseFloat(e.target.value))}
                  className="w-full cursor-pointer accent-[#D49B35]"
                />
                <div className="flex justify-between text-[10px] text-[#9BB09F]">
                  <span>0.50x Precision</span>
                  <span>1.80x Default</span>
                  <span>4.00x Ultra Fast</span>
                </div>
              </label>

              {/* Aim & Look Sensitivity (Mouse / Pad) */}
              <label className="flex flex-col gap-2 rounded-2xl border border-white/10 bg-[#17241C] p-3.5 text-xs">
                <div className="flex justify-between gap-2 text-[#9BB09F]">
                  <span className="font-medium text-[#F2EFE9]">Mouse &amp; Pad Sensitivity</span>
                  <span className="font-mono-tabular font-semibold text-[#F2EFE9]">
                    {settings.aimSensitivity.toFixed(2)}x
                  </span>
                </div>
                <input
                  type="range"
                  min="0.4"
                  max="3.0"
                  step="0.05"
                  aria-label="Mouse and Pad Sensitivity"
                  value={settings.aimSensitivity}
                  onChange={(e) => set('aimSensitivity', parseFloat(e.target.value))}
                  className="w-full cursor-pointer accent-[#D49B35]"
                />
                <div className="flex justify-between text-[10px] text-[#9BB09F]">
                  <span>0.40x Slow</span>
                  <span>1.00x Default</span>
                  <span>3.00x Fast</span>
                </div>
              </label>

              <label
                className={`flex flex-col gap-2 text-xs ${
                  isPhoneLandscape || !isPhone ? 'col-span-2' : ''
                }`}
              >
                <div className="flex justify-between text-[#9BB09F]">
                  <span>Gyro Motion Sensitivity</span>
                  <span className="font-mono-tabular text-[#F2EFE9]">
                    {settings.gyroSensitivity.toFixed(2)}x
                  </span>
                </div>
                <input
                  type="range"
                  min="0.4"
                  max="2.5"
                  step="0.05"
                  aria-label="Gyro Motion Sensitivity"
                  value={settings.gyroSensitivity}
                  onChange={(e) => set('gyroSensitivity', parseFloat(e.target.value))}
                  className="w-full cursor-pointer accent-[#D49B35]"
                />
              </label>
            </section>

            {/* Toggles */}
            <section
              className={`grid ${
                isPhoneLandscape
                  ? 'mt-3.5 grid-cols-2 gap-2'
                  : isPhone
                    ? 'mt-3.5 grid-cols-1 gap-2'
                    : 'mt-5 gap-2.5 sm:grid-cols-2'
              }`}
            >
              <button
                type="button"
                onClick={() => set('swapHands', !settings.swapHands)}
                className="flex min-h-[42px] items-center justify-between rounded-xl border border-white/10 bg-[#17241C] px-3.5 py-2 text-xs"
              >
                <span>Swap Left / Right Controls</span>
                <span className="font-semibold text-[#D49B35]">
                  {settings.swapHands ? 'On' : 'Off'}
                </span>
              </button>

              <button
                type="button"
                onClick={() => set('invertY', !settings.invertY)}
                className="flex min-h-[42px] items-center justify-between rounded-xl border border-white/10 bg-[#17241C] px-3.5 py-2 text-xs"
              >
                <span>Invert Vertical Pitch</span>
                <span className="font-semibold text-[#D49B35]">
                  {settings.invertY ? 'On' : 'Off'}
                </span>
              </button>

              <button
                type="button"
                onClick={() => set('aimAssist', !settings.aimAssist)}
                className="flex min-h-[42px] items-center justify-between rounded-xl border border-white/10 bg-[#17241C] px-3.5 py-2 text-xs"
              >
                <span>Scope Target Slowdown</span>
                <span className="font-semibold text-[#D49B35]">
                  {settings.aimAssist ? 'On' : 'Off'}
                </span>
              </button>

              <button
                type="button"
                onClick={() => set('soundEnabled', !settings.soundEnabled)}
                className="flex min-h-[42px] items-center justify-between rounded-xl border border-white/10 bg-[#17241C] px-3.5 py-2 text-xs"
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

            {/* Time of Day Info (Read-Only per user request) + Gyro + Install */}
            <section
              className={`flex flex-col gap-3 border-t border-white/10 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between ${
                isPhone ? 'mt-4 pt-3.5' : 'mt-5 pt-5'
              }`}
            >
              <div className="flex items-center gap-2">
                <Sun className="h-4 w-4 shrink-0 text-[#D49B35]" />
                <span className="text-xs font-semibold text-[#F2EFE9] capitalize">
                  Current Time: {timeOfDay}
                </span>
                <span className="text-[11px] text-[#9BB09F]">(5m Day / 5m Night)</span>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {gyroSupported && (
                  <button
                    type="button"
                    onClick={gyroActive ? onRecenterGyro : onEnableGyro}
                    className="min-h-[40px] rounded-lg border border-white/15 bg-[#17241C] px-3 py-2 text-xs font-medium text-[#F2EFE9] hover:border-white/30 whitespace-nowrap"
                  >
                    {gyroActive ? 'Re-Center Gyro' : 'Enable Motion Gyro'}
                  </button>
                )}
                <PWAInstallButton />
                <button
                  type="button"
                  onClick={onClose}
                  className="min-h-[40px] flex-1 rounded-xl bg-[#D49B35] px-5 py-2 text-xs font-semibold text-[#0D1410] sm:flex-initial whitespace-nowrap"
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
