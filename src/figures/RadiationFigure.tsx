import { useState } from 'react';
import { FigureConsole } from '../components/FigureConsole';
import {
  FigureControlTray,
  TrayActionButton,
} from '../components/FigureControlTray';
import {
  BAND_LIST,
  calculateQuarterWaveMeters,
  formatQuarterWave,
  formatWavelength,
  type BandId,
  type LinkBudgetResult,
  type RfBandConfig,
  type TxPowerWatts,
} from '../lib/rfPhysics';
import { SCENE_THEME_PALETTES, type ResolvedTheme } from '../lib/theme';
import { GroundContactShadow } from '../scene/GroundContactShadow';
import { HandheldTransceiver } from '../scene/HandheldTransceiver';
import { InlineStage3D } from '../scene/InlineStage3D';
import { RadiationField } from '../scene/RadiationField';

interface RadiationFigureProps {
  resolvedTheme: ResolvedTheme;
  activeBand: RfBandConfig;
  linkBudget: LinkBudgetResult;
  txPowerWatts: TxPowerWatts;
  isTransmitting: boolean;
  isPaused: boolean;
  prefersReducedMotion: boolean;
  onSelectBand: (bandId: BandId) => void;
  onToggleTransmit: () => void;
  onReset: () => void;
  onPulseCue?: () => void;
}

function RadiationFallbackSvg({
  resolvedTheme,
  band,
  isTransmitting,
}: {
  resolvedTheme: ResolvedTheme;
  band: RfBandConfig;
  isTransmitting: boolean;
}) {
  const palette = SCENE_THEME_PALETTES[resolvedTheme];
  const whipH = Math.round(78 * band.whipScale + 32);
  const whipTop = 204 - whipH;
  const centerX = 274;
  const lobeCenterY = whipTop + whipH * 0.44;

  return (
    <svg
      role="img"
      viewBox="0 0 540 340"
      className="stage-fallback-svg"
      aria-label={`Dipole torus radiation field at ${band.shortLabel}`}
    >
      <title>Quarter-wave antenna radiation lobe ({band.shortLabel})</title>
      <rect width="540" height="340" fill={palette.svgBg} />

      {/* Polar azimuth/elevation reference rings */}
      {[46, 92, 138, 184].map((radius) => (
        <circle
          key={radius}
          cx={centerX}
          cy={lobeCenterY}
          r={radius}
          fill="none"
          stroke={palette.svgGrid}
          strokeWidth="1"
          strokeDasharray={radius === 184 ? 'none' : '3 4'}
        />
      ))}

      {/* Azimuth & zenith reference axes */}
      <line
        x1="54"
        y1={lobeCenterY}
        x2="494"
        y2={lobeCenterY}
        stroke={palette.svgGrid}
        strokeWidth="1"
      />
      <line
        x1={centerX}
        y1="14"
        x2={centerX}
        y2="322"
        stroke={palette.svgGrid}
        strokeWidth="1"
      />
      <text
        x="488"
        y={lobeCenterY - 6}
        textAnchor="end"
        fill={palette.svgInkMuted}
        fontSize="9.5"
        fontFamily="monospace"
      >
        0° HORIZON
      </text>
      <text
        x={centerX + 8}
        y="28"
        fill={palette.svgInkMuted}
        fontSize="9.5"
        fontFamily="monospace"
      >
        90° ZENITH NULL
      </text>

      {/* Left & Right dipole torus lobes */}
      <ellipse
        cx={centerX - 78}
        cy={lobeCenterY}
        rx="74"
        ry="44"
        fill={palette.txAccent}
        fillOpacity={isTransmitting ? 0.17 : 0.06}
        stroke={palette.txAccent}
        strokeWidth="1.75"
        strokeDasharray="4 4"
      />
      <ellipse
        cx={centerX + 78}
        cy={lobeCenterY}
        rx="74"
        ry="44"
        fill={palette.txAccent}
        fillOpacity={isTransmitting ? 0.17 : 0.06}
        stroke={palette.txAccent}
        strokeWidth="1.75"
        strokeDasharray="4 4"
      />

      {/* Standing-wave current sheath & handheld silhouette */}
      <line
        x1={centerX}
        y1="204"
        x2={centerX}
        y2={whipTop}
        stroke={palette.rxAccent}
        strokeOpacity={isTransmitting ? 0.45 : 0.16}
        strokeWidth="10"
        strokeLinecap="round"
      />
      <line
        x1={centerX}
        y1="204"
        x2={centerX}
        y2={whipTop}
        stroke={palette.svgTower}
        strokeWidth="4.5"
        strokeLinecap="round"
      />
      <circle
        cx={centerX}
        cy={whipTop}
        r="4"
        fill={isTransmitting ? palette.txAccent : palette.chassisTrim}
      />
      <rect
        x="244"
        y="204"
        width="46"
        height="82"
        rx="7"
        fill={palette.chassisBody}
        stroke={palette.chassisMetal}
        strokeWidth="1"
      />
      <rect x="251" y="214" width="32" height="22" rx="3" fill={palette.lcdBg} />
    </svg>
  );
}

export function RadiationFigure({
  resolvedTheme,
  activeBand,
  linkBudget,
  txPowerWatts,
  isTransmitting,
  isPaused,
  prefersReducedMotion,
  onSelectBand,
  onToggleTransmit,
  onReset,
  onPulseCue,
}: RadiationFigureProps) {
  const [pulseTrigger, setPulseTrigger] = useState(0);
  const palette = SCENE_THEME_PALETTES[resolvedTheme];

  const whipHeight = 0.85 * activeBand.whipScale + 0.45;
  const txTipOrigin: [number, number, number] = [0.27, 1.62 + whipHeight, 0];

  const handlePulse = () => {
    setPulseTrigger((prev) => prev + 1);
    onPulseCue?.();
    if (!isTransmitting) {
      onToggleTransmit();
    }
  };

  return (
    <FigureConsole
      figureId="FIG 03"
      title="QUARTER-WAVE RADIATION FIELD"
      badge={`${activeBand.shortLabel} · λ/4 ${formatQuarterWave(linkBudget.quarterWaveMeters)}`}
      statusTone={isTransmitting ? 'blue' : 'neutral'}
      stage={
        <InlineStage3D
          cameraPosition={[0.4, 3.25, 5.2]}
          cameraTarget={[0.15, 1.9, 0]}
          fov={42}
          heightClass="stage-h-lg"
          caption="Not to scale. Drag to view the overhead radiation null from above."
          ariaLabel="Interactive 3D dipole doughnut radiation pattern around the quarter-wave whip antenna"
          resolvedTheme={resolvedTheme}
          prefersReducedMotion={prefersReducedMotion}
          orbitMinPolar={0.1}
          orbitMaxPolar={Math.PI * 0.52}
          fallbackSvg={
            <RadiationFallbackSvg
              resolvedTheme={resolvedTheme}
              band={activeBand}
              isTransmitting={isTransmitting}
            />
          }
        >
          <GroundContactShadow
            position={[0, -0.02, 0]}
            size={[2.6, 1.85]}
            palette={palette}
          />
          <HandheldTransceiver
            position={[0, 0, 0]}
            role="tx"
            palette={palette}
            band={activeBand}
            active={isTransmitting}
            squelchOpen={linkBudget.squelchOpen}
            txPowerWatts={txPowerWatts}
            sUnits={linkBudget.sMeter.sUnits}
            sMeterLabel={linkBudget.sMeter.label}
            isPaused={isPaused}
            prefersReducedMotion={prefersReducedMotion}
          />
          <RadiationField
            origin={txTipOrigin}
            whipHeight={whipHeight}
            palette={palette}
            isTransmitting={isTransmitting}
            isPaused={isPaused}
            prefersReducedMotion={prefersReducedMotion}
            pulseTrigger={pulseTrigger}
          />
        </InlineStage3D>
      }
      controls={
        <FigureControlTray
          prompt="Compare physical whip length across frequencies. Notice the quiet null cone directly above the antenna tip."
          actions={
            <>
              {BAND_LIST.map((band) => {
                const qWave = formatQuarterWave(
                  calculateQuarterWaveMeters(band.frequencyMHz),
                );
                return (
                  <TrayActionButton
                    key={band.id}
                    label={`${band.shortLabel} (${qWave})`}
                    tone="blue"
                    active={band.id === activeBand.id}
                    onClick={() => onSelectBand(band.id)}
                  />
                );
              })}
              <TrayActionButton
                label="Pulse Field"
                tone="emerald"
                onClick={handlePulse}
              />
              <TrayActionButton
                label="Reset"
                tone="ghost"
                disabled={activeBand.id === 'vhf' && isTransmitting}
                onClick={() => {
                  setPulseTrigger(0);
                  onReset();
                }}
              />
            </>
          }
          hint="Try dragging straight downward from the top to inspect the overhead null."
        >
          <dl className="tray-spec-grid">
            <div className="tray-spec-cell">
              <dt>Quarter-Wave Whip</dt>
              <dd className="mono-num">
                {formatQuarterWave(linkBudget.quarterWaveMeters)}
              </dd>
            </div>
            <div className="tray-spec-cell">
              <dt>Full Wavelength</dt>
              <dd className="mono-num">
                {formatWavelength(linkBudget.wavelengthMeters)}
              </dd>
            </div>
            <div className="tray-spec-cell">
              <dt>Feed Impedance</dt>
              <dd className="mono-num">50 Ω</dd>
            </div>
            <div className="tray-spec-cell">
              <dt>Zenith Null</dt>
              <dd className="mono-num">90° Overhead</dd>
            </div>
          </dl>
        </FigureControlTray>
      }
    />
  );
}
