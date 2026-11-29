import {
  FigureControlTray,
  TrayActionButton,
} from '../components/FigureControlTray';
import {
  BAND_LIST,
  formatFrequencyMHz,
  type BandId,
  type LinkBudgetResult,
  type RfBandConfig,
  type TxPowerWatts,
} from '../lib/rfPhysics';
import { SCENE_THEME_PALETTES, type ResolvedTheme } from '../lib/theme';
import { GroundContactShadow } from '../scene/GroundContactShadow';
import { HandheldTransceiver } from '../scene/HandheldTransceiver';
import { InlineStage3D } from '../scene/InlineStage3D';

interface HandheldFigureProps {
  resolvedTheme: ResolvedTheme;
  activeBand: RfBandConfig;
  linkBudget: LinkBudgetResult;
  txPowerWatts: TxPowerWatts;
  isTransmitting: boolean;
  isPaused: boolean;
  prefersReducedMotion: boolean;
  onToggleTransmit: () => void;
  onSelectBand: (bandId: BandId) => void;
  onReset: () => void;
}

function HandheldFallbackSvg({
  resolvedTheme,
  band,
  isTransmitting,
  txPowerWatts,
}: {
  resolvedTheme: ResolvedTheme;
  band: RfBandConfig;
  isTransmitting: boolean;
  txPowerWatts: TxPowerWatts;
}) {
  const palette = SCENE_THEME_PALETTES[resolvedTheme];
  const whipLength = Math.round(78 * band.whipScale + 36);
  const whipTop = 180 - whipLength;

  return (
    <svg
      role="img"
      viewBox="0 0 540 340"
      className="stage-fallback-svg"
      aria-label={`Handheld transceiver diagram on ${band.shortLabel}`}
    >
      <title>Handheld transceiver ({band.label})</title>
      <line
        x1="286"
        y1="180"
        x2="286"
        y2={whipTop}
        stroke={palette.svgTower}
        strokeWidth="6"
        strokeLinecap="round"
      />
      <circle
        cx="286"
        cy={whipTop}
        r="6"
        fill={isTransmitting ? palette.txAccent : palette.svgGrid}
      />
      <rect
        x="220"
        y="180"
        width="92"
        height="136"
        rx="10"
        fill={palette.chassisBody}
      />
      <rect x="232" y="198" width="68" height="44" rx="5" fill={palette.lcdBg} />
      <text
        x="266"
        y="218"
        textAnchor="middle"
        fill={palette.lcdTextPrimary}
        fontSize="12"
        fontFamily="monospace"
        fontWeight="700"
      >
        {band.shortLabel}
      </text>
      <text
        x="266"
        y="233"
        textAnchor="middle"
        fill={isTransmitting ? palette.lcdTxAccent : palette.lcdTextMuted}
        fontSize="10"
        fontFamily="monospace"
      >
        {isTransmitting ? `TX ${txPowerWatts}W` : 'STANDBY'}
      </text>
      <rect
        x="212"
        y="204"
        width="8"
        height="38"
        rx="3"
        fill={isTransmitting ? palette.txAccent : palette.chassisTrim}
      />
      <rect x="236" y="256" width="60" height="42" rx="4" fill={palette.chassisGrip} />
    </svg>
  );
}

export function HandheldFigure({
  resolvedTheme,
  activeBand,
  linkBudget,
  txPowerWatts,
  isTransmitting,
  isPaused,
  prefersReducedMotion,
  onToggleTransmit,
  onSelectBand,
  onReset,
}: HandheldFigureProps) {
  const palette = SCENE_THEME_PALETTES[resolvedTheme];
  const isDefault = activeBand.id === 'vhf' && isTransmitting;

  return (
    <div className="figure-block">
      <InlineStage3D
        cameraPosition={[-2.5, 2.05, 4.9]}
        cameraTarget={[0, 1.38, 0]}
        fov={38}
        heightClass="stage-h-md"
        caption="Not to scale. Drag to rotate the handheld radio."
        ariaLabel="Interactive 3D handheld transceiver showing Push-to-Talk switch, live OLED screen, and quarter-wave whip antenna"
        resolvedTheme={resolvedTheme}
        prefersReducedMotion={prefersReducedMotion}
        fallbackSvg={
          <HandheldFallbackSvg
            resolvedTheme={resolvedTheme}
            band={activeBand}
            isTransmitting={isTransmitting}
            txPowerWatts={txPowerWatts}
          />
        }
      >
        <GroundContactShadow
          position={[0, -0.02, 0]}
          size={[2.4, 1.75]}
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
      </InlineStage3D>

      <FigureControlTray
        prompt={
          isTransmitting ? (
            <>
              Transmitting at{' '}
              <strong className="mono-num">
                {formatFrequencyMHz(activeBand.frequencyMHz)}
              </strong>{' '}
              ({txPowerWatts} W). Side PTT switch is latched in and OLED glows
              blue.
            </>
          ) : (
            <>
              Receiver standby on{' '}
              <strong className="mono-num">
                {formatFrequencyMHz(activeBand.frequencyMHz)}
              </strong>
              . Power amplifier is idle and speaker path is open.
            </>
          )
        }
        actions={
          <>
            <TrayActionButton
              label={isTransmitting ? 'Release PTT' : 'Key Up Radio'}
              tone={isTransmitting ? 'blue' : 'amber'}
              active={isTransmitting}
              onClick={onToggleTransmit}
            />
            {BAND_LIST.map((band) => (
              <TrayActionButton
                key={band.id}
                label={band.shortLabel}
                tone="emerald"
                active={band.id === activeBand.id}
                onClick={() => onSelectBand(band.id)}
              />
            ))}
            <TrayActionButton
              label="Reset"
              tone="ghost"
              disabled={isDefault}
              onClick={onReset}
            />
          </>
        }
        hint="Switch frequencies to watch the PLL OLED readout and antenna whip length update."
      />
    </div>
  );
}
