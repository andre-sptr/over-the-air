import { FigureConsole } from '../components/FigureConsole';
import {
  FigureControlTray,
  TrayActionButton,
} from '../components/FigureControlTray';
import {
  BAND_LIST,
  formatFrequencyMHz,
  formatQuarterWave,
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
  quarterWaveMeters,
}: {
  resolvedTheme: ResolvedTheme;
  band: RfBandConfig;
  isTransmitting: boolean;
  txPowerWatts: TxPowerWatts;
  quarterWaveMeters: number;
}) {
  const palette = SCENE_THEME_PALETTES[resolvedTheme];
  const whipLength = Math.round(78 * band.whipScale + 36);
  const whipTop = 180 - whipLength;
  const accent = isTransmitting ? palette.txAccent : palette.rxAccent;

  return (
    <svg
      role="img"
      viewBox="0 0 540 340"
      className="stage-fallback-svg"
      aria-label={`Handheld transceiver diagram on ${band.shortLabel}`}
    >
      <title>Handheld transceiver ({band.label})</title>
      <defs>
        <pattern
          id="ht-blueprint-grid"
          width="24"
          height="24"
          patternUnits="userSpaceOnUse"
        >
          <path
            d="M 24 0 L 0 0 0 24"
            fill="none"
            stroke={palette.svgGrid}
            strokeWidth="1"
            strokeOpacity="0.6"
          />
        </pattern>
      </defs>
      <rect width="540" height="340" fill={palette.svgBg} />
      <rect width="540" height="340" fill="url(#ht-blueprint-grid)" />

      {/* Centerline & antenna quarter-wave dimension guide */}
      <line
        x1="270"
        y1="14"
        x2="270"
        y2="328"
        stroke={palette.svgGrid}
        strokeWidth="1"
        strokeDasharray="4 4"
      />
      <line
        x1="342"
        y1={whipTop}
        x2="342"
        y2="176"
        stroke={palette.svgInkMuted}
        strokeWidth="1"
      />
      <line
        x1="336"
        y1={whipTop}
        x2="348"
        y2={whipTop}
        stroke={palette.svgInkMuted}
        strokeWidth="1"
      />
      <line
        x1="336"
        y1="176"
        x2="348"
        y2="176"
        stroke={palette.svgInkMuted}
        strokeWidth="1"
      />
      <text
        x="356"
        y={(whipTop + 176) / 2 + 4}
        fill={palette.svgInkMuted}
        fontSize="10"
        fontFamily="monospace"
      >
        λ/4 {formatQuarterWave(quarterWaveMeters)}
      </text>

      {/* Top rotary encoders */}
      <rect
        x="236"
        y="165"
        width="16"
        height="15"
        rx="2"
        fill={palette.chassisTrim}
      />
      <rect
        x="258"
        y="168"
        width="14"
        height="12"
        rx="2"
        fill={palette.chassisTrim}
      />

      {/* SMA bulkhead collar & quarter-wave whip */}
      <rect
        x="284"
        y="169"
        width="14"
        height="11"
        rx="2"
        fill={palette.chassisMetal}
      />
      <line
        x1="291"
        y1="170"
        x2="291"
        y2={whipTop}
        stroke={palette.svgTower}
        strokeWidth="6"
        strokeLinecap="round"
      />
      <circle
        cx="291"
        cy={whipTop}
        r="5.5"
        fill={isTransmitting ? palette.txAccent : palette.svgGrid}
      />

      {/* PTT guard & side switch */}
      <rect
        x="213"
        y="200"
        width="9"
        height="46"
        rx="3"
        fill={palette.chassisBezel}
      />
      <rect
        x={isTransmitting ? '216' : '212'}
        y="205"
        width="8"
        height="36"
        rx="2.5"
        fill={isTransmitting ? palette.txAccent : palette.chassisTrim}
      />
      <text
        x="202"
        y="227"
        textAnchor="end"
        fill={isTransmitting ? palette.txAccent : palette.svgInkMuted}
        fontSize="10"
        fontFamily="monospace"
      >
        PTT
      </text>

      {/* Chassis body, side rail, & recessed instrument bezel */}
      <rect
        x="220"
        y="180"
        width="98"
        height="138"
        rx="10"
        fill={palette.chassisBody}
        stroke={palette.chassisMetal}
        strokeWidth="1.25"
      />
      <rect
        x="314"
        y="196"
        width="4"
        height="104"
        rx="2"
        fill={palette.chassisMetal}
      />
      <rect
        x="228"
        y="189"
        width="82"
        height="120"
        rx="6"
        fill={palette.chassisBezel}
      />

      {/* OLED readout */}
      <rect
        x="234"
        y="196"
        width="70"
        height="46"
        rx="4"
        fill={palette.lcdBg}
        stroke={accent}
        strokeWidth="1.2"
      />
      <text
        x="269"
        y="214"
        textAnchor="middle"
        fill={palette.lcdTextPrimary}
        fontSize="11"
        fontFamily="monospace"
        fontWeight="700"
      >
        {formatFrequencyMHz(band.frequencyMHz)}
      </text>
      <text
        x="269"
        y="231"
        textAnchor="middle"
        fill={isTransmitting ? palette.lcdTxAccent : palette.lcdTextMuted}
        fontSize="10"
        fontFamily="monospace"
      >
        {isTransmitting ? `TX ${txPowerWatts}W` : 'STANDBY'}
      </text>

      {/* Speaker grille pocket & horizontal ribs */}
      <rect
        x="236"
        y="254"
        width="66"
        height="44"
        rx="4"
        fill={palette.chassisGrip}
      />
      {[263, 271, 279, 287].map((yPos) => (
        <rect
          key={yPos}
          x="244"
          y={yPos}
          width="50"
          height="2.5"
          rx="1"
          fill={palette.chassisMetal}
          fillOpacity="0.65"
        />
      ))}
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
    <FigureConsole
      figureId="FIG 01"
      title="HANDHELD TRANSCEIVER CHASSIS"
      badge={
        isTransmitting
          ? `TX · ${txPowerWatts}W · ${activeBand.shortLabel}`
          : `STANDBY · ${activeBand.shortLabel}`
      }
      statusTone={isTransmitting ? 'blue' : 'amber'}
      stage={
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
              quarterWaveMeters={linkBudget.quarterWaveMeters}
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
      }
      controls={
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
      }
    />
  );
}
