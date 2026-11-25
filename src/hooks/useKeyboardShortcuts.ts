import { useEffect } from 'react';
import type { StoryChapter } from '../chapters/storyChapters';

interface UseKeyboardShortcutsProps {
  chapters: readonly StoryChapter[];
  onNavigateChapter: (chapterId: string) => void;
  onToggleTransmit: () => void;
  onToggleAudio: () => void;
  onTogglePause: () => void;
  onToggleTheme: () => void;
}

export function useKeyboardShortcuts({
  chapters,
  onNavigateChapter,
  onToggleTransmit,
  onToggleAudio,
  onTogglePause,
  onToggleTheme,
}: UseKeyboardShortcutsProps): void {
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.metaKey || event.ctrlKey || event.altKey) {
        return;
      }

      const target = event.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable)
      ) {
        return;
      }

      if (document.querySelector('dialog[open]')) {
        return;
      }

      const key = event.key.toLowerCase();
      if (key >= '1' && key <= '6') {
        const idx = Number.parseInt(key, 10) - 1;
        const chapter = chapters[idx];
        if (chapter) {
          event.preventDefault();
          onNavigateChapter(chapter.id);
        }
        return;
      }

      if (key === 't') {
        event.preventDefault();
        onToggleTransmit();
      } else if (key === 'm') {
        event.preventDefault();
        onToggleAudio();
      } else if (key === 'p') {
        event.preventDefault();
        onTogglePause();
      } else if (key === 'd') {
        event.preventDefault();
        onToggleTheme();
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [
    chapters,
    onNavigateChapter,
    onToggleTransmit,
    onToggleAudio,
    onTogglePause,
    onToggleTheme,
  ]);
}
