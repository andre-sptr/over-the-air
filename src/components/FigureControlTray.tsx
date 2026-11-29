import type { ReactNode } from 'react';

export type MonoButtonTone = 'blue' | 'emerald' | 'amber' | 'red' | 'ghost';

export interface TrayActionButtonProps {
  label: string;
  tone?: MonoButtonTone;
  active?: boolean;
  disabled?: boolean;
  onClick: () => void;
}

export function TrayActionButton({
  label,
  tone = 'blue',
  active = false,
  disabled = false,
  onClick,
}: TrayActionButtonProps) {
  return (
    <button
      type="button"
      className={`mono-btn mono-btn--${tone}`}
      aria-pressed={tone === 'ghost' ? undefined : active}
      disabled={disabled}
      onClick={onClick}
    >
      {label}
    </button>
  );
}

interface FigureControlTrayProps {
  prompt?: ReactNode;
  actions?: ReactNode;
  hint?: string;
  children?: ReactNode;
  className?: string;
}

export function FigureControlTray({
  prompt,
  actions,
  hint,
  children,
  className = '',
}: FigureControlTrayProps) {
  return (
    <div className={`control-tray ${className}`.trim()}>
      {prompt && <div className="control-tray-prompt">{prompt}</div>}
      {children}
      {actions && <div className="control-tray-actions">{actions}</div>}
      {hint && <p className="control-tray-hint">{hint}</p>}
    </div>
  );
}
