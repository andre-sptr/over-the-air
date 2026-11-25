import type { LinkBudgetResult, RfBandConfig } from '../lib/rfPhysics';
import { SCENE_THEME_PALETTES, type ResolvedTheme } from '../lib/theme';

interface StaticSignalSchematicProps {
  activeChapterIndex: number;
  resolvedTheme: ResolvedTheme;
  band: RfBandConfig;
  linkBudget: LinkBudgetResult;
  distanceKm: number;
  ridgeOffsetMeters: number;
  isTransmitting: boolean;
  onRetry?: () => void;
}

export function StaticSignalSchematic({
  activeChapterIndex,
  resolvedTheme,
  band,
  linkBudget,
  distanceKm,
  ridgeOffsetMeters,
  isTransmitting,
  onRetry,
}: StaticSignalSchematicProps) {
  const palette = SCENE_THEME_PALETTES[resolvedTheme];
  const ellipseRy = Math.max(
    18,
    Math.min(54, linkBudget.fresnelMidMeters * 0.72),
  );
  // Spur ridge sits around x=400 between TX (x=205) and Repeater (x=600)
  // Direct ray height at x=400 is y=312; positive ridgeOffset lifts crest above ray.
  const spurY = Math.max(230, Math.min(390, 312 - ridgeOffsetMeters * 0.62));
  const fresnelColor =
    linkBudget.clearanceStatus === 'clear'
      ? palette.rxAccent
      : linkBudget.clearanceStatus === 'marginal'
        ? palette.marginalAccent
        : palette.obstructedAccent;

  const fresnelFill =
    linkBudget.clearanceStatus === 'obstructed'
      ? resolvedTheme === 'dark'
        ? 'rgba(248, 113, 113, 0.14)'
        : 'rgba(185, 28, 28, 0.10)'
      : resolvedTheme === 'dark'
        ? 'rgba(45, 212, 191, 0.11)'
        : 'rgba(15, 118, 110, 0.08)';

  return (
    <div className="schematic-fallback">
      <svg
        role="img"
        viewBox="0 0 1200 620"
        className="schematic-svg"
        preserveAspectRatio="xMidYMid slice"
      >
        <title>
          Two-way radio signal path across {distanceKm} km from handheld
          transmitter across a hilltop repeater to a distant receiver
        </title>

        <rect width="1200" height="620" fill={palette.canvasBg} />

        {/* Subtle horizon calibration grid */}
        <line
          x1="0"
          y1="435"
          x2="1200"
          y2="435"
          stroke={palette.svgGrid}
          strokeWidth="1"
          strokeOpacity="0.45"
        />

        {/* Topographic ridge profile with interactive mid-span spur */}
        <path
          d={`M0 510 L240 500 L345 ${Math.round(spurY + 55)} L400 ${Math.round(spurY)} L475 375 L600 285 L760 415 L950 500 L1200 508 L1200 620 L0 620 Z`}
          fill={palette.svgTerrainFill}
          stroke={palette.svgTerrainStroke}
          strokeWidth="2"
        />

        {/* Repeater mast on ridge peak */}
        <line
          x1="600"
          y1="285"
          x2="600"
          y2="165"
          stroke={palette.svgTower}
          strokeWidth="3"
        />
        <line
          x1="584"
          y1="220"
          x2="616"
          y2="220"
          stroke={palette.svgTerrainStroke}
          strokeWidth="2"
        />
        <circle
          cx="600"
          cy="160"
          r="6"
          fill={isTransmitting ? palette.txAccent : palette.rxAccent}
        />

        {/* 1st Fresnel zone clearance arc */}
        <ellipse
          cx="400"
          cy="312"
          rx="215"
          ry={ellipseRy}
          transform="rotate(-32 400 312)"
          fill={fresnelFill}
          stroke={fresnelColor}
          strokeDasharray="6 6"
          strokeWidth="1.75"
        />

        {/* Blocked direct TX-to-RX LOS reference */}
        <line
          x1="205"
          y1="435"
          x2="995"
          y2="435"
          stroke={palette.directBlockedLine}
          strokeDasharray="5 6"
          strokeWidth="1.25"
          strokeOpacity="0.5"
        />

        {/* Uplink TX beam */}
        <line
          x1="205"
          y1="435"
          x2="600"
          y2="178"
          stroke={palette.txAccent}
          strokeWidth={activeChapterIndex <= 3 ? 3 : 2}
          strokeOpacity={isTransmitting ? 0.92 : 0.45}
        />

        {/* Downlink RX beam */}
        <line
          x1="600"
          y1="178"
          x2="995"
          y2="435"
          stroke={palette.rxAccent}
          strokeWidth={activeChapterIndex >= 4 ? 3 : 2}
          strokeOpacity={
            isTransmitting && linkBudget.squelchOpen ? 0.92 : 0.35
          }
        />

        {/* Handheld TX & RX silhouettes */}
        <rect
          x="185"
          y="445"
          width="34"
          height="58"
          rx="5"
          fill={palette.svgRadioFill}
          stroke={palette.txAccent}
          strokeWidth="2"
        />
        <line
          x1="205"
          y1="445"
          x2="205"
          y2="405"
          stroke={palette.svgTower}
          strokeWidth="2.5"
        />

        <rect
          x="978"
          y="445"
          width="34"
          height="58"
          rx="5"
          fill={palette.svgRadioFill}
          stroke={palette.rxAccent}
          strokeWidth="2"
        />
        <line
          x1="995"
          y1="445"
          x2="995"
          y2="405"
          stroke={palette.svgTower}
          strokeWidth="2.5"
        />

        {/* Compact inline SVG physics legend */}
        <text
          x="600"
          y="128"
          textAnchor="middle"
          fill={palette.svgInkMuted}
          fontSize="13"
          fontFamily="monospace"
        >
          {`${distanceKm} km | r1 ${linkBudget.fresnelMidMeters.toFixed(1)} m | Loss ${linkBudget.totalPathLossDb.toFixed(1)} dB | ${linkBudget.sMeter.label}`}
        </text>
      </svg>

      {onRetry && (
        <div className="schematic-retry-bar">
          <span className="schematic-status">
            2D schematic view active ({band.shortLabel})
          </span>
          <button
            type="button"
            className="btn-secondary schematic-retry-btn"
            onClick={onRetry}
          >
            Retry 3D view
          </button>
        </div>
      )}
    </div>
  );
}
