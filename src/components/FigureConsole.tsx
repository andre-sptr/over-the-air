import type { ReactNode } from 'react';

export type ConsoleStatusTone = 'blue' | 'emerald' | 'amber' | 'red' | 'neutral';

export interface FigureConsoleProps {
  figureId: string;
  title: string;
  badge?: string;
  statusTone?: ConsoleStatusTone;
  stage: ReactNode;
  controls: ReactNode;
  className?: string;
}

export function FigureConsole({
  figureId,
  title,
  badge,
  statusTone = 'neutral',
  stage,
  controls,
  className = '',
}: FigureConsoleProps) {
  return (
    <div className={`figure-console ${className}`.trim()}>
      <div className="figure-console-header">
        <div className="figure-console-id-group">
          <span className="figure-console-id mono-num">{figureId}</span>
          <span className="figure-console-title">{title}</span>
        </div>
        {badge && (
          <span
            className="figure-console-badge mono-num"
            data-tone={statusTone}
          >
            {badge}
          </span>
        )}
      </div>

      <div className="figure-console-stage">
        <span className="console-corner console-corner--tl" aria-hidden="true" />
        <span className="console-corner console-corner--tr" aria-hidden="true" />
        <span className="console-corner console-corner--bl" aria-hidden="true" />
        <span className="console-corner console-corner--br" aria-hidden="true" />
        {stage}
      </div>

      <div className="figure-console-deck">{controls}</div>
    </div>
  );
}
