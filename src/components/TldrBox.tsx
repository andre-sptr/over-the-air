interface TldrBoxProps {
  text: string;
}

export function TldrBox({ text }: TldrBoxProps) {
  return (
    <aside className="tldr-box" aria-label="Section summary">
      <div className="tldr-label">TL;DR</div>
      <p className="tldr-text">{text}</p>
    </aside>
  );
}
