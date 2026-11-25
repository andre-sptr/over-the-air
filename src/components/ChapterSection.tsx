import { useEffect, useRef, type CSSProperties } from 'react';
import type { StoryChapter } from '../chapters/storyChapters';
import {
  BAND_LIST,
  DEFAULT_LINK_PARAMS,
  formatFrequencyMHz,
  formatQuarterWave,
  formatWavelength,
  type BandId,
  type LinkBudgetResult,
  type RfBandConfig,
  type TxPowerWatts,
} from '../lib/rfPhysics';
import { SCENE_THEME_PALETTES, type ResolvedTheme } from '../lib/theme';

interface ChapterSectionProps {
  chapter: StoryChapter;
  chapterIndex: number;
  isActive: boolean;
  resolvedTheme: ResolvedTheme;
  activeBand: RfBandConfig;
  linkBudget: LinkBudgetResult;
  distanceKm: number;
  ridgeOffsetMeters: number;
  txPowerWatts: TxPowerWatts;
  isTransmitting: boolean;
  prefersReducedMotion: boolean;
  onToggleTransmit: () => void;
  onSelectBand: (bandId: BandId) => void;
  onChangeDistance: (km: number) => void;
  onChangeRidgeOffset: (meters: number) => void;
  onResetLab: () => void;
  onNavigateChapter: (chapterId: string) => void;
}

function buildOscilloscopePaths(band: RfBandConfig, isTransmitting: boolean) {
  const width = 320;
  const steps = 96;
  const cycles = band.id === 'vhf' ? 9 : band.id === 'uhf' ? 15 : 22;
  const modDepth = isTransmitting ? 2.4 : 0.4;

  let voicePath = '';
  let carrierPath = '';

  for (let i = 0; i <= steps; i++) {
    const u = i / steps;
    const x = 12 + u * (width - 24);
    const env = Math.sin(u * Math.PI);
    const voiceSample = Math.sin(u * Math.PI * 3.0) * env;
    const voiceY = 30 - voiceSample * 14;
    voicePath += `${i === 0 ? 'M' : 'L'}${x.toFixed(1)} ${voiceY.toFixed(1)} `;

    const carrierPhase =
      u * Math.PI * 2 * cycles + modDepth * Math.cos(u * Math.PI * 3.0);
    const carrierAmp = isTransmitting ? 16 * env : 4 * env;
    const carrierY = 82 - Math.sin(carrierPhase) * carrierAmp;
    carrierPath += `${i === 0 ? 'M' : 'L'}${x.toFixed(1)} ${carrierY.toFixed(1)} `;
  }

  return { voicePath, carrierPath };
}

function ClearanceStatusIcon({ status }: { status: LinkBudgetResult['clearanceStatus'] }) {
  if (status === 'clear') {
    return (
      <svg width="15" height="15" viewBox="0 0 16 16" aria-hidden="true">
        <circle cx="8" cy="8" r="6.5" fill="none" stroke="currentColor" strokeWidth="1.6" />
        <path d="M5 8.2l2.1 2.1L11.2 6" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    );
  }
  if (status === 'marginal') {
    return (
      <svg width="15" height="15" viewBox="0 0 16 16" aria-hidden="true">
        <path d="M8 2.2L14.2 13H1.8Z" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" />
        <line x1="8" y1="6.4" x2="8" y2="9.6" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
        <circle cx="8" cy="11.4" r="0.85" fill="currentColor" />
      </svg>
    );
  }
  return (
    <svg width="15" height="15" viewBox="0 0 16 16" aria-hidden="true">
      <circle cx="8" cy="8" r="6.5" fill="none" stroke="currentColor" strokeWidth="1.6" />
      <line x1="5.5" y1="5.5" x2="10.5" y2="10.5" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
      <line x1="10.5" y1="5.5" x2="5.5" y2="10.5" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
    </svg>
  );
}

export function ChapterSection({
  chapter,
  chapterIndex,
  isActive,
  resolvedTheme,
  activeBand,
  linkBudget,
  distanceKm,
  ridgeOffsetMeters,
  txPowerWatts,
  isTransmitting,
  prefersReducedMotion,
  onToggleTransmit,
  onSelectBand,
  onChangeDistance,
  onChangeRidgeOffset,
  onResetLab,
  onNavigateChapter,
}: ChapterSectionProps) {
  const sectionRef = useRef<HTMLElement>(null);
  const isFirst = chapterIndex === 0;
  const headingId = isFirst ? 'story-start' : `${chapter.id}-heading`;
  const palette = SCENE_THEME_PALETTES[resolvedTheme];

  useEffect(() => {
    const el = sectionRef.current;
    if (!el) return;

    if (prefersReducedMotion || typeof IntersectionObserver === 'undefined') {
      el.dataset.visible = 'true';
      return;
    }

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          el.dataset.visible = 'true';
        }
      },
      { threshold: 0.06, rootMargin: '0px 0px -4% 0px' },
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, [prefersReducedMotion]);

  const renderChapterMetaAndTitle = () => (
    <>
      <div className="chapter-meta">
        <span className="chapter-index mono-num">
          {chapter.indexLabel} / 06
        </span>
        <span className="chapter-kicker">{chapter.kicker}</span>
      </div>

      {isFirst ? (
        <h1
          id={headingId}
          tabIndex={-1}
          className="chapter-title chapter-title-hero"
        >
          {chapter.title}
        </h1>
      ) : (
        <h2 id={headingId} className="chapter-title">
          {chapter.title}
        </h2>
      )}
    </>
  );

  // Chapter 01: Open-frame hero masthead so the 3D radio occupies center stage
  if (isFirst) {
    return (
      <section
        ref={sectionRef}
        id={chapter.id}
        data-chapter-index={chapterIndex}
        data-visible="true"
        className="chapter-section align-hero"
        aria-labelledby={headingId}
      >
        <article className="chapter-hero-frame" data-active={isActive}>
          {renderChapterMetaAndTitle()}

          <div className="chapter-body">
            {chapter.paragraphs.map((paragraph, pIndex) => (
              <p key={pIndex}>{paragraph}</p>
            ))}
          </div>

          <div className="hero-band-row" role="group" aria-label="Hero band preset">
            {BAND_LIST.map((band) => (
              <button
                key={band.id}
                type="button"
                className="hero-band-btn"
                aria-pressed={band.id === activeBand.id}
                onClick={() => onSelectBand(band.id)}
              >
                {band.shortLabel}
              </button>
            ))}
            <span className="hero-status-readout mono-num">
              {isTransmitting ? `TX ${txPowerWatts} W` : 'Standby'}
            </span>
          </div>

          <div className="chapter-actions">
            <button
              type="button"
              className={isTransmitting ? 'btn-primary' : 'btn-secondary'}
              onClick={onToggleTransmit}
            >
              {isTransmitting ? 'Release PTT' : 'Key Up Radio'}
            </button>

            <a
              href="#modulation"
              className="btn-secondary"
              onClick={(event) => {
                event.preventDefault();
                onNavigateChapter('modulation');
              }}
            >
              Follow Signal Path
            </a>
          </div>

          <p className="chapter-note">{chapter.engineeringNote}</p>
        </article>
      </section>
    );
  }

  // Chapter 04: Wide horizontal interactive ITU-R P.526 propagation lab
  if (chapter.id === 'propagation') {
    const isDefaultLab =
      distanceKm === DEFAULT_LINK_PARAMS.distanceKm &&
      ridgeOffsetMeters === DEFAULT_LINK_PARAMS.ridgeOffsetMeters;

    const clearanceLabel =
      linkBudget.clearanceStatus === 'clear'
        ? 'Clear (>= 60% r1)'
        : linkBudget.clearanceStatus === 'marginal'
          ? 'Fresnel Intrusion'
          : 'LOS Obstructed';

    const ridgeCrestY = Math.max(24, Math.min(98, 52 - ridgeOffsetMeters * 0.44));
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
          : 'rgba(185, 28, 28, 0.10)'
        : linkBudget.clearanceStatus === 'marginal'
          ? resolvedTheme === 'dark'
            ? 'rgba(251, 191, 36, 0.13)'
            : 'rgba(180, 83, 9, 0.09)'
          : resolvedTheme === 'dark'
            ? 'rgba(45, 212, 191, 0.12)'
            : 'rgba(15, 118, 110, 0.09)';

    return (
      <section
        ref={sectionRef}
        id={chapter.id}
        data-chapter-index={chapterIndex}
        className="chapter-section align-bottom-wide"
        aria-labelledby={headingId}
      >
        <article
          className="chapter-card propagation-lab-card"
          data-active={isActive}
        >
          <div className="lab-prose-column">
            {renderChapterMetaAndTitle()}

            <div className="chapter-body">
              {chapter.paragraphs.map((paragraph, pIndex) => (
                <p key={pIndex}>{paragraph}</p>
              ))}
            </div>

            <p className="chapter-note">{chapter.engineeringNote}</p>
          </div>

          <div className="lab-instrument-column">
            <div className="lab-controls-grid">
              <div className="slider-field">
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

              <div className="slider-field">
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

            <div className="lab-diagram-box">
              <div className="lab-diagram-header">
                <span
                  className="clearance-badge"
                  data-status={linkBudget.clearanceStatus}
                >
                  <ClearanceStatusIcon status={linkBudget.clearanceStatus} />
                  <span>{clearanceLabel}</span>
                </span>
                <button
                  type="button"
                  className="btn-secondary lab-reset-btn"
                  disabled={isDefaultLab}
                  onClick={onResetLab}
                >
                  Reset Lab
                </button>
              </div>

              <svg
                role="img"
                viewBox="0 0 360 112"
                className="lab-profile-svg"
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
                <line x1="36" y1="52" x2="36" y2="96" stroke={palette.svgTower} strokeWidth="2" />
                <circle cx="36" cy="52" r="3.4" fill={palette.txAccent} />
                <line x1="324" y1="52" x2="324" y2="96" stroke={palette.svgTower} strokeWidth="2" />
                <circle cx="324" cy="52" r="3.4" fill={palette.rxAccent} />
              </svg>
            </div>

            <dl className="spec-grid">
              <div className="spec-cell">
                <dt>Fresnel r1 (mid)</dt>
                <dd className="mono-num">
                  {linkBudget.fresnelMidMeters.toFixed(1)} m
                </dd>
              </div>
              <div className="spec-cell">
                <dt>Diffraction Loss</dt>
                <dd className="mono-num">
                  {linkBudget.diffractionLossDb.toFixed(1)} dB
                </dd>
              </div>
              <div className="spec-cell">
                <dt>Total Path Loss</dt>
                <dd className="mono-num">
                  {linkBudget.totalPathLossDb.toFixed(1)} dB
                </dd>
              </div>
              <div className="spec-cell">
                <dt>RX Signal</dt>
                <dd className="mono-num">
                  {linkBudget.rxPowerDbm.toFixed(1)} dBm
                </dd>
              </div>
            </dl>
          </div>
        </article>
      </section>
    );
  }

  const { voicePath, carrierPath } = buildOscilloscopePaths(
    activeBand,
    isTransmitting,
  );
  const downlinkFreqMHz =
    activeBand.frequencyMHz + activeBand.repeaterOffsetMHz;

  return (
    <section
      ref={sectionRef}
      id={chapter.id}
      data-chapter-index={chapterIndex}
      className={`chapter-section align-${chapter.layoutAlign}`}
      aria-labelledby={headingId}
    >
      <article className="chapter-card" data-active={isActive}>
        {renderChapterMetaAndTitle()}

        <div className="chapter-body">
          {chapter.paragraphs.map((paragraph, pIndex) => (
            <p key={pIndex}>{paragraph}</p>
          ))}
        </div>

        {/* Chapter 02: 2D Live FM Oscilloscope Readout */}
        {chapter.id === 'modulation' && (
          <div className="instrument-panel">
            <div className="instrument-panel-header">
              <span>FM Deviation Scope</span>
              <span className="mono-num">
                ±{activeBand.modulationDevKhz} kHz · {activeBand.shortLabel}
              </span>
            </div>
            <svg
              role="img"
              viewBox="0 0 320 110"
              className="oscilloscope-svg"
            >
              <title>
                Baseband voice waveform modulating an FM carrier at{' '}
                {activeBand.shortLabel}
              </title>
              <rect width="320" height="110" rx="6" fill={palette.svgBg} />
              <line x1="12" y1="30" x2="308" y2="30" stroke={palette.svgGrid} strokeWidth="1" />
              <line x1="12" y1="82" x2="308" y2="82" stroke={palette.svgGrid} strokeWidth="1" />
              <path
                d={voicePath}
                fill="none"
                stroke={palette.rxAccent}
                strokeWidth="2"
                strokeOpacity={isTransmitting ? 0.95 : 0.45}
              />
              <path
                d={carrierPath}
                fill="none"
                stroke={palette.txAccent}
                strokeWidth="1.9"
                strokeOpacity={isTransmitting ? 0.95 : 0.45}
              />
            </svg>
          </div>
        )}

        {/* Chapter 03: Antenna Resonance Spec Strip */}
        {chapter.id === 'radiation' && (
          <dl className="spec-grid">
            <div className="spec-cell">
              <dt>Quarter-Wave Whip</dt>
              <dd className="mono-num">
                {formatQuarterWave(linkBudget.quarterWaveMeters)}
              </dd>
            </div>
            <div className="spec-cell">
              <dt>Full Wavelength</dt>
              <dd className="mono-num">
                {formatWavelength(linkBudget.wavelengthMeters)}
              </dd>
            </div>
            <div className="spec-cell">
              <dt>Feed Impedance</dt>
              <dd className="mono-num">50 Ω</dd>
            </div>
            <div className="spec-cell">
              <dt>Zenith Null</dt>
              <dd className="mono-num">90° Overhead</dd>
            </div>
          </dl>
        )}

        {/* Chapter 05: Duplexer Split Diagram */}
        {chapter.id === 'repeater' && (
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
        )}

        {/* Chapter 06: Live Receiver Demodulation Readout & Portfolio Colophon */}
        {chapter.id === 'reception' && (
          <>
            <div className="receiver-instrument">
              <div className="receiver-status-row">
                <span
                  className="clearance-badge"
                  data-status={
                    !isTransmitting
                      ? 'marginal'
                      : linkBudget.squelchOpen
                        ? 'clear'
                        : 'obstructed'
                  }
                >
                  <ClearanceStatusIcon
                    status={
                      !isTransmitting
                        ? 'marginal'
                        : linkBudget.squelchOpen
                          ? 'clear'
                          : 'obstructed'
                    }
                  />
                  <span>
                    {!isTransmitting
                      ? 'Transmitter Standby'
                      : linkBudget.squelchOpen
                        ? 'Squelch: OPEN'
                        : 'Squelch: CLOSED'}
                  </span>
                </span>
                <span className="mono-num receiver-smeter-text">
                  {isTransmitting ? linkBudget.sMeter.label : 'S0'}
                </span>
              </div>

              <div
                className="smeter-bars"
                role="img"
                aria-label={`Receiver S-meter reading ${isTransmitting ? linkBudget.sMeter.label : 'S0'}`}
              >
                {Array.from({ length: 10 }, (_, idx) => {
                  const lit =
                    isTransmitting &&
                    linkBudget.squelchOpen &&
                    idx <= linkBudget.sMeter.sUnits;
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

              <dl className="spec-grid">
                <div className="spec-cell">
                  <dt>RX RSSI</dt>
                  <dd className="mono-num">
                    {isTransmitting
                      ? `${linkBudget.rxPowerDbm.toFixed(1)} dBm`
                      : 'Standby'}
                  </dd>
                </div>
                <div className="spec-cell">
                  <dt>Fade Margin</dt>
                  <dd className="mono-num">
                    {isTransmitting
                      ? `${linkBudget.fadeMarginDb >= 0 ? '+' : ''}${linkBudget.fadeMarginDb.toFixed(1)} dB`
                      : '0.0 dB'}
                  </dd>
                </div>
              </dl>

              {!isTransmitting && (
                <button
                  type="button"
                  className="btn-primary receiver-recover-btn"
                  onClick={onToggleTransmit}
                >
                  Key Up Radio
                </button>
              )}

              {isTransmitting && !linkBudget.squelchOpen && (
                <button
                  type="button"
                  className="btn-secondary receiver-recover-btn"
                  onClick={onResetLab}
                >
                  Restore Clear Link
                </button>
              )}
            </div>

            <div className="chapter-actions">
              <a
                href="https://rf.andresptr.site/"
                target="_blank"
                rel="noopener noreferrer"
                className="btn-primary"
              >
                Calculate Real Terrain on LinkSight RF
              </a>

              <a
                href="#key-up"
                className="btn-secondary"
                onClick={(event) => {
                  event.preventDefault();
                  onNavigateChapter('key-up');
                }}
              >
                Replay from Chapter 01
              </a>
            </div>

            <details className="architecture-details">
              <summary>Engineering Notes &amp; Stack</summary>
              <ul className="architecture-list">
                <li>
                  Procedural React Three Fiber with local Lightformer studio
                  reflections, custom GLSL dipole radiation lobes, hillshaded
                  topographic contours, GPU terrain deformation, and live OLED
                  CanvasTexture readouts with zero external 3D assets.
                </li>
                <li>
                  Real ITU-R P.526 single knife-edge diffraction, Free-Space
                  Path Loss, 1st Fresnel zone clearance, and IARU VHF S-meter
                  link budget equations.
                </li>
                <li>
                  Opt-in procedural Web Audio API synthesizer for PTT tactile
                  switch clicks, squelch tails, and carrier monitoring.
                </li>
                <li>
                  Synchronized Light and Dark themes following system
                  color-scheme preference, CSS Scroll-Driven progress bar,
                  keyboard shortcuts (1 to 6, D, T, M, P), and static 2D SVG
                  schematic fallback.
                </li>
              </ul>
            </details>
          </>
        )}

        <p className="chapter-note">{chapter.engineeringNote}</p>
      </article>
    </section>
  );
}
