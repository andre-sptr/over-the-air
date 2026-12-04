import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ESSAY_OPENING, STORY_CHAPTERS } from './chapters/storyChapters';
import { ChapterRail } from './components/ChapterRail';
import { EquationBlock } from './components/EquationBlock';
import { EssayChapter } from './components/EssayChapter';
import { EssayHero } from './components/EssayHero';
import { ExploreMoreSection } from './components/ExploreMoreSection';
import { ScrollProgressBar } from './components/ScrollProgressBar';
import { SiteHeader } from './components/SiteHeader';
import { EndToEndLinkFigure } from './figures/EndToEndLinkFigure';
import { FresnelTerrainFigure } from './figures/FresnelTerrainFigure';
import { HandheldFigure } from './figures/HandheldFigure';
import { ModulationScopeFigure } from './figures/ModulationScopeFigure';
import { RadiationFigure } from './figures/RadiationFigure';
import { RepeaterStationFigure } from './figures/RepeaterStationFigure';
import { SignalRulerFigure } from './figures/SignalRulerFigure';
import { useActiveSection } from './hooks/useActiveSection';
import { useKeyboardShortcuts } from './hooks/useKeyboardShortcuts';
import { usePrefersReducedMotion } from './hooks/usePrefersReducedMotion';
import { useTheme } from './hooks/useTheme';
import { RfAudioEngine } from './lib/rfAudio';
import {
  BANDS_BY_ID,
  DEFAULT_LINK_PARAMS,
  calculateLinkBudget,
  type BandId,
  type TxPowerWatts,
} from './lib/rfPhysics';

export function App() {
  const prefersReducedMotion = usePrefersReducedMotion();
  const { resolvedTheme, toggleTheme } = useTheme();
  const [selectedBandId, setSelectedBandId] = useState<BandId>('vhf');
  const [txPowerWatts, setTxPowerWatts] = useState<TxPowerWatts>(
    DEFAULT_LINK_PARAMS.txPowerWatts,
  );
  const [distanceKm, setDistanceKm] = useState<number>(
    DEFAULT_LINK_PARAMS.distanceKm,
  );
  const [ridgeOffsetMeters, setRidgeOffsetMeters] = useState<number>(
    DEFAULT_LINK_PARAMS.ridgeOffsetMeters,
  );
  const [isTransmitting, setIsTransmitting] = useState(true);
  const [userPaused, setUserPaused] = useState(false);
  const [audioEnabled, setAudioEnabled] = useState(false);

  const audioEngineRef = useRef<RfAudioEngine | null>(null);

  const chapterIds = useMemo(
    () => STORY_CHAPTERS.map((chapter) => chapter.id),
    [],
  );
  const { activeChapter, scrollToChapter } = useActiveSection(
    chapterIds,
    prefersReducedMotion,
  );

  const activeBand = BANDS_BY_ID[selectedBandId];
  const activeStoryChapter = STORY_CHAPTERS[activeChapter] ?? STORY_CHAPTERS[0];
  const isScenePaused = userPaused || prefersReducedMotion;

  const linkBudget = useMemo(
    () =>
      calculateLinkBudget({
        frequencyMHz: activeBand.frequencyMHz,
        distanceKm,
        ridgeOffsetMeters,
        txPowerWatts,
      }),
    [activeBand.frequencyMHz, distanceKm, ridgeOffsetMeters, txPowerWatts],
  );

  useEffect(() => {
    const engine = new RfAudioEngine();
    audioEngineRef.current = engine;
    return () => {
      engine.dispose();
      audioEngineRef.current = null;
    };
  }, []);

  useEffect(() => {
    audioEngineRef.current?.updateMonitor({
      chapterId: activeStoryChapter.id,
      isTransmitting,
      squelchOpen: linkBudget.squelchOpen,
      fadeMarginDb: linkBudget.fadeMarginDb,
      isPaused: isScenePaused,
    });
  }, [
    activeStoryChapter.id,
    isTransmitting,
    linkBudget.squelchOpen,
    linkBudget.fadeMarginDb,
    isScenePaused,
  ]);

  const handleToggleTransmit = useCallback(() => {
    setIsTransmitting((prev) => {
      const next = !prev;
      audioEngineRef.current?.playPttToggle(next);
      return next;
    });
  }, []);

  const handleSelectBand = useCallback((bandId: BandId) => {
    setSelectedBandId(bandId);
    audioEngineRef.current?.playBandDetent();
  }, []);

  const handleSelectTxPower = useCallback((watts: TxPowerWatts) => {
    setTxPowerWatts(watts);
    audioEngineRef.current?.playBandDetent();
  }, []);

  const handleToggleAudio = useCallback(() => {
    setAudioEnabled((prev) => {
      const next = !prev;
      audioEngineRef.current?.setEnabled(next);
      return next;
    });
  }, []);

  const handleTogglePause = useCallback(() => {
    setUserPaused((prev) => !prev);
  }, []);

  const handleCue = useCallback(() => {
    audioEngineRef.current?.playBandDetent();
  }, []);

  const handleResetAll = useCallback(() => {
    setSelectedBandId('vhf');
    setTxPowerWatts(DEFAULT_LINK_PARAMS.txPowerWatts);
    setDistanceKm(DEFAULT_LINK_PARAMS.distanceKm);
    setRidgeOffsetMeters(DEFAULT_LINK_PARAMS.ridgeOffsetMeters);
    setIsTransmitting(true);
    audioEngineRef.current?.playBandDetent();
  }, []);

  const handleResetLab = useCallback(() => {
    setDistanceKm(DEFAULT_LINK_PARAMS.distanceKm);
    setRidgeOffsetMeters(DEFAULT_LINK_PARAMS.ridgeOffsetMeters);
    setTxPowerWatts(DEFAULT_LINK_PARAMS.txPowerWatts);
    audioEngineRef.current?.playBandDetent();
  }, []);

  useKeyboardShortcuts({
    chapters: STORY_CHAPTERS,
    onNavigateChapter: scrollToChapter,
    onToggleTransmit: handleToggleTransmit,
    onToggleAudio: handleToggleAudio,
    onTogglePause: handleTogglePause,
    onToggleTheme: toggleTheme,
  });

  const [
    chKeyUp,
    chModulation,
    chRadiation,
    chPropagation,
    chRepeater,
    chReception,
  ] = STORY_CHAPTERS;

  return (
    <div className="app-shell">
      <a href="#story-start" className="skip-link">
        Skip to story content
      </a>

      <ScrollProgressBar />

      <SiteHeader
        chapters={STORY_CHAPTERS}
        activeChapterIndex={activeChapter}
        activeBand={activeBand}
        isTransmitting={isTransmitting}
        resolvedTheme={resolvedTheme}
        isPaused={isScenePaused}
        audioEnabled={audioEnabled}
        onToggleTheme={toggleTheme}
        onTogglePause={handleTogglePause}
        onToggleAudio={handleToggleAudio}
        onNavigateChapter={scrollToChapter}
      />

      <div className="monograph-shell">
        <ChapterRail
          chapters={STORY_CHAPTERS}
          activeChapterIndex={activeChapter}
          activeBand={activeBand}
          linkBudget={linkBudget}
          txPowerWatts={txPowerWatts}
          distanceKm={distanceKm}
          isTransmitting={isTransmitting}
          onNavigateSection={scrollToChapter}
          onToggleTransmit={handleToggleTransmit}
          onSelectBand={handleSelectBand}
        />

        <main className="essay-main">
          <EssayHero
            chapters={STORY_CHAPTERS}
            activeBand={activeBand}
            linkBudget={linkBudget}
            txPowerWatts={txPowerWatts}
            distanceKm={distanceKm}
            isTransmitting={isTransmitting}
            onNavigateChapter={scrollToChapter}
          />

          {/* Opening Introduction */}
          <section
            id="intro-signal"
            className="essay-intro"
            aria-label="Introduction"
          >
            <div className="essay-prose essay-opening-prose">
              {ESSAY_OPENING.introParagraphs.map((paragraph, idx) => (
                <p key={idx}>{paragraph}</p>
              ))}
            </div>

            <h2 className="chapter-heading">{ESSAY_OPENING.rulerSectionTitle}</h2>
            <div className="essay-prose">
              {ESSAY_OPENING.rulerParagraphs.map((paragraph, idx) => (
                <p key={idx}>{paragraph}</p>
              ))}
            </div>

            <EquationBlock label="Speed of light c equals 299,792,458 meters per second">
              <span className="eq-var">c</span>
              <span className="eq-op">=</span>
              <span className="eq-num">299,792,458 m/s</span>
            </EquationBlock>

            <div className="chapter-figure-slot">
              <SignalRulerFigure
                distanceKm={distanceKm}
                resolvedTheme={resolvedTheme}
                prefersReducedMotion={prefersReducedMotion}
                onPulseCue={handleCue}
              />
            </div>

            <p className="essay-bridge">{ESSAY_OPENING.rulerBridge}</p>
          </section>

          {/* Chapter 01: Push-to-Talk Activation */}
          <EssayChapter
            chapter={chKeyUp}
            figure={
              <HandheldFigure
                resolvedTheme={resolvedTheme}
                activeBand={activeBand}
                linkBudget={linkBudget}
                txPowerWatts={txPowerWatts}
                isTransmitting={isTransmitting}
                isPaused={isScenePaused}
                prefersReducedMotion={prefersReducedMotion}
                onToggleTransmit={handleToggleTransmit}
                onSelectBand={handleSelectBand}
                onReset={handleResetAll}
              />
            }
          />

          {/* Chapter 02: Baseband onto FM Carrier */}
          <EssayChapter
            chapter={chModulation}
            figure={
              <ModulationScopeFigure
                activeBand={activeBand}
                isTransmitting={isTransmitting}
                isPaused={isScenePaused}
                resolvedTheme={resolvedTheme}
                prefersReducedMotion={prefersReducedMotion}
                onToggleTransmit={handleToggleTransmit}
                onSelectBand={handleSelectBand}
              />
            }
          />

          {/* Chapter 03: Quarter-Wave Antenna Coupling */}
          <EssayChapter
            chapter={chRadiation}
            equation={
              <EquationBlock label="Quarter-wave antenna length equals speed of light divided by four times frequency">
                <span className="eq-frac">
                  <span className="eq-num-top">
                    <span className="eq-var">λ</span>
                  </span>
                  <span className="eq-den">4</span>
                </span>
                <span className="eq-op">=</span>
                <span className="eq-frac">
                  <span className="eq-num-top">
                    <span className="eq-var">c</span>
                  </span>
                  <span className="eq-den">
                    4 <span className="eq-var">f</span>
                  </span>
                </span>
              </EquationBlock>
            }
            figure={
              <RadiationFigure
                resolvedTheme={resolvedTheme}
                activeBand={activeBand}
                linkBudget={linkBudget}
                txPowerWatts={txPowerWatts}
                isTransmitting={isTransmitting}
                isPaused={isScenePaused}
                prefersReducedMotion={prefersReducedMotion}
                onSelectBand={handleSelectBand}
                onToggleTransmit={handleToggleTransmit}
                onReset={handleResetAll}
                onPulseCue={handleCue}
              />
            }
          />

          {/* Chapter 04: First Fresnel Zone & Terrain Diffraction */}
          <EssayChapter
            chapter={chPropagation}
            equation={
              <EquationBlock label="First Fresnel zone radius r1 in meters equals 17.32 times square root of d1 times d2 over frequency in GHz times d1 plus d2">
                <span className="eq-var">r</span>
                <sub className="eq-sub">1</sub>
                <span className="eq-op">=</span>
                <span className="eq-num">17.32</span>
                <span className="eq-sqrt">
                  <svg
                    className="eq-rad-svg"
                    viewBox="0 0 18 44"
                    preserveAspectRatio="none"
                    aria-hidden="true"
                  >
                    <path
                      d="M1 25 L5.5 25 L10 41 L17 1.5"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="1.7"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </svg>
                  <span className="eq-sqrt-body">
                    <span className="eq-frac">
                      <span className="eq-num-top">
                        <span className="eq-var">d</span>
                        <sub className="eq-sub">1</sub> ·{' '}
                        <span className="eq-var">d</span>
                        <sub className="eq-sub">2</sub>
                      </span>
                      <span className="eq-den">
                        <span className="eq-var">f</span>
                        <sub className="eq-sub">GHz</sub> · (
                        <span className="eq-var">d</span>
                        <sub className="eq-sub">1</sub> +{' '}
                        <span className="eq-var">d</span>
                        <sub className="eq-sub">2</sub>)
                      </span>
                    </span>
                  </span>
                </span>
              </EquationBlock>
            }
            figure={
              <FresnelTerrainFigure
                resolvedTheme={resolvedTheme}
                activeBand={activeBand}
                linkBudget={linkBudget}
                distanceKm={distanceKm}
                ridgeOffsetMeters={ridgeOffsetMeters}
                txPowerWatts={txPowerWatts}
                isTransmitting={isTransmitting}
                isPaused={isScenePaused}
                prefersReducedMotion={prefersReducedMotion}
                onChangeDistance={setDistanceKm}
                onChangeRidgeOffset={setRidgeOffsetMeters}
                onResetLab={handleResetLab}
              />
            }
          />

          {/* Chapter 05: The Hilltop Repeater & Cavity Duplexer */}
          <EssayChapter
            chapter={chRepeater}
            figure={
              <RepeaterStationFigure
                resolvedTheme={resolvedTheme}
                activeBand={activeBand}
                isTransmitting={isTransmitting}
                isPaused={isScenePaused}
                prefersReducedMotion={prefersReducedMotion}
                onPingCue={handleCue}
              />
            }
          />

          {/* Chapter 06: Direct Simplex vs. Repeater Reception */}
          <EssayChapter
            chapter={chReception}
            equation={
              <EquationBlock label="Received power equals transmit power plus antenna gains minus free-space and diffraction path loss">
                <span className="eq-var">P</span>
                <sub className="eq-sub">RX</sub>
                <span className="eq-op">=</span>
                <span className="eq-var">P</span>
                <sub className="eq-sub">TX</sub>
                <span className="eq-op">+</span>
                <span className="eq-var">G</span>
                <sub className="eq-sub">ant</sub>
                <span className="eq-op">−</span>
                <span className="eq-num">FSPL</span>
                <span className="eq-op">−</span>
                <span className="eq-var">L</span>
                <sub className="eq-sub">diff</sub>
              </EquationBlock>
            }
            figure={
              <EndToEndLinkFigure
                resolvedTheme={resolvedTheme}
                activeBand={activeBand}
                repeaterBudget={linkBudget}
                distanceKm={distanceKm}
                ridgeOffsetMeters={ridgeOffsetMeters}
                txPowerWatts={txPowerWatts}
                isTransmitting={isTransmitting}
                isPaused={isScenePaused}
                prefersReducedMotion={prefersReducedMotion}
                onSelectBand={handleSelectBand}
                onSelectTxPower={handleSelectTxPower}
                onToggleTransmit={handleToggleTransmit}
                onResetLab={handleResetLab}
              />
            }
          />

          <ExploreMoreSection onNavigateChapter={scrollToChapter} />
        </main>
      </div>

      <footer className="site-footer">
        <div className="site-footer-inner">
          <p className="footer-note">
            Over the Air: interactive 3D RF monograph by{' '}
            <a
              href="https://andresptr.site/"
              target="_blank"
              rel="noopener noreferrer"
            >
              Andre Saputra
            </a>
            . Editorial reference from{' '}
            <a
              href="https://perthirtysix.com/how-the-heck-does-gps-work"
              target="_blank"
              rel="noopener noreferrer"
            >
              perthirtysix.com
            </a>
            .
          </p>
        </div>
      </footer>
    </div>
  );
}

export default App;
