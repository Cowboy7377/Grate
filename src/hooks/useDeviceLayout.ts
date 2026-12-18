import { useEffect, useMemo, useState } from 'react';
import { HudLayoutPreference } from '../types/game';

export type DeviceLayoutMode = 'standard' | 'phone_portrait' | 'phone_landscape';
export type PlatformOS = 'mac' | 'windows' | 'ios' | 'other';

export interface DeviceLayoutInfo {
  mode: DeviceLayoutMode;
  layoutMode: 'phone' | 'standard';
  autoDetectedPhone: boolean;
  isPhone: boolean;
  isPhonePortrait: boolean;
  isPhoneLandscape: boolean;
  isTablet: boolean;
  isTouchDevice: boolean;
  platformOS: PlatformOS;
  orientation: 'portrait' | 'landscape';
  width: number;
  height: number;
}

function readViewportSize(): { width: number; height: number } {
  if (typeof window === 'undefined') {
    return { width: 1280, height: 800 };
  }
  const vv = window.visualViewport;
  const width = Math.round(vv?.width ?? window.innerWidth);
  const height = Math.round(vv?.height ?? window.innerHeight);
  return {
    width: Math.max(1, width),
    height: Math.max(1, height),
  };
}

function detectTouchDevice(): boolean {
  if (typeof window === 'undefined') return false;
  const hasCoarse =
    typeof window.matchMedia === 'function' && window.matchMedia('(pointer: coarse)').matches;
  return hasCoarse || 'ontouchstart' in window || (navigator.maxTouchPoints ?? 0) > 0;
}

function detectPlatformOS(): PlatformOS {
  if (typeof navigator === 'undefined') return 'other';
  const ua = navigator.userAgent || '';
  const platform = (navigator.platform || '').toLowerCase();
  const isIpadOS = platform.includes('mac') && (navigator.maxTouchPoints ?? 0) > 1;
  if (/iPhone|iPad|iPod/i.test(ua) || isIpadOS) return 'ios';
  if (/Win/i.test(platform) || /Windows/i.test(ua)) return 'windows';
  if (/Mac/i.test(platform) || /Macintosh/i.test(ua)) return 'mac';
  return 'other';
}

export function detectIsPhoneViewport(width: number, height: number): boolean {
  const shortEdge = Math.min(width, height);
  // Covers smartphones in portrait (320-480x640-960) and landscape (568-960x320-480)
  // while keeping iPads (744x1133, 768x1024+) and desktops in Standard Mode.
  if (shortEdge < 520) return true;
  if (width < 640 && height > width) return true;
  return false;
}

export function computeDeviceLayout(
  width: number,
  height: number,
  preference: HudLayoutPreference = 'auto'
): DeviceLayoutInfo {
  const autoDetectedPhone = detectIsPhoneViewport(width, height);
  const orientation: 'portrait' | 'landscape' = height > width ? 'portrait' : 'landscape';
  const isPhone =
    preference === 'phone' ? true : preference === 'standard' ? false : autoDetectedPhone;
  const isTouchDevice = detectTouchDevice();
  const platformOS = detectPlatformOS();
  const shortEdge = Math.min(width, height);
  const longEdge = Math.max(width, height);
  const isTablet =
    !isPhone &&
    (platformOS === 'ios' || (isTouchDevice && shortEdge >= 520 && longEdge <= 1400));

  const mode: DeviceLayoutMode = !isPhone
    ? 'standard'
    : orientation === 'portrait'
      ? 'phone_portrait'
      : 'phone_landscape';

  return {
    mode,
    layoutMode: isPhone ? 'phone' : 'standard',
    autoDetectedPhone,
    isPhone,
    isPhonePortrait: mode === 'phone_portrait',
    isPhoneLandscape: mode === 'phone_landscape',
    isTablet,
    isTouchDevice,
    platformOS,
    orientation,
    width,
    height,
  };
}

export function useDeviceLayout(preference: HudLayoutPreference = 'auto'): DeviceLayoutInfo {
  const [size, setSize] = useState(readViewportSize);

  useEffect(() => {
    const update = () => {
      const next = readViewportSize();
      setSize((prev) =>
        prev.width === next.width && prev.height === next.height ? prev : next
      );
    };

    window.addEventListener('resize', update);
    window.addEventListener('orientationchange', update);
    window.visualViewport?.addEventListener('resize', update);

    return () => {
      window.removeEventListener('resize', update);
      window.removeEventListener('orientationchange', update);
      window.visualViewport?.removeEventListener('resize', update);
    };
  }, []);

  return useMemo(
    () => computeDeviceLayout(size.width, size.height, preference),
    [size.width, size.height, preference]
  );
}
