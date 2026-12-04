import type { StoryChapter } from '../chapters/storyChapters';
import { ESSAY_OPENING } from '../chapters/storyChapters';
import {
  formatFrequencyMHz,
  type LinkBudgetResult,
  type RfBandConfig,
  type TxPowerWatts,
} from '../lib/rfPhysics';
import { ChevronRightIcon } from './Icons';

interface EssayHeroProps {
  chapters: readonly StoryChapter[];
  activeBand: RfBandConfig;
  linkBudget: LinkBudgetResult;
  txPowerWatts: TxPowerWatts;
  distanceKm: number;
  isTransmitting: boolean;
  onNavigateChapter: (chapterId: string) => void;
}

export function EssayHero({
  chapters,
  activeBand,
  linkBudget,
  txPowerWatts,
  distanceKm,
  isTransmitting,
  onNavigateChapter,
}: EssayHeroProps) {
  const firstChapter = chapters[0];

  return (
    <section className="essay-hero" aria-labelledby="story-start">
      <div className="hero-masthead-bar mono-num">
        <span>RF ARCHITECTURE MONOGRAPH // 01-06</span>
      </div>

      <h1 id="story-start" tabIndex={-1} className="essay-title">
        {ESSAY_OPENING.title}
      </h1>

      <p className="essay-subtitle">{ESSAY_OPENING.subtitle}</p>

      <div className="hero-meta-strip">
        <span className="essay-byline-author">{ESSAY_OPENING.bylineName}</span>
        <span className="hero-meta-sep" aria-hidden="true">
          /
        </span>
        <span className="essay-byline-meta">{ESSAY_OPENING.bylineMeta}</span>
        {ESSAY_OPENING.roadmapMeta.map((item) => (
          <span key={item} className="hero-meta-chip mono-num">
            {item}
          </span>
        ))}
      </div>

      <div className="hero-action-row">
        <a
          href={`#${firstChapter?.id ?? 'key-up'}`}
          className="hero-cta-btn"
          onClick={(event) => {
            event.preventDefault();
            onNavigateChapter(firstChapter?.id ?? 'key-up');
          }}
        >
          <span>Start at Chapter 01</span>
          <ChevronRightIcon width={15} height={15} />
        </a>

        <div className="hero-snapshot-chips" aria-label="Current link snapshot">
          <span className="snapshot-chip mono-num" data-tx={isTransmitting}>
            {isTransmitting ? 'TX ACTIVE' : 'TX STANDBY'}
          </span>
          <span className="snapshot-chip mono-num">
            {formatFrequencyMHz(activeBand.frequencyMHz)}
          </span>
          <span className="snapshot-chip mono-num">{txPowerWatts} W</span>
          <span className="snapshot-chip mono-num">{distanceKm} km</span>
          <span className="snapshot-chip mono-num">
            {isTransmitting
              ? `${linkBudget.rxPowerDbm.toFixed(1)} dBm`
              : 'RX Idle'}
          </span>
        </div>
      </div>

      <nav className="chapter-matrix-nav" aria-label="Essay chapters roadmap">
        <p className="roadmap-lead">{ESSAY_OPENING.roadmapLead}</p>

        <ol className="chapter-matrix">
          {chapters.map((chapter) => (
            <li key={chapter.id} className="chapter-matrix-item">
              <a
                href={`#${chapter.id}`}
                className="chapter-matrix-card"
                onClick={(event) => {
                  event.preventDefault();
                  onNavigateChapter(chapter.id);
                }}
              >
                <div className="chapter-matrix-head">
                  <span className="chapter-matrix-num mono-num">
                    {chapter.indexLabel}
                  </span>
                  <span className="chapter-matrix-title">
                    {chapter.navLabel}
                  </span>
                </div>
                <span className="chapter-matrix-desc">
                  {chapter.shortSummary}
                </span>
              </a>
            </li>
          ))}
        </ol>
      </nav>
    </section>
  );
}
