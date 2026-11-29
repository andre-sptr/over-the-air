import { useState } from 'react';
import {
  FigureControlTray,
  TrayActionButton,
} from '../components/FigureControlTray';
import {
  BAND_LIST,
  calculateDirectSimplexBudget,
  type BandId,
  type LinkBudgetResult,
  type RfBandConfig,
  type TxPowerWatts,
} from '../lib/rfPhysics';
import { SCENE_THEME_PALETTES, type ResolvedTheme } from '../lib/theme';
import { GroundContactShadow } from '../scene/GroundContactShadow';
import { HandheldTransceiver } from '../scene/HandheldTransceiver';
import { InlineStage3D } from '../scene/InlineStage3D';
import { TerrainFresnelModel } from '../scene/TerrainFresnelModel';
import { RX_POSITION, TX_POSITION } from '../scene/sceneMath';

interface EndToEndLinkFigureProps {
  resolvedTheme: ResolvedTheme;
  activeBand: RfBandConfig;
  repeaterBudget: LinkBudgetResult;
  distanceKm: number;
  ridgeOffsetMeters: number;
  txPowerWatts: TxPowerWatts;
  isTransmitting: boolean;
  isPaused: boolean;
  prefersReducedMotion: boolean;
  onSelectBand: (bandId: BandId) => void;
  onSelectTxPower: (watts: TxPowerWatts) => void;
  onToggleTransmit: () => void;
  onResetLab: () => void;
}

function EndToEndFallbackSvg({
  resolvedTheme,
  linkMode,
  isTransmitting,
  squelchOpen,
}: {
  resolvedTheme: ResolvedTheme;
  linkMode: 'repeater' | 'simplex';
  isTransmitting: boolean;
  squelchOpen: boolean;
}) {
  const palette = SCENE_THEME_PALETTES[resolvedTheme];
  return (
    <svg
      role="img"
      viewBox="0 0 600 320"
      className="stage-fallback-svg"
      aria-label={`Valley-to-valley radio path in ${linkMode} mode`}
    >
      <title>Handheld to Hilltop Repeater to Distant Receiver</title>
      <path
        d="M0 280 L110 272 L185 182 L300 132 L420 218 L510 272 L600 280 L600 320 L0 320 Z"
        fill={palette.svgTerrainFill}
        stroke={palette.svgTerrainStroke}
        strokeWidth="1.75"
      />
      <line x1="300" y1="132" x2="300" y2="70" stroke={palette.svgTower} strokeWidth="3" />
      <circle cx="300" cy="67" r="4.5" fill={palette.txAccent} />
      <rect x="64" y="232" width="24" height="40" rx="4" fill={palette.chassisBody} />
      <line x1="80" y1="232" x2="80" y2="205" stroke={palette.svgTower} strokeWidth="2.5" />
      <rect x="512" y="232" width="24" height="40" rx="4" fill={palette.chassisBody} />
      <line x1="520" y1="232" x2="520" y2="205" stroke={palette.svgTower} strokeWidth="2.5" />
      {linkMode === 'repeater' ? (
        <>
          <line
            x1="80"
            y1="205"
            x2="300"
            y2="70"
            stroke={palette.txAccent}
            strokeWidth="2.5"
            strokeOpacity={isTransmitting ? 0.9 : 0.35}
          />
          <line
            x1="300"
            y1="70"
            x2="520"
            y2="205"
            stroke={palette.rxAccent}
            strokeWidth="2.5"
            strokeOpacity={isTransmitting && squelchOpen ? 0.9 : 0.3}
          />
        </>
      ) : (
        <>
          <line
            x1="80"
            y1="205"
            x2="188"
            y2="205"
            stroke={palette.obstructedAccent}
            strokeWidth="2.75"
          />
          <line
            x1="188"
            y1="205"
            x2="520"
            y2="205"
            stroke={palette.obstructedAccent}
            strokeDasharray="5 5"
            strokeWidth="1.25"
            strokeOpacity="0.55"
          />
        </>
      )}
    </svg>
  );
}

export function EndToEndLinkFigure({
  resolvedTheme,
  activeBand,
  repeaterBudget,
  distanceKm,
  ridgeOffsetMeters,
  txPowerWatts,
  isTransmitting,
  isPaused,
  prefersReducedMotion,
  onSelectBand,
  onSelectTxPower,
  onToggleTransmit,
  onResetLab,
}: EndToEndLinkFigureProps) {
  const [linkMode, setLinkMode] = useState<'repeater' | 'simplex'>('repeater');
  const palette = SCENE_THEME_PALETTES[resolvedTheme];

  const simplexBudget = calculateDirectSimplexBudget({
    frequencyMHz: activeBand.frequencyMHz,
    distanceKm,
    txPowerWatts,
  });

  const activeBudget = linkMode === 'repeater' ? repeaterBudget : simplexBudget;
  const rxReceiving = isTransmitting && activeBudget.squelchOpen;

  return (
    <div className="figure-block">
      <InlineStage3D
        cameraPosition={[0, 6.8, 21.4]}
        cameraTarget={[0, 1.55, 0]}
        fov={40}
        heightClass="stage-h-lg"
        caption="Not to scale. Drag to inspect the full valley-to-mountain-to-valley link."
        ariaLabel="End-to-end 3D diorama comparing blocked direct simplex against hilltop repeater relay between two handheld radios"
        resolvedTheme={resolvedTheme}
        prefersReducedMotion={prefersReducedMotion}
        fallbackSvg={
          <EndToEndFallbackSvg
            resolvedTheme={resolvedTheme}
            linkMode={linkMode}
            isTransmitting={isTransmitting}
            squelchOpen={activeBudget.squelchOpen}
          />
        }
      >
        <GroundContactShadow
          position={[TX_POSITION[0], 0.21, TX_POSITION[2]]}
          size={[2.1, 1.5]}
          palette={palette}
        />
        <GroundContactShadow
          position={[RX_POSITION[0], 0.21, RX_POSITION[2]]}
          size={[2.1, 1.5]}
          palette={palette}
        />

        <HandheldTransceiver
          position={TX_POSITION}
          role="tx"
          palette={palette}
          band={activeBand}
          active={isTransmitting}
          squelchOpen={activeBudget.squelchOpen}
          txPowerWatts={txPowerWatts}
          sUnits={activeBudget.sMeter.sUnits}
          sMeterLabel={activeBudget.sMeter.label}
          isPaused={isPaused}
          prefersReducedMotion={prefersReducedMotion}
        />

        <TerrainFresnelModel
          palette={palette}
          band={activeBand}
          linkBudget={activeBudget}
          distanceKm={distanceKm}
          ridgeOffsetMeters={ridgeOffsetMeters}
          isTransmitting={isTransmitting}
          isPaused={isPaused}
          prefersReducedMotion={prefersReducedMotion}
          showFresnelEllipsoid={false}
          linkMode={linkMode}
          showRadios
        />

        <HandheldTransceiver
          position={RX_POSITION}
          role="rx"
          palette={palette}
          band={activeBand}
          active={isTransmitting}
          squelchOpen={activeBudget.squelchOpen}
          txPowerWatts={txPowerWatts}
          sUnits={activeBudget.sMeter.sUnits}
          sMeterLabel={activeBudget.sMeter.label}
          isPaused={isPaused}
          prefersReducedMotion={prefersReducedMotion}
        />
      </InlineStage3D>

      <FigureControlTray
        prompt={
          !isTransmitting ? (
            'Transmitter is in standby. Key up the radio to send a call across the mountain.'
          ) : linkMode === 'simplex' ? (
            'Direct simplex slams into solid rock: received power sinks well below -120 dBm, so HT B stays completely silent.'
          ) : activeBudget.squelchOpen ? (
            'Via hilltop repeater: uplink clears the ridge and downlink floods the east valley, opening squelch with crisp audio.'
          ) : (
            'Even via the repeater, the lifted Fresnel obstruction or high frequency loss closed the squelch gate.'
          )
        }
        actions={
          <>
            <TrayActionButton
              label="Direct Simplex"
              tone="red"
              active={linkMode === 'simplex'}
              onClick={() => setLinkMode('simplex')}
            />
            <TrayActionButton
              label="Via Repeater"
              tone="emerald"
              active={linkMode === 'repeater'}
              onClick={() => setLinkMode('repeater')}
            />
            {([0.5, 5] as const).map((watts) => (
              <TrayActionButton
                key={watts}
                label={`${watts} W TX`}
                tone="blue"
                active={txPowerWatts === watts}
                onClick={() => onSelectTxPower(watts)}
              />
            ))}
            {BAND_LIST.map((band) => (
              <TrayActionButton
                key={band.id}
                label={band.shortLabel}
                tone="amber"
                active={band.id === activeBand.id}
                onClick={() => onSelectBand(band.id)}
              />
            ))}
            <TrayActionButton
              label="Reset"
              tone="ghost"
              disabled={
                linkMode === 'repeater' &&
                txPowerWatts === 5 &&
                activeBand.id === 'vhf' &&
                isTransmitting
              }
              onClick={() => {
                setLinkMode('repeater');
                onResetLab();
                if (!isTransmitting) onToggleTransmit();
              }}
            />
          </>
        }
        hint="Toggle Direct Simplex vs. Via Repeater to watch the speaker sound rings and S-meter react immediately."
      >
        <div className="receiver-instrument-inline">
          <div className="receiver-status-row">
            <span
              className="clearance-badge"
              data-status={
                !isTransmitting
                  ? 'marginal'
                  : activeBudget.squelchOpen
                    ? 'clear'
                    : 'obstructed'
              }
            >
              <span>
                {!isTransmitting
                  ? 'Transmitter Standby'
                  : activeBudget.squelchOpen
                    ? 'Squelch: OPEN'
                    : 'Squelch: CLOSED'}
              </span>
            </span>

            <span className="mono-num receiver-smeter-text">
              {rxReceiving ? activeBudget.sMeter.label : 'S0'}
            </span>
          </div>

          <div
            className="smeter-bars"
            role="img"
            aria-label={`Receiver S-meter reading ${rxReceiving ? activeBudget.sMeter.label : 'S0'}`}
          >
            {Array.from({ length: 10 }, (_, idx) => {
              const lit =
                rxReceiving && idx <= activeBudget.sMeter.sUnits;
              return (
                <span
                  key={idx}
                  className="smeter-bar"
                  data-lit={lit}
                  data-over={idx >= 8}
                />
              );
            })}
          </div>

          <dl className="tray-spec-grid">
            <div className="tray-spec-cell">
              <dt>RX RSSI</dt>
              <dd className="mono-num">
                {isTransmitting
                  ? `${activeBudget.rxPowerDbm.toFixed(1)} dBm`
                  : 'Standby'}
              </dd>
            </div>
            <div className="tray-spec-cell">
              <dt>Total Loss</dt>
              <dd className="mono-num">
                {activeBudget.totalPathLossDb.toFixed(1)} dB
              </dd>
            </div>
            <div className="tray-spec-cell">
              <dt>Fade Margin</dt>
              <dd className="mono-num">
                {isTransmitting
                  ? `${activeBudget.fadeMarginDb >= 0 ? '+' : ''}${activeBudget.fadeMarginDb.toFixed(1)} dB`
                  : '0.0 dB'}
              </dd>
            </div>
            <div className="tray-spec-cell">
              <dt>Squelch Gate</dt>
              <dd className="mono-num">-120 dBm</dd>
            </div>
          </dl>
        </div>
      </FigureControlTray>
    </div>
  );
}
