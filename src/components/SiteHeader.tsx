import { useCallback, useEffect, useRef, useState } from 'react';
import type { StoryChapter } from '../chapters/storyChapters';
import { formatFrequencyMHz, type RfBandConfig } from '../lib/rfPhysics';
import type { ResolvedTheme } from '../lib/theme';
import {
  ChaptersIcon,
  CloseIcon,
  MoonIcon,
  PauseIcon,
  PlayIcon,
  SignalMarkIcon,
  SunIcon,
  VolumeOffIcon,
  VolumeOnIcon,
} from './Icons';

interface SiteHeaderProps {
  chapters: readonly StoryChapter[];
  activeChapterIndex: number;
  activeBand: RfBandConfig;
  isTransmitting: boolean;
  resolvedTheme: ResolvedTheme;
  isPaused: boolean;
  audioEnabled: boolean;
  onToggleTheme: () => void;
  onTogglePause: () => void;
  onToggleAudio: () => void;
  onNavigateChapter: (chapterId: string) => void;
}

export function SiteHeader({
  chapters,
  activeChapterIndex,
  activeBand,
  isTransmitting,
  resolvedTheme,
  isPaused,
  audioEnabled,
  onToggleTheme,
  onTogglePause,
  onToggleAudio,
  onNavigateChapter,
}: SiteHeaderProps) {
  const [drawerOpen, setDrawerOpen] = useState(false);
  const dialogRef = useRef<HTMLDialogElement>(null);

  const openDrawer = useCallback(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    setDrawerOpen(true);
    if (typeof dialog.showModal === 'function' && !dialog.open) {
      dialog.showModal();
    }
  }, []);

  const closeDrawer = useCallback(() => {
    const dialog = dialogRef.current;
    if (dialog?.open) {
      dialog.close();
    }
    setDrawerOpen(false);
  }, []);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    const onNativeClose = () => {
      setDrawerOpen(false);
    };
    dialog.addEventListener('close', onNativeClose);
    return () => {
      dialog.removeEventListener('close', onNativeClose);
    };
  }, []);

  const themeActionLabel =
    resolvedTheme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme';
  const freqText = formatFrequencyMHz(activeBand.frequencyMHz);

  return (
    <>
      <header className="site-header">
        <div className="site-header-inner">
          <div className="header-brand-group">
            <a
              href="#story-start"
              className="wordmark"
              onClick={(event) => {
                event.preventDefault();
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
            >
              <SignalMarkIcon className="wordmark-icon" width={18} height={18} />
              <span>Over the Air</span>
            </a>

            <span
              className="header-signal-pill mono-num"
              data-tx={isTransmitting}
              aria-label={`Active frequency ${freqText}, ${isTransmitting ? 'transmitting' : 'standby'}`}
            >
              <span className="header-signal-dot" aria-hidden="true" />
              <span>
                {isTransmitting ? 'TX' : 'STBY'} · {freqText}
              </span>
            </span>
          </div>

          <nav className="desktop-chapter-nav" aria-label="Chapters">
            <ul className="desktop-chapter-list">
              {chapters.map((chapter, index) => {
                const isActive = index === activeChapterIndex;
                return (
                  <li key={chapter.id}>
                    <a
                      href={`#${chapter.id}`}
                      className="chapter-nav-link"
                      aria-current={isActive ? 'location' : undefined}
                      onClick={(event) => {
                        event.preventDefault();
                        onNavigateChapter(chapter.id);
                      }}
                    >
                      {chapter.navLabel}
                    </a>
                  </li>
                );
              })}
            </ul>
          </nav>

          <div className="header-actions">
            <button
              type="button"
              className="header-icon-btn"
              onClick={onToggleAudio}
              aria-pressed={audioEnabled}
              aria-label={audioEnabled ? 'Mute RF audio' : 'Enable RF audio'}
              title={audioEnabled ? 'Mute RF audio (M)' : 'Enable RF audio (M)'}
            >
              {audioEnabled ? <VolumeOnIcon /> : <VolumeOffIcon />}
            </button>

            <button
              type="button"
              className="header-icon-btn"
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
              className="header-icon-btn"
              onClick={onToggleTheme}
              aria-label={themeActionLabel}
              title={`${themeActionLabel} (D)`}
            >
              {resolvedTheme === 'dark' ? <SunIcon /> : <MoonIcon />}
            </button>

            <button
              type="button"
              className="header-menu-btn"
              onClick={openDrawer}
              aria-expanded={drawerOpen}
              aria-controls="chapters-drawer"
              aria-haspopup="dialog"
              aria-label="Open chapter menu"
            >
              <ChaptersIcon />
              <span>Contents</span>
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
          if (event.target === dialogRef.current) {
            closeDrawer();
          }
        }}
      >
        <div className="chapters-drawer-sheet">
          <div className="chapters-dialog-header">
            <h2 id="chapters-dialog-title" className="chapters-dialog-title">
              Contents
            </h2>
            <button
              type="button"
              className="header-menu-btn"
              autoFocus
              onClick={closeDrawer}
            >
              <CloseIcon />
              <span>Close</span>
            </button>
          </div>

          <nav aria-label="Mobile chapters">
            <ul className="dialog-chapter-list">
              <li>
                <a
                  href="#intro-signal"
                  className="dialog-chapter-link"
                  onClick={(event) => {
                    event.preventDefault();
                    closeDrawer();
                    onNavigateChapter('intro-signal');
                  }}
                >
                  <span className="mono-num">00</span>
                  <span className="dialog-chapter-text">
                    <strong>The speed of a call</strong>
                    <small>Light-speed RF pulse across a 10 km valley</small>
                  </span>
                </a>
              </li>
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
                        closeDrawer();
                        onNavigateChapter(chapter.id);
                      }}
                    >
                      <span className="mono-num">{chapter.indexLabel}</span>
                      <span className="dialog-chapter-text">
                        <strong>{chapter.title}</strong>
                        <small>{chapter.shortSummary}</small>
                      </span>
                    </a>
                  </li>
                );
              })}
            </ul>
          </nav>
        </div>
      </dialog>
    </>
  );
}
