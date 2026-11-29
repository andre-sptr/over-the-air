import type { StoryChapter } from '../chapters/storyChapters';
import { ESSAY_OPENING } from '../chapters/storyChapters';

interface EssayHeroProps {
  chapters: readonly StoryChapter[];
  onNavigateChapter: (chapterId: string) => void;
}

export function EssayHero({ chapters, onNavigateChapter }: EssayHeroProps) {
  return (
    <section className="essay-hero" aria-labelledby="story-start">
      <h1 id="story-start" tabIndex={-1} className="essay-title">
        {ESSAY_OPENING.title}
      </h1>

      <p className="essay-subtitle">{ESSAY_OPENING.subtitle}</p>

      <div className="essay-byline">
        <span className="essay-byline-author">{ESSAY_OPENING.bylineName}</span>
        <span className="essay-byline-sep" aria-hidden="true">
          ·
        </span>
        <span className="essay-byline-meta">{ESSAY_OPENING.bylineMeta}</span>
      </div>

      <nav className="roadmap-card" aria-label="Essay chapters roadmap">
        <p className="roadmap-lead">{ESSAY_OPENING.roadmapLead}</p>

        <ol className="roadmap-list">
          {chapters.map((chapter) => (
            <li key={chapter.id} className="roadmap-item">
              <a
                href={`#${chapter.id}`}
                className="roadmap-link"
                onClick={(event) => {
                  event.preventDefault();
                  onNavigateChapter(chapter.id);
                }}
              >
                <span className="roadmap-num mono-num">
                  {Number.parseInt(chapter.indexLabel, 10)})
                </span>
                <span className="roadmap-title">{chapter.navLabel}</span>
                <span className="roadmap-desc">{chapter.shortSummary}</span>
              </a>
            </li>
          ))}
        </ol>

        <div className="roadmap-meta">
          {ESSAY_OPENING.roadmapMeta.map((item) => (
            <span key={item} className="roadmap-meta-chip">
              {item}
            </span>
          ))}
        </div>
      </nav>
    </section>
  );
}
