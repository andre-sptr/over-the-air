import { useMemo, useState } from 'react';
import * as THREE from 'three';
import { FigureConsole } from '../components/FigureConsole';
import {
  FigureControlTray,
  TrayActionButton,
} from '../components/FigureControlTray';
import { formatFrequencyMHz, type RfBandConfig } from '../lib/rfPhysics';
import { SCENE_THEME_PALETTES, type ResolvedTheme } from '../lib/theme';
import { GroundContactShadow } from '../scene/GroundContactShadow';
import { InlineStage3D } from '../scene/InlineStage3D';
import { RepeaterSummitModel } from '../scene/RepeaterSummitModel';

interface RepeaterStationFigureProps {
  resolvedTheme: ResolvedTheme;
  activeBand: RfBandConfig;
  isTransmitting: boolean;
  isPaused: boolean;
  prefersReducedMotion: boolean;
  onPingCue?: () => void;
}

function RepeaterFallbackSvg({
  resolvedTheme,
  band,
}: {
  resolvedTheme: ResolvedTheme;
  band: RfBandConfig;
}) {
  const palette = SCENE_THEME_PALETTES[resolvedTheme];
  const downlinkFreq = band.frequencyMHz + band.repeaterOffsetMHz;

  return (
    <svg
      role="img"
      viewBox="0 0 540 340"
      className="stage-fallback-svg"
      aria-label={`Hilltop repeater station with 6-cavity duplexer on ${band.shortLabel}`}
    >
      <title>Hilltop Repeater Station &amp; Cavity Duplexer</title>
      <defs>
        <pattern
          id="repeater-blueprint-grid"
          width="24"
          height="24"
          patternUnits="userSpaceOnUse"
        >
          <path
            d="M 24 0 L 0 0 0 24"
            fill="none"
            stroke={palette.svgGrid}
            strokeWidth="1"
            strokeOpacity="0.55"
          />
        </pattern>
      </defs>
      <rect width="540" height="340" fill={palette.svgBg} />
      <rect width="540" height="340" fill="url(#repeater-blueprint-grid)" />

      {/* Summit ridge profile */}
      <path
        d="M24 316 L160 250 L270 232 L385 256 L516 316 Z"
        fill={palette.svgTerrainFill}
        stroke={palette.svgTerrainStroke}
        strokeWidth="1.75"
      />
      <rect
        x="170"
        y="228"
        width="160"
        height="8"
        rx="2"
        fill={palette.repeaterPad}
      />

      {/* Weatherproof shelter + 6-cavity duplexer rack */}
      <rect
        x="176"
        y="174"
        width="96"
        height="54"
        rx="4"
        fill={palette.repeaterShelter}
        stroke={palette.svgTerrainStroke}
      />
      <rect
        x="182"
        y="184"
        width="84"
        height="36"
        rx="2"
        fill={palette.repeaterRack}
      />

      {/* 3 RX uplink cavities (left) + 3 TX downlink cavities (right) */}
      {[0, 1, 2, 3, 4, 5].map((i) => {
        const isRxBank = i < 3;
        const cx = 190 + i * 11 + (isRxBank ? 0 : 8);
        return (
          <g key={i}>
            <rect
              x={cx}
              y="191"
              width="7"
              height="24"
              rx="1.5"
              fill={palette.repeaterCavity}
            />
            <rect
              x={cx + 1.5}
              y="187"
              width="4"
              height="4"
              rx="1"
              fill={isRxBank ? palette.txAccent : palette.rxAccent}
            />
          </g>
        );
      })}

      {/* Cavity bank annotations */}
      <text
        x="204"
        y="167"
        textAnchor="middle"
        fill={palette.txAccent}
        fontSize="9"
        fontFamily="monospace"
        fontWeight="700"
      >
        3 RX CAV
      </text>
      <text
        x="252"
        y="167"
        textAnchor="middle"
        fill={palette.rxAccent}
        fontSize="9"
        fontFamily="monospace"
        fontWeight="700"
      >
        3 TX CAV
      </text>

      {/* Lattice mast & collinear radome */}
      <line
        x1="296"
        y1="228"
        x2="296"
        y2="82"
        stroke={palette.svgTower}
        strokeWidth="4"
      />
      <circle cx="296" cy="76" r="6" fill={palette.txAccent} />

      {/* Uplink & Downlink beams */}
      <line
        x1="56"
        y1="146"
        x2="290"
        y2="86"
        stroke={palette.txAccent}
        strokeWidth="2.4"
        strokeDasharray="6 4"
      />
      <line
        x1="302"
        y1="86"
        x2="484"
        y2="152"
        stroke={palette.rxAccent}
        strokeWidth="2.4"
      />
      <text
        x="96"
        y="112"
        fill={palette.txAccent}
        fontSize="11"
        fontFamily="monospace"
        fontWeight="600"
      >
        RX {formatFrequencyMHz(band.frequencyMHz)}
      </text>
      <text
        x="348"
        y="114"
        fill={palette.rxAccent}
        fontSize="11"
        fontFamily="monospace"
        fontWeight="600"
      >
        TX {formatFrequencyMHz(downlinkFreq)}
      </text>
    </svg>
  );
}

export function RepeaterStationFigure({
  resolvedTheme,
  activeBand,
  isTransmitting,
  isPaused,
  prefersReducedMotion,
  onPingCue,
}: RepeaterStationFigureProps) {
  const [relayMode, setRelayMode] = useState<'both' | 'uplink' | 'downlink'>(
    'both',
  );
  const [inspectCavities, setInspectCavities] = useState(false);
  const [cameraPresetKey, setCameraPresetKey] = useState(0);

  const palette = SCENE_THEME_PALETTES[resolvedTheme];
  const downlinkFreqMHz =
    activeBand.frequencyMHz + activeBand.repeaterOffsetMHz;

  const uplinkDir = useMemo(() => {
    const start = new THREE.Vector3(-4.2, 1.8, 0);
    const end = new THREE.Vector3(0.3, 3.55, 0);
    const mid = new THREE.Vector3().addVectors(start, end).multiplyScalar(0.5);
    const dir = new THREE.Vector3().subVectors(end, start).normalize();
    const quat = new THREE.Quaternion().setFromUnitVectors(
      new THREE.Vector3(0, 1, 0),
      dir,
    );
    return { mid, quat, len: start.distanceTo(end) };
  }, []);

  const downlinkDir = useMemo(() => {
    const start = new THREE.Vector3(0.3, 3.55, 0);
    const end = new THREE.Vector3(4.5, 1.8, 0);
    const mid = new THREE.Vector3().addVectors(start, end).multiplyScalar(0.5);
    const dir = new THREE.Vector3().subVectors(end, start).normalize();
    const quat = new THREE.Quaternion().setFromUnitVectors(
      new THREE.Vector3(0, 1, 0),
      dir,
    );
    return { mid, quat, len: start.distanceTo(end) };
  }, []);

  const cameraPosition: [number, number, number] = inspectCavities
    ? [-0.55, 1.05, 2.55]
    : [1.95, 3.15, 7.6];
  const cameraTarget: [number, number, number] = inspectCavities
    ? [-0.55, 0.52, 0.35]
    : [0, 2.0, 0];

  const handleToggleCavities = () => {
    setInspectCavities((prev) => !prev);
    setCameraPresetKey((prev) => prev + 1);
  };

  const handleReset = () => {
    setRelayMode('both');
    setInspectCavities(false);
    setCameraPresetKey((prev) => prev + 1);
  };

  const isDefault = relayMode === 'both' && !inspectCavities;

  return (
    <FigureConsole
      figureId="FIG 05"
      title="HILLTOP REPEATER & DUPLEXER"
      badge={`${activeBand.duplexLabel} SPLIT`}
      statusTone={inspectCavities ? 'amber' : 'emerald'}
      stage={
        <InlineStage3D
          cameraPosition={cameraPosition}
          cameraTarget={cameraTarget}
          cameraPresetKey={cameraPresetKey}
          fov={40}
          heightClass="stage-h-lg"
          caption="Not to scale. Drag to inspect the 6-cavity copper duplexer and collinear mast."
          ariaLabel="Interactive 3D hilltop repeater station showing solar shelter, 6 copper cavity duplexer resonators, and lattice mast"
          resolvedTheme={resolvedTheme}
          prefersReducedMotion={prefersReducedMotion}
          fallbackSvg={
            <RepeaterFallbackSvg
              resolvedTheme={resolvedTheme}
              band={activeBand}
            />
          }
        >
          <GroundContactShadow
            position={[0, -0.02, 0]}
            size={[4.2, 2.8]}
            palette={palette}
          />
          {/* Subtle summit pedestal mound */}
          <mesh position={[0, -0.1, 0]}>
            <cylinderGeometry args={[1.55, 2.05, 0.2, 36]} />
            <meshStandardMaterial
              color={palette.terrainRidge}
              roughness={0.85}
              metalness={0.05}
            />
          </mesh>

          <RepeaterSummitModel
            position={[0, 0, 0]}
            palette={palette}
            isTransmitting={isTransmitting}
            isPaused={isPaused}
            prefersReducedMotion={prefersReducedMotion}
            highlightCavities={inspectCavities}
            activeState={relayMode}
          />

          {/* Incoming Uplink Beam */}
          {(relayMode === 'both' || relayMode === 'uplink') && (
            <group position={uplinkDir.mid} quaternion={uplinkDir.quat}>
              <mesh>
                <cylinderGeometry args={[0.024, 0.024, uplinkDir.len, 10, 1]} />
                <meshBasicMaterial
                  color={palette.txAccent}
                  transparent
                  opacity={isTransmitting ? 0.88 : 0.28}
                />
              </mesh>
            </group>
          )}

          {/* Outgoing Downlink Beam */}
          {(relayMode === 'both' || relayMode === 'downlink') && (
            <group position={downlinkDir.mid} quaternion={downlinkDir.quat}>
              <mesh>
                <cylinderGeometry
                  args={[0.024, 0.024, downlinkDir.len, 10, 1]}
                />
                <meshBasicMaterial
                  color={palette.rxAccent}
                  transparent
                  opacity={isTransmitting ? 0.88 : 0.28}
                />
              </mesh>
            </group>
          )}
        </InlineStage3D>
      }
      controls={
        <FigureControlTray
          prompt={
            inspectCavities
              ? 'Zoomed into the 6 copper duplexer cavities: 3 pass the incoming uplink, 3 pass the offset downlink.'
              : relayMode === 'uplink'
                ? `Listening on uplink ${formatFrequencyMHz(activeBand.frequencyMHz)} into the left 3 RX cavities.`
                : relayMode === 'downlink'
                  ? `Retransmitting simultaneously on ${formatFrequencyMHz(downlinkFreqMHz)} through the right 3 TX cavities.`
                  : `Duplex split active (${activeBand.duplexLabel}): uplink and downlink share one mast without self-interference.`
          }
          actions={
            <>
              <TrayActionButton
                label="Ping Uplink"
                tone="blue"
                active={relayMode === 'uplink'}
                onClick={() => {
                  setRelayMode('uplink');
                  onPingCue?.();
                }}
              />
              <TrayActionButton
                label="Relay Downlink"
                tone="emerald"
                active={relayMode === 'downlink'}
                onClick={() => {
                  setRelayMode('downlink');
                  onPingCue?.();
                }}
              />
              <TrayActionButton
                label={inspectCavities ? 'Overview' : 'Inspect Cavities'}
                tone="amber"
                active={inspectCavities}
                onClick={handleToggleCavities}
              />
              <TrayActionButton
                label="Reset"
                tone="ghost"
                disabled={isDefault}
                onClick={handleReset}
              />
            </>
          }
          hint="Click Inspect Cavities to zoom straight toward the six copper resonators on the shelter wall."
        >
          <div className="duplexer-split" aria-label="Repeater frequency split">
            <div className="duplexer-node">
              <span className="duplexer-label">Uplink RX</span>
              <strong className="mono-num">
                {formatFrequencyMHz(activeBand.frequencyMHz)}
              </strong>
            </div>
            <div className="duplexer-node duplexer-node-center">
              <span className="duplexer-label">Cavity Split</span>
              <strong className="mono-num">{activeBand.duplexLabel}</strong>
            </div>
            <div className="duplexer-node">
              <span className="duplexer-label">Downlink TX</span>
              <strong className="mono-num">
                {formatFrequencyMHz(downlinkFreqMHz)}
              </strong>
            </div>
          </div>
        </FigureControlTray>
      }
    />
  );
}
