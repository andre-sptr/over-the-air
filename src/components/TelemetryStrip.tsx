import { useState } from 'react';
import {
  BAND_LIST,
  formatFrequencyMHz,
  formatQuarterWave,
  formatWavelength,
  type BandId,
  type LinkBudgetResult,
  type RfBandConfig,
  type TxPowerWatts,
} from '../lib/rfPhysics';
import { ChevronDownIcon } from './Icons';

interface TelemetryStripProps {
  activeBand: RfBandConfig;
  linkBudget: LinkBudgetResult;
  distanceKm: number;
  txPowerWatts: TxPowerWatts;
  isTransmitting: boolean;
  onSelectBand: (bandId: BandId) => void;
  onSelectTxPower: (watts: TxPowerWatts) => void;
}

export function TelemetryStrip({
  activeBand,
  linkBudget,
  distanceKm,
  txPowerWatts,
  isTransmitting,
  onSelectBand,
  onSelectTxPower,
}: TelemetryStripProps) {
  const [desktopCollapsed, setDesktopCollapsed] = useState(false);
  const [mobileExpanded, setMobileExpanded] = useState(false);

  const rxDisplay = isTransmitting
    ? `${linkBudget.rxPowerDbm.toFixed(1)} dBm (${linkBudget.sMeter.label})`
    : 'Standby';

  return (
    <aside
      className={`telemetry-dock ${desktopCollapsed ? 'is-desktop-collapsed' : ''} ${mobileExpanded ? 'is-mobile-expanded' : ''}`}
      aria-label="Live RF telemetry"
    >
      {/* Mobile / Tablet compact summary trigger bar (< 1024px) */}
      <div className="telemetry-mobile-bar">
        <div className="telemetry-mobile-summary">
          <span className="tx-status-badge" data-active={isTransmitting}>
            <span className="tx-status-dot" aria-hidden="true" />
            <span>{isTransmitting ? 'TX' : 'STBY'}</span>
          </span>
          <span className="mono-num telemetry-mobile-freq">
            {activeBand.shortLabel} · {txPowerWatts}W ·{' '}
            {isTransmitting ? linkBudget.sMeter.label : 'IDLE'}
          </span>
        </div>
        <button
          type="button"
          className="btn-secondary telemetry-toggle-btn"
          aria-expanded={mobileExpanded}
          aria-controls="telemetry-body"
          onClick={() => setMobileExpanded((prev) => !prev)}
        >
          <span>{mobileExpanded ? 'Hide RF' : 'RF Panel'}</span>
          <ChevronDownIcon className="telemetry-chevron" />
        </button>
      </div>

      {/* Desktop header row with collapse control (>= 1024px) */}
      <div className="telemetry-top">
        <div className="telemetry-top-meta">
          <span className="telemetry-heading">
            Link Physics ({distanceKm} km)
          </span>
          <span className="tx-status-badge" data-active={isTransmitting}>
            <span className="tx-status-dot" aria-hidden="true" />
            <span>{isTransmitting ? 'TX Active' : 'Standby'}</span>
          </span>
        </div>
        <button
          type="button"
          className="btn-secondary telemetry-collapse-btn"
          aria-expanded={!desktopCollapsed}
          aria-controls="telemetry-body"
          onClick={() => setDesktopCollapsed((prev) => !prev)}
        >
          <span>{desktopCollapsed ? 'Expand' : 'Collapse'}</span>
          <ChevronDownIcon className="telemetry-chevron" />
        </button>
      </div>

      {desktopCollapsed && (
        <div className="telemetry-collapsed-summary mono-num">
          {formatFrequencyMHz(activeBand.frequencyMHz)} · {txPowerWatts}W ·{' '}
          {isTransmitting ? linkBudget.sMeter.label : 'Standby'}
        </div>
      )}

      <div id="telemetry-body" className="telemetry-body">
        <div
          className="band-selector"
          role="group"
          aria-label="Operating frequency band"
        >
          {BAND_LIST.map((band) => {
            const isSelected = band.id === activeBand.id;
            return (
              <button
                key={band.id}
                type="button"
                className="band-btn"
                aria-pressed={isSelected}
                onClick={() => onSelectBand(band.id)}
              >
                {band.shortLabel}
              </button>
            );
          })}
        </div>

        <div
          className="power-selector"
          role="group"
          aria-label="Transmitter output power"
        >
          {([0.5, 5] as const).map((watts) => {
            const isSelected = txPowerWatts === watts;
            return (
              <button
                key={watts}
                type="button"
                className="power-btn"
                aria-pressed={isSelected}
                onClick={() => onSelectTxPower(watts)}
              >
                {watts} W TX
              </button>
            );
          })}
        </div>

        <dl className="telemetry-grid">
          <div className="telemetry-cell">
            <dt>Carrier</dt>
            <dd className="mono-num">
              {formatFrequencyMHz(activeBand.frequencyMHz)}
            </dd>
          </div>
          <div className="telemetry-cell">
            <dt>Wavelength</dt>
            <dd className="mono-num">
              {formatWavelength(linkBudget.wavelengthMeters)}
            </dd>
          </div>
          <div className="telemetry-cell">
            <dt>Quarter-Wave</dt>
            <dd className="mono-num">
              {formatQuarterWave(linkBudget.quarterWaveMeters)}
            </dd>
          </div>
          <div className="telemetry-cell">
            <dt>Total Loss</dt>
            <dd className="mono-num">
              {linkBudget.totalPathLossDb.toFixed(1)} dB
            </dd>
          </div>
          <div className="telemetry-cell telemetry-cell-wide">
            <dt>RX Signal ({linkBudget.clearanceStatus})</dt>
            <dd className="mono-num">{rxDisplay}</dd>
          </div>
        </dl>
      </div>
    </aside>
  );
}
