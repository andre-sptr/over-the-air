import { useCallback, useEffect, useRef, useState } from 'react';
import type { StoryChapter } from '../chapters/storyChapters';
import type { ResolvedTheme } from '../lib/theme';
import {
  ChaptersIcon,
  CloseIcon,
  MoonIcon,
  OrbitIcon,
  PauseIcon,
  PlayIcon,
  SunIcon,
  VolumeOffIcon,
  VolumeOnIcon,
} from './Icons';

interface SiteHeaderProps {
  chapters: readonly StoryChapter[];
  activeChapterIndex: number;
  resolvedTheme: ResolvedTheme;
  isPaused: boolean;
  audioEnabled: boolean;
  inspectMode: boolean;
  prefersReducedMotion: boolean;
  onToggleTheme: () => void;
  onTogglePause: () => void;
  onToggleAudio: () => void;
  onToggleInspect: () => void;
  onNavigateChapter: (chapterId: string) => void;
}

export function SiteHeader({
  chapters,
  activeChapterIndex,
  resolvedTheme,
  isPaused,
  audioEnabled,
  inspectMode,
  prefersReducedMotion,
  onToggleTheme,
  onTogglePause,
  onToggleAudio,
  onToggleInspect,
  onNavigateChapter,
}: SiteHeaderProps) {
  const [drawerOpen, setDrawerOpen] = useState(false);
  const dialogRef = useRef<HTMLDialogElement>(null);
  const scrollerRef = useRef<HTMLDivElement>(null);
  const sheetRef = useRef<HTMLDivElement>(null);
  const sheetVisibleOnceRef = useRef(false);
  const closingRef = useRef(false);
  const closeTimeoutRef = useRef<number | null>(null);

  const finalizeClose = useCallback(() => {
    if (closeTimeoutRef.current !== null) {
      window.clearTimeout(closeTimeoutRef.current);
      closeTimeoutRef.current = null;
    }
    closingRef.current = false;
    sheetVisibleOnceRef.current = false;
    const dialog = dialogRef.current;
    if (dialog?.open) {
      dialog.close();
    }
    setDrawerOpen(false);
  }, []);

  const closeDrawer = useCallback(
    (immediate = false) => {
      const dialog = dialogRef.current;
      const scroller = scrollerRef.current;
      if (!dialog?.open) {
        setDrawerOpen(false);
        return;
      }

      if (
        immediate ||
        prefersReducedMotion ||
        !scroller ||
        scroller.offsetWidth === 0 ||
        typeof IntersectionObserver === 'undefined' ||
        typeof scroller.scrollTo !== 'function'
      ) {
        finalizeClose();
        return;
      }

      closingRef.current = true;
      scroller.scrollTo({ left: scroller.offsetWidth, behavior: 'auto' });
      if (closeTimeoutRef.current !== null) {
        window.clearTimeout(closeTimeoutRef.current);
      }
      closeTimeoutRef.current = window.setTimeout(() => {
        finalizeClose();
      }, 420);
    },
    [finalizeClose, prefersReducedMotion],
  );

  const openDrawer = useCallback(async () => {
    const dialog = dialogRef.current;
    const scroller = scrollerRef.current;
    if (!dialog) {
      return;
    }
    if (closeTimeoutRef.current !== null) {
      window.clearTimeout(closeTimeoutRef.current);
      closeTimeoutRef.current = null;
    }
    closingRef.current = false;
    sheetVisibleOnceRef.current = false;
    setDrawerOpen(true);

    if (typeof dialog.showModal === 'function' && !dialog.open) {
      dialog.showModal();
    }

    if (!scroller || typeof scroller.scrollTo !== 'function') {
      return;
    }

    const supportsInitialTarget =
      typeof CSS !== 'undefined' &&
      typeof CSS.supports === 'function' &&
      CSS.supports('scroll-initial-target', 'nearest');

    if (!supportsInitialTarget && !prefersReducedMotion && scroller.offsetWidth > 0) {
      scroller.scrollTo({ left: scroller.offsetWidth, behavior: 'instant' });
      await new Promise<void>((resolve) => {
        window.requestAnimationFrame(() => {
          window.requestAnimationFrame(() => resolve());
        });
      });
    }

    if (dialog.open && !closingRef.current) {
      scroller.scrollTo({
        left: 0,
        behavior: prefersReducedMotion ? 'instant' : 'auto',
      });
    }
  }, [prefersReducedMotion]);

  // Keep drawer state synchronized with IntersectionObserver & scroll-driven fallback
  useEffect(() => {
    const dialog = dialogRef.current;
    const scroller = scrollerRef.current;
    const sheet = sheetRef.current;
    if (!dialog || !scroller || !sheet) {
      return;
    }

    const supportsTimeline =
      typeof CSS !== 'undefined' &&
      typeof CSS.supports === 'function' &&
      CSS.supports('animation-timeline', 'scroll()');

    const onScroll = () => {
      if (supportsTimeline) {
        return;
      }
      const width = sheet.offsetWidth;
      if (width > 0) {
        const ratio = Math.max(0, Math.min(1, 1 - scroller.scrollLeft / width));
        dialog.style.setProperty('--drawer-backdrop', ratio.toFixed(3));
      }
    };

    scroller.addEventListener('scroll', onScroll, { passive: true });

    let observer: IntersectionObserver | null = null;
    if (typeof IntersectionObserver !== 'undefined') {
      const visibleThreshold = 1 / Math.max(320, window.innerWidth);
      observer = new IntersectionObserver(
        (entries) => {
          const entry = entries[entries.length - 1];
          if (!entry || !dialog.open) {
            return;
          }
          if (entry.intersectionRatio >= 0.85) {
            sheetVisibleOnceRef.current = true;
          }
          if (
            entry.intersectionRatio < visibleThreshold &&
            (sheetVisibleOnceRef.current || closingRef.current)
          ) {
            finalizeClose();
          }
        },
        { root: dialog, threshold: [visibleThreshold, 0.85, 1] },
      );
      observer.observe(sheet);
    }

    const onNativeClose = () => {
      if (closeTimeoutRef.current !== null) {
        window.clearTimeout(closeTimeoutRef.current);
        closeTimeoutRef.current = null;
      }
      closingRef.current = false;
      sheetVisibleOnceRef.current = false;
      setDrawerOpen(false);
    };

    dialog.addEventListener('close', onNativeClose);

    return () => {
      scroller.removeEventListener('scroll', onScroll);
      observer?.disconnect();
      dialog.removeEventListener('close', onNativeClose);
      if (closeTimeoutRef.current !== null) {
        window.clearTimeout(closeTimeoutRef.current);
      }
    };
  }, [finalizeClose]);

  const themeActionLabel =
    resolvedTheme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme';

  return (
    <>
      <header className="site-header">
        <div className="site-header-inner">
          <a
            href="#key-up"
            className="wordmark"
            onClick={(event) => {
              event.preventDefault();
              onNavigateChapter('key-up');
            }}
          >
            <span className="wordmark-short">OTA</span>
            <span className="wordmark-full">Over the Air</span>
          </a>

          <nav className="desktop-chapter-nav" aria-label="Chapters">
            <ul className="desktop-chapter-list">
              {chapters.map((chapter, index) => {
                const isActive = index === activeChapterIndex;
                return (
                  <li key={chapter.id}>
                    <a
                      href={`#${chapter.id}`}
                      className="chapter-nav-link"
                      aria-label={`${chapter.indexLabel} ${chapter.navLabel}`}
                      aria-current={isActive ? 'location' : undefined}
                      onClick={(event) => {
                        event.preventDefault();
                        onNavigateChapter(chapter.id);
                      }}
                    >
                      <span className="mono-num">{chapter.indexLabel}</span>
                      <span className="chapter-nav-label">{chapter.navLabel}</span>
                    </a>
                  </li>
                );
              })}
            </ul>
          </nav>

          <div className="header-actions">
            <button
              type="button"
              className="btn-secondary header-btn header-icon-btn"
              onClick={onToggleTheme}
              aria-label={themeActionLabel}
              title={`${themeActionLabel} (D)`}
            >
              {resolvedTheme === 'dark' ? <SunIcon /> : <MoonIcon />}
            </button>

            <button
              type="button"
              className="btn-secondary header-btn header-icon-btn"
              onClick={onToggleAudio}
              aria-pressed={audioEnabled}
              aria-label={audioEnabled ? 'Mute RF audio' : 'Enable RF audio'}
              title={audioEnabled ? 'Mute RF audio (M)' : 'Enable RF audio (M)'}
            >
              {audioEnabled ? <VolumeOnIcon /> : <VolumeOffIcon />}
            </button>

            <button
              type="button"
              className="btn-secondary header-btn header-inspect-btn"
              onClick={onToggleInspect}
              aria-pressed={inspectMode}
            >
              <OrbitIcon />
              <span>{inspectMode ? 'Story Cam' : 'Inspect 3D'}</span>
            </button>

            <button
              type="button"
              className="btn-secondary header-btn header-icon-btn"
              onClick={onTogglePause}
              aria-pressed={isPaused}
              aria-label={isPaused ? 'Resume 3D animation' : 'Pause 3D animation'}
              title={
                isPaused ? 'Resume 3D animation (P)' : 'Pause 3D animation (P)'
              }
            >
              {isPaused ? <PlayIcon /> : <PauseIcon />}
            </button>

            <button
              type="button"
              className="btn-secondary header-btn chapters-drawer-trigger"
              onClick={() => void openDrawer()}
              aria-expanded={drawerOpen}
              aria-controls="chapters-drawer"
              aria-haspopup="dialog"
            >
              <ChaptersIcon />
              <span>Chapters</span>
            </button>
          </div>
        </div>
      </header>

      <dialog
        ref={dialogRef}
        id="chapters-drawer"
        className="chapters-drawer"
        aria-labelledby="chapters-dialog-title"
        onClick={(event) => {
          if (sheetRef.current && !sheetRef.current.contains(event.target as Node)) {
            closeDrawer(false);
          }
        }}
        onCancel={(event) => {
          if (event.cancelable) {
            event.preventDefault();
            closeDrawer(false);
          }
        }}
      >
        <div ref={scrollerRef} className="chapters-drawer-scroller">
          <div ref={sheetRef} className="chapters-drawer-sheet">
            <div className="chapters-dialog-header">
              <h2 id="chapters-dialog-title" className="chapters-dialog-title">
                Chapters
              </h2>
              <button
                type="button"
                className="btn-secondary header-btn"
                autoFocus
                onClick={() => closeDrawer(false)}
              >
                <CloseIcon />
                <span>Close</span>
              </button>
            </div>

            <nav aria-label="Mobile chapters">
              <ul className="dialog-chapter-list">
                {chapters.map((chapter, index) => {
                  const isActive = index === activeChapterIndex;
                  return (
                    <li key={chapter.id}>
                      <a
                        href={`#${chapter.id}`}
                        className="dialog-chapter-link"
                        aria-current={isActive ? 'location' : undefined}
                        onClick={(event) => {
                          event.preventDefault();
                          closeDrawer(true);
                          onNavigateChapter(chapter.id);
                        }}
                      >
                        <span className="mono-num">{chapter.indexLabel}</span>
                        <span className="dialog-chapter-text">
                          <strong>{chapter.title}</strong>
                          <small>{chapter.navLabel}</small>
                        </span>
                      </a>
                    </li>
                  );
                })}
              </ul>
            </nav>
          </div>
        </div>
      </dialog>
    </>
  );
}
