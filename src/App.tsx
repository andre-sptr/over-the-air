import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { STORY_CHAPTERS } from './chapters/storyChapters';
import { ChapterSection } from './components/ChapterSection';
import { ScrollProgressBar } from './components/ScrollProgressBar';
import { SiteHeader } from './components/SiteHeader';
import { TelemetryStrip } from './components/TelemetryStrip';
import { useKeyboardShortcuts } from './hooks/useKeyboardShortcuts';
import { usePrefersReducedMotion } from './hooks/usePrefersReducedMotion';
import { useScrollStory } from './hooks/useScrollStory';
import { useTheme } from './hooks/useTheme';
import { RfAudioEngine } from './lib/rfAudio';
import {
  BANDS_BY_ID,
  DEFAULT_LINK_PARAMS,
  calculateLinkBudget,
  type BandId,
  type TxPowerWatts,
} from './lib/rfPhysics';
import { RadioStageCanvas } from './scene/RadioStageCanvas';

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
  const [inspectMode, setInspectMode] = useState(false);

  const audioEngineRef = useRef<RfAudioEngine | null>(null);

  const chapterIds = useMemo(
    () => STORY_CHAPTERS.map((chapter) => chapter.id),
    [],
  );
  const { activeChapter, scrollStateRef, scrollToChapter } = useScrollStory(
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

  const handleToggleInspect = useCallback(() => {
    setInspectMode((prev) => !prev);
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

  return (
    <div className="app-shell">
      <a href="#story-start" className="skip-link">
        Skip to story content
      </a>

      <ScrollProgressBar />

      <RadioStageCanvas
        scrollStateRef={scrollStateRef}
        activeChapter={activeStoryChapter}
        activeChapterIndex={activeChapter}
        resolvedTheme={resolvedTheme}
        band={activeBand}
        linkBudget={linkBudget}
        distanceKm={distanceKm}
        ridgeOffsetMeters={ridgeOffsetMeters}
        txPowerWatts={txPowerWatts}
        isTransmitting={isTransmitting}
        isPaused={isScenePaused}
        prefersReducedMotion={prefersReducedMotion}
        inspectMode={inspectMode}
      />

      <SiteHeader
        chapters={STORY_CHAPTERS}
        activeChapterIndex={activeChapter}
        resolvedTheme={resolvedTheme}
        isPaused={isScenePaused}
        audioEnabled={audioEnabled}
        inspectMode={inspectMode}
        prefersReducedMotion={prefersReducedMotion}
        onToggleTheme={toggleTheme}
        onTogglePause={handleTogglePause}
        onToggleAudio={handleToggleAudio}
        onToggleInspect={handleToggleInspect}
        onNavigateChapter={scrollToChapter}
      />

      {inspectMode && (
        <div className="inspect-mode-banner" role="status">
          <span>
            Drag open canvas to orbit Chapter {activeStoryChapter.indexLabel}
          </span>
          <button
            type="button"
            className="btn-secondary inspect-exit-btn"
            onClick={() => setInspectMode(false)}
          >
            Exit Inspect
          </button>
        </div>
      )}

      <main className="story-main">
        {STORY_CHAPTERS.map((chapter, index) => (
          <ChapterSection
            key={chapter.id}
            chapter={chapter}
            chapterIndex={index}
            isActive={index === activeChapter}
            resolvedTheme={resolvedTheme}
            activeBand={activeBand}
            linkBudget={linkBudget}
            distanceKm={distanceKm}
            ridgeOffsetMeters={ridgeOffsetMeters}
            txPowerWatts={txPowerWatts}
            isTransmitting={isTransmitting}
            prefersReducedMotion={prefersReducedMotion}
            onToggleTransmit={handleToggleTransmit}
            onSelectBand={handleSelectBand}
            onChangeDistance={setDistanceKm}
            onChangeRidgeOffset={setRidgeOffsetMeters}
            onResetLab={handleResetLab}
            onNavigateChapter={scrollToChapter}
          />
        ))}
      </main>

      <TelemetryStrip
        activeBand={activeBand}
        linkBudget={linkBudget}
        distanceKm={distanceKm}
        txPowerWatts={txPowerWatts}
        isTransmitting={isTransmitting}
        onSelectBand={handleSelectBand}
        onSelectTxPower={handleSelectTxPower}
      />

      <footer className="site-footer">
        <div className="site-footer-inner">
          <p className="footer-note">
            Over the Air: interactive 3D RF propagation walkthrough built for{' '}
            <a
              href="https://andresptr.site/"
              target="_blank"
              rel="noopener noreferrer"
            >
              Andre Saputra
            </a>
            .
          </p>
          <div className="footer-links">
            <a
              href="https://rf.andresptr.site/"
              target="_blank"
              rel="noopener noreferrer"
            >
              LinkSight RF Planner
            </a>
            <a
              href="https://antenna.andresptr.site/"
              target="_blank"
              rel="noopener noreferrer"
            >
              Antenna 3D
            </a>
          </div>
        </div>
      </footer>
    </div>
  );
}

export default App;
