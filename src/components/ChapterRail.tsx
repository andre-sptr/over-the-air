import type { StoryChapter } from '../chapters/storyChapters';
import {
  formatFrequencyMHz,
  type BandId,
  type LinkBudgetResult,
  type RfBandConfig,
  type TxPowerWatts,
} from '../lib/rfPhysics';

interface ChapterRailProps {
  chapters: readonly StoryChapter[];
  activeChapterIndex: number;
  activeBand: RfBandConfig;
  linkBudget: LinkBudgetResult;
  txPowerWatts: TxPowerWatts;
  distanceKm: number;
  isTransmitting: boolean;
  onNavigateSection: (sectionId: string) => void;
  onToggleTransmit: () => void;
  onSelectBand: (bandId: BandId) => void;
}

const RAIL_BANDS: ReadonlyArray<{
  id: BandId;
  label: string;
  ariaLabel: string;
}> = [
  { id: 'vhf', label: 'VHF', ariaLabel: 'Select VHF band' },
  { id: 'uhf', label: 'UHF', ariaLabel: 'Select UHF band' },
  { id: 'shf', label: 'SHF', ariaLabel: 'Select 2.4 GHz SHF band' },
];

export function ChapterRail({
  chapters,
  activeChapterIndex,
  activeBand,
  linkBudget,
  txPowerWatts,
  distanceKm,
  isTransmitting,
  onNavigateSection,
  onToggleTransmit,
  onSelectBand,
}: ChapterRailProps) {
  const rxDisplay = isTransmitting
    ? `${linkBudget.rxPowerDbm.toFixed(1)} dBm`
    : 'Standby';
  const sMeterDisplay =
    isTransmitting && linkBudget.squelchOpen ? linkBudget.sMeter.label : 'S0';

  return (
    <aside className="chapter-rail" aria-label="RF telemetry and chapter index">
      <nav className="rail-nav" aria-label="Monograph sections">
        <div className="rail-section-label mono-num">SECTIONS</div>
        <ul className="rail-nav-list">
          <li>
            <a
              href="#intro-signal"
              className="rail-nav-link"
              onClick={(event) => {
                event.preventDefault();
                onNavigateSection('intro-signal');
              }}
            >
              <span className="rail-nav-num mono-num">00</span>
              <span className="rail-nav-title">Intro</span>
            </a>
          </li>
          {chapters.map((chapter, index) => {
            const isActive = index === activeChapterIndex;
            return (
              <li key={chapter.id}>
                <a
                  href={`#${chapter.id}`}
                  className="rail-nav-link"
                  aria-current={isActive ? 'location' : undefined}
                  onClick={(event) => {
                    event.preventDefault();
                    onNavigateSection(chapter.id);
                  }}
                >
                  <span className="rail-nav-num mono-num">
                    {chapter.indexLabel}
                  </span>
                  <span className="rail-nav-title">{chapter.navLabel}</span>
                </a>
              </li>
            );
          })}
        </ul>
      </nav>

      <section className="rail-telemetry-card" aria-label="RF bench telemetry">
        <div className="rail-telemetry-head">
          <span className="rail-section-label mono-num">RF BENCH</span>
          <button
            type="button"
            className="rail-ptt-btn mono-num"
            data-active={isTransmitting}
            aria-label="Toggle transmit carrier"
            aria-pressed={isTransmitting}
            onClick={onToggleTransmit}
          >
            {isTransmitting ? 'TX ACTIVE' : 'TX STANDBY'}
          </button>
        </div>

        <div className="rail-freq-readout mono-num">
          {formatFrequencyMHz(activeBand.frequencyMHz)}
        </div>

        <div className="rail-band-group" role="group" aria-label="Frequency band">
          {RAIL_BANDS.map((band) => {
            const isSelected = activeBand.id === band.id;
            return (
              <button
                key={band.id}
                type="button"
                className="rail-band-btn mono-num"
                aria-label={band.ariaLabel}
                aria-pressed={isSelected}
                onClick={() => onSelectBand(band.id)}
              >
                {band.label}
              </button>
            );
          })}
        </div>

        <dl className="rail-metrics-grid">
          <div className="rail-metric-row">
            <dt>Power</dt>
            <dd className="mono-num">{txPowerWatts} W</dd>
          </div>
          <div className="rail-metric-row">
            <dt>Span</dt>
            <dd className="mono-num">{distanceKm} km</dd>
          </div>
          <div className="rail-metric-row">
            <dt>Fresnel r1</dt>
            <dd className="mono-num">
              {linkBudget.fresnelMidMeters.toFixed(1)} m
            </dd>
          </div>
          <div className="rail-metric-row">
            <dt>RX dBm</dt>
            <dd className="mono-num">{rxDisplay}</dd>
          </div>
          <div className="rail-metric-row">
            <dt>S-Meter</dt>
            <dd className="mono-num">{sMeterDisplay}</dd>
          </div>
        </dl>
      </section>

      <div className="rail-shortcuts" aria-label="Keyboard shortcuts">
        <div className="rail-shortcut-item">
          <kbd className="kbd-key">1-6</kbd>
          <span>Ch</span>
        </div>
        <div className="rail-shortcut-item">
          <kbd className="kbd-key">T</kbd>
          <span>TX</span>
        </div>
        <div className="rail-shortcut-item">
          <kbd className="kbd-key">M</kbd>
          <span>Audio</span>
        </div>
        <div className="rail-shortcut-item">
          <kbd className="kbd-key">P</kbd>
          <span>Pause</span>
        </div>
        <div className="rail-shortcut-item">
          <kbd className="kbd-key">D</kbd>
          <span>Theme</span>
        </div>
      </div>
    </aside>
  );
}
