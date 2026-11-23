import { useCallback, useEffect, useRef, useState } from 'react';
import Lenis from 'lenis';
import { clamp01, getChapterIndexFromProgress } from '../lib/rfPhysics';

export interface ScrollStoryState {
  progress: number;
  activeChapter: number;
}

export function useScrollStory(
  chapterIds: readonly string[],
  prefersReducedMotion: boolean,
) {
  const [activeChapter, setActiveChapter] = useState(0);
  const scrollStateRef = useRef<ScrollStoryState>({
    progress: 0,
    activeChapter: 0,
  });
  const lenisRef = useRef<Lenis | null>(null);

  useEffect(() => {
    const syncScrollMetrics = () => {
      const total = chapterIds.length;
      const docHeight =
        document.documentElement.scrollHeight - window.innerHeight;
      const docRatio = docHeight > 0 ? clamp01(window.scrollY / docHeight) : 0;

      const focusY = window.scrollY + window.innerHeight * 0.5;
      const anchors: number[] = [];
      let closestIdx = getChapterIndexFromProgress(docRatio, total);
      let closestDistance = Number.POSITIVE_INFINITY;
      const viewportAnchor = window.innerHeight * 0.5;

      chapterIds.forEach((id, idx) => {
        const element = document.getElementById(id);
        if (!element) {
          return;
        }
        const rect = element.getBoundingClientRect();
        const sectionOffset = rect.height * 0.5;
        const docAnchor = window.scrollY + rect.top + sectionOffset;
        anchors.push(docAnchor);

        const distance = Math.abs(rect.top + sectionOffset - viewportAnchor);
        if (distance < closestDistance) {
          closestDistance = distance;
          closestIdx = idx;
        }
      });

      if (anchors.length === total && total > 1) {
        if (focusY <= anchors[0]) {
          scrollStateRef.current.progress = 0;
        } else if (focusY >= anchors[total - 1]) {
          scrollStateRef.current.progress = 1;
        } else {
          for (let i = 0; i < total - 1; i++) {
            const startY = anchors[i];
            const endY = anchors[i + 1];
            if (focusY >= startY && focusY <= endY) {
              const span = Math.max(1, endY - startY);
              const rawT = (focusY - startY) / span;
              // Hold camera steady while reading a chapter's core before gliding to the next
              const clampedMid = clamp01((rawT - 0.12) / 0.76);
              const easedT = clampedMid * clampedMid * (3 - 2 * clampedMid);
              scrollStateRef.current.progress = clamp01(
                (i + easedT) / (total - 1),
              );
              break;
            }
          }
        }
      } else {
        scrollStateRef.current.progress = docRatio;
      }

      if (scrollStateRef.current.activeChapter !== closestIdx) {
        scrollStateRef.current.activeChapter = closestIdx;
        setActiveChapter(closestIdx);
      }
    };

    syncScrollMetrics();
    window.addEventListener('scroll', syncScrollMetrics, { passive: true });
    window.addEventListener('resize', syncScrollMetrics, { passive: true });

    let rafId = 0;
    let lenisInstance: Lenis | null = null;

    if (
      !prefersReducedMotion &&
      typeof window.matchMedia === 'function' &&
      typeof ResizeObserver !== 'undefined'
    ) {
      lenisInstance = new Lenis({
        duration: 1.05,
        smoothWheel: true,
        touchMultiplier: 1.2,
      });
      lenisRef.current = lenisInstance;

      const onFrame = (time: number) => {
        lenisInstance?.raf(time);
        rafId = window.requestAnimationFrame(onFrame);
      };
      rafId = window.requestAnimationFrame(onFrame);
    }

    return () => {
      window.removeEventListener('scroll', syncScrollMetrics);
      window.removeEventListener('resize', syncScrollMetrics);
      if (rafId !== 0) {
        window.cancelAnimationFrame(rafId);
      }
      if (lenisInstance) {
        lenisInstance.destroy();
        lenisRef.current = null;
      }
    };
  }, [chapterIds, prefersReducedMotion]);

  const scrollToChapter = useCallback(
    (chapterId: string) => {
      const target = document.getElementById(chapterId);
      if (!target) {
        return;
      }
      if (lenisRef.current && !prefersReducedMotion) {
        lenisRef.current.scrollTo(target, { offset: -72 });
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
    scrollStateRef,
    scrollToChapter,
  };
}
