import type { SVGProps } from 'react';

type IconProps = SVGProps<SVGSVGElement>;

function baseProps(props: IconProps): IconProps {
  return {
    width: 16,
    height: 16,
    viewBox: '0 0 16 16',
    fill: 'none',
    stroke: 'currentColor',
    strokeWidth: 1.75,
    strokeLinecap: 'round',
    strokeLinejoin: 'round',
    'aria-hidden': 'true',
    focusable: 'false',
    ...props,
  };
}

export function SunIcon(props: IconProps) {
  return (
    <svg {...baseProps(props)}>
      <circle cx="8" cy="8" r="3" />
      <path d="M8 1.5v1.6M8 12.9v1.6M1.5 8h1.6M12.9 8h1.6M3.4 3.4l1.1 1.1M11.5 11.5l1.1 1.1M12.6 3.4l-1.1 1.1M4.5 11.5l-1.1 1.1" />
    </svg>
  );
}

export function MoonIcon(props: IconProps) {
  return (
    <svg {...baseProps(props)}>
      <path d="M13.2 9.6A5.6 5.6 0 0 1 6.4 2.8a5.8 5.8 0 1 0 6.8 6.8Z" />
    </svg>
  );
}

export function VolumeOnIcon(props: IconProps) {
  return (
    <svg {...baseProps(props)}>
      <path d="M2.5 6.2H5l3.5-2.7v9L5 9.8H2.5V6.2Z" />
      <path d="M11 5.6a3.4 3.4 0 0 1 0 4.8" />
      <path d="M12.9 3.8a6 6 0 0 1 0 8.4" />
    </svg>
  );
}

export function VolumeOffIcon(props: IconProps) {
  return (
    <svg {...baseProps(props)}>
      <path d="M2.5 6.2H5l3.5-2.7v9L5 9.8H2.5V6.2Z" />
      <path d="M11 6l3 4M14 6l-3 4" />
    </svg>
  );
}

export function PlayIcon(props: IconProps) {
  return (
    <svg {...baseProps(props)}>
      <polygon points="4.5,3 12.5,8 4.5,13" fill="currentColor" stroke="none" />
    </svg>
  );
}

export function PauseIcon(props: IconProps) {
  return (
    <svg {...baseProps(props)}>
      <rect x="4" y="3.2" width="2.6" height="9.6" rx="0.6" fill="currentColor" stroke="none" />
      <rect x="9.4" y="3.2" width="2.6" height="9.6" rx="0.6" fill="currentColor" stroke="none" />
    </svg>
  );
}

export function OrbitIcon(props: IconProps) {
  return (
    <svg {...baseProps(props)}>
      <ellipse cx="8" cy="8" rx="6.2" ry="2.8" transform="rotate(-24 8 8)" />
      <circle cx="8" cy="8" r="1.7" fill="currentColor" stroke="none" />
    </svg>
  );
}

export function ChaptersIcon(props: IconProps) {
  return (
    <svg {...baseProps(props)}>
      <path d="M2.5 4.2h11M2.5 8h11M2.5 11.8h7.5" />
    </svg>
  );
}

export function CloseIcon(props: IconProps) {
  return (
    <svg {...baseProps(props)}>
      <path d="M3.5 3.5l9 9M12.5 3.5l-9 9" />
    </svg>
  );
}

export function ChevronDownIcon(props: IconProps) {
  return (
    <svg {...baseProps(props)}>
      <path d="M4 6.2l4 4 4-4" />
    </svg>
  );
}

export function ChevronRightIcon(props: IconProps) {
  return (
    <svg {...baseProps(props)}>
      <path d="M6.2 4l4 4-4 4" />
    </svg>
  );
}

export function SignalMarkIcon(props: IconProps) {
  return (
    <svg {...baseProps(props)}>
      <path d="M8 14V7.5M5.8 14h4.4" />
      <circle cx="8" cy="6.5" r="1.15" fill="currentColor" stroke="none" />
      <path d="M5.7 8.57a3.1 3.1 0 0 1 0-4.14" />
      <path d="M10.3 4.43a3.1 3.1 0 0 1 0 4.14" />
      <path d="M4.04 10.46a5.6 5.6 0 0 1 0-7.92" />
      <path d="M11.96 2.54a5.6 5.6 0 0 1 0 7.92" />
    </svg>
  );
}

export function ArrowUpRightIcon(props: IconProps) {
  return (
    <svg {...baseProps({ width: 14, height: 14, ...props })}>
      <path d="M4.5 11.5L11.5 4.5M6 4.5h5.5V10" />
    </svg>
  );
}
