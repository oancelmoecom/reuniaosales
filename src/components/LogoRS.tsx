import { useId } from 'react';

interface LogoRSProps {
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}

const SIZE_MAP = {
  sm: 'h-9 w-9',
  md: 'h-11 w-11',
  lg: 'h-14 w-14',
};

export function LogoRS({ size = 'md', className = '' }: LogoRSProps) {
  const uid = useId().replace(/:/g, '');
  const gradId = `rs-gold-grad-${uid}`;
  const glowId = `rs-soft-glow-${uid}`;

  return (
    <div
      className={`relative inline-flex shrink-0 items-center justify-center rounded-full bg-[#050505] ring-1 ring-[#E2BD6B]/60 shadow-[0_0_24px_rgba(200,164,93,0.38),inset_0_0_14px_rgba(200,164,93,0.16)] ${SIZE_MAP[size]} ${className}`}
      aria-label="Logo Reunião de Sales"
    >
      <svg
        viewBox="0 0 64 64"
        className="h-[88%] w-[88%]"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        role="img"
        aria-hidden="true"
      >
        <defs>
          <linearGradient id={gradId} x1="10" y1="8" x2="54" y2="56" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#FFF0BF" />
            <stop offset="48%" stopColor="#D7B261" />
            <stop offset="100%" stopColor="#9C752F" />
          </linearGradient>
          <filter id={glowId} x="-20%" y="-20%" width="140%" height="140%">
            <feGaussianBlur stdDeviation="1.4" result="blur" />
            <feMerge>
              <feMergeNode in="blur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
        </defs>
        <circle cx="32" cy="32" r="28" stroke={`url(#${gradId})`} strokeOpacity="0.45" strokeWidth="1.2" />
        <text
          x="32"
          y="42.5"
          textAnchor="middle"
          fontFamily="'UnifrakturMaguntia', 'Grenze Gotisch', serif"
          fontSize="29"
          fontWeight="400"
          letterSpacing="-0.4"
          fill={`url(#${gradId})`}
          filter={`url(#${glowId})`}
        >
          RS
        </text>
      </svg>
    </div>
  );
}
