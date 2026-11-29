import type { ReactNode } from 'react';

interface EquationBlockProps {
  label: string;
  children: ReactNode;
}

export function EquationBlock({ label, children }: EquationBlockProps) {
  return (
    <div className="equation-block" role="math" aria-label={label}>
      {children}
    </div>
  );
}
