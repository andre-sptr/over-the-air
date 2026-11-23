import type { LinkBudgetResult, RfBandConfig } from '../lib/rfPhysics';

interface StaticSignalSchematicProps {
  activeChapterIndex: number;
  band: RfBandConfig;
  linkBudget: LinkBudgetResult;
  distanceKm: number;
  ridgeOffsetMeters: number;
  isTransmitting: boolean;
  onRetry?: () => void;
}

export function StaticSignalSchematic({
  activeChapterIndex,
  band,
  linkBudget,
  distanceKm,
  ridgeOffsetMeters,
  isTransmitting,
  onRetry,
}: StaticSignalSchematicProps) {
  const ellipseRy = Math.max(
    18,
    Math.min(54, linkBudget.fresnelMidMeters * 0.72),
  );
  // Spur ridge sits around x=400 between TX (x=205) and Repeater (x=600)
  // Direct ray height at x=400 is y=312; positive ridgeOffset lifts crest above ray.
  const spurY = Math.max(230, Math.min(390, 312 - ridgeOffsetMeters * 0.62));
  const fresnelColor =
    linkBudget.clearanceStatus === 'clear'
      ? '#67BFE0'
      : linkBudget.clearanceStatus === 'marginal'
        ? '#F2A649'
        : '#F07167';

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

        <rect width="1200" height="620" fill="#0B0F14" />

        {/* Topographic ridge profile with interactive mid-span spur */}
        <path
          d={`M0 510 L240 500 L345 ${Math.round(spurY + 55)} L400 ${Math.round(spurY)} L475 375 L600 285 L760 415 L950 500 L1200 508 L1200 620 L0 620 Z`}
          fill="#121A24"
          stroke="#27384D"
          strokeWidth="2"
        />

        {/* Repeater mast on ridge peak */}
        <line
          x1="600"
          y1="285"
          x2="600"
          y2="165"
          stroke="#8FA3B8"
          strokeWidth="3"
        />
        <line
          x1="584"
          y1="220"
          x2="616"
          y2="220"
          stroke="#5E738E"
          strokeWidth="2"
        />
        <circle
          cx="600"
          cy="160"
          r="6"
          fill={isTransmitting ? '#F2A649' : '#67BFE0'}
        />

        {/* 1st Fresnel zone clearance arc */}
        <ellipse
          cx="400"
          cy="312"
          rx="215"
          ry={ellipseRy}
          transform="rotate(-32 400 312)"
          fill={
            linkBudget.clearanceStatus === 'obstructed'
              ? 'rgba(240, 113, 103, 0.12)'
              : 'rgba(103, 191, 224, 0.08)'
          }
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
          stroke="#5E738E"
          strokeDasharray="5 6"
          strokeWidth="1.25"
          strokeOpacity="0.45"
        />

        {/* Uplink TX beam */}
        <line
          x1="205"
          y1="435"
          x2="600"
          y2="178"
          stroke="#F2A649"
          strokeWidth={activeChapterIndex <= 3 ? 3 : 2}
          strokeOpacity={isTransmitting ? 0.92 : 0.45}
        />

        {/* Downlink RX beam */}
        <line
          x1="600"
          y1="178"
          x2="995"
          y2="435"
          stroke="#67BFE0"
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
          rx="4"
          fill="#1D2633"
          stroke="#F2A649"
          strokeWidth="2"
        />
        <line
          x1="205"
          y1="445"
          x2="205"
          y2="405"
          stroke="#EEF2F6"
          strokeWidth="2.5"
        />

        <rect
          x="978"
          y="445"
          width="34"
          height="58"
          rx="4"
          fill="#1D2633"
          stroke="#67BFE0"
          strokeWidth="2"
        />
        <line
          x1="995"
          y1="445"
          x2="995"
          y2="405"
          stroke="#EEF2F6"
          strokeWidth="2.5"
        />

        {/* Compact inline SVG physics legend */}
        <text
          x="600"
          y="128"
          textAnchor="middle"
          fill="#B0BCCB"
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
