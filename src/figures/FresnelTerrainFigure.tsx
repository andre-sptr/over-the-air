import type { CSSProperties } from 'react';
import {
  FigureControlTray,
  TrayActionButton,
} from '../components/FigureControlTray';
import {
  DEFAULT_LINK_PARAMS,
  type LinkBudgetResult,
  type RfBandConfig,
  type TxPowerWatts,
} from '../lib/rfPhysics';
import { SCENE_THEME_PALETTES, type ResolvedTheme } from '../lib/theme';
import { GroundContactShadow } from '../scene/GroundContactShadow';
import { HandheldTransceiver } from '../scene/HandheldTransceiver';
import { InlineStage3D } from '../scene/InlineStage3D';
import { TerrainFresnelModel } from '../scene/TerrainFresnelModel';
import { TX_POSITION } from '../scene/sceneMath';

interface FresnelTerrainFigureProps {
  resolvedTheme: ResolvedTheme;
  activeBand: RfBandConfig;
  linkBudget: LinkBudgetResult;
  distanceKm: number;
  ridgeOffsetMeters: number;
  txPowerWatts: TxPowerWatts;
  isTransmitting: boolean;
  isPaused: boolean;
  prefersReducedMotion: boolean;
  onChangeDistance: (km: number) => void;
  onChangeRidgeOffset: (meters: number) => void;
  onResetLab: () => void;
}

function ClearanceStatusIcon({
  status,
}: {
  status: LinkBudgetResult['clearanceStatus'];
}) {
  if (status === 'clear') {
    return (
      <svg width="14" height="14" viewBox="0 0 16 16" aria-hidden="true">
        <circle
          cx="8"
          cy="8"
          r="6.2"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.6"
        />
        <path
          d="M5 8.2l2.1 2.1L11.2 6"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.6"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    );
  }
  if (status === 'marginal') {
    return (
      <svg width="14" height="14" viewBox="0 0 16 16" aria-hidden="true">
        <path
          d="M8 2.2L14.2 13H1.8Z"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.5"
          strokeLinejoin="round"
        />
        <line
          x1="8"
          y1="6.4"
          x2="8"
          y2="9.6"
          stroke="currentColor"
          strokeWidth="1.6"
          strokeLinecap="round"
        />
        <circle cx="8" cy="11.4" r="0.85" fill="currentColor" />
      </svg>
    );
  }
  return (
    <svg width="14" height="14" viewBox="0 0 16 16" aria-hidden="true">
      <circle
        cx="8"
        cy="8"
        r="6.2"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.6"
      />
      <line
        x1="5.5"
        y1="5.5"
        x2="10.5"
        y2="10.5"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="round"
      />
      <line
        x1="10.5"
        y1="5.5"
        x2="5.5"
        y2="10.5"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="round"
      />
    </svg>
  );
}

function FresnelProfileSvg({
  resolvedTheme,
  linkBudget,
  distanceKm,
  ridgeOffsetMeters,
  compact = false,
}: {
  resolvedTheme: ResolvedTheme;
  linkBudget: LinkBudgetResult;
  distanceKm: number;
  ridgeOffsetMeters: number;
  compact?: boolean;
}) {
  const palette = SCENE_THEME_PALETTES[resolvedTheme];
  const ridgeCrestY = Math.max(22, Math.min(98, 52 - ridgeOffsetMeters * 0.44));
  const ellipseRy = Math.max(10, Math.min(28, linkBudget.fresnelMidMeters * 0.36));
  const statusColor =
    linkBudget.clearanceStatus === 'clear'
      ? palette.rxAccent
      : linkBudget.clearanceStatus === 'marginal'
        ? palette.marginalAccent
        : palette.obstructedAccent;

  const fresnelFill =
    linkBudget.clearanceStatus === 'obstructed'
      ? resolvedTheme === 'dark'
        ? 'rgba(248, 113, 113, 0.14)'
        : 'rgba(185, 28, 28, 0.1)'
      : linkBudget.clearanceStatus === 'marginal'
        ? resolvedTheme === 'dark'
          ? 'rgba(251, 191, 36, 0.13)'
          : 'rgba(180, 83, 9, 0.09)'
        : resolvedTheme === 'dark'
          ? 'rgba(52, 211, 153, 0.13)'
          : 'rgba(4, 120, 87, 0.09)';

  return (
    <svg
      role="img"
      viewBox="0 0 360 112"
      className={compact ? 'lab-profile-svg' : 'stage-fallback-svg'}
    >
      <title>
        Terrain elevation and 1st Fresnel zone clearance profile across{' '}
        {distanceKm} km
      </title>
      <rect width="360" height="112" rx="6" fill={palette.svgBg} />
      <line
        x1="16"
        y1="52"
        x2="344"
        y2="52"
        stroke={palette.svgGrid}
        strokeWidth="1"
        strokeOpacity="0.65"
      />
      <ellipse
        cx="180"
        cy="52"
        rx="144"
        ry={ellipseRy}
        fill={fresnelFill}
        stroke={statusColor}
        strokeDasharray="4 4"
        strokeWidth="1.5"
      />
      <line
        x1="36"
        y1="52"
        x2="324"
        y2="52"
        stroke={palette.txAccent}
        strokeWidth="1.75"
        strokeOpacity="0.9"
      />
      <path
        d={`M0 102 L110 95 L180 ${ridgeCrestY.toFixed(1)} L250 94 L360 102 L360 112 L0 112 Z`}
        fill={palette.svgTerrainFill}
        stroke={palette.svgTerrainStroke}
        strokeWidth="1.5"
      />
      <line
        x1="36"
        y1="52"
        x2="36"
        y2="96"
        stroke={palette.svgTower}
        strokeWidth="2"
      />
      <circle cx="36" cy="52" r="3.4" fill={palette.txAccent} />
      <line
        x1="324"
        y1="52"
        x2="324"
        y2="96"
        stroke={palette.svgTower}
        strokeWidth="2"
      />
      <circle cx="324" cy="52" r="3.4" fill={palette.rxAccent} />
    </svg>
  );
}

export function FresnelTerrainFigure({
  resolvedTheme,
  activeBand,
  linkBudget,
  distanceKm,
  ridgeOffsetMeters,
  txPowerWatts,
  isTransmitting,
  isPaused,
  prefersReducedMotion,
  onChangeDistance,
  onChangeRidgeOffset,
  onResetLab,
}: FresnelTerrainFigureProps) {
  const palette = SCENE_THEME_PALETTES[resolvedTheme];
  const isDefaultLab =
    distanceKm === DEFAULT_LINK_PARAMS.distanceKm &&
    ridgeOffsetMeters === DEFAULT_LINK_PARAMS.ridgeOffsetMeters;

  const clearanceLabel =
    linkBudget.clearanceStatus === 'clear'
      ? 'Clear (>= 60% r1)'
      : linkBudget.clearanceStatus === 'marginal'
        ? 'Fresnel Intrusion'
        : 'LOS Obstructed';

  return (
    <div className="figure-block">
      <InlineStage3D
        cameraPosition={[-3.8, 5.8, 17.6]}
        cameraTarget={[-3.9, 1.45, 0]}
        fov={40}
        heightClass="stage-h-lg"
        caption="Not to scale. Drag to inspect the 1st Fresnel ellipsoid over the ridge."
        ariaLabel="Interactive 3D terrain ridge and 1st Fresnel zone clearance ellipsoid"
        resolvedTheme={resolvedTheme}
        prefersReducedMotion={prefersReducedMotion}
        fallbackSvg={
          <FresnelProfileSvg
            resolvedTheme={resolvedTheme}
            linkBudget={linkBudget}
            distanceKm={distanceKm}
            ridgeOffsetMeters={ridgeOffsetMeters}
          />
        }
      >
        <GroundContactShadow
          position={[TX_POSITION[0], 0.21, TX_POSITION[2]]}
          size={[2.1, 1.5]}
          palette={palette}
        />
        <HandheldTransceiver
          position={TX_POSITION}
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
        <TerrainFresnelModel
          palette={palette}
          band={activeBand}
          linkBudget={linkBudget}
          distanceKm={distanceKm}
          ridgeOffsetMeters={ridgeOffsetMeters}
          isTransmitting={isTransmitting}
          isPaused={isPaused}
          prefersReducedMotion={prefersReducedMotion}
          showFresnelEllipsoid
          linkMode="repeater"
          showRadios
        />
      </InlineStage3D>

      <FigureControlTray
        prompt={
          <div className="tray-status-bar">
            <span
              className="clearance-badge"
              data-status={linkBudget.clearanceStatus}
            >
              <ClearanceStatusIcon status={linkBudget.clearanceStatus} />
              <span>{clearanceLabel}</span>
            </span>
            <span className="mono-num tray-band-pill">
              {activeBand.shortLabel}
            </span>
          </div>
        }
        actions={
          <>
            <TrayActionButton
              label="Raise Mountain"
              tone="red"
              active={ridgeOffsetMeters >= 45}
              onClick={() => onChangeRidgeOffset(55)}
            />
            <TrayActionButton
              label="Clear Path"
              tone="emerald"
              active={ridgeOffsetMeters <= -35}
              onClick={() => onChangeRidgeOffset(-45)}
            />
            <TrayActionButton
              label="Reset"
              tone="ghost"
              disabled={isDefaultLab}
              onClick={onResetLab}
            />
          </>
        }
        hint="Adjust span distance and ridge height to compute ITU-R P.526 knife-edge diffraction loss."
      >
        <div className="lab-diagram-inline">
          <FresnelProfileSvg
            resolvedTheme={resolvedTheme}
            linkBudget={linkBudget}
            distanceKm={distanceKm}
            ridgeOffsetMeters={ridgeOffsetMeters}
            compact
          />
        </div>

        <div className="tray-sliders-grid">
          <div className="tray-slider-row">
            <div className="slider-label-row">
              <label htmlFor="distance-slider">Link Span Distance</label>
              <span className="mono-num slider-value">{distanceKm} km</span>
            </div>
            <input
              id="distance-slider"
              type="range"
              min={2}
              max={25}
              step={1}
              value={distanceKm}
              aria-valuetext={`${distanceKm} kilometers`}
              style={
                {
                  '--attr-min': 2,
                  '--attr-max': 25,
                  '--control-value': distanceKm,
                } as CSSProperties
              }
              onChange={(event) =>
                onChangeDistance(Number.parseInt(event.target.value, 10))
              }
            />
          </div>

          <div className="tray-slider-row">
            <div className="slider-label-row">
              <label htmlFor="ridge-slider">Central Ridge Offset</label>
              <span className="mono-num slider-value">
                {ridgeOffsetMeters > 0
                  ? `+${ridgeOffsetMeters} m`
                  : `${ridgeOffsetMeters} m`}
              </span>
            </div>
            <input
              id="ridge-slider"
              type="range"
              min={-60}
              max={100}
              step={1}
              value={ridgeOffsetMeters}
              aria-valuetext={`${ridgeOffsetMeters} meters relative to line of sight`}
              style={
                {
                  '--attr-min': -60,
                  '--attr-max': 100,
                  '--control-value': ridgeOffsetMeters,
                } as CSSProperties
              }
              onChange={(event) =>
                onChangeRidgeOffset(Number.parseInt(event.target.value, 10))
              }
            />
          </div>
        </div>

        <dl className="tray-spec-grid">
          <div className="tray-spec-cell">
            <dt>Fresnel r1 (mid)</dt>
            <dd className="mono-num">
              {linkBudget.fresnelMidMeters.toFixed(1)} m
            </dd>
          </div>
          <div className="tray-spec-cell">
            <dt>Diffraction Loss</dt>
            <dd className="mono-num">
              {linkBudget.diffractionLossDb.toFixed(1)} dB
            </dd>
          </div>
          <div className="tray-spec-cell">
            <dt>Total Path Loss</dt>
            <dd className="mono-num">
              {linkBudget.totalPathLossDb.toFixed(1)} dB
            </dd>
          </div>
          <div className="tray-spec-cell">
            <dt>RX Signal</dt>
            <dd className="mono-num">
              {linkBudget.rxPowerDbm.toFixed(1)} dBm
            </dd>
          </div>
        </dl>
      </FigureControlTray>
    </div>
  );
}
