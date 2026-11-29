import type { ReactNode } from 'react';
import { ChevronRightIcon } from './Icons';

interface DisclosureBoxProps {
  question: string;
  children: ReactNode;
  defaultOpen?: boolean;
}

export function DisclosureBox({
  question,
  children,
  defaultOpen = false,
}: DisclosureBoxProps) {
  return (
    <details className="disclosure-box" open={defaultOpen}>
      <summary className="disclosure-summary">
        <ChevronRightIcon className="disclosure-chevron" width={14} height={14} />
        <span>{question}</span>
      </summary>
      <div className="disclosure-content">{children}</div>
    </details>
  );
}
