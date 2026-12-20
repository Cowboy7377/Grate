import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Compass, Globe2, Lock, MapPin, Navigation, X } from 'lucide-react';
import {
  getOutpostsForReserve,
  getReserveBiomeLabel,
  WORLD_RESERVES,
} from '../engine/reserves';
import {
  CREEK_WATER_LEVEL,
  getActiveBridgeSpecs,
  getBiomeAt,
  getCampCoords,
  groundHeightAt,
  PLAYABLE_RADIUS,
} from '../engine/terrain';
import { DeviceLayoutInfo } from '../hooks/useDeviceLayout';
import { HudTelemetry, MapMarker, ReserveId, ReserveOutpost } from '../types/game';

interface ReserveMapModalProps {
  open: boolean;
  telemetry: HudTelemetry;
  markers: MapMarker[];
  activeReserveId: ReserveId;
  deviceLayout: DeviceLayoutInfo;
  onRelocateOutpost: (x: number, z: number, name: string, outpostId: string) => { ok: boolean; msg: string };
  onSelectReserve: (id: ReserveId) => { ok: boolean; msg: string } | void;
  onClose: () => void;
}

const MAP_RES = 540;
// Zoom map closely onto the entire playable valley (diameter 1360m + mountain ridge rim = 1520m)
const MAP_SPAN = 1520;

function worldToMap(x: number, z: number, size: number): [number, number] {
  const half = MAP_SPAN / 2;
  const px = ((x + half) / MAP_SPAN) * size;
  const py = ((z + half) / MAP_SPAN) * size;
  return [px, py];
}

function mapToWorld(px: number, py: number, size: number): [number, number] {
  const half = MAP_SPAN / 2;
  const wx = (px / size) * MAP_SPAN - half;
  const wz = (py / size) * MAP_SPAN - half;
  return [wx, wz];
}

/**
 * Generates an accurate topographic relief + elevation contour base canvas
 * focused clearly on Base Camp, Lake & River, Biome Outposts, and Valley Perimeter.
 */
function buildTopographicBaseCanvas(reserveId: ReserveId): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = MAP_RES;
  canvas.height = MAP_RES;
  const ctx = canvas.getContext('2d')!;
  const img = ctx.createImageData(MAP_RES, MAP_RES);
  const heights = new Float32Array(MAP_RES * MAP_RES);
  const isYukon = reserveId === 'glacier_basin';
  const isTianShan = reserveId === 'tian_shan';

  const half = MAP_SPAN / 2;
  for (let py = 0; py < MAP_RES; py++) {
    const wz = (py / MAP_RES) * MAP_SPAN - half;
    for (let px = 0; px < MAP_RES; px++) {
      const wx = (px / MAP_RES) * MAP_SPAN - half;
      heights[py * MAP_RES + px] = groundHeightAt(wx, wz, reserveId);
    }
  }

  for (let py = 0; py < MAP_RES; py++) {
    const wz = (py / MAP_RES) * MAP_SPAN - half;
    for (let px = 0; px < MAP_RES; px++) {
      const wx = (px / MAP_RES) * MAP_SPAN - half;
      const h = heights[py * MAP_RES + px];
      const hR = heights[py * MAP_RES + Math.min(MAP_RES - 1, px + 1)];
      const hD = heights[Math.min(MAP_RES - 1, py + 1) * MAP_RES + px];
      const slopeShade = Math.max(-0.2, Math.min(0.28, (h - hR) * 0.042 + (h - hD) * 0.042));
      const biome = getBiomeAt(wx, wz, reserveId);

      let r = 98;
      let g = 148;
      let b = 92;

      if (h < CREEK_WATER_LEVEL) {
        const depthT = Math.min(1, Math.max(0, (CREEK_WATER_LEVEL - h) / 4.2));
        if (isYukon) {
          r = Math.round(92 - depthT * 26);
          g = Math.round(190 - depthT * 32);
          b = Math.round(242 - depthT * 24);
        } else if (isTianShan) {
          r = Math.round(58 - depthT * 18);
          g = Math.round(166 - depthT * 26);
          b = Math.round(154 - depthT * 20);
        } else {
          r = Math.round(78 - depthT * 20);
          g = Math.round(180 - depthT * 26);
          b = Math.round(220 - depthT * 22);
        }
      } else if (isYukon) {
        if (biome === 'plains' && h < 34) {
          const t = Math.min(1, h / 22);
          r = Math.round(208 + t * 34);
          g = Math.round(224 + t * 26);
          b = Math.round(238 + t * 17);
        } else if (biome === 'mountains') {
          const t = Math.min(1, Math.max(0, (h - 14) / 56));
          r = Math.round(170 + t * 78);
          g = Math.round(190 + t * 62);
          b = Math.round(212 + t * 43);
        } else if (h < 18) {
          const t = Math.max(0, (h - 2) / 16);
          r = Math.round(132 + t * 44);
          g = Math.round(168 + t * 36);
          b = Math.round(162 + t * 40);
        } else {
          const t = Math.min(1, (h - 18) / 48);
          r = Math.round(186 + t * 56);
          g = Math.round(202 + t * 48);
          b = Math.round(216 + t * 38);
        }
      } else if (isTianShan) {
        if (biome === 'plains' && h < 34) {
          const t = Math.min(1, h / 22);
          r = Math.round(196 + t * 28);
          g = Math.round(168 + t * 24);
          b = Math.round(92 + t * 20);
        } else if (biome === 'mountains') {
          const t = Math.min(1, Math.max(0, (h - 14) / 56));
          r = Math.round(138 + t * 102);
          g = Math.round(148 + t * 96);
          b = Math.round(152 + t * 94);
        } else if (h < 18) {
          const t = Math.max(0, (h - 2) / 16);
          r = Math.round(62 + t * 28);
          g = Math.round(136 + t * 32);
          b = Math.round(88 + t * 22);
        } else {
          const t = Math.min(1, (h - 18) / 48);
          r = Math.round(122 + t * 88);
          g = Math.round(156 + t * 68);
          b = Math.round(108 + t * 86);
        }
      } else if (biome === 'plains' && h < 34) {
        const t = Math.min(1, h / 22);
        r = Math.round(182 + t * 30);
        g = Math.round(176 + t * 24);
        b = Math.round(96 + t * 22);
      } else if (biome === 'mountains' && h < 48) {
        const t = Math.min(1, h / 42);
        r = Math.round(140 + t * 52);
        g = Math.round(146 + t * 50);
        b = Math.round(144 + t * 52);
      } else if (h < 18) {
        const t = Math.max(0, (h - 2) / 16);
        r = Math.round(96 + t * 30);
        g = Math.round(150 + t * 26);
        b = Math.round(88 + t * 18);
      } else if (h < 46) {
        const t = (h - 18) / 28;
        r = Math.round(128 + t * 44);
        g = Math.round(162 + t * 30);
        b = Math.round(98 + t * 42);
      } else {
        const t = Math.min(1, (h - 46) / 60);
        r = Math.round(186 + t * 62);
        g = Math.round(188 + t * 60);
        b = Math.round(184 + t * 68);
      }

      if (h >= CREEK_WATER_LEVEL && h < CREEK_WATER_LEVEL + 0.65) {
        const shoreT = 1 - (h - CREEK_WATER_LEVEL) / 0.65;
        if (isYukon) {
          r = Math.round(r + (238 - r) * shoreT * 0.45);
          g = Math.round(g + (248 - g) * shoreT * 0.45);
          b = Math.round(b + (255 - b) * shoreT * 0.45);
        } else if (isTianShan) {
          r = Math.round(r + (214 - r) * shoreT * 0.35);
          g = Math.round(g + (198 - g) * shoreT * 0.35);
          b = Math.round(b + (152 - b) * shoreT * 0.35);
        } else {
          r = Math.round(r + (216 - r) * shoreT * 0.35);
          g = Math.round(g + (206 - g) * shoreT * 0.35);
          b = Math.round(b + (164 - b) * shoreT * 0.35);
        }
      }

      const contourDist = Math.abs(((h % 8) + 8) % 8);
      const isContour = h >= CREEK_WATER_LEVEL && (contourDist < 0.42 || contourDist > 7.58);
      const mult = (1.05 + slopeShade) * (isContour ? 0.89 : 1.0);

      const idx = (py * MAP_RES + px) * 4;
      img.data[idx] = Math.max(0, Math.min(255, Math.round(r * mult)));
      img.data[idx + 1] = Math.max(0, Math.min(255, Math.round(g * mult)));
      img.data[idx + 2] = Math.max(0, Math.min(255, Math.round(b * mult)));
      img.data[idx + 3] = 255;
    }
  }

  ctx.putImageData(img, 0, 0);

  // Clean 250m grid lines with high readability on both bright snow and forest
  ctx.strokeStyle = isYukon ? 'rgba(22, 52, 78, 0.16)' : 'rgba(255, 255, 255, 0.15)';
  ctx.lineWidth = 1;
  for (let m = -500; m <= 500; m += 250) {
    const [gx] = worldToMap(m, 0, MAP_RES);
    const [, gy] = worldToMap(0, m, MAP_RES);
    ctx.beginPath();
    ctx.moveTo(gx, 0);
    ctx.lineTo(gx, MAP_RES);
    ctx.moveTo(0, gy);
    ctx.lineTo(MAP_RES, gy);
    ctx.stroke();
  }

  // Playable Valley Perimeter Ring (680m radius)
  const [cx, cy] = worldToMap(0, 0, MAP_RES);
  const radiusPx = (PLAYABLE_RADIUS / MAP_SPAN) * MAP_RES;
  ctx.strokeStyle = isYukon
    ? 'rgba(127, 179, 213, 0.65)'
    : isTianShan
      ? 'rgba(58, 157, 106, 0.72)'
      : 'rgba(212, 155, 53, 0.62)';
  ctx.lineWidth = 1.6;
  ctx.setLineDash([6, 5]);
  ctx.beginPath();
  ctx.arc(cx, cy, radiusPx, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);

  // Suspension Rope Bridges spanning from island vehicle depots to Mainland
  ctx.lineCap = 'round';
  for (const bridge of getActiveBridgeSpecs(reserveId)) {
    const [bsx, bsy] = worldToMap(bridge.startX, bridge.startZ, MAP_RES);
    const [bex, bey] = worldToMap(bridge.endX, bridge.endZ, MAP_RES);
    ctx.strokeStyle = '#382211';
    ctx.lineWidth = 4.6;
    ctx.beginPath();
    ctx.moveTo(bsx, bsy);
    ctx.lineTo(bex, bey);
    ctx.stroke();
    ctx.strokeStyle = isYukon ? '#7FB3D5' : isTianShan ? '#3A9D6A' : '#d49b35';
    ctx.lineWidth = 2.2;
    ctx.setLineDash([3, 2]);
    ctx.beginPath();
    ctx.moveTo(bsx, bsy);
    ctx.lineTo(bex, bey);
    ctx.stroke();
    ctx.setLineDash([]);
  }
  ctx.lineCap = 'butt';

  return canvas;
}

export const ReserveMapModal: React.FC<ReserveMapModalProps> = ({
  open,
  telemetry,
  markers,
  activeReserveId,
  deviceLayout,
  onRelocateOutpost,
  onSelectReserve,
  onClose,
}) => {
  const [viewMode, setViewMode] = useState<'valley' | 'reserves'>('valley');
  const [selectedOutpostId, setSelectedOutpostId] = useState<ReserveOutpost['id']>('base_camp');
  const [travelError, setTravelError] = useState<string | null>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const isPhone = deviceLayout.isPhone;
  const isPhoneLandscape = deviceLayout.isPhoneLandscape;

  const outposts = useMemo(() => getOutpostsForReserve(activeReserveId), [activeReserveId]);
  const topoCanvas = useMemo(() => buildTopographicBaseCanvas(activeReserveId), [activeReserveId]);

  useEffect(() => {
    setSelectedOutpostId('base_camp');
    setTravelError(null);
  }, [activeReserveId]);

  useEffect(() => {
    if (!open) {
      setTravelError(null);
    }
  }, [open]);

  useEffect(() => {
    if (!open || viewMode !== 'valley') return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.clearRect(0, 0, MAP_RES, MAP_RES);
    ctx.drawImage(topoCanvas, 0, 0);

    const drawLabel = (text: string, x: number, y: number, fill: string) => {
      ctx.lineJoin = 'round';
      ctx.lineWidth = 3.2;
      ctx.strokeStyle = 'rgba(10, 18, 14, 0.9)';
      ctx.strokeText(text, x, y);
      ctx.fillStyle = fill;
      ctx.fillText(text, x, y);
    };

    // Draw tracks & blood spoor
    for (const m of markers) {
      const [mx, my] = worldToMap(m.x, m.z, MAP_RES);
      if (m.kind === 'track') {
        ctx.fillStyle = '#FDE68A';
        ctx.strokeStyle = 'rgba(13, 20, 16, 0.72)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.arc(mx, my, 2.3, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      } else if (m.kind === 'blood') {
        ctx.fillStyle = '#E04F33';
        ctx.strokeStyle = '#0D1410';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.arc(mx, my, 3.4, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
    }

    // Draw vehicles & dropped carcasses/canoes
    for (const m of markers) {
      const [mx, my] = worldToMap(m.x, m.z, MAP_RES);
      if (m.kind === 'vehicle') {
        ctx.fillStyle = '#38BDF8';
        ctx.strokeStyle = '#0D1410';
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.arc(mx, my, 4.4, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      } else if (m.kind === 'dropped') {
        ctx.fillStyle = '#F59E0B';
        ctx.strokeStyle = '#0D1410';
        ctx.lineWidth = 1.2;
        ctx.save();
        ctx.translate(mx, my);
        ctx.rotate(Math.PI / 4);
        ctx.fillRect(-3.5, -3.5, 7, 7);
        ctx.strokeRect(-3.5, -3.5, 7, 7);
        ctx.restore();
      }
    }

    // Draw downed game harvest markers
    for (const m of markers) {
      if (m.kind !== 'downed') continue;
      const [mx, my] = worldToMap(m.x, m.z, MAP_RES);
      ctx.fillStyle = '#D49B35';
      ctx.strokeStyle = '#0D1410';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(mx, my, 5.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.font = '600 11px sans-serif';
      drawLabel(m.label, mx + 8, my + 4, '#F8F5EE');
    }

    // Biome Region Labels (high-contrast dark halo over both bright snow and sunlit forest)
    ctx.font = '700 11px sans-serif';
    const [mX, mY] = worldToMap(-140, -520, MAP_RES);
    drawLabel(
      `${getReserveBiomeLabel('mountains', activeReserveId).toUpperCase()} (1.9×)`,
      mX,
      mY,
      '#FFFDF7'
    );
    const [fX, fY] = worldToMap(-520, -100, MAP_RES);
    drawLabel(
      `${getReserveBiomeLabel('forest', activeReserveId).toUpperCase()} (1.3×)`,
      fX,
      fY,
      '#FFFDF7'
    );
    const [plX, plY] = worldToMap(
      activeReserveId === 'glacier_basin' ? 205 : activeReserveId === 'tian_shan' ? 215 : 240,
      activeReserveId === 'glacier_basin' ? 470 : activeReserveId === 'tian_shan' ? 450 : 460,
      MAP_RES
    );
    drawLabel(
      `${getReserveBiomeLabel('plains', activeReserveId).toUpperCase()} (1.0×)`,
      plX,
      plY,
      '#FFFDF7'
    );

    // Draw Reserve Base Camp Beacon
    const camp = getCampCoords(activeReserveId);
    const [bcx, bcy] = worldToMap(camp.x, camp.z, MAP_RES);
    ctx.fillStyle = '#ff8a24';
    ctx.strokeStyle = '#0D1410';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(bcx, bcy, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Draw All 4 Waypoints (Center Base Camp + 3 Biome Outposts)
    for (const op of outposts) {
      const [ox, oy] = worldToMap(op.x, op.z, MAP_RES);
      const unlocked = op.alwaysUnlocked || telemetry.discoveredOutposts.includes(op.id);
      const isSelected = op.id === selectedOutpostId;

      if (isSelected) {
        ctx.strokeStyle = '#D49B35';
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        ctx.arc(ox, oy, 13, 0, Math.PI * 2);
        ctx.stroke();
      }

      ctx.fillStyle = unlocked ? '#142119' : '#232724';
      ctx.strokeStyle = isSelected ? '#D49B35' : unlocked ? '#34D399' : '#94A39B';
      ctx.lineWidth = 2;
      ctx.fillRect(ox - 6, oy - 6, 12, 12);
      ctx.strokeRect(ox - 6, oy - 6, 12, 12);

      ctx.font = '600 11px sans-serif';
      const tag = unlocked ? op.name : `${op.name} (Locked)`;
      drawLabel(tag, ox + 10, oy + 4, unlocked ? '#FFFFFF' : '#E2E8E4');
    }

    // Draw Player Position + Heading FOV Cone
    const [px, py] = worldToMap(telemetry.playerX, telemetry.playerZ, MAP_RES);
    const headingRad = (telemetry.headingDeg * Math.PI) / 180;

    ctx.save();
    ctx.translate(px, py);
    ctx.rotate(headingRad);

    const grad = ctx.createRadialGradient(0, 0, 2, 0, 0, 40);
    grad.addColorStop(0, 'rgba(212, 155, 53, 0.48)');
    grad.addColorStop(1, 'rgba(212, 155, 53, 0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.arc(0, 0, 40, -Math.PI * 0.5 - 0.42, -Math.PI * 0.5 + 0.42);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#F2EFE9';
    ctx.strokeStyle = '#0D1410';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(0, -8);
    ctx.lineTo(6, 6);
    ctx.lineTo(0, 3);
    ctx.lineTo(-6, 6);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }, [
    open,
    viewMode,
    topoCanvas,
    activeReserveId,
    outposts,
    telemetry.playerX,
    telemetry.playerZ,
    telemetry.headingDeg,
    telemetry.discoveredOutposts,
    selectedOutpostId,
    markers,
  ]);

  if (!open) return null;

  const activeReserve = WORLD_RESERVES.find((r) => r.id === activeReserveId) ?? WORLD_RESERVES[0];
  const selectedOutpost =
    outposts.find((o) => o.id === selectedOutpostId) ?? outposts[0];
  const isSelectedUnlocked =
    selectedOutpost.alwaysUnlocked || telemetry.discoveredOutposts.includes(selectedOutpost.id);
  const carryingAny = telemetry.carriedCarcasses.length > 0 || telemetry.carryingCanoe;

  const handleCanvasClick = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const px = ((e.clientX - rect.left) / rect.width) * MAP_RES;
    const py = ((e.clientY - rect.top) / rect.height) * MAP_RES;
    const [wx, wz] = mapToWorld(px, py, MAP_RES);

    let bestOp: ReserveOutpost | null = null;
    let bestD = Infinity;
    for (const op of outposts) {
      const d = Math.hypot(wx - op.x, wz - op.z);
      if (d < 130 && d < bestD) {
        bestD = d;
        bestOp = op;
      }
    }
    if (bestOp) {
      setSelectedOutpostId(bestOp.id);
      setTravelError(null);
    }
  };

  const handleTravelClick = () => {
    if (carryingAny) {
      setTravelError('Cannot fast-travel — drop or load carried game or canoes first.');
      return;
    }
    if (!isSelectedUnlocked) {
      setTravelError('Waypoint locked! Reach this biome campsite first to unlock fast-travel.');
      return;
    }
    const res = onRelocateOutpost(
      selectedOutpost.x,
      selectedOutpost.z,
      selectedOutpost.name,
      selectedOutpost.id
    );
    if (res.ok) {
      onClose();
    } else {
      setTravelError(res.msg);
    }
  };

  const thunderheadReqsMet =
    Boolean(telemetry.thunderheadUnlocked) ||
    ((telemetry.reserveHouseLevels?.timberline ?? 1) >= 4 &&
      (telemetry.reserveHouseLevels?.glacier_basin ?? 1) >= 4 &&
      (telemetry.reserveHouseLevels?.tian_shan ?? 1) >= 4 &&
      (telemetry.reserveBalances?.timberline ?? 0) >= 1000 &&
      (telemetry.reserveBalances?.glacier_basin ?? 0) >= 1000 &&
      (telemetry.reserveBalances?.tian_shan ?? 0) >= 1000);

  return (
    <div
      className={`fixed inset-0 z-40 flex items-center justify-center bg-black/80 ${
        isPhone ? 'p-2' : 'p-3 sm:p-6'
      }`}
    >
      <div
        className={`flex w-full max-w-5xl flex-col overflow-hidden rounded-2xl border border-white/15 bg-[#111B15] text-[#F2EFE9] shadow-2xl ${
          isPhone ? 'max-h-[94dvh]' : 'max-h-[92vh]'
        }`}
      >
        {/* Header Bar */}
        <div
          className={`flex flex-wrap items-center justify-between border-b border-white/10 ${
            isPhone ? 'gap-2 px-3 py-2' : 'gap-3 px-5 py-4'
          }`}
        >
          <div className="flex items-center gap-2 min-w-0">
            <Compass className={`shrink-0 text-[#D49B35] ${isPhone ? 'h-4 w-4' : 'h-5 w-5'}`} />
            <div className="min-w-0">
              <h2
                className={`font-display font-semibold tracking-wide truncate ${
                  isPhone ? 'text-base' : 'text-xl sm:text-2xl'
                }`}
              >
                {activeReserve.name} · Atlas
              </h2>
              {!isPhone && (
                <p className="text-xs text-[#9BB09F]">
                  {activeReserveId === 'glacier_basin'
                    ? 'Tundra Lakes Base Camp, Organic Lakes & River, 3 Biomes & 4 Fast-Travel Waypoints'
                    : activeReserveId === 'tian_shan'
                      ? 'Bamboo Groves Base Camp, Main River & Crossing Tributary, 3 Biomes & 4 Fast-Travel Waypoints'
                      : 'Base Camp Peninsula, Lake & River, 3 Biomes & 4 Fast-Travel Waypoints'}{' '}
                  · Click a waypoint &amp; press Travel
                </p>
              )}
            </div>
          </div>

          <div className="flex items-center gap-1.5">
            <div className="flex items-center gap-1 rounded-xl border border-white/10 bg-[#0D1410] p-1">
              <button
                type="button"
                onClick={(e) => {
                  e.currentTarget.blur();
                  setViewMode('valley');
                }}
                className={`flex items-center gap-1 rounded-lg font-medium transition-colors whitespace-nowrap ${
                  isPhone ? 'min-h-[32px] px-2.5 py-1 text-[11px]' : 'gap-1.5 px-3 py-1.5 text-xs'
                } ${
                  viewMode === 'valley'
                    ? 'bg-[#D49B35] text-[#0D1410]'
                    : 'text-[#9BB09F] hover:text-[#F2EFE9]'
                }`}
              >
                <MapPin className="h-3.5 w-3.5" />
                <span>{isPhone ? 'Map' : 'Reserve Map'}</span>
              </button>
              <button
                type="button"
                onClick={(e) => {
                  e.currentTarget.blur();
                  setViewMode('reserves');
                }}
                className={`flex items-center gap-1 rounded-lg font-medium transition-colors whitespace-nowrap ${
                  isPhone ? 'min-h-[32px] px-2.5 py-1 text-[11px]' : 'gap-1.5 px-3 py-1.5 text-xs'
                } ${
                  viewMode === 'reserves'
                    ? 'bg-[#D49B35] text-[#0D1410]'
                    : 'text-[#9BB09F] hover:text-[#F2EFE9]'
                }`}
              >
                <Globe2 className="h-3.5 w-3.5" />
                <span>{isPhone ? 'Reserves' : 'World Reserves'}</span>
              </button>
            </div>

            <button
              type="button"
              onClick={(e) => {
                e.currentTarget.blur();
                onClose();
              }}
              className={`flex items-center justify-center rounded-xl border border-white/15 bg-white/5 text-[#9BB09F] hover:text-white ${
                isPhone ? 'h-9 w-9' : 'h-10 w-10'
              }`}
              aria-label="Close Reserve Map"
            >
              <X className={isPhone ? 'h-4 w-4' : 'h-5 w-5'} />
            </button>
          </div>
        </div>

        {/* Body */}
        {viewMode === 'valley' ? (
          <div
            className={`grid flex-1 overflow-y-auto ${
              isPhoneLandscape
                ? 'grid-cols-[minmax(170px,50dvh)_1fr] gap-2.5 p-2.5'
                : isPhone
                  ? 'gap-2.5 p-2.5'
                  : 'gap-5 p-5 lg:grid-cols-[1fr_310px]'
            }`}
          >
            {/* Full-Playable-Valley Topographic Canvas */}
            <div
              className={`flex flex-col items-center justify-center rounded-xl border border-white/15 bg-[#132018] ${
                isPhone ? 'p-1.5' : 'p-3'
              }`}
            >
              <div
                className={`relative w-full aspect-square overflow-hidden rounded-lg border border-white/25 shadow-lg ${
                  isPhoneLandscape
                    ? 'max-w-[min(280px,54dvh)]'
                    : isPhone
                      ? 'max-w-[min(320px,44dvh)]'
                      : 'max-w-[540px]'
                }`}
              >
                <canvas
                  ref={canvasRef}
                  width={MAP_RES}
                  height={MAP_RES}
                  onClick={handleCanvasClick}
                  className="h-full w-full block cursor-pointer"
                />
                <div className="pointer-events-none absolute left-2 top-1.5 rounded bg-[#0D1410]/88 px-2 py-0.5 font-mono-tabular text-[10px] text-[#D49B35]">
                  N ↑ · Tap waypoint
                </div>
                {!isPhone && (
                  <div className="pointer-events-none absolute right-2.5 top-2 rounded bg-[#0D1410]/88 px-2 py-0.5 font-mono-tabular text-[10px] text-emerald-300">
                    Full-Light Atlas
                  </div>
                )}
                <div className="pointer-events-none absolute bottom-1.5 left-2 rounded bg-[#0D1410]/88 px-2 py-0.5 font-mono-tabular text-[10px] text-[#F2EFE9]">
                  Pos ({Math.round(telemetry.playerX)}m, {Math.round(telemetry.playerZ)}m) ·{' '}
                  {Math.round(telemetry.headingDeg)}°
                </div>
              </div>
            </div>

            {/* Right Waypoint Selector, Travel Button & Map Legend */}
            <div className={`flex flex-col justify-between ${isPhone ? 'gap-2.5' : 'gap-4'}`}>
              <div className={isPhone ? 'space-y-2.5' : 'space-y-4'}>
                <div>
                  <h3 className="text-xs font-semibold tracking-wide text-[#9BB09F]">
                    4 Valley Waypoints (Fast-Travel)
                  </h3>
                  {!isPhoneLandscape && (
                    <p className="mt-0.5 text-[11px] text-[#9BB09F]/80">
                      Visit biome mini-campsites once to unlock fast-travel. Disabled while carrying animals.
                    </p>
                  )}
                  <div className={`mt-2 space-y-1.5`}>
                    {outposts.map((op) => {
                      const dist = Math.round(
                        Math.hypot(telemetry.playerX - op.x, telemetry.playerZ - op.z)
                      );
                      const unlocked =
                        op.alwaysUnlocked || telemetry.discoveredOutposts.includes(op.id);
                      const isSel = op.id === selectedOutpostId;

                      return (
                        <button
                          key={op.id}
                          type="button"
                          onClick={(e) => {
                            e.currentTarget.blur();
                            setSelectedOutpostId(op.id);
                            setTravelError(null);
                          }}
                          className={`flex min-h-[40px] w-full items-center justify-between rounded-xl border px-3 text-left text-xs transition-colors ${
                            isPhone ? 'py-1.5' : 'py-2'
                          } ${
                            isSel
                              ? 'border-[#D49B35] bg-[#D49B35]/15'
                              : 'border-white/10 bg-[#17241C] hover:border-white/30'
                          }`}
                        >
                          <div className="min-w-0 pr-2">
                            <div className="flex items-center gap-1.5">
                              {unlocked ? (
                                <Navigation className="h-3.5 w-3.5 shrink-0 text-[#34D399]" />
                              ) : (
                                <Lock className="h-3.5 w-3.5 shrink-0 text-[#9BB09F]/60" />
                              )}
                              <span
                                className={`truncate font-medium ${
                                  unlocked ? 'text-[#F2EFE9]' : 'text-[#9BB09F]/70'
                                }`}
                              >
                                {op.name}
                              </span>
                            </div>
                            <div className="mt-0.5 truncate text-[10px] text-[#9BB09F]">
                              {unlocked ? op.facilities : 'Locked — Reach site to unlock'}
                            </div>
                          </div>
                          <span className="shrink-0 font-mono-tabular text-[#9BB09F]">{dist}m</span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Selected Waypoint Action Box */}
                <div className={`rounded-xl border border-white/15 bg-[#0D1410] ${isPhone ? 'p-2.5' : 'p-3.5'}`}>
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-[#F2EFE9]">{selectedOutpost.name}</span>
                    <span
                      className={`font-semibold ${
                        isSelectedUnlocked ? 'text-emerald-400' : 'text-[#9BB09F]'
                      }`}
                    >
                      {isSelectedUnlocked ? 'Unlocked' : 'Locked'}
                    </span>
                  </div>
                  <p className="mt-1 text-[11px] text-[#9BB09F]">{selectedOutpost.facilities}</p>

                  {travelError && (
                    <div className="mt-2 rounded-lg border border-[#C84B31]/60 bg-[#C84B31]/15 px-2.5 py-1.5 text-[11px] font-medium text-[#F2EFE9]">
                      {travelError}
                    </div>
                  )}

                  <button
                    type="button"
                    onClick={(e) => {
                      e.currentTarget.blur();
                      handleTravelClick();
                    }}
                    className={`mt-2 flex min-h-[40px] w-full items-center justify-center gap-1.5 rounded-lg px-4 py-2 text-xs font-semibold transition-colors whitespace-nowrap ${
                      isSelectedUnlocked && !carryingAny
                        ? 'bg-[#D49B35] text-[#0D1410] hover:bg-[#e5ab44]'
                        : 'border border-white/15 bg-[#17241C] text-[#9BB09F]'
                    }`}
                  >
                    <Navigation className="h-3.5 w-3.5" />
                    <span>Travel to Selected Waypoint</span>
                  </button>
                </div>

                <div className="border-t border-white/10 pt-2.5">
                  <h3 className="text-xs font-semibold tracking-wide text-[#9BB09F]">Map Legend</h3>
                  <div
                    className={`mt-1.5 grid gap-y-1 text-[#9BB09F] ${
                      isPhone ? 'grid-cols-3 text-[10px]' : 'grid-cols-2 text-xs gap-y-1.5'
                    }`}
                  >
                    <div className="flex items-center gap-1.5">
                      <span className="inline-block h-2.5 w-2.5 shrink-0 rounded-sm bg-[#F2EFE9]" />
                      <span className="truncate">You</span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <span className="inline-block h-2.5 w-2.5 shrink-0 rounded-full bg-[#38BDF8]" />
                      <span className="truncate">Vehicles</span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <span className="inline-block h-2.5 w-2.5 shrink-0 rounded-full bg-[#D49B35]" />
                      <span className="truncate">Downed</span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <span className="inline-block h-2.5 w-2.5 shrink-0 rounded-sm bg-[#F59E0B]" />
                      <span className="truncate">Dropped</span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <span className="inline-block h-2.5 w-2.5 shrink-0 rounded-full bg-[#C84B31]" />
                      <span className="truncate">Blood</span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <span className="inline-block h-2.5 w-2.5 shrink-0 rounded-sm border border-[#34D399] bg-[#142119]" />
                      <span className="truncate">Waypoints</span>
                    </div>
                  </div>
                </div>
              </div>

              <button
                type="button"
                onClick={(e) => {
                  e.currentTarget.blur();
                  setViewMode('reserves');
                }}
                className="flex min-h-[40px] items-center justify-between rounded-xl border border-[#D49B35]/40 bg-[#D49B35]/10 px-3.5 py-2.5 text-xs font-medium text-[#D49B35] hover:bg-[#D49B35]/20"
              >
                <span className="flex items-center gap-2">
                  <Globe2 className="h-4 w-4 shrink-0" />
                  <span>World Reserves Directory</span>
                </span>
                <span className="whitespace-nowrap">{WORLD_RESERVES.length} Regions →</span>
              </button>
            </div>
          </div>
        ) : (
          <div className={`flex-1 overflow-y-auto ${isPhone ? 'p-3' : 'p-5'}`}>
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <p className={`text-[#9BB09F] ${isPhone ? 'text-xs' : 'text-sm'}`}>
                Charter flights carry your equipped hotbar weapons between reserves while keeping each reserve&apos;s currency, lodge, mounts, vehicles, and calls separate.
              </p>
              <button
                type="button"
                onClick={() => setViewMode('valley')}
                className="min-h-[38px] rounded-lg border border-white/15 bg-[#17241C] px-3 py-1.5 text-xs font-medium text-[#F2EFE9] hover:border-white/30 whitespace-nowrap"
              >
                ← Back to Valley Map
              </button>
            </div>

            {travelError && (
              <div className="mb-3 rounded-xl border border-[#C84B31]/60 bg-[#C84B31]/15 px-3.5 py-2 text-xs font-medium text-[#F2EFE9]">
                {travelError}
              </div>
            )}

            <div
              className={`grid ${
                isPhoneLandscape ? 'grid-cols-2 gap-2.5' : isPhone ? 'grid-cols-1 gap-2.5' : 'gap-3 sm:grid-cols-2'
              }`}
            >
              {WORLD_RESERVES.map((res) => {
                const isActive = res.id === activeReserveId;
                const isThunderhead = res.id === 'thunderhead_peaks';
                const thunderLocked = isThunderhead && !thunderheadReqsMet;

                return (
                  <div
                    key={res.id}
                    className={`flex flex-col justify-between rounded-xl border ${
                      isPhone ? 'p-3' : 'p-4'
                    } ${
                      thunderLocked
                        ? 'border-white/10 bg-[#121915] opacity-75'
                        : isActive
                          ? 'border-[#D49B35] bg-[#D49B35]/10'
                          : 'border-white/10 bg-[#17241C]/80'
                    }`}
                  >
                    <div>
                      <div className="flex items-center justify-between text-xs text-[#9BB09F]">
                        <span>{res.region}</span>
                        <span className="font-mono-tabular">
                          {res.areaKm2} · {res.currencyShort}
                        </span>
                      </div>
                      <h3
                        className={`mt-1 font-display font-semibold text-[#F2EFE9] ${
                          isPhone ? 'text-base' : 'text-xl'
                        }`}
                      >
                        {res.name}
                      </h3>
                      <p className="mt-0.5 text-xs text-[#9BB09F]">{res.biome}</p>
                      <p className="mt-2 text-xs leading-relaxed text-[#F2EFE9]/85">
                        {res.speciesSummary}
                      </p>
                      {thunderLocked && (
                        <div className="mt-2 flex items-center gap-1.5 rounded-lg border border-[#C84B31]/40 bg-[#C84B31]/15 px-2.5 py-1.5 text-[11px] font-semibold text-[#E87A64]">
                          <Lock className="h-3.5 w-3.5 shrink-0" />
                          <span>
                            Locked: Max House Lv 4 (Timberline, Yukon, Africa) + 1000 DC, 1000 YN, 1000 SS
                          </span>
                        </div>
                      )}
                    </div>

                    <div className="mt-3 flex items-center justify-between gap-2 border-t border-white/10 pt-2.5">
                      <span className="text-xs font-medium text-[#9BB09F]">
                        {isActive
                          ? 'Active Hunting Zone'
                          : thunderLocked
                            ? 'Requirements Pending'
                            : res.available
                              ? `${res.currencyLabel} Reserve`
                              : 'Future Reserve Expansion'}
                      </span>
                      {res.available && !thunderLocked ? (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.currentTarget.blur();
                            if (isActive) {
                              setViewMode('valley');
                              return;
                            }
                            const result = onSelectReserve(res.id);
                            if (result && !result.ok) {
                              setTravelError(result.msg);
                              return;
                            }
                            setTravelError(null);
                            setViewMode('valley');
                          }}
                          className="min-h-[36px] rounded-lg bg-[#D49B35] px-3.5 py-1.5 text-xs font-semibold text-[#0D1410] whitespace-nowrap"
                        >
                          {isActive ? 'Inspect Map' : 'Charter Here'}
                        </button>
                      ) : (
                        <button
                          type="button"
                          disabled
                          aria-disabled="true"
                          className="flex min-h-[36px] cursor-not-allowed items-center gap-1 rounded-lg border border-white/10 bg-[#0D1410] px-3 py-1.5 text-xs font-semibold text-[#9BB09F]/60 whitespace-nowrap"
                        >
                          <Lock className="h-3 w-3" />
                          <span>Locked</span>
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
