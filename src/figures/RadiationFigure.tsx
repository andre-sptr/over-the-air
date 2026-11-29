import { useState } from 'react';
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
  const whipTop = 192 - whipH;

  return (
    <svg
      role="img"
      viewBox="0 0 540 340"
      className="stage-fallback-svg"
      aria-label={`Dipole torus radiation field at ${band.shortLabel}`}
    >
      <title>Quarter-wave antenna radiation lobe ({band.shortLabel})</title>
      {/* Left & Right dipole torus lobes */}
      <ellipse
        cx="198"
        cy={whipTop + whipH * 0.42}
        rx="74"
        ry="42"
        fill={palette.txAccent}
        fillOpacity={isTransmitting ? 0.16 : 0.06}
        stroke={palette.txAccent}
        strokeWidth="1.75"
        strokeDasharray="4 4"
      />
      <ellipse
        cx="350"
        cy={whipTop + whipH * 0.42}
        rx="74"
        ry="42"
        fill={palette.txAccent}
        fillOpacity={isTransmitting ? 0.16 : 0.06}
        stroke={palette.txAccent}
        strokeWidth="1.75"
        strokeDasharray="4 4"
      />
      {/* Handheld silhouette */}
      <line
        x1="274"
        y1="192"
        x2="274"
        y2={whipTop}
        stroke={palette.svgTower}
        strokeWidth="5"
        strokeLinecap="round"
      />
      <rect
        x="246"
        y="192"
        width="44"
        height="78"
        rx="7"
        fill={palette.chassisBody}
      />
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
    <div className="figure-block">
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
    </div>
  );
}
