import { useCallback, useEffect, useState } from 'react';

export function useActiveSection(
  chapterIds: readonly string[],
  prefersReducedMotion: boolean,
) {
  const [activeChapter, setActiveChapter] = useState(0);

  useEffect(() => {
    if (typeof window === 'undefined' || chapterIds.length === 0) {
      return;
    }

    const syncFromViewport = () => {
      const anchorY = window.innerHeight * 0.34;
      let bestIndex = 0;
      let bestDistance = Number.POSITIVE_INFINITY;

      chapterIds.forEach((id, idx) => {
        const el = document.getElementById(id);
        if (!el) return;
        const rect = el.getBoundingClientRect();
        // Prefer sections whose top has passed near or above the reading anchor
        const distance =
          rect.top <= anchorY && rect.bottom >= anchorY
            ? 0
            : Math.min(Math.abs(rect.top - anchorY), Math.abs(rect.bottom - anchorY));
        if (distance < bestDistance) {
          bestDistance = distance;
          bestIndex = idx;
        }
      });

      setActiveChapter(bestIndex);
    };

    syncFromViewport();
    window.addEventListener('scroll', syncFromViewport, { passive: true });
    window.addEventListener('resize', syncFromViewport, { passive: true });

    let observer: IntersectionObserver | null = null;
    if (typeof IntersectionObserver !== 'undefined') {
      observer = new IntersectionObserver(
        () => {
          syncFromViewport();
        },
        { rootMargin: '-25% 0px -45% 0px', threshold: [0, 0.25] },
      );

      chapterIds.forEach((id) => {
        const el = document.getElementById(id);
        if (el) {
          observer?.observe(el);
        }
      });
    }

    return () => {
      window.removeEventListener('scroll', syncFromViewport);
      window.removeEventListener('resize', syncFromViewport);
      observer?.disconnect();
    };
  }, [chapterIds]);

  const scrollToChapter = useCallback(
    (chapterId: string) => {
      const target = document.getElementById(chapterId);
      if (!target) {
        return;
      }
      target.scrollIntoView({
        behavior: prefersReducedMotion ? 'auto' : 'smooth',
        block: 'start',
      });
    },
    [prefersReducedMotion],
  );

  return {
    activeChapter,
    scrollToChapter,
  };
}
