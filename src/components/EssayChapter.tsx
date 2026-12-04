import type { ReactNode } from 'react';
import type { StoryChapter } from '../chapters/storyChapters';
import { DisclosureBox } from './DisclosureBox';
import { TldrBox } from './TldrBox';

interface EssayChapterProps {
  chapter: StoryChapter;
  equation?: ReactNode;
  figure: ReactNode;
}

export function EssayChapter({
  chapter,
  equation,
  figure,
}: EssayChapterProps) {
  const headingId = `${chapter.id}-heading`;

  return (
    <section
      id={chapter.id}
      className="essay-chapter"
      aria-labelledby={headingId}
    >
      <div className="chapter-header-bar">
        <span className="chapter-kicker mono-num">
          CHAPTER {chapter.indexLabel} // {chapter.navLabel.toUpperCase()}
        </span>
        <span className="chapter-header-rule" aria-hidden="true" />
      </div>

      <h2 id={headingId} className="chapter-heading">
        {chapter.title}
      </h2>

      <TldrBox text={chapter.tldr} />

      <div className="essay-prose">
        {chapter.paragraphs.map((paragraph, idx) => (
          <p key={idx}>{paragraph}</p>
        ))}
      </div>

      {equation}

      {chapter.deepDive && (
        <DisclosureBox question={chapter.deepDive.question}>
          {chapter.deepDive.paragraphs.map((paragraph, idx) => (
            <p key={idx}>{paragraph}</p>
          ))}
        </DisclosureBox>
      )}

      <div className="chapter-figure-slot">{figure}</div>

      <p className="essay-bridge">{chapter.bridgeParagraph}</p>
    </section>
  );
}
